import vine from '@vinejs/vine'

export const createPurDetMovementValidator = vine.compile(
  vine.object({
    id: vine.string().optional(),
    date: vine.date(),
    locationId: vine.string(),
    purchaseDetailId: vine.string(),
  })
)

export const updatePurDetMovementValidator = vine.compile(
  vine.object({
    id: vine.string(),
    date: vine.date({
      formats: ['iso8601'],
    }),
    locationId: vine.string(),
  })
)
