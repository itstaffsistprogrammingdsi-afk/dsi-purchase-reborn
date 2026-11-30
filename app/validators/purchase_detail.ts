import vine from '@vinejs/vine'

export const syncPurchaseDetailValidator = vine.compile(
  vine.object({
    purchaseId: vine.string(),
  })
)
