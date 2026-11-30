import { BaseTransformer } from '@adonisjs/core/transformers'
import Purchase from '#models/purchase'

export default class PurchaseTransformer extends BaseTransformer<Purchase> {
  toObject() {
    return {
      ...this.pick(this.resource, [
        'id',
        'purchaseNumber',
        'country',
        'exchangeRate',
        'targetCbm',
        'grandTotalCbm',
        'batchNumber',
        'purchaseType',
      ]),
      canonicalSupplierPurchaseId: (
        this.resource as Purchase & {
          canonicalSupplierPurchaseId?: string
        }
      ).canonicalSupplierPurchaseId,
      inputSource: (this.resource as Purchase & { inputSource?: 'simple' | 'ai' }).inputSource,
    }
  }
}
