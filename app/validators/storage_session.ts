import { StorageConditionStatus } from '#types/enum.type'
import vine from '@vinejs/vine'

export const createStorageSessionValidator = vine.compile(
  vine.object({
    warehouseId: vine.string(),
    warehouseLocationId: vine.string(),
    conditionStatus: vine.enum(StorageConditionStatus),
    expiredDate: vine.date({ formats: ['iso8601'] }).optional(),
    notes: vine.string().optional(),
  })
)

export const updateStorageSessionValidator = vine.compile(
  vine.object({
    warehouseId: vine.string().optional(),
    warehouseLocationId: vine.string().optional(),
    conditionStatus: vine.enum(StorageConditionStatus).optional(),
    expiredDate: vine.date({ formats: ['iso8601'] }).optional(),
    notes: vine.string().optional(),
  })
)

export const addStorageSessionItemValidator = vine.compile(
  vine.object({
    qrValue: vine.string(),
  })
)

export const updateStorageSessionItemValidator = vine.compile(
  vine.object({
    conditionNotes: vine.string().trim().optional(),
  })
)
