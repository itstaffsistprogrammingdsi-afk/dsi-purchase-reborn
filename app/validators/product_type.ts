import vine from '@vinejs/vine'

export const createProductTypeValidator = vine.compile(
  vine.object({
    name: vine.string(),
    code: vine.string(),
    description: vine.string().optional(),
  })
)

export const updateProductTypeValidator = vine.compile(
  vine.object({
    id: vine.string(),
    name: vine.string(),
    description: vine.string().optional(),
    code: vine.string(),
  })
)
