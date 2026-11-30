import ComponentConsumption from '#models/component_consumption'
import ComponentStockLot from '#models/component_stock_lot'
import ComponentStockMovement from '#models/component_stock_movement'
import InboundComponentReceipt from '#models/inbound_component_receipt'
import InboundItem from '#models/inbound_item'
import WarehouseLocation from '#models/warehouse_location'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'

function normalizeQty(value: number) {
  return Number(value.toFixed(4))
}

export function calculateFifoAllocations(
  requiredQty: number,
  supplies: Array<{ id: string; availableQty: number }>
) {
  let shortageQty = normalizeQty(requiredQty)
  const allocations: Array<{ id: string; quantity: number }> = []

  for (const supply of supplies) {
    if (shortageQty <= 0) break
    if (supply.availableQty <= 0) continue

    const quantity = normalizeQty(Math.min(shortageQty, supply.availableQty))
    allocations.push({ id: supply.id, quantity })
    shortageQty = normalizeQty(shortageQty - quantity)
  }

  return { allocations, shortageQty }
}

export default class ComponentInventoryService {
  static async allocateForCompletedItem(
    trx: TransactionClientContract,
    completionInboundItemId: string,
    completedQty: number,
    createdBy?: string
  ) {
    if (completedQty <= 0) return

    const completionReceipts = await InboundComponentReceipt.query({ client: trx })
      .where('inboundItemId', completionInboundItemId)
      .preload('purchaseDetailComponent')

    for (const completionReceipt of completionReceipts) {
      const component = completionReceipt.purchaseDetailComponent
      const requiredQty = normalizeQty(completedQty * Number(component.quantityPerUnit))

      const sourceReceipts = await InboundComponentReceipt.query({ client: trx })
        .where('purchaseDetailComponentId', component.id)
        .orderBy('createdAt', 'asc')
        .orderBy('id', 'asc')
        .forUpdate()

      const supplies: Array<{ id: string; availableQty: number }> = []
      for (const sourceReceipt of sourceReceipts) {
        const [{ total }] = await trx
          .from(ComponentConsumption.table)
          .where('source_receipt_id', sourceReceipt.id)
          .sum('quantity', 'total')
        const sourceAvailable = normalizeQty(Number(sourceReceipt.goodQty) - Number(total ?? 0))
        supplies.push({ id: sourceReceipt.id, availableQty: sourceAvailable })
      }

      const allocationPlan = calculateFifoAllocations(requiredQty, supplies)
      const receiptById = new Map(sourceReceipts.map((receipt) => [receipt.id, receipt]))
      for (const allocation of allocationPlan.allocations) {
        const sourceReceipt = receiptById.get(allocation.id)!
        const allocatedQty = allocation.quantity

        await ComponentConsumption.create(
          {
            sourceReceiptId: sourceReceipt.id,
            purchaseDetailComponentId: component.id,
            completionInboundItemId,
            quantity: String(allocatedQty),
          },
          { client: trx }
        )

        const lot = await ComponentStockLot.query({ client: trx })
          .where('inboundComponentReceiptId', sourceReceipt.id)
          .forUpdate()
          .first()

        if (lot) {
          const nextAvailable = normalizeQty(Number(lot.availableQuantity) - allocatedQty)
          if (nextAvailable < 0) {
            throw new Error(`Saldo stok komponen ${component.componentName} tidak mencukupi`)
          }

          lot.availableQuantity = String(nextAvailable)
          await lot.save()
          await ComponentStockMovement.create(
            {
              componentStockLotId: lot.id,
              purchaseDetailComponentId: component.id,
              productComponentId: component.productComponentId,
              warehouseId: lot.warehouseId,
              warehouseLocationId: lot.warehouseLocationId,
              movementType: 'production_out',
              quantity: String(allocatedQty),
              referenceInboundItemId: completionInboundItemId,
              createdBy,
            },
            { client: trx }
          )
        }
      }

      if (allocationPlan.shortageQty > 0) {
        throw new Error(
          `Komponen ${component.componentName} tidak cukup untuk membentuk barang jadi`
        )
      }
    }
  }

  static async storeInboundItem(
    trx: TransactionClientContract,
    inboundItemId: string,
    warehouseLocationId: string,
    storedBy?: string
  ) {
    const [item, location] = await Promise.all([
      InboundItem.query({ client: trx })
        .where('id', inboundItemId)
        .preload('inbound')
        .preload('componentReceipts', (query) => query.preload('purchaseDetailComponent'))
        .firstOrFail(),
      WarehouseLocation.query({ client: trx })
        .where('id', warehouseLocationId)
        .preload('zone')
        .firstOrFail(),
    ])

    if (item.receiptMode !== 'components') {
      throw new Error('Item inbound ini bukan penerimaan komponen')
    }
    if (location.zone.warehouseId !== item.inbound.warehouseId) {
      throw new Error('Lokasi penyimpanan harus berada di gudang penerima inbound')
    }
    if (!location.isActive) {
      throw new Error('Lokasi penyimpanan tidak aktif')
    }

    const stored: Array<{ componentName: string; quantity: number }> = []
    const skipped: Array<{ componentName: string; reason: string }> = []

    for (const receipt of item.componentReceipts) {
      const component = receipt.purchaseDetailComponent
      const existingLot = await ComponentStockLot.query({ client: trx })
        .where('inboundComponentReceiptId', receipt.id)
        .first()
      if (existingLot) {
        skipped.push({ componentName: component.componentName, reason: 'sudah disimpan' })
        continue
      }

      const [{ total }] = await trx
        .from(ComponentConsumption.table)
        .where('source_receipt_id', receipt.id)
        .sum('quantity', 'total')
      const remainingQty = normalizeQty(Number(receipt.goodQty) - Number(total ?? 0))
      if (remainingQty <= 0) {
        skipped.push({ componentName: component.componentName, reason: 'habis terpakai' })
        continue
      }

      const lot = await ComponentStockLot.create(
        {
          inboundComponentReceiptId: receipt.id,
          purchaseDetailComponentId: component.id,
          productComponentId: component.productComponentId,
          warehouseId: item.inbound.warehouseId,
          warehouseLocationId,
          initialQuantity: String(remainingQty),
          availableQuantity: String(remainingQty),
          storedBy,
          storedAt: DateTime.now(),
        },
        { client: trx }
      )
      await ComponentStockMovement.create(
        {
          componentStockLotId: lot.id,
          purchaseDetailComponentId: component.id,
          productComponentId: component.productComponentId,
          warehouseId: item.inbound.warehouseId,
          warehouseLocationId,
          movementType: 'storage_in',
          quantity: String(remainingQty),
          referenceInboundItemId: item.id,
          createdBy: storedBy,
        },
        { client: trx }
      )
      stored.push({ componentName: component.componentName, quantity: remainingQty })
    }

    return {
      stored,
      skipped,
      totalStoredQty: normalizeQty(stored.reduce((total, row) => total + row.quantity, 0)),
    }
  }

  static async getInboundItemStoragePlan(inboundItemId: string) {
    const item = await InboundItem.query()
      .where('id', inboundItemId)
      .preload('inbound', (query) => query.preload('warehouse'))
      .preload('componentReceipts', (query) => query.preload('purchaseDetailComponent'))
      .firstOrFail()

    const components = await Promise.all(
      item.componentReceipts.map(async (receipt) => {
        const [[consumptionTotal], lot] = await Promise.all([
          ComponentConsumption.query()
            .where('sourceReceiptId', receipt.id)
            .sum('quantity as total'),
          ComponentStockLot.query()
            .where('inboundComponentReceiptId', receipt.id)
            .preload('location')
            .first(),
        ])
        const consumedQty = Number(consumptionTotal?.$extras.total ?? 0)
        return {
          receiptId: receipt.id,
          componentCode: receipt.purchaseDetailComponent.componentCode,
          componentName: receipt.purchaseDetailComponent.componentName,
          goodQty: Number(receipt.goodQty),
          consumedQty,
          remainingQty: normalizeQty(Number(receipt.goodQty) - consumedQty),
          stored: Boolean(lot),
          storedLocation: lot?.location.code,
          availableQty: Number(lot?.availableQuantity ?? 0),
        }
      })
    )

    return {
      inboundItemId: item.id,
      warehouseId: item.inbound.warehouseId,
      warehouseName: item.inbound.warehouse?.name,
      components,
    }
  }
}
