import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    await this.db.rawQuery(`
      ALTER TABLE products
        ALTER COLUMN cbm_per_unit TYPE decimal(18, 6) USING cbm_per_unit::decimal(18, 6);
      ALTER TABLE purchase_details
        ALTER COLUMN cbm_per_unit TYPE decimal(18, 6) USING cbm_per_unit::decimal(18, 6),
        ALTER COLUMN total_cbm TYPE decimal(18, 6) USING total_cbm::decimal(18, 6);
      ALTER TABLE purchase_invoice_details
        ALTER COLUMN cbm_per_unit TYPE decimal(18, 6) USING cbm_per_unit::decimal(18, 6),
        ALTER COLUMN total_cbm TYPE decimal(18, 6) USING total_cbm::decimal(18, 6);
      ALTER TABLE purchases
        ALTER COLUMN target_cbm TYPE decimal(18, 6) USING target_cbm::decimal(18, 6),
        ALTER COLUMN grand_total_cbm TYPE decimal(18, 6) USING grand_total_cbm::decimal(18, 6);
      ALTER TABLE purchase_invoices
        ALTER COLUMN grand_total_cbm TYPE decimal(18, 6) USING grand_total_cbm::decimal(18, 6);
      ALTER TABLE purchase_batches
        ALTER COLUMN target_cbm TYPE decimal(18, 6) USING target_cbm::decimal(18, 6),
        ALTER COLUMN grand_total_cbm TYPE decimal(18, 6) USING grand_total_cbm::decimal(18, 6);
      ALTER TABLE marking_codes
        ALTER COLUMN total_cbm TYPE decimal(18, 6) USING total_cbm::decimal(18, 6);
      ALTER TABLE marking_code_details
        ALTER COLUMN total_cbm TYPE decimal(18, 6) USING total_cbm::decimal(18, 6);
    `)

    // Restore values that were previously rounded to two decimals. Dimensions
    // are the canonical source; downstream rows remain transaction snapshots.
    await this.db.rawQuery(`
      UPDATE products
      SET cbm_per_unit = ROUND((length_cm * width_cm * height_cm) / 1000000, 6)
      WHERE length_cm > 0 AND width_cm > 0 AND height_cm > 0;

      UPDATE purchase_details AS detail
      SET cbm_per_unit = product.cbm_per_unit,
          total_cbm = ROUND(product.cbm_per_unit * detail.qty, 6)
      FROM products AS product
      WHERE product.id = detail.product_id;

      UPDATE purchase_invoice_details AS detail
      SET cbm_per_unit = product.cbm_per_unit,
          total_cbm = ROUND(product.cbm_per_unit * detail.qty, 6)
      FROM products AS product
      WHERE product.id = detail.product_id;

      UPDATE purchases SET grand_total_cbm = 0;

      UPDATE purchases AS purchase
      SET grand_total_cbm = totals.total_cbm
      FROM (
        SELECT purchase_id, ROUND(SUM(total_cbm), 6) AS total_cbm
        FROM purchase_details
        WHERE purchase_id IS NOT NULL
        GROUP BY purchase_id
      ) AS totals
      WHERE purchase.id = totals.purchase_id;

      UPDATE purchase_invoices SET grand_total_cbm = 0;

      UPDATE purchase_invoices AS invoice
      SET grand_total_cbm = totals.total_cbm
      FROM (
        SELECT purchase_invoice_id, ROUND(SUM(total_cbm), 6) AS total_cbm
        FROM purchase_invoice_details
        GROUP BY purchase_invoice_id
      ) AS totals
      WHERE invoice.id = totals.purchase_invoice_id;

      UPDATE purchase_batches SET grand_total_cbm = 0;

      UPDATE purchase_batches AS batch
      SET grand_total_cbm = totals.total_cbm
      FROM (
        SELECT purchase_id, ROUND(SUM(total_cbm), 6) AS total_cbm
        FROM purchase_details
        WHERE purchase_id IS NOT NULL
        GROUP BY purchase_id
      ) AS totals
      WHERE batch.id = totals.purchase_id;

      UPDATE marking_code_details AS marking_detail
      SET total_cbm = purchase_detail.total_cbm
      FROM purchase_details AS purchase_detail
      WHERE purchase_detail.id = marking_detail.purchase_detail_id;

      UPDATE marking_codes AS marking
      SET total_cbm = totals.total_cbm
      FROM (
        SELECT marking_code_id, ROUND(SUM(total_cbm), 6) AS total_cbm
        FROM marking_code_details
        GROUP BY marking_code_id
      ) AS totals
      WHERE marking.id = totals.marking_code_id;
    `)
  }

  async down() {
    await this.db.rawQuery(`
      ALTER TABLE products
        ALTER COLUMN cbm_per_unit TYPE decimal(12, 2) USING cbm_per_unit::decimal(12, 2);
      ALTER TABLE purchase_details
        ALTER COLUMN cbm_per_unit TYPE decimal(12, 2) USING cbm_per_unit::decimal(12, 2),
        ALTER COLUMN total_cbm TYPE decimal(12, 2) USING total_cbm::decimal(12, 2);
      ALTER TABLE purchase_invoice_details
        ALTER COLUMN cbm_per_unit TYPE decimal(12, 2) USING cbm_per_unit::decimal(12, 2),
        ALTER COLUMN total_cbm TYPE decimal(12, 2) USING total_cbm::decimal(12, 2);
      ALTER TABLE purchases
        ALTER COLUMN target_cbm TYPE decimal(15, 2) USING target_cbm::decimal(15, 2),
        ALTER COLUMN grand_total_cbm TYPE decimal(15, 2) USING grand_total_cbm::decimal(15, 2);
      ALTER TABLE purchase_invoices
        ALTER COLUMN grand_total_cbm TYPE decimal(15, 2) USING grand_total_cbm::decimal(15, 2);
      ALTER TABLE purchase_batches
        ALTER COLUMN target_cbm TYPE decimal(15, 4) USING target_cbm::decimal(15, 4),
        ALTER COLUMN grand_total_cbm TYPE decimal(15, 4) USING grand_total_cbm::decimal(15, 4);
      ALTER TABLE marking_codes
        ALTER COLUMN total_cbm TYPE decimal(15, 4) USING total_cbm::decimal(15, 4);
      ALTER TABLE marking_code_details
        ALTER COLUMN total_cbm TYPE decimal(15, 4) USING total_cbm::decimal(15, 4);
    `)
  }
}
