import vine from '@vinejs/vine'

export const createProductCategoryValidator = vine.compile(
  vine.object({
    name: vine.string(),
    description: vine.string().optional(),
    code: vine.string(),
  })
)

export const updateProductCategoryValidator = vine.compile(
  vine.object({
    id: vine.string(),
    name: vine.string(),
    description: vine.string().optional(),
    code: vine.string(),
  })
)
