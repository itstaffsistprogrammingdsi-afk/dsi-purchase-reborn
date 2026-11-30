import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import Warehouse from './warehouse.js'
import WarehouseLocation from './warehouse_location.js'

export default class WarehouseZone extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare warehouseId: string

  @column()
  declare type:
    | 'rack'
    | 'floor'
    | 'staging'
    | 'inbound'
    | 'outbound'
    | 'aisle'
    | 'bay'
    | 'layer'
    | 'bin'

  @column()
  declare name: string

  @column()
  declare code?: string

  @column()
  declare xPosition: number

  @column()
  declare yPosition: number

  @column()
  declare width: number

  @column()
  declare height: number

  @column()
  declare floorNumber: number

  @column()
  declare rackImagePath?: string | null

  @column()
  declare rackImageOriginalName?: string | null

  @column()
  declare rackImageXPosition: number

  @column()
  declare rackImageYPosition: number

  @column()
  declare rackImageWidth: number

  @column()
  declare rackImageHeight: number

  @column()
  declare rackImageOpacity: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @belongsTo(() => Warehouse)
  declare warehouse: BelongsTo<typeof Warehouse>

  @hasMany(() => WarehouseLocation, { foreignKey: 'zoneId' })
  declare locations: HasMany<typeof WarehouseLocation>
}
