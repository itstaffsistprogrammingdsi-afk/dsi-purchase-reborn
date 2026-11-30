import type { MeasureSide, MeasureUnit, PhotoMeasurement } from '~/lib/measure-core'

export type MeasurementPhotoDto = {
  id: string
  sessionId: string
  side: MeasureSide
  path: string
  referenceType: string | null
  referenceWidthMm: number | string | null
  referenceHeightMm: number | string | null
  scalePxPerMm: number | string | null
  points: Record<string, unknown> | null
  values: Partial<Record<'length' | 'width' | 'height', number>>
  method: 'webxr' | 'reference' | 'manual'
  accuracyPct: number | string | null
  meta: Record<string, unknown> | null
  createdAt: string
  updatedAt: string
}

export type MeasurementSessionDto = {
  id: string
  userId: string
  name: string
  mode: 'webxr' | 'reference'
  status: 'draft' | 'completed'
  unit: MeasureUnit
  lengthCm: number | string | null
  widthCm: number | string | null
  heightCm: number | string | null
  accuracyPct: number | string | null
  sufficiency: Record<string, unknown> | null
  arMeasurement: {
    lengthMm?: number | string
    widthMm?: number | string
    heightMm?: number | string
    accuracyPct?: number | string
    method?: 'webxr' | 'arcore'
    label?: string
    trackingQuality?: string
    measuredAt?: string
  } | null
  notes: string | null
  completedAt: string | null
  createdAt: string
  updatedAt: string
  photos: MeasurementPhotoDto[]
}

export function photoToMeasurement(photo: MeasurementPhotoDto): PhotoMeasurement {
  return {
    id: photo.id,
    side: photo.side,
    values: photo.values,
    referenceType: (photo.referenceType ?? undefined) as PhotoMeasurement['referenceType'],
    accuracyPct: photo.accuracyPct === null ? undefined : Number(photo.accuracyPct),
    method: photo.method,
  }
}

export function photoUrl(path: string) {
  return /^(https?:|blob:|data:)/.test(path) ? path : `/${path.replace(/^\/+/, '')}`
}

export function numeric(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}
