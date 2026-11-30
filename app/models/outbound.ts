import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'

import OutboundItem from '#models/outbound_item'
import PurchaseRequest from '#models/purchase_request'
import User from '#models/user'
import Warehouse from '#models/warehouse'

export type OutboundStatus = 'draft' | 'submitted' | 'cancelled'

export default class Outbound extends BaseModel {
  public static table = 'outbounds'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare outboundNumber: string

  @column()
  declare sourceWarehouseId: string

  @column()
  declare destinationWarehouseId: string

  @column()
  declare purchaseRequestId?: string | null

  @column()
  declare status: OutboundStatus

  @column()
  declare notes?: string | null

  @column()
  declare createdBy?: string | null

  @column()
  declare shippedBy?: string | null

  @column.dateTime()
  declare shippedAt?: DateTime | null

  @column()
  declare takenBy?: string | null

  @column()
  declare takerApp?: string | null

  @column()
  declare takerCode?: string | null

  @column.dateTime()
  declare takenAt?: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @hasMany(() => OutboundItem)
  declare items: HasMany<typeof OutboundItem>

  @belongsTo(() => Warehouse, { foreignKey: 'sourceWarehouseId' })
  declare sourceWarehouse: BelongsTo<typeof Warehouse>

  @belongsTo(() => Warehouse, { foreignKey: 'destinationWarehouseId' })
  declare destinationWarehouse: BelongsTo<typeof Warehouse>

  @belongsTo(() => PurchaseRequest)
  declare purchaseRequest: BelongsTo<typeof PurchaseRequest>

  @belongsTo(() => User, { foreignKey: 'createdBy' })
  declare creator: BelongsTo<typeof User>

  @belongsTo(() => User, { foreignKey: 'shippedBy' })
  declare shipper: BelongsTo<typeof User>
}
