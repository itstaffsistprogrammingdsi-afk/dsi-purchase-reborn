import {
  Alert,
  Button,
  Divider,
  InputNumber,
  Modal,
  Select,
  Space,
  Spin,
  Tag,
  Typography,
} from 'antd'
import {
  Check,
  CheckCircle2,
  Crosshair,
  Maximize2,
  PencilRuler,
  RotateCcw,
  Ruler,
  ScanLine,
  Undo2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import axiosIns from '~/helpers/axios'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  AXIS_LABELS,
  SIDE_LABELS,
  createLineCalibration,
  createRectCalibration,
  detectReference,
  estimateAccuracyPercent,
  formatMm,
  measureDistanceMm,
  sideAxes,
  type AxisValues,
  type Calibration,
  type MeasureAxis,
  type MeasureSide,
  type MeasureUnit,
  type Point,
  type ReferenceDetection,
} from '~/lib/measure-core'
import { useMeasurementReferences } from './use_measurement_references'

const CORNER_LABELS = ['Kiri atas', 'Kanan atas', 'Kanan bawah', 'Kiri bawah']
const LEGACY_REFERENCE_NAMES: Record<string, string> = {
  id1: 'Kartu ATM / KTP (ID-1)',
  a4: 'Kertas A4',
  ruler30: 'Penggaris 30 cm',
}

export type MeasureSavePayload = {
  values: AxisValues
  points: Record<string, unknown>
  referenceType: string
  referenceWidthMm?: number
  referenceHeightMm?: number
  scalePxPerMm: number
  accuracyPct: number
  method: 'reference'
}

export type MeasureInitial = {
  referenceType?: string
  referenceWidthMm?: number | null
  referenceHeightMm?: number | null
  corners?: Point[]
  lines?: Partial<Record<MeasureAxis, [Point, Point]>>
  values?: AxisValues
}

type Props = {
  open: boolean
  imageUrl: string | null
  side: MeasureSide
  unit: MeasureUnit
  initial?: MeasureInitial
  saving?: boolean
  onCancel: () => void
  onSave: (payload: MeasureSavePayload) => Promise<void> | void
}

export function MeasureWorkspaceModal({
  open,
  imageUrl,
  side,
  unit,
  initial,
  saving,
  onCancel,
  onSave,
}: Props) {
  const axes = sideAxes(side)
  const references = useMeasurementReferences(open)
  const [referenceType, setReferenceType] = useState('id1')
  const [customWidth, setCustomWidth] = useState(10)
  const [customHeight, setCustomHeight] = useState(10)
  const [points, setPoints] = useState<Point[]>([])
  const [lines, setLines] = useState<Partial<Record<MeasureAxis, [Point, Point]>>>({})
  const [activeAxis, setActiveAxis] = useState<MeasureAxis>(axes[0])
  const [pending, setPending] = useState<Point | null>(null)
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [magnifier, setMagnifier] = useState<{
    x: number
    y: number
    px: number
    py: number
    width: number
    height: number
  } | null>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const initialRef = useRef(initial)
  initialRef.current = initial
  const dragIndexRef = useRef<number | null>(null)
  const detectionKeyRef = useRef('')
  const detectionTokenRef = useRef(0)
  const [detecting, setDetecting] = useState(false)
  const [detectError, setDetectError] = useState<string | null>(null)
  const [autoDetected, setAutoDetected] = useState<ReferenceDetection | null>(null)

  const selectedReference = references.find((item) => item.id === referenceType) ?? references[0]
  const reference = useMemo(() => {
    if (!selectedReference || selectedReference.id === 'custom') {
      return {
        kind: 'rect' as const,
        widthMm: Math.max(1, customWidth * 10),
        heightMm: Math.max(1, customHeight * 10),
        label: 'Ukuran custom',
      }
    }
    if (selectedReference.kind === 'line') {
      return {
        kind: 'line' as const,
        lengthMm: selectedReference.lengthMm ?? 300,
        label: selectedReference.name,
      }
    }
    return {
      kind: 'rect' as const,
      widthMm: selectedReference.widthMm ?? 85.6,
      heightMm: selectedReference.heightMm ?? 53.98,
      label: selectedReference.name,
    }
  }, [selectedReference, customWidth, customHeight])

  useEffect(() => {
    if (!open) return
    const seed = initialRef.current
    const requested = seed?.referenceType
    const match =
      references.find((item) => item.id === requested) ??
      (requested
        ? references.find((item) => item.name === LEGACY_REFERENCE_NAMES[requested])
        : undefined)
    setReferenceType(match?.id ?? references[0]?.id ?? 'custom')
    if (seed?.referenceWidthMm && seed.referenceWidthMm > 0) {
      setCustomWidth(Number(seed.referenceWidthMm) / 10)
    }
    if (seed?.referenceHeightMm && seed.referenceHeightMm > 0) {
      setCustomHeight(Number(seed.referenceHeightMm) / 10)
    }
    setPoints(seed?.corners?.length ? seed.corners : [])
    setLines(seed?.lines ?? {})
    setActiveAxis(axes[0])
    setPending(null)
    setError(null)
    setMagnifier(null)
    setDetectError(null)
    setDetecting(false)
    setAutoDetected(null)
    detectionKeyRef.current = ''
    detectionTokenRef.current += 1
  }, [open, imageUrl, axes, references])

  useEffect(() => {
    if (!open) return
    if (!references.some((item) => item.id === referenceType)) {
      setReferenceType(references[0]?.id ?? 'custom')
    }
  }, [open, references, referenceType])

  const calibration = useMemo<Calibration | null>(() => {
    if (reference.kind === 'line') {
      if (points.length < 2) return null
      return createLineCalibration(points[0], points[1], reference.lengthMm)
    }
    if (points.length < 4) return null
    return bestRectCalibration(points.slice(0, 4), reference.widthMm, reference.heightMm)
  }, [points, reference])

  const measured = useMemo(() => {
    const values: AxisValues = {}
    if (!calibration) return values
    for (const axis of axes) {
      const line = lines[axis]
      if (!line) continue
      const mm = measureDistanceMm(calibration, line[0], line[1])
      if (Number.isFinite(mm) && mm > 0) values[axis] = Number(mm.toFixed(1))
    }
    return values
  }, [axes, calibration, lines])

  const accuracy = useMemo(() => {
    if (!calibration) return null
    let estimate = estimateAccuracyPercent(calibration)
    if (calibration.kind === 'rect' && calibration.aspectErrorPercent > 3) {
      estimate = Math.min(8, estimate + Math.min(2, calibration.aspectErrorPercent / 4))
    }
    return Number(estimate.toFixed(1))
  }, [calibration])

  const resetCalibration = useCallback(() => {
    setPoints([])
    setLines({})
    setPending(null)
    setError(null)
    setActiveAxis(axes[0])
  }, [axes])

  const runDetection = useCallback(
    async (force = false) => {
      if (reference.kind !== 'rect') return
      const image = imageRef.current
      if (!image?.complete || !image.naturalWidth) return
      const key = `${imageUrl}|${referenceType}|${reference.widthMm}|${reference.heightMm}`
      if (!force && detectionKeyRef.current === key) return
      detectionKeyRef.current = key
      const token = ++detectionTokenRef.current
      setDetecting(true)
      setDetectError(null)
      setAutoDetected(null)
      try {
        const result = await detectReference(image, reference)
        if (token !== detectionTokenRef.current) return
        setPoints(result.corners)
        setLines({})
        setPending(null)
        setAutoDetected(result)
      } catch (error) {
        if (token !== detectionTokenRef.current) return
        setDetectError(error instanceof Error ? error.message : 'Deteksi referensi gagal.')
      } finally {
        if (token === detectionTokenRef.current) setDetecting(false)
      }
    },
    [imageUrl, reference, referenceType]
  )

  useEffect(() => {
    if (!open || !imageSize || !imageUrl) return
    if (reference.kind !== 'rect') return
    if (initialRef.current?.corners?.length) return
    if (points.length || detecting) return
    void runDetection()
  }, [open, imageSize, imageUrl, reference.kind, points.length, detecting, runDetection])

  const cancelDetection = () => {
    detectionTokenRef.current += 1
    setDetecting(false)
    const image = imageRef.current
    if (image) {
      detectionKeyRef.current = `${imageUrl}|${referenceType}|${
        reference.kind === 'rect' ? reference.widthMm : 0
      }|${reference.kind === 'rect' ? reference.heightMm : 0}`
    }
  }

  const toNaturalPoint = (event: ReactPointerEvent<HTMLDivElement>): Point | null => {
    if (!imageSize || !wrapperRef.current) return null
    const rect = wrapperRef.current.getBoundingClientRect()
    if (!rect.width || !rect.height) return null
    return {
      x: Math.min(
        imageSize.width,
        Math.max(0, ((event.clientX - rect.left) / rect.width) * imageSize.width)
      ),
      y: Math.min(
        imageSize.height,
        Math.max(0, ((event.clientY - rect.top) / rect.height) * imageSize.height)
      ),
    }
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!imageSize) return
    event.preventDefault()
    const point = toNaturalPoint(event)
    if (!point) return
    setError(null)

    const rect = wrapperRef.current?.getBoundingClientRect()
    if (rect?.width && imageSize) {
      const radius = (26 / rect.width) * imageSize.width
      const nearest = points.findIndex(
        (candidate) => Math.hypot(candidate.x - point.x, candidate.y - point.y) <= radius
      )
      if (nearest >= 0) {
        cancelDetection()
        dragIndexRef.current = nearest
        setPoints((current) =>
          current.map((candidate, index) => (index === nearest ? point : candidate))
        )
        setLines({})
        setPending(null)
        event.currentTarget.setPointerCapture?.(event.pointerId)
        return
      }
    }

    if (!calibration) {
      cancelDetection()
      const required = reference.kind === 'line' ? 2 : 4
      const next = [...points, point].slice(0, required)
      setPoints(next)
      return
    }

    if (!pending) {
      setPending(point)
      return
    }

    const line: [Point, Point] = [pending, point]
    const distance = measureDistanceMm(calibration, line[0], line[1])
    if (!Number.isFinite(distance) || distance < 1) {
      setError('Titik terlalu berdekatan. Tap dua titik yang jelas pada objek.')
      setPending(null)
      return
    }

    setLines((current) => ({ ...current, [activeAxis]: line }))
    setPending(null)
    const other = axes.find((axis) => axis !== activeAxis)
    if (other && !lines[other]) setActiveAxis(other)
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!imageSize || !wrapperRef.current) return
    const rect = wrapperRef.current.getBoundingClientRect()
    const point = toNaturalPoint(event)
    if (!point) return
    if (dragIndexRef.current !== null) {
      const dragging = dragIndexRef.current
      setPoints((current) =>
        current.map((candidate, index) => (index === dragging ? point : candidate))
      )
      setLines({})
      setPending(null)
    }
    setMagnifier({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      px: point.x,
      py: point.y,
      width: rect.width,
      height: rect.height,
    })
  }

  const handlePointerUp = () => {
    if (dragIndexRef.current === null) return
    dragIndexRef.current = null
    setLines({})
    setPending(null)
  }

  const submit = async () => {
    if (!calibration) return
    if (!Object.keys(measured).length) {
      setError('Ukur minimal satu dimensi dengan menandai titik A dan B.')
      return
    }
    await onSave({
      values: measured,
      referenceType,
      referenceWidthMm: calibration.kind === 'rect' ? calibration.widthMm : undefined,
      referenceHeightMm: calibration.kind === 'rect' ? calibration.heightMm : undefined,
      scalePxPerMm: Number(calibration.pxPerMm.toFixed(6)),
      accuracyPct: accuracy ?? 2,
      method: 'reference',
      points: {
        reference: {
          type: referenceType,
          label: reference.label,
          corners: points,
          widthMm: calibration.kind === 'rect' ? calibration.widthMm : undefined,
          heightMm: calibration.kind === 'rect' ? calibration.heightMm : undefined,
          aspectErrorPercent:
            calibration.kind === 'rect' ? Number(calibration.aspectErrorPercent.toFixed(2)) : null,
        },
        lines: Object.fromEntries(
          Object.entries(lines)
            .filter(([, line]) => Boolean(line))
            .map(([axis, line]) => [
              axis,
              {
                a: line![0],
                b: line![1],
                mm: measured[axis as MeasureAxis] ?? null,
              },
            ])
        ),
        image: imageSize,
      },
    })
  }

  const required = reference.kind === 'line' ? 2 : 4
  const steps = calibration ? 'measure' : 'calibrate'

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      footer={null}
      width={1040}
      className="measure-workspace-modal"
      destroyOnHidden
      title={
        <Space wrap>
          <Ruler size={18} />
          <span>Ukur {SIDE_LABELS[side]}</span>
          <Tag color={calibration ? 'green' : 'blue'}>
            {calibration ? 'Referensi terkunci' : 'Kalibrasi referensi'}
          </Tag>
        </Space>
      }
      styles={{ body: { paddingTop: 8 } }}
    >
      <div className="measure-workbench">
        <div className="measure-workbench-canvas">
          <div
            ref={wrapperRef}
            className="measure-image-wrap"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={() => setMagnifier(null)}
          >
            {imageUrl ? (
              <img
                ref={imageRef}
                src={imageUrl}
                alt={`Foto ${SIDE_LABELS[side]} untuk diukur`}
                draggable={false}
                onLoad={(event) =>
                  setImageSize({
                    width: event.currentTarget.naturalWidth,
                    height: event.currentTarget.naturalHeight,
                  })
                }
              />
            ) : (
              <div className="measure-image-placeholder">Foto belum tersedia</div>
            )}

            {imageSize && (
              <svg
                className="measure-overlay"
                viewBox={`0 0 ${imageSize.width} ${imageSize.height}`}
                preserveAspectRatio="none"
                aria-hidden
              >
                {points.length > 0 && (
                  <polyline
                    points={points.map((point) => `${point.x},${point.y}`).join(' ')}
                    fill={points.length === required ? 'rgba(34,197,94,0.1)' : 'none'}
                    stroke="#22c55e"
                    strokeWidth={Math.max(2, imageSize.width / 320)}
                    strokeDasharray={points.length === required ? undefined : '10 8'}
                  />
                )}
                {points.map((point, index) => (
                  <g key={`ref-${index}`}>
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={Math.max(6, imageSize.width / 110)}
                      fill="#22c55e"
                      stroke="#fff"
                      strokeWidth={Math.max(1, imageSize.width / 600)}
                    />
                    <text
                      x={point.x + Math.max(10, imageSize.width / 90)}
                      y={point.y - Math.max(8, imageSize.width / 120)}
                      fill="#fff"
                      stroke="#111827"
                      strokeWidth={Math.max(2, imageSize.width / 450)}
                      paintOrder="stroke"
                      fontSize={Math.max(12, imageSize.width / 42)}
                      fontWeight={700}
                    >
                      {reference.kind === 'line' ? (index === 0 ? 'Awal' : 'Akhir') : index + 1}
                    </text>
                  </g>
                ))}

                {axes.map((axis) => {
                  const line = lines[axis]
                  if (!line) return null
                  const color =
                    axis === 'width' ? '#f97316' : axis === 'height' ? '#3b82f6' : '#a855f7'
                  const mx = (line[0].x + line[1].x) / 2
                  const my = (line[0].y + line[1].y) / 2
                  const label = `${AXIS_LABELS[axis]} ${formatMm(measured[axis], unit)}`
                  const fontSize = Math.max(13, imageSize.width / 40)
                  return (
                    <g key={axis}>
                      <line
                        x1={line[0].x}
                        y1={line[0].y}
                        x2={line[1].x}
                        y2={line[1].y}
                        stroke={color}
                        strokeWidth={Math.max(3, imageSize.width / 220)}
                        strokeLinecap="round"
                      />
                      <circle cx={line[0].x} cy={line[0].y} r={fontSize * 0.45} fill={color} />
                      <circle cx={line[1].x} cy={line[1].y} r={fontSize * 0.45} fill={color} />
                      <text
                        x={mx}
                        y={my - fontSize * 0.6}
                        textAnchor="middle"
                        fill="#fff"
                        stroke={color}
                        strokeWidth={fontSize * 0.3}
                        paintOrder="stroke"
                        fontSize={fontSize}
                        fontWeight={800}
                      >
                        {label}
                      </text>
                    </g>
                  )
                })}

                {pending && (
                  <circle
                    cx={pending.x}
                    cy={pending.y}
                    r={Math.max(8, imageSize.width / 90)}
                    fill="none"
                    stroke="#f97316"
                    strokeWidth={Math.max(3, imageSize.width / 250)}
                  />
                )}
              </svg>
            )}

            {magnifier && imageUrl && (
              <div
                className="measure-magnifier"
                style={{
                  left: magnifier.x,
                  top: magnifier.y,
                  backgroundImage: `url(${imageUrl})`,
                  backgroundSize: `${magnifier.width * 2.4}px ${magnifier.height * 2.4}px`,
                  backgroundPosition: `${-(magnifier.px / (imageSize?.width ?? 1)) * magnifier.width * 2.4 + 48}px ${-(magnifier.py / (imageSize?.height ?? 1)) * magnifier.height * 2.4 + 48}px`,
                }}
              />
            )}
          </div>

          <div className="measure-canvas-hint">
            <Crosshair size={15} />
            {steps === 'calibrate' ? (
              <span>
                {reference.kind === 'line'
                  ? 'Tap ujung awal dan ujung akhir penggaris 30 cm.'
                  : `Tap 4 sudut ${reference.label.toLowerCase()} berurutan: ${CORNER_LABELS.join(' → ')}.`}
              </span>
            ) : (
              <span>
                Tap titik A lalu titik B pada <strong>{AXIS_LABELS[activeAxis]}</strong>. Garis akan
                muncul beserta hasil cm.
              </span>
            )}
          </div>
        </div>

        <div className="measure-workbench-panel">
          {steps === 'calibrate' ? (
            <>
              <Typography.Text strong>1. Pilih referensi</Typography.Text>
              <Select
                showSearch
                optionFilterProp="label"
                value={referenceType}
                style={{ width: '100%' }}
                onChange={(value) => {
                  resetCalibration()
                  setReferenceType(value)
                  if (value !== 'custom') {
                    axiosIns.post(`/api/measure/references/${value}/use`).catch(() => undefined)
                  }
                }}
                options={references.map((item) => ({
                  value: item.id,
                  label: `${item.isFavorite ? '★ ' : ''}${item.name}`,
                }))}
              />
              {referenceType === 'custom' && (
                <div className="measure-custom-ref">
                  <label>
                    <span>Lebar referensi</span>
                    <InputNumber
                      min={0.5}
                      max={500}
                      step={0.1}
                      addonAfter="cm"
                      value={customWidth}
                      onChange={(value) => {
                        resetCalibration()
                        setCustomWidth(Number(value) || 1)
                      }}
                      style={{ width: '100%' }}
                    />
                  </label>
                  <label>
                    <span>Tinggi referensi</span>
                    <InputNumber
                      min={0.5}
                      max={500}
                      step={0.1}
                      addonAfter="cm"
                      value={customHeight}
                      onChange={(value) => {
                        resetCalibration()
                        setCustomHeight(Number(value) || 1)
                      }}
                      style={{ width: '100%' }}
                    />
                  </label>
                </div>
              )}
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {reference.kind === 'line'
                  ? 'Letakkan penggaris 30 cm di bidang yang sama dengan objek.'
                  : 'Tap sudut referensi searah jarum jam, mulai kiri atas.'}
              </Typography.Text>
              {reference.kind === 'rect' && (
                <div className="measure-detect">
                  {detecting ? (
                    <span className="measure-detect-busy">
                      <Spin size="small" /> Mendeteksi referensi… (OpenCV.js dimuat sekali, ±11 MB)
                    </span>
                  ) : autoDetected ? (
                    <Alert
                      type="success"
                      showIcon
                      title="Referensi terdeteksi otomatis"
                      description={`Kecocokan rasio ${(100 - autoDetected.ratioError)
                        .toFixed(1)
                        .replace('.', ',')}%. Tap/geser titik hijau untuk koreksi.`}
                      action={
                        <Button size="small" onClick={() => runDetection(true)}>
                          Deteksi ulang
                        </Button>
                      }
                    />
                  ) : detectError ? (
                    <Alert
                      type="warning"
                      showIcon
                      title="Deteksi otomatis belum berhasil"
                      description={`${detectError} Tap 4 sudut referensi secara manual.`}
                      action={
                        <Button size="small" onClick={() => runDetection(true)}>
                          Coba lagi
                        </Button>
                      }
                    />
                  ) : (
                    <Button
                      size="small"
                      icon={<ScanLine size={14} />}
                      onClick={() => runDetection(true)}
                    >
                      Deteksi otomatis
                    </Button>
                  )}
                </div>
              )}

              <div className="measure-progress">
                <span>
                  Titik referensi {points.length}/{required}
                </span>
                <Button
                  size="small"
                  icon={<Undo2 size={14} />}
                  disabled={!points.length}
                  onClick={() => setPoints((current) => current.slice(0, -1))}
                >
                  Hapus titik
                </Button>
              </div>
            </>
          ) : (
            <>
              <Space wrap>
                <Typography.Text strong>2. Ukur objek</Typography.Text>
                <Tag color="green">Referensi siap</Tag>
                <Button size="small" icon={<RotateCcw size={14} />} onClick={resetCalibration}>
                  Ganti referensi
                </Button>
              </Space>

              {autoDetected && (
                <Alert
                  type="success"
                  showIcon
                  title="Sudut referensi terisi otomatis"
                  description={`Kecocokan rasio ${(100 - autoDetected.ratioError)
                    .toFixed(1)
                    .replace(
                      '.',
                      ','
                    )}%. Geser titik hijau bila sudut belum tepat; garis ukur akan dihitung ulang.`}
                  action={
                    <Button size="small" onClick={() => runDetection(true)}>
                      Deteksi ulang
                    </Button>
                  }
                />
              )}

              <div className="measure-axis-list">
                {axes.map((axis) => {
                  const value = measured[axis]
                  const done = Boolean(lines[axis])
                  return (
                    <button
                      key={axis}
                      type="button"
                      className={`measure-axis-card${activeAxis === axis ? ' is-active' : ''}${done ? ' is-done' : ''}`}
                      onClick={() => {
                        setActiveAxis(axis)
                        setPending(null)
                        setError(null)
                      }}
                    >
                      <span className="measure-axis-name">
                        {AXIS_LABELS[axis]}
                        <small>
                          {axis === 'width'
                            ? 'Lebar (X)'
                            : axis === 'height'
                              ? 'Tinggi (Z)'
                              : 'Panjang (Y)'}
                        </small>
                      </span>
                      <strong>{formatMm(value, unit)}</strong>
                      <span className="measure-axis-state">
                        {done ? <Check size={14} /> : activeAxis === axis ? 'Tap A → B' : 'Belum'}
                      </span>
                    </button>
                  )
                })}
              </div>

              {pending && (
                <Alert
                  type="info"
                  showIcon
                  title={`Titik A tersimpan. Tap titik B untuk ${AXIS_LABELS[activeAxis]}.`}
                  action={
                    <Button size="small" type="text" onClick={() => setPending(null)}>
                      Batal
                    </Button>
                  }
                />
              )}

              {calibration && (
                <div className="measure-calibration-meta">
                  <span>
                    Skala <strong>{calibration.pxPerMm.toFixed(2)} px/mm</strong>
                  </span>
                  <span>
                    Estimasi akurasi <strong>±{accuracy}%</strong>
                  </span>
                </div>
              )}

              {calibration?.kind === 'rect' && calibration.aspectErrorPercent > 3 && (
                <Alert
                  type="warning"
                  showIcon
                  title={`Rasio referensi menyimpang ${calibration.aspectErrorPercent
                    .toFixed(1)
                    .replace('.', ',')}%`}
                  description="Foto kurang lurus atau sudut referensi kurang tepat. Koreksi perspektif sudah diterapkan, tetapi hasil bisa meleset. Sebaiknya ulangi foto dari posisi tegak lurus."
                />
              )}
            </>
          )}

          {error && <Alert type="error" showIcon title={error} />}

          <Divider style={{ margin: '4px 0' }} />

          <div className="measure-workbench-footer">
            <Space wrap>
              <Button onClick={onCancel}>Batal</Button>
              <Button
                type="primary"
                icon={<Maximize2 size={16} />}
                loading={saving}
                disabled={!Object.keys(measured).length}
                onClick={submit}
              >
                Simpan ukuran
              </Button>
            </Space>
            <Space wrap size={4}>
              <PencilRuler size={14} />
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {Object.keys(measured).length
                  ? `${Object.keys(measured).length} dimensi terukur`
                  : 'Belum ada dimensi terukur'}
              </Typography.Text>
            </Space>
          </div>
        </div>
      </div>
    </Modal>
  )
}

function bestRectCalibration(corners: Point[], widthMm: number, heightMm: number) {
  const normal = createRectCalibration(corners, { widthMm, heightMm })
  const swapped = createRectCalibration(corners, { widthMm: heightMm, heightMm: widthMm })
  if (!normal) return swapped
  if (!swapped) return normal
  const normalError = normal.aspectErrorPercent
  const swappedError = swapped.aspectErrorPercent
  return swappedError < normalError ? swapped : normal
}
