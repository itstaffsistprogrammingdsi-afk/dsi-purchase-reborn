import Inbound from '#models/inbound'
import InboundItem from '#models/inbound_item'
import PurchaseDetail from '#models/purchase_detail'
import InboundPolicy from '#policies/inbound_policy'
import MarkingCode from '#models/marking_code'
import PdfService from '#services/pdf_service'
import StockUnit from '#models/stock_unit'
import StockBundle from '#models/stock_bundle'
import InboundComponentReceipt from '#models/inbound_component_receipt'
import InboundComponentService from '#services/inbound_component_service'
import ComponentInventoryService from '#services/component_inventory_service'
import ComponentConsumption from '#models/component_consumption'
import ComponentStockLot from '#models/component_stock_lot'
import ComponentStockMovement from '#models/component_stock_movement'
import { InboundSourceType, StockUnitStatus } from '#types/enum.type'
import { createInboundValidator } from '#validators/inbound'
import type { HttpContext } from '@adonisjs/core/http'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import QRCode from 'qrcode'
import { randomUUID } from 'node:crypto'

export default class InboundApiController {
  async resolveMarkingCode({ request, bouncer }: HttpContext) {
    await bouncer.with(InboundPolicy).authorize('create')

    const value = request.input('value')?.trim()

    if (!value) {
      return {
        message: 'Marking code wajib diisi',
      }
    }

    const markingCode = await MarkingCode.query()
      .where('code', value)
      .preload('supplier')
      .preload('details', (detailQuery) => {
        detailQuery.orderBy('lineNo', 'asc').preload('purchaseDetail', (purchaseDetailQuery) => {
          purchaseDetailQuery.preload('purchase').preload('product', (productQuery) => {
            productQuery.preload('mainImage').preload('unit')
          })
          purchaseDetailQuery.preload('supplier')
        })
      })
      .firstOrFail()

    await this.assertPurchaseDetailsExist(
      (markingCode.details ?? []).map((detail) => detail.purchaseDetailId)
    )
    return markingCode
  }

  async index({ request, bouncer }: HttpContext) {
    await bouncer.with(InboundPolicy).authorize('view')

    const inboundNumber = request.input('inboundNumber')
    const purchaseNumber = request.input('purchaseNumber')
    const productName = request.input('productName')
    const sourceId = request.input('sourceId')
    const sourceType = request.input('sourceType')
    const purchaseDetailId = request.input('purchaseDetailId')
    const warehouseId = request.input('warehouseId')
    const dateFrom = request.input('dateFrom')
    const dateTo = request.input('dateTo')
    const withWarehouse = request.input('withWarehouse')
    const withItems = request.input('withItems')
    const withReceiver = request.input('withReceiver')
    const limit = Number(request.input('limit', 30))

    const query = Inbound.query().orderBy('receivedAt', 'desc').limit(limit)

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

    if (withWarehouse) {
      query.preload('warehouse')
    }

    if (withReceiver) {
      query.preload('receiver')
    }

    if (withItems) {
      query.preload('items', (itemQuery) => {
        itemQuery.preload('componentReceipts', (receiptQuery) => {
          receiptQuery.preload('purchaseDetailComponent')
        })
        itemQuery.preload('purchaseDetail', (detailQuery) => {
          detailQuery.preload('purchase').preload('product', (productQuery) => {
            productQuery.preload('unit')
          })
        })
      })
    }

    const inbounds = await query
    if (!withItems) return inbounds

    const componentPurchaseDetailIds = [
      ...new Set(
        inbounds.flatMap((inbound) =>
          (inbound.items ?? [])
            .filter((item) => item.receiptMode === 'components')
            .map((item) => item.purchaseDetailId)
        )
      ),
    ]
    const componentPlans = new Map(
      await Promise.all(
        componentPurchaseDetailIds.map(
          async (purchaseDetailId) =>
            [purchaseDetailId, await InboundComponentService.getPlan(purchaseDetailId)] as const
        )
      )
    )

    return inbounds.map((inbound) => ({
      ...inbound.serialize(),
      items: (inbound.items ?? []).map((item) => ({
        ...item.serialize(),
        componentPlan: componentPlans.get(item.purchaseDetailId),
      })),
    }))
  }

  async store({ request, auth, bouncer }: HttpContext) {
    await bouncer.with(InboundPolicy).authorize('create')

    const payload = await createInboundValidator.validate(request.all())
    const receivedBy = (auth.user as { id: string } | null)?.id

    if (!receivedBy) {
      throw new Error('User penerima tidak ditemukan')
    }

    const inbound = await db.transaction(async (trx) => {
      const purchaseDetails = await this.assertPurchaseDetailsExist(
        payload.items.map((item) => item.purchaseDetailId),
        trx,
        true
      )

      const createdInbound = new Inbound()
      createdInbound.useTransaction(trx)
      createdInbound.merge({
        inboundNumber: await this.generateInboundNumber(trx),
        warehouseId: payload.warehouseId,
        sourceType: payload.sourceType ?? InboundSourceType.purchase,
        sourceId: payload.sourceId,
        receivedBy,
        receivedAt: payload.receivedAt ? DateTime.fromISO(payload.receivedAt) : DateTime.now(),
        notes: payload.notes,
      })
      await createdInbound.save()

      for (const item of payload.items) {
        const purchaseDetail = purchaseDetails.get(item.purchaseDetailId)!
        const componentReceipt = item.componentReceipts?.length
          ? await InboundComponentService.prepareReceipt(
              trx,
              purchaseDetail,
              item.componentReceipts
            )
          : null
        const receivedQty = componentReceipt?.completedQty ?? Number(item.receivedQty ?? 0)

        if (!componentReceipt && receivedQty <= 0) {
          throw new Error('Received qty barang jadi harus lebih besar dari 0')
        }

        const inboundItem = new InboundItem()
        inboundItem.useTransaction(trx)
        inboundItem.merge({
          inboundId: createdInbound.id,
          purchaseDetailId: item.purchaseDetailId,
          expectedQty: String(item.expectedQty ?? purchaseDetail.qty),
          receivedQty: String(receivedQty),
          receiptMode: componentReceipt ? 'components' : 'finished',
          notes: item.notes,
        })
        await inboundItem.save()

        for (const row of componentReceipt?.rows ?? []) {
          const receipt = new InboundComponentReceipt()
          receipt.useTransaction(trx)
          receipt.merge({
            inboundItemId: inboundItem.id,
            purchaseDetailComponentId: row.purchaseDetailComponentId,
            expectedQty: String(row.expectedQty),
            receivedQty: String(row.receivedQty),
            goodQty: String(row.goodQty),
            rejectedQty: String(row.rejectedQty),
            notes: row.notes,
          })
          await receipt.save()
        }

        if (componentReceipt) {
          await ComponentInventoryService.allocateForCompletedItem(
            trx,
            inboundItem.id,
            componentReceipt.completedQty,
            receivedBy
          )
        }
      }

      return createdInbound
    })

    await inbound.load('items')
    await inbound.load('warehouse')
    return inbound
  }

  async receiptPlan({ params, bouncer }: HttpContext) {
    await bouncer.with(InboundPolicy).authorize('view')
    return InboundComponentService.getPlan(params.purchaseDetailId)
  }

  async destroy({ params, bouncer, response }: HttpContext) {
    await bouncer.with(InboundPolicy).authorize('delete')

    const blockingMessage =
      'Inbound tidak bisa dihapus karena sudah ada item yang diproses ke penyimpanan atau keluar dari status issued.'

    const inbound = await Inbound.findOrFail(params.id)
    const items = await InboundItem.query().where('inboundId', inbound.id)
    const itemIds = items.map((item) => item.id)
    const receipts = itemIds.length
      ? await InboundComponentReceipt.query().whereIn('inboundItemId', itemIds)
      : []
    const receiptIds = receipts.map((receipt) => receipt.id)

    if (itemIds.length > 0) {
      if (receiptIds.length > 0) {
        const storedLot = await ComponentStockLot.query()
          .whereIn('inboundComponentReceiptId', receiptIds)
          .first()
        if (storedLot) {
          return response.badRequest({
            message:
              'Inbound tidak bisa dihapus karena penerimaan komponen sudah disimpan ke stok gudang.',
          })
        }

        const externalConsumption = await ComponentConsumption.query()
          .whereIn('sourceReceiptId', receiptIds)
          .where((query) => {
            query
              .whereNotIn('completionInboundItemId', itemIds)
              .orWhereNull('completionInboundItemId')
          })
          .first()
        if (externalConsumption) {
          return response.badRequest({
            message:
              'Inbound tidak bisa dihapus karena penerimaan komponen sudah dikonsumsi oleh inbound lain.',
          })
        }
      }

      const componentPurchaseDetailIds = items
        .filter((item) => item.receiptMode === 'components')
        .map((item) => item.purchaseDetailId)
      if (componentPurchaseDetailIds.length) {
        const laterComponentInbound = await InboundItem.query()
          .join('inbounds', 'inbounds.id', 'inbound_items.inbound_id')
          .whereIn('inbound_items.purchase_detail_id', componentPurchaseDetailIds)
          .where('inbound_items.receipt_mode', 'components')
          .where('inbounds.created_at', '>', inbound.createdAt.toSQL()!)
          .first()
        if (laterComponentInbound) {
          return response.badRequest({
            message: 'Inbound komponen lama tidak dapat dihapus karena sudah ada inbound susulan.',
          })
        }
      }

      const blockingUnit = await StockUnit.query()
        .whereIn('inboundItemId', itemIds)
        .whereNot('status', StockUnitStatus.issued)
        .first()

      if (blockingUnit) {
        return response.badRequest({
          message: blockingMessage,
        })
      }
    }

    await db.transaction(async (trx) => {
      const trxInbound = await Inbound.query({ client: trx }).where('id', params.id).firstOrFail()
      const trxItems = await InboundItem.query({ client: trx }).where('inboundId', trxInbound.id)
      const trxItemIds = trxItems.map((item) => item.id)
      const trxReceipts = trxItemIds.length
        ? await InboundComponentReceipt.query({ client: trx }).whereIn('inboundItemId', trxItemIds)
        : []
      const trxReceiptIds = trxReceipts.map((receipt) => receipt.id)

      if (trxReceiptIds.length > 0) {
        const storedLot = await ComponentStockLot.query({ client: trx })
          .whereIn('inboundComponentReceiptId', trxReceiptIds)
          .first()
        if (storedLot) {
          throw new Error(
            'Inbound tidak bisa dihapus karena penerimaan komponen sudah disimpan ke stok gudang.'
          )
        }

        const externalConsumption = await ComponentConsumption.query({ client: trx })
          .whereIn('sourceReceiptId', trxReceiptIds)
          .where((query) => {
            query
              .whereNotIn('completionInboundItemId', trxItemIds)
              .orWhereNull('completionInboundItemId')
          })
          .first()
        if (externalConsumption) {
          throw new Error(
            'Inbound tidak bisa dihapus karena penerimaan komponen sudah dikonsumsi oleh inbound lain.'
          )
        }
      }

      if (trxItemIds.length > 0) {
        const selfConsumptions = await ComponentConsumption.query({ client: trx })
          .whereIn('completionInboundItemId', trxItemIds)
          .forUpdate()

        for (const consumption of selfConsumptions) {
          const lot = await ComponentStockLot.query({ client: trx })
            .where('inboundComponentReceiptId', consumption.sourceReceiptId)
            .forUpdate()
            .first()

          if (lot) {
            const restoredQty = Number(
              (Number(lot.availableQuantity) + Number(consumption.quantity)).toFixed(4)
            )
            lot.availableQuantity = String(restoredQty)
            await lot.save()
            await ComponentStockMovement.query({ client: trx })
              .where('componentStockLotId', lot.id)
              .where('referenceInboundItemId', consumption.completionInboundItemId!)
              .where('movementType', 'production_out')
              .delete()
          }

          await consumption.delete()
        }

        const blockingUnit = await StockUnit.query({ client: trx })
          .whereIn('inboundItemId', trxItemIds)
          .whereNot('status', StockUnitStatus.issued)
          .first()

        if (blockingUnit) {
          throw new Error(blockingMessage)
        }

        await StockUnit.query({ client: trx }).whereIn('inboundItemId', trxItemIds).delete()
        await StockBundle.query({ client: trx })
          .whereIn('inboundItemId', trxItemIds)
          .whereNull('parentBundleId')
          .delete()
        await InboundItem.query({ client: trx }).whereIn('id', trxItemIds).delete()
      }

      await trxInbound.delete()
    })

    return response.ok({
      message: 'Inbound berhasil dihapus',
    })
  }

  async printPiecesQr({ params, response, bouncer }: HttpContext) {
    await bouncer.with(InboundPolicy).authorize('print')

    const { labels, purchaseDetail, totalPieces, baseCode } = await db.transaction(async (trx) => {
      const inboundItem = await InboundItem.query({ client: trx })
        .where('id', params.id)
        .preload('inbound')
        .preload('purchaseDetail', (detailQuery) => {
          detailQuery.preload('product', (productQuery) => {
            productQuery.preload('category')
          })
          detailQuery.preload('purchase')
        })
        .preload('stockUnits')
        .firstOrFail()

      const lPurchaseDetail = inboundItem.purchaseDetail
      const lBaseCode = lPurchaseDetail?.code

      if (!lBaseCode) {
        throw new Error('Tolong generate kode terlebih dahulu')
      }

      const lTotalPieces = Number(inboundItem.receivedQty)

      if (!Number.isInteger(lTotalPieces) || lTotalPieces < 1) {
        throw new Error('Received qty tidak valid untuk dicetak')
      }

      const existingPieces = inboundItem.stockUnits
      if (existingPieces.some((unit) => unit.bundleId)) {
        throw new Error(
          'QR piece tidak dapat dicetak karena piece sudah berada dalam bundle aktif. Split bundle terlebih dahulu, lalu cetak ulang QR piece.'
        )
      }
      const existingPieceNos = new Set(existingPieces.map((unit) => Number(unit.pieceNo)))

      if (existingPieces.length > lTotalPieces) {
        throw new Error('Jumlah QR yang sudah dibuat melebihi received qty')
      }

      for (let pieceNo = 1; pieceNo <= lTotalPieces; pieceNo++) {
        if (existingPieceNos.has(pieceNo)) {
          continue
        }

        const stockUnit = new StockUnit()
        stockUnit.useTransaction(trx)
        stockUnit.merge({
          inboundItemId: inboundItem.id,
          purchaseDetailId: inboundItem.purchaseDetailId,
          productId: inboundItem.purchaseDetail.productId,
          warehouseId: inboundItem.inbound.warehouseId,
          pieceNo,
          qrValue: `PCS/${randomUUID()}`,
          status: 'issued',
        })
        await stockUnit.save()
      }

      const stockUnits = await StockUnit.query({ client: trx })
        .where('inboundItemId', inboundItem.id)
        .orderBy('pieceNo', 'asc')

      return {
        labels: await Promise.all(
          stockUnits.map(async (unit) => {
            const value = unit.qrValue

            return {
              value,
              productName: inboundItem.purchaseDetail.product?.name || '-',
              categoryCode: inboundItem.purchaseDetail.product?.category?.code || '-',
              batchNumber: inboundItem.purchaseDetail.purchase?.batchNumber || '-',
              productCode: inboundItem.purchaseDetail.product?.code || '-',
              qrDataUrl: await QRCode.toDataURL(value, {
                margin: 1,
                width: 200,
              }),
            }
          })
        ),
        purchaseDetail: lPurchaseDetail,
        totalPieces: lTotalPieces,
        baseCode: lBaseCode,
      }
    })

    const buffer = await PdfService.render(
      'pdf/inbound_item_qr',
      {
        title: 'QR Code Pieces',
        pageMeta: `${purchaseDetail.product?.name || '-'} | ${purchaseDetail.purchase?.purchaseNumber || '-'} | Qty ${totalPieces}`,
        totalPages: Math.ceil(labels.length / 2),
        pages: this.chunk(labels, 2),
      },
      {
        displayHeaderFooter: false,
        width: '86mm',
        height: '23mm',
        margin: {
          top: '0mm',
          right: '0mm',
          bottom: '0mm',
          left: '0mm',
        },
        preferCSSPageSize: true,
      }
    )
    const safeCode = baseCode.replace(/[\\/]/g, '-')

    response.header('Content-Type', 'application/pdf')
    response.header('Content-Disposition', `attachment; filename=pieces_qr_${safeCode}.pdf`)

    return response.send(buffer)
  }

  private async assertPurchaseDetailsExist(
    purchaseDetailIds: string[],
    trx?: TransactionClientContract,
    lock = false
  ) {
    if (purchaseDetailIds.length < 1) return new Map<string, PurchaseDetail>()

    const uniqueIds = [...new Set(purchaseDetailIds)]
    if (uniqueIds.length !== purchaseDetailIds.length) {
      throw new Error('Item pembelian yang sama tidak boleh ditambahkan lebih dari sekali')
    }

    const detailQuery = trx
      ? PurchaseDetail.query({ client: trx }).whereIn('id', uniqueIds)
      : PurchaseDetail.query().whereIn('id', uniqueIds)
    if (lock) detailQuery.forUpdate()
    const purchaseDetails = await detailQuery
    if (purchaseDetails.length !== uniqueIds.length) {
      throw new Error('Sebagian item pembelian tidak ditemukan')
    }
    return new Map(purchaseDetails.map((detail) => [detail.id, detail]))
  }

  private async generateInboundNumber(trx: TransactionClientContract) {
    const today = DateTime.now()
    const prefix = `INB/${today.toFormat('yyyyLLdd')}`
    const [{ total }] = await trx
      .from('inbounds')
      .whereILike('inbound_number', `${prefix}%`)
      .count('*', 'total')
    const sequence = Number(total) + 1

    return `${prefix}/${String(sequence).padStart(4, '0')}`
  }

  private chunk<T>(items: T[], size: number) {
    const chunks: T[][] = []

    for (let index = 0; index < items.length; index += size) {
      chunks.push(items.slice(index, index + size))
    }

    return chunks
  }
}
