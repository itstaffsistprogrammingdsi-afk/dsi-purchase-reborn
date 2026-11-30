import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'

import Product from '#models/product'
import Warehouse from '#models/warehouse'
import WarehouseLocation from '#models/warehouse_location'
import User from '#models/user'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export default class StockMovement extends BaseModel {
  public static table = 'stock_movements'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare productId: string

  @column()
  declare warehouseId: string

  @column()
  declare quantity: string // decimal → string in Adonis

  @column()
  declare movementType: 'purchase_in' | 'transfer_in' | 'transfer_out' | 'adjustment'

  @column()
  declare referenceType?: string

  @column()
  declare referenceId?: string

  @column()
  declare fromLocationId?: string

  @column()
  declare toLocationId?: string

  @column()
  declare createdBy?: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  // 🔗 Relationships

  @belongsTo(() => Product)
  declare product: BelongsTo<typeof Product>

  @belongsTo(() => Warehouse)
  declare warehouse: BelongsTo<typeof Warehouse>

  @belongsTo(() => WarehouseLocation, {
    foreignKey: 'fromLocationId',
  })
  declare fromLocation: BelongsTo<typeof WarehouseLocation>

  @belongsTo(() => WarehouseLocation, {
    foreignKey: 'toLocationId',
  })
  declare toLocation: BelongsTo<typeof WarehouseLocation>

  @belongsTo(() => User, {
    foreignKey: 'createdBy',
  })
  declare creator: BelongsTo<typeof User>
}
