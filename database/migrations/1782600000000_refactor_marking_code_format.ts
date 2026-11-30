import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('marking_code_daily_counters', (table) => {
      table.date('purchase_date').primary()
      table.integer('last_number').notNullable()
      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())
    })

    this.schema.alterTable('marking_codes', (table) => {
      table.string('city_code')
      table.string('purchase_batch')
      table.date('purchase_date')
      table.unique(['purchase_date', 'running_number'])
    })
  }

  async down() {
    this.schema.alterTable('marking_codes', (table) => {
      table.dropUnique(['purchase_date', 'running_number'])
      table.dropColumns('city_code', 'purchase_batch', 'purchase_date')
    })

    this.schema.dropTable('marking_code_daily_counters')
  }
}
