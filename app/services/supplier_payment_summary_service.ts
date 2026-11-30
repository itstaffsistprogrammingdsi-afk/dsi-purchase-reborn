import db from '@adonisjs/lucid/services/db'

export type SupplierPaymentSummary = {
  currency: string
  count: number
  outstanding: number
  paid: number
}

export class SupplierPaymentSummaryService {
  static async getSummary(): Promise<SupplierPaymentSummary[]> {
    const rows = await db
      .from('supplier_purchases')
      .whereNot('status', 'cancelled')
      .whereRaw('total_paid < total_amount')
      .select('currency')
      .select(db.raw('COUNT(*)::int as count'))
      .select(db.raw('COALESCE(SUM(total_amount - total_paid), 0) as outstanding'))
      .select(db.raw('COALESCE(SUM(total_paid), 0) as paid'))
      .groupBy('currency')
      .orderBy('currency')

    return rows.map((row) => ({
      currency: String(row.currency),
      count: Number(row.count ?? 0),
      outstanding: Number(row.outstanding ?? 0),
      paid: Number(row.paid ?? 0),
    }))
  }
}
