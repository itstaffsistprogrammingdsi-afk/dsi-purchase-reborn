import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import PurchaseDetail from './purchase_detail.js'
import Location from './location.js'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export default class PurchaseDetailMovement extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare purchaseDetailId: string

  @column()
  declare date: Date

  @column()
  declare locationId: string

  @belongsTo(() => PurchaseDetail)
  declare purchaseDetail: BelongsTo<typeof PurchaseDetail>

  @belongsTo(() => Location)
  declare location: BelongsTo<typeof Location>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime
}
