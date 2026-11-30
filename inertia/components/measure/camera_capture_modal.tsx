import { Alert, Button, Modal, Space, Tag, Typography } from 'antd'
import { Camera, ImagePlus, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { MeasureSide } from '~/lib/measure-core'
import { SIDE_LABELS } from '~/lib/measure-core'
import { analyseImageQuality, type ImageQuality } from '~/lib/measure-core/quality'
import { useLevelSensor } from './use_level_sensor'

export type CaptureResult = {
  file: File
  previewUrl: string
  width: number
  height: number
  meta: Record<string, unknown>
}

type Props = {
  open: boolean
  side: MeasureSide
  label?: string
  onCancel: () => void
  onCaptured: (result: CaptureResult) => void
}

type Mode = 'idle' | 'starting' | 'camera' | 'preview'

export function CameraCaptureModal({ open, side, label, onCancel, onCaptured }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const previewUrlRef = useRef<string | null>(null)
  const [mode, setMode] = useState<Mode>('idle')
  const [error, setError] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null)
  const [quality, setQuality] = useState<ImageQuality | null>(null)
  const [qualityBusy, setQualityBusy] = useState(false)
  const [capturedTilt, setCapturedTilt] = useState<number | null>(null)
  const [captureMeta, setCaptureMeta] = useState<Record<string, unknown> | null>(null)
  const level = useLevelSensor(2)

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
  }, [])

  const reset = useCallback(() => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    previewUrlRef.current = null
    setPreviewUrl(null)
    setFile(null)
    setQuality(null)
    setDimensions(null)
    setError(null)
    setMode('idle')
    setCapturedTilt(null)
    setCaptureMeta(null)
  }, [])

  useEffect(() => {
    if (!open) {
      stopCamera()
      reset()
    }
  }, [open, reset, stopCamera])

  useEffect(() => {
    if (mode !== 'camera' || !videoRef.current || !streamRef.current) return
    videoRef.current.srcObject = streamRef.current
    videoRef.current.play().catch(() => undefined)
  }, [mode])

  useEffect(() => {
    return () => {
      stopCamera()
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    }
  }, [stopCamera])

  const startCamera = async () => {
    setError(null)
    setMode('starting')
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Browser tidak mendukung akses kamera langsung.')
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 4096 },
          height: { ideal: 2160 },
        },
      })
      streamRef.current = stream
      setMode('camera')
    } catch {
      setError(
        'Kamera tidak bisa dibuka. Periksa izin kamera, atau gunakan tombol "Pilih dari Galeri / Kamera HP".'
      )
      setMode('idle')
    }
  }

  const inspectFile = async (selected: File, source: 'camera' | 'gallery') => {
    if (!selected.type.startsWith('image/')) {
      setError('File harus berupa gambar JPG, PNG, atau WebP.')
      return
    }
    if (selected.size > 15 * 1024 * 1024) {
      setError('Ukuran foto maksimal 15 MB.')
      return
    }

    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    const url = URL.createObjectURL(selected)
    previewUrlRef.current = url
    setFile(selected)
    setPreviewUrl(url)
    setMode('preview')
    setCapturedTilt(level.deviation)
    setQualityBusy(true)

    try {
      const image = new Image()
      image.src = url
      await image.decode()
      setDimensions({ width: image.naturalWidth, height: image.naturalHeight })
      const result = await analyseImageQuality(image)
      setQuality(result)
      const meta = {
        source,
        originalWidth: image.naturalWidth,
        originalHeight: image.naturalHeight,
        quality: result,
        tilt: level.deviation,
        side,
        capturedAt: new Date().toISOString(),
      }
      setCaptureMeta(meta)
    } catch {
      setQuality(null)
    } finally {
      setQualityBusy(false)
    }
  }

  const captureFrame = async () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) {
      setError('Kamera belum siap. Tunggu sebentar lalu coba lagi.')
      return
    }
    const maxSide = 3000
    const ratio = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight))
    const width = Math.round(video.videoWidth * ratio)
    const height = Math.round(video.videoHeight * ratio)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) return
    context.drawImage(video, 0, 0, width, height)

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.92)
    )
    if (!blob) {
      setError('Gagal mengambil foto. Coba lagi.')
      return
    }
    const captured = new File([blob], `ukur-${side}-${Date.now()}.jpg`, {
      type: 'image/jpeg',
    })
    stopCamera()
    await inspectFile(captured, 'camera')
  }

  const usePhoto = () => {
    if (!file || !dimensions) return
    const meta = captureMeta ?? {
      source: 'gallery',
      originalWidth: dimensions.width,
      originalHeight: dimensions.height,
      quality,
      side,
      capturedAt: new Date().toISOString(),
    }
    onCaptured({
      file,
      previewUrl: previewUrl!,
      width: dimensions.width,
      height: dimensions.height,
      meta,
    })
  }

  const captureDisabled =
    mode === 'camera' && level.canMeasure && level.deviation !== null && !level.level

  return (
    <Modal
      open={open}
      onCancel={() => {
        stopCamera()
        onCancel()
      }}
      footer={null}
      width={720}
      destroyOnHidden
      title={label ?? `Foto sisi ${SIDE_LABELS[side]}`}
      styles={{ body: { paddingTop: 8 } }}
    >
      <Space orientation="vertical" size={12} style={{ width: '100%' }}>
        <Typography.Text type="secondary">
          Letakkan objek dan benda referensi di bidang yang sama. Jangan menutupi referensi.
        </Typography.Text>

        {error && <Alert type="warning" showIcon title={error} />}

        {mode === 'idle' && (
          <div className="measure-capture-empty">
            <div className="measure-capture-empty-icon">
              <Camera size={28} />
            </div>
            <Typography.Title level={4} style={{ margin: 0 }}>
              Ambil foto {(label ?? SIDE_LABELS[side]).toLowerCase()}
            </Typography.Title>
            <Typography.Paragraph type="secondary" style={{ marginBottom: 4 }}>
              Kamera langsung dengan panduan level, atau pilih foto yang sudah ada. Foto wajib
              menampilkan referensi (kartu, A4, atau penggaris).
            </Typography.Paragraph>
            <Space wrap style={{ justifyContent: 'center' }}>
              <Button type="primary" size="large" icon={<Camera size={18} />} onClick={startCamera}>
                Nyalakan Kamera
              </Button>
              <Button
                size="large"
                icon={<ImagePlus size={18} />}
                onClick={() => galleryRef.current?.click()}
              >
                Pilih dari Galeri / Kamera HP
              </Button>
            </Space>
            <input
              ref={galleryRef}
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              onChange={(event) => {
                const selected = event.target.files?.[0]
                event.target.value = ''
                if (selected) inspectFile(selected, 'gallery')
              }}
            />
          </div>
        )}

        {mode === 'starting' && (
          <div className="measure-camera-loading">
            <Typography.Text>Membuka kamera…</Typography.Text>
          </div>
        )}

        {mode === 'camera' && (
          <div className="measure-camera-shell">
            <video ref={videoRef} className="measure-camera-video" playsInline muted />
            <div className="measure-camera-grid" aria-hidden>
              <span />
              <span />
              <span />
              <span />
            </div>
            <div className="measure-camera-frame" aria-hidden>
              <i />
              <i />
              <i />
              <i />
              <span>Objek + referensi di dalam bingkai</span>
            </div>
            <div className="measure-level-pill" data-level={levelTone(level)}>
              <span className="measure-level-dot" />
              <div>
                <strong>{level.level ? 'Level' : level.label}</strong>
                <small>
                  {level.deviation === null
                    ? sensorHint(level.status)
                    : `Kemiringan ${level.deviation.toLocaleString('id-ID')}° · batas 2°`}
                </small>
              </div>
              {level.status === 'needs-permission' && (
                <Button size="small" onClick={() => level.requestPermission()}>
                  Izinkan
                </Button>
              )}
              {level.status === 'active' && level.deviation !== null && (
                <Button size="small" type="text" onClick={level.calibrate}>
                  Set level
                </Button>
              )}
            </div>
            <div className="measure-camera-actions">
              <Button
                size="large"
                shape="round"
                onClick={() => {
                  stopCamera()
                  setMode('idle')
                }}
              >
                Batal
              </Button>
              <Button
                type="primary"
                size="large"
                shape="round"
                icon={<Camera size={20} />}
                disabled={captureDisabled}
                onClick={captureFrame}
              >
                Ambil Foto
              </Button>
            </div>
            {captureDisabled && (
              <div className="measure-camera-tilt-warning">
                Luruskan HP dulu (≤2°). Tap “Set level” setelah HP berada di posisi yang benar.
              </div>
            )}
          </div>
        )}

        {mode === 'preview' && previewUrl && (
          <div className="measure-preview">
            <img src={previewUrl} alt={`Pratinjau foto ${SIDE_LABELS[side]}`} />
            <div className="measure-preview-meta">
              <Space wrap size={[6, 6]}>
                <Tag color="blue">
                  {dimensions ? `${dimensions.width} × ${dimensions.height} px` : 'Memuat dimensi…'}
                </Tag>
                {qualityBusy && <Tag>Memeriksa kualitas…</Tag>}
                {quality && !qualityBusy && (
                  <Tag color={quality.ok ? 'green' : 'orange'}>
                    {quality.ok ? 'Kualitas baik' : qualityLabel(quality)}
                  </Tag>
                )}
                {capturedTilt !== null && (
                  <Tag color={capturedTilt <= 2 ? 'green' : 'orange'}>
                    Kemiringan {capturedTilt.toLocaleString('id-ID')}°
                  </Tag>
                )}
              </Space>
            </div>
            {quality && !quality.ok && (
              <Alert
                type="warning"
                showIcon
                title={qualityLabel(quality)}
                description="Anda tetap bisa melanjutkan, tetapi hasil ukur berisiko kurang akurat."
              />
            )}
            <Space wrap>
              <Button icon={<RotateCcw size={16} />} onClick={reset}>
                Foto ulang
              </Button>
              <Button
                type="primary"
                icon={<Sparkles size={16} />}
                disabled={!file || !dimensions || qualityBusy}
                onClick={usePhoto}
              >
                {label ? 'Gunakan foto' : 'Lanjut ukur'}
              </Button>
            </Space>
          </div>
        )}

        {open && mode !== 'camera' && (
          <div className="measure-capture-tips">
            <ShieldCheck size={16} />
            <span>
              Tips: jarak kamera ±40–80 cm, cahaya cukup, referensi tidak terpotong. Estimasi
              akurasi metode referensi ±1–3% untuk benda datar.
            </span>
          </div>
        )}
      </Space>
    </Modal>
  )
}

function qualityLabel(quality: ImageQuality) {
  const problems: string[] = []
  if (quality.tooDark) problems.push('terlalu gelap')
  if (quality.tooBright) problems.push('terlalu silau')
  if (quality.blurry) problems.push('kurang tajam/blur')
  return problems.length ? `Foto ${problems.join(', ')}` : 'Kualitas foto cukup'
}

function levelTone(level: ReturnType<typeof useLevelSensor>) {
  if (level.deviation === null) return 'unknown'
  if (level.level) return 'good'
  if (level.deviation <= 4) return 'warn'
  return 'bad'
}

function sensorHint(status: ReturnType<typeof useLevelSensor>['status']) {
  if (status === 'unsupported') return 'Sensor tidak tersedia — validasi lewat foto'
  if (status === 'needs-permission') return 'Izinkan sensor gerak untuk level'
  if (status === 'denied') return 'Izin sensor ditolak — validasi lewat foto'
  return 'Menunggu sensor…'
}
