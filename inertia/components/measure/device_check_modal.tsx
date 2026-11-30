import { Alert, Button, Modal, Space, Tag, Typography } from 'antd'
import { CheckCircle2, ClipboardCopy, Smartphone, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useMessage } from '~/context/message_provider'

type Check = {
  label: string
  value: string
  state: 'ok' | 'warn' | 'fail'
}

type Props = {
  open: boolean
  onClose: () => void
}

export function DeviceCheckModal({ open, onClose }: Props) {
  const { message } = useMessage()
  const [checks, setChecks] = useState<Check[]>([])
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!open) return
    let active = true
    setRunning(true)
    const run = async () => {
      const result: Check[] = []
      const secure = Boolean(window.isSecureContext)
      result.push({
        label: 'HTTPS / secure context',
        value: secure ? 'Aktif' : 'Tidak aktif — kamera/WebXR diblokir',
        state: secure ? 'ok' : 'fail',
      })
      result.push({
        label: 'Akses kamera (getUserMedia)',
        value: navigator.mediaDevices?.getUserMedia ? 'Tersedia' : 'Tidak tersedia',
        state: navigator.mediaDevices?.getUserMedia ? 'ok' : 'warn',
      })
      result.push({
        label: 'Sensor orientasi',
        value: 'DeviceOrientationEvent' in window ? 'Tersedia' : 'Tidak tersedia',
        state: 'DeviceOrientationEvent' in window ? 'ok' : 'warn',
      })
      result.push({
        label: 'IndexedDB (antrean offline)',
        value: typeof indexedDB !== 'undefined' ? 'Tersedia' : 'Tidak tersedia',
        state: typeof indexedDB !== 'undefined' ? 'ok' : 'fail',
      })

      let sw = 'Belum terdaftar'
      try {
        sw = (await navigator.serviceWorker?.getRegistration()) ? 'Terdaftar' : 'Belum terdaftar'
      } catch {
        sw = 'Tidak bisa diperiksa'
      }
      result.push({
        label: 'Service worker / PWA',
        value: sw,
        state: sw === 'Terdaftar' ? 'ok' : 'warn',
      })

      const xr = (
        navigator as Navigator & {
          xr?: { isSessionSupported: (mode: string) => Promise<boolean> }
        }
      ).xr
      if (!xr) {
        result.push({
          label: 'WebXR AR',
          value: 'Browser tidak memiliki navigator.xr',
          state: 'fail',
        })
      } else {
        try {
          const supported = await Promise.race([
            xr.isSessionSupported('immersive-ar'),
            new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 3000)),
          ])
          result.push({
            label: 'WebXR AR',
            value: supported ? 'Sesi immersive-ar didukung' : 'Sesi immersive-ar tidak didukung',
            state: supported ? 'ok' : 'fail',
          })
        } catch {
          result.push({ label: 'WebXR AR', value: 'Pemeriksaan gagal', state: 'fail' })
        }
      }

      result.push({
        label: 'User agent',
        value: navigator.userAgent,
        state: 'ok',
      })

      if (active) {
        setChecks(result)
        setRunning(false)
      }
    }
    void run()
    return () => {
      active = false
    }
  }, [open])

  const arReady = checks.some((check) => check.label === 'WebXR AR' && check.state === 'ok')
  const secure = checks.some((check) => check.label.startsWith('HTTPS') && check.state === 'ok')

  const copyReport = async () => {
    const text = [
      `DSI Ukur — laporan perangkat`,
      `Waktu: ${new Date().toISOString()}`,
      ...checks.map((check) => `${check.label}: ${check.value}`),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      message.success('Laporan disalin')
    } catch {
      message.error('Gagal menyalin laporan')
    }
  }

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={620}
      title={
        <Space>
          <Smartphone size={18} /> Cek dukungan perangkat
        </Space>
      }
      destroyOnHidden
    >
      <Space orientation="vertical" size={12} style={{ width: '100%' }}>
        {secure && arReady ? (
          <Alert
            type="success"
            showIcon
            title="Mode A WebXR siap"
            description="Perangkat mendukung sesi AR. Pastikan ARCore dan izin kamera aktif, lalu coba Ukur dengan AR dari halaman sesi."
          />
        ) : (
          <Alert
            type="info"
            showIcon
            title="Mode A WebXR tidak tersedia"
            description="Gunakan Mode B (foto + referensi). WebXR hanya berjalan di Chrome Android + ARCore + HTTPS, bukan di WebView APK atau Safari iOS."
          />
        )}

        <div className="measure-device-checks">
          {checks.map((check) => (
            <div key={check.label} className={`measure-device-row is-${check.state}`}>
              {check.state === 'ok' ? (
                <CheckCircle2 size={16} />
              ) : check.state === 'warn' ? (
                <span className="measure-device-warn">!</span>
              ) : (
                <XCircle size={16} />
              )}
              <div>
                <strong>{check.label}</strong>
                <span>{check.value}</span>
              </div>
              <Tag
                color={check.state === 'ok' ? 'green' : check.state === 'warn' ? 'orange' : 'red'}
              >
                {check.state === 'ok' ? 'OK' : check.state === 'warn' ? 'Perhatian' : 'Tidak'}
              </Tag>
            </div>
          ))}
          {running && <Typography.Text type="secondary">Memeriksa perangkat…</Typography.Text>}
        </div>

        <Alert
          type="warning"
          showIcon
          title="WebXR memerlukan uji fisik"
          description="Cek ini hanya memeriksa API browser. Tracking, akurasi, dan hit-test harus diuji di HP ARCore. Redmi 15 dan Infinix 9 (non-ARCore) tidak akan menampilkan tombol AR."
        />

        <div className="measure-device-actions">
          <Button icon={<ClipboardCopy size={15} />} onClick={copyReport} disabled={!checks.length}>
            Salin laporan
          </Button>
          <Button type="primary" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </Space>
    </Modal>
  )
}
