import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'

import Outbound from '#models/outbound'
import OutboundItemUnit from '#models/outbound_item_unit'
import Product from '#models/product'
import PurchaseRequestItem from '#models/purchase_request_item'

export default class OutboundItem extends BaseModel {
  public static table = 'outbound_items'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare outboundId: string

  @column()
  declare productId: string

  @column()
  declare purchaseRequestItemId?: string | null

  @column()
  declare requestedQtySnapshot: string

  @column()
  declare plannedQty: string

  @column()
  declare shippedQty: string

  @column()
  declare varianceReason?: string | null

  @column()
  declare notes?: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Outbound)
  declare outbound: BelongsTo<typeof Outbound>

  @belongsTo(() => Product)
  declare product: BelongsTo<typeof Product>

  @belongsTo(() => PurchaseRequestItem)
  declare purchaseRequestItem: BelongsTo<typeof PurchaseRequestItem>

  @hasMany(() => OutboundItemUnit)
  declare units: HasMany<typeof OutboundItemUnit>
}
