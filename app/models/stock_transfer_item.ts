import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

import Product from '#models/product'
import Warehouse from '#models/warehouse'
import StockTransfer from '#models/stock_transfer'

export default class StockTransferItem extends BaseModel {
  public static table = 'stock_transfer_items'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare stockTransferId: string

  @column()
  declare productId: string

  @column()
  declare quantity: string

  @column()
  declare destinationWarehouseId: string

  // 🔗 Relationships

  @belongsTo(() => StockTransfer)
  declare stockTransfer: BelongsTo<typeof StockTransfer>

  @belongsTo(() => Product)
  declare product: BelongsTo<typeof Product>

  @belongsTo(() => Warehouse, {
    foreignKey: 'destinationWarehouseId',
  })
  declare destinationWarehouse: BelongsTo<typeof Warehouse>
}
