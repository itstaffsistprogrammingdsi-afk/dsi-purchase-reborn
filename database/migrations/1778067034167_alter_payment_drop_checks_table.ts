import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'purchase_payments'

  public async up() {
    this.schema.raw(`
      ALTER TABLE ${this.tableName}
      DROP CONSTRAINT IF EXISTS purchase_payments_method_check
    `)
  }

  public async down() {}
}
