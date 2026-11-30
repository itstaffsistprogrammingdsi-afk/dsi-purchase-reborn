import { Alert, Button, Spin, Tag, Typography } from 'antd'
import { CheckCircle2, Crosshair, ScanLine, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import axiosIns from '~/helpers/axios'
import { AXIS_LABELS, formatMm, type MeasureAxis, type MeasureUnit } from '~/lib/measure-core'
import { startArMeasurement, type ArController, type ArStatus, type ArValues } from '~/lib/xr/webxr'
import { getApiError } from '../purchase-ai/purchase-ai-utils'
import { isNetworkError } from '~/lib/offline/db'
import type { MeasurementSessionDto } from './types'

type Props = {
  open: boolean
  sessionId: string
  unit: MeasureUnit
  onClose: () => void
  onFallback: () => void
  onSaved: (session: MeasurementSessionDto) => void
  onQueued: (
    values: { length: number; width: number; height: number },
    accuracyPct: number,
    trackingQuality: string
  ) => Promise<void> | void
}

type Phase = 'intro' | 'starting' | 'active' | 'saving' | 'error' | 'ended'

const AXES: MeasureAxis[] = ['length', 'width', 'height']

export function ArMeasureModal({
  open,
  sessionId,
  unit,
  onClose,
  onFallback,
  onSaved,
  onQueued,
}: Props) {
  const overlayRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<ArController | null>(null)
  const savingRef = useRef(false)
  const [phase, setPhase] = useState<Phase>('intro')
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<ArStatus>({
    message: 'Arahkan kamera ke permukaan',
    hit: false,
    trackingQuality: 'searching',
  })
  const [activeAxis, setActiveAxis] = useState<MeasureAxis>('length')
  const [values, setValues] = useState<ArValues>({})
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  useEffect(() => {
    if (open) return
    controllerRef.current?.end().catch(() => undefined)
    controllerRef.current = null
    savingRef.current = false
    setPhase('intro')
    setError(null)
    setValues({})
    setPending(false)
    setActiveAxis('length')
  }, [open])

  if (!open) return null

  const start = async () => {
    const root = overlayRef.current
    if (!root) return
    setError(null)
    setValues({})
    setPending(false)
    setActiveAxis('length')
    setPhase('starting')
    await startArMeasurement({
      overlayRoot: root,
      onReady: (controller) => {
        controllerRef.current = controller
        controller.setAxis('length')
        setPhase('active')
      },
      onStatus: setStatus,
      onMeasured: (axis, mm, nextValues, nextAxis) => {
        setValues(nextValues)
        setPending(false)
        if (nextAxis) setActiveAxis(nextAxis)
        else if (axis) setActiveAxis(axis)
      },
      onError: (message) => {
        setError(message)
        setPhase('error')
        controllerRef.current = null
      },
      onEnd: () => {
        controllerRef.current = null
        if (savingRef.current) return
        setPhase((current) => (current === 'error' ? current : 'ended'))
      },
    })
  }

  const capture = () => {
    const controller = controllerRef.current
    if (!controller) return
    const captured = controller.capture()
    if (!captured) {
      setStatus({
        message: 'Belum ada permukaan. Arahkan kamera ke objek/lantai.',
        hit: false,
        trackingQuality: 'searching',
      })
      return
    }
    setPending(captured === 'A')
  }

  const chooseAxis = (axis: MeasureAxis) => {
    controllerRef.current?.setAxis(axis)
    setActiveAxis(axis)
    setPending(false)
  }

  const save = async () => {
    if (
      ![values.length, values.width, values.height].every(
        (value) => typeof value === 'number' && value > 0
      )
    ) {
      setError('Lengkapi Panjang, Lebar, dan Tinggi terlebih dahulu.')
      return
    }
    savingRef.current = true
    setPhase('saving')
    setError(null)
    await controllerRef.current?.end().catch(() => undefined)
    controllerRef.current = null
    try {
      const { data } = await axiosIns.post<MeasurementSessionDto>(
        `/api/measure/sessions/${sessionId}/ar`,
        {
          lengthMm: values.length,
          widthMm: values.width,
          heightMm: values.height,
          accuracyPct: status.trackingQuality === 'good' ? 2 : 3.5,
          method: 'webxr',
          trackingQuality: status.trackingQuality,
          measuredAt: new Date().toISOString(),
        }
      )
      onSaved(data)
      onClose()
    } catch (saveError) {
      if (!navigator.onLine || isNetworkError(saveError)) {
        try {
          await onQueued(
            {
              length: values.length!,
              width: values.width!,
              height: values.height!,
            },
            status.trackingQuality === 'good' ? 2 : 3.5,
            status.trackingQuality
          )
          onClose()
          return
        } catch {
          savingRef.current = false
          setError('Gagal menyimpan hasil AR secara offline.')
          setPhase('error')
          return
        }
      }
      savingRef.current = false
      setError(getApiError(saveError))
      setPhase('error')
    }
  }

  const close = async () => {
    savingRef.current = true
    await controllerRef.current?.end().catch(() => undefined)
    controllerRef.current = null
    onClose()
  }

  const activeCount = AXES.filter((axis) => values[axis]).length
  const overlayActive = phase === 'active' || phase === 'saving'

  return (
    <div
      ref={overlayRef}
      className={`measure-ar-overlay${overlayActive ? ' is-active' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Pengukuran WebXR AR"
    >
      {phase === 'intro' && (
        <div className="measure-ar-sheet">
          <div className="measure-ar-sheet-icon">
            <ScanLine size={30} />
          </div>
          <Typography.Title level={3} style={{ margin: '6px 0 4px' }}>
            Ukur dengan AR
          </Typography.Title>
          <Typography.Paragraph type="secondary" style={{ marginBottom: 12 }}>
            Arahkan kamera ke objek, lalu tap titik A dan B untuk tiap sumbu. Mode ini memakai WebXR
            hit-test; hasilnya langsung masuk ke sesi ini.
          </Typography.Paragraph>
          <div className="measure-ar-steps">
            <span>
              <b>1</b> Pastikan permukaan terang dan bertekstur.
            </span>
            <span>
              <b>2</b> Tap titik A lalu B pada Panjang, Lebar, Tinggi.
            </span>
            <span>
              <b>3</b> Simpan; hasil bisa diverifikasi dengan foto referensi.
            </span>
          </div>
          <Alert
            type="info"
            showIcon
            style={{ margin: '10px 0 14px' }}
            title="Butuh Chrome Android + ARCore"
            description="WebXR tidak tersedia di Safari iOS, desktop, atau WebView APK. Jika gagal, gunakan mode referensi."
          />
          <div className="measure-ar-sheet-actions">
            <Button onClick={close}>Batal</Button>
            <Button type="primary" size="large" icon={<ScanLine size={18} />} onClick={start}>
              Mulai AR
            </Button>
          </div>
        </div>
      )}

      {phase === 'starting' && (
        <div className="measure-ar-sheet measure-ar-center">
          <Spin size="large" />
          <Typography.Text style={{ color: '#fff' }}>Memulai sesi AR…</Typography.Text>
          <Typography.Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>
            Izinkan akses kamera jika diminta.
          </Typography.Text>
        </div>
      )}

      {(phase === 'active' || phase === 'saving') && (
        <>
          <div className="measure-ar-topbar">
            <Tag color="purple" style={{ marginInlineEnd: 0 }}>
              WebXR AR
            </Tag>
            <span className={`measure-ar-status${status.hit ? ' is-hit' : ''}`}>
              <span className="measure-ar-status-dot" />
              {status.message}
            </span>
            <Button
              type="text"
              icon={<X size={20} />}
              aria-label="Tutup AR"
              onClick={close}
              style={{ color: '#fff' }}
            />
          </div>

          <div className="measure-ar-reticle" aria-hidden>
            <Crosshair size={38} strokeWidth={1.4} />
          </div>

          <div className="measure-ar-bottom">
            <div className="measure-ar-axis-row">
              {AXES.map((axis) => (
                <button
                  key={axis}
                  type="button"
                  className={`measure-ar-axis${activeAxis === axis ? ' is-active' : ''}${values[axis] ? ' is-done' : ''}`}
                  onClick={() => chooseAxis(axis)}
                >
                  <span>{AXIS_LABELS[axis]}</span>
                  <strong>{formatMm(values[axis], unit)}</strong>
                  {values[axis] && <CheckCircle2 size={13} />}
                </button>
              ))}
            </div>
            <Typography.Text className="measure-ar-hint">
              {pending
                ? `Titik A tersimpan. Arahkan ke titik B untuk ${AXIS_LABELS[activeAxis]}, lalu tap lagi.`
                : `Arahkan crosshair ke titik A pada ${AXIS_LABELS[activeAxis]}, lalu tap.`}
            </Typography.Text>
            {error && <Alert type="error" showIcon title={error} />}
            <div className="measure-ar-actions">
              <Button size="large" onClick={close}>
                Batal
              </Button>
              <Button
                type="primary"
                size="large"
                shape="round"
                disabled={phase === 'saving'}
                loading={phase === 'saving'}
                onClick={values.length && values.width && values.height ? save : capture}
              >
                {values.length && values.width && values.height
                  ? 'Simpan hasil AR'
                  : pending
                    ? 'Ambil titik B'
                    : 'Ambil titik A'}
              </Button>
            </div>
            <div className="measure-ar-note">
              Estimasi akurasi ±{status.trackingQuality === 'good' ? '2' : '3,5'}%. Jaga gerakan
              perangkat tetap stabil.
            </div>
          </div>
        </>
      )}

      {phase === 'error' && (
        <div className="measure-ar-sheet measure-ar-center">
          <Alert
            type="error"
            showIcon
            title="AR tidak bisa dimulai"
            description={error ?? 'Perangkat atau browser belum siap untuk sesi AR.'}
            style={{ textAlign: 'left' }}
          />
          <Typography.Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 12 }}>
            Anda tetap bisa mengukur dengan foto + referensi.
          </Typography.Text>
          <div className="measure-ar-sheet-actions">
            <Button onClick={close}>Tutup</Button>
            <Button onClick={start}>Coba lagi</Button>
            <Button
              type="primary"
              onClick={() => {
                close()
                onFallback()
              }}
            >
              Pakai mode referensi
            </Button>
          </div>
        </div>
      )}

      {phase === 'ended' && (
        <div className="measure-ar-sheet measure-ar-center">
          <Typography.Title level={4} style={{ color: '#fff', margin: 0 }}>
            Sesi AR berakhir
          </Typography.Title>
          <Typography.Text style={{ color: 'rgba(255,255,255,0.75)' }}>
            {activeCount === 3
              ? 'Hasil sudah lengkap. Buka ulang AR untuk menyimpan? Gunakan tombol di bawah.'
              : 'Pengukuran belum disimpan.'}
          </Typography.Text>
          <div className="measure-ar-sheet-actions">
            <Button onClick={close}>Tutup</Button>
            <Button type="primary" onClick={start}>
              Mulai AR lagi
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
