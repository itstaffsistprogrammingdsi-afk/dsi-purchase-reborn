import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('marking_codes', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.string('code').notNullable().unique()
      table.uuid('purchase_id')
      table.uuid('supplier_id')

      table.string('prefix').notNullable()
      table.string('segment_1').notNullable()
      table.string('segment_2')
      table.string('segment_3')
      table.string('segment_4')
      table.string('shipment_method').notNullable()
      table.string('supplier_code').notNullable()
      table.integer('running_number').notNullable()

      table.decimal('total_cbm', 15, 4).defaultTo(0)
      table.integer('carton_qty').defaultTo(0)
      table.jsonb('code_parts')

      table.integer('download_count').defaultTo(0)
      table.timestamp('last_downloaded_at', { useTz: true })
      table.uuid('created_by')
      table.timestamp('created_at', { useTz: true })
      table.timestamp('updated_at', { useTz: true })

      table.foreign('purchase_id').references('purchases.id').onDelete('SET NULL')
      table.foreign('supplier_id').references('suppliers.id').onDelete('SET NULL')
      table.foreign('created_by').references('users.id').onDelete('SET NULL')
      table.index(['supplier_id', 'running_number'])
    })

    this.schema.createTable('marking_code_details', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table.uuid('marking_code_id').notNullable()
      table.uuid('purchase_detail_id').notNullable()
      table.integer('line_no').notNullable()
      table.integer('qty')
      table.decimal('total_cbm', 15, 4)
      table.uuid('product_id')
      table.uuid('supplier_id')
      table.timestamp('created_at', { useTz: true })
      table.timestamp('updated_at', { useTz: true })

      table.foreign('marking_code_id').references('marking_codes.id').onDelete('CASCADE')
      table.foreign('purchase_detail_id').references('purchase_details.id').onDelete('CASCADE')
      table.foreign('product_id').references('products.id').onDelete('SET NULL')
      table.foreign('supplier_id').references('suppliers.id').onDelete('SET NULL')
      table.unique(['marking_code_id', 'purchase_detail_id'])
    })
  }

  async down() {
    this.schema.dropTable('marking_code_details')
    this.schema.dropTable('marking_codes')
  }
}
