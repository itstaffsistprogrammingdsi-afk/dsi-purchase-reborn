import InboundComponentReceipt from '#models/inbound_component_receipt'
import ProductComponent from '#models/product_component'
import PurchaseDetailComponent from '#models/purchase_detail_component'
import User from '#models/user'
import Warehouse from '#models/warehouse'
import WarehouseLocation from '#models/warehouse_location'
import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export default class ComponentStockLot extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare inboundComponentReceiptId: string

  @column()
  declare purchaseDetailComponentId: string

  @column()
  declare productComponentId?: string | null

  @column()
  declare warehouseId: string

  @column()
  declare warehouseLocationId: string

  @column()
  declare initialQuantity: string

  @column()
  declare availableQuantity: string

  @column()
  declare storedBy?: string | null

  @column.dateTime()
  declare storedAt: DateTime

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => InboundComponentReceipt)
  declare inboundComponentReceipt: BelongsTo<typeof InboundComponentReceipt>

  @belongsTo(() => PurchaseDetailComponent)
  declare purchaseDetailComponent: BelongsTo<typeof PurchaseDetailComponent>

  @belongsTo(() => ProductComponent)
  declare productComponent: BelongsTo<typeof ProductComponent>

  @belongsTo(() => Warehouse)
  declare warehouse: BelongsTo<typeof Warehouse>

  @belongsTo(() => WarehouseLocation)
  declare location: BelongsTo<typeof WarehouseLocation>

  @belongsTo(() => User, { foreignKey: 'storedBy' })
  declare storer: BelongsTo<typeof User>
}
