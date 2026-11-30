import { DateTime } from 'luxon'
import {
  BaseModel,
  afterSave,
  belongsTo,
  column,
  computed,
  hasMany,
  hasOne,
} from '@adonisjs/lucid/orm'
import Purchase from './purchase.js'
import Product from './product.js'
import Person from './person.js'
import Supplier from './supplier.js'
import PurchaseDetailMovement from './purchase_detail_movement.js'
import QcRecord from './qc_record.js'
import type { BelongsTo, HasMany, HasOne } from '@adonisjs/lucid/types/relations'
import Warehouse from './warehouse.js'
import Division from './division.js'
import PurchaseRequestItem from './purchase_request_item.js'
import StockUnit from './stock_unit.js'
import MarkingCodeDetail from './marking_code_detail.js'
import SupplierPurchase from './supplier_purchase.js'
import PurchaseDetailComponent from './purchase_detail_component.js'
import db from '@adonisjs/lucid/services/db'

export default class PurchaseDetail extends BaseModel {
  @afterSave()
  static async snapshotProductComponents(detail: PurchaseDetail) {
    const connection = detail.$trx ?? db
    const existingReceipt = await connection
      .from('inbound_component_receipts')
      .join(
        'purchase_detail_components',
        'purchase_detail_components.id',
        'inbound_component_receipts.purchase_detail_component_id'
      )
      .where('purchase_detail_components.purchase_detail_id', detail.id)
      .first()

    if (existingReceipt) return

    const components = await connection
      .from('product_components')
      .where('product_id', detail.productId)
      .orderBy('created_at', 'asc')

    await connection
      .from('purchase_detail_components')
      .where('purchase_detail_id', detail.id)
      .delete()
    if (!components.length) return

    await connection.table('purchase_detail_components').multiInsert(
      components.map((component) => ({
        purchase_detail_id: detail.id,
        product_component_id: component.id,
        component_code: component.code,
        component_name: component.name,
        quantity_per_unit: component.quantity_per_unit,
        expected_qty: Number(component.quantity_per_unit) * Number(detail.qty),
      }))
    )
  }

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare purchaseId?: string | null

  @column()
  declare supplierPurchaseId?: string | null

  @column()
  declare invoiceNumber: string

  @column()
  declare paymentNumber: string

  @column()
  declare productId: string

  @column()
  declare responsiblePersonId: string

  @column()
  declare targetWarehouseId: string

  @column()
  declare targetDivisionId: string

  @column()
  declare qty: number

  @column()
  declare pricePerUnit?: number

  @column()
  declare totalUnitPrice?: number

  @column()
  declare mouldPrice?: number

  @column()
  declare mouldQty?: number

  @column()
  declare totalMouldPrice?: number

  @column()
  declare discount?: number

  @column()
  declare shippingCost?: number

  @column()
  declare totalPrice?: number

  @column()
  declare forwarderId?: string

  @column()
  declare supplierId?: string

  @column()
  declare currency?: string

  @column()
  declare code?: string

  @column()
  declare cbmPerUnit?: number

  @column()
  declare totalCbm?: number

  @column()
  declare exchangeRate?: number

  @column()
  declare purchaseDetailNumber?: number

  @belongsTo(() => Purchase)
  declare purchase: BelongsTo<typeof Purchase>

  @belongsTo(() => SupplierPurchase)
  declare supplierPurchase: BelongsTo<typeof SupplierPurchase>

  @belongsTo(() => Product)
  declare product: BelongsTo<typeof Product>

  @belongsTo(() => Person, { foreignKey: 'responsiblePersonId' })
  declare pic: BelongsTo<typeof Person>

  @belongsTo(() => Division, { foreignKey: 'targetDivisionId' })
  declare division: BelongsTo<typeof Division>

  @belongsTo(() => Warehouse, { foreignKey: 'targetWarehouseId' })
  declare warehouse: BelongsTo<typeof Warehouse>

  @belongsTo(() => Supplier)
  declare supplier: BelongsTo<typeof Supplier>

  @belongsTo(() => Person, { foreignKey: 'forwarderId' })
  declare forwarder: BelongsTo<typeof Person>

  @hasMany(() => PurchaseDetailMovement)
  declare movements: HasMany<typeof PurchaseDetailMovement>

  @hasMany(() => QcRecord)
  declare qcRecords: HasMany<typeof QcRecord>

  @hasOne(() => PurchaseRequestItem, {
    foreignKey: 'fullfilledByPurchaseDetailId',
    localKey: 'id',
  })
  declare purchaseRequestItem: HasOne<typeof PurchaseRequestItem>

  @hasMany(() => StockUnit)
  declare stockUnits: HasMany<typeof StockUnit>

  @hasMany(() => MarkingCodeDetail)
  declare markingCodeDetails: HasMany<typeof MarkingCodeDetail>

  @hasMany(() => PurchaseDetailComponent)
  declare components: HasMany<typeof PurchaseDetailComponent>

  @computed()
  get unit() {
    return this.product?.unit
  }

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
