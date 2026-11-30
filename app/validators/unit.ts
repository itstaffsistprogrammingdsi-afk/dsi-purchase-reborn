import vine from '@vinejs/vine'

export const createUnitValidator = vine.compile(
  vine.object({
    name: vine.string(),
    description: vine.string().optional(),
  })
)

export const updateUnitValidator = vine.compile(
  vine.object({
    id: vine.string(),
    name: vine.string(),
    description: vine.string().optional(),
  })
)
