import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'

import Warehouse from '#models/warehouse'
import StockTransferItem from '#models/stock_transfer_item'

export default class StockTransfer extends BaseModel {
  public static table = 'stock_transfers'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare fromWarehouseId: string

  @column()
  declare status: 'draft' | 'approved' | 'in_transit' | 'completed' | 'cancelled'

  @column()
  declare createdBy?: string

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  // 🔗 Relationships

  @belongsTo(() => Warehouse, {
    foreignKey: 'fromWarehouseId',
  })
  declare fromWarehouse: BelongsTo<typeof Warehouse>

  @hasMany(() => StockTransferItem)
  declare items: HasMany<typeof StockTransferItem>
}
