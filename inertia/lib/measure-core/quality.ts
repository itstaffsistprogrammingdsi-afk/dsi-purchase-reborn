export type ImageQualityConfig = {
  blurThreshold?: number
  darkThreshold?: number
  brightThreshold?: number
  maxSampleSize?: number
}

export type ImageQuality = {
  brightness: number
  blurScore: number
  tooDark: boolean
  tooBright: boolean
  blurry: boolean
  ok: boolean
}

const defaultConfig: Required<ImageQualityConfig> = {
  blurThreshold: 70,
  darkThreshold: 45,
  brightThreshold: 242,
  maxSampleSize: 360,
}

/**
 * Variance of the Laplacian on a downsampled grayscale image.
 * A low score means soft edges: likely out of focus or motion blur.
 */
export function analyseGrayscale(
  grayscale: Float32Array,
  width: number,
  height: number,
  config: ImageQualityConfig = {}
): ImageQuality {
  const merged = { ...defaultConfig, ...config }
  let sum = 0
  for (let index = 0; index < grayscale.length; index += 1) sum += grayscale[index]
  const brightness = grayscale.length ? sum / grayscale.length : 0

  const values: number[] = []
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const center = y * width + x
      const laplacian =
        grayscale[center - width] +
        grayscale[center + width] +
        grayscale[center - 1] +
        grayscale[center + 1] -
        4 * grayscale[center]
      values.push(laplacian)
    }
  }

  const mean = values.length ? values.reduce((total, value) => total + value, 0) / values.length : 0
  const variance = values.length
    ? values.reduce((total, value) => total + (value - mean) ** 2, 0) / values.length
    : 0

  const tooDark = brightness < merged.darkThreshold
  const tooBright = brightness > merged.brightThreshold
  const blurry = variance < merged.blurThreshold

  return {
    brightness: Number(brightness.toFixed(1)),
    blurScore: Number(variance.toFixed(1)),
    tooDark,
    tooBright,
    blurry,
    ok: !tooDark && !tooBright && !blurry,
  }
}

export async function analyseImageQuality(
  source: HTMLImageElement | HTMLCanvasElement,
  config: ImageQualityConfig = {}
): Promise<ImageQuality> {
  const merged = { ...defaultConfig, ...config }
  const naturalWidth = source instanceof HTMLImageElement ? source.naturalWidth : source.width
  const naturalHeight = source instanceof HTMLImageElement ? source.naturalHeight : source.height
  const ratio = Math.min(1, merged.maxSampleSize / Math.max(naturalWidth, naturalHeight))
  const width = Math.max(1, Math.round(naturalWidth * ratio))
  const height = Math.max(1, Math.round(naturalHeight * ratio))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Canvas tidak tersedia di browser ini.')
  context.drawImage(source, 0, 0, width, height)
  const { data } = context.getImageData(0, 0, width, height)
  const grayscale = new Float32Array(width * height)
  for (let index = 0; index < grayscale.length; index += 1) {
    const offset = index * 4
    grayscale[index] = 0.299 * data[offset] + 0.587 * data[offset + 1] + 0.114 * data[offset + 2]
  }
  return analyseGrayscale(grayscale, width, height, config)
}
