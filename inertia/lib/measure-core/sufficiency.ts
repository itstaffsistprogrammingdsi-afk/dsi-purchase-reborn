import { SIDE_AXES, SIDE_LABELS } from './reference'
import type {
  AxisSource,
  DirectMeasurement,
  MeasureAxis,
  MeasureSide,
  PhotoMeasurement,
  SufficiencyOptions,
  SufficiencyResult,
} from './types'

export const AXIS_LABELS: Record<MeasureAxis, string> = {
  length: 'Panjang',
  width: 'Lebar',
  height: 'Tinggi',
}

export const AXIS_UNIT_HINT: Record<MeasureAxis, string> = {
  length: 'Kedalaman (Y)',
  width: 'Lebar (X)',
  height: 'Tinggi (Z)',
}

const AXIS_SIDES: Record<MeasureAxis, MeasureSide[]> = {
  width: ['front', 'back', 'top', 'bottom'],
  height: ['front', 'back', 'right', 'left'],
  length: ['right', 'left', 'top', 'bottom'],
}

const AXES: MeasureAxis[] = ['length', 'width', 'height']

export function sideAxes(side: MeasureSide) {
  return SIDE_AXES[side]
}

export function axisHasValue(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

export function visibleDimensions(photos: PhotoMeasurement[]): MeasureAxis[] {
  const axes = new Set<MeasureAxis>()
  for (const photo of photos) {
    for (const axis of sideAxes(photo.side)) {
      if (axisHasValue(photo.values[axis])) axes.add(axis)
    }
  }
  return AXES.filter((axis) => axes.has(axis))
}

export function computeSufficiency(
  photos: PhotoMeasurement[],
  options: SufficiencyOptions = {},
  direct?: DirectMeasurement | null
): SufficiencyResult {
  const tolerance = options.tolerancePercent ?? 3
  const maxSuggestions = options.maxSuggestedSides ?? 2
  const warnings: string[] = []
  const dimensions = {} as Record<MeasureAxis, number | null>
  const sources = {} as Record<MeasureAxis, AxisSource>
  const validPhotos = photos.filter((photo) => photo && photo.side)

  for (const axis of AXES) {
    const entries: Array<{
      side?: MeasureSide
      label: string
      value: number
      accuracyPct?: number
    }> = []

    for (const photo of validPhotos) {
      const value = photo.values?.[axis]
      if (axisHasValue(value)) {
        entries.push({
          side: photo.side,
          label: SIDE_LABELS[photo.side],
          value,
          accuracyPct: photo.accuracyPct,
        })
      }
    }

    const directValue =
      axis === 'length' ? direct?.lengthMm : axis === 'width' ? direct?.widthMm : direct?.heightMm
    if (axisHasValue(directValue)) {
      entries.push({
        label: direct?.label ?? 'WebXR AR',
        value: directValue,
        accuracyPct: direct?.accuracyPct ?? undefined,
      })
    }

    if (entries.length === 0) {
      dimensions[axis] = null
      sources[axis] = {
        axis,
        valueMm: null,
        sides: [],
        labels: [],
        label: 'Belum tersedia',
        accuracyPct: null,
      }
      continue
    }

    const average = entries.reduce((total, entry) => total + entry.value, 0) / entries.length
    const min = Math.min(...entries.map((entry) => entry.value))
    const max = Math.max(...entries.map((entry) => entry.value))
    const spread = average > 0 ? ((max - min) / average) * 100 : 0

    if (entries.length > 1 && spread > tolerance) {
      warnings.push(
        `${AXIS_LABELS[axis]} dari ${entries
          .map((entry) => entry.label)
          .join(
            ' & '
          )} berbeda ${spread.toFixed(1).replace('.', ',')}%. Periksa kembali foto atau ukur ulang.`
      )
    }

    dimensions[axis] = Number(average.toFixed(2))
    const sides = [
      ...new Set(
        entries.map((entry) => entry.side).filter((side): side is MeasureSide => Boolean(side))
      ),
    ]
    const labels = [...new Set(entries.map((entry) => entry.label))]
    const accuracies = entries
      .map((entry) => entry.accuracyPct)
      .filter((value): value is number => typeof value === 'number' && value > 0)

    sources[axis] = {
      axis,
      valueMm: dimensions[axis],
      sides,
      labels,
      label: labels.length === 1 ? `Dari ${labels[0]}` : `Rata-rata ${labels.join(' & ')}`,
      accuracyPct: accuracies.length ? Math.max(...accuracies) : null,
    }
  }

  const missing = AXES.filter((axis) => dimensions[axis] === null)
  const capturedSides = new Set(validPhotos.map((photo) => photo.side))
  const suggestions = Array.from(new Set(missing.flatMap((axis) => AXIS_SIDES[axis])))
    .filter((side) => !capturedSides.has(side))
    .map((side) => ({
      side,
      covers: missing.filter((axis) => AXIS_SIDES[axis].includes(side)).length,
    }))
    .sort((a, b) => b.covers - a.covers)
    .slice(0, maxSuggestions)
    .map((entry) => entry.side)

  return {
    dimensions,
    sources,
    missing,
    warnings,
    suggestedSides: suggestions,
    complete: missing.length === 0,
  }
}

export function missingDimensionMessage(result: SufficiencyResult) {
  if (result.complete) return null
  const labels = result.missing.map((axis) => AXIS_LABELS[axis]).join(', ')
  const suggestion = result.suggestedSides.map((side) => SIDE_LABELS[side]).join(' atau ')
  return `Dimensi ${labels} belum bisa dihitung.${
    suggestion ? ` Tambahkan foto tampak ${suggestion.toLowerCase()}.` : ''
  }`
}
