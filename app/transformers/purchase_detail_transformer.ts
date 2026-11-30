import { BaseTransformer } from '@adonisjs/core/transformers'
import PurchaseDetail from '#models/purchase_detail'
import WarehouseTransformer from './warehouse_transformer.js'

export default class PurchaseDetailTransformer extends BaseTransformer<PurchaseDetail> {
  toObject() {
    return {
      ...this.pick(this.resource, [
        'id',
        'purchaseId',
        'invoiceNumber',
        'paymentNumber',
        'productId',
        'responsiblePersonId',
        'targetWarehouseId',
        'targetDivisionId',
        'qty',
        'pricePerUnit',
        'totalUnitPrice',
        'mouldPrice',
        'mouldQty',
        'totalMouldPrice',
        'discount',
        'shippingCost',
        'totalPrice',
        'forwarderId',
        'supplierId',
        'currency',
        'code',
        'cbmPerUnit',
        'totalCbm',
        'exchangeRate',
        'purchaseDetailNumber',
        'createdAt',
        'updatedAt',
      ]),
      fulfilledQty: this.resource.purchaseRequestItem?.fulfilledQty,
      product: this.resource.product?.serialize(),
      unit: this.resource.unit?.serialize(),
      pic: this.resource.pic?.serialize(),
      warehouse: WarehouseTransformer.transform(this.whenLoaded(this.resource.warehouse)),
      division: this.resource.division?.serialize(),
      supplier: this.resource.supplier?.serialize(),
      forwarder: this.resource.forwarder?.serialize(),
      purchaseRequestItem: this.resource.purchaseRequestItem?.serialize(),
    }
  }
}
