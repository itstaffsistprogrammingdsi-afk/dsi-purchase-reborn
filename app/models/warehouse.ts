import { DateTime } from 'luxon'
import { BaseModel, column, hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import { WarehouseType } from '#types/enum.type'
import WarehouseZone from './warehouse_zone.js'
import WarehouseFloorPlan from './warehouse_floor_plan.js'

export default class Warehouse extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare name: string

  @column()
  declare description?: string

  @column()
  declare code?: string

  @column()
  declare type: WarehouseType

  @column()
  declare location?: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @hasMany(() => WarehouseZone)
  declare zones: HasMany<typeof WarehouseZone>

  @hasMany(() => WarehouseFloorPlan)
  declare floorPlans: HasMany<typeof WarehouseFloorPlan>
}
