import { WarehouseZoneType } from '#types/enum.type'
import vine from '@vinejs/vine'

const schema = vine.object({
  name: vine.string(),
  type: vine.enum(WarehouseZoneType),
  code: vine.string(),
  warehouseId: vine.string(),
  floorNumber: vine.number(),
})

export const createWarehouseZoneValidator = vine.compile(schema)

export const updateWarehouseZoneValidator = vine.compile(
  vine.object({
    id: vine.string(),
    ...schema.getProperties(),
  })
)
