import {
  AXIS_LABELS,
  SIDE_LABELS,
  formatMm,
  sideAxes,
  type MeasureUnit,
  type Point,
} from '~/lib/measure-core'
import type { MeasurementPhotoDto } from './types'
import { photoUrl } from './types'

function drawArrow(
  context: CanvasRenderingContext2D,
  a: Point,
  b: Point,
  color: string,
  width: number
) {
  context.strokeStyle = color
  context.fillStyle = color
  context.lineWidth = width
  context.lineCap = 'round'
  context.beginPath()
  context.moveTo(a.x, a.y)
  context.lineTo(b.x, b.y)
  context.stroke()

  const angle = Math.atan2(b.y - a.y, b.x - a.x)
  const head = Math.max(10, width * 4)
  for (const [point, direction] of [
    [a, angle + Math.PI],
    [b, angle],
  ] as const) {
    context.beginPath()
    context.moveTo(point.x, point.y)
    context.lineTo(
      point.x + Math.cos(direction - 0.5) * head,
      point.y + Math.sin(direction - 0.5) * head
    )
    context.lineTo(
      point.x + Math.cos(direction + 0.5) * head,
      point.y + Math.sin(direction + 0.5) * head
    )
    context.closePath()
    context.fill()
  }
}

export async function downloadAnnotatedPhoto(photo: MeasurementPhotoDto, unit: MeasureUnit) {
  const image = new Image()
  image.src = photoUrl(photo.path)
  await image.decode()

  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas tidak tersedia.')

  context.drawImage(image, 0, 0)
  const base = Math.max(2, canvas.width / 500)
  const fontSize = Math.max(16, canvas.width / 38)

  const points = (photo.points ?? {}) as Record<string, any>
  const corners = Array.isArray(points.reference?.corners) ? points.reference.corners : []
  if (corners.length >= 2) {
    context.strokeStyle = '#22c55e'
    context.lineWidth = base
    context.setLineDash([base * 4, base * 3])
    context.beginPath()
    corners.forEach((point: Point, index: number) => {
      if (index === 0) context.moveTo(point.x, point.y)
      else context.lineTo(point.x, point.y)
    })
    if (corners.length >= 4) context.closePath()
    context.stroke()
    context.setLineDash([])
    context.fillStyle = '#22c55e'
    corners.forEach((point: Point) => {
      context.beginPath()
      context.arc(point.x, point.y, base * 3, 0, Math.PI * 2)
      context.fill()
    })
  }

  const colors: Record<string, string> = {
    width: '#f97316',
    height: '#2563eb',
    length: '#9333ea',
  }
  for (const axis of sideAxes(photo.side)) {
    const line = points.lines?.[axis]
    if (!line?.a || !line?.b) continue
    const color = colors[axis] ?? '#f97316'
    drawArrow(context, line.a, line.b, color, base * 2)
    const value = photo.values?.[axis]
    const label = `${AXIS_LABELS[axis]} ${formatMm(value, unit)}`
    const middle = { x: (line.a.x + line.b.x) / 2, y: (line.a.y + line.b.y) / 2 }
    context.font = `800 ${fontSize}px system-ui, sans-serif`
    const padding = fontSize * 0.4
    const width = context.measureText(label).width + padding * 2
    const height = fontSize + padding * 2
    context.fillStyle = 'rgba(17, 24, 39, 0.82)'
    roundedRect(context, middle.x - width / 2, middle.y - height * 1.6, width, height, height / 2)
    context.fill()
    context.fillStyle = '#fff'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(label, middle.x, middle.y - height * 1.6 + height / 2)
  }

  context.fillStyle = 'rgba(17, 24, 39, 0.72)'
  context.fillRect(0, canvas.height - fontSize * 2.2, canvas.width, fontSize * 2.2)
  context.fillStyle = '#fff'
  context.textAlign = 'left'
  context.font = `600 ${fontSize * 0.72}px system-ui, sans-serif`
  context.fillText(
    `DSI Measure · ${SIDE_LABELS[photo.side]} · estimasi ±${Number(photo.accuracyPct ?? 2).toLocaleString('id-ID')}%`,
    fontSize * 0.6,
    canvas.height - fontSize * 1.1
  )

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.92)
  )
  if (!blob) throw new Error('Gagal membuat foto anotasi.')
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `ukur-${photo.side}-${photo.sessionId.slice(0, 8)}.jpg`
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  context.beginPath()
  context.roundRect(x, y, width, height, radius)
}
