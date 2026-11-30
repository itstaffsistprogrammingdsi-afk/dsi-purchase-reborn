import Purchase from '#models/purchase'
import { PurchaseService } from '#services/purchase_service'
import { savePurchaseValidator } from '#validators/purchase'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'

export default class PurchaseApiController {
  async save({ request }: HttpContext) {
    const data = request.all()
    const payload = await savePurchaseValidator.validate(data)

    await db.transaction(async (trx) => {
      // UPDATE
      if (payload.id) {
        const existingPurchase = await Purchase.query({ client: trx })
          .where('id', payload.id)
          .firstOrFail()

        existingPurchase.merge(payload)
        await existingPurchase.save()

        return existingPurchase
      }

      // CREATE
      const purchaseNumber = await PurchaseService.generatePurchaseNumber(
        payload.purchaseType,
        payload.country,
        trx
      )

      await Purchase.create(
        {
          ...payload,
          purchaseNumber,
        },
        { client: trx }
      )
    })

    return 'Ok'
  }
}
