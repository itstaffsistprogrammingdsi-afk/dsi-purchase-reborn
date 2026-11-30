import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import Qc from './qc.js'
import PurchaseDetail from './purchase_detail.js'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export default class QcRecord extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare qcId: string

  @column()
  declare purchaseDetailId: string

  @belongsTo(() => Qc)
  declare qc: BelongsTo<typeof Qc>

  @belongsTo(() => PurchaseDetail)
  declare purchaseDetail: BelongsTo<typeof PurchaseDetail>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime
}
