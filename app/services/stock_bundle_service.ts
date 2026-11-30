import InboundItem from '#models/inbound_item'
import StockBundle from '#models/stock_bundle'
import StockUnit from '#models/stock_unit'
import StorageSessionItem from '#models/storage_session_item'
import { StockUnitStatus, StorageSessionStatus } from '#types/enum.type'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'
import { randomUUID } from 'node:crypto'

export function assertBundleQuantities(totalPieces: number, quantities: number[]) {
  if (!Number.isInteger(totalPieces) || totalPieces < 1) {
    throw new Error('Received qty harus berupa jumlah piece bulat')
  }
  if (
    quantities.length < 1 ||
    quantities.some((quantity) => !Number.isInteger(quantity) || quantity < 1)
  ) {
    throw new Error('Isi setiap bundle harus berupa bilangan bulat positif')
  }
  if (quantities.reduce((sum, quantity) => sum + quantity, 0) !== totalPieces) {
    throw new Error('Total isi bundle harus sama dengan received qty (' + totalPieces + ')')
  }
}

type ResolvedStockIdentifier = {
  type: 'piece' | 'bundle'
  code: string
  bundle: StockBundle | null
  units: StockUnit[]
}

export default class StockBundleService {
  static async generate(inboundItemId: string, quantities: number[], createdBy?: string) {
    return db.transaction(async (trx) => {
      const inboundItem = await InboundItem.query({ client: trx })
        .where('id', inboundItemId)
        .preload('inbound')
        .preload('purchaseDetail', (query) => {
          query.preload('purchase').preload('product', (productQuery) => {
            productQuery.preload('category')
          })
        })
        .forUpdate()
        .firstOrFail()

      const totalPieces = Number(inboundItem.receivedQty)
      assertBundleQuantities(totalPieces, quantities)

      const existingBundles = await StockBundle.query({ client: trx })
        .where('inboundItemId', inboundItem.id)
        .whereNull('parentBundleId')
        .orderBy('createdAt', 'asc')

      if (existingBundles.length) {
        const existingQuantities = existingBundles.map((bundle) => bundle.initialPieceCount)
        if (JSON.stringify(existingQuantities) !== JSON.stringify(quantities)) {
          throw new Error('Bundle untuk inbound item ini sudah dibuat dan tidak dapat diganti')
        }
        return this.loadMany(
          existingBundles.map((bundle) => bundle.id),
          trx
        )
      }

      let units = await StockUnit.query({ client: trx })
        .where('inboundItemId', inboundItem.id)
        .orderBy('pieceNo', 'asc')
        .forUpdate()

      if (units.length > totalPieces) {
        throw new Error('Jumlah stock unit melebihi received qty')
      }
      if (units.some((unit) => unit.status !== StockUnitStatus.issued || unit.bundleId)) {
        throw new Error('Bundle hanya dapat dibuat sebelum piece diproses ke penyimpanan')
      }

      for (let pieceNo = units.length + 1; pieceNo <= totalPieces; pieceNo++) {
        const unit = new StockUnit()
        unit.useTransaction(trx)
        unit.merge({
          inboundItemId: inboundItem.id,
          purchaseDetailId: inboundItem.purchaseDetailId,
          productId: inboundItem.purchaseDetail.productId,
          warehouseId: inboundItem.inbound.warehouseId,
          pieceNo,
          qrValue: `PCS/${randomUUID()}`,
          status: StockUnitStatus.issued,
        })
        await unit.save()
      }

      units = await StockUnit.query({ client: trx })
        .where('inboundItemId', inboundItem.id)
        .orderBy('pieceNo', 'asc')
        .forUpdate()

      const bundleIds: string[] = []
      let cursor = 0
      for (const quantity of quantities) {
        const bundle = await this.createBundle(trx, {
          inboundItemId: inboundItem.id,
          pieceCount: quantity,
          createdBy,
        })
        const memberIds = units.slice(cursor, cursor + quantity).map((unit) => unit.id)
        await StockUnit.query({ client: trx })
          .whereIn('id', memberIds)
          .update({ bundleId: bundle.id })
        bundleIds.push(bundle.id)
        cursor += quantity
      }

      return this.loadMany(bundleIds, trx)
    })
  }

  static async listForInboundItem(inboundItemId: string) {
    return StockBundle.query()
      .where('inboundItemId', inboundItemId)
      // A split retires the original bundle and creates active child bundles.
      // Listing only root bundles would therefore return the retired parent
      // and hide the bundles that now contain the pieces.
      .where('status', 'active')
      .preload('units', (query) => query.orderBy('pieceNo', 'asc'))
      .orderBy('createdAt', 'asc')
  }

  static async findByCode(code: string) {
    return StockBundle.query()
      .where('qrValue', code)
      .preload('units', (query) => {
        query.orderBy('pieceNo', 'asc').preload('location').preload('warehouse')
      })
      .preload('inboundItem', (query) => {
        query.preload('inbound').preload('purchaseDetail', (detailQuery) => {
          detailQuery.preload('purchase').preload('product')
        })
      })
      .preload('parent')
      .preload('children', (query) => query.preload('units'))
      .firstOrFail()
  }

  static async resolveForOperation(
    code: string,
    trx: TransactionClientContract
  ): Promise<ResolvedStockIdentifier> {
    const bundle = await StockBundle.query({ client: trx })
      .where('qrValue', code)
      .forUpdate()
      .first()

    if (bundle) {
      if (bundle.status !== 'active') {
        throw new Error('Bundle QR sudah tidak aktif karena telah di-split')
      }
      const units = await StockUnit.query({ client: trx })
        .where('bundleId', bundle.id)
        .orderBy('pieceNo', 'asc')
        .forUpdate()
      if (!units.length) throw new Error('Bundle tidak memiliki piece aktif')
      this.assertHomogeneous(units)
      return { type: 'bundle', code, bundle, units }
    }

    const unit = await StockUnit.query({ client: trx })
      .where('qrValue', code)
      .forUpdate()
      .firstOrFail()
    if (unit.bundleId) {
      throw new Error(
        'Piece berada dalam bundle aktif. Scan bundle atau split bundle terlebih dahulu'
      )
    }
    return { type: 'piece', code, bundle: null, units: [unit] }
  }

  static async split(bundleId: string, quantity: number, userId?: string) {
    return db.transaction(async (trx) => {
      const bundle = await StockBundle.query({ client: trx })
        .where('id', bundleId)
        .forUpdate()
        .firstOrFail()
      if (bundle.status !== 'active') throw new Error('Bundle sudah tidak aktif')

      const units = await StockUnit.query({ client: trx })
        .where('bundleId', bundle.id)
        .orderBy('pieceNo', 'asc')
        .forUpdate()
      if (!Number.isInteger(quantity) || quantity < 1 || quantity >= units.length) {
        throw new Error(`Jumlah split harus antara 1 dan ${Math.max(units.length - 1, 1)}`)
      }
      this.assertHomogeneous(units)
      if (
        units[0].status !== StockUnitStatus.issued &&
        units[0].status !== StockUnitStatus.stored
      ) {
        throw new Error('Bundle hanya dapat di-split saat berstatus issued atau stored')
      }

      const pendingStorageItem = await StorageSessionItem.query({ client: trx })
        .whereIn(
          'stockUnitId',
          units.map((unit) => unit.id)
        )
        .whereHas('session', (query) => query.where('status', StorageSessionStatus.draft))
        .first()
      if (pendingStorageItem) throw new Error('Bundle sedang digunakan pada draft penyimpanan')

      const selected = await this.createBundle(trx, {
        inboundItemId: bundle.inboundItemId,
        parentBundleId: bundle.id,
        pieceCount: quantity,
        createdBy: userId,
      })
      const remainder = await this.createBundle(trx, {
        inboundItemId: bundle.inboundItemId,
        parentBundleId: bundle.id,
        pieceCount: units.length - quantity,
        createdBy: userId,
      })

      await StockUnit.query({ client: trx })
        .whereIn(
          'id',
          units.slice(0, quantity).map((unit) => unit.id)
        )
        .update({ bundleId: selected.id })
      await StockUnit.query({ client: trx })
        .whereIn(
          'id',
          units.slice(quantity).map((unit) => unit.id)
        )
        .update({ bundleId: remainder.id })

      bundle.useTransaction(trx)
      bundle.merge({ status: 'split', retiredBy: userId, retiredAt: DateTime.now() })
      await bundle.save()
      return this.loadMany([selected.id, remainder.id], trx)
    })
  }

  private static assertHomogeneous(units: StockUnit[]) {
    const first = units[0]
    const fields: (keyof StockUnit)[] = [
      'inboundItemId',
      'productId',
      'purchaseDetailId',
      'status',
      'warehouseId',
      'warehouseLocationId',
      'conditionStatus',
      'expiredDate',
    ]
    const differs = units.some((unit) =>
      fields.some((field) => String(unit[field] ?? '') !== String(first[field] ?? ''))
    )
    if (differs) throw new Error('Isi bundle tidak lagi memiliki status atau lokasi yang sama')
  }

  private static async createBundle(
    trx: TransactionClientContract,
    data: { inboundItemId: string; parentBundleId?: string; pieceCount: number; createdBy?: string }
  ) {
    const bundle = new StockBundle()
    bundle.useTransaction(trx)
    bundle.merge({
      qrValue: `BND/${randomUUID()}`,
      inboundItemId: data.inboundItemId,
      parentBundleId: data.parentBundleId,
      initialPieceCount: data.pieceCount,
      status: 'active',
      createdBy: data.createdBy,
    })
    await bundle.save()
    return bundle
  }

  private static async loadMany(ids: string[], trx: TransactionClientContract) {
    return StockBundle.query({ client: trx })
      .whereIn('id', ids)
      .preload('units', (query) => query.orderBy('pieceNo', 'asc'))
      .orderBy('createdAt', 'asc')
  }
}
