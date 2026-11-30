import { CalculationOwner } from '#types/enum.type'
import vine from '@vinejs/vine'

export const createCalcResultsValidator = vine.compile(
  vine.object({
    templateId: vine.string(),
    ownerType: vine.enum(CalculationOwner),
    ownerId: vine.string(),
  })
)

export const updateCalcResultsValidator = vine.compile(
  vine.object({
    id: vine.string(),
    templateId: vine.string(),
    ownerType: vine.enum(CalculationOwner),
    ownerId: vine.string(),
  })
)
