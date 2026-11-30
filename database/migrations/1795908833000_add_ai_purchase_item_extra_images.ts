import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'ai_purchase_items'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      /*
       * front_image_id dan side_image_id sudah ada. side_image_id dipakai
       * sebagai foto sisi kanan agar data lama tetap valid.
       */
      table.uuid('back_image_id').references('id').inTable('images').onDelete('SET NULL')
      table.uuid('left_image_id').references('id').inTable('images').onDelete('SET NULL')
      table.uuid('top_image_id').references('id').inTable('images').onDelete('SET NULL')
      table.uuid('bottom_image_id').references('id').inTable('images').onDelete('SET NULL')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('back_image_id')
      table.dropColumn('left_image_id')
      table.dropColumn('top_image_id')
      table.dropColumn('bottom_image_id')
    })
  }
}
