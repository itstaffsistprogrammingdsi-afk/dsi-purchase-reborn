import StockMovement from '#models/stock_movement'
import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import * as XLSX from 'xlsx'

type StockMovementFilters = {
  productId?: string
  warehouseId?: string
  movementType?: string
  referenceType?: string
  dateFrom?: string
  dateTo?: string
}

export default class StockMovementsController {
  async index({ inertia, request }: HttpContext) {
    const page = request.input('page', 1)
    const limit = request.input('limit', 15)
    const filters = request.only([
      'productId',
      'warehouseId',
      'movementType',
      'referenceType',
      'dateFrom',
      'dateTo',
    ]) as StockMovementFilters

    const query = StockMovement.query()
      .preload('product')
      .preload('warehouse')
      .preload('fromLocation', (locationQuery) => locationQuery.preload('zone'))
      .preload('toLocation', (locationQuery) => locationQuery.preload('zone'))
      .preload('creator')
      .orderBy('createdAt', 'desc')

    this.applyFilters(query, filters)

    const data = await query.paginate(page, limit)
    const summary = await this.getSummary(filters)

    return inertia.render('stock-movements/index', {
      data,
      filter: filters,
      summary,
    })
  }

  async getExcel({ request, response }: HttpContext) {
    const filters = request.only([
      'productId',
      'warehouseId',
      'movementType',
      'referenceType',
      'dateFrom',
      'dateTo',
    ]) as StockMovementFilters

    const query = StockMovement.query()
      .preload('product')
      .preload('warehouse')
      .preload('fromLocation', (locationQuery) => locationQuery.preload('zone'))
      .preload('toLocation', (locationQuery) => locationQuery.preload('zone'))
      .preload('creator')
      .orderBy('createdAt', 'desc')

    this.applyFilters(query, filters)

    const movements = await query

    const aoa: Array<Array<string | number>> = [
      ['Stock Movement Report'],
      ['Tanggal Export', DateTime.now().toFormat('dd LLL yyyy HH:mm')],
      [''],
      [
        'Waktu',
        'Produk',
        'Kode Produk',
        'Gudang',
        'Movement',
        'Qty',
        'Zona Asal',
        'Lokasi Asal',
        'Zona Tujuan',
        'Lokasi Tujuan',
        'Tipe Referensi',
        'ID Referensi',
        'Dibuat Oleh',
      ],
    ]

    for (const movement of movements) {
      aoa.push([
        movement.createdAt.toFormat('dd LLL yyyy HH:mm'),
        movement.product?.name ?? '',
        movement.product?.code ?? '',
        movement.warehouse?.name ?? '',
        movement.movementType,
        Number(movement.quantity),
        movement.fromLocation?.zone?.code || movement.fromLocation?.zone?.name || '',
        movement.fromLocation?.code ?? '',
        movement.toLocation?.zone?.code || movement.toLocation?.zone?.name || '',
        movement.toLocation?.code ?? '',
        movement.referenceType ?? '',
        movement.referenceId ?? '',
        movement.creator?.fullName || movement.creator?.username || '',
      ])
    }

    const ws = XLSX.utils.aoa_to_sheet(aoa)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Stock Movements')

    const buffer = XLSX.write(wb, {
      type: 'buffer',
      bookType: 'xlsx',
    })

    response.header(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )
    response.header(
      'Content-Disposition',
      `attachment; filename=stock_movements_${DateTime.now().toFormat('yyyyLLdd_HHmm')}.xlsx`
    )

    return response.send(buffer)
  }

  private applyFilters(
    query: ReturnType<typeof StockMovement.query>,
    filters: StockMovementFilters
  ) {
    if (filters.productId) {
      query.where('productId', filters.productId)
    }

    if (filters.warehouseId) {
      query.where('warehouseId', filters.warehouseId)
    }

    if (filters.movementType) {
      query.where('movementType', filters.movementType)
    }

    if (filters.referenceType) {
      query.where('referenceType', filters.referenceType)
    }

    if (filters.dateFrom) {
      const dateFrom = DateTime.fromISO(filters.dateFrom).startOf('day').toSQL()
      if (dateFrom) {
        query.where('createdAt', '>=', dateFrom)
      }
    }

    if (filters.dateTo) {
      const dateTo = DateTime.fromISO(filters.dateTo).endOf('day').toSQL()
      if (dateTo) {
        query.where('createdAt', '<=', dateTo)
      }
    }
  }

  private async getSummary(filters: StockMovementFilters) {
    const query = StockMovement.query()
    this.applyFilters(query, filters)

    const rows = await query
      .select('movementType')
      .count('* as total')
      .sum('quantity as quantity')
      .groupBy('movementType')

    const summary = {
      totalMovements: 0,
      totalQuantity: 0,
      purchaseIn: 0,
      transferIn: 0,
      transferOut: 0,
      adjustment: 0,
    }

    for (const r of rows) {
      const row = r.serialize()
      const total = Number(r.$extras?.total ?? 0)
      const quantity = Number(row.quantity ?? 0)

      summary.totalMovements += total

      if (row.movementType === 'purchase_in') {
        summary.purchaseIn = quantity
        summary.totalQuantity += quantity
      }
      if (row.movementType === 'transfer_in') {
        summary.transferIn = quantity
        summary.totalQuantity += quantity
      }
      if (row.movementType === 'transfer_out') {
        summary.transferOut = quantity
        summary.totalQuantity -= quantity
      }
      if (row.movementType === 'adjustment') {
        summary.adjustment = quantity
        summary.totalQuantity += quantity
      }
    }

    return summary
  }
}
