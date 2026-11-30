import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected stockTransferTable = 'stock_transfers'
  protected stockTransferItemTable = 'stock_transfer_items'

  public async up() {
    await this.db.rawQuery(`
      ALTER TABLE ${this.stockTransferTable}
      ALTER COLUMN id SET DEFAULT uuid_generate_v4()
    `)

    await this.db.rawQuery(`
      ALTER TABLE ${this.stockTransferItemTable}
      ALTER COLUMN id SET DEFAULT uuid_generate_v4()
    `)
  }

  public async down() {
    await this.db.rawQuery(`
      ALTER TABLE ${this.stockTransferTable}
      ALTER COLUMN id DROP DEFAULT
    `)

    await this.db.rawQuery(`
      ALTER TABLE ${this.stockTransferItemTable}
      ALTER COLUMN id DROP DEFAULT
    `)
  }
}
