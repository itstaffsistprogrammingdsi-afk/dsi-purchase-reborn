import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'performance_indexes'

  async up() {
    await this.schema.raw('CREATE EXTENSION IF NOT EXISTS pg_trgm')

    // stock_movements (largest append-only table): reference lookups + time-ordered scans
    await this.schema.raw(
      'CREATE INDEX IF NOT EXISTS idx_stock_movements_ref ON stock_movements (reference_type, reference_id)'
    )
    await this.schema.raw(
      'CREATE INDEX IF NOT EXISTS idx_stock_movements_created_at ON stock_movements (created_at DESC)'
    )
    await this.schema.raw(
      'CREATE INDEX IF NOT EXISTS idx_stock_movements_warehouse_type ON stock_movements (warehouse_id, movement_type)'
    )

    // purchase_detail_movements: latest-location correlated subqueries
    await this.schema.raw(
      'CREATE INDEX IF NOT EXISTS idx_pdm_detail_date ON purchase_detail_movements (purchase_detail_id, "date" DESC, created_at DESC)'
    )

    // purchase_request_items: fulfillment FK filter
    await this.schema.raw(
      'CREATE INDEX IF NOT EXISTS idx_pri_fullfilled_by ON purchase_request_items (fullfilled_by_purchase_detail_id)'
    )

    // products: FK joins + exact/prefix search + trigram ILIKE
    await this.schema.raw(
      'CREATE INDEX IF NOT EXISTS idx_products_category ON products (category_id)'
    )
    await this.schema.raw('CREATE INDEX IF NOT EXISTS idx_products_type ON products (type_id)')
    await this.schema.raw('CREATE INDEX IF NOT EXISTS idx_products_unit ON products (unit_id)')
    await this.schema.raw(
      'CREATE INDEX IF NOT EXISTS idx_products_code_trgm ON products USING gin (code gin_trgm_ops)'
    )
    await this.schema.raw(
      'CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON products USING gin (name gin_trgm_ops)'
    )

    // stocks: warehouse-level aggregation (PK leads with product_id, so these are unusable alone)
    await this.schema.raw(
      'CREATE INDEX IF NOT EXISTS idx_stocks_warehouse ON stocks (warehouse_id)'
    )
    await this.schema.raw(
      'CREATE INDEX IF NOT EXISTS idx_stocks_location ON stocks (warehouse_location_id)'
    )

    // list/report ordering + range scans
    await this.schema.raw(
      'CREATE INDEX IF NOT EXISTS idx_inbounds_received_at ON inbounds (received_at DESC)'
    )
    await this.schema.raw(
      'CREATE INDEX IF NOT EXISTS idx_outbounds_shipped_at ON outbounds (shipped_at DESC)'
    )
    await this.schema.raw(
      'CREATE INDEX IF NOT EXISTS idx_supplier_purchases_created_at ON supplier_purchases (created_at DESC)'
    )
    await this.schema.raw(
      'CREATE INDEX IF NOT EXISTS idx_purchases_created_at ON purchases (created_at DESC)'
    )

    // images primary lookup by owner_id (existing composite leads with owner_type)
    await this.schema.raw(
      'CREATE INDEX IF NOT EXISTS idx_images_owner_primary ON images (owner_id, is_primary)'
    )

    // marking_code_details lookup by purchase_detail_id (existing composite leads with marking_code_id)
    await this.schema.raw(
      'CREATE INDEX IF NOT EXISTS idx_mcd_purchase_detail ON marking_code_details (purchase_detail_id)'
    )
  }

  async down() {
    const drops = [
      'idx_mcd_purchase_detail',
      'idx_images_owner_primary',
      'idx_purchases_created_at',
      'idx_supplier_purchases_created_at',
      'idx_outbounds_shipped_at',
      'idx_inbounds_received_at',
      'idx_stocks_location',
      'idx_stocks_warehouse',
      'idx_products_name_trgm',
      'idx_products_code_trgm',
      'idx_products_unit',
      'idx_products_type',
      'idx_products_category',
      'idx_pri_fullfilled_by',
      'idx_pdm_detail_date',
      'idx_stock_movements_warehouse_type',
      'idx_stock_movements_created_at',
      'idx_stock_movements_ref',
    ]
    for (const name of drops) {
      await this.schema.raw(`DROP INDEX IF EXISTS ${name}`)
    }
  }
}
