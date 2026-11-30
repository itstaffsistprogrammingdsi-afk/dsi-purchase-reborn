import Purchase from '#models/purchase'
import SupplierPurchase from '#models/supplier_purchase'
import {
  generatePurchaseDetailCodeValidator,
  savePurchaseDetailValidator,
  savePurchaseValidator,
} from '#validators/purchase'
import type { HttpContext } from '@adonisjs/core/http'
import PurchaseDetail from '#models/purchase_detail'
import PurchaseRequestItem from '#models/purchase_request_item'
import { PurchaseDetailService } from '#services/purchase_detail_service'
import { PurchaseService } from '#services/purchase_service'
import db from '@adonisjs/lucid/services/db'
import Product from '#models/product'
import { CbmService } from '#services/cbm_service'
import * as XLSX from 'xlsx'
import PurchasePolicy from '#policies/purchase_policy'
import PurchaseTransformer from '#transformers/purchase_transformer'
import PurchaseDetailTransformer from '#transformers/purchase_detail_transformer'

export default class PurchasesController {
  async index({ inertia, request, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('view')

    const currentPage = Number(request.input('page', 1)) || 1
    const limit = 10
    const offset = (currentPage - 1) * limit
    const batchNumber = String(request.input('batchNumber', '')).trim()
    const supplier = String(request.input('supplier', '')).trim()

    const legacyPredicate = `
      EXISTS (SELECT 1 FROM purchase_details d
        WHERE d.purchase_id = p.id AND d.supplier_purchase_id IS NULL)
      AND NOT EXISTS (SELECT 1 FROM purchase_details linked
        WHERE linked.purchase_id = p.id AND linked.supplier_purchase_id IS NOT NULL)
    `

    const canonicalFilters: string[] = []
    const canonicalBindings: string[] = []
    const legacyFilters: string[] = []
    const legacyBindings: string[] = []

    if (batchNumber) {
      canonicalFilters.push('pb.batch_number ILIKE ?')
      canonicalBindings.push(`%${batchNumber}%`)
      legacyFilters.push('p.batch_number ILIKE ?')
      legacyBindings.push(`%${batchNumber}%`)
    }

    if (supplier) {
      canonicalFilters.push('s.name ILIKE ?')
      canonicalBindings.push(`%${supplier}%`)
      legacyFilters.push(`
        EXISTS (
          SELECT 1 FROM purchase_details d
          INNER JOIN suppliers s ON s.id = d.supplier_id
          WHERE d.purchase_id = p.id AND s.name ILIKE ?
        )
      `)
      legacyBindings.push(`%${supplier}%`)
    }

    const canonicalWhere = canonicalFilters.length ? `WHERE ${canonicalFilters.join(' AND ')}` : ''
    const legacyWhere = legacyFilters.length ? `AND ${legacyFilters.join(' AND ')}` : ''

    type PageRow = { id: string; source: 'canonical' | 'legacy' }
    const [canonicalCountRow, legacyCountRow, pageResult] = await Promise.all([
      db.rawQuery<{ rows: { count: number }[] }>(
        `
          SELECT COUNT(*)::int AS count
          FROM supplier_purchases sp
          LEFT JOIN purchase_batches pb ON pb.id = sp.purchase_batch_id
          INNER JOIN suppliers s ON s.id = sp.supplier_id
          ${canonicalWhere}
        `,
        canonicalBindings
      ),
      db.rawQuery<{ rows: { count: number }[] }>(
        `SELECT COUNT(*)::int AS count FROM purchases p WHERE ${legacyPredicate} ${legacyWhere}`,
        legacyBindings
      ),
      db.rawQuery<{ rows: PageRow[] }>(
        `
          SELECT sp.id, 'canonical' AS source, sp.created_at
          FROM supplier_purchases sp
          LEFT JOIN purchase_batches pb ON pb.id = sp.purchase_batch_id
          INNER JOIN suppliers s ON s.id = sp.supplier_id
          ${canonicalWhere}
          UNION ALL
          SELECT p.id AS id, 'legacy' AS source, p.created_at
          FROM purchases p
          WHERE ${legacyPredicate} ${legacyWhere}
          ORDER BY created_at DESC
          LIMIT ? OFFSET ?
        `,
        [...canonicalBindings, ...legacyBindings, limit, offset]
      ),
    ])

    const total =
      Number(canonicalCountRow.rows[0]?.count ?? 0) + Number(legacyCountRow.rows[0]?.count ?? 0)

    const ordered = pageResult.rows
    const canonicalIds = ordered.filter((r) => r.source === 'canonical').map((r) => r.id)
    const legacyIds = ordered.filter((r) => r.source === 'legacy').map((r) => r.id)

    const [canonical, legacy] = await Promise.all([
      canonicalIds.length
        ? SupplierPurchase.query().whereIn('id', canonicalIds).preload('supplier').preload('batch')
        : [],
      legacyIds.length ? Purchase.query().whereIn('id', legacyIds) : [],
    ])

    const canonicalById = new Map(canonical.map((purchase) => [purchase.id, purchase]))
    const legacyById = new Map(legacy.map((purchase) => [purchase.id, purchase]))

    const data: Record<string, any>[] = []
    for (const { id, source } of ordered) {
      if (source === 'canonical') {
        const purchase = canonicalById.get(id)
        if (!purchase) continue
        data.push({
          id: purchase.id,
          purchaseNumber: purchase.internalNumber,
          batchNumber: purchase.batch?.batchNumber,
          purchaseType: purchase.purchaseType,
          country: purchase.batch?.country,
          exchangeRate: purchase.exchangeRate,
          targetCbm: purchase.batch?.targetCbm,
          supplier: purchase.supplier?.serialize(),
          canonicalSupplierPurchaseId: purchase.id,
          inputSource: purchase.inputMethod ?? 'legacy',
          status: purchase.status,
          paymentStatus: purchase.paymentStatus,
          currency: purchase.currency,
          dueDate: purchase.dueDate?.toISODate() ?? null,
          createdAt: purchase.createdAt.toISO(),
        })
        continue
      }
      const purchase = legacyById.get(id)
      if (!purchase) continue
      data.push({
        id: purchase.id,
        purchaseNumber: purchase.purchaseNumber,
        batchNumber: purchase.batchNumber,
        purchaseType: purchase.purchaseType,
        country: purchase.country,
        exchangeRate: purchase.exchangeRate,
        targetCbm: purchase.targetCbm,
        grandTotalCbm: purchase.grandTotalCbm,
        inputSource: 'legacy',
        createdAt: purchase.createdAt.toISO(),
      })
    }

    const metadata = {
      total,
      perPage: limit,
      currentPage,
      lastPage: Math.max(1, Math.ceil(total / limit)),
    }

    return inertia.render('purchase/purchase-list', {
      purchases: { data, metadata },
      filter: { batchNumber, supplier },
    })
  }

  async create({ inertia, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')

    return inertia.render('purchase/purchase-form', {})
  }

  async show({ inertia, params, request, bouncer }: HttpContext) {
    const purchaseId = params.purchase_id ?? ''
    const page = request.input('page', 1)
    const limit = 10

    const purchase = await Purchase.findOrFail(purchaseId)
    await bouncer.with(PurchasePolicy).authorize('show', purchase)

    const purchaseDetails = await PurchaseDetail.query()
      .where('purchase_details.purchase_id', purchaseId)
      .preload('product', (productQuery) => {
        productQuery.preload('mainImage').preload('unit')
      })
      .preload('pic')
      .preload('warehouse')
      .preload('division')
      .preload('supplier')
      .preload('forwarder')
      .preload('purchaseRequestItem', (query) => {
        query.preload('purchaseRequest')
      })
      .orderBy('createdAt', 'desc')
      .paginate(page, limit)

    // const invoices = await PurchaseInvoice.query()
    //   .preload('details', (detailsQuery) => {
    //     detailsQuery.preload('product').preload('unit')
    //   })
    //   .where('purchaseId', purchaseId)
    //   .orderBy('createdAt', 'asc')

    return inertia.render('purchase/purchase-form', {
      purchase: PurchaseTransformer.transform(purchase),
      // invoices,
      purchaseDetails: {
        data: PurchaseDetailTransformer.transform(purchaseDetails.all()),
        meta: purchaseDetails.getMeta(),
      },
    })
  }

  async save({ request, response, bouncer }: HttpContext) {
    const data = request.all()
    const payload = await savePurchaseValidator.validate(data, {
      meta: { id: data.id },
    })

    if (payload.id) {
      const purchase = await Purchase.findOrFail(payload.id)
      await bouncer.with(PurchasePolicy).authorize('edit', purchase)
    } else {
      await bouncer.with(PurchasePolicy).authorize('create')
    }

    const purchase = await db.transaction(async (trx) => {
      // UPDATE
      if (payload.id) {
        const existingPurchase = await Purchase.query({ client: trx })
          .where('id', payload.id)
          .firstOrFail()

        existingPurchase.merge(payload)
        await existingPurchase.save()

        return existingPurchase
      }

      // CREATE
      const purchaseNumber = await PurchaseService.generatePurchaseNumber(
        payload.purchaseType,
        payload.country,
        trx
      )

      return await Purchase.create(
        {
          ...payload,
          purchaseNumber,
        },
        { client: trx }
      )
    })

    return response.redirect().toPath(`/purchase/${purchase.id}`)
  }

  async detailSave({ request, response, bouncer }: HttpContext) {
    const payload = await savePurchaseDetailValidator.validate(request.all())
    const purchase = await Purchase.findOrFail(payload.purchaseId)

    await bouncer.with(PurchasePolicy).authorize('edit', purchase)

    await db.transaction(async (trx) => {
      const linkedItemId = payload.purchaseRequestItemId
      const fulfilledQty = payload.fulfilledQty ?? payload.qty
      const detailPayload = {
        ...payload,
      }
      delete detailPayload.purchaseRequestItemId
      delete detailPayload.fulfilledQty

      const product = await Product.query({ client: trx })
        .where('id', payload.productId)
        .firstOrFail()
      detailPayload.cbmPerUnit = Number(product.cbmPerUnit ?? 0)
      detailPayload.totalCbm = CbmService.calculateTotal(product.cbmPerUnit, payload.qty)

      let targetWarehouseId = payload.targetWarehouseId
      let targetDivisionId = payload.targetDivisionId

      if (linkedItemId) {
        const linkedItem = await PurchaseRequestItem.query({ client: trx })
          .where('id', linkedItemId)
          .preload('purchaseRequest')
          .firstOrFail()

        targetWarehouseId = linkedItem.purchaseRequest.requesterWarehouseId
        targetDivisionId = linkedItem.purchaseRequest.requesterDivisionId
      }

      let detailId = payload.id
      const currentDetail = payload.id
        ? await PurchaseDetail.query({ client: trx }).where('id', payload.id).firstOrFail()
        : null

      const purchaseDetailNumber =
        currentDetail?.purchaseDetailNumber ??
        (await PurchaseDetailService.getDetailNumber(payload.purchaseId))

      if (currentDetail) {
        currentDetail.merge({
          ...detailPayload,
          targetWarehouseId,
          targetDivisionId,
          purchaseDetailNumber,
        })
        await currentDetail.save()
        detailId = currentDetail.id
      } else {
        const created = await PurchaseDetail.create(
          {
            ...detailPayload,
            targetWarehouseId,
            targetDivisionId,
            purchaseDetailNumber,
          },
          { client: trx }
        )
        detailId = created.id
      }

      const currentlyLinkedItem = detailId
        ? await PurchaseRequestItem.query({ client: trx })
            .where('fullfilledByPurchaseDetailId', detailId)
            .first()
        : null

      if (currentlyLinkedItem && currentlyLinkedItem.id !== linkedItemId) {
        currentlyLinkedItem.merge({
          fullfilledByPurchaseDetailId: null,
          fulfilledQty: 0,
        })
        await currentlyLinkedItem.save()
      }

      if (linkedItemId && detailId) {
        const linkedItem = await PurchaseRequestItem.query({ client: trx })
          .where('id', linkedItemId)
          .preload('purchaseRequest')
          .firstOrFail()

        if (
          linkedItem.fullfilledByPurchaseDetailId &&
          linkedItem.fullfilledByPurchaseDetailId !== detailId
        ) {
          throw new Error('Purchase request item sudah di-link ke detail pembelian lain')
        }

        linkedItem.merge({
          fullfilledByPurchaseDetailId: detailId,
          fulfilledQty,
        })
        await linkedItem.save()
      }
    })

    await PurchaseService.updateGrandTotalCbm(payload.purchaseId)

    return response.redirect().toPath(`/purchase/${payload.purchaseId}`)
  }

  async detailDelete({ params, response, bouncer }: HttpContext) {
    const detailId = params.detail_id ?? ''
    const detail = await PurchaseDetail.findOrFail(detailId)
    const headerId = detail.purchaseId
    if (!headerId) throw new Error('Detail pembelian tidak terhubung ke batch lama')
    const purchase = await Purchase.findOrFail(headerId)

    await bouncer.with(PurchasePolicy).authorize('edit', purchase)

    await PurchaseRequestItem.query().where('fullfilledByPurchaseDetailId', detailId).update({
      fullfilledByPurchaseDetailId: null,
      fulfilledQty: 0,
    })

    await detail.delete()

    await PurchaseService.updateGrandTotalCbm(headerId)

    return response.redirect().toPath(`/purchase/${headerId}`)
  }

  async destroy({ params, response, session, bouncer }: HttpContext) {
    const purchaseId = params.id

    const purchase = await Purchase.findOrFail(purchaseId)
    await bouncer.with(PurchasePolicy).authorize('delete', purchase)

    const deletionBlocker = await PurchaseService.findDeletionBlocker(purchase.id)

    if (deletionBlocker) {
      const messages = {
        storage:
          'Pembelian tidak dapat dihapus karena barangnya sudah masuk ke proses penyimpanan atau stok. Riwayat pembelian harus tetap disimpan untuk menjaga konsistensi stok.',
        inbound:
          'Pembelian tidak dapat dihapus karena barangnya sudah memiliki data inbound/penerimaan. Pembelian yang sudah diproses ke alur berikutnya harus tetap disimpan.',
        downstream:
          'Pembelian tidak dapat dihapus karena sudah memiliki data pada proses lanjutan setelah pembelian. Hapus hanya diperbolehkan sebelum pembelian diproses lebih lanjut.',
      }

      session.flash('inputErrorsBag', { deletePurchase: messages[deletionBlocker] })
      return response.redirect().back()
    }

    try {
      await db.transaction(async (trx) => {
        const detailIds = await PurchaseDetail.query({ client: trx })
          .where('purchaseId', purchase.id)
          .select('id')

        if (detailIds.length > 0) {
          await PurchaseRequestItem.query({ client: trx })
            .whereIn(
              'fullfilledByPurchaseDetailId',
              detailIds.map((detail) => detail.id)
            )
            .update({
              fullfilledByPurchaseDetailId: null,
              fulfilledQty: 0,
            })
        }

        purchase.useTransaction(trx)
        await purchase.delete()
      })
    } catch (error) {
      if ((error as { code?: string }).code !== '23503') {
        throw error
      }

      session.flash('inputErrorsBag', {
        deletePurchase:
          'Pembelian tidak dapat dihapus karena masih digunakan oleh data pada proses berikutnya, seperti inbound, penyimpanan, atau stok.',
      })
      return response.redirect().back()
    }

    return response.redirect().toPath('/purchase')
  }

  async generateDetailCode({ response, request, bouncer }: HttpContext) {
    const input = request.all()
    const payload = await generatePurchaseDetailCodeValidator.validate(input)
    const purchase = await Purchase.findOrFail(payload.purchaseId)

    await bouncer.with(PurchasePolicy).authorize('edit', purchase)

    await PurchaseDetailService.generate(payload)

    return response.redirect().toPath(`/purchase/${payload.purchaseId}`)
  }

  async getExcel({ response, params: { id }, bouncer }: HttpContext) {
    const purchase = await Purchase.findOrFail(id)
    await bouncer.with(PurchasePolicy).authorize('export', purchase)

    const details = await PurchaseDetail.query()
      .where('purchaseId', purchase.id)
      .preload('product', (productQuery) => {
        productQuery.preload('unit')
      })
      .preload('pic')
      .preload('warehouse')
      .preload('division')
      .preload('supplier')
      .preload('forwarder')

    var aoa = [
      ['Nomor Pembelian', purchase.purchaseNumber],
      ['Nomor Batch', purchase.batchNumber],
      ['Negara', purchase.country],
      ['Kurs', purchase.exchangeRate],
      ['Target CBM', purchase.targetCbm],
      [''],
      [
        'Nomor Item Pembelian',
        'Nama Barang',
        'Kode',
        'Total CBM',
        'PIC',
        'Kode Pembayaran',
        'Gudang Tujuan',
        'Divisi Tujuan',
        'Nomor Invoice',
        'Supplier',
        'Currency',
        'Qty',
        'Satuan',
        'Harga Satuan',
        'Total Harga Satuan',
        'Harga Mould',
        'Mould Qty',
        'Total Harga Mould',
        'Diskon',
        'Ongkir',
        'Total Harga',
        'Forwarder',
      ],
    ]

    for (const d of details) {
      aoa.push([
        `${purchase.purchaseNumber}/${d.purchaseDetailNumber}`,
        d.product?.name,
        d.code,
        d.totalCbm,
        d.pic?.name,
        d.paymentNumber,
        d.warehouse?.name,
        d.division?.name,
        d.invoiceNumber,
        d.supplier?.name,
        d.currency,
        d.qty,
        d.unit?.name,
        d.pricePerUnit,
        d.totalUnitPrice,
        d.mouldPrice,
        d.mouldQty,
        d.totalMouldPrice,
        d.discount,
        d.shippingCost,
        d.totalPrice,
        d.forwarder?.name,
      ])
    }

    const ws = XLSX.utils.aoa_to_sheet(aoa)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1')

    const buffer = XLSX.write(wb, {
      type: 'buffer',
      bookType: 'xlsx',
    })

    // Send as download
    response.header(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )
    response.header('Content-Disposition', 'attachment; filename=report.xlsx')

    return response.send(buffer)
  }
}
