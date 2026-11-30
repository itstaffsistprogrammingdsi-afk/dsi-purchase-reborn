import { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Button, InputNumber, Modal, Space, Tag, Typography } from 'antd'
import { RotateCcw, Ruler, Save, Undo2 } from 'lucide-react'

type Point = { x: number; y: number }
type Line = [Point, Point]
type DimensionKey = 'lengthCm' | 'widthCm' | 'heightCm'
type ActiveKey = 'ruler' | DimensionKey

export type PhotoMeasurementValues = {
  lengthCm?: number
  widthCm?: number
  heightCm?: number
  accuracyCm: number
}

const dimensions: Array<{ key: DimensionKey; label: string; color: string }> = [
  { key: 'lengthCm', label: 'Panjang', color: '#533455' },
  { key: 'widthCm', label: 'Lebar', color: '#2F7D6D' },
  { key: 'heightCm', label: 'Tinggi', color: '#B26A00' },
]

type Props = {
  open: boolean
  imageUrl?: string | null
  initialValues?: Partial<Record<DimensionKey, number | null>>
  saving?: boolean
  onCancel: () => void
  onSave: (values: PhotoMeasurementValues) => void
}

export function PhotoMeasureModal({
  open,
  imageUrl,
  initialValues,
  saving = false,
  onCancel,
  onSave,
}: Props) {
  const imgRef = useRef<HTMLImageElement>(null)
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null)
  const [rulerCm, setRulerCm] = useState(30)
  const [ruler, setRuler] = useState<Line | null>(null)
  const [lines, setLines] = useState<Partial<Record<DimensionKey, Line>>>({})
  const [active, setActive] = useState<ActiveKey>('ruler')
  const [draft, setDraft] = useState<Point[]>([])

  useEffect(() => {
    if (!open) return
    setImageSize(null)
    setRuler(null)
    setLines({})
    setActive('ruler')
    setDraft([])
    setRulerCm(30)
  }, [open, imageUrl])

  const pxPerCm = useMemo(() => {
    if (!ruler) return 0
    const px = distance(ruler[0], ruler[1])
    return rulerCm > 0 ? px / rulerCm : 0
  }, [ruler, rulerCm])

  const values = useMemo(() => {
    const result: Partial<Record<DimensionKey, number>> = {}
    for (const dimension of dimensions) {
      const line = lines[dimension.key]
      if (!line || !pxPerCm) continue
      result[dimension.key] = round1(distance(line[0], line[1]) / pxPerCm)
    }
    return result
  }, [lines, pxPerCm])

  const hasResult = Boolean(values.lengthCm || values.widthCm || values.heightCm)
  const currentLabel =
    active === 'ruler'
      ? 'Penggaris 30 cm'
      : dimensions.find((dimension) => dimension.key === active)?.label

  const resetAll = () => {
    setRuler(null)
    setLines({})
    setDraft([])
    setActive('ruler')
  }

  const clearActive = () => {
    if (active === 'ruler') {
      setRuler(null)
    } else {
      setLines((current) => ({ ...current, [active]: undefined }))
    }
    setDraft([])
  }

  const handlePoint = (event: React.MouseEvent<HTMLDivElement>) => {
    const image = imgRef.current
    if (!image || !imageSize) return
    const rect = image.getBoundingClientRect()
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    ) {
      return
    }

    const point: Point = {
      x: ((event.clientX - rect.left) / rect.width) * imageSize.width,
      y: ((event.clientY - rect.top) / rect.height) * imageSize.height,
    }

    if (draft.length === 0) {
      setDraft([point])
      return
    }

    const line: Line = [draft[0], point]
    setDraft([])
    if (active === 'ruler') {
      setRuler(line)
      setActive('lengthCm')
      return
    }

    setLines((current) => ({ ...current, [active]: line }))
    const next = dimensions.find((dimension) => dimension.key !== active && !lines[dimension.key])
    if (next) setActive(next.key)
  }

  const handleSave = () => {
    const payload: PhotoMeasurementValues = {
      accuracyCm: 0.5,
      lengthCm: values.lengthCm,
      widthCm: values.widthCm,
      heightCm: values.heightCm,
    }
    if (!Object.values(payload).some((value) => typeof value === 'number' && value > 0)) return
    onSave(payload)
  }

  const activeColor =
    active === 'ruler'
      ? '#B8860B'
      : (dimensions.find((dimension) => dimension.key === active)?.color ?? '#533455')

  return (
    <Modal
      title="Ukur di Foto + Penggaris"
      open={open}
      onCancel={onCancel}
      width={940}
      destroyOnHidden
      footer={
        <Space>
          <Button onClick={onCancel}>Batal</Button>
          <Button
            type="primary"
            icon={<Save size={16} />}
            loading={saving}
            disabled={!ruler || !hasResult}
            onClick={handleSave}
          >
            Gunakan hasil
          </Button>
        </Space>
      }
    >
      <Space orientation="vertical" size={12} style={{ width: '100%' }}>
        <Alert
          type="info"
          showIcon
          title="Foto harus tegak lurus. Penggaris dan sisi barang yang diukur harus berada di bidang yang sama."
          description="Tap dua ujung penggaris 30 cm, lalu tap dua ujung setiap dimensi barang. Angka dari AI tetap ditampilkan sebagai pembanding."
        />

        <Space wrap>
          <Tag
            color={active === 'ruler' ? 'gold' : undefined}
            style={{ cursor: 'pointer', padding: '4px 10px' }}
            onClick={() => {
              setActive('ruler')
              setDraft([])
            }}
            icon={<Ruler size={14} />}
          >
            Penggaris {ruler ? '✓' : ''}
          </Tag>
          {dimensions.map((dimension) => (
            <Tag
              key={dimension.key}
              color={active === dimension.key ? dimension.color : undefined}
              style={{ cursor: 'pointer', padding: '4px 10px' }}
              onClick={() => {
                setActive(dimension.key)
                setDraft([])
              }}
            >
              {dimension.label}:{' '}
              {values[dimension.key] ? `${formatCm(values[dimension.key]!)} cm` : '—'}
            </Tag>
          ))}
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Typography.Text type="secondary">Panjang penggaris</Typography.Text>
            <InputNumber
              min={1}
              max={100}
              value={rulerCm}
              onChange={(value) => setRulerCm(Number(value) || 30)}
              addonAfter="cm"
              style={{ width: 120 }}
            />
          </span>
        </Space>

        <Typography.Text strong>Langkah: {currentLabel}</Typography.Text>

        {!imageUrl ? (
          <Alert type="warning" showIcon title="Foto produk tidak ditemukan." />
        ) : (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div
              style={{ position: 'relative', display: 'inline-block', maxWidth: '100%' }}
              onClick={handlePoint}
            >
              <img
                ref={imgRef}
                src={imageUrl}
                alt="Foto produk untuk pengukuran"
                draggable={false}
                onLoad={(event) => {
                  const image = event.currentTarget
                  setImageSize({ width: image.naturalWidth, height: image.naturalHeight })
                }}
                style={{
                  display: 'block',
                  maxWidth: '100%',
                  maxHeight: '58vh',
                  cursor: 'crosshair',
                  userSelect: 'none',
                }}
              />
              {imageSize && (
                <svg
                  viewBox={`0 0 ${imageSize.width} ${imageSize.height}`}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    pointerEvents: 'none',
                  }}
                >
                  {ruler && (
                    <MeasurementLine
                      line={ruler}
                      width={imageSize.width}
                      color="#B8860B"
                      label={`${rulerCm} cm`}
                    />
                  )}
                  {dimensions.map((dimension) => {
                    const line = lines[dimension.key]
                    if (!line) return null
                    return (
                      <MeasurementLine
                        key={dimension.key}
                        line={line}
                        width={imageSize.width}
                        color={dimension.color}
                        label={`${dimension.label} ${formatCm(values[dimension.key] ?? 0)} cm`}
                      />
                    )
                  })}
                  {draft.map((point, index) => (
                    <circle
                      key={`${point.x}-${point.y}-${index}`}
                      cx={point.x}
                      cy={point.y}
                      r={Math.max(5, imageSize.width / 140)}
                      fill={activeColor}
                      stroke="#fff"
                      strokeWidth={Math.max(2, imageSize.width / 500)}
                    />
                  ))}
                </svg>
              )}
            </div>
          </div>
        )}

        {initialValues && (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            Nilai saat ini — AI: {formatOptional(initialValues.lengthCm)} ×{' '}
            {formatOptional(initialValues.widthCm)} × {formatOptional(initialValues.heightCm)} cm
          </Typography.Text>
        )}

        <Space wrap>
          <Button
            icon={<Undo2 size={16} />}
            onClick={clearActive}
            disabled={!ruler && !lines[active as DimensionKey]}
          >
            Hapus garis aktif
          </Button>
          <Button icon={<RotateCcw size={16} />} onClick={resetAll}>
            Ulangi semua
          </Button>
        </Space>
      </Space>
    </Modal>
  )
}

function MeasurementLine({
  line,
  width,
  color,
  label,
}: {
  line: Line
  width: number
  color: string
  label: string
}) {
  const [start, end] = line
  const mid = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }
  const stroke = Math.max(2, width / 450)
  return (
    <g>
      <line
        x1={start.x}
        y1={start.y}
        x2={end.x}
        y2={end.y}
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
      />
      <circle cx={start.x} cy={start.y} r={stroke * 1.4} fill={color} />
      <circle cx={end.x} cy={end.y} r={stroke * 1.4} fill={color} />
      <text
        x={mid.x}
        y={mid.y - stroke * 2}
        textAnchor="middle"
        fontSize={Math.max(14, width / 38)}
        fontWeight={600}
        fill={color}
        stroke="#fff"
        strokeWidth={Math.max(3, width / 300)}
        paintOrder="stroke"
      >
        {label}
      </text>
    </g>
  )
}

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function round1(value: number) {
  return Math.round(value * 10) / 10
}

function formatCm(value: number) {
  return value.toLocaleString('id-ID', { maximumFractionDigits: 1 })
}

function formatOptional(value?: number | null) {
  return typeof value === 'number' ? formatCm(value) : '—'
}
