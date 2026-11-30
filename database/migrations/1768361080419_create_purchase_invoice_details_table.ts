import { BaseSchema } from '@adonisjs/lucid/schema'

export default class PurchaseInvoiceDetails extends BaseSchema {
  protected tableName = 'purchase_invoice_details'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('purchase_invoice_id').notNullable()
      table.uuid('product_id').notNullable()

      table.integer('qty').notNullable()
      table.uuid('unit_id')

      table.decimal('price_per_unit', 15, 2)
      table.decimal('total_unit_price', 15, 2)

      table.decimal('mould_price', 15, 2)
      table.integer('mould_qty')
      table.decimal('total_mould_price', 15, 2)

      table.decimal('discount', 15, 2)
      table.decimal('shipping_cost', 15, 2)
      table.decimal('total_price', 15, 2)

      table.timestamp('created_at', { useTz: true })
      table.timestamp('updated_at', { useTz: true })

      table.foreign('purchase_invoice_id').references('purchase_invoices.id').onDelete('CASCADE')

      table.foreign('product_id').references('products.id')
      table.foreign('unit_id').references('units.id')
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
