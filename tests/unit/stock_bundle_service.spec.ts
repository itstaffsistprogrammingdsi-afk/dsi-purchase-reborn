import { test } from '@japa/runner'
import { assertBundleQuantities } from '#services/stock_bundle_service'

test.group('Stock bundle quantities', () => {
  test('accepts regular cartons and a remainder', ({ assert }) => {
    assert.doesNotThrow(() => assertBundleQuantities(1_250, [500, 500, 250]))
  })

  test('rejects a total that differs from received quantity', ({ assert }) => {
    assert.throws(
      () => assertBundleQuantities(1_250, [500, 500, 200]),
      'Total isi bundle harus sama dengan received qty (1250)'
    )
  })

  test('rejects empty, fractional, and non-positive bundle quantities', ({ assert }) => {
    assert.throws(() => assertBundleQuantities(10, []))
    assert.throws(() => assertBundleQuantities(10, [5.5, 4.5]))
    assert.throws(() => assertBundleQuantities(10, [10, 0]))
  })
})
