import PurchaseRequestPolicy from '#policies/purchase_request_policy'
import type { HttpContext } from '@adonisjs/core/http'

export default class PurchaseRequestsController {
  async index({ inertia, bouncer }: HttpContext) {
    await bouncer.with(PurchaseRequestPolicy).authorize('view')

    return inertia.render('purchase-request/index', {})
  }
}
