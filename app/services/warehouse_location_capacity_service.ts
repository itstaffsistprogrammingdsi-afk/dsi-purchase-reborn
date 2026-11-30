import { StockUnitStatus } from '#types/enum.type'
import db from '@adonisjs/lucid/services/db'

export type LocationDimensions = {
  id: string
  lengthCm?: number | null
  widthCm?: number | null
  heightCm?: number | null
}

type StockMetricRow = {
  warehouse_location_id: string
  total_quantity: string | number
  used_cbm: string | number
  unmeasured_quantity: string | number
}

type UnitMetricRow = {
  warehouse_location_id: string
  total_items: string | number
}

export type WarehouseLocationCapacityMetrics = {
  capacityCbm: number
  usedCbm: number
  availableCbm: number
  overCapacityCbm: number
  utilizationPercentage: number
  totalQuantity: number
  totalItem: number
  unmeasuredQuantity: number
}

export class WarehouseLocationCapacityService {
  static calculateCapacity(location: LocationDimensions) {
    const length = Number(location.lengthCm ?? 0)
    const width = Number(location.widthCm ?? 0)
    const height = Number(location.heightCm ?? 0)

    if (length <= 0 || width <= 0 || height <= 0) return 0
    return Number(((length * width * height) / 1_000_000).toFixed(6))
  }

  static async enrich<T extends LocationDimensions>(locations: T[]) {
    if (locations.length === 0) {
      return [] as Array<T & WarehouseLocationCapacityMetrics>
    }

    const locationIds = locations.map((location) => location.id)
    const [unitRows, stockRows] = await Promise.all([
      db
        .from('stock_units')
        .whereIn('warehouse_location_id', locationIds)
        .where('status', StockUnitStatus.stored)
        .select('warehouse_location_id')
        .count('* as total_items')
        .groupBy('warehouse_location_id') as Promise<UnitMetricRow[]>,
      db
        .from('stocks as stock')
        .leftJoin('products as product', 'product.id', 'stock.product_id')
        .whereIn('stock.warehouse_location_id', locationIds)
        .select('stock.warehouse_location_id')
        .select(
          db.raw('COALESCE(SUM(CAST(stock.quantity AS NUMERIC)), 0) as total_quantity'),
          db.raw(`
            COALESCE(SUM(
              CASE
                WHEN COALESCE(product.cbm_per_unit, 0) > 0
                THEN CAST(stock.quantity AS NUMERIC) * product.cbm_per_unit
                ELSE 0
              END
            ), 0) as used_cbm
          `),
          db.raw(`
            COALESCE(SUM(
              CASE
                WHEN COALESCE(product.cbm_per_unit, 0) <= 0
                THEN CAST(stock.quantity AS NUMERIC)
                ELSE 0
              END
            ), 0) as unmeasured_quantity
          `)
        )
        .groupBy('stock.warehouse_location_id') as Promise<StockMetricRow[]>,
    ])

    const unitMap = new Map(unitRows.map((row) => [row.warehouse_location_id, row]))
    const stockMap = new Map(stockRows.map((row) => [row.warehouse_location_id, row]))

    return locations.map((location) => {
      const capacityCbm = this.calculateCapacity(location)
      const unitMetric = unitMap.get(location.id)
      const stockMetric = stockMap.get(location.id)
      const usedCbm = Number(Number(stockMetric?.used_cbm ?? 0).toFixed(6))
      const availableCbm = Number(Math.max(capacityCbm - usedCbm, 0).toFixed(6))
      const overCapacityCbm =
        capacityCbm > 0 ? Number(Math.max(usedCbm - capacityCbm, 0).toFixed(6)) : 0
      const utilizationPercentage =
        capacityCbm > 0 ? Number(((usedCbm / capacityCbm) * 100).toFixed(2)) : 0

      return {
        ...location,
        capacityCbm,
        usedCbm,
        availableCbm,
        overCapacityCbm,
        utilizationPercentage,
        totalQuantity: Number(stockMetric?.total_quantity ?? 0),
        totalItem: Number(unitMetric?.total_items ?? 0),
        unmeasuredQuantity: Number(stockMetric?.unmeasured_quantity ?? 0),
      }
    })
  }
}
