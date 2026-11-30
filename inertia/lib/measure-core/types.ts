export type MeasureSide = 'front' | 'back' | 'right' | 'left' | 'top' | 'bottom'

export type MeasureAxis = 'length' | 'width' | 'height'

export type MeasureUnit = 'mm' | 'cm'

export type ReferenceType = 'id1' | 'a4' | 'ruler30' | 'custom'

export type MeasureMethod = 'webxr' | 'reference' | 'manual'

export type AxisValues = Partial<Record<MeasureAxis, number>>

export type PhotoMeasurement = {
  id?: string
  side: MeasureSide
  values: AxisValues
  referenceType?: ReferenceType
  accuracyPct?: number
  method?: MeasureMethod
}

export type DirectMeasurement = {
  lengthMm?: number | null
  widthMm?: number | null
  heightMm?: number | null
  accuracyPct?: number | null
  label?: string
}

export type AxisSource = {
  axis: MeasureAxis
  valueMm: number | null
  sides: MeasureSide[]
  labels: string[]
  label: string
  accuracyPct: number | null
}

export type SufficiencyResult = {
  dimensions: Record<MeasureAxis, number | null>
  sources: Record<MeasureAxis, AxisSource>
  missing: MeasureAxis[]
  warnings: string[]
  suggestedSides: MeasureSide[]
  complete: boolean
}

export type SufficiencyOptions = {
  tolerancePercent?: number
  maxSuggestedSides?: number
}

export type Point = { x: number; y: number }

export type RectReference = {
  widthMm: number
  heightMm: number
}
