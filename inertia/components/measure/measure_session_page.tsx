import { Head, router } from '@inertiajs/react'
import {
  Alert,
  Button,
  Divider,
  Popconfirm,
  Progress,
  Segmented,
  Space,
  Tag,
  Typography,
} from 'antd'
import {
  ArrowLeft,
  BookOpen,
  Camera,
  CheckCircle2,
  CloudUpload,
  Download,
  FileJson,
  ImagePlus,
  Printer,
  RefreshCcw,
  RotateCcw,
  Ruler,
  ScanLine,
  Trash2,
  WifiOff,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import axiosIns from '~/helpers/axios'
import {
  AXIS_LABELS,
  SIDE_LABELS,
  SIDES,
  computeSufficiency,
  formatMm,
  missingDimensionMessage,
  sideAxes,
  type AxisValues,
  type MeasureSide,
  type MeasureUnit,
} from '~/lib/measure-core'
import { useMessage } from '~/context/message_provider'
import { getApiError } from '../purchase-ai/purchase-ai-utils'
import { countOutbox, clearOutbox, enqueue, isNetworkError, listOutbox } from '~/lib/offline/db'
import { syncOutbox } from '~/lib/offline/sync'
import { downloadAnnotatedPhoto } from './annotate'
import { ArMeasureModal } from './ar_measure_modal'
import { CameraCaptureModal, type CaptureResult } from './camera_capture_modal'
import { OutboxDetails } from './outbox_details'
import { MeasureOnboarding } from './measure_onboarding'
import { MeasureThemeToggle } from './measure_theme'
import {
  MeasureWorkspaceModal,
  type MeasureInitial,
  type MeasureSavePayload,
} from './measure_workspace_modal'
import { Summary3D } from './summary_3d'
import { getWebXrSupport, type WebXrSupport } from '~/lib/xr/webxr'
import type { MeasurementPhotoDto, MeasurementSessionDto } from './types'
import { numeric, photoToMeasurement, photoUrl } from './types'

type Props = {
  session: MeasurementSessionDto
}

type MeasureState = {
  side: MeasureSide
  imageUrl: string
  initial?: MeasureInitial
  photoId?: string
  captured?: CaptureResult
  revokeOnClose?: boolean
}

export function MeasureSessionPage({ session }: Props) {
  const { message } = useMessage()
  const [current, setCurrent] = useState(session)
  const [unit, setUnit] = useState<MeasureUnit>(session.unit)
  const [captureSide, setCaptureSide] = useState<MeasureSide | null>(null)
  const [measure, setMeasure] = useState<MeasureState | null>(null)
  const [saving, setSaving] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [onboardingOpen, setOnboardingOpen] = useState(false)
  const [arOpen, setArOpen] = useState(false)
  const [webxr, setWebxr] = useState<WebXrSupport | null>(null)
  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  )
  const [pending, setPending] = useState(0)
  const [failed, setFailed] = useState(0)
  const [queueOpen, setQueueOpen] = useState(false)
  const [authRequired, setAuthRequired] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)
  const localUrlsRef = useRef<string[]>([])

  useEffect(() => {
    setCurrent(session)
    setUnit(session.unit)
  }, [session])

  useEffect(() => {
    if (current.status === 'completed') return
    let active = true
    getWebXrSupport().then((result) => {
      if (active) setWebxr(result)
    })
    return () => {
      active = false
    }
  }, [current.status])

  const photosBySide = useMemo(() => {
    const map = new Map<MeasureSide, MeasurementPhotoDto>()
    for (const photo of current.photos ?? []) map.set(photo.side, photo)
    return map
  }, [current.photos])

  const sufficiency = useMemo(() => {
    const ar = current.arMeasurement
    const direct = ar
      ? {
          lengthMm: numeric(ar.lengthMm),
          widthMm: numeric(ar.widthMm),
          heightMm: numeric(ar.heightMm),
          accuracyPct: numeric(ar.accuracyPct),
          label: ar.label ?? 'WebXR AR',
        }
      : null
    return computeSufficiency((current.photos ?? []).map(photoToMeasurement), {}, direct)
  }, [current.photos, current.arMeasurement])

  const suggested = sufficiency.suggestedSides[0] ?? null
  const completed = current.status === 'completed'

  const revokeLocalUrls = useCallback(() => {
    for (const url of localUrlsRef.current) URL.revokeObjectURL(url)
    localUrlsRef.current = []
  }, [])

  const refreshPending = useCallback(async () => {
    try {
      const items = await listOutbox(current.id)
      setPending(items.length)
      setFailed(
        items.filter((item) => item.status === 'failed' || item.status === 'blocked_dependency')
          .length
      )
    } catch {
      setPending(0)
      setFailed(0)
    }
  }, [current.id])

  const syncNow = useCallback(async () => {
    if (!navigator.onLine) {
      setOnline(false)
      return
    }
    setSyncing(true)
    setSyncError(null)
    try {
      const result = await syncOutbox(current.id)
      setPending(result.pending)
      setFailed(result.failed)
      setAuthRequired(result.authRequired)
      if (result.authRequired) setSyncError(null)
      else if (result.errors.length) setSyncError(result.errors[0])
      if (result.synced > 0 && result.pending === 0) {
        const { data } = await axiosIns.get<MeasurementSessionDto>(
          `/api/measure/sessions/${current.id}`
        )
        revokeLocalUrls()
        setCurrent(data)
      }
    } catch (error) {
      setSyncError(getApiError(error))
    } finally {
      setSyncing(false)
    }
  }, [current.id, revokeLocalUrls])

  useEffect(() => {
    let active = true
    const updateOnline = () => {
      setOnline(navigator.onLine)
      if (navigator.onLine) void syncNow()
    }
    const refresh = () => {
      if (active) void refreshPending()
    }
    window.addEventListener('online', updateOnline)
    window.addEventListener('offline', updateOnline)
    window.addEventListener('dsi-measure-queue', refresh)
    window.addEventListener('dsi-measure-sync', refresh)
    void refreshPending()
    if (navigator.onLine) void syncNow()
    return () => {
      active = false
      window.removeEventListener('online', updateOnline)
      window.removeEventListener('offline', updateOnline)
      window.removeEventListener('dsi-measure-queue', refresh)
      window.removeEventListener('dsi-measure-sync', refresh)
    }
  }, [refreshPending, syncNow])

  useEffect(() => () => revokeLocalUrls(), [revokeLocalUrls])

  const discardQueue = async () => {
    try {
      await clearOutbox(current.id)
      setPending(0)
      setFailed(0)
      setSyncError(null)
      setCurrent((previous) => ({
        ...previous,
        photos: (previous.photos ?? []).filter((photo) => !photo.id.startsWith('local-')),
      }))
      message.success('Antrean offline dihapus')
    } catch {
      message.error('Gagal menghapus antrean offline')
    }
  }

  const changeUnit = async (next: MeasureUnit) => {
    const previous = unit
    setUnit(next)
    if (completed) return
    try {
      const { data } = await axiosIns.put<MeasurementSessionDto>(
        `/api/measure/sessions/${current.id}`,
        { unit: next }
      )
      setCurrent(data)
    } catch (error) {
      setUnit(previous)
      message.error(getApiError(error))
    }
  }

  const handleCaptured = (result: CaptureResult) => {
    if (!captureSide) return
    setCaptureSide(null)
    setMeasure({
      side: captureSide,
      imageUrl: URL.createObjectURL(result.file),
      captured: result,
      revokeOnClose: true,
    })
  }

  const openExisting = (photo: MeasurementPhotoDto) => {
    const points = (photo.points ?? {}) as Record<string, any>
    const reference = points.reference ?? {}
    const corners = Array.isArray(reference.corners)
      ? reference.corners
          .filter((point: unknown): point is { x: number; y: number } =>
            Boolean(point && typeof point === 'object' && 'x' in point && 'y' in point)
          )
          .map((point: { x: number; y: number }) => ({ x: Number(point.x), y: Number(point.y) }))
      : []
    const lines: MeasureInitial['lines'] = {}
    for (const axis of sideAxes(photo.side)) {
      const line = points.lines?.[axis]
      if (line?.a && line?.b) lines[axis] = [line.a, line.b]
    }
    setMeasure({
      side: photo.side,
      imageUrl: photoUrl(photo.path),
      photoId: photo.id,
      initial: {
        referenceType: (photo.referenceType ??
          reference.type ??
          'id1') as MeasureInitial['referenceType'],
        referenceWidthMm: numeric(photo.referenceWidthMm),
        referenceHeightMm: numeric(photo.referenceHeightMm),
        corners,
        lines,
        values: photo.values,
      },
    })
  }

  const closeMeasure = () => {
    if (measure?.revokeOnClose) URL.revokeObjectURL(measure.imageUrl)
    setMeasure(null)
  }

  const queueOfflinePhoto = async (payload: MeasureSavePayload) => {
    if (!measure) return
    const existing = photosBySide.get(measure.side)
    const file = measure.captured?.file
    if (!file && !existing) {
      throw new Error('Foto belum tersedia untuk disimpan offline.')
    }

    const path = file ? URL.createObjectURL(file) : existing!.path
    if (file) localUrlsRef.current.push(path)
    const now = new Date().toISOString()
    const localPhoto: MeasurementPhotoDto = {
      id: `local-${crypto.randomUUID()}`,
      sessionId: current.id,
      side: measure.side,
      path,
      referenceType: payload.referenceType,
      referenceWidthMm: payload.referenceWidthMm ?? null,
      referenceHeightMm: payload.referenceHeightMm ?? null,
      scalePxPerMm: payload.scalePxPerMm,
      points: payload.points,
      values: payload.values,
      method: payload.method,
      accuracyPct: payload.accuracyPct,
      meta: { ...(measure.captured?.meta ?? {}), savedAt: now, offline: true },
      createdAt: now,
      updatedAt: now,
    }

    const fields: Record<string, string> = {
      side: measure.side,
      values: JSON.stringify(payload.values),
      points: JSON.stringify(payload.points),
      referenceType: payload.referenceType,
      scalePxPerMm: String(payload.scalePxPerMm),
      accuracyPct: String(payload.accuracyPct),
      method: payload.method,
      meta: JSON.stringify({ ...(measure.captured?.meta ?? {}), savedAt: now }),
    }
    if (payload.referenceWidthMm) fields.referenceWidthMm = String(payload.referenceWidthMm)
    if (payload.referenceHeightMm) fields.referenceHeightMm = String(payload.referenceHeightMm)

    await enqueue({
      type: 'photo',
      sessionId: current.id,
      side: measure.side,
      fields,
      blob: file,
      fileName: file ? `ukur-${measure.side}.jpg` : undefined,
    })
    setCurrent((previous) => ({
      ...previous,
      photos: [...previous.photos.filter((photo) => photo.side !== measure.side), localPhoto],
    }))
    setPending(await countOutbox(current.id))
    message.warning('Offline — ukuran tersimpan di HP dan akan disinkronkan otomatis.')
    closeMeasure()
  }

  const saveMeasurement = async (payload: MeasureSavePayload) => {
    if (!measure) return
    setSaving(true)
    try {
      const form = new FormData()
      if (measure.captured?.file) form.append('photo', measure.captured.file)
      form.append('side', measure.side)
      form.append('values', JSON.stringify(payload.values))
      form.append('points', JSON.stringify(payload.points))
      form.append('referenceType', payload.referenceType)
      if (payload.referenceWidthMm)
        form.append('referenceWidthMm', String(payload.referenceWidthMm))
      if (payload.referenceHeightMm)
        form.append('referenceHeightMm', String(payload.referenceHeightMm))
      form.append('scalePxPerMm', String(payload.scalePxPerMm))
      form.append('accuracyPct', String(payload.accuracyPct))
      form.append('method', payload.method)
      form.append(
        'meta',
        JSON.stringify({
          ...(measure.captured?.meta ?? {}),
          savedAt: new Date().toISOString(),
        })
      )

      const { data } = await axiosIns.post<{ session: MeasurementSessionDto }>(
        `/api/measure/sessions/${current.id}/photos`,
        form
      )
      setCurrent(data.session)
      message.success(`Ukuran sisi ${SIDE_LABELS[measure.side].toLowerCase()} tersimpan`)
      closeMeasure()
    } catch (error) {
      if (!navigator.onLine || isNetworkError(error)) {
        try {
          await queueOfflinePhoto(payload)
        } catch (queueError) {
          message.error(
            queueError instanceof Error ? queueError.message : 'Gagal menyimpan offline'
          )
        }
        return
      }
      message.error(getApiError(error))
    } finally {
      setSaving(false)
    }
  }

  const downloadAnnotation = async (photo: MeasurementPhotoDto) => {
    try {
      await downloadAnnotatedPhoto(photo, unit)
      message.success('Foto beranotasi diunduh')
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Gagal membuat anotasi')
    }
  }

  const deletePhoto = async (photo: MeasurementPhotoDto) => {
    try {
      const { data } = await axiosIns.delete<{ session: MeasurementSessionDto }>(
        `/api/measure/sessions/${current.id}/photos/${photo.id}`
      )
      setCurrent(data.session)
      message.success('Foto dihapus')
    } catch (error) {
      message.error(getApiError(error))
    }
  }

  const completeSession = async () => {
    setCompleting(true)
    try {
      const { data } = await axiosIns.post<MeasurementSessionDto>(
        `/api/measure/sessions/${current.id}/complete`
      )
      setCurrent(data)
      message.success('Pengukuran selesai')
    } catch (error) {
      if (!navigator.onLine || isNetworkError(error)) {
        try {
          await enqueue({ type: 'complete', sessionId: current.id })
          const dimensions = sufficiency.dimensions
          setCurrent((previous) => ({
            ...previous,
            status: 'completed',
            completedAt: new Date().toISOString(),
            lengthCm: dimensions.length === null ? previous.lengthCm : dimensions.length / 10,
            widthCm: dimensions.width === null ? previous.widthCm : dimensions.width / 10,
            heightCm: dimensions.height === null ? previous.heightCm : dimensions.height / 10,
          }))
          setPending(await countOutbox(current.id))
          message.warning('Selesai offline — hasil akan disinkronkan saat online.')
        } catch {
          message.error('Gagal menyimpan status selesai offline')
        }
        return
      }
      message.error(getApiError(error))
    } finally {
      setCompleting(false)
    }
  }

  const deleteAr = async () => {
    try {
      const { data } = await axiosIns.delete<MeasurementSessionDto>(
        `/api/measure/sessions/${current.id}/ar`
      )
      setCurrent(data)
      message.success('Hasil AR dihapus')
    } catch (error) {
      message.error(getApiError(error))
    }
  }

  const reopenSession = async () => {
    try {
      const { data } = await axiosIns.post<MeasurementSessionDto>(
        `/api/measure/sessions/${current.id}/reopen`
      )
      setCurrent(data)
      message.success('Sesi dibuka kembali sebagai draf')
    } catch (error) {
      message.error(getApiError(error))
    }
  }

  const printSummary = () => {
    printMeasurementSummary(current, sufficiency, unit)
  }

  const measuredCount = ['length', 'width', 'height'].filter(
    (axis) => sufficiency.dimensions[axis as 'length'] !== null
  ).length

  return (
    <div className="measure-session-page">
      <Head title={`Ukur ${current.name}`} />

      <div className="measure-session-header">
        <Button type="text" icon={<ArrowLeft size={18} />} onClick={() => router.visit('/measure')}>
          Kembali
        </Button>
        <div className="measure-session-title">
          <Space wrap>
            <Typography.Title level={3} style={{ margin: 0 }}>
              {current.name}
            </Typography.Title>
            <Tag color={completed ? 'green' : 'blue'}>{completed ? 'Selesai' : 'Draf'}</Tag>
          </Space>
          <Typography.Text type="secondary">
            {current.photos?.length ?? 0} dari 6 foto · {measuredCount} dari 3 dimensi
          </Typography.Text>
        </div>
        <Space wrap>
          <Segmented
            value={unit}
            onChange={(value) => changeUnit(value as MeasureUnit)}
            options={[
              { label: 'cm', value: 'cm' },
              { label: 'mm', value: 'mm' },
            ]}
          />
          {webxr?.supported && !completed && (
            <Button
              type="primary"
              ghost
              icon={<ScanLine size={16} />}
              onClick={() => setArOpen(true)}
            >
              Ukur dengan AR
            </Button>
          )}
          <Button icon={<BookOpen size={16} />} onClick={() => setOnboardingOpen(true)}>
            Panduan
          </Button>
          <MeasureThemeToggle />
        </Space>
      </div>

      <Progress
        percent={Math.round(((current.photos?.length ?? 0) / 6) * 100)}
        showInfo={false}
        strokeColor={{ '0%': '#8b5cf6', '100%': '#22c55e' }}
        style={{ marginBottom: 16 }}
      />

      {(!online || pending > 0) && (
        <div className={`measure-offline-banner${online ? ' is-online' : ''}`}>
          {online ? <CloudUpload size={18} /> : <WifiOff size={18} />}
          <div>
            <strong>
              {online
                ? `${pending} perubahan menunggu sinkron`
                : 'Mode offline — perubahan disimpan di HP'}
            </strong>
            <span>
              {online
                ? 'Klik Sinkronkan atau biarkan terkirim otomatis saat koneksi stabil.'
                : 'Foto, ukuran, dan hasil AR akan dikirim otomatis saat online.'}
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
          {pending > 0 && (
            <Popconfirm
              title="Hapus antrean offline?"
              description="Perubahan yang belum terkirim akan hilang."
              okText="Hapus"
              cancelText="Batal"
              okButtonProps={{ danger: true }}
              onConfirm={discardQueue}
            >
              <Button size="small" type="text" danger>
                Hapus
              </Button>
            </Popconfirm>
          )}
        </div>
      )}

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

      {syncError && (
        <Alert
          type="warning"
          showIcon
          closable
          style={{ marginBottom: 12 }}
          title="Sebagian antrean gagal disinkronkan"
          description={syncError}
          onClose={() => setSyncError(null)}
        />
      )}

      {sufficiency.warnings.length > 0 && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 12 }}
          title="Ada ukuran yang tidak konsisten"
          description={
            <ul className="measure-warning-list">
              {sufficiency.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          }
        />
      )}

      <div className="measure-session-layout">
        <section className="measure-sides">
          <div className="measure-section-head">
            <div>
              <Typography.Title level={4} style={{ margin: 0 }}>
                Foto per sisi
              </Typography.Title>
              <Typography.Text type="secondary">
                Depan + Kanan sudah cukup untuk P × L × T. Sisi lain untuk verifikasi.
              </Typography.Text>
            </div>
            {suggested && !completed && (
              <Button
                type="primary"
                ghost
                icon={<Camera size={16} />}
                onClick={() => setCaptureSide(suggested)}
              >
                Disarankan: {SIDE_LABELS[suggested]}
              </Button>
            )}
          </div>

          <div className="measure-side-grid">
            {SIDES.map((side) => {
              const photo = photosBySide.get(side)
              const axes = sideAxes(side)
              const highlighted = suggested === side && !photo
              return (
                <article
                  key={side}
                  className={`measure-side-card${photo ? ' is-done' : ''}${highlighted ? ' is-suggested' : ''}`}
                >
                  <div className="measure-side-thumb">
                    {photo ? (
                      <img src={photoUrl(photo.path)} alt={`Foto sisi ${SIDE_LABELS[side]}`} />
                    ) : (
                      <div className="measure-side-placeholder">
                        {side === 'front' || side === 'back'
                          ? 'X × Z'
                          : side === 'right' || side === 'left'
                            ? 'Y × Z'
                            : 'X × Y'}
                      </div>
                    )}
                    {photo && (
                      <span className="measure-side-done-badge">
                        <CheckCircle2 size={14} />
                      </span>
                    )}
                  </div>
                  <div className="measure-side-body">
                    <div className="measure-side-title">
                      <strong>{SIDE_LABELS[side]}</strong>
                      {highlighted && <Tag color="purple">Disarankan</Tag>}
                    </div>
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {axes.map((axis) => AXIS_LABELS[axis]).join(' × ')}
                    </Typography.Text>
                    {photo ? (
                      <div className="measure-side-values">
                        {axes.map((axis) => (
                          <span key={axis}>
                            {AXIS_LABELS[axis]}{' '}
                            <strong>{formatMm(photo.values?.[axis], unit)}</strong>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="measure-side-values is-empty">Belum ada foto</div>
                    )}
                    <div className="measure-side-actions">
                      {!completed && (
                        <Button
                          size="small"
                          type={photo ? 'default' : 'primary'}
                          icon={photo ? <RefreshCcw size={14} /> : <Camera size={14} />}
                          onClick={() => (photo ? openExisting(photo) : setCaptureSide(side))}
                        >
                          {photo ? 'Ukur ulang' : 'Ambil foto'}
                        </Button>
                      )}
                      {photo && (
                        <Button
                          size="small"
                          type="text"
                          icon={<Download size={14} />}
                          aria-label={`Unduh foto beranotasi sisi ${SIDE_LABELS[side]}`}
                          onClick={() => downloadAnnotation(photo)}
                        />
                      )}
                      {photo && !completed && (
                        <Popconfirm
                          title="Hapus foto sisi ini?"
                          okText="Hapus"
                          cancelText="Batal"
                          okButtonProps={{ danger: true }}
                          onConfirm={() => deletePhoto(photo)}
                        >
                          <Button size="small" type="text" danger icon={<Trash2 size={14} />} />
                        </Popconfirm>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>

          {current.notes && (
            <Alert
              type="info"
              showIcon
              style={{ marginTop: 12 }}
              title="Catatan"
              description={current.notes}
            />
          )}

          <div className="measure-photo-tips">
            <ImagePlus size={18} />
            <div>
              <strong>Tips foto</strong>
              <span>
                Kamera tegak lurus, referensi dan objek sebidang, seluruh referensi masuk bingkai.
                Untuk benda tebal, letakkan referensi sejajar sisi yang diukur.
              </span>
            </div>
          </div>
        </section>

        <aside className="measure-summary-card">
          <div className="measure-summary-head">
            <Typography.Title level={4} style={{ margin: 0 }}>
              Ringkasan
            </Typography.Title>
            {sufficiency.complete ? (
              <Tag color="green">Lengkap</Tag>
            ) : (
              <Tag>{sufficiency.missing.length} dimensi kurang</Tag>
            )}
          </div>

          {current.arMeasurement && (
            <div className="measure-ar-summary">
              <ScanLine size={18} />
              <div>
                <strong>{current.arMeasurement.label ?? 'WebXR AR'}</strong>
                <span>
                  {formatMm(numeric(current.arMeasurement.lengthMm), unit)} ×{' '}
                  {formatMm(numeric(current.arMeasurement.widthMm), unit)} ×{' '}
                  {formatMm(numeric(current.arMeasurement.heightMm), unit)}
                </span>
              </div>
              {!completed && (
                <Button size="small" type="text" danger onClick={deleteAr}>
                  Hapus
                </Button>
              )}
            </div>
          )}

          <Summary3D
            lengthMm={sufficiency.dimensions.length}
            widthMm={sufficiency.dimensions.width}
            heightMm={sufficiency.dimensions.height}
            unit={unit}
          />

          <div className="measure-summary-table">
            {(['length', 'width', 'height'] as const).map((axis) => {
              const source = sufficiency.sources[axis]
              return (
                <div
                  key={axis}
                  className={`measure-summary-row${source.valueMm === null ? ' is-missing' : ''}`}
                >
                  <div>
                    <strong>{AXIS_LABELS[axis]}</strong>
                    <small>{source.label}</small>
                  </div>
                  <div className="measure-summary-value">
                    <strong>{formatMm(source.valueMm, unit)}</strong>
                    {source.accuracyPct !== null && <small>±{source.accuracyPct}%</small>}
                  </div>
                </div>
              )
            })}
          </div>

          {!sufficiency.complete && (
            <Alert
              type="info"
              showIcon
              style={{ marginTop: 12 }}
              title={missingDimensionMessage(sufficiency) ?? 'Dimensi belum lengkap'}
              description={
                suggested
                  ? `Saran berikutnya: foto tampak ${SIDE_LABELS[suggested].toLowerCase()}.`
                  : undefined
              }
            />
          )}

          {completed ? (
            <div className="measure-complete-box">
              <CheckCircle2 size={22} />
              <div>
                <strong>Pengukuran selesai</strong>
                <span>
                  {current.completedAt
                    ? new Date(current.completedAt).toLocaleString('id-ID')
                    : 'Tersimpan'}
                </span>
              </div>
              <Button size="small" icon={<RotateCcw size={14} />} onClick={reopenSession}>
                Buka lagi
              </Button>
            </div>
          ) : (
            <Button
              type="primary"
              block
              size="large"
              icon={<CheckCircle2 size={18} />}
              loading={completing}
              disabled={!sufficiency.complete}
              onClick={completeSession}
              style={{ marginTop: 12 }}
            >
              Selesaikan pengukuran
            </Button>
          )}

          <Divider style={{ margin: '14px 0' }} />

          <Space orientation="vertical" size={8} style={{ width: '100%' }}>
            <Button
              block
              icon={<Printer size={16} />}
              onClick={printSummary}
              disabled={!sufficiency.complete}
            >
              Cetak / Simpan PDF
            </Button>
            <Button
              block
              icon={<Download size={16} />}
              disabled={!sufficiency.complete}
              onClick={() =>
                window.location.assign(`/api/measure/sessions/${current.id}/export.json`)
              }
            >
              Unduh JSON
            </Button>
            <Button
              block
              icon={<FileJson size={16} />}
              disabled={!sufficiency.complete}
              onClick={() =>
                window.location.assign(`/api/measure/sessions/${current.id}/export.csv`)
              }
            >
              Unduh CSV
            </Button>
          </Space>

          <div className="measure-summary-disclaimer">
            <Ruler size={14} />
            <span>
              Estimasi ±
              {current.accuracyPct ? Number(current.accuracyPct).toLocaleString('id-ID') : '1–3'}%.
              Bukan pengganti alat ukur resmi.
            </span>
          </div>
        </aside>
      </div>

      <CameraCaptureModal
        open={captureSide !== null}
        side={captureSide ?? 'front'}
        onCancel={() => setCaptureSide(null)}
        onCaptured={handleCaptured}
      />

      <MeasureWorkspaceModal
        open={measure !== null}
        imageUrl={measure?.imageUrl ?? null}
        side={measure?.side ?? 'front'}
        unit={unit}
        initial={measure?.initial}
        saving={saving}
        onCancel={closeMeasure}
        onSave={saveMeasurement}
      />

      <ArMeasureModal
        open={arOpen}
        sessionId={current.id}
        unit={unit}
        onClose={() => setArOpen(false)}
        onFallback={() => {
          setArOpen(false)
          setCaptureSide(suggested ?? 'front')
        }}
        onSaved={(next) => {
          setCurrent(next)
          setArOpen(false)
          message.success('Hasil AR tersimpan')
        }}
        onQueued={async (values, accuracyPct, trackingQuality) => {
          const measuredAt = new Date().toISOString()
          setCurrent((previous) => ({
            ...previous,
            arMeasurement: {
              lengthMm: values.length,
              widthMm: values.width,
              heightMm: values.height,
              accuracyPct,
              method: 'webxr',
              label: 'WebXR AR',
              trackingQuality,
              measuredAt,
            },
          }))
          await enqueue({
            type: 'ar',
            sessionId: current.id,
            fields: {
              lengthMm: String(values.length),
              widthMm: String(values.width),
              heightMm: String(values.height),
              accuracyPct: String(accuracyPct),
              method: 'webxr',
              trackingQuality,
              measuredAt,
            },
          })
          setPending(await countOutbox(current.id))
          message.warning('Offline — hasil AR tersimpan di HP dan akan disinkronkan.')
        }}
      />

      <OutboxDetails
        open={queueOpen}
        sessionId={current.id}
        onClose={() => setQueueOpen(false)}
        onChanged={() => {
          void refreshPending()
          void syncNow()
        }}
      />

      <MeasureOnboarding open={onboardingOpen} onClose={() => setOnboardingOpen(false)} />
    </div>
  )
}

function printMeasurementSummary(
  session: MeasurementSessionDto,
  sufficiency: ReturnType<typeof computeSufficiency>,
  unit: MeasureUnit
) {
  const rows = (['length', 'width', 'height'] as const)
    .map((axis) => {
      const source = sufficiency.sources[axis]
      return `<tr><td>${AXIS_LABELS[axis]}</td><td><strong>${formatMm(source.valueMm, unit)}</strong></td><td>${source.label}</td><td>${source.accuracyPct ?? '—'}%</td></tr>`
    })
    .join('')
  const photos = (session.photos ?? [])
    .map(
      (photo) =>
        `<figure><img src="${new URL(photoUrl(photo.path), window.location.origin).href}" /><figcaption>${SIDE_LABELS[photo.side]}</figcaption></figure>`
    )
    .join('')

  const win = window.open('', '_blank', 'width=900,height=1000')
  if (!win) return
  win.document.write(`<!doctype html>
<html lang="id"><head><meta charset="utf-8" /><title>${escapeHtml(session.name)} — DSI Measure</title>
<style>
  @page { margin: 16mm; }
  body { font-family: system-ui, -apple-system, Segoe UI, sans-serif; color: #1f2937; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .muted { color: #6b7280; font-size: 12px; }
  table { width: 100%; border-collapse: collapse; margin: 18px 0; font-size: 13px; }
  th, td { border-bottom: 1px solid #e5e7eb; padding: 8px 6px; text-align: left; }
  th { background: #f5f3ff; }
  .photos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  figure { margin: 0; }
  img { width: 100%; border-radius: 8px; border: 1px solid #e5e7eb; }
  figcaption { font-size: 11px; color: #6b7280; margin-top: 3px; }
  .note { margin-top: 18px; padding: 10px; background: #f9fafb; border-radius: 8px; font-size: 11px; color: #4b5563; }
  @media print { .no-print { display: none; } }
</style></head>
<body>
  <h1>${escapeHtml(session.name)}</h1>
  <div class="muted">DSI Purchase · ${new Date().toLocaleString('id-ID')} · ${session.photos?.length ?? 0} foto</div>
  <table><thead><tr><th>Dimensi</th><th>Nilai</th><th>Sumber</th><th>Estimasi akurasi</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="photos">${photos}</div>
  <div class="note">Hasil bersifat estimasi. Metode referensi ±1–3% untuk benda datar/kecil; akurasi menurun bila objek tidak sebidang dengan referensi atau foto tidak tegak lurus.</div>
  <p class="no-print"><button onclick="window.print()">Cetak / Simpan sebagai PDF</button></p>
</body></html>`)
  win.document.close()
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
