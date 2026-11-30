import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('component_consumptions', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table.uuid('source_receipt_id').notNullable()
      table.uuid('purchase_detail_component_id').notNullable()
      table.uuid('completion_inbound_item_id').nullable()
      table.decimal('quantity', 14, 4).notNullable()
      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())

      table
        .foreign('source_receipt_id')
        .references('id')
        .inTable('inbound_component_receipts')
        .onDelete('CASCADE')
      table
        .foreign('purchase_detail_component_id')
        .references('id')
        .inTable('purchase_detail_components')
        .onDelete('RESTRICT')
      table
        .foreign('completion_inbound_item_id')
        .references('id')
        .inTable('inbound_items')
        .onDelete('SET NULL')

      table.index(['source_receipt_id'])
      table.index(['purchase_detail_component_id'])
      table.index(['completion_inbound_item_id'])
    })

    this.schema.createTable('component_stock_lots', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table.uuid('inbound_component_receipt_id').notNullable().unique()
      table.uuid('purchase_detail_component_id').notNullable()
      table.uuid('product_component_id').nullable()
      table.uuid('warehouse_id').notNullable()
      table.uuid('warehouse_location_id').notNullable()
      table.decimal('initial_quantity', 14, 4).notNullable()
      table.decimal('available_quantity', 14, 4).notNullable()
      table.uuid('stored_by').nullable()
      table.timestamp('stored_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())

      table
        .foreign('inbound_component_receipt_id')
        .references('id')
        .inTable('inbound_component_receipts')
        .onDelete('RESTRICT')
      table
        .foreign('purchase_detail_component_id')
        .references('id')
        .inTable('purchase_detail_components')
        .onDelete('RESTRICT')
      table
        .foreign('product_component_id')
        .references('id')
        .inTable('product_components')
        .onDelete('SET NULL')
      table.foreign('warehouse_id').references('id').inTable('warehouses').onDelete('RESTRICT')
      table
        .foreign('warehouse_location_id')
        .references('id')
        .inTable('warehouse_locations')
        .onDelete('RESTRICT')
      table.foreign('stored_by').references('id').inTable('users').onDelete('SET NULL')

      table.index(['purchase_detail_component_id'])
      table.index(['product_component_id'])
      table.index(['warehouse_id'])
      table.index(['warehouse_location_id'])
    })

    this.schema.createTable('component_stock_movements', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table.uuid('component_stock_lot_id').nullable()
      table.uuid('purchase_detail_component_id').notNullable()
      table.uuid('product_component_id').nullable()
      table.uuid('warehouse_id').notNullable()
      table.uuid('warehouse_location_id').notNullable()
      table.enum('movement_type', ['storage_in', 'production_out', 'adjustment']).notNullable()
      table.decimal('quantity', 14, 4).notNullable()
      table.uuid('reference_inbound_item_id').nullable()
      table.uuid('created_by').nullable()
      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())

      table
        .foreign('component_stock_lot_id')
        .references('id')
        .inTable('component_stock_lots')
        .onDelete('SET NULL')
      table
        .foreign('purchase_detail_component_id')
        .references('id')
        .inTable('purchase_detail_components')
        .onDelete('RESTRICT')
      table
        .foreign('product_component_id')
        .references('id')
        .inTable('product_components')
        .onDelete('SET NULL')
      table.foreign('warehouse_id').references('id').inTable('warehouses').onDelete('RESTRICT')
      table
        .foreign('warehouse_location_id')
        .references('id')
        .inTable('warehouse_locations')
        .onDelete('RESTRICT')
      table
        .foreign('reference_inbound_item_id')
        .references('id')
        .inTable('inbound_items')
        .onDelete('SET NULL')
      table.foreign('created_by').references('id').inTable('users').onDelete('SET NULL')

      table.index(['component_stock_lot_id'])
      table.index(['purchase_detail_component_id'])
      table.index(['product_component_id'])
      table.index(['warehouse_id', 'warehouse_location_id'])
      table.index(['movement_type'])
      table.index(['created_at'])
    })

  }

  async down() {
    this.schema.dropTable('component_stock_movements')
    this.schema.dropTable('component_stock_lots')
    this.schema.dropTable('component_consumptions')
  }
}
