import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

import PurchaseDetail from '#models/purchase_detail'
import Product from '#models/product'
import StockUnit from '#models/stock_unit'
import StockBundle from '#models/stock_bundle'
import StorageSession from './storage_session.js'

export default class StorageSessionItem extends BaseModel {
  public static table = 'storage_session_items'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare storageSessionId: string

  @column()
  declare stockUnitId: string

  @column()
  declare productId: string

  @column()
  declare purchaseDetailId: string

  @column()
  declare qrValue: string

  @column() declare scanGroupId?: string | null
  @column() declare scannedBundleId?: string | null
  @column() declare scannedCode?: string | null

  @column()
  declare conditionNotes?: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => StorageSession)
  declare session: BelongsTo<typeof StorageSession>

  @belongsTo(() => StockUnit)
  declare stockUnit: BelongsTo<typeof StockUnit>

  @belongsTo(() => Product)
  declare product: BelongsTo<typeof Product>

  @belongsTo(() => PurchaseDetail)
  declare purchaseDetail: BelongsTo<typeof PurchaseDetail>

  @belongsTo(() => StockBundle, { foreignKey: 'scannedBundleId' })
  declare scannedBundle: BelongsTo<typeof StockBundle>
}
