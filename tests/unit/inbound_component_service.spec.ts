import { test } from '@japa/runner'
import {
  calculateCompletedQuantity,
  calculateNewCompletedQuantity,
} from '#services/inbound_component_service'

test.group('Inbound component completion', () => {
  test('uses the limiting component as finished-good quantity', ({ assert }) => {
    const completed = calculateCompletedQuantity(500, [
      { quantityPerUnit: 1, cumulativeGoodQty: 510 },
      { quantityPerUnit: 1, cumulativeGoodQty: 490 },
      { quantityPerUnit: 1, cumulativeGoodQty: 509 },
    ])

    assert.equal(completed, 490)
  })

  test('respects component quantity per finished product', ({ assert }) => {
    const completed = calculateCompletedQuantity(500, [
      { quantityPerUnit: 1, cumulativeGoodQty: 500 },
      { quantityPerUnit: 2, cumulativeGoodQty: 980 },
    ])

    assert.equal(completed, 490)
  })

  test('does not complete more than the ordered quantity', ({ assert }) => {
    const completed = calculateCompletedQuantity(500, [
      { quantityPerUnit: 1, cumulativeGoodQty: 510 },
      { quantityPerUnit: 1, cumulativeGoodQty: 509 },
    ])

    assert.equal(completed, 500)
  })

  test('caps component completion when part of the PO arrived as finished goods', ({ assert }) => {
    const newCompleted = calculateNewCompletedQuantity(500, 400, 200, [
      { quantityPerUnit: 1, cumulativeGoodQty: 350 },
      { quantityPerUnit: 1, cumulativeGoodQty: 350 },
    ])

    assert.equal(newCompleted, 100)
  })
})
