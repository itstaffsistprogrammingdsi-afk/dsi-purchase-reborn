import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'measurement_references'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table.string('name', 120).notNullable()
      table.string('kind', 10).notNullable().defaultTo('rect')
      table.decimal('width_mm', 10, 2).nullable()
      table.decimal('height_mm', 10, 2).nullable()
      table.decimal('length_mm', 10, 2).nullable()
      table.decimal('thickness_mm', 10, 2).nullable()
      table.jsonb('calibration_axes').nullable()
      table.boolean('is_flat').notNullable().defaultTo(true)
      table.boolean('is_verified').notNullable().defaultTo(false)
      table.boolean('is_favorite').notNullable().defaultTo(false)
      table.boolean('is_active').notNullable().defaultTo(true)
      table.text('notes').nullable()
      table.uuid('created_by').nullable().references('id').inTable('users').onDelete('SET NULL')
      table.timestamp('last_used_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).notNullable()
      table.index(['is_active', 'is_favorite'])
    })

    this.defer(async (db) => {
      const now = new Date()
      await db.table(this.tableName).insert([
        {
          id: '11111111-1111-4111-8111-111111111111',
          name: 'Kartu ATM / KTP (ID-1)',
          kind: 'rect',
          width_mm: 85.6,
          height_mm: 53.98,
          thickness_mm: 0.76,
          calibration_axes: JSON.stringify(['width', 'height']),
          is_flat: true,
          is_verified: true,
          is_favorite: true,
          is_active: true,
          notes: 'Standar ISO/IEC 7810 ID-1.',
          created_at: now,
          updated_at: now,
        },
        {
          id: '22222222-2222-4222-8222-222222222222',
          name: 'Kertas A4',
          kind: 'rect',
          width_mm: 297,
          height_mm: 210,
          thickness_mm: 0.1,
          calibration_axes: JSON.stringify(['width', 'height']),
          is_flat: true,
          is_verified: true,
          is_favorite: true,
          is_active: true,
          notes: 'A4 landscape; boleh dibalik saat kalibrasi.',
          created_at: now,
          updated_at: now,
        },
        {
          id: '33333333-3333-4333-8333-333333333333',
          name: 'Uang RMB 100',
          kind: 'rect',
          width_mm: 155,
          height_mm: 77,
          calibration_axes: JSON.stringify(['width', 'height']),
          is_flat: true,
          is_verified: true,
          is_favorite: false,
          is_active: true,
          notes: 'Pecahan RMB 100.',
          created_at: now,
          updated_at: now,
        },
        {
          id: '44444444-4444-4444-8444-444444444444',
          name: 'Uang RMB 50',
          kind: 'rect',
          width_mm: 150,
          height_mm: 70,
          calibration_axes: JSON.stringify(['width', 'height']),
          is_flat: true,
          is_verified: true,
          is_favorite: false,
          is_active: true,
          notes: 'Pecahan RMB 50.',
          created_at: now,
          updated_at: now,
        },
        {
          id: '55555555-5555-4555-8555-555555555555',
          name: 'Penggaris 30 cm',
          kind: 'line',
          width_mm: 30,
          length_mm: 300,
          calibration_axes: JSON.stringify(['length']),
          is_flat: true,
          is_verified: true,
          is_favorite: false,
          is_active: true,
          notes: 'Tap dua ujung skala 0–30 cm, bukan ujung fisik penggaris.',
          created_at: now,
          updated_at: now,
        },
      ])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
