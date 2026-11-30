import { BaseSchema } from '@adonisjs/lucid/schema'

export default class Warehouses extends BaseSchema {
  protected warehouseTable = 'warehouses'
  protected stockMovementTable = 'stock_movements'
  protected stockTransferTable = 'stock_transfers'
  protected stockTransferItemTable = 'stock_transfer_items'
  protected stockTable = 'stocks'
  protected purchaseInvDetailTable = 'purchase_invoice_details'
  protected purchaseInvTable = 'purchase_invoices'
  protected purchaseTable = 'purchases'

  async up() {
    this.schema.table(this.warehouseTable, (table) => {
      table.enum('type', ['main', 'branch']).notNullable().defaultTo('branch')
      table.string('location').nullable()
    })

    this.schema.table(this.purchaseInvDetailTable, (table) => {
      table
        .uuid('purchase_detail_id')
        .nullable()
        .references('purchase_details.id')
        .onDelete('CASCADE')
    })

    this.schema.table(this.purchaseInvTable, (table) => {
      table.unique(['invoice_number'])
    })

    this.schema.table(this.purchaseTable, (table) => {
      table.unique(['batch_number'])
    })

    this.schema.createTable(this.stockMovementTable, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('product_id').notNullable()
      table.uuid('warehouse_id').notNullable()

      table.decimal('quantity', 14, 4).notNullable()

      table
        .enum('movement_type', ['purchase_in', 'transfer_in', 'transfer_out', 'adjustment'])
        .notNullable()

      table.string('reference_type').nullable() // purchase, transfer, etc
      table.uuid('reference_id').nullable()

      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())

      table.foreign('product_id').references('id').inTable('products').onDelete('CASCADE')

      table.foreign('warehouse_id').references('id').inTable('warehouses').onDelete('CASCADE')

      table.index(['product_id', 'warehouse_id'])
    })

    this.schema.createTable(this.stockTransferTable, (table) => {
      table.uuid('id').primary()

      table.uuid('from_warehouse_id').notNullable()

      table
        .enum('status', ['draft', 'approved', 'in_transit', 'completed', 'cancelled'])
        .defaultTo('draft')

      table.uuid('created_by').nullable()

      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())

      table.foreign('from_warehouse_id').references('id').inTable('warehouses').onDelete('CASCADE')
    })

    this.schema.createTable(this.stockTransferItemTable, (table) => {
      table.uuid('id').primary()

      table.uuid('stock_transfer_id').notNullable()
      table.uuid('product_id').notNullable()

      table.decimal('quantity', 14, 4).notNullable()

      table.uuid('destination_warehouse_id').notNullable()

      table
        .foreign('stock_transfer_id')
        .references('id')
        .inTable('stock_transfers')
        .onDelete('CASCADE')

      table.foreign('product_id').references('id').inTable('products').onDelete('CASCADE')

      table
        .foreign('destination_warehouse_id')
        .references('id')
        .inTable('warehouses')
        .onDelete('CASCADE')

      table.index(['stock_transfer_id'])
    })

    this.schema.createTable(this.stockTable, (table) => {
      table.uuid('product_id').notNullable()
      table.uuid('warehouse_id').notNullable()

      table.decimal('quantity', 14, 4).notNullable().defaultTo(0)

      table.primary(['product_id', 'warehouse_id'])

      table.foreign('product_id').references('id').inTable('products').onDelete('CASCADE')

      table.foreign('warehouse_id').references('id').inTable('warehouses').onDelete('CASCADE')
    })
  }

  async down() {
    this.schema.dropTable(this.stockTable)
    this.schema.dropTable(this.stockTransferItemTable)
    this.schema.dropTable(this.stockTransferTable)
    this.schema.dropTable(this.stockMovementTable)

    this.schema.table(this.purchaseInvTable, (table) => {
      table.dropUnique(['invoice_number'])
    })

    this.schema.table(this.purchaseTable, (table) => {
      table.dropUnique(['batch_number'])
    })

    this.schema.table(this.purchaseInvDetailTable, (table) => {
      table.dropColumn('purchase_detail_id')
    })

    this.schema.table(this.warehouseTable, (table) => {
      table.dropColumn('type')
      table.dropColumn('location')
    })
  }
}
