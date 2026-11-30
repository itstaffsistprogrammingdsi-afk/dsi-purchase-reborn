import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo, computed, hasMany } from '@adonisjs/lucid/orm'
import Purchase from './purchase.js'
import Product from './product.js'
import Person from './person.js'
import Supplier from './supplier.js'
import PurchaseDetail from './purchase_detail.js'
import PurchaseDetailMovement from './purchase_detail_movement.js'
import QcRecord from './qc_record.js'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'

export default class PurchaseInvoiceDetail extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare purchaseInvoiceId: string

  @column()
  declare purchaseDetailId?: string

  @column()
  declare productId: string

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
  declare cbmPerUnit?: number

  @column()
  declare totalCbm?: number

  @belongsTo(() => Purchase)
  declare purchase: BelongsTo<typeof Purchase>

  @belongsTo(() => Product)
  declare product: BelongsTo<typeof Product>

  @belongsTo(() => PurchaseDetail)
  declare purchaseDetail: BelongsTo<typeof PurchaseDetail>

  @belongsTo(() => Supplier)
  declare supplier: BelongsTo<typeof Supplier>

  @belongsTo(() => Person, { foreignKey: 'forwarderId' })
  declare forwarder: BelongsTo<typeof Person>

  @hasMany(() => PurchaseDetailMovement)
  declare movements: HasMany<typeof PurchaseDetailMovement>

  @hasMany(() => QcRecord)
  declare qcRecords: HasMany<typeof QcRecord>

  @computed()
  get unit() {
    return this.product?.unit
  }

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
