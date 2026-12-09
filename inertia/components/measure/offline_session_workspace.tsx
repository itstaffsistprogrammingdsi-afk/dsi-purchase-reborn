import { Alert, Button, Modal, Popconfirm, Space, Tag, Typography } from 'antd'
import { Camera, CheckCircle2, CloudUpload, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  AXIS_LABELS,
  SIDE_LABELS,
  SIDES,
  computeSufficiency,
  formatMm,
  sideAxes,
  type MeasureSide,
} from '~/lib/measure-core'
import {
  deleteLocalSession,
  saveLocalSession,
  type LocalPhoto,
  type LocalSession,
} from '~/lib/offline/db'
import { syncLocalSession } from '~/lib/offline/sync'
import { classifySyncError } from '~/lib/offline/policy'
import { useMessage } from '~/context/message_provider'
import { getApiError } from '../purchase-ai/purchase-ai-utils'
import { CameraCaptureModal, type CaptureResult } from './camera_capture_modal'
import {
  MeasureWorkspaceModal,
  type MeasureInitial,
  type MeasureSavePayload,
} from './measure_workspace_modal'
import { Summary3D } from './summary_3d'

type Props = {
  session: LocalSession | null
  online: boolean
  onClose: () => void
  onChange: (session: LocalSession) => void
  onSynced: () => void
}

type MeasureState = {
  side: MeasureSide
  imageUrl: string
  initial?: MeasureInitial
  captured?: CaptureResult
}

export function OfflineSessionWorkspace({ session, online, onClose, onChange, onSynced }: Props) {
  const { message } = useMessage()
  const [current, setCurrent] = useState<LocalSession | null>(session)
  const [captureSide, setCaptureSide] = useState<MeasureSide | null>(null)
  const [measure, setMeasure] = useState<MeasureState | null>(null)
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => setCurrent(session), [session])
  useEffect(() => {
    if (!session) {
      setCaptureSide(null)
      setMeasure(null)
    }
  }, [session])

  const photosBySide = useMemo(() => {
    const map = new Map<MeasureSide, LocalPhoto>()
    for (const photo of current?.photos ?? []) map.set(photo.side, photo)
    return map
  }, [current?.photos])

  const sufficiency = useMemo(
    () =>
      computeSufficiency(
        (current?.photos ?? []).map((photo) => ({
          side: photo.side,
          values: photo.values,
          accuracyPct: photo.accuracyPct,
          method: 'reference' as const,
        }))
      ),
    [current?.photos]
  )

  if (!current) return null

  const closeMeasure = () => {
    if (measure?.imageUrl) URL.revokeObjectURL(measure.imageUrl)
    setMeasure(null)
  }

  const update = async (next: LocalSession) => {
    setCurrent(next)
    onChange(next)
    await saveLocalSession(next)
  }

  const handleCaptured = (result: CaptureResult) => {
    if (!captureSide) return
    setCaptureSide(null)
    setMeasure({
      side: captureSide,
      imageUrl: URL.createObjectURL(result.file),
      captured: result,
    })
  }

  const openExisting = (photo: LocalPhoto) => {
    if (!photo.blob) return
    const points = (photo.points ?? {}) as Record<string, any>
    const lines: MeasureInitial['lines'] = {}
    for (const axis of sideAxes(photo.side)) {
      const line = points.lines?.[axis]
      if (line?.a && line?.b) lines[axis] = [line.a, line.b]
    }
    setMeasure({
      side: photo.side,
      imageUrl: URL.createObjectURL(photo.blob),
      initial: {
        referenceType: (photo.referenceType ?? 'id1') as MeasureInitial['referenceType'],
        referenceWidthMm: photo.referenceWidthMm,
        referenceHeightMm: photo.referenceHeightMm,
        corners: Array.isArray(points.reference?.corners) ? points.reference.corners : [],
        lines,
        values: photo.values,
      },
    })
  }

  const saveMeasurement = async (payload: MeasureSavePayload) => {
    if (!measure) return
    setSaving(true)
    setError(null)
    try {
      const now = new Date().toISOString()
      const previous = photosBySide.get(measure.side)
      const photo: LocalPhoto = {
        id: previous?.id ?? crypto.randomUUID(),
        side: measure.side,
        values: payload.values,
        points: payload.points,
        referenceType: payload.referenceType,
        referenceWidthMm: payload.referenceWidthMm,
        referenceHeightMm: payload.referenceHeightMm,
        scalePxPerMm: payload.scalePxPerMm,
        accuracyPct: payload.accuracyPct,
        blob: measure.captured?.file ?? previous?.blob,
        fileName: measure.captured?.file ? `ukur-${measure.side}.jpg` : previous?.fileName,
        createdAt: previous?.createdAt ?? now,
      }
      await update({
        ...current,
        photos: [...current.photos.filter((item) => item.side !== measure.side), photo],
        updatedAt: now,
      })
      message.success(`Sisi ${SIDE_LABELS[measure.side].toLowerCase()} tersimpan di perangkat`)
      closeMeasure()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Gagal menyimpan ukuran')
    } finally {
      setSaving(false)
    }
  }

  const removePhoto = async (photo: LocalPhoto) => {
    await update({
      ...current,
      photos: current.photos.filter((item) => item.id !== photo.id),
      updatedAt: new Date().toISOString(),
    })
  }

  const complete = async () => {
    if (!sufficiency.complete) return
    await update({ ...current, status: 'completed', updatedAt: new Date().toISOString() })
    message.success('Sesi offline selesai. Sinkronkan saat online.')
  }

  const sync = async () => {
    if (!online) {
      message.warning('Sambungkan internet untuk menyinkronkan sesi ini.')
      return
    }
    setSyncing(true)
    setError(null)
    try {
      await syncLocalSession(current)
      message.success('Sesi offline tersinkron ke server')
      onSynced()
      onClose()
    } catch (syncError) {
      setError(
        classifySyncError(syncError) === 'auth'
          ? 'Sesi login berakhir. Login ulang lalu sinkronkan lagi.'
          : getApiError(syncError)
      )
    } finally {
      setSyncing(false)
    }
  }

  const deleteSession = async () => {
    await deleteLocalSession(current.id)
    onSynced()
    onClose()
  }

  return (
    <>
      <Modal
        open
        onCancel={onClose}
        footer={null}
        width={1080}
        className="measure-workspace-modal"
        title={
          <Space wrap>
            <span>{current.name}</span>
            <Tag color="orange">Offline</Tag>
            <Tag>{current.status === 'completed' ? 'Selesai' : 'Draf'}</Tag>
          </Space>
        }
        styles={{ body: { paddingTop: 8 } }}
        destroyOnHidden
        closeIcon={<X size={18} />}
      >
        <div className="measure-session-page" style={{ padding: 0 }}>
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 12 }}
            title="Sesi lokal di perangkat ini"
            description="Foto dan ukuran disimpan di IndexedDB. Setelah online, klik Sinkronkan untuk mengirim ke server."
          />
          {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}

          <div className="measure-session-layout">
            <section className="measure-sides">
              <div className="measure-section-head">
                <Typography.Title level={4} style={{ margin: 0 }}>
                  Foto per sisi
                </Typography.Title>
                <Space wrap>
                  <Button
                    type="primary"
                    icon={<CloudUpload size={16} />}
                    loading={syncing}
                    onClick={sync}
                  >
                    Sinkronkan
                  </Button>
                  <Popconfirm
                    title="Hapus sesi offline?"
                    description="Foto dan hasil ukur lokal akan hilang."
                    okText="Hapus"
                    cancelText="Batal"
                    okButtonProps={{ danger: true }}
                    onConfirm={deleteSession}
                  >
                    <Button danger icon={<Trash2 size={16} />}>
                      Hapus
                    </Button>
                  </Popconfirm>
                </Space>
              </div>

              <div className="measure-side-grid">
                {SIDES.map((side) => {
                  const photo = photosBySide.get(side)
                  const axes = sideAxes(side)
                  return (
                    <article key={side} className={`measure-side-card${photo ? ' is-done' : ''}`}>
                      <div className="measure-side-thumb">
                        {photo?.blob ? (
                          <LocalThumb photo={photo} alt={`Foto ${SIDE_LABELS[side]}`} />
                        ) : (
                          <div className="measure-side-placeholder">
                            {axes.map((axis) => AXIS_LABELS[axis].slice(0, 1)).join(' × ')}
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
                        </div>
                        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                          {axes.map((axis) => AXIS_LABELS[axis]).join(' × ')}
                        </Typography.Text>
                        {photo ? (
                          <div className="measure-side-values">
                            {axes.map((axis) => (
                              <span key={axis}>
                                {AXIS_LABELS[axis]}{' '}
                                <strong>{formatMm(photo.values[axis], current.unit)}</strong>
                              </span>
                            ))}
                          </div>
                        ) : (
                          <div className="measure-side-values is-empty">Belum ada foto</div>
                        )}
                        <div className="measure-side-actions">
                          <Button
                            size="small"
                            type={photo ? 'default' : 'primary'}
                            icon={<Camera size={14} />}
                            onClick={() => (photo ? openExisting(photo) : setCaptureSide(side))}
                          >
                            {photo ? 'Ukur ulang' : 'Ambil foto'}
                          </Button>
                          {photo && (
                            <Button
                              size="small"
                              type="text"
                              danger
                              icon={<Trash2 size={14} />}
                              onClick={() => removePhoto(photo)}
                            />
                          )}
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>

            <aside className="measure-summary-card">
              <div className="measure-summary-head">
                <Typography.Title level={4} style={{ margin: 0 }}>
                  Ringkasan
                </Typography.Title>
                <Tag color={sufficiency.complete ? 'green' : undefined}>
                  {sufficiency.complete ? 'Lengkap' : `${sufficiency.missing.length} kurang`}
                </Tag>
              </div>
              <Summary3D
                lengthMm={sufficiency.dimensions.length}
                widthMm={sufficiency.dimensions.width}
                heightMm={sufficiency.dimensions.height}
                unit={current.unit}
              />
              <div className="measure-summary-table">
                {(['length', 'width', 'height'] as const).map((axis) => (
                  <div key={axis} className="measure-summary-row">
                    <div>
                      <strong>{AXIS_LABELS[axis]}</strong>
                      <small>{sufficiency.sources[axis].label}</small>
                    </div>
                    <div className="measure-summary-value">
                      <strong>{formatMm(sufficiency.dimensions[axis], current.unit)}</strong>
                    </div>
                  </div>
                ))}
              </div>
              {current.status !== 'completed' ? (
                <Button
                  type="primary"
                  block
                  size="large"
                  icon={<CheckCircle2 size={18} />}
                  disabled={!sufficiency.complete}
                  onClick={complete}
                  style={{ marginTop: 12 }}
                >
                  Selesaikan offline
                </Button>
              ) : (
                <Alert
                  type="success"
                  showIcon
                  style={{ marginTop: 12 }}
                  title="Siap disinkronkan"
                  description="Klik Sinkronkan untuk membuat sesi di server."
                />
              )}
            </aside>
          </div>
        </div>
      </Modal>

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
        unit={current.unit}
        initial={measure?.initial}
        saving={saving}
        onCancel={closeMeasure}
        onSave={saveMeasurement}
      />
    </>
  )
}

function LocalThumb({ photo, alt }: { photo: LocalPhoto; alt: string }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!photo.blob) return
    const objectUrl = URL.createObjectURL(photo.blob)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [photo.blob])
  return url ? <img src={url} alt={alt} /> : null
}
