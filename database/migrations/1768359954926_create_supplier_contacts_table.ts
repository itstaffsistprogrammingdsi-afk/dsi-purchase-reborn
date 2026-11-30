import { BaseSchema } from '@adonisjs/lucid/schema'

export default class SupplierContacts extends BaseSchema {
  protected tableName = 'supplier_contacts'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('supplier_id').notNullable()
      table.string('name').notNullable()
      table.text('description')
      table.string('phone')

      table.timestamp('created_at', { useTz: true })
      table.timestamp('updated_at', { useTz: true })

      table.foreign('supplier_id').references('suppliers.id').onDelete('CASCADE')
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
