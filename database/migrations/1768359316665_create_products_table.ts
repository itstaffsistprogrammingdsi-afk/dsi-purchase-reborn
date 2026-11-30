import { BaseSchema } from '@adonisjs/lucid/schema'

export default class Products extends BaseSchema {
  protected tableName = 'products'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.string('name').notNullable()
      table.string('code')
      table.string('trade_name')
      table.text('description')

      table.uuid('category_id')
      table.uuid('type_id')

      table.string('allocation')

      table.timestamp('created_at', { useTz: true })
      table.timestamp('updated_at', { useTz: true })

      table.foreign('category_id').references('product_categories.id').onDelete('RESTRICT')

      table.foreign('type_id').references('product_types.id').onDelete('SET NULL')
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
