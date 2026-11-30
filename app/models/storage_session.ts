import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'

import StorageSessionItem from './storage_session_item.js'
import User from '#models/user'
import Warehouse from '#models/warehouse'
import WarehouseLocation from '#models/warehouse_location'
import type { StorageConditionStatus } from '#types/enum.type'

export default class StorageSession extends BaseModel {
  public static table = 'storage_sessions'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare sessionNumber: string

  @column()
  declare warehouseId: string

  @column()
  declare warehouseLocationId: string

  @column()
  declare conditionStatus: StorageConditionStatus

  @column()
  declare status: 'draft' | 'submitted' | 'cancelled'

  @column()
  declare notes?: string | null

  @column.date()
  declare expiredDate?: DateTime | null

  @column()
  declare startedBy: string

  @column.dateTime()
  declare startedAt: DateTime

  @column()
  declare submittedBy?: string | null

  @column.dateTime()
  declare submittedAt?: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @hasMany(() => StorageSessionItem)
  declare items: HasMany<typeof StorageSessionItem>

  @belongsTo(() => Warehouse)
  declare warehouse: BelongsTo<typeof Warehouse>

  @belongsTo(() => WarehouseLocation)
  declare location: BelongsTo<typeof WarehouseLocation>

  @belongsTo(() => User, { foreignKey: 'startedBy' })
  declare starter: BelongsTo<typeof User>

  @belongsTo(() => User, { foreignKey: 'submittedBy' })
  declare submitter: BelongsTo<typeof User>
}
