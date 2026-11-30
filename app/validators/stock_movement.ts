import { MovementType, StockMovementRefType } from '#types/enum.type'
import vine from '@vinejs/vine'

const schema = vine.object({
  productId: vine.string().optional(),
  warehouseId: vine.string(),
  quantity: vine.string().optional(),
  qrValues: vine.array(vine.string().trim().minLength(1)).minLength(1).optional(),
  movementType: vine.enum(MovementType),
  referenceType: vine.enum(StockMovementRefType),
  referenceId: vine.string().optional(),
  fromLocationId: vine.string().optional(),
  toLocationId: vine.string().optional(),
  toLocationQr: vine.string().trim().minLength(1).optional(),
})

export const createStockMovementValidator = vine.compile(schema)

export const updateStockMovementValidator = vine.compile(
  vine.object({
    id: vine.string(),
    ...schema.getProperties(),
  })
)

export const createInterWarehouseTransferValidator = vine.compile(
  vine.object({
    productId: vine.string(),
    fromWarehouseId: vine.string(),
    toWarehouseId: vine.string(),
    toLocationId: vine.string(),
    quantity: vine.number(),
  })
)
