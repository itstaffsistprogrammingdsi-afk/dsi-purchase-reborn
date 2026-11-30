import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('purchase_batches', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table.string('batch_number').notNullable().unique()
      table.enum('purchase_type', ['import', 'local']).notNullable()
      table.string('country', 3)
      table.date('departure_date')
      table.decimal('exchange_rate', 16, 6)
      table.decimal('target_cbm', 15, 4).defaultTo(0)
      table.decimal('grand_total_cbm', 15, 4).defaultTo(0)
      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())
    })

    this.schema.createTable('supplier_purchases', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table.string('internal_number').notNullable().unique()
      table.enum('purchase_type', ['import', 'local']).notNullable().defaultTo('local')
      table.uuid('purchase_batch_id').references('id').inTable('purchase_batches').onDelete('SET NULL')
      table.uuid('supplier_id').notNullable().references('id').inTable('suppliers').onDelete('RESTRICT')
      table.string('supplier_invoice_number')
      table.date('invoice_date')
      table.string('currency', 3).notNullable().defaultTo('IDR')
      table.decimal('exchange_rate', 16, 6)
      table.date('due_date')
      table.enum('status', ['draft', 'finalized', 'cancelled']).notNullable().defaultTo('draft')
      table.decimal('total_amount', 18, 2).notNullable().defaultTo(0)
      table.decimal('total_paid', 18, 2).notNullable().defaultTo(0)
      table.timestamp('finalized_at', { useTz: true })
      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())
      table.index(['purchase_batch_id'])
      table.index(['supplier_id'])
      table.index(['status'])
    })

    this.schema.alterTable('purchase_details', (table) => {
      table.uuid('supplier_purchase_id').references('id').inTable('supplier_purchases').onDelete('CASCADE')
      table.index(['supplier_purchase_id'])
    })

    this.schema.alterTable('purchase_payments', (table) => {
      table.uuid('supplier_purchase_id').references('id').inTable('supplier_purchases').onDelete('CASCADE')
      table.decimal('base_amount', 18, 2)
      table.index(['supplier_purchase_id'])
    })

    this.schema.alterTable('images', (table) => {
      table.enum('role', ['front', 'side', 'other']).notNullable().defaultTo('other')
    })

    this.schema.createTable('ai_purchase_items', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table.uuid('supplier_purchase_id').notNullable().references('id').inTable('supplier_purchases').onDelete('CASCADE')
      table.uuid('front_image_id').references('id').inTable('images').onDelete('SET NULL')
      table.uuid('side_image_id').references('id').inTable('images').onDelete('SET NULL')
      table.uuid('selected_product_id').references('id').inTable('products').onDelete('SET NULL')
      table.integer('qty').notNullable().defaultTo(1)
      table.decimal('price_per_unit', 18, 2).notNullable().defaultTo(0)
      table.enum('status', ['pending', 'processing', 'succeeded', 'failed']).notNullable().defaultTo('pending')
      table.jsonb('ai_result')
      table.jsonb('edited_result')
      table.text('error_message')
      table.integer('attempt_count').notNullable().defaultTo(0)
      table.timestamp('next_attempt_at', { useTz: true })
      table.string('model')
      table.string('response_id')
      table.integer('input_tokens')
      table.integer('output_tokens')
      table.timestamp('started_at', { useTz: true })
      table.timestamp('finished_at', { useTz: true })
      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())
      table.index(['status', 'next_attempt_at'])
      table.index(['supplier_purchase_id'])
    })

    this.defer(async (db) => {
      await db.rawQuery(`
        INSERT INTO purchase_batches (
          id, batch_number, purchase_type, country, departure_date, exchange_rate,
          target_cbm, grand_total_cbm, created_at, updated_at
        )
        SELECT
          id,
          COALESCE(NULLIF(batch_number, ''), 'LEGACY-' || UPPER(SUBSTRING(REPLACE(id::text, '-', ''), 1, 12))),
          purchase_type,
          country,
          created_at::date,
          exchange_rate,
          COALESCE(target_cbm, 0),
          COALESCE(grand_total_cbm, 0),
          created_at,
          updated_at
        FROM purchases
        ON CONFLICT (id) DO NOTHING
      `)

      await db.rawQuery(`
        INSERT INTO supplier_purchases (
          id, internal_number, purchase_type, purchase_batch_id, supplier_id, supplier_invoice_number,
          invoice_date, currency, exchange_rate, due_date, status, total_amount,
          finalized_at, created_at, updated_at
        )
        SELECT
          pi.id,
          'LEGACY-' || UPPER(SUBSTRING(REPLACE(pi.id::text, '-', ''), 1, 12)),
          p.purchase_type,
          pi.purchase_id,
          pi.supplier_id,
          pi.invoice_number,
          pi.invoice_date,
          COALESCE(pi.currency, 'IDR'),
          pi.exchange_rate,
          pi.due_date,
          'finalized',
          COALESCE(pi.total_amount, 0),
          pi.created_at,
          pi.created_at,
          pi.created_at
        FROM purchase_invoices pi
        JOIN purchases p ON p.id = pi.purchase_id
        WHERE pi.supplier_id IS NOT NULL
        ON CONFLICT (id) DO NOTHING
      `)

      await db.rawQuery(`
        UPDATE purchase_details pd
        SET supplier_purchase_id = pid.purchase_invoice_id
        FROM purchase_invoice_details pid
        WHERE pid.purchase_detail_id = pd.id
          AND EXISTS (SELECT 1 FROM supplier_purchases sp WHERE sp.id = pid.purchase_invoice_id)
      `)

      await db.rawQuery(`
        INSERT INTO supplier_purchases (
          id, internal_number, purchase_type, purchase_batch_id, supplier_id, supplier_invoice_number,
          currency, status, total_amount, finalized_at, created_at, updated_at
        )
        SELECT
          pd.id,
          'LEGACY-DETAIL-' || UPPER(SUBSTRING(REPLACE(pd.id::text, '-', ''), 1, 8)),
          p.purchase_type,
          pd.purchase_id,
          pd.supplier_id,
          NULLIF(pd.invoice_number, ''),
          COALESCE(pd.currency, 'IDR'),
          'finalized',
          COALESCE(pd.total_price, 0),
          pd.created_at,
          pd.created_at,
          pd.updated_at
        FROM purchase_details pd
        JOIN purchases p ON p.id = pd.purchase_id
        WHERE pd.supplier_purchase_id IS NULL AND pd.supplier_id IS NOT NULL
        ON CONFLICT (id) DO NOTHING
      `)

      await db.rawQuery(`
        UPDATE purchase_details
        SET supplier_purchase_id = id
        WHERE supplier_purchase_id IS NULL
          AND EXISTS (SELECT 1 FROM supplier_purchases sp WHERE sp.id = purchase_details.id)
      `)

      await db.rawQuery(`
        UPDATE purchase_payments pp
        SET supplier_purchase_id = pp.purchase_invoice_id, base_amount = pp.amount
        WHERE EXISTS (SELECT 1 FROM supplier_purchases sp WHERE sp.id = pp.purchase_invoice_id)
      `)

      await db.rawQuery('ALTER TABLE purchase_payments ALTER COLUMN purchase_invoice_id DROP NOT NULL')

      await db.rawQuery(`
        UPDATE images
        SET role = 'front'
        WHERE owner_type = 'product' AND is_primary = true
      `)

      await db.rawQuery('ALTER TABLE purchase_details ALTER COLUMN purchase_id DROP NOT NULL')

      await db.rawQuery(`
        CREATE UNIQUE INDEX IF NOT EXISTS images_unique_product_required_role
        ON images (owner_type, owner_id, role)
        WHERE owner_type = 'product' AND role IN ('front', 'side')
      `)
    })
  }

  async down() {
    this.schema.raw('DROP INDEX IF EXISTS images_unique_product_required_role')
    this.schema.dropTable('ai_purchase_items')
    this.schema.alterTable('images', (table) => table.dropColumn('role'))
    this.schema.alterTable('purchase_payments', (table) => {
      table.dropColumn('supplier_purchase_id')
      table.dropColumn('base_amount')
    })
    this.schema.alterTable('purchase_details', (table) => table.dropColumn('supplier_purchase_id'))
    this.schema.dropTable('supplier_purchases')
    this.schema.dropTable('purchase_batches')
  }
}
