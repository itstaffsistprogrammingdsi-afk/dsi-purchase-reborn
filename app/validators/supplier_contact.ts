import vine from '@vinejs/vine'

export const createSupplierContactValidator = vine.compile(
  vine.object({
    supplierId: vine.string(),
    name: vine.string(),
    description: vine.string().optional(),
    phone: vine.string().optional(),
  })
)

export const updateSupplierContactValidator = vine.compile(
  vine.object({
    id: vine.string(),
    supplierId: vine.string(),
    name: vine.string(),
    description: vine.string().optional(),
    phone: vine.string().optional(),
  })
)
