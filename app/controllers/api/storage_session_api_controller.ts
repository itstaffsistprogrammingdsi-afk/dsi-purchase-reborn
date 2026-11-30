import StorageSession from '#models/storage_session'
import StorageSessionItem from '#models/storage_session_item'
import StoragePolicy from '#policies/storage_policy'
import StockMovement from '#models/stock_movement'
import StockUnit from '#models/stock_unit'
import { StockService } from '#services/stock_service'
import StockBundleService from '#services/stock_bundle_service'
import {
  MovementType,
  StockMovementRefType,
  StockUnitStatus,
  StorageSessionStatus,
} from '#types/enum.type'
import {
  addStorageSessionItemValidator,
  createStorageSessionValidator,
  updateStorageSessionValidator,
  updateStorageSessionItemValidator,
} from '#validators/storage_session'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'
import { randomUUID } from 'node:crypto'

export default class StorageSessionApiController {
  async index({ request, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('view')

    const warehouseId = request.input('warehouseId')
    const status = request.input('status')
    const withItems = request.input('withItems')
    const limit = Math.min(Number(request.input('limit', 30)) || 30, 100)

    const query = StorageSession.query()
      .withCount('items')
      .orderBy('startedAt', 'desc')
      .limit(limit)

    if (warehouseId) {
      query.where('warehouseId', warehouseId)
    }

    if (status) {
      query.where('status', status)
    }

    if (withItems) {
      query.preload('items')
    }

    query.preload('warehouse').preload('location').preload('starter')

    return await query
  }

  async show({ params, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('view')

    return StorageSession.query()
      .where('id', params.id)
      .preload('items', (itemQuery) => {
        itemQuery
          .preload('stockUnit')
          .preload('product')
          .preload('purchaseDetail')
          .preload('scannedBundle')
      })
      .preload('warehouse')
      .preload('location')
      .preload('starter')
      .preload('submitter')
      .firstOrFail()
  }

  async store({ request, auth, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('create')

    const payload = await createStorageSessionValidator.validate(request.all())
    const startedBy = auth.user?.id

    if (!startedBy) {
      throw new Error('User tidak ditemukan')
    }

    const session = await db.transaction(async (trx) => {
      const createdSession = new StorageSession()
      createdSession.useTransaction(trx)
      createdSession.merge({
        sessionNumber: await this.generateSessionNumber(trx),
        warehouseId: payload.warehouseId,
        warehouseLocationId: payload.warehouseLocationId,
        conditionStatus: payload.conditionStatus,
        expiredDate: payload.expiredDate ? DateTime.fromJSDate(payload.expiredDate) : null,
        notes: payload.notes,
        startedBy,
        startedAt: DateTime.now(),
        status: StorageSessionStatus.draft,
      })
      await createdSession.save()
      return createdSession
    })

    return session
  }

  async update({ params, request, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('edit')

    const payload = await updateStorageSessionValidator.validate(request.all())
    const session = await StorageSession.findOrFail(params.id)

    if (session.status !== StorageSessionStatus.draft) {
      throw new Error('Session penyimpanan sudah diproses')
    }

    session.merge({
      warehouseId: payload.warehouseId ?? session.warehouseId,
      warehouseLocationId: payload.warehouseLocationId ?? session.warehouseLocationId,
      conditionStatus: payload.conditionStatus ?? session.conditionStatus,
      expiredDate: payload.expiredDate
        ? DateTime.fromJSDate(payload.expiredDate)
        : session.expiredDate,
      notes: payload.notes ?? session.notes,
    })

    await session.save()
    return session
  }

  async storeItem({ params, request, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('edit')
    const payload = await addStorageSessionItemValidator.validate(request.all())
    const trx = await db.transaction()

    try {
      const session = await StorageSession.query({ client: trx })
        .where('id', params.id)
        .preload('items')
        .firstOrFail()
      if (session.status !== StorageSessionStatus.draft) {
        throw new Error('Session penyimpanan sudah diproses')
      }

      const resolved = await StockBundleService.resolveForOperation(payload.qrValue, trx)
      if (resolved.units.some((unit) => unit.status !== StockUnitStatus.issued)) {
        throw new Error('Semua piece dalam QR harus berstatus issued sebelum disimpan')
      }
      const existingIds = new Set(session.items.map((item) => item.stockUnitId))
      if (resolved.units.some((unit) => existingIds.has(unit.id))) {
        throw new Error('Sebagian atau seluruh QR sudah ada di sesi penyimpanan ini')
      }

      const scanGroupId = randomUUID()
      const items: StorageSessionItem[] = []
      for (const unit of resolved.units) {
        const item = new StorageSessionItem()
        item.useTransaction(trx)
        item.merge({
          storageSessionId: session.id,
          stockUnitId: unit.id,
          productId: unit.productId,
          purchaseDetailId: unit.purchaseDetailId,
          qrValue: unit.qrValue,
          scanGroupId,
          scannedBundleId: resolved.bundle?.id,
          scannedCode: resolved.code,
          conditionNotes: session.conditionStatus === 'bad' ? unit.conditionNotes : null,
        })
        await item.save()
        items.push(item)
      }
      await trx.commit()
      return {
        type: resolved.type,
        scanGroupId,
        scannedCode: resolved.code,
        quantity: items.length,
        items,
      }
    } catch (error) {
      await trx.rollback()
      throw error
    }
  }

  async deleteItem({ params, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('edit')

    const trx = await db.transaction()

    try {
      const session = await StorageSession.query({ client: trx })
        .where('id', params.id)
        .firstOrFail()

      if (session.status !== StorageSessionStatus.draft) {
        throw new Error('Session penyimpanan sudah diproses')
      }

      const item = await StorageSessionItem.query({ client: trx })
        .where('id', params.itemId)
        .where('storageSessionId', session.id)
        .firstOrFail()

      if (item.scanGroupId) {
        await StorageSessionItem.query({ client: trx })
          .where('storageSessionId', session.id)
          .where('scanGroupId', item.scanGroupId)
          .delete()
      } else {
        await item.delete()
      }
      await trx.commit()
      return { success: true }
    } catch (error) {
      await trx.rollback()
      throw error
    }
  }

  async updateItem({ params, request, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('edit')

    const payload = await updateStorageSessionItemValidator.validate(request.all())
    const session = await StorageSession.findOrFail(params.id)

    if (session.status !== StorageSessionStatus.draft) {
      throw new Error('Session penyimpanan sudah diproses')
    }

    const item = await StorageSessionItem.query()
      .where('id', params.itemId)
      .where('storageSessionId', session.id)
      .firstOrFail()

    const conditionNotes = payload.conditionNotes?.trim() || null
    if (item.scanGroupId) {
      await StorageSessionItem.query()
        .where('storageSessionId', session.id)
        .where('scanGroupId', item.scanGroupId)
        .update({ conditionNotes })
    } else {
      item.conditionNotes = conditionNotes
      await item.save()
    }
    return item
  }

  async destroy({ params, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('delete')

    const session = await StorageSession.findOrFail(params.id)

    if (session.status === StorageSessionStatus.submitted) {
      throw new Error('Session yang sudah disubmit tidak bisa dihapus')
    }

    await session.related('items').query().delete()
    await session.delete()

    return { success: true }
  }

  async submit({ params, auth, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('submit')

    const trx = await db.transaction()

    try {
      const session = await StorageSession.query({ client: trx })
        .where('id', params.id)
        .preload('items')
        .firstOrFail()

      if (session.status !== StorageSessionStatus.draft) {
        throw new Error('Session penyimpanan sudah diproses')
      }

      if (!session.items.length) {
        throw new Error('Belum ada item yang discan')
      }

      if (
        session.conditionStatus === 'bad' &&
        session.items.some((item) => !item.conditionNotes?.trim())
      ) {
        throw new Error('Semua item bad harus diisi detail kerusakan sebelum submit')
      }

      const submittedBy = auth.user?.id ?? session.startedBy
      const grouped = new Map<string, { productId: string; unitIds: string[] }>()
      const lockedUnits = new Map<string, StockUnit>()

      for (const item of session.items) {
        const unit = await StockUnit.query({ client: trx })
          .where('id', item.stockUnitId)
          .forUpdate()
          .firstOrFail()

        if (unit.status === StockUnitStatus.stored) {
          throw new Error(`QR ${unit.qrValue} sudah pernah disimpan`)
        }

        lockedUnits.set(unit.id, unit)

        const existing = grouped.get(unit.productId)
        if (existing) {
          existing.unitIds.push(unit.id)
        } else {
          grouped.set(unit.productId, {
            productId: unit.productId,
            unitIds: [unit.id],
          })
        }
      }

      for (const group of grouped.values()) {
        await this.createStockMovement(trx, {
          productId: group.productId,
          warehouseId: session.warehouseId,
          quantity: String(group.unitIds.length),
          movementType: MovementType.purchase_in,
          referenceType: StockMovementRefType.storage_session,
          referenceId: session.id,
          toLocationId: session.warehouseLocationId,
          createdBy: submittedBy,
        })

        await StockService.upsertStock({
          trx,
          locationId: session.warehouseLocationId,
          productId: group.productId,
          warehouseId: session.warehouseId,
          qtyDelta: group.unitIds.length,
        })
      }

      for (const item of session.items) {
        const unit = lockedUnits.get(item.stockUnitId)

        if (!unit) {
          throw new Error(`QR ${item.qrValue} tidak ditemukan`)
        }

        unit.useTransaction(trx)
        unit.merge({
          warehouseId: session.warehouseId,
          warehouseLocationId: session.warehouseLocationId,
          conditionStatus: session.conditionStatus,
          conditionNotes:
            session.conditionStatus === 'bad' ? item.conditionNotes?.trim() || null : null,
          expiredDate: session.expiredDate ?? null,
          status: StockUnitStatus.stored,
          storedAt: DateTime.now(),
          storedBy: submittedBy,
        })
        await unit.save()
      }

      session.useTransaction(trx)
      session.merge({
        status: StorageSessionStatus.submitted,
        submittedBy,
        submittedAt: DateTime.now(),
      })
      await session.save()

      await trx.commit()
      return { success: true }
    } catch (error) {
      await trx.rollback()
      throw error
    }
  }

  private async createStockMovement(
    trx: TransactionClientContract,
    payload: Partial<StockMovement>
  ) {
    const stockMovement = new StockMovement()
    stockMovement.useTransaction(trx)
    stockMovement.merge(payload)
    await stockMovement.save()
  }

  private async generateSessionNumber(trx: TransactionClientContract) {
    const today = DateTime.now()
    const prefix = `STR/${today.toFormat('yyyyLLdd')}`
    const [{ total }] = await trx
      .from('storage_sessions')
      .whereILike('session_number', `${prefix}%`)
      .count('*', 'total')
    const sequence = Number(total) + 1

    return `${prefix}/${String(sequence).padStart(4, '0')}`
  }
}
