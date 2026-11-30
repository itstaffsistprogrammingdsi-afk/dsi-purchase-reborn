import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('product_components', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table.uuid('product_id').notNullable()
      table.string('code').notNullable()
      table.string('name').notNullable()
      table.decimal('quantity_per_unit', 14, 4).notNullable()
      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())

      table.foreign('product_id').references('id').inTable('products').onDelete('CASCADE')
      table.unique(['product_id', 'code'])
      table.index(['product_id'])
    })

    this.schema.createTable('purchase_detail_components', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table.uuid('purchase_detail_id').notNullable()
      table.uuid('product_component_id').nullable()
      table.string('component_code').notNullable()
      table.string('component_name').notNullable()
      table.decimal('quantity_per_unit', 14, 4).notNullable()
      table.decimal('expected_qty', 14, 4).notNullable()
      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())

      table
        .foreign('purchase_detail_id')
        .references('id')
        .inTable('purchase_details')
        .onDelete('CASCADE')
      table
        .foreign('product_component_id')
        .references('id')
        .inTable('product_components')
        .onDelete('SET NULL')
      table.unique(['purchase_detail_id', 'component_code'])
      table.index(['purchase_detail_id'])
    })

    this.schema.alterTable('inbound_items', (table) => {
      table.string('receipt_mode', 20).notNullable().defaultTo('finished')
    })

    this.schema.createTable('inbound_component_receipts', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table.uuid('inbound_item_id').notNullable()
      table.uuid('purchase_detail_component_id').notNullable()
      table.decimal('expected_qty', 14, 4).notNullable()
      table.decimal('received_qty', 14, 4).notNullable()
      table.decimal('good_qty', 14, 4).notNullable()
      table.decimal('rejected_qty', 14, 4).notNullable().defaultTo(0)
      table.text('notes').nullable()
      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())

      table.foreign('inbound_item_id').references('id').inTable('inbound_items').onDelete('CASCADE')
      table
        .foreign('purchase_detail_component_id')
        .references('id')
        .inTable('purchase_detail_components')
        .onDelete('RESTRICT')
      table.unique(['inbound_item_id', 'purchase_detail_component_id'])
      table.index(['inbound_item_id'])
      table.index(['purchase_detail_component_id'])
    })
  }

  async down() {
    this.schema.dropTable('inbound_component_receipts')
    this.schema.alterTable('inbound_items', (table) => {
      table.dropColumn('receipt_mode')
    })
    this.schema.dropTable('purchase_detail_components')
    this.schema.dropTable('product_components')
  }
}
