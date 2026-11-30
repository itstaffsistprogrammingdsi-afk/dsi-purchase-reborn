import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'calculation_operands'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('item_id').references('id').inTable('calculation_items').onDelete('CASCADE')

      table.enum('operand_type', ['item', 'fixed', 'percentage']).notNullable()

      table.uuid('operand_ref').nullable()

      table.decimal('fixed_value', 20, 8).nullable()
      table.decimal('percentage_value', 5, 2).nullable()

      table.integer('position').defaultTo(1)

      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
