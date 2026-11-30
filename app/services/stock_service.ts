import Stock from '#models/stock'
import StockUnit from '#models/stock_unit'
import { StockUnitStatus } from '#types/enum.type'
import { TransactionClientContract } from '@adonisjs/lucid/types/database'

type UpsertParams = {
  trx: TransactionClientContract
  locationId: string
  productId: string
  warehouseId: string
  qtyDelta: number
}

type MoveParams = {
  trx: TransactionClientContract
  fromLocationId?: string
  toLocationId?: string
  productId: string
  warehouseId: string
  qtyDelta: number
}

export class StockService {
  static async upsertStock({ trx, locationId, qtyDelta, productId, warehouseId }: UpsertParams) {
    let stock = await Stock.query({ client: trx })
      .where('productId', productId)
      .where('warehouseLocationId', locationId)
      .first()

    if (!stock) {
      stock = new Stock()
      stock.useTransaction(trx)

      stock.productId = productId
      stock.warehouseId = warehouseId
      stock.warehouseLocationId = locationId
      stock.quantity = '0'
    }

    const currentQty = Number(stock.quantity)
    const nextQty = currentQty + qtyDelta

    if (nextQty < 0) {
      throw new Error(
        `Insufficient stock at location ${locationId}. Current: ${currentQty}, Needed: ${Math.abs(qtyDelta)}`
      )
    }

    stock.quantity = nextQty.toString()
    await stock.save()
  }

  static async moveStock({
    trx,
    toLocationId,
    fromLocationId,
    qtyDelta,
    productId,
    warehouseId,
  }: MoveParams) {
    if (toLocationId) {
      await StockService.upsertStock({
        locationId: toLocationId,
        qtyDelta: qtyDelta,
        productId: productId,
        warehouseId: warehouseId,
        trx,
      })
    }

    // 3. Handle OUT (from_location)
    if (fromLocationId) {
      await StockService.upsertStock({
        locationId: fromLocationId,
        qtyDelta: -qtyDelta,
        productId: productId,
        warehouseId: warehouseId,
        trx,
      })
    }
  }

  static async syncLocationStock({
    trx,
    locationId,
    productId,
    warehouseId,
  }: Omit<UpsertParams, 'qtyDelta'>) {
    const [{ total }] = await trx
      .from(StockUnit.table)
      .where('product_id', productId)
      .where('warehouse_id', warehouseId)
      .where('warehouse_location_id', locationId)
      .where('status', StockUnitStatus.stored)
      .count('*', 'total')

    let stock = await Stock.query({ client: trx })
      .where('productId', productId)
      .where('warehouseLocationId', locationId)
      .first()

    if (!stock) {
      stock = new Stock()
      stock.useTransaction(trx)
      stock.productId = productId
      stock.warehouseId = warehouseId
      stock.warehouseLocationId = locationId
    }

    stock.quantity = String(Number(total ?? 0))
    await stock.save()
  }
}
