import ProductComponent from '#models/product_component'
import PurchaseDetail from '#models/purchase_detail'
import PurchaseDetailComponent from '#models/purchase_detail_component'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import db from '@adonisjs/lucid/services/db'

export type ComponentReceiptInput = {
  componentId: string
  receivedQty: number
  goodQty: number
  rejectedQty?: number
  notes?: string
}

type ComponentQuantity = {
  quantityPerUnit: number
  cumulativeGoodQty: number
}

export function calculateCompletedQuantity(orderedQty: number, components: ComponentQuantity[]) {
  if (!components.length) return 0

  const producible = components.reduce((minimum, component) => {
    const componentOutput = Math.floor(component.cumulativeGoodQty / component.quantityPerUnit)
    return Math.min(minimum, componentOutput)
  }, Number.POSITIVE_INFINITY)

  return Math.max(0, Math.min(orderedQty, producible))
}

export function calculateNewCompletedQuantity(
  orderedQty: number,
  previousCompletedQty: number,
  previousComponentCompletedQty: number,
  components: ComponentQuantity[]
) {
  const producibleComponentQty = calculateCompletedQuantity(orderedQty, components)
  const componentQtyAvailableToComplete = Math.max(
    0,
    producibleComponentQty - previousComponentCompletedQty
  )

  return Math.min(componentQtyAvailableToComplete, Math.max(0, orderedQty - previousCompletedQty))
}

export default class InboundComponentService {
  static async getPlan(purchaseDetailId: string) {
    const [detail, snapshots, completedQty, componentCompletedQty] = await Promise.all([
      PurchaseDetail.query()
        .where('id', purchaseDetailId)
        .preload('product', (query) =>
          query.preload('components', (componentQuery) =>
            componentQuery.orderBy('createdAt', 'asc')
          )
        )
        .firstOrFail(),
      PurchaseDetailComponent.query()
        .where('purchaseDetailId', purchaseDetailId)
        .orderBy('createdAt', 'asc'),
      this.getCompletedQty(purchaseDetailId),
      this.getCompletedQty(purchaseDetailId, undefined, 'components'),
    ])

    if (!snapshots.length) {
      return {
        purchaseDetailId: detail.id,
        orderedQty: Number(detail.qty),
        completedQty,
        componentCompletedQty,
        remainingQty: Math.max(0, Number(detail.qty) - completedQty),
        mode: detail.product.components.length ? 'components' : 'finished',
        components: detail.product.components.map((component) => ({
          id: component.id,
          productComponentId: component.id,
          componentCode: component.code,
          componentName: component.name,
          quantityPerUnit: Number(component.quantityPerUnit),
          expectedQty: Number(component.quantityPerUnit) * Number(detail.qty),
          receivedQty: 0,
          goodQty: 0,
          rejectedQty: 0,
          availableQty: 0,
          shortageQty: Number(component.quantityPerUnit) * Number(detail.qty),
          overageQty: 0,
        })),
      }
    }

    const totals = await this.getReceiptTotals(snapshots.map((component) => component.id))

    return {
      purchaseDetailId: detail.id,
      orderedQty: Number(detail.qty),
      completedQty,
      componentCompletedQty,
      remainingQty: Math.max(0, Number(detail.qty) - completedQty),
      mode: 'components',
      components: snapshots.map((component) => {
        const total = totals.get(component.id)
        return {
          id: component.id,
          productComponentId: component.productComponentId,
          componentCode: component.componentCode,
          componentName: component.componentName,
          quantityPerUnit: Number(component.quantityPerUnit),
          expectedQty: Number(component.expectedQty),
          receivedQty: total?.receivedQty ?? 0,
          goodQty: total?.goodQty ?? 0,
          rejectedQty: total?.rejectedQty ?? 0,
          availableQty:
            (total?.goodQty ?? 0) - componentCompletedQty * Number(component.quantityPerUnit),
          shortageQty: Math.max(0, Number(component.expectedQty) - (total?.receivedQty ?? 0)),
          overageQty: Math.max(0, (total?.receivedQty ?? 0) - Number(component.expectedQty)),
        }
      }),
    }
  }

  static async prepareReceipt(
    trx: TransactionClientContract,
    detail: PurchaseDetail,
    inputs: ComponentReceiptInput[]
  ) {
    if (!inputs.length || inputs.every((input) => input.receivedQty === 0)) {
      throw new Error('Minimal satu komponen harus memiliki jumlah diterima')
    }

    const snapshots = await this.ensureSnapshot(trx, detail)
    const snapshotById = new Map<string, PurchaseDetailComponent>()
    for (const snapshot of snapshots) {
      snapshotById.set(snapshot.id, snapshot)
      if (snapshot.productComponentId) snapshotById.set(snapshot.productComponentId, snapshot)
    }

    const resolved = inputs.map((input) => {
      const snapshot = snapshotById.get(input.componentId)
      if (!snapshot) throw new Error('Komponen inbound tidak sesuai BOM item pembelian')

      const rejectedQty = Number(input.rejectedQty ?? 0)
      if (input.goodQty + rejectedQty > input.receivedQty) {
        throw new Error(
          `Good + rejected komponen ${snapshot.componentName} tidak boleh melebihi jumlah diterima`
        )
      }

      return { input, snapshot, rejectedQty }
    })

    const uniqueSnapshotIds = new Set(resolved.map(({ snapshot }) => snapshot.id))
    if (uniqueSnapshotIds.size !== snapshots.length || resolved.length !== snapshots.length) {
      throw new Error('Semua komponen BOM harus dicantumkan tepat satu kali')
    }

    const [totals, previousCompletedQty, previousComponentCompletedQty] = await Promise.all([
      this.getReceiptTotals(
        snapshots.map((component) => component.id),
        trx
      ),
      this.getCompletedQty(detail.id, trx),
      this.getCompletedQty(detail.id, trx, 'components'),
    ])
    const cumulativeComponents = snapshots.map((snapshot) => {
      const input = resolved.find((row) => row.snapshot.id === snapshot.id)!.input
      return {
        quantityPerUnit: Number(snapshot.quantityPerUnit),
        cumulativeGoodQty: (totals.get(snapshot.id)?.goodQty ?? 0) + input.goodQty,
      }
    })
    const completedQty = calculateNewCompletedQuantity(
      Number(detail.qty),
      previousCompletedQty,
      previousComponentCompletedQty,
      cumulativeComponents
    )

    return {
      completedQty,
      cumulativeCompletedQty: previousCompletedQty + completedQty,
      rows: resolved.map(({ input, snapshot, rejectedQty }) => ({
        purchaseDetailComponentId: snapshot.id,
        expectedQty: Math.max(
          0,
          Number(snapshot.expectedQty) - (totals.get(snapshot.id)?.receivedQty ?? 0)
        ),
        receivedQty: input.receivedQty,
        goodQty: input.goodQty,
        rejectedQty,
        notes: input.notes,
      })),
    }
  }

  private static async ensureSnapshot(
    trx: TransactionClientContract,
    detail: PurchaseDetail
  ): Promise<PurchaseDetailComponent[]> {
    const existing = await PurchaseDetailComponent.query({ client: trx })
      .where('purchaseDetailId', detail.id)
      .orderBy('createdAt', 'asc')
    if (existing.length) return existing

    const components = await ProductComponent.query({ client: trx })
      .where('productId', detail.productId)
      .orderBy('createdAt', 'asc')
    if (!components.length) {
      throw new Error('Produk belum memiliki BOM komponen')
    }

    const snapshots: PurchaseDetailComponent[] = []
    for (const component of components) {
      const snapshot = new PurchaseDetailComponent()
      snapshot.useTransaction(trx)
      snapshot.merge({
        purchaseDetailId: detail.id,
        productComponentId: component.id,
        componentCode: component.code,
        componentName: component.name,
        quantityPerUnit: component.quantityPerUnit,
        expectedQty: String(Number(component.quantityPerUnit) * Number(detail.qty)),
      })
      await snapshot.save()
      snapshots.push(snapshot)
    }
    return snapshots
  }

  private static async getCompletedQty(
    purchaseDetailId: string,
    trx?: TransactionClientContract,
    receiptMode?: 'finished' | 'components'
  ) {
    const connection = trx ?? db
    const query = connection.from('inbound_items').where('purchase_detail_id', purchaseDetailId)
    if (receiptMode) query.where('receipt_mode', receiptMode)
    const [{ total }] = await query.sum('received_qty', 'total')
    return Number(total ?? 0)
  }

  private static async getReceiptTotals(componentIds: string[], trx?: TransactionClientContract) {
    const totals = new Map<string, { receivedQty: number; goodQty: number; rejectedQty: number }>()
    if (!componentIds.length) return totals

    const connection = trx ?? db
    const rows = await connection
      .from('inbound_component_receipts')
      .whereIn('purchase_detail_component_id', componentIds)
      .select('purchase_detail_component_id')
      .sum('received_qty as received_qty')
      .sum('good_qty as good_qty')
      .sum('rejected_qty as rejected_qty')
      .groupBy('purchase_detail_component_id')

    for (const row of rows) {
      totals.set(row.purchase_detail_component_id, {
        receivedQty: Number(row.received_qty ?? 0),
        goodQty: Number(row.good_qty ?? 0),
        rejectedQty: Number(row.rejected_qty ?? 0),
      })
    }
    return totals
  }
}
