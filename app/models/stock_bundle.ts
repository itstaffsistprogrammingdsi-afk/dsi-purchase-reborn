import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import InboundItem from '#models/inbound_item'
import StockUnit from '#models/stock_unit'
import User from '#models/user'

export default class StockBundle extends BaseModel {
  public static table = 'stock_bundles'

  @column({ isPrimary: true }) declare id: string
  @column() declare qrValue: string
  @column() declare inboundItemId: string
  @column() declare parentBundleId?: string | null
  @column() declare initialPieceCount: number
  @column() declare status: 'active' | 'split'
  @column() declare createdBy?: string | null
  @column() declare retiredBy?: string | null
  @column.dateTime() declare retiredAt?: DateTime | null
  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime
  @column.dateTime({ autoCreate: true, autoUpdate: true }) declare updatedAt: DateTime

  @belongsTo(() => InboundItem) declare inboundItem: BelongsTo<typeof InboundItem>
  @belongsTo(() => StockBundle, { foreignKey: 'parentBundleId' })
  declare parent: BelongsTo<typeof StockBundle>
  @hasMany(() => StockBundle, { foreignKey: 'parentBundleId' })
  declare children: HasMany<typeof StockBundle>
  @hasMany(() => StockUnit, { foreignKey: 'bundleId' }) declare units: HasMany<typeof StockUnit>
  @belongsTo(() => User, { foreignKey: 'createdBy' }) declare creator: BelongsTo<typeof User>
}
