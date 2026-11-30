export type MeasureAxis = 'length' | 'width' | 'height'
export type MeasureSide = 'front' | 'back' | 'right' | 'left' | 'top' | 'bottom'

export const SIDE_AXES_SERVER: Record<MeasureSide, [MeasureAxis, MeasureAxis]> = {
  front: ['width', 'height'],
  back: ['width', 'height'],
  right: ['length', 'height'],
  left: ['length', 'height'],
  top: ['width', 'length'],
  bottom: ['width', 'length'],
}

export type RulePhoto = {
  side: MeasureSide
  values: Partial<Record<MeasureAxis, number>>
  accuracyPct?: number | null
}

export type DirectValues = {
  lengthMm?: number | null
  widthMm?: number | null
  heightMm?: number | null
  accuracyPct?: number | null
  label?: string
}

export type RuleResult = {
  lengthCm: number | null
  widthCm: number | null
  heightCm: number | null
  accuracyPct: number | null
  missing: MeasureAxis[]
  warnings: string[]
  complete: boolean
  sources: Record<MeasureAxis, { sides: MeasureSide[]; labels: string[]; averageMm: number | null }>
  sides: MeasureSide[]
}

const AXIS_SIDES: Record<MeasureAxis, MeasureSide[]> = {
  width: ['front', 'back', 'top', 'bottom'],
  height: ['front', 'back', 'right', 'left'],
  length: ['right', 'left', 'top', 'bottom'],
}

const AXIS_LABELS: Record<MeasureAxis, string> = {
  length: 'Panjang',
  width: 'Lebar',
  height: 'Tinggi',
}

const SIDE_LABELS: Record<MeasureSide, string> = {
  front: 'Depan',
  back: 'Belakang',
  right: 'Kanan',
  left: 'Kiri',
  top: 'Atas',
  bottom: 'Bawah',
}

const AXES: MeasureAxis[] = ['length', 'width', 'height']

/**
 * Salinan aturan klien (inertia/lib/measure-core/sufficiency.ts).
 * Backend menghitung ulang agar hasil tidak bisa dipalsukan dari browser.
 * Jaga kedua implementasi tetap konsisten; unit test backend ada di
 * tests/unit/measurement_rules.spec.ts.
 */
export function computeSessionDimensions(
  photos: RulePhoto[],
  tolerancePercent = 3,
  direct?: DirectValues | null
): RuleResult {
  const warnings: string[] = []
  const sources = {} as RuleResult['sources']
  const averages: Partial<Record<MeasureAxis, number>> = {}
  const allAccuracies: number[] = []

  for (const axis of AXES) {
    const values: Array<{
      label: string
      side?: MeasureSide
      value: number
      accuracyPct?: number | null
    }> = []

    for (const photo of photos) {
      if (!SIDE_AXES_SERVER[photo.side]?.includes(axis)) continue
      const value = photo.values?.[axis]
      if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
        values.push({
          label: SIDE_LABELS[photo.side],
          side: photo.side,
          value,
          accuracyPct: photo.accuracyPct,
        })
      }
    }

    const directValue =
      axis === 'length' ? direct?.lengthMm : axis === 'width' ? direct?.widthMm : direct?.heightMm
    if (typeof directValue === 'number' && Number.isFinite(directValue) && directValue > 0) {
      values.push({
        label: direct?.label ?? 'WebXR AR',
        value: directValue,
        accuracyPct: direct?.accuracyPct,
      })
    }

    if (!values.length) {
      sources[axis] = { sides: [], labels: [], averageMm: null }
      continue
    }

    const average = values.reduce((total, entry) => total + entry.value, 0) / values.length
    const min = Math.min(...values.map((entry) => entry.value))
    const max = Math.max(...values.map((entry) => entry.value))
    const spread = average > 0 ? ((max - min) / average) * 100 : 0
    const sides = [
      ...new Set(
        values.map((entry) => entry.side).filter((side): side is MeasureSide => Boolean(side))
      ),
    ]
    const labels = [...new Set(values.map((entry) => entry.label))]

    if (values.length > 1 && spread > tolerancePercent) {
      warnings.push(
        `${AXIS_LABELS[axis]} dari ${labels.join(
          ' & '
        )} berbeda ${spread.toFixed(1).replace('.', ',')}%. Periksa kembali foto atau ukur ulang.`
      )
    }

    for (const entry of values) {
      if (typeof entry.accuracyPct === 'number' && entry.accuracyPct > 0) {
        allAccuracies.push(entry.accuracyPct)
      }
    }

    sources[axis] = { sides, labels, averageMm: Number(average.toFixed(2)) }
    averages[axis] = average
  }

  const toCm = (value: number | undefined) =>
    value === undefined ? null : Number((value / 10).toFixed(2))
  const missing = AXES.filter((axis) => sources[axis].averageMm === null)

  return {
    lengthCm: toCm(averages.length),
    widthCm: toCm(averages.width),
    heightCm: toCm(averages.height),
    accuracyPct: allAccuracies.length ? Math.max(...allAccuracies) : null,
    missing,
    warnings,
    complete: missing.length === 0,
    sources,
    sides: [...new Set(photos.map((photo) => photo.side))],
  }
}

export function suggestNextSides(photos: RulePhoto[]): MeasureSide[] {
  const missing = AXES.filter((axis) => {
    const values = photos
      .filter((photo) => SIDE_AXES_SERVER[photo.side]?.includes(axis))
      .map((photo) => photo.values?.[axis])
      .filter((value): value is number => typeof value === 'number' && value > 0)
    return values.length === 0
  })
  const captured = new Set(photos.map((photo) => photo.side))
  return Array.from(new Set(missing.flatMap((axis) => AXIS_SIDES[axis])))
    .filter((side) => !captured.has(side))
    .slice(0, 2)
}
