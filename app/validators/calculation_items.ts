import { CalculationItemOperator, CalculationItemType } from '#types/enum.type'
import vine from '@vinejs/vine'

export const createCalcItemValidator = vine.compile(
  vine.object({
    templateId: vine.string(),
    code: vine.string(),
    name: vine.string(),
    orderIndex: vine.number(),
    calcType: vine.enum(CalculationItemType),
    operator: vine.enum(CalculationItemOperator).optional(),
    fixedValue: vine.number().optional(),
    templateRefId: vine.string().nullable().optional(),
    percentageValue: vine.number().optional(),
    description: vine.string().optional(),
    parentId: vine.string().optional(),
    isResult: vine.boolean().optional(),
  })
)

export const updateCalcItemValidator = vine.compile(
  vine.object({
    id: vine.string(),
    templateId: vine.string(),
    code: vine.string(),
    name: vine.string(),
    orderIndex: vine.number(),
    calcType: vine.enum(CalculationItemType),
    operator: vine.enum(CalculationItemOperator).nullable(),
    fixedValue: vine.number().optional(),
    templateRefId: vine.string().nullable().optional(),
    percentageValue: vine.number().optional(),
    description: vine.string().optional(),
    parentId: vine.string().optional(),
    isResult: vine.boolean().optional(),
  })
)
