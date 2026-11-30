import { test } from '@japa/runner'
import {
  assertPaymentWithinTotal,
  assertReplacementPaymentWithinTotal,
  normalizePaymentAmount,
} from '#services/supplier_purchase_service'

test.group('SupplierPurchaseService financial rules', () => {
  test('same-currency payment does not change nominal amount', ({ assert }) => {
    assert.equal(normalizePaymentAmount(250_000, true), 250_000)
  })

  test('cross-currency payment is normalized using exchange rate', ({ assert }) => {
    assert.equal(normalizePaymentAmount(100, false, 16_000), 1_600_000)
  })

  test('cross-currency payment requires exchange rate', ({ assert }) => {
    assert.throws(() => normalizePaymentAmount(100, false), 'Kurs wajib diisi')
  })

  test('payment may equal but not exceed invoice total', ({ assert }) => {
    assert.doesNotThrow(() => assertPaymentWithinTotal(1_000_000, 250_000, 750_000))
    assert.throws(
      () => assertPaymentWithinTotal(1_000_000, 250_000, 750_001),
      'tidak boleh melebihi'
    )
  })

  test('replacement payment excludes the prior payment amount from the total', ({ assert }) => {
    assert.doesNotThrow(() =>
      assertReplacementPaymentWithinTotal(1_000_000, 1_000_000, 250_000, 250_000)
    )
    assert.throws(
      () => assertReplacementPaymentWithinTotal(1_000_000, 1_000_000, 250_000, 250_001),
      'tidak boleh melebihi'
    )
  })
})
