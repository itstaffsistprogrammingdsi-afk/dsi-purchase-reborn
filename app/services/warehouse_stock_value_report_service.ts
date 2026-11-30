import { WarehouseType } from '#types/enum.type'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'

export type WarehouseStockValueFilter = {
  warehouseId?: string
}

export type WarehouseStockValueProductRow = {
  warehouseId: string
  warehouseName: string
  warehouseCode?: string | null
  warehouseType: WarehouseType
  productId: string
  productName: string
  productCode?: string | null
  quantity: number
  unitPrice: number
  stockValue: number
  priceSource: 'basePrice' | 'branchPickupPrice'
}

export type WarehouseStockValueWarehouseRow = {
  warehouseId: string
  warehouseName: string
  warehouseCode?: string | null
  warehouseType: WarehouseType
  totalProducts: number
  totalQuantity: number
  totalStockValue: number
  items: WarehouseStockValueProductRow[]
}

export type WarehouseStockValueSummary = {
  totalWarehouses: number
  totalProducts: number
  totalQuantity: number
  totalStockValue: number
}

export type WarehouseStockValueReport = {
  filter: WarehouseStockValueFilter
  rows: WarehouseStockValueWarehouseRow[]
  summary: WarehouseStockValueSummary
}

export type BranchMonthlySpendingFilter = {
  year: number
  warehouseId?: string
}

export type BranchMonthlySpendingMonthTotal = {
  month: number
  label: string
  totalAmount: number
}

export type BranchMonthlySpendingRow = {
  warehouseId: string
  warehouseName: string
  warehouseCode?: string | null
  monthlyAmounts: number[]
  totalAmount: number
}

export type BranchMonthlySpendingSummary = {
  year: number
  totalBranches: number
  totalOutboundRecords: number
  grandTotalAmount: number
}

export type BranchMonthlySpendingReport = {
  filter: BranchMonthlySpendingFilter
  rows: BranchMonthlySpendingRow[]
  monthlyTotals: BranchMonthlySpendingMonthTotal[]
  summary: BranchMonthlySpendingSummary
}

type DbRow = {
  warehouse_id: string
  warehouse_name: string
  warehouse_code?: string | null
  warehouse_type: WarehouseType
  product_id: string
  product_name: string
  product_code?: string | null
  quantity: string | number
  unit_price: string | number
  stock_value: string | number
  price_source: 'basePrice' | 'branchPickupPrice'
}

type BranchMonthlySpendingDbRow = {
  outbound_id: string
  warehouse_id: string
  warehouse_name: string
  warehouse_code?: string | null
  shipped_month: number
  total_amount: string | number
}

export class WarehouseStockValueReportService {
  static async getReport(filter: WarehouseStockValueFilter): Promise<WarehouseStockValueReport> {
    const rows = await this.getRows(filter)
    const warehouseMap = new Map<string, WarehouseStockValueWarehouseRow>()

    for (const row of rows) {
      const existing = warehouseMap.get(row.warehouseId)

      if (existing) {
        existing.items.push(row)
        existing.totalProducts += 1
        existing.totalQuantity += row.quantity
        existing.totalStockValue += row.stockValue
        continue
      }

      warehouseMap.set(row.warehouseId, {
        warehouseId: row.warehouseId,
        warehouseName: row.warehouseName,
        warehouseCode: row.warehouseCode,
        warehouseType: row.warehouseType,
        totalProducts: 1,
        totalQuantity: row.quantity,
        totalStockValue: row.stockValue,
        items: [row],
      })
    }

    const groupedRows = Array.from(warehouseMap.values()).sort(
      (a, b) => b.totalStockValue - a.totalStockValue
    )

    const summary = groupedRows.reduce<WarehouseStockValueSummary>(
      (acc, warehouse) => {
        acc.totalWarehouses += 1
        acc.totalProducts += warehouse.totalProducts
        acc.totalQuantity += warehouse.totalQuantity
        acc.totalStockValue += warehouse.totalStockValue
        return acc
      },
      {
        totalWarehouses: 0,
        totalProducts: 0,
        totalQuantity: 0,
        totalStockValue: 0,
      }
    )

    return {
      filter,
      rows: groupedRows,
      summary,
    }
  }

  private static async getRows(
    filter: WarehouseStockValueFilter
  ): Promise<WarehouseStockValueProductRow[]> {
    const query = db
      .from('stocks as s')
      .innerJoin('warehouses as w', 'w.id', 's.warehouse_id')
      .innerJoin('products as p', 'p.id', 's.product_id')
      .whereRaw('CAST(s.quantity AS NUMERIC) > 0')
      .select([
        's.warehouse_id',
        'w.name as warehouse_name',
        'w.code as warehouse_code',
        'w.type as warehouse_type',
        's.product_id',
        'p.name as product_name',
        'p.code as product_code',
        db.raw('SUM(CAST(s.quantity AS NUMERIC)) as quantity'),
        db.raw(
          `CASE
          WHEN w.type = ? THEN COALESCE(p.branch_pickup_price, 0)
          ELSE COALESCE(p.base_price, 0)
        END as unit_price`,
          [WarehouseType.branch]
        ),
        db.raw(
          `SUM(CAST(s.quantity AS NUMERIC)) * CASE
          WHEN w.type = ? THEN COALESCE(p.branch_pickup_price, 0)
          ELSE COALESCE(p.base_price, 0)
        END as stock_value`,
          [WarehouseType.branch]
        ),
        db.raw(
          `CASE
          WHEN w.type = ? THEN 'branchPickupPrice'
          ELSE 'basePrice'
        END as price_source`,
          [WarehouseType.branch]
        ),
      ])
      .groupBy([
        's.warehouse_id',
        'w.name',
        'w.code',
        'w.type',
        's.product_id',
        'p.name',
        'p.code',
        'p.base_price',
        'p.branch_pickup_price',
      ])
      .orderBy('w.name', 'asc')
      .orderBy('p.name', 'asc')

    if (filter.warehouseId) {
      query.where('s.warehouse_id', filter.warehouseId)
    }

    const data = (await query) as DbRow[]

    return data.map((row) => ({
      warehouseId: row.warehouse_id,
      warehouseName: row.warehouse_name,
      warehouseCode: row.warehouse_code,
      warehouseType: row.warehouse_type,
      productId: row.product_id,
      productName: row.product_name,
      productCode: row.product_code,
      quantity: Number(row.quantity),
      unitPrice: Number(row.unit_price),
      stockValue: Number(row.stock_value),
      priceSource: row.price_source,
    }))
  }

  static async getBranchMonthlySpendingReport(
    input: Partial<BranchMonthlySpendingFilter>
  ): Promise<BranchMonthlySpendingReport> {
    const year = input.year ?? DateTime.now().year
    const filter: BranchMonthlySpendingFilter = {
      year,
      warehouseId: input.warehouseId,
    }

    const rows = await this.getBranchMonthlySpendingRows(filter)
    const monthlyTotals = Array.from({ length: 12 }, (_, index) => ({
      month: index + 1,
      label: DateTime.fromObject({ month: index + 1 }).toFormat('LLL'),
      totalAmount: 0,
    }))
    const outboundIds = new Set<string>()
    const warehouseMap = new Map<string, BranchMonthlySpendingRow>()

    for (const row of rows) {
      const allocatedAmount = Number(row.total_amount)
      outboundIds.add(row.outbound_id)
      monthlyTotals[row.shipped_month - 1].totalAmount += allocatedAmount

      const existing = warehouseMap.get(row.warehouse_id)
      if (existing) {
        existing.monthlyAmounts[row.shipped_month - 1] += allocatedAmount
        existing.totalAmount += allocatedAmount
        continue
      }

      const monthlyAmounts = Array.from({ length: 12 }, () => 0)
      monthlyAmounts[row.shipped_month - 1] = allocatedAmount

      warehouseMap.set(row.warehouse_id, {
        warehouseId: row.warehouse_id,
        warehouseName: row.warehouse_name,
        warehouseCode: row.warehouse_code,
        monthlyAmounts,
        totalAmount: allocatedAmount,
      })
    }

    const groupedRows = Array.from(warehouseMap.values()).sort(
      (a, b) => b.totalAmount - a.totalAmount
    )
    const grandTotalAmount = monthlyTotals.reduce((total, item) => total + item.totalAmount, 0)

    return {
      filter,
      rows: groupedRows,
      monthlyTotals,
      summary: {
        year,
        totalBranches: groupedRows.length,
        totalOutboundRecords: outboundIds.size,
        grandTotalAmount,
      },
    }
  }

  private static async getBranchMonthlySpendingRows(filter: BranchMonthlySpendingFilter) {
    const startDate =
      DateTime.fromObject({ year: filter.year, month: 1, day: 1 }).toISODate() ??
      `${filter.year}-01-01`
    const endDate =
      DateTime.fromObject({ year: filter.year, month: 12, day: 31 }).toISODate() ??
      `${filter.year}-12-31`

    const query = db
      .from('outbounds as o')
      .innerJoin('outbound_items as oi', 'oi.outbound_id', 'o.id')
      .innerJoin('products as p', 'p.id', 'oi.product_id')
      .innerJoin('warehouses as w', 'w.id', 'o.destination_warehouse_id')
      .where('w.type', WarehouseType.branch)
      .where('o.status', 'submitted')
      .whereNotNull('o.shipped_at')
      .whereBetween('o.shipped_at', [startDate, endDate])
      .select('o.id as outbound_id')
      .select('w.id as warehouse_id')
      .select('w.name as warehouse_name')
      .select('w.code as warehouse_code')
      .select(db.raw('EXTRACT(MONTH FROM o.shipped_at)::int as shipped_month'))
      .select(
        db.raw(`SUM(
          CAST(oi.shipped_qty AS NUMERIC) * COALESCE(p.branch_pickup_price, p.base_price, 0)
        ) as total_amount`)
      )
      .groupBy('o.id', 'w.id', 'w.name', 'w.code')
      .groupByRaw('EXTRACT(MONTH FROM o.shipped_at)')
      .orderBy('w.name', 'asc')
      .orderBy(db.raw('EXTRACT(MONTH FROM o.shipped_at)'), 'asc')

    if (filter.warehouseId) {
      query.where('w.id', filter.warehouseId)
    }

    return (await query) as BranchMonthlySpendingDbRow[]
  }
}
