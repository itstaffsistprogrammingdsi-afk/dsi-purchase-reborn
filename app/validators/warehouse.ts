import { WarehouseType } from '#types/enum.type'
import vine from '@vinejs/vine'

export const createWarehouseValidator = vine.compile(
  vine.object({
    name: vine.string(),
    description: vine.string().optional(),
    code: vine.string(),
    type: vine.enum(WarehouseType),
    location: vine.string().optional(),
  })
)

export const updateWarehouseValidator = vine.compile(
  vine.object({
    id: vine.string(),
    name: vine.string(),
    description: vine.string().optional(),
    code: vine.string(),
    type: vine.enum(WarehouseType),
    location: vine.string().optional(),
  })
)
