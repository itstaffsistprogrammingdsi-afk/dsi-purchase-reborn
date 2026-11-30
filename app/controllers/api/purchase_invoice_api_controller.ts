import Purchase from '#models/purchase'
import PurchaseInvoice from '#models/purchase_invoice'
import { savePurchaseInvValidator } from '#validators/purchase_invoice'
import type { HttpContext } from '@adonisjs/core/http'

export default class PurchaseInvoiceApiController {
  /**
   * Display a list of resource
   */
  async index({ request }: HttpContext) {
    const purchaseId = request.input('purchaseId')
    const withDetail = request.input('withDetail')

    const data = PurchaseInvoice.query().orderBy('createdAt', 'asc')

    if (purchaseId) {
      data.where('purchaseId', purchaseId)
    }

    if (withDetail) {
      data
        .preload('details', (detailsQuery) => {
          detailsQuery.preload('product', (query) => query.preload('unit'))
        })
        .where('purchaseId', purchaseId)
        .orderBy('createdAt', 'asc')
    }

    return await data
  }

  async save({ request }: HttpContext) {
    const payload = await savePurchaseInvValidator.validate(request.all())

    if (!payload.id && !payload.invoiceNumber) {
      const purchase = await Purchase.findOrFail(payload.purchaseId)

      const count = await PurchaseInvoice.query()
        .where('purchase_id', payload.purchaseId)
        .count('* as total')

      const running = Number(count[0].$extras.total) + 1

      const padded = String(running).padStart(4, '0')

      payload.invoiceNumber = `PINV/${purchase.batchNumber}/${padded}`
    }

    if (payload.id) {
      await PurchaseInvoice.query().where('id', payload.id).update(payload)
      return { message: 'Payment updated' }
    } else {
      await PurchaseInvoice.create(payload)
      return { message: 'Payment created' }
    }
  }

  /**
   * Handle form submission for the create action
   */
  // async store({ request }: HttpContext) {
  //   const payload = await createSupplierValidator.validate(request.all())
  //   const data = await Unit.create(payload)
  //   return data
  // }

  /**
   * Show individual record
   */
  // async show({ params }: HttpContext) {
  //   const id = params.id ?? null
  //   const data = await Unit.find(id)
  //   return data
  // }

  /**
   * Handle form submission for the edit action
   */
  // async update({ params, request }: HttpContext) {}

  /**
   * Delete record
   */
  // async destroy({ params }: HttpContext) {}
}
