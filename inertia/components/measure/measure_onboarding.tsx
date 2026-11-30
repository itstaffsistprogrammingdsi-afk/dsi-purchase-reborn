import { Button, Modal, Steps, Typography } from 'antd'
import { Camera, CheckCircle2, Layers, Ruler, ScanLine, Sparkles } from 'lucide-react'
import { useState } from 'react'

type Props = {
  open: boolean
  onClose: () => void
}

const steps = [
  {
    title: 'Cara kerja',
    icon: <ScanLine size={26} />,
    heading: 'Ukur objek dari foto, tanpa alat khusus',
    body: 'Letakkan benda referensi yang ukurannya pasti (kartu ATM/KTP, kertas A4, atau penggaris 30 cm) di bidang yang sama dengan objek. Sistem memakai ukuran referensi untuk menghitung skala, lalu Anda menandai titik A–B pada objek.',
    tips: [
      'Referensi dan objek harus sebidang',
      'Kamera tegak lurus ke permukaan',
      'Hasil berupa estimasi, bukan alat ukur resmi',
    ],
  },
  {
    title: 'Foto lurus',
    icon: <Camera size={26} />,
    heading: 'Foto yang lurus menghasilkan ukuran lebih akurat',
    body: 'Gunakan panduan level di kamera. Tombol foto aktif saat kemiringan ≤2°. Jangan memotret dari sudut miring atau terlalu dekat, karena perspektif yang ekstrem menurunkan akurasi.',
    tips: [
      'Jarak kamera ±40–80 cm',
      'Cahaya cukup, hindari bayangan keras',
      'Seluruh referensi harus masuk bingkai',
    ],
  },
  {
    title: 'Referensi',
    icon: <Ruler size={26} />,
    heading: 'Pilih referensi yang paling praktis',
    body: 'Kartu ATM/KTP paling mudah dibawa. Kertas A4 cocok untuk objek besar. Penggaris 30 cm cocok untuk benda kecil dan datar. Untuk benda tebal, letakkan referensi sejajar dengan sisi yang sedang diukur.',
    tips: [
      'Ukur 2 sumbu per sisi',
      'Depan + Kanan sudah cukup untuk P × L × T',
      'Sisi lain dipakai untuk memverifikasi',
    ],
  },
]

export function MeasureOnboarding({ open, onClose }: Props) {
  const [current, setCurrent] = useState(0)
  const step = steps[current]

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={560}
      destroyOnHidden
      title={
        <span className="measure-onboarding-title">
          <Sparkles size={18} /> Panduan Ukur Objek
        </span>
      }
    >
      <Steps
        current={current}
        size="small"
        items={steps.map((item) => ({ title: item.title }))}
        style={{ marginBottom: 20 }}
      />
      <div className="measure-onboarding-body">
        <div className="measure-onboarding-icon">{step.icon}</div>
        <Typography.Title level={4} style={{ marginTop: 0 }}>
          {step.heading}
        </Typography.Title>
        <Typography.Paragraph type="secondary">{step.body}</Typography.Paragraph>
        <ul className="measure-onboarding-tips">
          {step.tips.map((tip) => (
            <li key={tip}>
              <CheckCircle2 size={15} /> {tip}
            </li>
          ))}
        </ul>
      </div>
      <div className="measure-onboarding-footer">
        <Button onClick={onClose}>Lewati</Button>
        <div>
          {current > 0 && <Button onClick={() => setCurrent((value) => value - 1)}>Kembali</Button>}
          {current < steps.length - 1 ? (
            <Button type="primary" onClick={() => setCurrent((value) => value + 1)}>
              Lanjut
            </Button>
          ) : (
            <Button type="primary" icon={<Layers size={16} />} onClick={onClose}>
              Mulai ukur
            </Button>
          )}
        </div>
      </div>
    </Modal>
  )
}
