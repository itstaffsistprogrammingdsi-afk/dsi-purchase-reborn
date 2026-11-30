import { test } from '@japa/runner'
import { computeSessionDimensions, suggestNextSides } from '#services/measurement_rules'

test.group('Aturan kecukupan dimensi (backend)', () => {
  test('depan saja hanya menghasilkan lebar dan tinggi', ({ assert }) => {
    const result = computeSessionDimensions([
      { side: 'front', values: { width: 1000, height: 500 } },
    ])
    assert.equal(result.widthCm, 100)
    assert.equal(result.heightCm, 50)
    assert.isNull(result.lengthCm)
    assert.isFalse(result.complete)
    assert.deepEqual(result.missing, ['length'])
  })

  test('depan dan kanan menutup tiga sumbu', ({ assert }) => {
    const result = computeSessionDimensions([
      { side: 'front', values: { width: 1000, height: 500 } },
      { side: 'right', values: { length: 800, height: 502 } },
    ])
    assert.isTrue(result.complete)
    assert.equal(result.lengthCm, 80)
    assert.equal(result.widthCm, 100)
    assert.equal(result.heightCm, 50.1)
  })

  test('atas dan kanan cukup tanpa foto depan', ({ assert }) => {
    const result = computeSessionDimensions([
      { side: 'top', values: { width: 1000, length: 800 } },
      { side: 'right', values: { length: 800, height: 500 } },
    ])
    assert.isTrue(result.complete)
    assert.deepEqual(result.missing, [])
  })

  test('selisih lebih dari 3 persen diberi peringatan', ({ assert }) => {
    const result = computeSessionDimensions([
      { side: 'front', values: { width: 1000, height: 500 } },
      { side: 'back', values: { width: 1100, height: 500 } },
    ])
    assert.equal(result.widthCm, 105)
    assert.lengthOf(result.warnings, 1)
  })

  test('selisih dalam toleransi dirata-rata tanpa peringatan', ({ assert }) => {
    const result = computeSessionDimensions([
      { side: 'front', values: { width: 1000, height: 500 } },
      { side: 'back', values: { width: 1020, height: 500 } },
    ])
    assert.equal(result.widthCm, 101)
    assert.lengthOf(result.warnings, 0)
  })

  test('sisi yang tidak mengukur sumbu diabaikan', ({ assert }) => {
    const result = computeSessionDimensions([{ side: 'front', values: { length: 900 } }])
    assert.isNull(result.lengthCm)
  })

  test('hasil WebXR AR saja menutup tiga sumbu', ({ assert }) => {
    const result = computeSessionDimensions([], 3, {
      lengthMm: 800,
      widthMm: 500,
      heightMm: 300,
      accuracyPct: 2,
      label: 'WebXR AR',
    })
    assert.isTrue(result.complete)
    assert.equal(result.lengthCm, 80)
    assert.equal(result.widthCm, 50)
    assert.equal(result.heightCm, 30)
    assert.deepEqual(result.sources.length.labels, ['WebXR AR'])
    assert.equal(result.accuracyPct, 2)
  })

  test('WebXR AR melengkapi sumbu yang belum diukur dari foto', ({ assert }) => {
    const result = computeSessionDimensions(
      [{ side: 'front', values: { width: 500, height: 300 } }],
      3,
      { lengthMm: 800, label: 'WebXR AR' }
    )
    assert.isTrue(result.complete)
    assert.equal(result.lengthCm, 80)
    assert.deepEqual(result.sources.length.labels, ['WebXR AR'])
  })

  test('WebXR dan foto pada sumbu sama dirata-rata', ({ assert }) => {
    const result = computeSessionDimensions(
      [{ side: 'front', values: { width: 1000, height: 500 } }],
      3,
      { widthMm: 1020, label: 'WebXR AR' }
    )
    assert.equal(result.widthCm, 101)
    assert.deepEqual(result.sources.width.labels, ['Depan', 'WebXR AR'])
    assert.lengthOf(result.warnings, 0)
  })

  test('menyarankan sisi untuk sumbu yang belum ada', ({ assert }) => {
    const suggestions = suggestNextSides([{ side: 'front', values: { width: 1000, height: 500 } }])
    assert.notInclude(suggestions, 'front')
    assert.isTrue(suggestions.some((side) => ['right', 'left', 'top', 'bottom'].includes(side)))
  })
})
