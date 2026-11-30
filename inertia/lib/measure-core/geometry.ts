import type { Point, RectReference } from './types'

export type Homography = number[]

export function distancePx(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

/**
 * Solve an 8x8 linear system with partial pivoting.
 * Returns null when the system is singular (mis-tapped corners).
 */
function solveLinearSystem(matrix: number[][], vector: number[]): number[] | null {
  const size = vector.length
  const rows = matrix.map((row, index) => [...row, vector[index]])

  for (let column = 0; column < size; column += 1) {
    let pivot = column
    for (let row = column + 1; row < size; row += 1) {
      if (Math.abs(rows[row][column]) > Math.abs(rows[pivot][column])) pivot = row
    }
    if (Math.abs(rows[pivot][column]) < 1e-10) return null
    ;[rows[column], rows[pivot]] = [rows[pivot], rows[column]]

    const divisor = rows[column][column]
    for (let index = column; index <= size; index += 1) rows[column][index] /= divisor

    for (let row = 0; row < size; row += 1) {
      if (row === column) continue
      const factor = rows[row][column]
      if (!factor) continue
      for (let index = column; index <= size; index += 1) {
        rows[row][index] -= factor * rows[column][index]
      }
    }
  }

  return rows.map((row) => row[size])
}

/**
 * Homography mapping source points to destination points.
 * Points must be in the same order (4 pairs).
 */
export function computeHomography(source: Point[], destination: Point[]): Homography | null {
  if (source.length !== 4 || destination.length !== 4) return null
  const matrix: number[][] = []
  const vector: number[] = []

  for (let index = 0; index < 4; index += 1) {
    const { x, y } = source[index]
    const { x: u, y: v } = destination[index]
    matrix.push([x, y, 1, 0, 0, 0, -u * x, -u * y])
    vector.push(u)
    matrix.push([0, 0, 0, x, y, 1, -v * x, -v * y])
    vector.push(v)
  }

  const solution = solveLinearSystem(matrix, vector)
  if (!solution) return null
  return [...solution, 1]
}

export function applyHomography(homography: Homography, point: Point): Point {
  const [h11, h12, h13, h21, h22, h23, h31, h32, h33] = homography
  const denominator = h31 * point.x + h32 * point.y + h33
  if (Math.abs(denominator) < 1e-10) return { x: Number.NaN, y: Number.NaN }
  return {
    x: (h11 * point.x + h12 * point.y + h13) / denominator,
    y: (h21 * point.x + h22 * point.y + h23) / denominator,
  }
}

export function rectPoints(widthMm: number, heightMm: number): Point[] {
  return [
    { x: 0, y: 0 },
    { x: widthMm, y: 0 },
    { x: widthMm, y: heightMm },
    { x: 0, y: heightMm },
  ]
}

export type RectCalibration = {
  kind: 'rect'
  corners: Point[]
  homography: Homography
  widthMm: number
  heightMm: number
  pxPerMm: number
  aspectErrorPercent: number
}

/**
 * Calibration from four image corners (TL, TR, BR, BL) of a rectangular
 * reference. Returns a transform from image pixels to millimetres on the
 * reference plane, so perspective is corrected by the homography.
 */
export function createRectCalibration(
  corners: Point[],
  reference: RectReference
): RectCalibration | null {
  if (corners.length !== 4) return null
  const homography = computeHomography(corners, rectPoints(reference.widthMm, reference.heightMm))
  if (!homography) return null

  const top = distancePx(corners[0], corners[1])
  const bottom = distancePx(corners[3], corners[2])
  const left = distancePx(corners[0], corners[3])
  const right = distancePx(corners[1], corners[2])
  const horizontal = (top + bottom) / 2
  const vertical = (left + right) / 2
  const pxPerMm = (horizontal / reference.widthMm + vertical / reference.heightMm) / 2

  // A frontal photo keeps the reference aspect ratio. Large deviation means
  // the phone was tilted or the four corners were tapped imprecisely.
  const measuredRatio = horizontal / Math.max(1, vertical)
  const expectedRatio = reference.widthMm / reference.heightMm
  const aspectErrorPercent = (Math.abs(measuredRatio - expectedRatio) / expectedRatio) * 100

  return {
    kind: 'rect',
    corners,
    homography,
    widthMm: reference.widthMm,
    heightMm: reference.heightMm,
    pxPerMm,
    aspectErrorPercent,
  }
}

export type LineCalibration = {
  kind: 'line'
  start: Point
  end: Point
  lengthMm: number
  pxPerMm: number
}

export function createLineCalibration(
  start: Point,
  end: Point,
  lengthMm: number
): LineCalibration | null {
  const pixels = distancePx(start, end)
  if (pixels < 8 || lengthMm <= 0) return null
  return { kind: 'line', start, end, lengthMm, pxPerMm: pixels / lengthMm }
}

export type Calibration = RectCalibration | LineCalibration

export function measureDistanceMm(calibration: Calibration, a: Point, b: Point) {
  if (calibration.kind === 'line') return distancePx(a, b) / calibration.pxPerMm
  const pointA = applyHomography(calibration.homography, a)
  const pointB = applyHomography(calibration.homography, b)
  return Math.hypot(pointA.x - pointB.x, pointA.y - pointB.y)
}

/**
 * Heuristic accuracy for the on-screen estimate. The dominant error is
 * corner precision relative to the reference size; it is not a guarantee.
 */
export function estimateAccuracyPercent(calibration: Calibration) {
  const referencePixels =
    calibration.kind === 'line'
      ? distancePx(calibration.start, calibration.end)
      : (distancePx(calibration.corners[0], calibration.corners[1]) +
          distancePx(calibration.corners[3], calibration.corners[2])) /
        2
  const base = calibration.kind === 'line' ? 2 : 1
  const estimated = base + (1.5 / Math.max(1, referencePixels)) * 100
  return Math.min(8, Math.max(1, Number(estimated.toFixed(1))))
}

/** Estimated 3D distance between two WebXR hit-test points in metres. */
export function distance3dM(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number }
) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
}
