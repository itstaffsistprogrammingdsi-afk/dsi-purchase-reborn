import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected productTable = 'products'
  protected purchaseInvTable = 'purchase_invoices'
  protected purchaseInvDetTable = 'purchase_invoice_details'
  protected purchaseDetTable = 'purchase_details'
  protected purchaseTable = 'purchases'

  async up() {
    this.schema.table(this.productTable, (table) => {
      table.decimal('length_cm', 10, 2).defaultTo(0)
      table.decimal('width_cm', 10, 2).defaultTo(0)
      table.decimal('height_cm', 10, 2).defaultTo(0)
      table.decimal('cbm_per_unit', 12, 2).defaultTo(0)
      table.decimal('weight_kg', 10, 2).defaultTo(0)
      table.string('shape')
      table.string('color')
    })

    this.schema.table(this.purchaseInvTable, (table) => {
      table.decimal('grand_total_cbm', 15, 2).defaultTo(0)
      table.decimal('exchange_rate', 10, 2)
    })

    this.schema.table(this.purchaseInvDetTable, (table) => {
      table.decimal('cbm_per_unit', 12, 2).defaultTo(0)
      table.decimal('total_cbm', 12, 2).defaultTo(0)
    })

    this.schema.table(this.purchaseDetTable, (table) => {
      table.decimal('cbm_per_unit', 12, 2).defaultTo(0)
      table.decimal('total_cbm', 12, 2).defaultTo(0)
      table.decimal('exchange_rate', 10, 2)
    })

    this.schema.table(this.purchaseTable, (table) => {
      table.decimal('grand_total_cbm', 15, 2).defaultTo(0)
      table.decimal('target_cbm', 15, 2).defaultTo(0)
      table.decimal('exchange_rate', 10, 2)
    })
  }

  async down() {
    this.schema.table(this.productTable, (table) => {
      table.dropColumn('length_cm')
      table.dropColumn('width_cm')
      table.dropColumn('height_cm')
      table.dropColumn('cbm_per_unit')
      table.dropColumn('weight_kg')
      table.dropColumn('shape')
      table.dropColumn('color')
    })

    this.schema.table(this.purchaseInvTable, (table) => {
      table.dropColumn('grand_total_cbm')
      table.dropColumn('exchange_rate')
    })

    this.schema.table(this.purchaseInvDetTable, (table) => {
      table.dropColumn('cbm_per_unit')
      table.dropColumn('total_cbm')
    })

    this.schema.table(this.purchaseDetTable, (table) => {
      table.dropColumn('cbm_per_unit')
      table.dropColumn('total_cbm')
      table.dropColumn('exchange_rate')
    })

    this.schema.table(this.purchaseTable, (table) => {
      table.dropColumn('grand_total_cbm')
      table.dropColumn('exchange_rate')
      table.dropColumn('target_cbm')
    })
  }
}
