import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo, computed } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import WarehouseZone from './warehouse_zone.js'

export default class WarehouseLocation extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare zoneId: string

  @column()
  declare code: string

  @column()
  declare xPosition: number

  @column()
  declare yPosition: number

  @column()
  declare width: number

  @column()
  declare height: number

  @column()
  declare lengthCm?: number | null

  @column()
  declare widthCm?: number | null

  @column()
  declare heightCm?: number | null

  @column()
  declare maxQuantity?: number

  @column()
  declare metadata?: any

  @column()
  declare isActive: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @belongsTo(() => WarehouseZone, { foreignKey: 'zoneId' })
  declare zone: BelongsTo<typeof WarehouseZone>

  @computed()
  get capacityCbm() {
    const length = Number(this.lengthCm ?? 0)
    const width = Number(this.widthCm ?? 0)
    const height = Number(this.heightCm ?? 0)

    if (length <= 0 || width <= 0 || height <= 0) return 0
    return Number(((length * width * height) / 1_000_000).toFixed(6))
  }
}
