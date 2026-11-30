import { CountryISO } from '#types/country.enum'
import { PurchaseType } from '#types/enum.type'
import vine from '@vinejs/vine'
import { Infer } from '@vinejs/vine/types'

export const savePurchaseValidator = vine.compile(
  vine.object({
    id: vine.string().optional(),
    batchNumber: vine.string().unique(async (db, value, field) => {
      const query = db.from('purchases').where('batch_number', value)
      if (field.meta.id) {
        query.whereNot('id', field.meta.id)
      }
      const row = await query.first()
      return !row
    }),
    purchaseType: vine.enum(PurchaseType),
    country: vine.enum(CountryISO),
    exchangeRate: vine.number().optional(),
    targetCbm: vine.number().optional(),
    grandTotalCbm: vine.number().optional(),
  })
)

export const savePurchaseDetailValidator = vine.compile(
  vine.object({
    id: vine.string().optional(),
    purchaseId: vine.string(),
    invoiceNumber: vine.string().optional(),
    paymentNumber: vine.string().optional(),
    responsiblePersonId: vine.string().optional(),
    targetWarehouseId: vine.string().optional(),
    targetDivisionId: vine.string().optional(),
    purchaseRequestItemId: vine.string().optional(),
    fulfilledQty: vine.number().positive().optional(),
    productId: vine.string(),
    qty: vine.number(),
    supplierId: vine.string().optional(),
    currency: vine.string().optional(),
    forwarderId: vine.string().optional(),
    pricePerUnit: vine.number().optional(),
    totalUnitPrice: vine.number().optional(),
    mouldPrice: vine.number().optional(),
    mouldQty: vine.number().optional(),
    totalMouldPrice: vine.number().optional(),
    discount: vine.number().optional(),
    shippingCost: vine.number().optional(),
    totalPrice: vine.number().optional(),
    cbmPerUnit: vine.number().optional(),
    totalCbm: vine.number().optional(),
  })
)

const simplePurchaseDetailSchema = vine.object({
  id: vine.string().optional(),
  productId: vine.string(),
  qty: vine.number().positive(),
  responsiblePersonId: vine.string().optional(),
  targetWarehouseId: vine.string().optional(),
  targetDivisionId: vine.string().optional(),
  currency: vine.string().optional(),
  forwarderId: vine.string().optional(),
  pricePerUnit: vine.number().optional(),
  totalUnitPrice: vine.number().optional(),
  mouldPrice: vine.number().optional(),
  mouldQty: vine.number().optional(),
  totalMouldPrice: vine.number().optional(),
  discount: vine.number().optional(),
  shippingCost: vine.number().optional(),
  totalPrice: vine.number().optional(),
  code: vine.string().optional(),
  cbmPerUnit: vine.number().optional(),
  totalCbm: vine.number().optional(),
})

export const saveSimplePurchaseValidator = vine.compile(
  vine.object({
    id: vine.string().optional(),
    purchaseBatchId: vine.string(),
    supplierId: vine.string(),
    supplierInvoiceNumber: vine.string().trim().optional(),
    invoiceDate: vine.date().optional(),
    dueDate: vine.date().optional(),
    currency: vine.string().trim().fixedLength(3),
    purchaseType: vine.enum(PurchaseType),
    country: vine.enum(CountryISO),
    exchangeRate: vine.number().optional(),
    targetCbm: vine.number().optional(),
    details: vine.array(simplePurchaseDetailSchema).minLength(1),
  })
)

export const generatePurchaseDetailCodeValidator = vine.compile(
  vine.object({
    id: vine.string(),
    purchaseId: vine.string(),
    invoiceNumber: vine.string().optional(),
    paymentNumber: vine.string().optional(),
    responsiblePersonId: vine.string().optional(),
    targetWarehouseId: vine.string().optional(),
    targetDivisionId: vine.string().optional(),
    // purchaseRequestItemId: vine.string().optional(),
    productId: vine.string(),
    qty: vine.number(),
    supplierId: vine.string().optional(),
    currency: vine.string().optional(),
    forwarderId: vine.string().optional(),
    pricePerUnit: vine.number().optional(),
    totalUnitPrice: vine.number().optional(),
    mouldPrice: vine.number().optional(),
    mouldQty: vine.number().optional(),
    totalMouldPrice: vine.number().optional(),
    discount: vine.number().optional(),
    shippingCost: vine.number().optional(),
    totalPrice: vine.number().optional(),
  })
)

export type GeneratePurchaseDetailCodeReq = Infer<typeof generatePurchaseDetailCodeValidator>
