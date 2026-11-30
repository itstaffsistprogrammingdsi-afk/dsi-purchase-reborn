import SupplierPurchase from '#models/supplier_purchase'
import {
  SupplierPaymentSummaryService,
  type SupplierPaymentSummary,
} from '#services/supplier_payment_summary_service'
import { UserRole } from '#types/enum.type'
import db from '@adonisjs/lucid/services/db'
import type { HttpContext } from '@adonisjs/core/http'

export default class DashboardController {
  async index({ inertia, auth }: HttpContext) {
    const user = auth.getUserOrFail()
    const canViewPurchases = user.role === UserRole.superadmin || user.role === UserRole.procurement

    let drafts: SupplierPurchase[] = []
    let draftCount = 0
    let outstanding: SupplierPurchase[] = []
    let summary: SupplierPaymentSummary[] = []

    if (canViewPurchases) {
      const [draftRows, draftCountRow, outstandingRows, summaryRows] = await Promise.all([
        SupplierPurchase.query()
          .where('status', 'draft')
          .preload('supplier')
          .orderBy('createdAt', 'desc')
          .limit(4),
        db.from('supplier_purchases').where('status', 'draft').count('* as total').first(),
        SupplierPurchase.query()
          .whereNot('status', 'cancelled')
          .whereRaw('total_paid < total_amount')
          .preload('supplier')
          .orderBy('dueDate', 'asc')
          .limit(4),
        SupplierPaymentSummaryService.getSummary(),
      ])

      drafts = draftRows
      draftCount = Number(draftCountRow?.total ?? 0)
      outstanding = outstandingRows
      summary = summaryRows
    }

    return inertia.render('dashboard/dashboard', {
      drafts,
      draftCount,
      outstanding,
      summary,
    })
  }
}
