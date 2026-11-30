import vine from '@vinejs/vine'

export const createDivisionValidator = vine.compile(
  vine.object({
    name: vine.string(),
    description: vine.string().optional(),
    code: vine.string(),
  })
)

export const updateDivisionValidator = vine.compile(
  vine.object({
    id: vine.string(),
    name: vine.string(),
    description: vine.string().optional(),
    code: vine.string(),
  })
)
