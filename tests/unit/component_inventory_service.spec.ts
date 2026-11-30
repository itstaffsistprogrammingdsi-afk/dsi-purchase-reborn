import { calculateFifoAllocations } from '#services/component_inventory_service'
import { test } from '@japa/runner'

test.group('Component inventory FIFO', () => {
  test('allocates oldest available component lots first', ({ assert }) => {
    const result = calculateFifoAllocations(7, [
      { id: 'oldest', availableQty: 5 },
      { id: 'newer', availableQty: 4 },
    ])

    assert.deepEqual(result, {
      allocations: [
        { id: 'oldest', quantity: 5 },
        { id: 'newer', quantity: 2 },
      ],
      shortageQty: 0,
    })
  })

  test('reports a shortage without over-allocating supplies', ({ assert }) => {
    const result = calculateFifoAllocations(10, [
      { id: 'empty', availableQty: 0 },
      { id: 'available', availableQty: 6.25 },
    ])

    assert.deepEqual(result, {
      allocations: [{ id: 'available', quantity: 6.25 }],
      shortageQty: 3.75,
    })
  })

  test('keeps decimal quantities at database precision', ({ assert }) => {
    const result = calculateFifoAllocations(0.33336, [{ id: 'lot', availableQty: 1 }])

    assert.deepEqual(result, {
      allocations: [{ id: 'lot', quantity: 0.3334 }],
      shortageQty: 0,
    })
  })
})
