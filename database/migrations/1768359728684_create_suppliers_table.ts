import { BaseSchema } from '@adonisjs/lucid/schema'

export default class Suppliers extends BaseSchema {
  protected tableName = 'suppliers'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.string('name').notNullable()
      table.text('description')

      table.string('address')
      table.string('city')

      table.string('currency', 3) // ISO 4217

      table.timestamp('created_at', { useTz: true })
      table.timestamp('updated_at', { useTz: true })
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
