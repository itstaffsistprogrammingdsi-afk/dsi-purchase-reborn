import { BaseSchema } from '@adonisjs/lucid/schema'

export default class PurchaseInvoices extends BaseSchema {
  protected tableName = 'purchase_invoices'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('purchase_id').notNullable()
      table.enu('type', ['proforma_invoice', 'purchase_invoice', 'internal']).notNullable()

      table.string('invoice_number').notNullable()
      table.date('invoice_date')

      table.boolean('is_active').defaultTo(true)

      table.uuid('supplier_id')
      table.string('currency', 3) // ISO 4217

      table.timestamp('created_at', { useTz: true })

      table.foreign('purchase_id').references('purchases.id').onDelete('CASCADE')

      table.foreign('supplier_id').references('suppliers.id').onDelete('SET NULL')
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
