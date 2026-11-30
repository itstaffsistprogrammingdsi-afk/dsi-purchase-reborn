import Outbound from '#models/outbound'
import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import * as XLSX from 'xlsx'

export default class OutboundController {
  async index({ inertia }: HttpContext) {
    return inertia.render('outbound/index', {})
  }

  async getExcel({ request, response }: HttpContext) {
    const status = request.input('status')
    const destinationWarehouseId = request.input('destinationWarehouseId')
    const purchaseRequestId = request.input('purchaseRequestId')

    const query = Outbound.query()
      .preload('sourceWarehouse')
      .preload('destinationWarehouse')
      .preload('purchaseRequest')
      .preload('shipper')
      .preload('items', (itemQuery) => {
        itemQuery
          .preload('product')
          .preload('purchaseRequestItem')
          .preload('units', (unitQuery) => {
            unitQuery.preload('location')
          })
      })
      .orderBy('createdAt', 'desc')

    if (status) {
      query.where('status', status)
    }

    if (destinationWarehouseId) {
      query.where('destinationWarehouseId', destinationWarehouseId)
    }

    if (purchaseRequestId) {
      query.where('purchaseRequestId', purchaseRequestId)
    }

    const outbounds = await query

    const summaryAoa: Array<Array<string | number>> = [
      ['Outbound Summary'],
      ['Tanggal Export', DateTime.now().toFormat('dd LLL yyyy HH:mm')],
      [''],
      [
        'Nomor Outbound',
        'Tanggal',
        'Gudang Asal',
        'Gudang Tujuan',
        'Nomor PR',
        'Status',
        'Jumlah Item',
        'Total Qty Scan',
        'Dikirim Oleh',
        'Dikirim Pada',
        'Catatan',
      ],
    ]

    const detailAoa: Array<Array<string | number>> = [
      ['Outbound Details'],
      ['Tanggal Export', DateTime.now().toFormat('dd LLL yyyy HH:mm')],
      [''],
      [
        'Nomor Outbound',
        'Produk',
        'Requested Qty',
        'Planned Qty',
        'Shipped Qty',
        'Alasan Variance',
        'QR',
        'Lokasi Asal',
        'PR Item Ref',
      ],
    ]

    for (const outbound of outbounds) {
      const totalQty = (outbound.items ?? []).reduce(
        (total, item) => total + (item.units?.length ?? Number(item.shippedQty ?? 0)),
        0
      )

      summaryAoa.push([
        outbound.outboundNumber,
        outbound.createdAt.toFormat('dd LLL yyyy HH:mm'),
        outbound.sourceWarehouse?.name ?? '',
        outbound.destinationWarehouse?.name ?? '',
        outbound.purchaseRequest?.requestNumber ?? '',
        outbound.status ?? '',
        outbound.items?.length ?? 0,
        totalQty,
        outbound.shipper?.fullName ?? outbound.shipper?.username ?? '',
        outbound.shippedAt ? outbound.shippedAt.toFormat('dd LLL yyyy HH:mm') : '',
        outbound.notes ?? '',
      ])

      for (const item of outbound.items ?? []) {
        if ((item.units?.length ?? 0) > 0) {
          for (const unit of item.units ?? []) {
            detailAoa.push([
              outbound.outboundNumber,
              item.product?.name ?? '',
              Number(item.requestedQtySnapshot ?? 0),
              Number(item.plannedQty ?? 0),
              Number(item.shippedQty ?? 0),
              item.varianceReason ?? '',
              unit.qrValue ?? '',
              unit.location?.code ?? '',
              item.purchaseRequestItemId ?? '',
            ])
          }
          continue
        }

        detailAoa.push([
          outbound.outboundNumber,
          item.product?.name ?? '',
          Number(item.requestedQtySnapshot ?? 0),
          Number(item.plannedQty ?? 0),
          Number(item.shippedQty ?? 0),
          item.varianceReason ?? '',
          '',
          '',
          item.purchaseRequestItemId ?? '',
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
      `attachment; filename=outbound_${DateTime.now().toFormat('yyyyLLdd_HHmm')}.xlsx`
    )

    return response.send(buffer)
  }
}
