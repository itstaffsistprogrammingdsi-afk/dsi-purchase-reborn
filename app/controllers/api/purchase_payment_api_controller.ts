import Purchase from '#models/purchase'
import PurchaseInvoice from '#models/purchase_invoice'
import PurchasePayment from '#models/purchase_payment'
import { savePurchasePaymentValidator } from '#validators/purchase_payment'
import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'

export default class PurchasePaymentApiController {
  async index({ request }: HttpContext) {
    const purchaseInvoiceId = request.input('purchaseInvoiceId')
    const query = PurchasePayment.query()

    if (purchaseInvoiceId) {
      query.where('purchaseInvoiceId', purchaseInvoiceId)
    }

    const data = await query.exec()
    return data
  }

  async save({ request }: HttpContext) {
    const payload = await savePurchasePaymentValidator.validate(request.all())
    const paymentDate = DateTime.fromJSDate(payload.paymentDate)

    if (!payload.id && !payload.paymentNumber) {
      const purInvoice = await PurchaseInvoice.findOrFail(payload.purchaseInvoiceId)
      const purchase = await Purchase.findOrFail(purInvoice.purchaseId)

      const count = await PurchasePayment.query()
        .where('purchase_invoice_id', purInvoice.id)
        .count('* as total')

      const running = Number(count[0].$extras.total) + 1

      const padded = String(running).padStart(4, '0')

      payload.paymentNumber = `PPAY/${purchase.batchNumber}/${padded}`
    }

    if (payload.id) {
      await PurchasePayment.query()
        .where('id', payload.id)
        .update({ ...payload, paymentDate })
      return { message: 'Payment updated' }
    } else {
      await PurchasePayment.create({ ...payload, paymentDate })
      return { message: 'Payment created' }
    }
  }

  async show({ params }: HttpContext) {
    const data = await PurchasePayment.findOrFail(params.id)
    return data
  }

  async update({ params, request }: HttpContext) {
    const data = await PurchasePayment.findOrFail(params.id)
    const payload = request.only([
      'paymentNumber',
      'purchaseInvoiceId',
      'paymentDate',
      'method',
      'fromAccountId',
      'toAccountId',
      'currency',
      'exchangeRate',
      'amount',
      'notes',
    ])
    data.merge(payload)
    await data.save()
    return data
  }

  async destroy({ params }: HttpContext) {
    const data = await PurchasePayment.findOrFail(params.id)
    await data.delete()
    return { message: 'Payment deleted' }
  }
}
