import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'calculation_results'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('template_id').references('id').inTable('calculation_templates')

      table.string('owner_type')
      table.uuid('owner_id')

      table.decimal('value', 20, 8)

      table.timestamp('calculated_at')

      table.timestamp('created_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
