import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

import OutboundItem from '#models/outbound_item'
import StockUnit from '#models/stock_unit'
import WarehouseLocation from '#models/warehouse_location'
import StockBundle from '#models/stock_bundle'

export default class OutboundItemUnit extends BaseModel {
  public static table = 'outbound_item_units'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare outboundItemId: string

  @column()
  declare stockUnitId: string

  @column()
  declare warehouseLocationId: string

  @column()
  declare qrValue: string

  @column() declare scanGroupId?: string | null
  @column() declare scannedBundleId?: string | null
  @column() declare scannedCode?: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => OutboundItem)
  declare outboundItem: BelongsTo<typeof OutboundItem>

  @belongsTo(() => StockUnit)
  declare stockUnit: BelongsTo<typeof StockUnit>

  @belongsTo(() => WarehouseLocation)
  declare location: BelongsTo<typeof WarehouseLocation>

  @belongsTo(() => StockBundle, { foreignKey: 'scannedBundleId' })
  declare scannedBundle: BelongsTo<typeof StockBundle>
}
