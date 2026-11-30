import type { Point } from './types'

export type ReferenceDetection = {
  corners: Point[]
  ratio: number
  orientation: 'normal' | 'swapped'
  ratioError: number
  areaRatio: number
  confidence: number
}

type Pending = {
  resolve: (value: ReferenceDetection) => void
  reject: (error: Error) => void
  timer: ReturnType<typeof setTimeout>
}

let worker: Worker | null = null
let sequence = 0
const pending = new Map<number, Pending>()

function getWorker() {
  if (worker) return worker
  worker = new Worker('/workers/opencv-detect.js')
  worker.onmessage = (event: MessageEvent) => {
    const message = event.data
    const request = pending.get(message?.id)
    if (!request) return
    clearTimeout(request.timer)
    pending.delete(message.id)
    if (message.ok) request.resolve(message as ReferenceDetection)
    else request.reject(new Error(message.error ?? 'Deteksi referensi gagal.'))
  }
  worker.onerror = () => {
    for (const request of pending.values()) {
      clearTimeout(request.timer)
      request.reject(new Error('Worker OpenCV gagal dimuat.'))
    }
    pending.clear()
    worker?.terminate()
    worker = null
  }
  return worker
}

/**
 * Detects the largest quadrilateral whose aspect ratio matches the chosen
 * reference. Runs in a Web Worker; the main thread only prepares a downscaled
 * RGBA buffer. Corners are returned in the image's natural coordinates.
 */
export async function detectReference(
  image: HTMLImageElement,
  reference: { widthMm: number; heightMm: number },
  timeoutMs = 45000
): Promise<ReferenceDetection> {
  if (!image.naturalWidth || !image.naturalHeight) {
    throw new Error('Foto belum selesai dimuat.')
  }

  const maxSide = 1280
  const ratio = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight))
  const width = Math.max(1, Math.round(image.naturalWidth * ratio))
  const height = Math.max(1, Math.round(image.naturalHeight * ratio))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Canvas tidak tersedia.')
  context.drawImage(image, 0, 0, width, height)
  const imageData = context.getImageData(0, 0, width, height)
  const scale = image.naturalWidth / width

  const id = ++sequence
  return new Promise<ReferenceDetection>((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id)
      reject(
        new Error(
          'Deteksi otomatis terlalu lama. OpenCV.js mungkin belum termuat; tap 4 sudut manual.'
        )
      )
    }, timeoutMs)

    pending.set(id, { resolve, reject, timer })
    getWorker().postMessage(
      {
        type: 'detect',
        id,
        buffer: imageData.data.buffer,
        width,
        height,
        scale,
        expectedRatio: reference.widthMm / reference.heightMm,
      },
      [imageData.data.buffer]
    )
  })
}
