import vine from '@vinejs/vine'

export const savePurchaseBatchValidator = vine.compile(
  vine.object({
    id: vine.string().optional(),
    batchNumber: vine.string().trim().unique(async (db, value, field) => {
      const query = db.from('purchase_batches').whereILike('batch_number', value)
      if (field.data.id) query.whereNot('id', field.data.id)
      return !(await query.first())
    }),
    purchaseType: vine.enum(['import', 'local'] as const),
    country: vine.string().trim().maxLength(3).optional(),
    departureDate: vine.date().optional(),
    exchangeRate: vine.number().positive().optional(),
    targetCbm: vine.number().min(0).optional(),
  })
)
