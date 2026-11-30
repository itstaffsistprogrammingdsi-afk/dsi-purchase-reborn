import PurchaseBatch from '#models/purchase_batch'
import Purchase from '#models/purchase'
import PurchasePolicy from '#policies/purchase_policy'
import { savePurchaseBatchValidator } from '#validators/purchase_batch'
import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'

export default class PurchaseBatchesController {
  async index({ inertia, request, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('view')
    const page = request.input('page', 1)
    const batches = await PurchaseBatch.query()
      .preload('purchases', (purchases) => purchases.preload('supplier'))
      .orderBy('createdAt', 'desc')
      .paginate(page, 20)
    return inertia.render('purchase-batch/index', { batches })
  }

  async save({ request, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const payload = await savePurchaseBatchValidator.validate(request.all())
    const data = {
      batchNumber: payload.batchNumber,
      purchaseType: payload.purchaseType,
      country: payload.country?.toUpperCase(),
      departureDate: payload.departureDate ? DateTime.fromJSDate(payload.departureDate) : null,
      exchangeRate: payload.exchangeRate,
      targetCbm: payload.targetCbm ?? 0,
    }
    if (payload.id) {
      const batch = await PurchaseBatch.findOrFail(payload.id)
      batch.merge(data)
      await batch.save()
      const legacy = await Purchase.find(batch.id)
      if (legacy) {
        legacy.merge({
          batchNumber: data.batchNumber,
          purchaseType: data.purchaseType,
          country: data.country,
          exchangeRate: data.exchangeRate,
          targetCbm: data.targetCbm,
        })
        await legacy.save()
      }
    } else {
      const batch = await PurchaseBatch.create({ ...data, grandTotalCbm: 0 })
      await Purchase.create({
        id: batch.id,
        purchaseNumber: `BATCH/${batch.batchNumber}`,
        batchNumber: batch.batchNumber,
        purchaseType: batch.purchaseType,
        country: batch.country ?? undefined,
        exchangeRate: batch.exchangeRate,
        targetCbm: batch.targetCbm,
        grandTotalCbm: 0,
      })
    }
    return response.redirect().toPath('/purchase-batches')
  }
}
