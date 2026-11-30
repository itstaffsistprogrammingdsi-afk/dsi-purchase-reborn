import vine from '@vinejs/vine'

export const createCalcTemplateValidator = vine.compile(
  vine.object({
    name: vine.string(),
    version: vine.number().optional(),
    isActive: vine.boolean().optional(),
    description: vine.string().optional(),
  })
)

export const updateCalcTemplateValidator = vine.compile(
  vine.object({
    id: vine.string(),
    name: vine.string(),
    version: vine.number().optional(),
    isActive: vine.boolean().optional(),
    description: vine.string().optional(),
  })
)
