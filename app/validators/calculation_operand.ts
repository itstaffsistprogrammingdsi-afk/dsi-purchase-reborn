import { CalculationOperandType } from '#types/enum.type'
import vine from '@vinejs/vine'

export const createCalcOperandValidator = vine.compile(
  vine.object({
    itemId: vine.string(),
    operandType: vine.enum(CalculationOperandType),
    operandRef: vine.string().optional(),
    fixedValue: vine.number().optional(),
    percentageValue: vine.number().optional(),
    position: vine.number(),
  })
)

export const updateCalcOperandValidator = vine.compile(
  vine.object({
    id: vine.string(),
    itemId: vine.string(),
    operandType: vine.enum(CalculationOperandType),
    operandRef: vine.string().optional(),
    fixedValue: vine.number().optional(),
    percentageValue: vine.number().optional(),
    position: vine.number(),
  })
)
