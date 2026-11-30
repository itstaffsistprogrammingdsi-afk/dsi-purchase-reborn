import vine from '@vinejs/vine'

export const updateWarehouseRackPhotoLayoutValidator = vine.compile(
  vine.object({
    xPosition: vine.number().min(0).max(10_000),
    yPosition: vine.number().min(0).max(10_000),
    width: vine.number().min(40).max(10_000),
    height: vine.number().min(40).max(10_000),
    opacity: vine.number().min(0.1).max(1),
  })
)
