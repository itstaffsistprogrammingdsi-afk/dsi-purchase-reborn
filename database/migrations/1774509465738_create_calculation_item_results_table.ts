import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'calculation_item_results'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table
        .uuid('item_id')
        .references('id')
        .inTable('calculation_items')
        .onDelete('CASCADE')
        .notNullable()

      table.string('owner_type').notNullable()
      table.uuid('owner_id').notNullable()

      table.decimal('value', 20, 8).notNullable()

      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
