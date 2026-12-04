import type { AiPurchaseItem, SupplierPurchase } from '#types/model.type'
import type { PaginatedResponse } from '#types/lucid.type'
import { router } from '@inertiajs/react'
import {
  Alert,
  Button,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Tag,
  Typography,
} from 'antd'
import imageCompression from 'browser-image-compression'
import { ArrowLeft, Camera, CheckCircle2, Plus, Ruler, ScanText, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { ProductCategorySelect } from '~/components/selects/product-category-select'
import { CameraCaptureModal, type CaptureResult } from '~/components/measure/camera_capture_modal'
import {
  MeasureWorkspaceModal,
  type MeasureSavePayload,
} from '~/components/measure/measure_workspace_modal'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import { formatMm } from '~/lib/measure-core'
import {
  deleteQuickItem,
  listQuickItems,
  saveQuickItem,
  type QuickOutboxItem,
} from '~/lib/offline/db'
import { syncQuickItems } from '~/lib/offline/sync'
import { getApiError } from './purchase-ai-utils'

type Props = {
  purchase: SupplierPurchase
  items: PaginatedResponse<AiPurchaseItem>
}

type Pending = {
  clientId: string
  capture: CaptureResult
  measure: MeasureSavePayload
}

type QuickPhoto = {
  id: string
  file: File
  previewUrl: string
  type: 'main' | 'measure' | 'label' | 'detail' | 'other'
  primary: boolean
}

type CheckValues = {
  name: string
  code?: string
  categoryId: string
  qty: number
  pricePerUnit: number
  lengthCm: number
  widthCm: number
  heightCm: number
  diameterCm?: number
  moq?: number
  notes?: string
}

export function QuickCapturePage({ purchase, items: initialItems }: Props) {
  const { message } = useMessage()
  const [items, setItems] = useState<AiPurchaseItem[]>(initialItems.data)
  const [meta, setMeta] = useState(initialItems.meta)
  const [loadingMore, setLoadingMore] = useState(false)
  const [captureOpen, setCaptureOpen] = useState(false)
  const [extraCaptureOpen, setExtraCaptureOpen] = useState(false)
  const [photos, setPhotos] = useState<QuickPhoto[]>([])
  const [pending, setPending] = useState<Pending | null>(null)
  const [checkOpen, setCheckOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [localItems, setLocalItems] = useState<QuickOutboxItem[]>([])
  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  )
  const [syncing, setSyncing] = useState(false)
  const [authRequired, setAuthRequired] = useState(false)
  const [labelOpen, setLabelOpen] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [scanError, setScanError] = useState<string | null>(null)
  const [form] = Form.useForm<CheckValues>()

  const refreshLocal = async () => {
    setLocalItems(await listQuickItems(purchase.id))
  }

  const discardQuick = async (item: QuickOutboxItem) => {
    await deleteQuickItem(item.id)
    await refreshLocal()
    message.warning('Produk lokal dibuang.')
  }

  const syncNow = async () => {
    if (!navigator.onLine) return
    setSyncing(true)
    try {
      const result = await syncQuickItems()
      await refreshLocal()
      setAuthRequired(result.authRequired)
      if (result.synced > 0) {
        message.success(`${result.synced} produk offline tersinkron`)
        router.reload({ only: ['purchase'] })
      }
      if (!result.authRequired && result.errors.length) message.error(result.errors[0])
    } catch (error) {
      message.error(getApiError(error))
    } finally {
      setSyncing(false)
    }
  }

  const retryQuick = async (item: QuickOutboxItem) => {
    await saveQuickItem({ ...item, status: 'pending', nextAttemptAt: undefined })
    await syncNow()
  }

  useEffect(() => {
    const updateOnline = () => {
      setOnline(navigator.onLine)
      if (navigator.onLine) void syncNow()
    }
    void refreshLocal()
    if (navigator.onLine) void syncNow()
    window.addEventListener('online', updateOnline)
    window.addEventListener('offline', updateOnline)
    return () => {
      window.removeEventListener('online', updateOnline)
      window.removeEventListener('offline', updateOnline)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purchase.id])

  const totalPhotos = useMemo(
    () =>
      items.reduce((total, item) => total + (item.photos?.length ?? (item.frontImage ? 1 : 0)), 0),
    [items]
  )

  const revokePhotos = (list: QuickPhoto[]) => {
    for (const photo of list) URL.revokeObjectURL(photo.previewUrl)
  }

  const onCaptured = (capture: CaptureResult) => {
    setCaptureOpen(false)
    const previewUrl = URL.createObjectURL(capture.file)
    setPhotos([
      {
        id: crypto.randomUUID(),
        file: capture.file,
        previewUrl,
        type: 'measure',
        primary: true,
      },
    ])
    setPending({
      clientId: crypto.randomUUID(),
      capture: { ...capture, previewUrl },
      measure: null as unknown as MeasureSavePayload,
    })
  }

  const onExtraCaptured = (capture: CaptureResult) => {
    setExtraCaptureOpen(false)
    if (photos.length >= 10) {
      message.warning('Maksimal 10 foto per produk.')
      return
    }
    setPhotos((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        file: capture.file,
        previewUrl: URL.createObjectURL(capture.file),
        type: 'detail',
        primary: false,
      },
    ])
  }

  const openCheck = (measure: MeasureSavePayload) => {
    const lengthCm = measure.values.length ? Number((measure.values.length / 10).toFixed(2)) : 0
    const widthCm = measure.values.width ? Number((measure.values.width / 10).toFixed(2)) : 0
    const heightCm = measure.values.height ? Number((measure.values.height / 10).toFixed(2)) : 0
    setPending((current) => (current ? { ...current, measure } : current))
    form.setFieldsValue({
      name: '',
      code: '',
      categoryId: '',
      qty: 1,
      pricePerUnit: 0,
      lengthCm,
      widthCm,
      heightCm,
      diameterCm: 0,
      moq: 0,
      notes: '',
    })
    setCheckOpen(true)
  }

  const scanLabel = async (capture: CaptureResult) => {
    setLabelOpen(false)
    setScanError(null)
    if (photos.length < 10) {
      setPhotos((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          file: capture.file,
          previewUrl: URL.createObjectURL(capture.file),
          type: 'label',
          primary: false,
        },
      ])
    }
    setScanning(true)
    try {
      const body = new FormData()
      body.append('photo', capture.file)
      const { data } = await axiosIns.post<{
        name?: string | null
        code?: string | null
        lengthCm?: number | null
        widthCm?: number | null
        heightCm?: number | null
        priceRmb?: number | null
        moq?: number | null
        notes?: string | null
        confidence?: number | null
      }>(`/api/purchase-ai/${purchase.id}/scan-label`, body)
      const values: Partial<CheckValues> = {}
      if (data.name) values.name = data.name
      if (data.code) values.code = data.code
      if (data.lengthCm) values.lengthCm = data.lengthCm
      if (data.widthCm) values.widthCm = data.widthCm
      if (data.heightCm) values.heightCm = data.heightCm
      if (data.priceRmb !== null && data.priceRmb !== undefined) values.pricePerUnit = data.priceRmb
      if (data.moq) values.moq = data.moq
      if (data.notes) values.notes = data.notes
      form.setFieldsValue(values)
      message.success(
        `Label terbaca${data.confidence ? ` (${Math.round(data.confidence * 100)}%)` : ''}. Periksa dan edit jika perlu.`
      )
    } catch (error) {
      setScanError(getApiError(error))
      message.warning('Scan label gagal. Isi manual tetap bisa dipakai.')
    } finally {
      setScanning(false)
    }
  }

  const copyPrevious = () => {
    const lastServer = items[items.length - 1]
    if (lastServer) {
      const prediction = lastServer.editedResult ?? lastServer.aiResult
      const measurement = lastServer.measurement as Record<string, any> | null
      form.setFieldsValue({
        categoryId: prediction?.categoryId ?? '',
        qty: lastServer.qty,
        pricePerUnit: Number(lastServer.pricePerUnit),
        lengthCm: Number(measurement?.lengthCm ?? prediction?.lengthCm ?? 0),
        widthCm: Number(measurement?.widthCm ?? prediction?.widthCm ?? 0),
        heightCm: Number(measurement?.heightCm ?? prediction?.heightCm ?? 0),
        diameterCm: Number(measurement?.diameterCm ?? prediction?.diameterCm ?? 0),
        moq: Number(prediction?.moq ?? 0),
        notes: prediction?.notes ?? '',
      })
      return
    }
    const lastLocal = localItems[localItems.length - 1]
    if (!lastLocal) return
    form.setFieldsValue({
      qty: Number(lastLocal.fields.qty) || 1,
      pricePerUnit: Number(lastLocal.fields.pricePerUnit) || 0,
      lengthCm: Number(lastLocal.fields.lengthCm) || 0,
      widthCm: Number(lastLocal.fields.widthCm) || 0,
      heightCm: Number(lastLocal.fields.heightCm) || 0,
      diameterCm: Number(lastLocal.fields.diameterCm) || 0,
      moq: Number(lastLocal.fields.moq) || 0,
      notes: lastLocal.fields.notes ?? '',
    })
  }

  const save = async (next: boolean) => {
    if (!pending) return
    let values: CheckValues
    try {
      values = await form.validateFields()
    } catch {
      return
    }
    setSaving(true)

    let photosToSave = photos
    try {
      photosToSave = await Promise.all(
        photos.map(async (photo) => {
          const file = await imageCompression(photo.file, {
            maxSizeMB: 1.5,
            maxWidthOrHeight: 2200,
          })
          return file === photo.file ? photo : { ...photo, file }
        })
      )
    } catch {
      photosToSave = photos
    }

    const finish = () => {
      setCheckOpen(false)
      revokePhotos(photos)
      setPhotos([])
      setPending(null)
      if (next) setCaptureOpen(true)
      else router.visit(`/purchase-ai/${purchase.id}`)
    }

    const fields: Record<string, string> = {
      name: values.name.trim(),
      categoryId: values.categoryId,
      qty: String(values.qty),
      pricePerUnit: String(values.pricePerUnit || 0),
      lengthCm: String(values.lengthCm || 0),
      widthCm: String(values.widthCm || 0),
      heightCm: String(values.heightCm || 0),
      diameterCm: String(values.diameterCm || 0),
      moq: String(values.moq || 0),
      notes: values.notes?.trim() ?? '',
      photoTypes: JSON.stringify(photosToSave.map((photo) => photo.type)),
      primaryIndex: String(
        Math.max(
          0,
          photosToSave.findIndex((photo) => photo.primary)
        )
      ),
      measurement: JSON.stringify({
        lengthCm: values.lengthCm || undefined,
        widthCm: values.widthCm || undefined,
        heightCm: values.heightCm || undefined,
        diameterCm: values.diameterCm || undefined,
        accuracyCm: pending.measure.accuracyPct
          ? Number(
              (
                (Math.max(values.lengthCm, values.widthCm, values.heightCm, 1) *
                  pending.measure.accuracyPct) /
                100
              ).toFixed(2)
            )
          : undefined,
        accuracyPct: pending.measure.accuracyPct,
        method: 'manual_photo',
        scalePxPerMm: pending.measure.scalePxPerMm,
        referenceType: pending.measure.referenceType,
        referenceWidthMm: pending.measure.referenceWidthMm,
        referenceHeightMm: pending.measure.referenceHeightMm,
        reference: pending.measure.points,
        measuredAt: new Date().toISOString(),
      }),
    }
    if (values.code?.trim()) fields.code = values.code.trim()

    const queue = async () => {
      const record: QuickOutboxItem = {
        id: pending.clientId,
        purchaseId: purchase.id,
        fields,
        photos: photosToSave.map((photo) => ({
          blob: photo.file,
          fileName: `ukur-${photo.type}-${photo.id}.jpg`,
          type: photo.type,
        })),
        createdAt: Date.now(),
        attempts: 0,
      }
      await saveQuickItem(record)
      setLocalItems((current) => [...current, record])
      message.warning('Offline — produk disimpan di HP dan akan disinkronkan.')
      finish()
    }

    try {
      if (!navigator.onLine) {
        await queue()
        return
      }

      const formData = new FormData()
      formData.append('clientId', pending.clientId)
      for (const [key, value] of Object.entries(fields)) formData.append(key, value)
      for (const photo of photosToSave) formData.append('photos', photo.file)

      try {
        const { data } = await axiosIns.post<AiPurchaseItem>(
          `/api/purchase-ai/${purchase.id}/items/quick`,
          formData
        )
        setItems((current) => [...current, data])
        setMeta((current) => ({ ...current, total: current.total + 1 }))
        message.success('Produk tersimpan')
        finish()
      } catch (error) {
        if (isNetworkError(error)) {
          await queue()
          return
        }
        throw error
      }
    } catch (error) {
      message.error(getApiError(error))
    } finally {
      setSaving(false)
    }
  }

  const cancelPending = () => {
    revokePhotos(photos)
    setPhotos([])
    setPending(null)
    setCheckOpen(false)
  }

  return (
    <div className="quick-capture-page">
      <div className="quick-capture-head">
        <Button
          type="text"
          icon={<ArrowLeft size={18} />}
          onClick={() => router.visit(`/purchase-ai/${purchase.id}`)}
        >
          Kembali
        </Button>
        <div>
          <Typography.Title level={4} style={{ margin: 0 }}>
            Catat Produk Cepat
          </Typography.Title>
          <Typography.Text type="secondary">
            {purchase.supplier?.name ?? 'Pembelian'} · {meta.total + localItems.length} produk ·{' '}
            {totalPhotos} foto terlihat
          </Typography.Text>
        </div>
        <Tag color="green">Tanpa AI</Tag>
      </div>

      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 12 }}
        title="Foto → ukur referensi → simpan → produk berikutnya"
        description="Tidak menunggu AI. Foto dan dimensi bisa langsung dipakai untuk finalisasi pembelian."
      />

      {authRequired && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 12 }}
          title="Sesi login berakhir"
          description="Produk tetap tersimpan di perangkat. Login ulang, lalu sinkronkan lagi."
          action={
            <Button size="small" onClick={() => window.location.assign('/login')}>
              Login
            </Button>
          }
        />
      )}

      {(!online || localItems.length > 0) && (
        <div className="measure-offline-banner" style={{ marginBottom: 12 }}>
          {online ? <ArrowLeft size={16} /> : <Tag color="orange">Offline</Tag>}
          <div>
            <strong>
              {online
                ? `${localItems.length} produk menunggu sinkron`
                : `${localItems.length} produk tersimpan di HP`}
            </strong>
            <span>
              {online
                ? 'Klik Sinkronkan untuk mengirim ke server.'
                : 'Foto dan data aman sampai koneksi kembali.'}
            </span>
          </div>
          {online && localItems.length > 0 && (
            <Button size="small" type="primary" loading={syncing} onClick={syncNow}>
              Sinkronkan
            </Button>
          )}
        </div>
      )}

      <div className="quick-capture-list">
        {items.length === 0 && localItems.length === 0 ? (
          <div className="quick-capture-empty">
            <Ruler size={40} />
            <Typography.Text strong>Belum ada produk</Typography.Text>
            <Typography.Text type="secondary">Tekan tombol di bawah untuk mulai.</Typography.Text>
          </div>
        ) : (
          <>
            {localItems.map((item) => {
              const status = item.status ?? 'pending'
              return (
                <div key={item.id} className="quick-capture-item is-local">
                  <div className="quick-capture-thumb">
                    <LocalQuickThumb item={item} />
                  </div>
                  <div className="quick-capture-name">
                    <strong>{item.fields.name}</strong>
                    <span>
                      {formatMm((Number(item.fields.lengthCm) || 0) * 10, 'cm')} ×{' '}
                      {formatMm((Number(item.fields.widthCm) || 0) * 10, 'cm')} ×{' '}
                      {formatMm((Number(item.fields.heightCm) || 0) * 10, 'cm')} ·{' '}
                      {item.photos.length} foto
                    </span>
                  </div>
                  <Space size={4}>
                    <Tag color={status === 'failed' ? 'red' : 'orange'}>
                      {status === 'failed'
                        ? 'Gagal'
                        : status === 'blocked_auth'
                          ? 'Perlu login'
                          : 'Lokal'}
                    </Tag>
                    {status === 'failed' && (
                      <>
                        <Button size="small" type="text" onClick={() => retryQuick(item)}>
                          Coba lagi
                        </Button>
                        <Popconfirm
                          title="Buang produk lokal?"
                          description="Data dan foto yang belum terkirim akan hilang."
                          okText="Buang"
                          cancelText="Batal"
                          okButtonProps={{ danger: true }}
                          onConfirm={() => discardQuick(item)}
                        >
                          <Button size="small" type="text" danger>
                            Buang
                          </Button>
                        </Popconfirm>
                      </>
                    )}
                  </Space>
                </div>
              )
            })}
            {items.map((item, index) => {
              const prediction = item.editedResult ?? item.aiResult
              return (
                <div key={item.id} className="quick-capture-item">
                  <div className="quick-capture-thumb">
                    {item.frontImage ? (
                      <img src={`/${item.frontImage.path}`} alt={prediction?.name ?? 'Produk'} />
                    ) : (
                      <span>{index + 1}</span>
                    )}
                  </div>
                  <div className="quick-capture-name">
                    <strong>{prediction?.name ?? `Produk ${index + 1}`}</strong>
                    <span>
                      {formatMm((prediction?.lengthCm ?? 0) * 10, 'cm')} ×{' '}
                      {formatMm((prediction?.widthCm ?? 0) * 10, 'cm')} ×{' '}
                      {formatMm((prediction?.heightCm ?? 0) * 10, 'cm')}
                    </span>
                  </div>
                  <CheckCircle2 size={18} />
                </div>
              )
            })}
          </>
        )}
        {meta.currentPage < meta.lastPage && (
          <Button
            block
            loading={loadingMore}
            onClick={async () => {
              setLoadingMore(true)
              try {
                const { data } = await axiosIns.get<PaginatedResponse<AiPurchaseItem>>(
                  `/api/purchase-ai/${purchase.id}/items`,
                  { params: { page: meta.currentPage + 1, limit: meta.perPage } }
                )
                setItems((current) => [...current, ...data.data])
                setMeta(data.meta)
              } catch (error) {
                message.error(getApiError(error))
              } finally {
                setLoadingMore(false)
              }
            }}
          >
            Muat produk berikutnya ({meta.total - items.length} lagi)
          </Button>
        )}
      </div>

      <div className="quick-capture-action">
        <Button
          type="primary"
          size="large"
          block
          icon={<Camera size={20} />}
          onClick={() => setCaptureOpen(true)}
        >
          Produk Baru
        </Button>
        <Typography.Text type="secondary">
          {items.length ? 'Lanjut produk berikutnya tanpa menunggu AI.' : 'Mulai dari foto produk.'}
        </Typography.Text>
      </div>

      <CameraCaptureModal
        open={captureOpen}
        side="front"
        onCancel={() => setCaptureOpen(false)}
        onCaptured={onCaptured}
      />

      <CameraCaptureModal
        open={extraCaptureOpen}
        side="front"
        label="Foto tambahan"
        onCancel={() => setExtraCaptureOpen(false)}
        onCaptured={onExtraCaptured}
      />

      <CameraCaptureModal
        open={labelOpen}
        side="front"
        label="Scan Label"
        onCancel={() => setLabelOpen(false)}
        onCaptured={scanLabel}
      />

      <MeasureWorkspaceModal
        open={Boolean(pending && !checkOpen)}
        imageUrl={pending?.capture.previewUrl ?? null}
        side="front"
        unit="cm"
        onCancel={() => {
          revokePhotos(photos)
          setPhotos([])
          setPending(null)
        }}
        onSave={async (measure) => openCheck(measure)}
      />

      <Modal
        open={checkOpen}
        title="Cek & simpan produk"
        onCancel={cancelPending}
        footer={null}
        width={560}
        destroyOnHidden
        className="quick-check-modal"
      >
        <Form form={form} layout="vertical" requiredMark={false}>
          <Space wrap style={{ marginBottom: 10 }}>
            <Button
              size="small"
              icon={<ScanText size={14} />}
              loading={scanning}
              disabled={!online || photos.length >= 10}
              onClick={() => setLabelOpen(true)}
            >
              Scan Label
            </Button>
            <Button
              size="small"
              disabled={items.length === 0 && localItems.length === 0}
              onClick={copyPrevious}
            >
              Salin dari produk sebelumnya
            </Button>
          </Space>
          {scanError && (
            <Alert
              type="warning"
              showIcon
              closable
              style={{ marginBottom: 10 }}
              title="Scan label tidak berhasil"
              description={scanError}
              onClose={() => setScanError(null)}
            />
          )}
          <div className="quick-photo-gallery">
            <div className="quick-photo-head">
              <strong>Foto ({photos.length}/10)</strong>
              <Button
                size="small"
                icon={<Camera size={14} />}
                disabled={photos.length >= 10}
                onClick={() => setExtraCaptureOpen(true)}
              >
                Tambah Foto
              </Button>
            </div>
            <div className="quick-photo-grid">
              {photos.map((photo, index) => (
                <div
                  key={photo.id}
                  className={`quick-photo-card${photo.primary ? ' is-primary' : ''}`}
                >
                  <img src={photo.previewUrl} alt={`Foto ${index + 1}`} />
                  {index === 0 ? (
                    <Tag color="purple" className="quick-photo-type">
                      Ukur
                    </Tag>
                  ) : (
                    <Select
                      size="small"
                      value={photo.type}
                      className="quick-photo-type"
                      options={[
                        { value: 'label', label: 'Label' },
                        { value: 'detail', label: 'Detail' },
                        { value: 'other', label: 'Lainnya' },
                        { value: 'main', label: 'Utama' },
                      ]}
                      onChange={(type) =>
                        setPhotos((current) =>
                          current.map((item) => (item.id === photo.id ? { ...item, type } : item))
                        )
                      }
                    />
                  )}
                  <div className="quick-photo-actions">
                    <Button
                      size="small"
                      type={photo.primary ? 'primary' : 'text'}
                      onClick={() =>
                        setPhotos((current) =>
                          current.map((item) => ({ ...item, primary: item.id === photo.id }))
                        )
                      }
                    >
                      Utama
                    </Button>
                    {index > 0 && (
                      <Button
                        size="small"
                        type="text"
                        danger
                        icon={<Trash2 size={13} />}
                        onClick={() => {
                          URL.revokeObjectURL(photo.previewUrl)
                          setPhotos((current) => current.filter((item) => item.id !== photo.id))
                        }}
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <Form.Item
            label="Nama produk"
            name="name"
            rules={[{ required: true, message: 'Isi nama produk.' }]}
          >
            <Input size="large" placeholder="Contoh: Kabel USB-C 1m" />
          </Form.Item>
          <Form.Item label="Kode / SKU (opsional)" name="code">
            <Input size="large" placeholder="Contoh: KBL-001" />
          </Form.Item>
          <Form.Item label="Kategori (opsional)" name="categoryId">
            <ProductCategorySelect />
          </Form.Item>
          <div className="quick-check-dims">
            {(['lengthCm', 'widthCm', 'heightCm'] as const).map((name, index) => (
              <Form.Item key={name} label={['Panjang', 'Lebar', 'Tinggi'][index]} name={name}>
                <InputNumber min={0} step={0.1} addonAfter="cm" style={{ width: '100%' }} />
              </Form.Item>
            ))}
          </div>
          <div className="quick-check-dims quick-check-4">
            <Form.Item label="Diameter" name="diameterCm">
              <InputNumber min={0} step={0.1} addonAfter="cm" style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Qty" name="qty" rules={[{ required: true }]}>
              <InputNumber min={1} precision={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="MOQ" name="moq">
              <InputNumber min={0} precision={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Harga RMB" name="pricePerUnit">
              <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
            </Form.Item>
          </div>
          <Form.Item label="Catatan" name="notes">
            <Input.TextArea rows={2} placeholder="Warna, ukuran lain, atau catatan supplier" />
          </Form.Item>
          <Space orientation="vertical" size={8} style={{ width: '100%' }}>
            <Button
              type="primary"
              size="large"
              block
              loading={saving}
              icon={<Plus size={18} />}
              onClick={() => save(true)}
            >
              Simpan & Produk Berikutnya
            </Button>
            <Button size="large" block loading={saving} onClick={() => save(false)}>
              Simpan & Selesai
            </Button>
          </Space>
        </Form>
      </Modal>
    </div>
  )
}

function LocalQuickThumb({ item }: { item: QuickOutboxItem }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    const blob = item.photos[0]?.blob
    if (!blob) return
    const objectUrl = URL.createObjectURL(blob)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [item.photos])
  return url ? <img src={url} alt={item.fields.name} /> : <span>Lokal</span>
}
