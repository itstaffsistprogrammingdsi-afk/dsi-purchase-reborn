import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import InboundItem from '#models/inbound_item'
import PurchaseDetailComponent from '#models/purchase_detail_component'

export default class InboundComponentReceipt extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare inboundItemId: string

  @column()
  declare purchaseDetailComponentId: string

  @column()
  declare expectedQty: string

  @column()
  declare receivedQty: string

  @column()
  declare goodQty: string

  @column()
  declare rejectedQty: string

  @column()
  declare notes?: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => InboundItem)
  declare inboundItem: BelongsTo<typeof InboundItem>

  @belongsTo(() => PurchaseDetailComponent)
  declare purchaseDetailComponent: BelongsTo<typeof PurchaseDetailComponent>
}
