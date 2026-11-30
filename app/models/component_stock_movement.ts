import ComponentStockLot from '#models/component_stock_lot'
import InboundItem from '#models/inbound_item'
import ProductComponent from '#models/product_component'
import PurchaseDetailComponent from '#models/purchase_detail_component'
import User from '#models/user'
import Warehouse from '#models/warehouse'
import WarehouseLocation from '#models/warehouse_location'
import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export default class ComponentStockMovement extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare componentStockLotId?: string | null

  @column()
  declare purchaseDetailComponentId: string

  @column()
  declare productComponentId?: string | null

  @column()
  declare warehouseId: string

  @column()
  declare warehouseLocationId: string

  @column()
  declare movementType: 'storage_in' | 'production_out' | 'adjustment'

  @column()
  declare quantity: string

  @column()
  declare referenceInboundItemId?: string | null

  @column()
  declare createdBy?: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @belongsTo(() => ComponentStockLot)
  declare lot: BelongsTo<typeof ComponentStockLot>

  @belongsTo(() => PurchaseDetailComponent)
  declare purchaseDetailComponent: BelongsTo<typeof PurchaseDetailComponent>

  @belongsTo(() => ProductComponent)
  declare productComponent: BelongsTo<typeof ProductComponent>

  @belongsTo(() => Warehouse)
  declare warehouse: BelongsTo<typeof Warehouse>

  @belongsTo(() => WarehouseLocation)
  declare location: BelongsTo<typeof WarehouseLocation>

  @belongsTo(() => InboundItem, { foreignKey: 'referenceInboundItemId' })
  declare referenceInboundItem: BelongsTo<typeof InboundItem>

  @belongsTo(() => User, { foreignKey: 'createdBy' })
  declare creator: BelongsTo<typeof User>
}
