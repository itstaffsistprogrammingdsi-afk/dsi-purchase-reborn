import vine from '@vinejs/vine'

export const createStockBundlesValidator = vine.compile(
  vine.object({
    quantities: vine.array(vine.number().positive()).minLength(1),
  })
)

export const splitStockBundleValidator = vine.compile(
  vine.object({
    quantity: vine.number().positive(),
  })
)
