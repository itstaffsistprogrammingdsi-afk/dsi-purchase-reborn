import AiPurchaseItem from '#models/ai_purchase_item'
import Division from '#models/division'
import Product from '#models/product'
import ProductCategory from '#models/product_category'
import PurchaseDetail from '#models/purchase_detail'
import PurchaseRequestItem from '#models/purchase_request_item'
import SupplierPurchase from '#models/supplier_purchase'
import Warehouse from '#models/warehouse'
import Image from '#models/image'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import { CbmService } from '#services/cbm_service'
import type { AiProductPrediction } from '#types/ai_purchase.type'

export function normalizePaymentAmount(
  amount: number,
  sameCurrency: boolean,
  exchangeRate?: number
) {
  if (!sameCurrency && (!exchangeRate || exchangeRate <= 0)) {
    throw new Error('Kurs wajib diisi untuk pembayaran beda mata uang.')
  }
  return amount * (sameCurrency ? 1 : exchangeRate!)
}

export function assertPaymentWithinTotal(total: number, alreadyPaid: number, nextPayment: number) {
  if (alreadyPaid + nextPayment > total) {
    throw new Error('Total pembayaran tidak boleh melebihi grand total.')
  }
}

export function assertReplacementPaymentWithinTotal(
  total: number,
  alreadyPaid: number,
  previousPayment: number,
  replacementPayment: number
) {
  assertPaymentWithinTotal(total, alreadyPaid - previousPayment, replacementPayment)
}

export class SupplierPurchaseService {
  static generateInternalNumber() {
    const date = DateTime.now().toFormat('yyyyLLdd')
    return `PAI/${date}/${crypto.randomUUID().slice(0, 8).toUpperCase()}`
  }

  static async refreshTotals(purchaseId: string) {
    const purchase = await SupplierPurchase.findOrFail(purchaseId)
    const [detailTotal] = await PurchaseDetail.query()
      .where('supplierPurchaseId', purchaseId)
      .sum('total_price as total')
    const paymentTotal = await db
      .from('purchase_payments')
      .where('supplier_purchase_id', purchaseId)
      .select(db.raw('SUM(COALESCE(base_amount, amount)) as total'))
      .first()

    purchase.totalAmount = Number(detailTotal.$extras.total ?? 0)
    purchase.totalPaid = Number(paymentTotal?.total ?? 0)
    await purchase.save()
    return purchase
  }

  static async refreshDraftTotal(purchaseId: string) {
    const purchase = await SupplierPurchase.findOrFail(purchaseId)
    if (purchase.status !== 'draft') return purchase
    const row = await db
      .from('ai_purchase_items')
      .where('supplier_purchase_id', purchaseId)
      .select(db.raw('COALESCE(SUM(qty * price_per_unit), 0) as total'))
      .first()
    purchase.totalAmount = Number(row?.total ?? 0)
    await purchase.save()
    return purchase
  }

  static async configureDetailDestination(
    purchaseId: string,
    detailId: string,
    input: {
      purchaseRequestItemId?: string | null
      fulfilledQty?: number | null
      targetWarehouseId?: string | null
      targetDivisionId?: string | null
    }
  ) {
    return db.transaction(async (trx) => {
      const purchase = await SupplierPurchase.query({ client: trx })
        .where('id', purchaseId)
        .preload('batch')
        .forUpdate()
        .firstOrFail()

      if (purchase.status !== 'finalized') {
        throw new Error('Finalisasi pembelian terlebih dahulu sebelum membuat kode barang')
      }

      const detail = await PurchaseDetail.query({ client: trx })
        .where('id', detailId)
        .where('supplierPurchaseId', purchase.id)
        .forUpdate()
        .firstOrFail()

      const currentLinkedItem = await PurchaseRequestItem.query({ client: trx })
        .where('fullfilledByPurchaseDetailId', detail.id)
        .forUpdate()
        .first()

      let targetWarehouseId = input.targetWarehouseId ?? null
      let targetDivisionId = input.targetDivisionId ?? null

      if (input.purchaseRequestItemId) {
        const linkedItem = await PurchaseRequestItem.query({ client: trx })
          .where('id', input.purchaseRequestItemId)
          .preload('purchaseRequest')
          .forUpdate()
          .firstOrFail()

        if (linkedItem.purchaseRequest.status !== 'approved') {
          throw new Error('Purchase request harus berstatus approved')
        }
        if (linkedItem.productId !== detail.productId) {
          throw new Error('Produk purchase request tidak sama dengan produk pembelian')
        }
        if (
          linkedItem.fullfilledByPurchaseDetailId &&
          linkedItem.fullfilledByPurchaseDetailId !== detail.id
        ) {
          throw new Error('Purchase request item sudah di-link ke detail pembelian lain')
        }

        const fulfilledQty = Number(input.fulfilledQty ?? detail.qty)
        const maximumQty = Math.min(Number(linkedItem.approvedQty), Number(detail.qty))
        if (fulfilledQty > maximumQty) {
          throw new Error(`Fulfilled qty maksimal ${maximumQty}`)
        }

        if (currentLinkedItem && currentLinkedItem.id !== linkedItem.id) {
          currentLinkedItem.merge({ fullfilledByPurchaseDetailId: null, fulfilledQty: 0 })
          await currentLinkedItem.save()
        }

        linkedItem.merge({
          fullfilledByPurchaseDetailId: detail.id,
          fulfilledQty,
        })
        await linkedItem.save()
        targetWarehouseId = linkedItem.purchaseRequest.requesterWarehouseId
        targetDivisionId = linkedItem.purchaseRequest.requesterDivisionId
      } else {
        if (!targetWarehouseId || !targetDivisionId) {
          throw new Error('Pilih link PR atau isi gudang tujuan dan divisi tujuan')
        }
        if (currentLinkedItem) {
          currentLinkedItem.merge({ fullfilledByPurchaseDetailId: null, fulfilledQty: 0 })
          await currentLinkedItem.save()
        }
      }

      const [warehouse, division, product] = await Promise.all([
        Warehouse.query({ client: trx }).where('id', targetWarehouseId).firstOrFail(),
        Division.query({ client: trx }).where('id', targetDivisionId).firstOrFail(),
        Product.query({ client: trx }).where('id', detail.productId).firstOrFail(),
      ])
      const category = await ProductCategory.query({ client: trx })
        .where('id', product.categoryId)
        .firstOrFail()

      if (!product.code) {
        product.code = this.generateAiProductCode()
        await product.save()
      }
      if (!category.code || !warehouse.code || !division.code) {
        throw new Error('Kode kategori, gudang, dan divisi wajib lengkap')
      }

      const batchSegment =
        purchase.batch?.batchNumber ?? purchase.internalNumber.replaceAll('/', '-')
      const codeDate = purchase.finalizedAt ?? purchase.createdAt
      const generatedCode = [
        product.code,
        category.code,
        batchSegment,
        codeDate.toFormat('ddMMyyyy'),
        detail.purchaseDetailNumber,
        warehouse.code,
        division.code,
      ].join('/')

      detail.merge({
        targetWarehouseId,
        targetDivisionId,
        code: generatedCode,
      })
      await detail.save()

      return detail
    })
  }

  static async finalize(purchaseId: string) {
    return db.transaction(async (trx) => {
      const purchase = await SupplierPurchase.query({ client: trx })
        .where('id', purchaseId)
        .forUpdate()
        .firstOrFail()

      if (purchase.status !== 'draft')
        throw new Error('Hanya pembelian draft yang dapat difinalisasi')

      if (purchase.purchaseType === 'import' && !purchase.purchaseBatchId) {
        throw new Error('Pembelian impor wajib memiliki keberangkatan')
      }
      if (!purchase.supplierInvoiceNumber) {
        throw new Error('Nomor invoice supplier wajib diisi sebelum finalisasi')
      }

      const items = await AiPurchaseItem.query({ client: trx })
        .where('supplierPurchaseId', purchase.id)
        .preload('frontImage')
        .preload('sideImage')
        .preload('backImage')
        .preload('leftImage')
        .preload('topImage')
        .preload('bottomImage')
        .preload('photos', (photos) => photos.orderBy('sortOrder', 'asc'))
        .orderBy('createdAt', 'asc')

      if (!items.length) throw new Error('Tambahkan minimal satu produk')
      if (items.some((item) => item.status !== 'succeeded')) {
        throw new Error('Semua produk harus selesai dianalisis sebelum finalisasi')
      }

      const existingCount = await PurchaseDetail.query({ client: trx })
        .where('supplierPurchaseId', purchase.id)
        .count('* as total')
      if (Number(existingCount[0].$extras.total) > 0) {
        throw new Error('Detail pembelian ini sudah pernah difinalisasi')
      }

      let totalAmount = 0
      let detailNumber = 1
      for (const item of items) {
        const quickEntry = Boolean(
          (item.editedResult as (AiProductPrediction & { entryMode?: string }) | null)
            ?.entryMode === 'quick'
        )
        if (quickEntry && !item.frontImage) {
          throw new Error('Foto produk wajib lengkap')
        }
        if (!quickEntry && (!item.frontImage || !item.sideImage)) {
          throw new Error('Foto depan dan kanan wajib lengkap')
        }

        let productId = item.selectedProductId
        if (!productId) {
          const prediction = (item.editedResult ?? item.aiResult) as AiProductPrediction & {
            unitId?: string | null
            entryMode?: string
          }
          if (!prediction?.name || (!quickEntry && !prediction.categoryId)) {
            throw new Error('Nama dan kategori produk wajib dikonfirmasi')
          }
          const measured = (item.measurement ?? {}) as {
            lengthCm?: number
            widthCm?: number
            heightCm?: number
          }
          const lengthCm = Number(measured.lengthCm ?? prediction.lengthCm ?? 0)
          const widthCm = Number(measured.widthCm ?? prediction.widthCm ?? 0)
          const heightCm = Number(measured.heightCm ?? prediction.heightCm ?? 0)
          const duplicate = await Product.query({ client: trx })
            .whereILike('name', prediction.name)
            .first()
          if (duplicate) {
            throw new Error(
              `Produk ${prediction.name} sudah ada. Pilih produk master tersebut saat review.`
            )
          }

          const product = await Product.create(
            {
              name: prediction.name,
              code: prediction.code?.trim() || this.generateAiProductCode(),
              tradeName: prediction.tradeName ?? undefined,
              description: prediction.description ?? undefined,
              lengthCm,
              widthCm,
              heightCm,
              cbmPerUnit: CbmService.calculatePerUnit(lengthCm, widthCm, heightCm),
              color: prediction.color,
              shape: prediction.shape,
              categoryId: prediction.categoryId ?? undefined,
              typeId: prediction.typeId ?? undefined,
              unitId: prediction.unitId ?? undefined,
            },
            { client: trx }
          )
          productId = product.id

          const imageIds = [
            ...(item.photos ?? []).map((photo) => photo.id),
            item.frontImage?.id,
            item.sideImage?.id,
            item.backImage?.id,
            item.leftImage?.id,
            item.topImage?.id,
            item.bottomImage?.id,
          ].filter((id, index, ids): id is string => Boolean(id) && ids.indexOf(id) === index)

          if (imageIds.length) {
            await Image.query({ client: trx })
              .whereIn('id', imageIds)
              .update({ ownerType: 'product', ownerId: product.id })
          }
        }

        const qty = Number(item.qty)
        const pricePerUnit = Number(item.pricePerUnit)
        const totalPrice = qty * pricePerUnit
        const product = await Product.query({ client: trx }).where('id', productId).firstOrFail()

        await PurchaseDetail.create(
          {
            purchaseId: purchase.purchaseBatchId ?? undefined,
            supplierPurchaseId: purchase.id,
            invoiceNumber: purchase.supplierInvoiceNumber ?? purchase.internalNumber,
            supplierId: purchase.supplierId,
            currency: purchase.currency,
            exchangeRate: purchase.exchangeRate ?? undefined,
            productId,
            qty,
            pricePerUnit,
            totalUnitPrice: totalPrice,
            totalPrice,
            cbmPerUnit: Number(product.cbmPerUnit ?? 0),
            totalCbm: CbmService.calculateTotal(product.cbmPerUnit, qty),
            purchaseDetailNumber: detailNumber,
          },
          { client: trx }
        )
        detailNumber += 1
        totalAmount += totalPrice
      }

      purchase.totalAmount = totalAmount
      purchase.status = 'finalized'
      purchase.finalizedAt = DateTime.now()
      await purchase.save()

      if (purchase.purchaseBatchId) {
        const [cbm] = await PurchaseDetail.query({ client: trx })
          .where('purchaseId', purchase.purchaseBatchId)
          .sum('total_cbm as total')
        await trx
          .from('purchase_batches')
          .where('id', purchase.purchaseBatchId)
          .update({
            grand_total_cbm: Number(cbm.$extras.total ?? 0),
            updated_at: DateTime.now().toSQL(),
          })
        await trx
          .from('purchases')
          .where('id', purchase.purchaseBatchId)
          .update({
            grand_total_cbm: Number(cbm.$extras.total ?? 0),
            updated_at: DateTime.now().toSQL(),
          })
      }

      return purchase
    })
  }

  private static generateAiProductCode() {
    return `AI-${crypto.randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase()}`
  }
}
