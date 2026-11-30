import { PaymentMethod } from '#types/enum.type'
import vine from '@vinejs/vine'

export const savePurchasePaymentValidator = vine.compile(
  vine.object({
    id: vine.string().optional(),
    paymentNumber: vine.string().optional(),
    purchaseInvoiceId: vine.string(),
    paymentDate: vine.date({ formats: ['iso8601'] }),
    method: vine.enum(PaymentMethod),
    fromAccountId: vine.string().optional(),
    toAccountId: vine.string().optional(),
    currency: vine.string(),
    exchangeRate: vine.number().optional(),
    amount: vine.number(),
    notes: vine.string().optional(),
  })
)
