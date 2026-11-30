import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('measurement_sessions', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE')
      table.string('name', 160).notNullable()
      table.string('mode', 20).notNullable().defaultTo('reference')
      table.string('status', 20).notNullable().defaultTo('draft')
      table.string('unit', 4).notNullable().defaultTo('cm')
      table.decimal('length_cm', 10, 2).nullable()
      table.decimal('width_cm', 10, 2).nullable()
      table.decimal('height_cm', 10, 2).nullable()
      table.decimal('accuracy_pct', 5, 2).nullable()
      table.jsonb('sufficiency').nullable()
      table.text('notes').nullable()
      table.timestamp('completed_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).notNullable()
      table.index(['user_id', 'updated_at'])
    })

    this.schema.createTable('measurement_photos', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table
        .uuid('session_id')
        .notNullable()
        .references('id')
        .inTable('measurement_sessions')
        .onDelete('CASCADE')
      table.string('side', 10).notNullable()
      table.string('path', 255).notNullable()
      table.string('reference_type', 20).nullable()
      table.decimal('reference_width_mm', 8, 2).nullable()
      table.decimal('reference_height_mm', 8, 2).nullable()
      table.decimal('scale_px_per_mm', 12, 6).nullable()
      table.jsonb('points').nullable()
      table.jsonb('values').notNullable()
      table.string('method', 20).notNullable().defaultTo('reference')
      table.decimal('accuracy_pct', 5, 2).nullable()
      table.jsonb('meta').nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).notNullable()
      table.unique(['session_id', 'side'])
    })
  }

  async down() {
    this.schema.dropTable('measurement_photos')
    this.schema.dropTable('measurement_sessions')
  }
}
