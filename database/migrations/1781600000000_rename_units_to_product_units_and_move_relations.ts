import { BaseSchema } from '@adonisjs/lucid/schema'

export default class RenameUnitsToProductUnitsAndMoveRelations extends BaseSchema {
  public async up() {
    this.schema.alterTable('products', (table) => {
      table.uuid('unit_id').nullable()
    })

    this.schema.raw(`
      UPDATE products
      SET unit_id = source.unit_id
      FROM (
        SELECT DISTINCT ON (product_id) product_id, unit_id
        FROM purchase_details
        WHERE unit_id IS NOT NULL
        ORDER BY product_id, created_at ASC
      ) AS source
      WHERE products.id = source.product_id
        AND products.unit_id IS NULL
    `)

    this.schema.raw(`
      UPDATE products
      SET unit_id = source.unit_id
      FROM (
        SELECT DISTINCT ON (product_id) product_id, unit_id
        FROM purchase_invoice_details
        WHERE unit_id IS NOT NULL
        ORDER BY product_id, created_at ASC
      ) AS source
      WHERE products.id = source.product_id
        AND products.unit_id IS NULL
    `)

    this.schema.raw(`ALTER TABLE units RENAME TO product_units`)

    this.schema.alterTable('products', (table) => {
      table
        .foreign('unit_id', 'products_unit_id_foreign')
        .references('product_units.id')
        .onDelete('SET NULL')
    })

    this.schema.alterTable('purchase_details', (table) => {
      table.dropForeign(['unit_id'])
      table.dropColumn('unit_id')
    })

    this.schema.alterTable('purchase_invoice_details', (table) => {
      table.dropForeign(['unit_id'])
      table.dropColumn('unit_id')
    })
  }

  public async down() {
    this.schema.alterTable('purchase_details', (table) => {
      table.uuid('unit_id').nullable()
    })

    this.schema.alterTable('purchase_invoice_details', (table) => {
      table.uuid('unit_id').nullable()
    })

    this.schema.raw(`
      UPDATE purchase_details
      SET unit_id = products.unit_id
      FROM products
      WHERE products.id = purchase_details.product_id
    `)

    this.schema.raw(`
      UPDATE purchase_invoice_details
      SET unit_id = products.unit_id
      FROM products
      WHERE products.id = purchase_invoice_details.product_id
    `)

    this.schema.alterTable('purchase_details', (table) => {
      table.foreign('unit_id').references('product_units.id')
    })

    this.schema.alterTable('purchase_invoice_details', (table) => {
      table.foreign('unit_id').references('product_units.id')
    })

    this.schema.alterTable('products', (table) => {
      table.dropForeign(['unit_id'])
      table.dropColumn('unit_id')
    })

    this.schema.raw(`ALTER TABLE product_units RENAME TO units`)
  }
}
