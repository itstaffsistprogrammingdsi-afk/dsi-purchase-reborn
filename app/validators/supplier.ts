import vine from '@vinejs/vine'

export const createSupplierValidator = vine.compile(
  vine.object({
    name: vine.string(),
    code: vine.string(),
    description: vine.string().optional(),
    address: vine.string().optional(),
    city: vine.string().optional(),
    currency: vine.string().optional(),
  })
)

export const updateSupplierValidator = vine.compile(
  vine.object({
    id: vine.string(),
    name: vine.string(),
    code: vine.string(),
    description: vine.string().optional(),
    address: vine.string().optional(),
    city: vine.string().optional(),
    currency: vine.string().optional(),
  })
)
