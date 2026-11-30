import StorageSession from '#models/storage_session'
import StoragePolicy from '#policies/storage_policy'
import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import * as XLSX from 'xlsx'

export default class StorageController {
  async index({ inertia, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('view')

    return inertia.render('stock-storage/index', {})
  }

  async getExcel({ request, response, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('view')

    const warehouseId = request.input('warehouseId')
    const status = request.input('status')

    const query = StorageSession.query()
      .preload('warehouse')
      .preload('location')
      .preload('starter')
      .preload('submitter')
      .preload('items', (itemQuery) => {
        itemQuery
          .preload('product')
          .preload('purchaseDetail')
          .preload('stockUnit', (unitQuery) => {
            unitQuery
              .preload('storer')
              .preload('product')
              .preload('purchaseDetail')
              .preload('location')
          })
      })
      .orderBy('startedAt', 'desc')

    if (warehouseId) {
      query.where('warehouseId', warehouseId)
    }

    if (status) {
      query.where('status', status)
    }

    const sessions = await query

    const summaryAoa: Array<Array<string | number>> = [
      ['Storage Summary'],
      ['Tanggal Export', DateTime.now().toFormat('dd LLL yyyy HH:mm')],
      [''],
      [
        'Nomor Session',
        'Gudang',
        'Lokasi Tujuan',
        'Kondisi',
        'Status',
        'Dimulai Oleh',
        'Dimulai Pada',
        'Disubmit Oleh',
        'Disubmit Pada',
        'Jumlah Scan',
        'Catatan',
      ],
    ]

    const detailAoa: Array<Array<string | number>> = [
      ['Storage Details'],
      ['Tanggal Export', DateTime.now().toFormat('dd LLL yyyy HH:mm')],
      [''],
      [
        'Nomor Session',
        'QR',
        'Produk',
        'Kode Purchase Detail',
        'Gudang',
        'Lokasi',
        'Kondisi',
        'Detail Kondisi',
        'Disimpan Oleh',
        'Disimpan Pada',
      ],
    ]

    for (const session of sessions) {
      summaryAoa.push([
        session.sessionNumber,
        session.warehouse?.name ?? '',
        session.location?.code ?? '',
        session.conditionStatus ?? '',
        session.status ?? '',
        session.starter?.fullName ?? session.starter?.username ?? '',
        session.startedAt.toFormat('dd LLL yyyy HH:mm'),
        session.submitter?.fullName ?? session.submitter?.username ?? '',
        session.submittedAt ? session.submittedAt.toFormat('dd LLL yyyy HH:mm') : '',
        session.items?.length ?? 0,
        session.notes ?? '',
      ])

      for (const item of session.items ?? []) {
        detailAoa.push([
          session.sessionNumber,
          item.qrValue,
          item.product?.name ?? item.stockUnit?.product?.name ?? '',
          item.purchaseDetail?.code ?? item.stockUnit?.purchaseDetail?.code ?? '',
          session.warehouse?.name ?? '',
          session.location?.code ?? item.stockUnit?.location?.code ?? '',
          item.stockUnit?.conditionStatus ?? session.conditionStatus ?? '',
          item.stockUnit?.conditionNotes ?? item.conditionNotes ?? '',
          item.stockUnit?.storer?.fullName ?? item.stockUnit?.storer?.username ?? '',
          item.stockUnit?.storedAt ? item.stockUnit.storedAt.toFormat('dd LLL yyyy HH:mm') : '',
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
      `attachment; filename=storage_${DateTime.now().toFormat('yyyyLLdd_HHmm')}.xlsx`
    )

    return response.send(buffer)
  }
}
