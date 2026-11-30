import Inbound from '#models/inbound'
import InboundItem from '#models/inbound_item'
import StockUnit from '#models/stock_unit'
import InboundPolicy from '#policies/inbound_policy'
import { StockUnitStatus } from '#types/enum.type'
import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import * as XLSX from 'xlsx'

export default class InboundController {
  async index({ inertia, bouncer }: HttpContext) {
    await bouncer.with(InboundPolicy).authorize('view')

    return inertia.render('inbound/index', {})
  }

  async monitorStockUnits({ params, request, inertia, bouncer }: HttpContext) {
    await bouncer.with(InboundPolicy).authorize('view')

    const inboundItem = await InboundItem.query()
      .where('id', params.itemId)
      .preload('inbound', (inboundQuery) => inboundQuery.preload('warehouse'))
      .preload('purchaseDetail', (detailQuery) => {
        detailQuery.preload('purchase').preload('product', (productQuery) => {
          productQuery.preload('unit')
        })
      })
      .firstOrFail()

    const page = Math.max(1, Number(request.input('page', 1)) || 1)
    const requestedLimit = Number(request.input('limit', 20))
    const limit = [10, 20, 50, 100].includes(requestedLimit) ? requestedLimit : 20
    const rawPieceFrom = Number(request.input('pieceFrom'))
    const rawPieceTo = Number(request.input('pieceTo'))
    const pieceFrom = Number.isInteger(rawPieceFrom) && rawPieceFrom > 0 ? rawPieceFrom : undefined
    const pieceTo = Number.isInteger(rawPieceTo) && rawPieceTo > 0 ? rawPieceTo : undefined
    const requestedStatus = String(request.input('status', ''))
    const status = Object.values(StockUnitStatus).includes(requestedStatus as StockUnitStatus)
      ? (requestedStatus as StockUnitStatus)
      : undefined

    const query = StockUnit.query()
      .where('inboundItemId', inboundItem.id)
      .preload('warehouse')
      .preload('location', (locationQuery) => locationQuery.preload('zone'))
      .preload('storer')
      .preload('bundle')
      .preload('outboundUnit', (unitQuery) => {
        unitQuery.preload('outboundItem', (itemQuery) => {
          itemQuery.preload('outbound', (outboundQuery) => {
            outboundQuery.preload('destinationWarehouse')
          })
        })
      })
      .orderBy('pieceNo', 'asc')

    if (pieceFrom !== undefined) {
      query.where('pieceNo', '>=', pieceFrom)
    }

    if (pieceTo !== undefined) {
      query.where('pieceNo', '<=', pieceTo)
    }

    if (status) {
      query.where('status', status)
    }

    const data = await query.paginate(page, limit)
    const countRows = await StockUnit.query()
      .where('inboundItemId', inboundItem.id)
      .select('status')
      .count('*', 'total')
      .groupBy('status')

    const summary = Object.fromEntries(
      Object.values(StockUnitStatus).map((unitStatus) => [unitStatus, 0])
    ) as Record<StockUnitStatus, number>

    for (const row of countRows) {
      summary[row.status] = Number(row.$extras.total)
    }

    return inertia.render('inbound/stock-units', {
      inboundItem: inboundItem.serialize(),
      data,
      filter: {
        pieceFrom,
        pieceTo,
        status,
        limit,
      },
      summary: {
        ...summary,
        total: Object.values(summary).reduce((total, count) => total + count, 0),
      },
    })
  }

  async getExcel({ request, response, bouncer }: HttpContext) {
    await bouncer.with(InboundPolicy).authorize('export')

    const inboundNumber = request.input('inboundNumber')
    const purchaseNumber = request.input('purchaseNumber')
    const productName = request.input('productName')
    const sourceId = request.input('sourceId')
    const sourceType = request.input('sourceType')
    const purchaseDetailId = request.input('purchaseDetailId')
    const warehouseId = request.input('warehouseId')
    const dateFrom = request.input('dateFrom')
    const dateTo = request.input('dateTo')

    const query = Inbound.query()
      .preload('warehouse')
      .preload('receiver')
      .preload('items', (itemQuery) => {
        itemQuery.preload('purchaseDetail', (detailQuery) => {
          detailQuery.preload('purchase').preload('product', (productQuery) => {
            productQuery.preload('unit')
          })
        })
      })
      .orderBy('receivedAt', 'desc')

    if (inboundNumber) {
      query.whereILike('inboundNumber', `%${inboundNumber}%`)
    }

    if (sourceId) {
      query.where('sourceId', sourceId)
    }

    if (sourceType) {
      query.where('sourceType', sourceType)
    }

    if (warehouseId) {
      query.where('warehouseId', warehouseId)
    }

    if (purchaseDetailId) {
      query.whereHas('items', (itemQuery) => {
        itemQuery.where('purchaseDetailId', purchaseDetailId)
      })
    }

    if (purchaseNumber) {
      query.whereHas('items', (itemQuery) => {
        itemQuery.whereHas('purchaseDetail', (detailQuery) => {
          detailQuery.whereHas('purchase', (purchaseQuery) => {
            purchaseQuery.whereILike('purchase_number', `%${purchaseNumber}%`)
          })
        })
      })
    }

    if (productName) {
      query.whereHas('items', (itemQuery) => {
        itemQuery.whereHas('purchaseDetail', (detailQuery) => {
          detailQuery.whereHas('product', (productQuery) => {
            productQuery.whereILike('name', `%${productName}%`)
          })
        })
      })
    }

    if (dateFrom) {
      const receivedFrom = DateTime.fromISO(dateFrom).startOf('day').toSQL()
      if (receivedFrom) {
        query.where('receivedAt', '>=', receivedFrom)
      }
    }

    if (dateTo) {
      const receivedTo = DateTime.fromISO(dateTo).endOf('day').toSQL()
      if (receivedTo) {
        query.where('receivedAt', '<=', receivedTo)
      }
    }

    const inbounds = await query

    const summaryAoa: Array<Array<string | number>> = [
      ['Inbound Summary'],
      ['Tanggal Export', DateTime.now().toFormat('dd LLL yyyy HH:mm')],
      [''],
      [
        'Nomor Inbound',
        'Tanggal Terima',
        'Gudang',
        'Penerima',
        'Sumber',
        'Referensi Sumber',
        'Jumlah Item',
        'Total Qty',
        'Catatan',
      ],
    ]

    const detailAoa: Array<Array<string | number>> = [
      ['Inbound Details'],
      ['Tanggal Export', DateTime.now().toFormat('dd LLL yyyy HH:mm')],
      [''],
      [
        'Nomor Inbound',
        'Purchase Detail',
        'Kode Barang',
        'Produk',
        'Expected Qty',
        'Received Qty',
        'Catatan',
      ],
    ]

    for (const inbound of inbounds) {
      const totalQty = (inbound.items ?? []).reduce(
        (total, item) => total + Number(item.receivedQty ?? 0),
        0
      )

      summaryAoa.push([
        inbound.inboundNumber,
        inbound.receivedAt.toFormat('dd LLL yyyy HH:mm'),
        inbound.warehouse?.name ?? '',
        inbound.receiver?.fullName ?? inbound.receiver?.username ?? '',
        inbound.sourceType ?? '',
        inbound.sourceId ?? '',
        inbound.items?.length ?? 0,
        totalQty,
        inbound.notes ?? '',
      ])

      for (const item of inbound.items ?? []) {
        const detail = item.purchaseDetail
        detailAoa.push([
          inbound.inboundNumber,
          detail ? `${detail.purchase?.purchaseNumber ?? ''}/${detail.purchaseDetailNumber}` : '',
          detail?.code ?? '',
          detail?.product?.name ?? '',
          Number(item.expectedQty ?? 0),
          Number(item.receivedQty ?? 0),
          item.notes ?? '',
        ])
      }
    }

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryAoa), 'Summary')
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(detailAoa), 'Details')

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
      `attachment; filename=inbound_${DateTime.now().toFormat('yyyyLLdd_HHmm')}.xlsx`
    )

    return response.send(buffer)
  }
}
