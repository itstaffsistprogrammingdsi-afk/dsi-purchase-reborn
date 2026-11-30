import { PurchaseInvoiceType } from '#types/enum.type'
import vine from '@vinejs/vine'

export const savePurchaseInvValidator = vine.compile(
  vine.object({
    id: vine.string().optional(),
    purchaseId: vine.string().trim(),
    type: vine.enum(PurchaseInvoiceType),
    invoiceNumber: vine.string().optional(),
    invoiceDate: vine.date().optional(),
    isActive: vine.boolean().optional(),
    supplierId: vine.string().optional(),
    currency: vine.string().optional(),
    exchangeRate: vine.number().optional(),
  })
)

export const savePurchaseInvDetailValidator = vine.compile(
  vine.object({
    id: vine.string().optional(),
    purchaseInvoiceId: vine.string(),
    purchaseDetailId: vine.string().optional(),
    productId: vine.string(),
    qty: vine.number(),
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
