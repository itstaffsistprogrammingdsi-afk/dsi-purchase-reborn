import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import InboundItem from '#models/inbound_item'
import User from '#models/user'
import Warehouse from '#models/warehouse'

export default class Inbound extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare inboundNumber: string

  @column()
  declare warehouseId: string

  @column()
  declare sourceType: string

  @column()
  declare sourceId?: string | null

  @column()
  declare receivedBy: string

  @column.dateTime()
  declare receivedAt: DateTime

  @column()
  declare notes?: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @hasMany(() => InboundItem)
  declare items: HasMany<typeof InboundItem>

  @belongsTo(() => Warehouse)
  declare warehouse: BelongsTo<typeof Warehouse>

  @belongsTo(() => User, { foreignKey: 'receivedBy' })
  declare receiver: BelongsTo<typeof User>
}
