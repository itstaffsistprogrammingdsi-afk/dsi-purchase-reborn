import env from '#start/env'
import { StockUnitStatus } from '#types/enum.type'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'

export type ExpiringGoodsFilter = {
  warehouseId?: string
}

export type ExpiringGoodsSeverity = 'expired' | 'warning'

export type ExpiringGoodsRow = {
  warehouseId: string
  warehouseName: string
  warehouseCode?: string | null
  productId: string
  productName: string
  productCode?: string | null
  expiredDate: string
  totalQty: number
  storedQty: number
  allocatedQty: number
  daysUntilExpiry: number
  severity: ExpiringGoodsSeverity
}

export type ExpiringGoodsSummary = {
  generatedAt: string
  warningMonths: number
  thresholdDate: string
  totalQty: number
  expiredQty: number
  warningQty: number
  affectedWarehouses: number
  affectedProducts: number
}

export type ExpiringGoodsNotification = {
  severity: ExpiringGoodsSeverity | 'safe'
  title: string
  message: string
}

export type ExpiringGoodsReport = {
  filter: ExpiringGoodsFilter
  rows: ExpiringGoodsRow[]
  summary: ExpiringGoodsSummary
  notification: ExpiringGoodsNotification
}

type DbRow = {
  warehouse_id: string
  warehouse_name: string
  warehouse_code?: string | null
  product_id: string
  product_name: string
  product_code?: string | null
  expired_date: Date
  total_qty: string | number
  stored_qty: string | number
  allocated_qty: string | number
}

export class ExpiringGoodsReportService {
  static async getReport(filter: ExpiringGoodsFilter): Promise<ExpiringGoodsReport> {
    const warningMonths = env.get('EXPIRING_GOODS_WARNING_MONTHS')
    const today = DateTime.local().startOf('day')
    const thresholdDate = today.plus({ months: warningMonths })
    const rows = await this.getRows(filter, thresholdDate, today)

    const summary = rows.reduce<ExpiringGoodsSummary>(
      (acc, row) => {
        acc.totalQty += row.totalQty

        if (row.severity === 'expired') {
          acc.expiredQty += row.totalQty
        } else {
          acc.warningQty += row.totalQty
        }

        return acc
      },
      {
        generatedAt: today.toISO(),
        warningMonths,
        thresholdDate: thresholdDate.toISODate()!,
        totalQty: 0,
        expiredQty: 0,
        warningQty: 0,
        affectedWarehouses: new Set(rows.map((row) => row.warehouseId)).size,
        affectedProducts: new Set(rows.map((row) => row.productId)).size,
      }
    )

    return {
      filter,
      rows,
      summary,
      notification: this.buildNotification(summary),
    }
  }

  private static buildNotification(summary: ExpiringGoodsSummary): ExpiringGoodsNotification {
    if (summary.expiredQty > 0) {
      return {
        severity: 'expired',
        title: 'Ada barang yang sudah expired',
        message: `${summary.expiredQty} qty sudah melewati tanggal expired dan ${summary.warningQty} qty lain perlu dipantau dalam ${summary.warningMonths} bulan ke depan.`,
      }
    }

    if (summary.warningQty > 0) {
      return {
        severity: 'warning',
        title: 'Ada barang mendekati expired',
        message: `${summary.warningQty} qty akan expired dalam ${summary.warningMonths} bulan ke depan. Segera cek rotasi stok dan rencana distribusinya.`,
      }
    }

    return {
      severity: 'safe',
      title: 'Belum ada barang dalam periode warning',
      message: `Tidak ada stok aktif dengan tanggal expired sampai ${summary.thresholdDate}.`,
    }
  }

  private static async getRows(
    filter: ExpiringGoodsFilter,
    thresholdDate: DateTime,
    today: DateTime
  ): Promise<ExpiringGoodsRow[]> {
    const query = db
      .from('stock_units as su')
      .innerJoin('warehouses as w', 'w.id', 'su.warehouse_id')
      .innerJoin('products as p', 'p.id', 'su.product_id')
      .whereIn('su.status', [StockUnitStatus.stored, StockUnitStatus.allocated])
      .whereNotNull('su.expired_date')
      .where('su.expired_date', '<=', thresholdDate.toISODate()!)
      .select([
        'su.warehouse_id',
        'w.name as warehouse_name',
        'w.code as warehouse_code',
        'su.product_id',
        'p.name as product_name',
        'p.code as product_code',
        'su.expired_date',
        db.raw('COUNT(*) as total_qty'),
        db.raw('SUM(CASE WHEN su.status = ? THEN 1 ELSE 0 END) as stored_qty', [
          StockUnitStatus.stored,
        ]),
        db.raw('SUM(CASE WHEN su.status = ? THEN 1 ELSE 0 END) as allocated_qty', [
          StockUnitStatus.allocated,
        ]),
      ])
      .groupBy([
        'su.warehouse_id',
        'w.name',
        'w.code',
        'su.product_id',
        'p.name',
        'p.code',
        'su.expired_date',
      ])
      .orderBy('su.expired_date', 'asc')
      .orderBy('w.name', 'asc')
      .orderBy('p.name', 'asc')

    if (filter.warehouseId) {
      query.where('su.warehouse_id', filter.warehouseId)
    }

    const data = (await query) as DbRow[]

    // console.log(data)

    return data.map((row) => {
      const expiredAt = DateTime.fromJSDate(row.expired_date)
      const daysUntilExpiry = Math.round(expiredAt.diff(today, 'days').days)

      return {
        warehouseId: row.warehouse_id,
        warehouseName: row.warehouse_name,
        warehouseCode: row.warehouse_code,
        productId: row.product_id,
        productName: row.product_name,
        productCode: row.product_code,
        expiredDate: expiredAt.toISODate()!,
        totalQty: Number(row.total_qty),
        storedQty: Number(row.stored_qty),
        allocatedQty: Number(row.allocated_qty),
        daysUntilExpiry,
        severity: daysUntilExpiry < 0 ? 'expired' : 'warning',
      }
    })
  }
}
