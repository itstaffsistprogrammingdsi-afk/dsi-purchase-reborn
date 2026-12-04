import { Head, router } from '@inertiajs/react'
import {
  Alert,
  Button,
  Empty,
  Form,
  Input,
  Modal,
  Pagination,
  Popconfirm,
  Segmented,
  Select,
  Space,
  Tag,
  Typography,
} from 'antd'
import { Camera, CloudUpload, Plus, Ruler, Search, Sparkles, Trash2, WifiOff } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import axiosIns from '~/helpers/axios'
import { computeSufficiency, formatMm, type MeasureUnit } from '~/lib/measure-core'
import { useMessage } from '~/context/message_provider'
import { getApiError } from '../purchase-ai/purchase-ai-utils'
import {
  deleteLocalSession,
  listLocalSessions,
  listOutbox,
  saveLocalSession,
  type LocalSession,
} from '~/lib/offline/db'
import { syncLocalSession, syncOutbox } from '~/lib/offline/sync'
import { MeasureOnboarding } from './measure_onboarding'
import { MeasureThemeToggle } from './measure_theme'
import { DeviceCheckModal } from './device_check_modal'
import { OfflineSessionWorkspace } from './offline_session_workspace'
import { OutboxDetails } from './outbox_details'
import type { MeasurementSessionDto } from './types'
import { numeric } from './types'

type Paginator<T> = {
  data: T[]
  meta: {
    currentPage: number
    lastPage: number
    perPage: number
    total: number
  }
}

type Props = {
  sessions: Paginator<MeasurementSessionDto>
  filters: { q: string; status: string }
}

const ONBOARDING_KEY = 'dsi.measure.onboarding.v1'

export function MeasureIndexPage({ sessions, filters }: Props) {
  const { message } = useMessage()
  const [search, setSearch] = useState(filters.q)
  const [createOpen, setCreateOpen] = useState(false)
  const [onboardingOpen, setOnboardingOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [arSupported, setArSupported] = useState<boolean | null>(null)
  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  )
  const [pending, setPending] = useState(0)
  const [failed, setFailed] = useState(0)
  const [queueOpen, setQueueOpen] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [authRequired, setAuthRequired] = useState(false)
  const [localSessions, setLocalSessions] = useState<LocalSession[]>([])
  const [activeLocal, setActiveLocal] = useState<LocalSession | null>(null)
  const [checkOpen, setCheckOpen] = useState(false)
  const [form] = Form.useForm<{ name: string; unit: MeasureUnit; notes?: string }>()

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!window.localStorage.getItem(ONBOARDING_KEY)) {
      setOnboardingOpen(true)
      window.localStorage.setItem(ONBOARDING_KEY, '1')
    }
    const xr = (
      navigator as Navigator & { xr?: { isSessionSupported: (mode: string) => Promise<boolean> } }
    ).xr
    if (!xr) {
      setArSupported(false)
      return
    }
    xr.isSessionSupported('immersive-ar')
      .then((supported) => setArSupported(supported))
      .catch(() => setArSupported(false))
  }, [])

  const refreshPending = useCallback(async () => {
    try {
      const items = await listOutbox()
      setPending(items.length)
      setFailed(
        items.filter((item) => item.status === 'failed' || item.status === 'blocked_dependency')
          .length
      )
    } catch {
      setPending(0)
      setFailed(0)
    }
  }, [])

  const refreshLocal = useCallback(async () => {
    try {
      setLocalSessions(await listLocalSessions())
    } catch {
      setLocalSessions([])
    }
  }, [])

  const syncNow = useCallback(async () => {
    if (!navigator.onLine) {
      setOnline(false)
      return
    }
    setSyncing(true)
    try {
      const result = await syncOutbox()
      setPending(result.pending)
      setFailed(result.failed)
      setAuthRequired(result.authRequired)
      if (result.synced > 0) router.reload({ only: ['sessions'] })
      if (!result.authRequired && result.errors.length) message.error(result.errors[0])
    } catch (error) {
      message.error(getApiError(error))
    } finally {
      setSyncing(false)
    }
  }, [message])

  useEffect(() => {
    const updateOnline = () => {
      setOnline(navigator.onLine)
      if (navigator.onLine) void syncNow()
    }
    const refresh = () => void refreshPending()
    window.addEventListener('online', updateOnline)
    window.addEventListener('offline', updateOnline)
    window.addEventListener('dsi-measure-queue', refresh)
    window.addEventListener('dsi-measure-sync', refresh)
    void refreshPending()
    void refreshLocal()
    if (navigator.onLine) void syncNow()
    return () => {
      window.removeEventListener('online', updateOnline)
      window.removeEventListener('offline', updateOnline)
      window.removeEventListener('dsi-measure-queue', refresh)
      window.removeEventListener('dsi-measure-sync', refresh)
    }
  }, [refreshLocal, refreshPending, syncNow])

  const openCreate = () => {
    setCreateOpen(true)
  }

  const stats = useMemo(() => {
    const total = sessions.meta.total
    const completed = sessions.data.filter((session) => session.status === 'completed').length
    const draft = sessions.data.filter((session) => session.status === 'draft').length
    return { total, completed, draft }
  }, [sessions])

  const applyFilter = (next: { q?: string; status?: string }) => {
    router.get(
      '/measure',
      {
        q: next.q ?? filters.q,
        status: next.status ?? filters.status,
      },
      { preserveState: true, replace: true }
    )
  }

  const createSession = async (values: { name: string; unit: MeasureUnit; notes?: string }) => {
    setSaving(true)
    if (!navigator.onLine) {
      try {
        const now = new Date().toISOString()
        const local: LocalSession = {
          id: crypto.randomUUID(),
          name: values.name.trim(),
          unit: values.unit,
          mode: 'reference',
          notes: values.notes?.trim() || undefined,
          status: 'draft',
          photos: [],
          createdAt: now,
          updatedAt: now,
        }
        await saveLocalSession(local)
        setLocalSessions((previous) => [local, ...previous])
        setCreateOpen(false)
        form.resetFields()
        setActiveLocal(local)
        message.success('Sesi offline dibuat di perangkat ini')
      } catch (error) {
        message.error(error instanceof Error ? error.message : 'Gagal membuat sesi offline')
      } finally {
        setSaving(false)
      }
      return
    }
    try {
      const { data } = await axiosIns.post<MeasurementSessionDto>('/api/measure/sessions', {
        name: values.name,
        unit: values.unit,
        mode: 'reference',
        notes: values.notes,
      })
      message.success('Sesi pengukuran dibuat')
      setCreateOpen(false)
      form.resetFields()
      router.visit(`/measure/${data.id}`)
    } catch (error) {
      message.error(getApiError(error))
    } finally {
      setSaving(false)
    }
  }

  const deleteSession = async (id: string) => {
    try {
      await axiosIns.delete(`/api/measure/sessions/${id}`)
      message.success('Sesi dihapus')
      router.reload({ only: ['sessions'] })
    } catch (error) {
      message.error(getApiError(error))
    }
  }

  return (
    <div className="measure-page">
      <Head title="Ukur Objek" />

      <section className="measure-hero">
        <div className="measure-hero-copy">
          <span className="measure-eyebrow">
            <Ruler size={14} /> Pengukuran dimensi
          </span>
          <Typography.Title level={2} style={{ margin: '6px 0 8px' }}>
            Ukur objek lewat foto
          </Typography.Title>
          <Typography.Paragraph style={{ marginBottom: 12, maxWidth: 620 }}>
            Ambil foto objek bersama kartu ATM, kertas A4, atau penggaris. Tandai titik A–B,
            dapatkan panjang, lebar, dan tinggi. Cocok untuk HP tanpa ARCore.
          </Typography.Paragraph>
          <Space wrap>
            <Button type="primary" size="large" icon={<Plus size={18} />} onClick={openCreate}>
              Sesi Baru
            </Button>
            <Button size="large" onClick={() => setOnboardingOpen(true)}>
              Panduan
            </Button>
            <Button size="large" onClick={() => setCheckOpen(true)}>
              Cek Dukungan
            </Button>
            <MeasureThemeToggle />
          </Space>
        </div>
        <div className="measure-hero-badge">
          <div className={`measure-mode-dot${arSupported ? ' is-live' : ''}`} />
          <div>
            <strong>{arSupported ? 'Browser mendukung AR' : 'Mode referensi aktif'}</strong>
            <span>
              {arSupported
                ? 'Halaman ini memakai referensi. Pengukuran ARCore tersedia di APK Android.'
                : 'Tanpa ARCore. Ukur dengan referensi + penggaris di foto.'}
            </span>
          </div>
        </div>
      </section>

      <div className="measure-stats">
        <div>
          <span>Total sesi</span>
          <strong>{stats.total}</strong>
        </div>
        <div>
          <span>Selesai</span>
          <strong>{stats.completed}</strong>
        </div>
        <div>
          <span>Draf</span>
          <strong>{stats.draft}</strong>
        </div>
        <div className="measure-stat-hint">
          <Sparkles size={16} /> Target akurasi ±1–3% untuk benda datar
        </div>
      </div>

      {authRequired && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 12 }}
          title="Sesi login berakhir"
          description="Antrean tetap tersimpan di perangkat. Login ulang, lalu sinkronkan lagi."
          action={
            <Button size="small" onClick={() => window.location.assign('/login')}>
              Login
            </Button>
          }
        />
      )}

      {(!online || pending > 0) && (
        <div className={`measure-offline-banner${online ? ' is-online' : ''}`}>
          {online ? <CloudUpload size={18} /> : <WifiOff size={18} />}
          <div>
            <strong>
              {online
                ? `${pending} perubahan menunggu sinkron`
                : 'Offline — sesi baru disimpan di perangkat'}
            </strong>
            <span>
              {online
                ? 'Sinkronkan sekarang atau biarkan terkirim otomatis.'
                : 'Buat sesi baru atau buka sesi lama; foto dan ukuran disimpan lokal.'}
            </span>
          </div>
          {online && pending > 0 && (
            <Button size="small" type="primary" loading={syncing} onClick={syncNow}>
              Sinkronkan
            </Button>
          )}
          {failed > 0 && (
            <Button size="small" onClick={() => setQueueOpen(true)}>
              Periksa ({failed})
            </Button>
          )}
        </div>
      )}

      <div className="measure-toolbar">
        <Input
          allowClear
          size="large"
          prefix={<Search size={16} />}
          placeholder="Cari nama objek…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onPressEnter={() => applyFilter({ q: search })}
          onClear={() => applyFilter({ q: '' })}
        />
        <Segmented
          value={filters.status || 'all'}
          onChange={(value) => applyFilter({ status: value === 'all' ? '' : String(value) })}
          options={[
            { label: 'Semua', value: 'all' },
            { label: 'Draf', value: 'draft' },
            { label: 'Selesai', value: 'completed' },
          ]}
        />
      </div>

      {localSessions.length > 0 && (
        <section className="measure-local-section">
          <div className="measure-section-head">
            <div>
              <Typography.Title level={4} style={{ margin: 0 }}>
                Sesi offline
              </Typography.Title>
              <Typography.Text type="secondary">
                Tersimpan di perangkat ini dan belum masuk server.
              </Typography.Text>
            </div>
            {online && (
              <Button
                type="primary"
                ghost
                icon={<CloudUpload size={16} />}
                loading={syncing}
                onClick={async () => {
                  setSyncing(true)
                  try {
                    for (const local of localSessions) {
                      await syncLocalSession(local)
                    }
                    message.success('Sesi offline tersinkron')
                    await refreshLocal()
                    router.reload({ only: ['sessions'] })
                  } catch (error) {
                    message.error(getApiError(error))
                  } finally {
                    setSyncing(false)
                  }
                }}
              >
                Sinkronkan semua
              </Button>
            )}
          </div>
          <div className="measure-card-grid">
            {localSessions.map((local) => {
              const result = computeSufficiency(
                local.photos.map((photo) => ({
                  side: photo.side,
                  values: photo.values,
                  accuracyPct: photo.accuracyPct,
                  method: 'reference' as const,
                }))
              )
              return (
                <article
                  key={local.id}
                  className="measure-session-card is-local"
                  onClick={() => setActiveLocal(local)}
                >
                  <div className="measure-session-top">
                    <span className="measure-session-icon">
                      <Camera size={20} />
                    </span>
                    <Tag color="orange" style={{ marginInlineEnd: 0 }}>
                      Offline
                    </Tag>
                  </div>
                  <Typography.Title
                    level={4}
                    ellipsis={{ rows: 2 }}
                    style={{ margin: '10px 0 4px' }}
                  >
                    {local.name}
                  </Typography.Title>
                  <div className="measure-session-dims">
                    {formatMm(result.dimensions.length, local.unit)} ×{' '}
                    {formatMm(result.dimensions.width, local.unit)} ×{' '}
                    {formatMm(result.dimensions.height, local.unit)}
                  </div>
                  <div className="measure-session-meta">
                    <span>{local.photos.length} foto</span>
                    <span>{local.status === 'completed' ? 'Siap sinkron' : 'Draf lokal'}</span>
                  </div>
                  <div
                    className="measure-session-actions"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <Button size="small" type="link" onClick={() => setActiveLocal(local)}>
                      Buka
                    </Button>
                    <Popconfirm
                      title="Hapus sesi offline?"
                      description="Foto dan hasil ukur lokal akan hilang."
                      okText="Hapus"
                      cancelText="Batal"
                      okButtonProps={{ danger: true }}
                      onConfirm={async () => {
                        await deleteLocalSession(local.id)
                        setLocalSessions((previous) =>
                          previous.filter((item) => item.id !== local.id)
                        )
                      }}
                    >
                      <Button size="small" type="text" danger icon={<Trash2 size={14} />}>
                        Hapus
                      </Button>
                    </Popconfirm>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

      {sessions.data.length === 0 ? (
        <div className="measure-empty">
          <Empty
            image={<Ruler size={56} strokeWidth={1.2} />}
            description={
              <Space orientation="vertical" size={2}>
                <Typography.Text strong>Belum ada sesi pengukuran</Typography.Text>
                <Typography.Text type="secondary">
                  Buat sesi baru, lalu foto objek bersama referensi.
                </Typography.Text>
              </Space>
            }
          >
            <Button type="primary" icon={<Plus size={16} />} onClick={openCreate}>
              Sesi Baru
            </Button>
          </Empty>
        </div>
      ) : (
        <div className="measure-card-grid">
          {sessions.data.map((session) => (
            <article
              key={session.id}
              className="measure-session-card"
              onClick={() => router.visit(`/measure/${session.id}`)}
            >
              <div className="measure-session-top">
                <span
                  className={`measure-session-icon${session.status === 'completed' ? ' is-done' : ''}`}
                >
                  {session.status === 'completed' ? <Ruler size={20} /> : <Camera size={20} />}
                </span>
                <Tag
                  color={session.status === 'completed' ? 'green' : 'blue'}
                  style={{ marginInlineEnd: 0 }}
                >
                  {session.status === 'completed' ? 'Selesai' : 'Draf'}
                </Tag>
              </div>
              <Typography.Title level={4} ellipsis={{ rows: 2 }} style={{ margin: '10px 0 4px' }}>
                {session.name}
              </Typography.Title>
              <div className="measure-session-dims">
                {formatSessionDimension(session, 'length')} ×{' '}
                {formatSessionDimension(session, 'width')} ×{' '}
                {formatSessionDimension(session, 'height')}
              </div>
              <div className="measure-session-meta">
                <span>{session.photos?.length ?? 0} foto</span>
                <span>
                  {new Date(session.updatedAt).toLocaleDateString('id-ID', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
              <div className="measure-session-actions" onClick={(event) => event.stopPropagation()}>
                <Button
                  size="small"
                  type="link"
                  onClick={() => router.visit(`/measure/${session.id}`)}
                >
                  Buka
                </Button>
                <Popconfirm
                  title="Hapus sesi ini?"
                  description="Foto dan hasil ukur ikut terhapus."
                  okText="Hapus"
                  cancelText="Batal"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => deleteSession(session.id)}
                >
                  <Button size="small" type="text" danger icon={<Trash2 size={14} />}>
                    Hapus
                  </Button>
                </Popconfirm>
              </div>
            </article>
          ))}
        </div>
      )}

      {sessions.meta.lastPage > 1 && (
        <Pagination
          style={{ marginTop: 20, textAlign: 'center' }}
          current={sessions.meta.currentPage}
          pageSize={sessions.meta.perPage}
          total={sessions.meta.total}
          showSizeChanger={false}
          onChange={(page) => router.get('/measure', { ...filters, page }, { preserveState: true })}
        />
      )}

      <div className="measure-disclaimer">
        Hasil pengukuran bersifat estimasi. Metode referensi ±1–3% untuk benda datar/kecil dan
        menurun bila objek tidak sebidang dengan referensi.
      </div>

      <Modal
        open={createOpen}
        title="Sesi pengukuran baru"
        onCancel={() => setCreateOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ unit: 'cm' }}
          onFinish={createSession}
          requiredMark={false}
        >
          <Form.Item
            label="Nama objek"
            name="name"
            rules={[{ required: true, message: 'Isi nama objek.' }]}
          >
            <Input size="large" placeholder="Contoh: Kardus sampel 40×30" maxLength={160} />
          </Form.Item>
          <Form.Item label="Satuan tampilan" name="unit">
            <Select
              size="large"
              options={[
                { label: 'Sentimeter (cm)', value: 'cm' },
                { label: 'Milimeter (mm)', value: 'mm' },
              ]}
            />
          </Form.Item>
          <Form.Item label="Catatan (opsional)" name="notes">
            <Input.TextArea rows={2} placeholder="Lokasi, nomor batch, atau keterangan lain" />
          </Form.Item>
          <div className="measure-form-actions">
            <Button onClick={() => setCreateOpen(false)}>Batal</Button>
            <Button type="primary" htmlType="submit" loading={saving} icon={<Plus size={16} />}>
              Buat sesi
            </Button>
          </div>
        </Form>
      </Modal>

      <OfflineSessionWorkspace
        session={activeLocal}
        online={online}
        onClose={() => setActiveLocal(null)}
        onChange={(next) => {
          setActiveLocal(next)
          setLocalSessions((previous) =>
            previous.map((item) => (item.id === next.id ? next : item))
          )
        }}
        onSynced={() => {
          setActiveLocal(null)
          void refreshLocal()
          if (navigator.onLine) router.reload({ only: ['sessions'] })
        }}
      />

      <OutboxDetails
        open={queueOpen}
        onClose={() => setQueueOpen(false)}
        onChanged={() => {
          void refreshPending()
          void syncNow()
        }}
      />

      <DeviceCheckModal open={checkOpen} onClose={() => setCheckOpen(false)} />

      <MeasureOnboarding open={onboardingOpen} onClose={() => setOnboardingOpen(false)} />
    </div>
  )
}

function formatSessionDimension(
  session: MeasurementSessionDto,
  axis: 'length' | 'width' | 'height'
) {
  const values = {
    length: session.lengthCm,
    width: session.widthCm,
    height: session.heightCm,
  }
  const cm = numeric(values[axis])
  if (cm === null) return '—'
  return formatMm(cm * 10, session.unit)
}
