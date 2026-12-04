import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import User from './user.js'
import MeasurementPhoto from './measurement_photo.js'

export type MeasurementMode = 'webxr' | 'reference'
export type MeasurementStatus = 'draft' | 'completed'

export type ArMeasurement = {
  lengthMm?: number
  widthMm?: number
  heightMm?: number
  accuracyPct?: number
  method?: 'webxr' | 'arcore'
  label?: string
  trackingQuality?: string
  measuredAt?: string
  device?: string
}

export default class MeasurementSession extends BaseModel {
  static table = 'measurement_sessions'

  @column({ isPrimary: true }) declare id: string
  @column() declare userId: string
  @column() declare clientId: string | null
  @column() declare name: string
  @column() declare mode: MeasurementMode
  @column() declare status: MeasurementStatus
  @column() declare unit: 'mm' | 'cm'
  @column() declare lengthCm: number | null
  @column() declare widthCm: number | null
  @column() declare heightCm: number | null
  @column() declare accuracyPct: number | null
  @column() declare sufficiency: Record<string, unknown> | null
  @column() declare notes: string | null
  @column() declare arMeasurement: ArMeasurement | null
  @column.dateTime() declare completedAt: DateTime | null

  @belongsTo(() => User) declare user: BelongsTo<typeof User>
  @hasMany(() => MeasurementPhoto, { foreignKey: 'sessionId' })
  declare photos: HasMany<typeof MeasurementPhoto>

  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime
  @column.dateTime({ autoCreate: true, autoUpdate: true }) declare updatedAt: DateTime
}
