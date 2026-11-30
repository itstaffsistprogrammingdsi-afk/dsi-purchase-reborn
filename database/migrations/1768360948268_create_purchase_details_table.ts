import { BaseSchema } from '@adonisjs/lucid/schema'

export default class PurchaseDetails extends BaseSchema {
  protected tableName = 'purchase_details'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('purchase_id').notNullable()
      table.uuid('product_id').notNullable()

      table.integer('qty').notNullable()

      table.uuid('responsible_person_id')
      table.uuid('target_warehouse_id')
      table.uuid('target_division_id')
      table.uuid('unit_id')
      table.uuid('supplier_id')

      table.string('currency', 3)

      table.decimal('price_per_unit', 15, 2)
      table.decimal('total_unit_price', 15, 2)

      table.decimal('mould_price', 15, 2)
      table.integer('mould_qty')
      table.decimal('total_mould_price', 15, 2)

      table.decimal('discount', 15, 2)
      table.decimal('shipping_cost', 15, 2)
      table.decimal('total_price', 15, 2)

      table.uuid('forwarder_id')

      table.timestamp('created_at', { useTz: true })
      table.timestamp('updated_at', { useTz: true })

      table.foreign('purchase_id').references('purchases.id').onDelete('CASCADE')
      table.foreign('product_id').references('products.id')
      table.foreign('unit_id').references('units.id')
      table.foreign('supplier_id').references('suppliers.id')
      table.foreign('forwarder_id').references('persons.id')
      table.foreign('target_warehouse_id').references('warehouses.id')
      table.foreign('target_division_id').references('divisions.id')

      table.index(['purchase_id', 'product_id'])
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
