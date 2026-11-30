import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import Warehouse from '#models/warehouse'
import Division from '#models/division'
import User from '#models/user'
import PurchaseRequestItem from '#models/purchase_request_item'

export type PurchaseRequestStatus =
  | 'draft'
  | 'submitted'
  | 'approved'
  | 'rejected'
  | 'fulfilled'
  | 'cancelled'

export default class PurchaseRequest extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare requestNumber: string

  @column()
  declare requesterWarehouseId: string

  @column()
  declare sourceWarehouseId: string

  @column()
  declare requesterDivisionId: string

  @column()
  declare status: PurchaseRequestStatus

  @column()
  declare requestedBy?: string | null

  @column()
  declare approvedBy?: string | null

  @column.dateTime()
  declare requestedAt?: DateTime

  @column.dateTime()
  declare approvedAt?: DateTime | null

  @column()
  declare notes?: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Warehouse, { foreignKey: 'requesterWarehouseId' })
  declare requesterWarehouse: BelongsTo<typeof Warehouse>

  @belongsTo(() => Warehouse, { foreignKey: 'sourceWarehouseId' })
  declare sourceWarehouse: BelongsTo<typeof Warehouse>

  @belongsTo(() => Division, { foreignKey: 'requesterDivisionId' })
  declare requesterDivision: BelongsTo<typeof Division>

  @belongsTo(() => User, { foreignKey: 'requestedBy' })
  declare requester: BelongsTo<typeof User>

  @belongsTo(() => User, { foreignKey: 'approvedBy' })
  declare approver: BelongsTo<typeof User>

  @hasMany(() => PurchaseRequestItem)
  declare items: HasMany<typeof PurchaseRequestItem>
}
