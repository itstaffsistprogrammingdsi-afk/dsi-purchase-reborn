import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('stock_bundles', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table.string('qr_value').notNullable().unique()
      table.uuid('inbound_item_id').notNullable()
      table.uuid('parent_bundle_id').nullable()
      table.integer('initial_piece_count').notNullable()
      table.enum('status', ['active', 'split']).notNullable().defaultTo('active')
      table.uuid('created_by').nullable()
      table.uuid('retired_by').nullable()
      table.timestamp('retired_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())
      table.foreign('inbound_item_id').references('inbound_items.id').onDelete('RESTRICT')
      table.foreign('parent_bundle_id').references('stock_bundles.id').onDelete('CASCADE')
      table.foreign('created_by').references('users.id').onDelete('SET NULL')
      table.foreign('retired_by').references('users.id').onDelete('SET NULL')
      table.index(['inbound_item_id'])
      table.index(['parent_bundle_id'])
      table.index(['status'])
    })

    this.schema.alterTable('stock_units', (table) => {
      table.uuid('bundle_id').nullable()
      table.foreign('bundle_id').references('stock_bundles.id').onDelete('RESTRICT')
      table.index(['bundle_id'])
    })
    this.schema.alterTable('storage_session_items', (table) => {
      table.uuid('scan_group_id').nullable()
      table.uuid('scanned_bundle_id').nullable()
      table.string('scanned_code').nullable()
      table.foreign('scanned_bundle_id').references('stock_bundles.id').onDelete('SET NULL')
      table.index(['storage_session_id', 'scan_group_id'])
      table.index(['scanned_bundle_id'])
    })
    this.schema.alterTable('outbound_item_units', (table) => {
      table.uuid('scan_group_id').nullable()
      table.uuid('scanned_bundle_id').nullable()
      table.string('scanned_code').nullable()
      table.foreign('scanned_bundle_id').references('stock_bundles.id').onDelete('SET NULL')
      table.index(['outbound_item_id', 'scan_group_id'])
      table.index(['scanned_bundle_id'])
    })
  }

  async down() {
    this.schema.alterTable('outbound_item_units', (table) => {
      table.dropForeign(['scanned_bundle_id'])
      table.dropIndex(['outbound_item_id', 'scan_group_id'])
      table.dropIndex(['scanned_bundle_id'])
      table.dropColumns('scan_group_id', 'scanned_bundle_id', 'scanned_code')
    })
    this.schema.alterTable('storage_session_items', (table) => {
      table.dropForeign(['scanned_bundle_id'])
      table.dropIndex(['storage_session_id', 'scan_group_id'])
      table.dropIndex(['scanned_bundle_id'])
      table.dropColumns('scan_group_id', 'scanned_bundle_id', 'scanned_code')
    })
    this.schema.alterTable('stock_units', (table) => {
      table.dropForeign(['bundle_id'])
      table.dropIndex(['bundle_id'])
      table.dropColumn('bundle_id')
    })
    this.schema.dropTable('stock_bundles')
  }
}
