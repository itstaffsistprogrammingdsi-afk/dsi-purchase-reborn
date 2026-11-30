import type { HttpContext } from '@adonisjs/core/http'
import PurchasePayment from '#models/purchase_payment'
import PurchaseInvoice from '#models/purchase_invoice'
import { savePurchasePaymentValidator } from '#validators/purchase_payment'
import { DateTime } from 'luxon'
import Purchase from '#models/purchase'
import PurchasePolicy from '#policies/purchase_policy'

export default class PurchasesPaymentController {
  async save({ request, response, bouncer }: HttpContext) {
    const payload = await savePurchasePaymentValidator.validate(request.all())
    const paymentDate = DateTime.fromJSDate(payload.paymentDate)
    const invoice = await PurchaseInvoice.findOrFail(payload.purchaseInvoiceId)
    const purchase = await Purchase.findOrFail(invoice.purchaseId)

    await bouncer.with(PurchasePolicy).authorize('edit', purchase)

    if (payload.id) {
      await PurchasePayment.query()
        .where('id', payload.id)
        .update({ ...payload, paymentDate })
    } else {
      await PurchasePayment.create({ ...payload, paymentDate })
    }

    return response.redirect().toPath(`/purchase/${invoice.purchaseId}`)
  }

  async destroy({ params, response, bouncer }: HttpContext) {
    const paymentId = params.id ?? ''

    const payment = await PurchasePayment.findOrFail(paymentId)
    const invoice = await PurchaseInvoice.findOrFail(payment.purchaseInvoiceId)
    const purchase = await Purchase.findOrFail(invoice.purchaseId)

    await bouncer.with(PurchasePolicy).authorize('edit', purchase)

    await payment.delete()

    return response.redirect().toPath(`/purchase/${invoice.purchaseId}`)
  }
}
