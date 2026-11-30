import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import ProductComponent from '#models/product_component'
import PurchaseDetail from '#models/purchase_detail'
import InboundComponentReceipt from '#models/inbound_component_receipt'

export default class PurchaseDetailComponent extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare purchaseDetailId: string

  @column()
  declare productComponentId?: string | null

  @column()
  declare componentCode: string

  @column()
  declare componentName: string

  @column()
  declare quantityPerUnit: string

  @column()
  declare expectedQty: string

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => PurchaseDetail)
  declare purchaseDetail: BelongsTo<typeof PurchaseDetail>

  @belongsTo(() => ProductComponent)
  declare productComponent: BelongsTo<typeof ProductComponent>

  @hasMany(() => InboundComponentReceipt)
  declare receipts: HasMany<typeof InboundComponentReceipt>
}
