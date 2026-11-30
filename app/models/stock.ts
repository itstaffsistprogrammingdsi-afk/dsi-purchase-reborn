import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

import Product from '#models/product'
import Warehouse from '#models/warehouse'
import WarehouseLocation from '#models/warehouse_location'

export default class Stock extends BaseModel {
  public static table = 'stocks'
  // public static primaryKey = null

  @column({ isPrimary: true })
  declare productId: string

  @column({ isPrimary: true })
  declare warehouseLocationId: string

  @column()
  declare warehouseId: string

  @column()
  declare quantity: string

  // 🔗 Relationships

  @belongsTo(() => Product)
  declare product: BelongsTo<typeof Product>

  @belongsTo(() => Warehouse)
  declare warehouse: BelongsTo<typeof Warehouse>

  @belongsTo(() => WarehouseLocation)
  declare location: BelongsTo<typeof WarehouseLocation>
}
