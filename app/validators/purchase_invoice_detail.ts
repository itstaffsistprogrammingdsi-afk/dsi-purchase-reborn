import vine from '@vinejs/vine'

export const syncPurchaseInvDetailValidator = vine.compile(
  vine.object({
    invoiceId: vine.string(),
  })
)
