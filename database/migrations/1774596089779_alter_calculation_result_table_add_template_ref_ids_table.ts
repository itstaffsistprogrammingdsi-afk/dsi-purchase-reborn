import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'calculation_items'

  async up() {
    this.schema.table(this.tableName, (table) => {
      table.uuid('template_ref_id').references('id').inTable('calculation_templates')
    })
  }

  async down() {
    this.schema.table(this.tableName, (table) => {
      table.dropColumn('template_ref_id')
    })
  }
}
