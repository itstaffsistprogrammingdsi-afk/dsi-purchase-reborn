import vine from '@vinejs/vine'

export const createWarehouseLocationValidator = vine.compile(
  vine.object({
    zoneId: vine.string(),
    code: vine.string(),
    xPosition: vine.number().optional(),
    yPosition: vine.number().optional(),
    width: vine.number().optional(),
    height: vine.number().optional(),
    lengthCm: vine.number().min(0).optional().nullable(),
    widthCm: vine.number().min(0).optional().nullable(),
    heightCm: vine.number().min(0).optional().nullable(),
    maxQuantity: vine.number().optional(),
  })
)

export const updateWarehouseLocationValidator = vine.compile(
  vine.object({
    id: vine.string(),
    zoneId: vine.string(),
    code: vine.string(),
    xPosition: vine.number().optional(),
    yPosition: vine.number().optional(),
    width: vine.number().optional(),
    height: vine.number().optional(),
    lengthCm: vine.number().min(0).optional().nullable(),
    widthCm: vine.number().min(0).optional().nullable(),
    heightCm: vine.number().min(0).optional().nullable(),
    maxQuantity: vine.number().optional(),
  })
)
