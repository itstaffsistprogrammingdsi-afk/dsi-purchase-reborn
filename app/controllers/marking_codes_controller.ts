import MarkingCode from '#models/marking_code'
import MarkingCodeDetail from '#models/marking_code_detail'
import PurchaseDetail from '#models/purchase_detail'
import SupplierPurchase from '#models/supplier_purchase'
import Purchase from '#models/purchase'
import MarkingCodePolicy from '#policies/marking_code_policy'
import PdfService from '#services/pdf_service'
import { createMarkingCodeValidator } from '#validators/marking_code'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import QRCode from 'qrcode'
import { CbmService } from '#services/cbm_service'
import {
  formatMarkingCode,
  markingCodePurchaseDate,
  nextDailyMarkingCodeNumber,
  sanitizePurchaseBatch,
} from '#services/marking_code_service'

export default class MarkingCodesController {
  async index({ inertia, bouncer }: HttpContext) {
    await bouncer.with(MarkingCodePolicy).authorize('view')

    return inertia.render('marking-code/index', {})
  }

  async list({ request, bouncer }: HttpContext) {
    await bouncer.with(MarkingCodePolicy).authorize('view')

    const search = request.input('search')
    const supplierId = request.input('supplierId')
    const supplierPurchaseId = request.input('supplierPurchaseId')
    const purchaseId = request.input('purchaseId')
    const limit = Number(request.input('limit', 30))

    if (!supplierPurchaseId && !purchaseId) {
      return []
    }

    const query = MarkingCode.query()
      .preload('supplier')
      .preload('details', (detailQuery) => {
        detailQuery.preload('purchaseDetail', (purchaseDetailQuery) => {
          purchaseDetailQuery.preload('purchase').preload('product', (productQuery) => {
            productQuery.preload('unit')
          })
        })
      })
      .orderBy('createdAt', 'desc')
      .limit(limit)

    query.whereHas('details', (detailQuery) => {
      detailQuery.whereHas('purchaseDetail', (purchaseDetailQuery) => {
        purchaseDetailQuery.where((q) => {
          if (supplierPurchaseId) q.where('supplierPurchaseId', supplierPurchaseId)
          if (purchaseId) q.where('purchaseId', purchaseId)
        })
      })
    })

    if (search) {
      query.whereILike('code', `%${search}%`)
    }

    if (supplierId) {
      query.where('supplierId', supplierId)
    }

    return query
  }

  async purchaseOptions({ request, bouncer }: HttpContext) {
    await bouncer.with(MarkingCodePolicy).authorize('view')

    const search = request.input('search')
    const requestedLimit = Number(request.input('limit', 30))
    const limit = Number.isFinite(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 100) : 30
    const query = SupplierPurchase.query()
      .whereHas('details', () => {})
      .preload('supplier')
      .preload('batch')
      .orderBy('createdAt', 'desc')
      .limit(limit)

    if (search) {
      query.where((searchQuery) => {
        searchQuery
          .whereILike('internalNumber', `%${search}%`)
          .orWhereILike('supplierInvoiceNumber', `%${search}%`)
          .orWhereHas('supplier', (supplierQuery) => {
            supplierQuery.whereILike('name', `%${search}%`)
          })
      })
    }

    return query
  }

  async store({ request, auth, bouncer }: HttpContext) {
    await bouncer.with(MarkingCodePolicy).authorize('create')

    const payload = await createMarkingCodeValidator.validate(request.all())

    return db.transaction(async (trx) => {
      const purchaseDetails = await PurchaseDetail.query({ client: trx })
        .whereIn('id', payload.purchaseDetailIds)
        .preload('purchase')
        .preload('supplierPurchase', (purchaseQuery) => purchaseQuery.preload('batch'))
        .preload('product')
        .preload('supplier')

      if (purchaseDetails.length !== payload.purchaseDetailIds.length) {
        throw new Error('Beberapa detail pembelian tidak ditemukan')
      }

      const supplierIds = new Set(purchaseDetails.map((detail) => detail.supplierId))
      if (supplierIds.size !== 1) {
        throw new Error(
          'Marking code hanya bisa dibuat dari detail pembelian dengan supplier yang sama'
        )
      }

      const supplierPurchaseIds = new Set(
        purchaseDetails.map((detail) => detail.supplierPurchaseId)
      )
      if (supplierPurchaseIds.size > 1) {
        throw new Error('Marking code hanya bisa dibuat dari satu pembelian toko yang sama')
      }

      const supplierPurchase = purchaseDetails[0].supplierPurchase
      const simplePurchase = await Purchase.query({ client: trx })
        .where('id', purchaseDetails[0].purchaseId ?? '')
        .first()
      if (!supplierPurchase && !simplePurchase) {
        throw new Error('Pembelian tidak ditemukan')
      }
      if (supplierPurchase && supplierPurchase.supplierId !== purchaseDetails[0].supplierId) {
        throw new Error('Supplier detail pembelian tidak sesuai dengan pembelian toko')
      }

      const purchaseBatch = sanitizePurchaseBatch(
        supplierPurchase?.batch?.batchNumber ?? simplePurchase?.batchNumber ?? ''
      )
      if (!purchaseBatch) {
        throw new Error('Nomor batch pembelian tidak valid')
      }

      const purchaseIds = new Set(purchaseDetails.map((detail) => detail.purchaseId))
      const purchaseId = purchaseIds.size === 1 ? purchaseDetails[0].purchaseId : null
      const purchaseDate = markingCodePurchaseDate(
        supplierPurchase?.createdAt ?? simplePurchase?.createdAt ?? purchaseDetails[0].createdAt
      )
      const runningNumber = await nextDailyMarkingCodeNumber(purchaseDate, trx)
      const codeParts = {
        cityCode: payload.cityCode,
        purchaseBatch,
        prefix: 'LUMINA',
        purchaseDate: purchaseDate.toFormat('ddLLyyyy'),
        shipmentMethod: payload.shipmentMethod,
        runningNumber,
      }
      const code = formatMarkingCode({
        cityCode: payload.cityCode,
        purchaseBatch,
        purchaseDate,
        shipmentMethod: payload.shipmentMethod,
        runningNumber,
      })
      const totalCbm = CbmService.sum(purchaseDetails.map((detail) => detail.totalCbm))

      const markingCode = new MarkingCode()
      markingCode.useTransaction(trx)
      markingCode.merge({
        code,
        purchaseId,
        supplierId: purchaseDetails[0].supplierId ?? null,
        cityCode: payload.cityCode,
        purchaseBatch,
        purchaseDate,
        prefix: 'LUMINA',
        segment1: payload.cityCode,
        segment2: purchaseBatch,
        segment3: purchaseDate.toFormat('ddLLyyyy'),
        segment4: null,
        shipmentMethod: payload.shipmentMethod,
        supplierCode: '-',
        runningNumber,
        // CBM is authoritative from the selected purchase details. Do not trust a
        // client-side override, otherwise header and detail snapshots can diverge.
        totalCbm: totalCbm.toFixed(6),
        cartonQty:
          payload.cartonQty ??
          purchaseDetails.reduce((total, detail) => total + Number(detail.qty ?? 0), 0),
        codeParts,
        downloadCount: 0,
        createdBy: auth.user?.id,
      })
      await markingCode.save()

      for (const [index, detailId] of payload.purchaseDetailIds.entries()) {
        const purchaseDetail = purchaseDetails.find((detail) => detail.id === detailId)
        if (!purchaseDetail) {
          continue
        }

        const markingCodeDetail = new MarkingCodeDetail()
        markingCodeDetail.useTransaction(trx)
        markingCodeDetail.merge({
          markingCodeId: markingCode.id,
          purchaseDetailId: purchaseDetail.id,
          lineNo: index + 1,
          qty: Number(purchaseDetail.qty),
          totalCbm: Number(purchaseDetail.totalCbm ?? 0).toFixed(6),
          productId: purchaseDetail.productId,
          supplierId: purchaseDetail.supplierId,
        })
        await markingCodeDetail.save()
      }

      await markingCode.load('supplier')
      await markingCode.load('details', (detailQuery) => {
        detailQuery.preload('purchaseDetail', (purchaseDetailQuery) => {
          purchaseDetailQuery.preload('purchase').preload('product', (productQuery) => {
            productQuery.preload('unit')
          })
        })
      })

      return markingCode
    })
  }

  async download({ params, response, bouncer }: HttpContext) {
    await bouncer.with(MarkingCodePolicy).authorize('download')

    const markingCode = await db.transaction(async (trx) => {
      const item = await MarkingCode.query({ client: trx })
        .where('id', params.id)
        .preload('supplier')
        .preload('details', (detailQuery) => {
          detailQuery.orderBy('lineNo', 'asc').preload('purchaseDetail', (purchaseDetailQuery) => {
            purchaseDetailQuery.preload('purchase').preload('product', (productQuery) => {
              productQuery.preload('unit')
            })
          })
        })
        .firstOrFail()

      item.downloadCount = Number(item.downloadCount ?? 0) + 1
      item.lastDownloadedAt = DateTime.now()
      await item.save()

      return item
    })

    const qrDataUrl = await QRCode.toDataURL(markingCode.code, {
      margin: 1,
      width: 260,
    })
    const buffer = await PdfService.render(
      'pdf/marking_code',
      {
        title: 'Marking Code',
        markingCode,
        qrDataUrl,
      },
      {
        displayHeaderFooter: false,
      }
    )

    response.header('Content-Type', 'application/pdf')
    response.header(
      'Content-Disposition',
      `attachment; filename=marking_code_${markingCode.code.replace(/[\\/]/g, '-')}.pdf`
    )

    return response.send(buffer)
  }

  async destroy({ params, response, bouncer }: HttpContext) {
    await bouncer.with(MarkingCodePolicy).authorize('delete')

    const markingCode = await MarkingCode.findOrFail(params.id)
    await markingCode.delete()

    return response.ok({ message: 'Marking code berhasil dihapus' })
  }
}
