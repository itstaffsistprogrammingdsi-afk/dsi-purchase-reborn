import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import MeasurementSession from './measurement_session.js'

export type MeasurementPhotoSide = 'front' | 'back' | 'right' | 'left' | 'top' | 'bottom'

export default class MeasurementPhoto extends BaseModel {
  static table = 'measurement_photos'

  @column({ isPrimary: true }) declare id: string
  @column() declare sessionId: string
  @column() declare side: MeasurementPhotoSide
  @column() declare path: string
  @column() declare referenceType: string | null
  @column() declare referenceWidthMm: number | null
  @column() declare referenceHeightMm: number | null
  @column() declare scalePxPerMm: number | null
  @column() declare points: Record<string, unknown> | null
  @column() declare values: Record<string, number>
  @column() declare method: 'webxr' | 'reference' | 'manual'
  @column() declare accuracyPct: number | null
  @column() declare meta: Record<string, unknown> | null
  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime
  @column.dateTime({ autoCreate: true, autoUpdate: true }) declare updatedAt: DateTime

  @belongsTo(() => MeasurementSession, { foreignKey: 'sessionId' })
  declare session: BelongsTo<typeof MeasurementSession>
}
