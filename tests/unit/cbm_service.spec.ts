import { test } from '@japa/runner'
import { CbmService } from '#services/cbm_service'

test.group('CBM calculation', () => {
  test('converts centimetre dimensions to cubic metres without losing small values', ({
    assert,
  }) => {
    assert.equal(CbmService.calculatePerUnit(18, 14, 12), 0.003024)
  })

  test('calculates total CBM using six-decimal precision', ({ assert }) => {
    assert.equal(CbmService.calculateTotal(0.003024, 25), 0.0756)
  })

  test('sums decimal CBM values without floating point drift', ({ assert }) => {
    assert.equal(CbmService.sum([0.1, 0.2, '0.003024']), 0.303024)
  })
})
