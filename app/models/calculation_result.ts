import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import { CalculationOwner } from '#types/enum.type'
import CalculationTemplate from './calculation_template.js'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export default class CalculationResult extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare templateId: string

  @column()
  declare ownerType: CalculationOwner

  @column()
  declare ownerId: string

  @column()
  declare templateRefId: string

  @column({
    consume(value) {
      return Number(value)
    },
  })
  declare value: number

  @column.dateTime()
  declare calculatedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @belongsTo(() => CalculationTemplate, { foreignKey: 'templateId' })
  declare template: BelongsTo<typeof CalculationTemplate>
}
