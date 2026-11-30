import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import Inbound from '#models/inbound'
import PurchaseDetail from '#models/purchase_detail'
import StockUnit from '#models/stock_unit'
import StockBundle from '#models/stock_bundle'
import InboundComponentReceipt from '#models/inbound_component_receipt'

export default class InboundItem extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare inboundId: string

  @column()
  declare purchaseDetailId: string

  @column()
  declare expectedQty?: string | null

  @column()
  declare receivedQty: string

  @column()
  declare receiptMode: 'finished' | 'components'

  @column()
  declare notes?: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Inbound)
  declare inbound: BelongsTo<typeof Inbound>

  @belongsTo(() => PurchaseDetail)
  declare purchaseDetail: BelongsTo<typeof PurchaseDetail>

  @hasMany(() => StockUnit)
  declare stockUnits: HasMany<typeof StockUnit>

  @hasMany(() => StockBundle)
  declare stockBundles: HasMany<typeof StockBundle>

  @hasMany(() => InboundComponentReceipt)
  declare componentReceipts: HasMany<typeof InboundComponentReceipt>
}
