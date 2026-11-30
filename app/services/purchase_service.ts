import Purchase from '#models/purchase'
import PurchaseDetail from '#models/purchase_detail'
import db from '@adonisjs/lucid/services/db'
import { TransactionClientContract } from '@adonisjs/lucid/types/database'

export type PurchaseDeletionBlocker = 'storage' | 'inbound' | 'downstream'

export class PurchaseService {
  static async updateGrandTotalCbm(purchaseId: string) {
    const purchase = await Purchase.findOrFail(purchaseId)
    const grandTotalCbmRes = await PurchaseDetail.query()
      .where('purchaseId', purchase.id)
      .sum('total_cbm as grandTotalCbm')
    purchase.grandTotalCbm = grandTotalCbmRes[0].$extras.grandTotalCbm ?? 0
    await purchase.save()
  }

  static async generatePurchaseNumber(
    purchaseType: 'import' | 'local',
    country: string,
    trx: TransactionClientContract
  ): Promise<string> {
    const typeCode = purchaseType === 'import' ? 'I' : 'L'

    // Example prefix: PUR/I/CHN/
    const prefix = `PUR/${typeCode}/${country}/`

    /**
     * Get last counter for this prefix
     * We lock the row to avoid race conditions
     */
    const result = await trx
      .from('purchases')
      .where('purchase_number', 'like', `${prefix}%`)
      .orderBy('purchase_number', 'desc')
      .limit(1)
      .forUpdate()
      .first()

    let nextCounter = 1

    if (result?.purchase_number) {
      const lastCounter = Number(result.purchase_number.split('/').pop())
      nextCounter = lastCounter + 1
    }

    const counter = String(nextCounter).padStart(6, '0')

    return `${prefix}${counter}`
  }

  static async findDeletionBlocker(purchaseId: string): Promise<PurchaseDeletionBlocker | null> {
    const hasStorageData = await this.hasPurchaseDetailReference(
      purchaseId,
      'storage_session_items'
    )
    if (hasStorageData) return 'storage'

    const hasInboundData = await this.hasPurchaseDetailReference(purchaseId, 'inbound_items')
    if (hasInboundData) return 'inbound'

    for (const table of ['qc_records', 'purchase_detail_movements', 'marking_code_details']) {
      if (await this.hasPurchaseDetailReference(purchaseId, table)) {
        return 'downstream'
      }
    }

    return null
  }

  private static async hasPurchaseDetailReference(purchaseId: string, table: string) {
    const relatedRow = await db
      .from(table)
      .innerJoin('purchase_details', `${table}.purchase_detail_id`, 'purchase_details.id')
      .where('purchase_details.purchase_id', purchaseId)
      .select(`${table}.id`)
      .first()

    return Boolean(relatedRow)
  }
}
