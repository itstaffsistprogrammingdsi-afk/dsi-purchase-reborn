import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('supplier_purchases', (table) => {
      table.text('additional_note').nullable()
    })

    this.schema.createTable('supplier_purchase_attachments', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table
        .uuid('supplier_purchase_id')
        .notNullable()
        .references('id')
        .inTable('supplier_purchases')
        .onDelete('CASCADE')
      table.string('name').notNullable()
      table.text('path').notNullable()
      table.string('mime_type')
      table.bigInteger('size').notNullable().defaultTo(0)
      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())
      table.index(['supplier_purchase_id'])
    })
  }

  async down() {
    this.schema.dropTable('supplier_purchase_attachments')
    this.schema.alterTable('supplier_purchases', (table) => {
      table.dropColumn('additional_note')
    })
  }
}
