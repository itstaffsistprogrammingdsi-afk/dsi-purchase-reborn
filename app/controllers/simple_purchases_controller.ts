import Purchase from '#models/purchase'
import PurchaseBatch from '#models/purchase_batch'
import SupplierPurchase from '#models/supplier_purchase'
import PurchaseDetail from '#models/purchase_detail'
import PurchaseRequestItem from '#models/purchase_request_item'
import PurchasePolicy from '#policies/purchase_policy'
import PurchaseDetailTransformer from '#transformers/purchase_detail_transformer'
import PurchaseTransformer from '#transformers/purchase_transformer'
import { saveSimplePurchaseValidator } from '#validators/purchase'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import Product from '#models/product'
import { CbmService } from '#services/cbm_service'
import ProductCategory from '#models/product_category'
import Warehouse from '#models/warehouse'
import Division from '#models/division'

export default class SimplePurchasesController {
  async show({ inertia, params, bouncer }: HttpContext) {
    const purchaseId = params.id
    const batches = await PurchaseBatch.query().orderBy('createdAt', 'desc').limit(100)

    if (!purchaseId) {
      await bouncer.with(PurchasePolicy).authorize('create')
      return inertia.render('purchase-simple/form', {
        batches: batches.map((batch) => batch.serialize()),
      })
    }

    const supplierPurchase = await SupplierPurchase.query()
      .where('id', purchaseId)
      .preload('batch')
      .first()
    if (supplierPurchase) {
      await bouncer.with(PurchasePolicy).authorize('show', supplierPurchase as unknown as Purchase)
      const details = await PurchaseDetail.query()
        .where('supplierPurchaseId', supplierPurchase.id)
        .preload('product', (query) => query.preload('unit').preload('mainImage'))
        .preload('pic')
        .preload('warehouse')
        .preload('division')
        .preload('supplier')
        .preload('purchaseRequestItem')
        .preload('forwarder')
        .orderBy('purchaseDetailNumber', 'asc')
      return inertia.render('purchase-simple/form', {
        purchase: {
          ...supplierPurchase.serialize(),
          batchNumber: supplierPurchase.batch?.batchNumber,
          purchaseNumber: supplierPurchase.internalNumber,
          country: supplierPurchase.batch?.country,
          targetCbm: supplierPurchase.batch?.targetCbm,
        },
        details: PurchaseDetailTransformer.transform(details),
        batches: batches.map((batch) => batch.serialize()),
      })
    }

    const purchase = await Purchase.findOrFail(purchaseId)
    await bouncer.with(PurchasePolicy).authorize('show', purchase)

    const details = await PurchaseDetail.query()
      .where('purchaseId', purchase.id)
      .preload('product', (query) => query.preload('unit').preload('mainImage'))
      .preload('pic')
      .preload('warehouse')
      .preload('division')
      .preload('supplier')
      .preload('purchaseRequestItem')
      .preload('forwarder')
      .orderBy('purchaseDetailNumber', 'asc')

    return inertia.render('purchase-simple/form', {
      purchase: PurchaseTransformer.transform(purchase),
      details: PurchaseDetailTransformer.transform(details),
      batches: batches.map((batch) => batch.serialize()),
    })
  }

  async configureDetailDestination({ params, request, response, bouncer }: HttpContext) {
    const supplierPurchase = await SupplierPurchase.query()
      .where('id', params.id)
      .preload('batch')
      .firstOrFail()
    await bouncer.with(PurchasePolicy).authorize('edit', supplierPurchase as unknown as Purchase)
    const targetWarehouseId = request.input('targetWarehouseId')
    const targetDivisionId = request.input('targetDivisionId')
    if (!targetWarehouseId || !targetDivisionId) {
      return response.badRequest({ message: 'Pilih gudang tujuan dan divisi tujuan' })
    }

    const detail = await PurchaseDetail.query()
      .where('id', params.detailId)
      .where('supplierPurchaseId', supplierPurchase.id)
      .firstOrFail()
    const [warehouse, division, product] = await Promise.all([
      Warehouse.findOrFail(targetWarehouseId),
      Division.findOrFail(targetDivisionId),
      Product.findOrFail(detail.productId),
    ])
    const category = await ProductCategory.findOrFail(product.categoryId)
    if (!product.code) {
      product.code = `AI-${crypto.randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase()}`
      await product.save()
    }
    if (!category.code || !warehouse.code || !division.code) {
      return response.badRequest({ message: 'Kode kategori, gudang, dan divisi wajib lengkap' })
    }
    detail.merge({
      targetWarehouseId,
      targetDivisionId,
      code: [
        product.code,
        category.code,
        supplierPurchase.batch?.batchNumber ?? '-',
        supplierPurchase.createdAt.toFormat('ddMMyyyy'),
        detail.purchaseDetailNumber,
        warehouse.code,
        division.code,
      ].join('/'),
    })
    await detail.save()
    return response.ok(detail)
  }

  async save({ request, response, bouncer }: HttpContext) {
    const data = request.all()
    const payload = await saveSimplePurchaseValidator.validate(data, {
      meta: { id: data.id },
    })

    const existing = payload.id ? await SupplierPurchase.find(payload.id) : null
    const legacyPurchase = !existing && payload.id ? await Purchase.find(payload.id) : null

    if (existing) {
      await bouncer.with(PurchasePolicy).authorize('edit', existing as unknown as Purchase)
    } else {
      await bouncer.with(PurchasePolicy).authorize('create')
    }

    const savedPurchase = await db.transaction(async (trx) => {
      const batch = await PurchaseBatch.query({ client: trx })
        .where('id', payload.purchaseBatchId)
        .where('purchaseType', payload.purchaseType)
        .firstOrFail()
      const header = existing
        ? await SupplierPurchase.query({ client: trx }).where('id', existing.id).firstOrFail()
        : new SupplierPurchase()
      if (!existing) {
        header.useTransaction(trx)
        header.internalNumber = `PS/${Date.now()}/${crypto.randomUUID().slice(0, 8).toUpperCase()}`
      }
      header.merge({
        purchaseBatchId: batch.id,
        purchaseType: payload.purchaseType,
        supplierId: payload.supplierId,
        supplierInvoiceNumber: payload.supplierInvoiceNumber,
        invoiceDate: payload.invoiceDate ? DateTime.fromJSDate(payload.invoiceDate) : null,
        dueDate: payload.dueDate ? DateTime.fromJSDate(payload.dueDate) : null,
        currency: payload.currency.toUpperCase(),
        exchangeRate: payload.exchangeRate,
        status: 'finalized',
        inputMethod: 'simple',
      })
      await header.save()

      const currentDetails = await PurchaseDetail.query({ client: trx }).where(
        legacyPurchase ? 'purchaseId' : 'supplierPurchaseId',
        legacyPurchase?.id ?? header.id
      )
      const currentById = new Map(currentDetails.map((detail) => [detail.id, detail]))
      const submittedIds = new Set(
        payload.details.flatMap((detail) => (detail.id ? [detail.id] : []))
      )

      for (const detail of currentDetails) {
        if (!submittedIds.has(detail.id)) {
          await PurchaseRequestItem.query({ client: trx })
            .where('fullfilledByPurchaseDetailId', detail.id)
            .update({ fullfilledByPurchaseDetailId: null, fulfilledQty: 0 })
          await detail.delete()
        }
      }

      let nextDetailNumber =
        currentDetails.reduce(
          (highest, detail) => Math.max(highest, Number(detail.purchaseDetailNumber ?? 0)),
          0
        ) + 1

      const products = await Product.query({ client: trx }).whereIn(
        'id',
        payload.details.map((detail) => detail.productId)
      )
      const productsById = new Map(products.map((product) => [product.id, product]))

      for (const values of payload.details) {
        const detail = values.id ? currentById.get(values.id) : new PurchaseDetail()

        if (!detail) {
          throw new Error('Detail pembelian tidak ditemukan pada pembelian ini')
        }

        if (!values.id) {
          detail.useTransaction(trx)
          detail.purchaseId = batch.id
          detail.supplierPurchaseId = header.id
          detail.purchaseDetailNumber = nextDetailNumber
          nextDetailNumber += 1
        }

        const qty = Number(values.qty)
        const pricePerUnit = Number(values.pricePerUnit ?? 0)
        const mouldQty = Number(values.mouldQty ?? 0)
        const mouldPrice = Number(values.mouldPrice ?? 0)
        const discount = Number(values.discount ?? 0)
        const shippingCost = Number(values.shippingCost ?? 0)
        const totalUnitPrice = qty * pricePerUnit
        const totalMouldPrice = mouldQty * mouldPrice
        const product = productsById.get(values.productId)
        if (!product) throw new Error('Produk detail pembelian tidak ditemukan')
        const cbmPerUnit = Number(product.cbmPerUnit ?? 0)

        detail.merge({
          ...values,
          purchaseId: batch.id,
          supplierPurchaseId: header.id,
          supplierId: payload.supplierId,
          totalUnitPrice,
          totalMouldPrice,
          totalPrice: totalUnitPrice + totalMouldPrice + shippingCost - discount,
          cbmPerUnit,
          totalCbm: CbmService.calculateTotal(cbmPerUnit, qty),
        })
        await detail.save()
      }

      const [cbmResult] = await PurchaseDetail.query({ client: trx })
        .where('purchaseId', batch.id)
        .sum('total_cbm as grandTotalCbm')

      header.totalAmount = Number(
        (
          await PurchaseDetail.query({ client: trx })
            .where('supplierPurchaseId', header.id)
            .sum('total_price as total')
        )[0].$extras.total ?? 0
      )
      await header.save()
      await PurchaseBatch.query({ client: trx })
        .where('id', batch.id)
        .update({ grandTotalCbm: Number(cbmResult.$extras.grandTotalCbm ?? 0) })

      return header
    })

    return response.redirect().toPath(`/purchase-simple/${savedPurchase.id}`)
  }
}
