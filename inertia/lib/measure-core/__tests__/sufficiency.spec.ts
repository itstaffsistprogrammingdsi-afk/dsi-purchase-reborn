import {
  computeSufficiency,
  visibleDimensions,
  missingDimensionMessage,
  AXIS_LABELS,
} from '../sufficiency'
import { SIDE_AXES, formatMm, toUnit, fromUnit } from '../reference'
import type { PhotoMeasurement } from '../types'

function photo(
  side: PhotoMeasurement['side'],
  values: PhotoMeasurement['values']
): PhotoMeasurement {
  return { side, values, method: 'reference', accuracyPct: 2 }
}

describe('satuan dan sumbu sisi', () => {
  it('mengubah mm ke cm dan sebaliknya', () => {
    expect(toUnit(123.4, 'cm')).toBeCloseTo(12.34)
    expect(toUnit(123.4, 'mm')).toBeCloseTo(123.4)
    expect(fromUnit(12.34, 'cm')).toBeCloseTo(123.4)
    expect(fromUnit(123.4, 'mm')).toBeCloseTo(123.4)
    expect(formatMm(123.4, 'cm')).toContain('12,34')
    expect(formatMm(123.4, 'mm')).toContain('123')
  })

  it('memetakan dua sumbu untuk setiap sisi', () => {
    expect(SIDE_AXES.front).toEqual(['width', 'height'])
    expect(SIDE_AXES.right).toEqual(['length', 'height'])
    expect(SIDE_AXES.top).toEqual(['width', 'length'])
  })
})

describe('aturan kecukupan dimensi', () => {
  it('hanya depan: lebar dan tinggi tersedia, panjang belum', () => {
    const result = computeSufficiency([photo('front', { width: 1000, height: 500 })])
    expect(result.dimensions.width).toBe(1000)
    expect(result.dimensions.height).toBe(500)
    expect(result.dimensions.length).toBeNull()
    expect(result.complete).toBe(false)
    expect(result.missing).toEqual(['length'])
    expect(result.suggestedSides.length).toBeGreaterThan(0)
    expect(missingDimensionMessage(result)).toContain('Panjang')
  })

  it('depan + kanan melengkapi tiga sumbu', () => {
    const result = computeSufficiency([
      photo('front', { width: 1000, height: 500 }),
      photo('right', { length: 800, height: 502 }),
    ])
    expect(result.complete).toBe(true)
    expect(result.dimensions).toEqual({ length: 800, width: 1000, height: 501 })
    expect(result.sources.height.sides.sort()).toEqual(['front', 'right'])
    expect(result.sources.height.label).toContain('Rata-rata')
    expect(result.warnings).toEqual([])
  })

  it('depan + atas juga melengkapi tiga sumbu', () => {
    const result = computeSufficiency([
      photo('front', { width: 1000, height: 500 }),
      photo('top', { width: 1004, length: 800 }),
    ])
    expect(result.complete).toBe(true)
    expect(result.dimensions.width).toBe(1002)
    expect(result.dimensions.length).toBe(800)
    expect(result.dimensions.height).toBe(500)
  })

  it('kanan + atas melengkapi tiga sumbu', () => {
    const result = computeSufficiency([
      photo('right', { length: 800, height: 500 }),
      photo('top', { width: 1000, length: 802 }),
    ])
    expect(result.complete).toBe(true)
    expect(result.dimensions.length).toBe(801)
  })

  it('memberi peringatan bila dua sisi mengukur sumbu yang sama dengan selisih > 3%', () => {
    const result = computeSufficiency([
      photo('front', { width: 1000, height: 500 }),
      photo('back', { width: 1100, height: 500 }),
    ])
    expect(result.dimensions.width).toBe(1050)
    expect(result.warnings.length).toBe(1)
    expect(result.warnings[0]).toContain('Lebar')
    expect(result.warnings[0]).toContain('%')
  })

  it('tidak memberi peringatan bila selisih masih dalam toleransi', () => {
    const result = computeSufficiency([
      photo('front', { width: 1000, height: 500 }),
      photo('back', { width: 1020, height: 500 }),
    ])
    expect(result.warnings).toEqual([])
    expect(result.dimensions.width).toBe(1010)
  })

  it('menghormati toleransi kustom', () => {
    const result = computeSufficiency(
      [photo('front', { width: 1000, height: 500 }), photo('back', { width: 1040, height: 500 })],
      { tolerancePercent: 5 }
    )
    expect(result.warnings).toEqual([])
  })

  it('hanya satu sumbu dari sebuah sisi tetap dihitung', () => {
    const result = computeSufficiency([photo('front', { width: 1000 })])
    expect(result.dimensions.width).toBe(1000)
    expect(result.dimensions.height).toBeNull()
    expect(visibleDimensions([photo('front', { width: 1000 })])).toEqual(['width'])
  })

  it('mengabaikan nilai nol atau tidak valid', () => {
    const result = computeSufficiency([photo('front', { width: 0, height: Number.NaN })])
    expect(result.complete).toBe(false)
    expect(result.dimensions.width).toBeNull()
  })

  it('menyarankan sisi yang menutup sumbu kosong', () => {
    const result = computeSufficiency([photo('front', { width: 1000, height: 500 })])
    expect(result.suggestedSides).not.toContain('front')
    expect(
      result.suggestedSides.some((side) => ['right', 'left', 'top', 'bottom'].includes(side))
    ).toBe(true)
  })

  it('menggabungkan hasil WebXR AR tanpa foto', () => {
    const result = computeSufficiency(
      [],
      {},
      { lengthMm: 800, widthMm: 500, heightMm: 300, accuracyPct: 2, label: 'WebXR AR' }
    )
    expect(result.complete).toBe(true)
    expect(result.dimensions).toEqual({ length: 800, width: 500, height: 300 })
    expect(result.sources.length.label).toBe('Dari WebXR AR')
    expect(result.sources.length.labels).toEqual(['WebXR AR'])
    expect(result.sources.length.accuracyPct).toBe(2)
  })

  it('WebXR AR melengkapi sumbu yang belum ada dari foto', () => {
    const result = computeSufficiency(
      [photo('front', { width: 1000, height: 500 })],
      {},
      { lengthMm: 800, label: 'WebXR AR' }
    )
    expect(result.complete).toBe(true)
    expect(result.sources.length.label).toBe('Dari WebXR AR')
    expect(result.sources.width.label).toBe('Dari Depan')
  })

  it('hasil WebXR dan foto pada sumbu sama dirata-rata serta diberi peringatan bila > 3%', () => {
    const result = computeSufficiency(
      [photo('front', { width: 1000, height: 500 })],
      {},
      { widthMm: 1100, label: 'WebXR AR' }
    )
    expect(result.dimensions.width).toBe(1050)
    expect(result.sources.width.labels).toEqual(['Depan', 'WebXR AR'])
    expect(result.warnings[0]).toContain('WebXR AR')
  })

  it('label sumbu tetap konsisten', () => {
    expect(AXIS_LABELS).toEqual({ length: 'Panjang', width: 'Lebar', height: 'Tinggi' })
  })
})
