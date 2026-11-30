import { BaseSchema } from '@adonisjs/lucid/schema'

export default class PurchaseRequests extends BaseSchema {
  protected purchaseRequestTable = 'purchase_requests'
  protected purchaseRequestItemTable = 'purchase_request_items'

  async up() {
    this.schema.createTable(this.purchaseRequestTable, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.string('request_number').notNullable().unique()

      table.uuid('requester_warehouse_id').notNullable()
      table.uuid('source_warehouse_id').notNullable()
      table.uuid('requester_division_id').notNullable()

      table
        .enum('status', ['draft', 'submitted', 'approved', 'rejected', 'fulfilled', 'cancelled'])
        .notNullable()
        .defaultTo('draft')

      table.uuid('requested_by').nullable()
      table.uuid('approved_by').nullable()

      table.timestamp('requested_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('approved_at', { useTz: true }).nullable()

      table.text('notes').nullable()

      table.timestamp('created_at', { useTz: true })
      table.timestamp('updated_at', { useTz: true })

      table
        .foreign('requester_warehouse_id')
        .references('id')
        .inTable('warehouses')
        .onDelete('RESTRICT')

      table
        .foreign('source_warehouse_id')
        .references('id')
        .inTable('warehouses')
        .onDelete('RESTRICT')

      table
        .foreign('requester_division_id')
        .references('id')
        .inTable('divisions')
        .onDelete('RESTRICT')

      table.foreign('requested_by').references('id').inTable('users').onDelete('SET NULL')
      table.foreign('approved_by').references('id').inTable('users').onDelete('SET NULL')

      table.index(['status'])
      table.index(['requester_warehouse_id'])
      table.index(['source_warehouse_id'])
    })

    this.schema.createTable(this.purchaseRequestItemTable, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('purchase_request_id').notNullable()
      table.uuid('product_id').notNullable()

      table.decimal('requested_qty', 14, 4).notNullable()
      table.decimal('approved_qty', 14, 4).notNullable().defaultTo(0)
      table.decimal('fulfilled_qty', 14, 4).notNullable().defaultTo(0)

      table.uuid('fullfilled_by_purchase_detail_id').nullable()

      table.text('notes').nullable()

      table.timestamp('created_at', { useTz: true })
      table.timestamp('updated_at', { useTz: true })

      table
        .foreign('fullfilled_by_purchase_detail_id')
        .references('id')
        .inTable('purchase_details')
        .onDelete('RESTRICT')

      table
        .foreign('purchase_request_id')
        .references('id')
        .inTable(this.purchaseRequestTable)
        .onDelete('CASCADE')

      table.foreign('product_id').references('id').inTable('products').onDelete('RESTRICT')

      table.index(['purchase_request_id'])
      table.index(['product_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.purchaseRequestItemTable)
    this.schema.dropTable(this.purchaseRequestTable)
  }
}
