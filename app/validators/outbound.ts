import vine from '@vinejs/vine'

export const createOutboundValidator = vine.compile(
  vine.object({
    sourceWarehouseId: vine.string(),
    destinationWarehouseId: vine.string(),
    purchaseRequestId: vine.string().optional(),
    notes: vine.string().optional(),
  })
)

export const updateOutboundValidator = vine.compile(
  vine.object({
    sourceWarehouseId: vine.string().optional(),
    destinationWarehouseId: vine.string().optional(),
    purchaseRequestId: vine.string().optional(),
    notes: vine.string().optional(),
  })
)

export const createOutboundItemValidator = vine.compile(
  vine.object({
    productId: vine.string(),
    purchaseRequestItemId: vine.string().optional(),
    plannedQty: vine.number().min(0).optional(),
    requestedQtySnapshot: vine.number().min(0).optional(),
    varianceReason: vine.string().optional(),
    notes: vine.string().optional(),
  })
)

export const updateOutboundItemValidator = vine.compile(
  vine.object({
    plannedQty: vine.number().min(0).optional(),
    varianceReason: vine.string().optional(),
    notes: vine.string().optional(),
  })
)

export const scanOutboundUnitValidator = vine.compile(
  vine.object({
    qrValue: vine.string().trim().minLength(1),
  })
)

export const outboundItemUnitsQueryValidator = vine.compile(
  vine.object({
    outbound_number: vine.string().trim().minLength(1),
    outbound_item_id: vine.string().trim().minLength(1),
  })
)

export const markOutboundTakenValidator = vine.compile(
  vine.object({
    takenBy: vine.string().trim().minLength(1),
    takerApp: vine.enum(['veestore', 'headoffice']),
    takerCode: vine.string().trim().minLength(1),
    takenAt: vine
      .date({
        formats: ['iso8601'],
      })
      .optional(),
  })
)
