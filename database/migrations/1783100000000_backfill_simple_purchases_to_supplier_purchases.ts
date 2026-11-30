import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Move legacy quick-purchase details onto the canonical supplier purchase
 * relation used by the AI purchase flow. Rows with multiple suppliers are
 * intentionally left untouched for manual cleanup.
 */
export default class extends BaseSchema {
  async up() {
    await this.db.rawQuery(`
      INSERT INTO supplier_purchases (
        id, internal_number, purchase_type, purchase_batch_id, supplier_id,
        currency, exchange_rate, status, total_amount, total_paid,
        finalized_at, created_at, updated_at
      )
      SELECT
        uuid_generate_v4(),
        'PS-LEGACY-' || UPPER(SUBSTRING(REPLACE(p.id::text, '-', ''), 1, 12)),
        p.purchase_type,
        pb.id,
        (array_agg(pd.supplier_id))[1],
        COALESCE(MAX(pd.currency), 'IDR'),
        p.exchange_rate,
        'finalized',
        COALESCE(SUM(pd.total_price), 0),
        0,
        p.created_at,
        p.created_at,
        p.updated_at
      FROM purchases p
      JOIN purchase_details pd ON pd.purchase_id = p.id
      LEFT JOIN purchase_batches pb ON pb.batch_number = COALESCE(
        NULLIF(p.batch_number, ''),
        'LEGACY-' || UPPER(SUBSTRING(REPLACE(p.id::text, '-', ''), 1, 12))
      )
      WHERE pd.supplier_purchase_id IS NULL
        AND pd.supplier_id IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM purchase_details existing_pd
          WHERE existing_pd.purchase_id = p.id
            AND existing_pd.supplier_purchase_id IS NOT NULL
        )
      GROUP BY p.id, pb.id
      HAVING COUNT(DISTINCT pd.supplier_id) = 1
      ON CONFLICT (internal_number) DO NOTHING
    `)

    await this.db.rawQuery(`
      UPDATE purchase_details pd
      SET supplier_purchase_id = sp.id
      FROM purchases p
      JOIN supplier_purchases sp ON sp.internal_number =
        'PS-LEGACY-' || UPPER(SUBSTRING(REPLACE(p.id::text, '-', ''), 1, 12))
      WHERE pd.purchase_id = p.id
        AND pd.supplier_purchase_id IS NULL
        AND sp.internal_number LIKE 'PS-LEGACY-%'
        AND pd.supplier_id = sp.supplier_id
    `)
  }

  async down() {
    await this.db.rawQuery(`
      DELETE FROM supplier_purchases
      WHERE internal_number LIKE 'PS-LEGACY-%'
    `)
  }
}
