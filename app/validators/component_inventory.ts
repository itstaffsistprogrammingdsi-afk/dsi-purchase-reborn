import vine from '@vinejs/vine'

export const storeInboundComponentsValidator = vine.compile(
  vine.object({
    warehouseLocationId: vine.string(),
  })
)
