import { CalculationOwner } from '#types/enum.type'
import vine from '@vinejs/vine'

export const saveCalcInputValidator = vine.compile(
  vine.object({
    itemId: vine.string(),
    ownerId: vine.string(),
    value: vine.number(),
    ownerType: vine.enum(CalculationOwner),
  })
)
