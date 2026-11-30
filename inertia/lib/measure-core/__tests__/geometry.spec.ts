import {
  applyHomography,
  computeHomography,
  createLineCalibration,
  createRectCalibration,
  distancePx,
  estimateAccuracyPercent,
  measureDistanceMm,
  rectPoints,
} from '../geometry'
import { analyseGrayscale } from '../quality'

describe('kalibrasi garis (penggaris)', () => {
  const calibration = createLineCalibration({ x: 0, y: 0 }, { x: 600, y: 0 }, 300)

  it('menghitung skala px per mm', () => {
    expect(calibration?.pxPerMm).toBeCloseTo(2)
  })

  it('mengubah jarak piksel menjadi mm', () => {
    const result = measureDistanceMm(calibration!, { x: 0, y: 0 }, { x: 150, y: 0 })
    expect(result).toBeCloseTo(75)
  })

  it('menolak kalibrasi yang terlalu pendek', () => {
    expect(createLineCalibration({ x: 0, y: 0 }, { x: 2, y: 0 }, 300)).toBeNull()
  })
})

describe('kalibrasi persegi empat (kartu/A4)', () => {
  it('mengoreksi perspektif dengan homography', () => {
    // Kartu 100 x 50 mm difoto frontal: 10 px/mm.
    const corners = [
      { x: 100, y: 100 },
      { x: 1100, y: 100 },
      { x: 1100, y: 600 },
      { x: 100, y: 600 },
    ]
    const calibration = createRectCalibration(corners, { widthMm: 100, heightMm: 50 })!
    expect(calibration.pxPerMm).toBeCloseTo(10)
    expect(calibration.aspectErrorPercent).toBeCloseTo(0)
    expect(measureDistanceMm(calibration, { x: 200, y: 200 }, { x: 300, y: 200 })).toBeCloseTo(10)
    expect(measureDistanceMm(calibration, { x: 200, y: 200 }, { x: 200, y: 300 })).toBeCloseTo(10)
  })

  it('mendeteksi foto yang tidak lurus dari rasio sisi', () => {
    // Persegi panjang yang dipotret miring: sisi atas lebih pendek.
    const corners = [
      { x: 150, y: 100 },
      { x: 1050, y: 130 },
      { x: 1100, y: 620 },
      { x: 100, y: 600 },
    ]
    const calibration = createRectCalibration(corners, { widthMm: 85.6, heightMm: 53.98 })!
    expect(calibration.aspectErrorPercent).toBeGreaterThan(3)
  })

  it('menolak empat titik yang degeneratif', () => {
    const corners = [
      { x: 10, y: 10 },
      { x: 10, y: 10 },
      { x: 10, y: 10 },
      { x: 10, y: 10 },
    ]
    expect(createRectCalibration(corners, { widthMm: 100, heightMm: 50 })).toBeNull()
  })
})

describe('homography', () => {
  it('memetakan titik referensi ke sudut gambar', () => {
    const reference = rectPoints(100, 50)
    const destination = [
      { x: 20, y: 30 },
      { x: 620, y: 10 },
      { x: 700, y: 410 },
      { x: 10, y: 380 },
    ]
    const homography = computeHomography(reference, destination)!
    destination.forEach((corner, index) => {
      const mapped = applyHomography(homography, reference[index])
      expect(mapped.x).toBeCloseTo(corner.x, 3)
      expect(mapped.y).toBeCloseTo(corner.y, 3)
    })
  })

  it('invers dapat memulihkan koordinat mm', () => {
    const reference = rectPoints(100, 50)
    const image = [
      { x: 20, y: 30 },
      { x: 620, y: 10 },
      { x: 700, y: 410 },
      { x: 10, y: 380 },
    ]
    const toImage = computeHomography(reference, image)!
    const toReference = computeHomography(image, reference)!
    const point = { x: 40, y: 25 }
    const imagePoint = applyHomography(toImage, point)
    const restored = applyHomography(toReference, imagePoint)
    expect(restored.x).toBeCloseTo(point.x, 3)
    expect(restored.y).toBeCloseTo(point.y, 3)
  })

  it('menghitung jarak piksel', () => {
    expect(distancePx({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5)
  })
})

describe('estimasi akurasi', () => {
  it('memberi estimasi lebih baik untuk referensi yang besar di layar', () => {
    const big = createRectCalibration(
      [
        { x: 0, y: 0 },
        { x: 1200, y: 0 },
        { x: 1200, y: 800 },
        { x: 0, y: 800 },
      ],
      { widthMm: 210, heightMm: 297 }
    )!
    const small = createRectCalibration(
      [
        { x: 0, y: 0 },
        { x: 120, y: 0 },
        { x: 120, y: 80 },
        { x: 0, y: 80 },
      ],
      { widthMm: 210, heightMm: 297 }
    )!
    expect(estimateAccuracyPercent(big)).toBeLessThan(estimateAccuracyPercent(small))
  })
})

describe('kualitas gambar', () => {
  it('menandai gambar rata sebagai blur', () => {
    const width = 20
    const height = 20
    const grayscale = new Float32Array(width * height).fill(128)
    const result = analyseGrayscale(grayscale, width, height)
    expect(result.blurry).toBe(true)
    expect(result.ok).toBe(false)
  })

  it('menandai gambar gelap', () => {
    const width = 10
    const height = 10
    const grayscale = new Float32Array(width * height).fill(10)
    const result = analyseGrayscale(grayscale, width, height)
    expect(result.tooDark).toBe(true)
  })

  it('gambar berpola tajam tidak dianggap blur', () => {
    const width = 40
    const height = 40
    const grayscale = new Float32Array(width * height)
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        grayscale[y * width + x] = (x + y) % 2 === 0 ? 20 : 230
      }
    }
    const result = analyseGrayscale(grayscale, width, height)
    expect(result.blurry).toBe(false)
    expect(result.ok).toBe(true)
  })
})
