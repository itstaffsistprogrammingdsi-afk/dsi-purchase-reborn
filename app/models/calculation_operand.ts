import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import CalculationItem from './calculation_item.js'
import { DateTime } from 'luxon'

export default class CalculationOperand extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare itemId: string

  @column()
  declare operandType: 'item' | 'fixed' | 'percentage'

  @column()
  declare operandRef: string | null

  @column({
    consume(value) {
      return value ? Number(value) : null
    },
  })
  declare fixedValue: number | null

  @column({
    consume(value) {
      return value ? Number(value) : null
    },
  })
  declare percentageValue: number | null

  @column()
  declare position: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => CalculationItem, { foreignKey: 'operandRef' })
  declare item: BelongsTo<typeof CalculationItem>
}
