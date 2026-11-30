import StockMovement from '#models/stock_movement'
import Stock from '#models/stock'
import WarehouseLocation from '#models/warehouse_location'
import { StockService } from '#services/stock_service'
import StockBundleService from '#services/stock_bundle_service'
import {
  createInterWarehouseTransferValidator,
  createStockMovementValidator,
} from '#validators/stock_movement'
import { MovementType, StockMovementRefType, StockUnitStatus } from '#types/enum.type'
import type { HttpContext } from '@adonisjs/core/http'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import db from '@adonisjs/lucid/services/db'
import { randomUUID } from 'node:crypto'

export default class StockMovementApiController {
  async index({ request }: HttpContext) {
    const referenceId = request.input('referenceId')
    const withWarehouse = request.input('withWarehouse')
    const withZone = request.input('withZone')
    const withToLocation = request.input('withToLocation')
    const limit = Math.min(Number(request.input('limit', 30)) || 30, 200)

    const query = StockMovement.query()

    if (referenceId) {
      query.where('referenceId', referenceId)
    }

    if (withWarehouse) {
      query.preload('warehouse')
    }

    if (withZone) {
      query.preload('toLocation', (locationQuery) => locationQuery.preload('zone'))
    } else if (withToLocation) {
      query.preload('toLocation')
    }

    query.limit(limit)
    const data = await query
    const finalData = data.map((movement) => {
      const serialized = movement.serialize()
      if (withZone) {
        serialized.zone = (serialized.toLocation as { zone?: unknown } | undefined)?.zone as never
      }
      return serialized
    })

    return finalData
  }

  async store({ request, auth }: HttpContext) {
    const payload = await createStockMovementValidator.validate(request.all())
    const createdBy = auth.user?.id

    if (
      payload.referenceType === StockMovementRefType.internal_transfer &&
      payload.qrValues?.length
    ) {
      return this.storeQrTransfer({ ...payload, qrValues: payload.qrValues }, createdBy)
    }

    if (!payload.productId || !payload.quantity) {
      throw new Error('Product dan quantity wajib diisi untuk transfer aggregate')
    }

    const qty = Number(payload.quantity)

    if (qty <= 0) {
      throw new Error('Stock movement quantity must be greater than zero')
    }

    const trx = await db.transaction()

    try {
      let toLocationId = payload.toLocationId
      if (payload.referenceType === StockMovementRefType.internal_transfer) {
        if (!payload.fromLocationId || (!payload.toLocationId && !payload.toLocationQr)) {
          throw new Error('Internal transfer requires both source and destination locations')
        }

        toLocationId = payload.toLocationQr
          ? (await this.resolveLocation(payload.toLocationQr, payload.warehouseId, trx)).id
          : payload.toLocationId!

        if (payload.fromLocationId === toLocationId) {
          throw new Error('Internal transfer source and destination locations must be different')
        }

        const referenceId = payload.referenceId ?? randomUUID()

        await this.createMovement(trx, {
          ...payload,
          referenceId,
          movementType: MovementType.transfer_out,
          createdBy,
          toLocationId,
        })

        await this.createMovement(trx, {
          ...payload,
          referenceId,
          movementType: MovementType.transfer_in,
          createdBy,
          toLocationId,
        })
      } else {
        await this.createMovement(trx, {
          ...payload,
          createdBy,
        })
      }

      await StockService.moveStock({
        toLocationId,
        fromLocationId: payload.fromLocationId,
        qtyDelta: qty,
        productId: payload.productId,
        warehouseId: payload.warehouseId,
        trx,
      })

      await trx.commit()
      return { success: true }
    } catch (error) {
      await trx.rollback()
      throw error
    }
  }

  private async storeQrTransfer(
    payload: {
      qrValues: string[]
      warehouseId: string
      fromLocationId?: string
      toLocationQr?: string
      referenceType: string
    },
    createdBy?: string
  ) {
    if (!payload.fromLocationId || !payload.toLocationQr) {
      throw new Error('Internal transfer requires both source and destination locations')
    }
    const trx = await db.transaction()
    try {
      const sourceLocation = await WarehouseLocation.query({ client: trx })
        .where('id', payload.fromLocationId)
        .whereHas('zone', (query) => query.where('warehouseId', payload.warehouseId))
        .first()
      if (!sourceLocation) throw new Error('Lokasi sumber tidak ditemukan di gudang ini')

      const destinationLocation = await this.resolveLocation(
        payload.toLocationQr,
        payload.warehouseId,
        trx
      )
      if (payload.fromLocationId === destinationLocation.id) {
        throw new Error('Internal transfer source and destination locations must be different')
      }

      const resolvedItems = []
      const unitIds = new Set<string>()
      for (const qrValue of payload.qrValues) {
        const resolved = await StockBundleService.resolveForOperation(qrValue, trx)
        for (const unit of resolved.units) {
          if (unitIds.has(unit.id)) {
            throw new Error('QR yang sama atau piece yang tumpang tindih tidak dapat ditransfer')
          }
          unitIds.add(unit.id)
          if (unit.status !== StockUnitStatus.stored) {
            throw new Error(`QR ${qrValue} harus berstatus stored sebelum ditransfer`)
          }
          if (unit.warehouseId !== payload.warehouseId) {
            throw new Error(`QR ${qrValue} berada di gudang yang berbeda`)
          }
          if (unit.warehouseLocationId !== payload.fromLocationId) {
            throw new Error(`QR ${qrValue} tidak berada di lokasi sumber`)
          }
          resolvedItems.push(unit)
        }
      }

      const referenceId = randomUUID()
      const quantities = new Map<string, number>()
      for (const unit of resolvedItems) {
        quantities.set(unit.productId, (quantities.get(unit.productId) ?? 0) + 1)
        unit.useTransaction(trx)
        unit.warehouseLocationId = destinationLocation.id
        await unit.save()
      }

      for (const [productId, quantity] of quantities) {
        await this.createMovement(trx, {
          productId,
          warehouseId: payload.warehouseId,
          quantity: String(quantity),
          movementType: MovementType.transfer_out,
          referenceType: StockMovementRefType.internal_transfer,
          referenceId,
          fromLocationId: payload.fromLocationId,
          toLocationId: destinationLocation.id,
          createdBy,
        })
        await this.createMovement(trx, {
          productId,
          warehouseId: payload.warehouseId,
          quantity: String(quantity),
          movementType: MovementType.transfer_in,
          referenceType: StockMovementRefType.internal_transfer,
          referenceId,
          fromLocationId: payload.fromLocationId,
          toLocationId: destinationLocation.id,
          createdBy,
        })
        await StockService.syncLocationStock({
          trx,
          locationId: payload.fromLocationId,
          productId,
          warehouseId: payload.warehouseId,
        })
        await StockService.syncLocationStock({
          trx,
          locationId: destinationLocation.id,
          productId,
          warehouseId: payload.warehouseId,
        })
      }

      await trx.commit()
      return { success: true, referenceId, quantities: Object.fromEntries(quantities) }
    } catch (error) {
      await trx.rollback()
      throw error
    }
  }

  private async resolveLocation(
    value: string,
    warehouseId: string,
    trx: TransactionClientContract
  ) {
    const location = await WarehouseLocation.query({ client: trx })
      .whereHas('zone', (query) => query.where('warehouseId', warehouseId))
      .where((query) => query.where('id', value).orWhere('code', value))
      .first()

    if (!location) throw new Error('QR lokasi tujuan tidak ditemukan di gudang ini')
    return location
  }

  async interWarehouseTransfer({ request, auth }: HttpContext) {
    const payload = await createInterWarehouseTransferValidator.validate(request.all())
    const qty = Number(payload.quantity)
    const createdBy = auth.user?.id

    if (qty <= 0) {
      throw new Error('Stock movement quantity must be greater than zero')
    }

    if (payload.fromWarehouseId === payload.toWarehouseId) {
      throw new Error('Gudang asal dan gudang tujuan harus berbeda')
    }

    const destinationLocation = await WarehouseLocation.query()
      .where('id', payload.toLocationId)
      .whereHas('zone', (query) => {
        query.where('warehouseId', payload.toWarehouseId)
      })
      .first()

    if (!destinationLocation) {
      throw new Error('Lokasi tujuan tidak ditemukan di gudang tujuan')
    }

    const sourceStocks = await Stock.query()
      .where('warehouseId', payload.fromWarehouseId)
      .where('productId', payload.productId)
      .whereRaw('CAST(quantity AS DECIMAL) > 0')
      .orderBy('quantity', 'desc')

    const availableQty = sourceStocks.reduce((total, stock) => total + Number(stock.quantity), 0)

    if (availableQty < qty) {
      throw new Error(`Stok tidak cukup. Tersedia: ${availableQty}, dibutuhkan: ${qty}`)
    }

    const referenceId = randomUUID()
    let remainingQty = qty
    const trx = await db.transaction()

    try {
      for (const stock of sourceStocks) {
        if (remainingQty <= 0) {
          break
        }

        const stockQty = Number(stock.quantity)
        const transferQty = Math.min(stockQty, remainingQty)

        await this.createMovement(trx, {
          productId: payload.productId,
          warehouseId: payload.fromWarehouseId,
          quantity: transferQty.toString(),
          movementType: MovementType.transfer_out,
          referenceType: StockMovementRefType.inter_warehouse_transfer,
          referenceId,
          fromLocationId: stock.warehouseLocationId,
          toLocationId: payload.toLocationId,
          createdBy,
        })

        await StockService.upsertStock({
          trx,
          locationId: stock.warehouseLocationId,
          productId: payload.productId,
          warehouseId: payload.fromWarehouseId,
          qtyDelta: -transferQty,
        })

        remainingQty -= transferQty
      }

      await this.createMovement(trx, {
        productId: payload.productId,
        warehouseId: payload.toWarehouseId,
        quantity: qty.toString(),
        movementType: MovementType.transfer_in,
        referenceType: StockMovementRefType.inter_warehouse_transfer,
        referenceId,
        toLocationId: payload.toLocationId,
        createdBy,
      })

      await StockService.upsertStock({
        trx,
        locationId: payload.toLocationId,
        productId: payload.productId,
        warehouseId: payload.toWarehouseId,
        qtyDelta: qty,
      })

      await trx.commit()
      return { success: true, referenceId }
    } catch (error) {
      await trx.rollback()
      throw error
    }
  }

  private async createMovement(trx: TransactionClientContract, payload: Partial<StockMovement>) {
    const stockMovement = new StockMovement()
    stockMovement.useTransaction(trx)
    stockMovement.merge(payload)
    await stockMovement.save()
  }

  /**
   * Show individual record
   */
  //  async show({ params }: HttpContext) {
  //    const id = params.id ?? null
  //    const data = await Location.find(id)
  //    return data
  //  }

  /**
   * Handle form submission for the edit action
   */
  // async update({ params: { id }, request }: HttpContext) {
  //   const data = await WarehouseLocation.findOrFail(id)
  //   const payload = await updateWarehouseLocationValidator.validate(request.all())
  //   data.merge(payload)
  //   await data.save()
  //   return 'Ok'
  // }
}
