import type { MeasureAxis, MeasureSide, MeasureUnit, ReferenceType } from './types'

export const SIDE_LABELS: Record<MeasureSide, string> = {
  front: 'Depan',
  back: 'Belakang',
  right: 'Kanan',
  left: 'Kiri',
  top: 'Atas',
  bottom: 'Bawah',
}

export const SIDE_AXES: Record<MeasureSide, [MeasureAxis, MeasureAxis]> = {
  front: ['width', 'height'],
  back: ['width', 'height'],
  right: ['length', 'height'],
  left: ['length', 'height'],
  top: ['width', 'length'],
  bottom: ['width', 'length'],
}

export const SIDES: MeasureSide[] = ['front', 'back', 'right', 'left', 'top', 'bottom']

export type ReferenceDef =
  | {
      id: Exclude<ReferenceType, 'custom'>
      label: string
      kind: 'rect'
      widthMm: number
      heightMm: number
      hint: string
    }
  | {
      id: 'ruler30'
      label: string
      kind: 'line'
      lengthMm: number
      hint: string
    }
  | {
      id: 'custom'
      label: string
      kind: 'custom'
      hint: string
    }

export const REFERENCES: ReferenceDef[] = [
  {
    id: 'id1',
    label: 'Kartu ATM / KTP',
    kind: 'rect',
    widthMm: 85.6,
    heightMm: 53.98,
    hint: 'Letakkan kartu di bidang yang sama dengan objek, tidak tertutup.',
  },
  {
    id: 'a4',
    label: 'Kertas A4',
    kind: 'rect',
    widthMm: 210,
    heightMm: 297,
    hint: 'Gunakan kertas A4 utuh, jangan terlipat.',
  },
  {
    id: 'ruler30',
    label: 'Penggaris 30 cm',
    kind: 'line',
    lengthMm: 300,
    hint: 'Tandai dua ujung skala 0–30 cm pada penggaris.',
  },
  {
    id: 'custom',
    label: 'Ukuran custom',
    kind: 'custom',
    hint: 'Masukkan ukuran referensi yang benar-benar Anda ketahui.',
  },
]

export function getReference(id: ReferenceType) {
  return REFERENCES.find((reference) => reference.id === id) ?? REFERENCES[0]
}

export function formatMm(value: number | null | undefined, unit: MeasureUnit = 'cm') {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return '—'
  const converted = unit === 'cm' ? value / 10 : value
  const digits = unit === 'cm' ? 2 : 0
  return `${converted.toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  })} ${unit}`
}

export function toUnit(valueMm: number, unit: MeasureUnit) {
  return unit === 'cm' ? valueMm / 10 : valueMm
}

export function fromUnit(value: number, unit: MeasureUnit) {
  return unit === 'cm' ? value * 10 : value
}
