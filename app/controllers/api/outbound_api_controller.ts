import Outbound from '#models/outbound'
import OutboundItem from '#models/outbound_item'
import OutboundItemUnit from '#models/outbound_item_unit'
import PurchaseRequest from '#models/purchase_request'
import PurchaseRequestItem from '#models/purchase_request_item'
import StockMovement from '#models/stock_movement'
import StockUnit from '#models/stock_unit'
import Warehouse from '#models/warehouse'
import PdfService from '#services/pdf_service'
import { StockService } from '#services/stock_service'
import StockBundleService from '#services/stock_bundle_service'
import {
  MovementType,
  OutboundStatus,
  PurchaseRequestStatus,
  StockMovementRefType,
  StockUnitStatus,
  WarehouseType,
} from '#types/enum.type'
import {
  createOutboundItemValidator,
  createOutboundValidator,
  markOutboundTakenValidator,
  outboundItemUnitsQueryValidator,
  scanOutboundUnitValidator,
  updateOutboundItemValidator,
  updateOutboundValidator,
} from '#validators/outbound'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'
import { randomUUID } from 'node:crypto'

export default class OutboundApiController {
  async index({ request }: HttpContext) {
    const limit = Number(request.input('limit', 30))
    const status = request.input('status')
    const destinationWarehouseId = request.input('destinationWarehouseId')
    const purchaseRequestId = request.input('purchaseRequestId')
    const warehouseCode = request.input('warehouseCode')
    const withItems = request.input('withItems', true)
    const isTaken = request.input('isTaken')
    const withSourceWarehouse = request.input('withSourceWarehouse', true)
    const withDestinationWarehouse = request.input('withDestinationWarehouse', true)
    const withPurchaseRequest = request.input('withPurchaseRequest', true)
    const withItemProduct = request.input('withItemProduct', true)
    const withItemPrItem = request.input('withItemPrItem', true)
    const withItemUnit = request.input('withItemUnit', true)

    const query = Outbound.query().orderBy('createdAt', 'desc').limit(limit)

    if (withSourceWarehouse !== 'false') {
      query.preload('sourceWarehouse')
    }

    if (withDestinationWarehouse !== 'false') {
      query.preload('destinationWarehouse')
    }

    if (withPurchaseRequest !== 'false') {
      query.preload('purchaseRequest')
    }

    if (withItems !== false && withItems !== 'false') {
      query.preload('items', (itemQuery) => {
        if (withItemProduct !== 'false') {
          itemQuery.preload('product')
        }
        if (withItemPrItem !== 'false') {
          itemQuery.preload('purchaseRequestItem')
        }
        if (withItemUnit !== 'false') {
          itemQuery.preload('units')
        }
      })
    }

    if (status) {
      query.where('status', status)
    }

    if (destinationWarehouseId) {
      query.where('destinationWarehouseId', destinationWarehouseId)
    }

    if (purchaseRequestId) {
      query.where('purchaseRequestId', purchaseRequestId)
    }

    if (isTaken === 'true') {
      query
        .whereNotNull('takenAt')
        .whereNotNull('takerApp')
        .whereNotNull('takerCode')
        .whereNotNull('takenBy')
    }

    if (isTaken === 'false') {
      query.whereNull('takenAt').whereNull('takerApp').whereNull('takerCode').whereNull('takenBy')
    }

    if (warehouseCode) {
      query.whereHas('destinationWarehouse', (warehouseQuery) => {
        warehouseQuery.where('code', warehouseCode)
      })
    }

    return await query
  }

  async show({ params, request }: HttpContext) {
    const withItems = request.input('withItems', request.input('with_items', true))
    const withSourceWarehouse = request.input('withSourceWarehouse', true)
    const withDestinationWarehouse = request.input('withDestinationWarehouse', true)
    const withPurchaseRequest = request.input('withPurchaseRequest', true)
    const withItemProduct = request.input('withItemProduct', true)
    const withItemPrItem = request.input('withItemPrItem', true)
    const withItemUnit = request.input('withItemUnit', true)
    const withItemUnitLocation = request.input('withItemUnitLocation', true)

    const query = Outbound.query().where('id', params.id)

    if (withSourceWarehouse !== 'false') {
      query.preload('sourceWarehouse')
    }

    if (withDestinationWarehouse !== 'false') {
      query.preload('destinationWarehouse')
    }

    if (withPurchaseRequest !== 'false') {
      query.preload('purchaseRequest')
    }

    if (withItems !== false && withItems !== 'false') {
      query.preload('items', (itemQuery) => {
        if (withItemProduct !== 'false') {
          itemQuery.preload('product')
        }

        if (withItemPrItem !== 'false') {
          itemQuery.preload('purchaseRequestItem')
        }

        if (withItemUnit !== 'false') {
          itemQuery.preload('units', (unitQuery) => {
            unitQuery.preload('stockUnit').preload('scannedBundle')
            if (withItemUnitLocation !== 'false') {
              unitQuery.preload('location')
            }
          })
        }
      })
    }

    return await query.firstOrFail()
  }

  async downloadDeliveryOrder({ params, response }: HttpContext) {
    const outbound = await Outbound.query()
      .where('id', params.id)
      .preload('sourceWarehouse')
      .preload('destinationWarehouse')
      .preload('purchaseRequest')
      .preload('creator')
      .preload('shipper')
      .preload('items', (itemQuery) => {
        itemQuery.orderBy('createdAt', 'asc').preload('product', (productQuery) => {
          productQuery.preload('unit')
        })
      })
      .firstOrFail()

    const statusLabels: Record<string, string> = {
      draft: 'Draf',
      submitted: 'Dikirim',
      cancelled: 'Dibatalkan',
    }
    const documentDate = outbound.shippedAt ?? outbound.createdAt
    const items = outbound.items.map((item, index) => ({
      number: index + 1,
      code: item.product?.code ?? '-',
      name: item.product?.name ?? item.productId,
      quantity:
        outbound.status === OutboundStatus.submitted
          ? Number(item.shippedQty)
          : Number(item.plannedQty),
      unit: item.product?.unit?.name ?? '-',
      notes: item.notes ?? item.varianceReason ?? '-',
    }))

    const buffer = await PdfService.render(
      'pdf/outbound_delivery_order',
      {
        title: 'Surat Jalan',
        outbound,
        items,
        statusLabel: statusLabels[outbound.status] ?? outbound.status,
        documentDate: documentDate.setLocale('id').toFormat('dd LLLL yyyy'),
        printedAt: DateTime.now().setLocale('id').toFormat('dd LLLL yyyy HH:mm'),
      },
      { displayHeaderFooter: false }
    )

    const safeNumber = outbound.outboundNumber.replace(/[^a-zA-Z0-9_-]/g, '-')
    response.header('Content-Type', 'application/pdf')
    response.header('Content-Disposition', `attachment; filename=surat_jalan_${safeNumber}.pdf`)

    return response.send(buffer)
  }

  async listItemUnits({ request }: HttpContext) {
    const payload = await outboundItemUnitsQueryValidator.validate(request.qs())

    return OutboundItemUnit.query()
      .where('outboundItemId', payload.outbound_item_id)
      .whereHas('outboundItem', (itemQuery) => {
        itemQuery.whereHas('outbound', (outboundQuery) => {
          outboundQuery.where('outboundNumber', payload.outbound_number)
        })
      })
      .preload('outboundItem', (itemQuery) => {
        itemQuery.preload('product').preload('outbound')
      })
      .preload('stockUnit')
      .preload('scannedBundle')
      .preload('location')
      .orderBy('createdAt', 'asc')
  }

  async markTaken({ params, request, response }: HttpContext) {
    try {
      const payload = await markOutboundTakenValidator.validate(request.body())

      const outbound = await Outbound.query()
        .where((builder) => {
          builder.where('id', params.id)
        })
        .firstOrFail()

      if (outbound.status !== OutboundStatus.submitted) {
        throw new Error('Hanya outbound submitted yang bisa ditandai sudah diambil')
      }

      outbound.merge({
        takenBy: payload.takenBy,
        takerApp: payload.takerApp,
        takerCode: payload.takerCode,
        takenAt: payload.takenAt ? DateTime.fromJSDate(payload.takenAt) : DateTime.now(),
      })

      await outbound.save()

      return {
        message: 'Outbound berhasil ditandai sudah diambil',
        data: outbound,
      }
    } catch (error) {
      response.safeStatus(400)

      if (error instanceof Error) {
        return {
          message: error.message,
        }
      } else {
        return {
          message: 'Gagal menandadi sudah diambil',
        }
      }
    }
  }

  async store({ request, auth }: HttpContext) {
    const payload = await createOutboundValidator.validate(request.all())
    const createdBy = auth.user?.id

    const outbound = await db.transaction(async (trx) => {
      await this.assertWarehouseTypes(
        trx,
        payload.sourceWarehouseId,
        payload.destinationWarehouseId
      )

      const createdOutbound = new Outbound()
      createdOutbound.useTransaction(trx)
      createdOutbound.merge({
        outboundNumber: await this.generateOutboundNumber(trx),
        sourceWarehouseId: payload.sourceWarehouseId,
        destinationWarehouseId: payload.destinationWarehouseId,
        purchaseRequestId: payload.purchaseRequestId,
        status: OutboundStatus.draft,
        notes: payload.notes,
        createdBy,
      })
      await createdOutbound.save()

      if (payload.purchaseRequestId) {
        const purchaseRequest = await PurchaseRequest.query({ client: trx })
          .where('id', payload.purchaseRequestId)
          .preload('items')
          .firstOrFail()

        if (purchaseRequest.status !== PurchaseRequestStatus.approved) {
          throw new Error('Purchase request harus approved sebelum dibuat outbound')
        }

        if (
          purchaseRequest.sourceWarehouseId !== payload.sourceWarehouseId ||
          purchaseRequest.requesterWarehouseId !== payload.destinationWarehouseId
        ) {
          throw new Error('Gudang outbound tidak sesuai dengan purchase request')
        }

        await OutboundItem.createMany(
          purchaseRequest.items.map((item) => {
            const requestedQty = Number(item.approvedQty) > 0 ? item.approvedQty : item.requestedQty

            return {
              outboundId: createdOutbound.id,
              productId: item.productId,
              purchaseRequestItemId: item.id,
              requestedQtySnapshot: String(requestedQty),
              plannedQty: String(requestedQty),
              shippedQty: '0',
              notes: item.notes,
            }
          }),
          { client: trx }
        )
      }

      return createdOutbound
    })

    return Outbound.query()
      .where('id', outbound.id)
      .preload('sourceWarehouse')
      .preload('destinationWarehouse')
      .preload('purchaseRequest')
      .preload('items', (itemQuery) => {
        itemQuery.preload('product').preload('purchaseRequestItem').preload('units')
      })
      .firstOrFail()
  }

  async update({ params, request }: HttpContext) {
    const payload = await updateOutboundValidator.validate(request.all())
    const outbound = await Outbound.findOrFail(params.id)

    if (outbound.status !== OutboundStatus.draft) {
      throw new Error('Outbound sudah diproses')
    }

    if (payload.sourceWarehouseId || payload.destinationWarehouseId) {
      await db.transaction(async (trx) => {
        await this.assertWarehouseTypes(
          trx,
          payload.sourceWarehouseId ?? outbound.sourceWarehouseId,
          payload.destinationWarehouseId ?? outbound.destinationWarehouseId
        )
      })
    }

    outbound.merge(payload)
    await outbound.save()
    return outbound
  }

  async storeItem({ params, request }: HttpContext) {
    const payload = await createOutboundItemValidator.validate(request.all())

    const outbound = await Outbound.findOrFail(params.id)
    if (outbound.status !== OutboundStatus.draft) {
      throw new Error('Outbound sudah diproses')
    }

    let requestedQtySnapshot = payload.requestedQtySnapshot ?? 0

    if (payload.purchaseRequestItemId) {
      const prItem = await PurchaseRequestItem.query()
        .where('id', payload.purchaseRequestItemId)
        .where('productId', payload.productId)
        .preload('purchaseRequest')
        .firstOrFail()

      if (prItem.purchaseRequestId !== outbound.purchaseRequestId) {
        throw new Error('PR item tidak sesuai dengan outbound')
      }

      requestedQtySnapshot =
        Number(prItem.approvedQty) > 0 ? prItem.approvedQty : prItem.requestedQty
    }

    const item = await OutboundItem.create({
      outboundId: outbound.id,
      productId: payload.productId,
      purchaseRequestItemId: payload.purchaseRequestItemId,
      requestedQtySnapshot: String(requestedQtySnapshot),
      plannedQty: String(payload.plannedQty ?? requestedQtySnapshot),
      shippedQty: '0',
      varianceReason: payload.varianceReason,
      notes: payload.notes,
    })

    await item.load('product')
    await item.load('units')
    return item
  }

  async updateItem({ params, request }: HttpContext) {
    const payload = await updateOutboundItemValidator.validate(request.all())
    const item = await OutboundItem.query()
      .where('id', params.itemId)
      .where('outboundId', params.id)
      .preload('outbound')
      .firstOrFail()

    if (item.outbound.status !== OutboundStatus.draft) {
      throw new Error('Outbound sudah diproses')
    }

    item.merge({
      plannedQty: payload.plannedQty === undefined ? item.plannedQty : String(payload.plannedQty),
      varianceReason: payload.varianceReason,
      notes: payload.notes,
    })
    await item.save()
    return item
  }

  async deleteItem({ params }: HttpContext) {
    const trx = await db.transaction()

    try {
      const item = await OutboundItem.query({ client: trx })
        .where('id', params.itemId)
        .where('outboundId', params.id)
        .preload('outbound')
        .preload('units')
        .firstOrFail()

      if (item.outbound.status !== OutboundStatus.draft) {
        throw new Error('Outbound sudah diproses')
      }

      for (const unit of item.units) {
        await this.releaseUnit(trx, unit.stockUnitId)
      }

      await OutboundItemUnit.query({ client: trx }).where('outboundItemId', item.id).delete()
      await item.delete()
      await trx.commit()

      return { success: true }
    } catch (error) {
      await trx.rollback()
      throw error
    }
  }

  async scanUnit({ params, request }: HttpContext) {
    const payload = await scanOutboundUnitValidator.validate(request.all())
    const trx = await db.transaction()

    try {
      const item = await OutboundItem.query({ client: trx })
        .where('id', params.itemId)
        .where('outboundId', params.id)
        .preload('outbound')
        .firstOrFail()
      if (item.outbound.status !== OutboundStatus.draft) throw new Error('Outbound sudah diproses')

      const resolved = await StockBundleService.resolveForOperation(payload.qrValue, trx)
      if (resolved.units.some((unit) => unit.status !== StockUnitStatus.stored)) {
        throw new Error('Semua piece dalam QR harus berstatus stored sebelum dikirim')
      }
      if (resolved.units.some((unit) => unit.productId !== item.productId)) {
        throw new Error('Produk QR tidak sesuai dengan item outbound')
      }
      if (resolved.units.some((unit) => unit.warehouseId !== item.outbound.sourceWarehouseId)) {
        throw new Error('QR tidak berada di gudang asal outbound')
      }
      if (resolved.units.some((unit) => !unit.warehouseLocationId)) {
        throw new Error('QR belum memiliki lokasi penyimpanan')
      }

      const scanGroupId = randomUUID()
      const created: OutboundItemUnit[] = []
      for (const unit of resolved.units) {
        const outboundUnit = new OutboundItemUnit()
        outboundUnit.useTransaction(trx)
        outboundUnit.merge({
          outboundItemId: item.id,
          stockUnitId: unit.id,
          warehouseLocationId: unit.warehouseLocationId!,
          qrValue: unit.qrValue,
          scanGroupId,
          scannedBundleId: resolved.bundle?.id,
          scannedCode: resolved.code,
        })
        await outboundUnit.save()
        unit.useTransaction(trx)
        unit.status = StockUnitStatus.allocated
        await unit.save()
        created.push(outboundUnit)
      }

      const first = resolved.units[0]
      await StockService.syncLocationStock({
        trx,
        locationId: first.warehouseLocationId!,
        productId: first.productId,
        warehouseId: first.warehouseId,
      })
      await this.refreshItemQty(trx, item.id)
      await trx.commit()
      return {
        type: resolved.type,
        scanGroupId,
        scannedCode: resolved.code,
        quantity: created.length,
        units: created,
      }
    } catch (error) {
      await trx.rollback()
      throw error
    }
  }

  async deleteUnit({ params }: HttpContext) {
    const trx = await db.transaction()

    try {
      const outboundUnit = await OutboundItemUnit.query({ client: trx })
        .where('id', params.unitId)
        .preload('outboundItem', (itemQuery) => itemQuery.preload('outbound'))
        .firstOrFail()

      if (outboundUnit.outboundItem.outboundId !== params.id) {
        throw new Error('QR tidak sesuai dengan outbound')
      }

      if (outboundUnit.outboundItem.outbound.status !== OutboundStatus.draft) {
        throw new Error('Outbound sudah diproses')
      }

      const itemId = outboundUnit.outboundItemId
      const units = outboundUnit.scanGroupId
        ? await OutboundItemUnit.query({ client: trx })
            .where('outboundItemId', itemId)
            .where('scanGroupId', outboundUnit.scanGroupId)
        : [outboundUnit]
      for (const unit of units) await this.releaseUnit(trx, unit.stockUnitId)
      await OutboundItemUnit.query({ client: trx })
        .whereIn(
          'id',
          units.map((unit) => unit.id)
        )
        .delete()
      await this.refreshItemQty(trx, itemId)

      await trx.commit()
      return { success: true }
    } catch (error) {
      await trx.rollback()
      throw error
    }
  }

  async submit({ params, auth }: HttpContext) {
    const trx = await db.transaction()

    try {
      const outbound = await Outbound.query({ client: trx })
        .where('id', params.id)
        .preload('items', (itemQuery) => itemQuery.preload('units'))
        .firstOrFail()

      if (outbound.status !== OutboundStatus.draft) {
        throw new Error('Outbound sudah diproses')
      }

      const totalUnits = outbound.items.reduce((total, item) => total + item.units.length, 0)
      if (totalUnits < 1) {
        throw new Error('Belum ada QR yang discan')
      }

      for (const item of outbound.items) {
        const shippedQty = item.units.length
        const requestedQty = Number(item.requestedQtySnapshot)
        const hasVariance = shippedQty !== requestedQty
        const isUnrequested = !item.purchaseRequestItemId

        if ((hasVariance || isUnrequested) && !item.varianceReason) {
          throw new Error('Alasan variance wajib diisi untuk item lebih/kurang/tanpa PR')
        }
      }

      const shippedBy = auth.user?.id ?? outbound.createdBy ?? null
      const movementGroups = new Map<
        string,
        { productId: string; locationId: string; quantity: number; unitIds: string[] }
      >()

      for (const item of outbound.items) {
        for (const outboundUnit of item.units) {
          const stockUnit = await StockUnit.query({ client: trx })
            .where('id', outboundUnit.stockUnitId)
            .forUpdate()
            .firstOrFail()

          if (stockUnit.status !== StockUnitStatus.allocated) {
            throw new Error(`QR ${stockUnit.qrValue} tidak siap dikirim`)
          }

          const locationId = outboundUnit.warehouseLocationId
          const groupKey = `${item.productId}:${locationId}`
          const existing = movementGroups.get(groupKey)

          if (existing) {
            existing.quantity += 1
            existing.unitIds.push(stockUnit.id)
          } else {
            movementGroups.set(groupKey, {
              productId: item.productId,
              locationId,
              quantity: 1,
              unitIds: [stockUnit.id],
            })
          }

          stockUnit.useTransaction(trx)
          stockUnit.merge({
            status: StockUnitStatus.shipped,
            warehouseLocationId: null,
          })
          await stockUnit.save()
        }

        item.useTransaction(trx)
        item.shippedQty = String(item.units.length)
        await item.save()
      }

      for (const group of movementGroups.values()) {
        await this.createStockMovement(trx, {
          productId: group.productId,
          warehouseId: outbound.sourceWarehouseId,
          quantity: String(group.quantity),
          movementType: MovementType.transfer_out,
          referenceType: StockMovementRefType.outbound,
          referenceId: outbound.id,
          fromLocationId: group.locationId,
          createdBy: shippedBy,
        })

        await StockService.syncLocationStock({
          trx,
          locationId: group.locationId,
          productId: group.productId,
          warehouseId: outbound.sourceWarehouseId,
        })
      }

      outbound.useTransaction(trx)
      outbound.merge({
        status: OutboundStatus.submitted,
        shippedBy,
        shippedAt: DateTime.now(),
      })
      await outbound.save()

      await this.refreshLinkedPurchaseRequests(trx, outbound.items)

      await trx.commit()
      return { success: true }
    } catch (error) {
      await trx.rollback()
      throw error
    }
  }

  async cancel({ params }: HttpContext) {
    const trx = await db.transaction()

    try {
      const outbound = await Outbound.query({ client: trx })
        .where('id', params.id)
        .preload('items', (itemQuery) => itemQuery.preload('units'))
        .firstOrFail()

      if (outbound.status !== OutboundStatus.draft) {
        throw new Error('Hanya outbound draft yang bisa dibatalkan')
      }

      for (const item of outbound.items) {
        for (const unit of item.units) {
          await this.releaseUnit(trx, unit.stockUnitId)
        }
        await OutboundItemUnit.query({ client: trx }).where('outboundItemId', item.id).delete()
        item.useTransaction(trx)
        item.shippedQty = '0'
        await item.save()
      }

      outbound.useTransaction(trx)
      outbound.status = OutboundStatus.cancelled
      await outbound.save()

      await trx.commit()
      return { success: true }
    } catch (error) {
      await trx.rollback()
      throw error
    }
  }

  private async assertWarehouseTypes(
    trx: TransactionClientContract,
    sourceWarehouseId: string,
    destinationWarehouseId: string
  ) {
    if (sourceWarehouseId === destinationWarehouseId) {
      throw new Error('Gudang asal dan tujuan harus berbeda')
    }

    const source = await Warehouse.query({ client: trx })
      .where('id', sourceWarehouseId)
      .firstOrFail()
    const destination = await Warehouse.query({ client: trx })
      .where('id', destinationWarehouseId)
      .firstOrFail()

    if (source.type !== WarehouseType.main) {
      throw new Error('Gudang asal outbound harus gudang utama')
    }

    if (destination.type !== WarehouseType.branch) {
      throw new Error('Gudang tujuan outbound harus gudang cabang')
    }
  }

  private async releaseUnit(trx: TransactionClientContract, stockUnitId: string) {
    const stockUnit = await StockUnit.query({ client: trx })
      .where('id', stockUnitId)
      .forUpdate()
      .firstOrFail()

    if (stockUnit.status === StockUnitStatus.allocated) {
      stockUnit.useTransaction(trx)
      stockUnit.status = StockUnitStatus.stored
      await stockUnit.save()

      if (stockUnit.warehouseLocationId) {
        await StockService.syncLocationStock({
          trx,
          locationId: stockUnit.warehouseLocationId,
          productId: stockUnit.productId,
          warehouseId: stockUnit.warehouseId,
        })
      }
    }
  }

  private async refreshItemQty(trx: TransactionClientContract, itemId: string) {
    const [{ total }] = await trx
      .from('outbound_item_units')
      .where('outbound_item_id', itemId)
      .count('*', 'total')

    await OutboundItem.query({ client: trx })
      .where('id', itemId)
      .update({
        shippedQty: String(Number(total)),
      })
  }

  private async refreshLinkedPurchaseRequests(
    trx: TransactionClientContract,
    outboundItems: OutboundItem[]
  ) {
    const purchaseRequestItemIds = outboundItems
      .map((item) => item.purchaseRequestItemId)
      .filter((id): id is string => Boolean(id))

    if (!purchaseRequestItemIds.length) {
      return
    }

    const purchaseRequestIds = new Set<string>()

    for (const itemId of purchaseRequestItemIds) {
      const [{ total }] = await trx
        .from('outbound_items')
        .join('outbounds', 'outbounds.id', '=', 'outbound_items.outbound_id')
        .where('outbound_items.purchase_request_item_id', itemId)
        .where('outbounds.status', OutboundStatus.submitted)
        .sum('outbound_items.shipped_qty', 'total')

      const purchaseRequestItem = await PurchaseRequestItem.query({ client: trx })
        .where('id', itemId)
        .firstOrFail()

      purchaseRequestItem.useTransaction(trx)
      purchaseRequestItem.fulfilledQty = Number(total ?? 0)
      await purchaseRequestItem.save()

      purchaseRequestIds.add(purchaseRequestItem.purchaseRequestId)
    }

    for (const purchaseRequestId of purchaseRequestIds) {
      const purchaseRequest = await PurchaseRequest.query({ client: trx })
        .where('id', purchaseRequestId)
        .preload('items')
        .firstOrFail()

      const fulfilled = purchaseRequest.items.every((item) => {
        const targetQty =
          Number(item.approvedQty) > 0 ? Number(item.approvedQty) : Number(item.requestedQty)
        return Number(item.fulfilledQty) >= targetQty
      })

      purchaseRequest.useTransaction(trx)
      purchaseRequest.status = fulfilled
        ? PurchaseRequestStatus.fulfilled
        : PurchaseRequestStatus.approved
      await purchaseRequest.save()
    }
  }

  private async createStockMovement(
    trx: TransactionClientContract,
    payload: Partial<StockMovement>
  ) {
    const movement = new StockMovement()
    movement.useTransaction(trx)
    movement.merge(payload)
    await movement.save()
  }

  private async generateOutboundNumber(trx: TransactionClientContract) {
    const today = DateTime.now()
    const prefix = `OUT/${today.toFormat('yyyyLLdd')}`
    const [{ total }] = await trx
      .from('outbounds')
      .whereILike('outbound_number', `${prefix}%`)
      .count('*', 'total')
    const sequence = Number(total) + 1

    return `${prefix}/${String(sequence).padStart(4, '0')}`
  }
}
