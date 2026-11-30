import { CreateProductValidator } from '#validators/product'
import db from '@adonisjs/lucid/services/db'
import { CbmService } from '#services/cbm_service'
import ProductComponent from '#models/product_component'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'

export class ProductService {
  /**
   * Transactional records must be absent before a product can be removed.
   * Product images are excluded because they are product-owned assets and are
   * cleaned up together with an otherwise unused product.
   */
  static async findTransactionRelations(productId: string): Promise<string[]> {
    const relations = [
      ['purchase_details', 'detail pembelian'],
      ['purchase_invoice_details', 'detail invoice pembelian'],
      ['purchase_request_items', 'item permintaan pembelian'],
      ['stock_movements', 'pergerakan stok'],
      ['stock_transfer_items', 'item transfer stok'],
      ['stocks', 'stok'],
      ['stock_units', 'unit stok'],
      ['storage_session_items', 'item sesi penyimpanan'],
      ['outbound_items', 'item outbound'],
      ['marking_code_details', 'detail marking code'],
    ] as const

    const checks = await Promise.all(
      relations.map(async ([table, label]) => {
        const record = await db.from(table).where('product_id', productId).first()
        return record ? label : null
      })
    )

    return checks.filter((label) => label !== null) as string[]
  }

  static async calculateCbm({
    lengthCm,
    widthCm,
    heightCm,
  }: CreateProductValidator): Promise<number> {
    return CbmService.calculatePerUnit(lengthCm, widthCm, heightCm)
  }

  static async syncComponents(
    productId: string,
    components: CreateProductValidator['components'] = [],
    trx?: TransactionClientContract
  ) {
    const normalizedCodes = components.map((component) => component.code.trim().toLowerCase())
    if (new Set(normalizedCodes).size !== normalizedCodes.length) {
      throw new Error('Kode komponen dalam satu produk tidak boleh duplikat')
    }

    const deleteQuery = trx
      ? ProductComponent.query({ client: trx }).where('productId', productId)
      : ProductComponent.query().where('productId', productId)
    await deleteQuery.delete()

    for (const component of components) {
      const row = new ProductComponent()
      if (trx) row.useTransaction(trx)
      row.merge({
        productId,
        code: component.code.trim(),
        name: component.name.trim(),
        quantityPerUnit: String(component.quantityPerUnit),
      })
      await row.save()
    }
  }
}
