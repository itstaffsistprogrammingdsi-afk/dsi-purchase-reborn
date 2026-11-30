import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasOne } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasOne } from '@adonisjs/lucid/types/relations'

import InboundItem from '#models/inbound_item'
import PurchaseDetail from '#models/purchase_detail'
import Product from '#models/product'
import Warehouse from '#models/warehouse'
import WarehouseLocation from '#models/warehouse_location'
import User from '#models/user'
import StockBundle from '#models/stock_bundle'
import OutboundItemUnit from '#models/outbound_item_unit'
import type { StorageConditionStatus } from '#types/enum.type'

export default class StockUnit extends BaseModel {
  public static table = 'stock_units'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare inboundItemId: string

  @column()
  declare purchaseDetailId: string

  @column()
  declare productId: string

  @column()
  declare warehouseId: string

  @column()
  declare warehouseLocationId?: string | null

  @column()
  declare pieceNo: number

  @column()
  declare qrValue: string

  @column()
  declare bundleId?: string | null

  @column()
  declare conditionStatus?: StorageConditionStatus | null

  @column()
  declare conditionNotes?: string | null

  @column()
  declare status: 'issued' | 'stored' | 'allocated' | 'shipped' | 'cancelled'

  @column.dateTime()
  declare storedAt?: DateTime | null

  @column.date()
  declare expiredDate?: DateTime | null

  @column()
  declare storedBy?: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => InboundItem)
  declare inboundItem: BelongsTo<typeof InboundItem>

  @belongsTo(() => PurchaseDetail)
  declare purchaseDetail: BelongsTo<typeof PurchaseDetail>

  @belongsTo(() => Product)
  declare product: BelongsTo<typeof Product>

  @belongsTo(() => Warehouse)
  declare warehouse: BelongsTo<typeof Warehouse>

  @belongsTo(() => WarehouseLocation)
  declare location: BelongsTo<typeof WarehouseLocation>

  @belongsTo(() => User, { foreignKey: 'storedBy' })
  declare storer: BelongsTo<typeof User>

  @belongsTo(() => StockBundle, { foreignKey: 'bundleId' })
  declare bundle: BelongsTo<typeof StockBundle>

  @hasOne(() => OutboundItemUnit)
  declare outboundUnit: HasOne<typeof OutboundItemUnit>
}
