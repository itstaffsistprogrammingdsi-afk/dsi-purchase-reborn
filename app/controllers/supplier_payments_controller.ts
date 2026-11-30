import SupplierPurchase from '#models/supplier_purchase'
import PurchasePolicy from '#policies/purchase_policy'
import { SupplierPaymentSummaryService } from '#services/supplier_payment_summary_service'
import type { HttpContext } from '@adonisjs/core/http'

export default class SupplierPaymentsController {
  async index({ inertia, request, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('view')

    const page = Number(request.input('page', 1)) || 1
    const search = String(request.input('search', '')).trim()

    const query = SupplierPurchase.query()
      .whereNot('status', 'cancelled')
      .whereRaw('total_paid < total_amount')
      .preload('supplier')
      .preload('batch')
      .orderBy('dueDate', 'asc')
      .orderBy('createdAt', 'desc')

    if (search) {
      query.where((builder) => {
        builder
          .whereILike('internal_number', `%${search}%`)
          .orWhereHas('supplier', (supplierQuery) =>
            supplierQuery.whereILike('name', `%${search}%`)
          )
      })
    }

    const [purchases, summary] = await Promise.all([
      query.paginate(page, 20),
      SupplierPaymentSummaryService.getSummary(),
    ])

    return inertia.render('payments/index', {
      purchases,
      summary,
      filter: { search },
    })
  }
}
