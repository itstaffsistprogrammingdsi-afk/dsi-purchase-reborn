import { BaseModel, column, belongsTo, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import CalculationTemplate from './calculation_template.js'
import CalculationOperand from './calculation_operand.js'
import { DateTime } from 'luxon'
import { CalculationItemOperator, CalculationItemType } from '#types/enum.type'

export default class CalculationItem extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare templateId: string

  @column()
  declare code: string

  @column()
  declare name: string

  @column()
  declare orderIndex: number

  @column()
  declare calcType: CalculationItemType

  @column()
  declare operator: CalculationItemOperator | null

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
  declare description: string | null

  @column()
  declare parentId: string | null

  @column()
  declare templateRefId: string | null

  @column()
  declare isResult: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => CalculationTemplate)
  declare template: BelongsTo<typeof CalculationTemplate>

  @belongsTo(() => CalculationItem, { foreignKey: 'parentId' })
  declare parent: BelongsTo<typeof CalculationItem>

  @belongsTo(() => CalculationTemplate, { foreignKey: 'templateRefId' })
  declare templateRef: BelongsTo<typeof CalculationTemplate>

  @hasMany(() => CalculationOperand, {
    foreignKey: 'itemId',
  })
  declare operands: HasMany<typeof CalculationOperand>
}
