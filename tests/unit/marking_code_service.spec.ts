import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import {
  formatMarkingCode,
  markingCodePurchaseDate,
  sanitizePurchaseBatch,
} from '#services/marking_code_service'

test.group('MarkingCodeService format', () => {
  test('builds the six-part code and pads the daily counter', ({ assert }) => {
    const purchaseDate = DateTime.fromISO('2026-08-29', { zone: 'Asia/Jakarta' })

    assert.equal(
      formatMarkingCode({
        cityCode: 'GZ',
        purchaseBatch: 'BATCH-01',
        purchaseDate,
        shipmentMethod: 'SEA',
        runningNumber: 1,
      }),
      'GZ/BATCH-01/LUMINA/29082026/SEA/001'
    )
  })

  test('sanitizes slash separators in purchase batches', ({ assert }) => {
    assert.equal(sanitizePurchaseBatch(' PAI/2026/08 '), 'PAI-2026-08')
  })

  test('uses the Asia/Jakarta calendar day for purchase timestamps', ({ assert }) => {
    const createdAt = DateTime.fromISO('2026-08-28T17:30:00.000Z')

    assert.equal(markingCodePurchaseDate(createdAt).toISODate(), '2026-08-29')
  })

  test('keeps counters above 999 without truncation', ({ assert }) => {
    const purchaseDate = DateTime.fromISO('2026-08-29', { zone: 'Asia/Jakarta' })

    assert.equal(
      formatMarkingCode({
        cityCode: 'YW',
        purchaseBatch: 'BATCH-02',
        purchaseDate,
        shipmentMethod: 'AIR',
        runningNumber: 1000,
      }),
      'YW/BATCH-02/LUMINA/29082026/AIR/1000'
    )
  })
})
