import { LocationType } from '#types/enum.type'
import vine from '@vinejs/vine'

export const createLocationValidator = vine.compile(
  vine.object({
    name: vine.string(),
    type: vine.enum(LocationType),
    address: vine.string().optional(),
  })
)

export const updateLocationValidator = vine.compile(
  vine.object({
    id: vine.string(),
    name: vine.string(),
    type: vine.enum(LocationType),
    address: vine.string().optional(),
  })
)
