import vine from '@vinejs/vine'

export const createAiPurchaseValidator = vine.compile(
  vine.object({
    supplierId: vine.string().optional(),
    supplierName: vine.string().trim().optional(),
    purchaseType: vine.enum(['import', 'local'] as const),
    purchaseBatchId: vine.string().optional(),
    supplierInvoiceNumber: vine.string().trim().optional(),
    invoiceDate: vine.date().optional(),
    currency: vine.string().trim().fixedLength(3),
    exchangeRate: vine.number().positive().optional(),
    dueDate: vine.date().optional(),
  })
)

export const createAiPurchaseItemValidator = vine.compile(
  vine.object({
    qty: vine.number().positive(),
    pricePerUnit: vine.number().min(0),
  })
)

const predictionSchema = vine.object({
  name: vine.string().trim(),
  tradeName: vine.string().trim().optional().nullable(),
  description: vine.string().trim().optional().nullable(),
  lengthCm: vine.number().min(0).optional().nullable(),
  widthCm: vine.number().min(0).optional().nullable(),
  heightCm: vine.number().min(0).optional().nullable(),
  color: vine.string().trim().optional().nullable(),
  shape: vine.string().trim().optional().nullable(),
  categoryId: vine.string(),
  typeId: vine.string().optional().nullable(),
  unitId: vine.string().optional().nullable(),
  measurementMethod: vine.enum(['ai', 'arcore', 'manual_photo'] as const).optional(),
  measurementAccuracyCm: vine.number().min(0).max(10).optional(),
  measuredAt: vine.string().optional(),
  measuredBy: vine.string().optional(),
  measurementDevice: vine.string().optional(),
})

export const updateAiPurchaseItemValidator = vine.compile(
  vine.object({
    qty: vine.number().positive(),
    pricePerUnit: vine.number().min(0),
    selectedProductId: vine.string().optional().nullable(),
    editedResult: predictionSchema.optional(),
  })
)

export const saveAiPurchaseItemMeasurementValidator = vine.compile(
  vine.object({
    lengthCm: vine.number().min(0.1).max(1000).optional(),
    widthCm: vine.number().min(0.1).max(1000).optional(),
    heightCm: vine.number().min(0.1).max(1000).optional(),
    accuracyCm: vine.number().min(0).max(10).optional(),
    method: vine.enum(['arcore', 'manual_photo', 'manual'] as const),
    measuredAt: vine.string().optional(),
    device: vine.string().trim().maxLength(120).optional(),
  })
)

export const createSupplierPurchasePaymentValidator = vine.compile(
  vine.object({
    paymentDate: vine.date({ formats: ['iso8601'] }),
    method: vine.enum(['cash', 'bank_transfer', 'credit', 'alipay'] as const),
    currency: vine.string().trim().fixedLength(3),
    exchangeRate: vine.number().positive().optional(),
    amount: vine.number().positive(),
    notes: vine.string().trim().optional(),
  })
)

export const updateSupplierPurchaseAdditionalInfoValidator = vine.compile(
  vine.object({
    additionalNote: vine.string().trim().maxLength(5000).optional().nullable(),
  })
)

export const configureAiPurchaseDetailDestinationValidator = vine.compile(
  vine.object({
    purchaseRequestItemId: vine.string().optional().nullable(),
    fulfilledQty: vine.number().positive().optional().nullable(),
    targetWarehouseId: vine.string().optional().nullable(),
    targetDivisionId: vine.string().optional().nullable(),
  })
)
