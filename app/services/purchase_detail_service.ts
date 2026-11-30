import Division from '#models/division'
import Product from '#models/product'
import ProductCategory from '#models/product_category'
import Purchase from '#models/purchase'
import PurchaseDetail from '#models/purchase_detail'
import PurchaseRequestItem from '#models/purchase_request_item'
import Warehouse from '#models/warehouse'
import { GeneratePurchaseDetailCodeReq } from '#validators/purchase'

export class PurchaseDetailService {
  static async getDetailNumber(purchaseId: string) {
    const lastDetail = await PurchaseDetail.query()
      .where('purchaseId', purchaseId)
      .orderBy('purchaseDetailNumber', 'desc')
      .first()

    return lastDetail ? Number(lastDetail.purchaseDetailNumber) + 1 : 1
  }

  static async generate(input: GeneratePurchaseDetailCodeReq) {
    // 1. Find detail
    const detail = await PurchaseDetail.findOrFail(input.id)

    // 2. Load related data
    const purchase = await Purchase.findOrFail(detail.purchaseId)
    const product = await Product.findOrFail(input.productId)
    const category = await ProductCategory.findOrFail(product.categoryId)
    let targetWarehouseId = input.targetWarehouseId
    let targetDivisionId = input.targetDivisionId

    if (!targetWarehouseId || !targetDivisionId) {
      const linkedItem = await PurchaseRequestItem.query()
        .where('fullfilledByPurchaseDetailId', detail.id)
        .preload('purchaseRequest')
        .first()

      if (!linkedItem) {
        throw new Error('Tidak ada link PR mohon isi gudang tujuan dan divisi tujuan')
      }

      targetWarehouseId = linkedItem.purchaseRequest.requesterWarehouseId
      targetDivisionId = linkedItem.purchaseRequest.requesterDivisionId
    }

    const warehouse = await Warehouse.findOrFail(targetWarehouseId)
    const division = await Division.findOrFail(targetDivisionId)

    // 4. Format date (ddmmyyyy)
    const formattedDate = purchase.createdAt.toFormat('ddMMyyyy')

    // 5. Build code
    const generatedCode = [
      product.code,
      category.code,
      purchase.batchNumber,
      formattedDate,
      detail.purchaseDetailNumber,
      warehouse.code,
      division.code,
    ].join('/')

    // 6. Save to database
    detail.merge({
      ...input,
      targetWarehouseId,
      targetDivisionId,
    })
    detail.code = generatedCode
    await detail.save()
  }
}
