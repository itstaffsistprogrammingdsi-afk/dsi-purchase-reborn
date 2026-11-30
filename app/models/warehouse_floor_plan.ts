import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Warehouse from '#models/warehouse'

export default class WarehouseFloorPlan extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare warehouseId: string

  @column()
  declare floorNumber: number

  @column()
  declare imagePath: string

  @column()
  declare originalName: string

  @column()
  declare xPosition: number

  @column()
  declare yPosition: number

  @column()
  declare width: number

  @column()
  declare height: number

  @column()
  declare opacity: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Warehouse)
  declare warehouse: BelongsTo<typeof Warehouse>
}
