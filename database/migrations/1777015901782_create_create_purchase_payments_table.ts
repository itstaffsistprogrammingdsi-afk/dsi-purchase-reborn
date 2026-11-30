import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'purchase_payments'
  protected purchaseInvTable = 'purchase_invoices'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.string('payment_number').notNullable().unique()

      table
        .uuid('purchase_invoice_id')
        .notNullable()
        .references('id')
        .inTable('purchase_invoices')
        .onDelete('CASCADE')

      table.date('payment_date').notNullable()

      table.enum('method', ['cash', 'bank_transfer', 'credit', 'other']).notNullable()

      table.uuid('from_account_id').nullable()
      table.uuid('to_account_id').nullable()

      table.string('currency').notNullable()
      table.decimal('exchange_rate', 16, 6).nullable()

      table.decimal('amount', 18, 2).notNullable()

      table.text('notes').nullable()

      table.timestamp('created_at', { useTz: true }).notNullable()
    })

    this.schema.table(this.purchaseInvTable, (table) => {
      table.decimal('total_amount', 18, 2).defaultTo(0)
      table.date('due_date').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)

    this.schema.table(this.purchaseInvTable, (table) => {
      table.dropColumn('total_amount')
      table.dropColumn('due_date')
    })
  }
}
