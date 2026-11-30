import InboundComponentReceipt from '#models/inbound_component_receipt'
import InboundItem from '#models/inbound_item'
import PurchaseDetailComponent from '#models/purchase_detail_component'
import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export default class ComponentConsumption extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare sourceReceiptId: string

  @column()
  declare purchaseDetailComponentId: string

  @column()
  declare completionInboundItemId?: string | null

  @column()
  declare quantity: string

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @belongsTo(() => InboundComponentReceipt, { foreignKey: 'sourceReceiptId' })
  declare sourceReceipt: BelongsTo<typeof InboundComponentReceipt>

  @belongsTo(() => PurchaseDetailComponent)
  declare purchaseDetailComponent: BelongsTo<typeof PurchaseDetailComponent>

  @belongsTo(() => InboundItem, { foreignKey: 'completionInboundItemId' })
  declare completionInboundItem: BelongsTo<typeof InboundItem>
}
