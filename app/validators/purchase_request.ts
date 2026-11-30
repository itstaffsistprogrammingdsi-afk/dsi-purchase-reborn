import vine from '@vinejs/vine'

export const savePurchaseRequestValidator = vine.compile(
  vine.object({
    id: vine.string().optional(),
    requesterWarehouseId: vine.string(),
    sourceWarehouseId: vine.string(),
    requesterDivisionId: vine.string(),
    status: vine.enum(['draft', 'submitted', 'approved', 'rejected', 'fulfilled', 'cancelled']),
    notes: vine.string().optional(),
    items: vine
      .array(
        vine.object({
          id: vine.string().optional(),
          productId: vine.string(),
          requestedQty: vine.number().positive(),
          approvedQty: vine.number().min(0).optional(),
          fulfilledQty: vine.number().min(0).optional(),
          notes: vine.string().optional(),
        })
      )
      .minLength(1),
  })
)
