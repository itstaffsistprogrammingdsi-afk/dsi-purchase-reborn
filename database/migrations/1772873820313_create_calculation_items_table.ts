import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'calculation_items'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table
        .uuid('template_id')
        .references('id')
        .inTable('calculation_templates')
        .onDelete('CASCADE')
        .notNullable()

      table.string('code').notNullable() // A, B, C
      table.string('name').notNullable()

      table.integer('order_index').notNullable()

      table
        .enum('calc_type', [
          'fixed_value',
          'percentage_value',
          'formula',
          'calc_result',
          'aggregate',
          'group_display',
          'fixed_input',
          'percentage_input',
        ])
        .notNullable()

      table.enum('operator', ['+', '-', '*', '/']).nullable()

      table.decimal('fixed_value', 20, 8).nullable()

      table.decimal('percentage_value', 5, 2).nullable()

      table.text('description')

      table.uuid('parent_id').nullable()
      table.boolean('is_result').defaultTo(false)

      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
