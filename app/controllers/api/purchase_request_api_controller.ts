import PurchaseRequest from '#models/purchase_request'
import PurchaseRequestItem from '#models/purchase_request_item'
import PurchaseRequestPolicy from '#policies/purchase_request_policy'
import { PurchaseRequestService } from '#services/purchase_request_service'
import { savePurchaseRequestValidator } from '#validators/purchase_request'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import { UserRole } from '#types/enum.type'
import PurchaseDetail from '#models/purchase_detail'

export default class PurchaseRequestApiController {
  async index({ request, bouncer, auth }: HttpContext) {
    await bouncer.with(PurchaseRequestPolicy).authorize('view')

    const limit = request.input('limit', 30)
    const query = PurchaseRequest.query()
      .preload('requesterWarehouse')
      .preload('sourceWarehouse')
      .preload('requesterDivision')
      .preload('requester')
      .preload('approver')
      .preload('items', (q) => q.preload('product'))
      .orderBy('createdAt', 'desc')
      .limit(limit)

    if (auth.user?.role === UserRole.branch_warehouse_staff) {
      query.where('requestedBy', auth.user.id)
    }

    const purchaseRequests = await query
    return purchaseRequests.map((purchaseRequest) => this.serializePurchaseRequest(purchaseRequest))
  }

  async show({ params, bouncer, auth }: HttpContext) {
    await bouncer.with(PurchaseRequestPolicy).authorize('view')

    const query = PurchaseRequest.query()
      .where('id', params.id)
      .preload('requesterWarehouse')
      .preload('sourceWarehouse')
      .preload('requesterDivision')
      .preload('requester')
      .preload('approver')
      .preload('items', (q) => q.preload('product'))

    if (auth.user?.role === UserRole.branch_warehouse_staff) {
      query.where('requestedBy', auth.user.id)
    }

    const purchaseRequest = await query.firstOrFail()
    return this.serializePurchaseRequest(purchaseRequest)
  }

  async save({ request, auth, bouncer }: HttpContext) {
    const payload = await savePurchaseRequestValidator.validate(request.all())

    if (payload.id) {
      await bouncer.with(PurchaseRequestPolicy).authorize('edit')
    } else {
      await bouncer.with(PurchaseRequestPolicy).authorize('create')
    }

    const result = await db.transaction(async (trx) => {
      let purchaseRequest = new PurchaseRequest()

      if (payload.id) {
        const purchaseRequestQuery = PurchaseRequest.query({ client: trx }).where('id', payload.id)

        if (auth.user?.role === UserRole.branch_warehouse_staff) {
          purchaseRequestQuery.where('requestedBy', auth.user.id)
        }

        purchaseRequest = await purchaseRequestQuery.firstOrFail()
      }

      if (purchaseRequest.status === 'approved') {
        throw new Error('Approved purchase request cannot be edited')
      }

      purchaseRequest.useTransaction(trx)

      if (!payload.id) {
        purchaseRequest.requestNumber = await PurchaseRequestService.generateRequestNumber(trx)
        purchaseRequest.requestedBy = auth.user?.id
      }

      purchaseRequest.merge({
        requesterWarehouseId: payload.requesterWarehouseId,
        sourceWarehouseId: payload.sourceWarehouseId,
        requesterDivisionId: payload.requesterDivisionId,
        status: payload.status,
        notes: payload.notes,
      })

      await purchaseRequest.save()

      if (payload.id) {
        await PurchaseRequestItem.query({ client: trx })
          .where('purchaseRequestId', purchaseRequest.id)
          .delete()
      }

      await PurchaseRequestItem.createMany(
        payload.items.map((item) => ({
          purchaseRequestId: purchaseRequest.id,
          productId: item.productId,
          requestedQty: item.requestedQty,
          approvedQty: item.approvedQty ?? 0,
          fulfilledQty: item.fulfilledQty ?? 0,
          notes: item.notes,
        })),
        { client: trx }
      )

      return purchaseRequest
    })

    return result
  }

  async fulfillableItems({ request, bouncer }: HttpContext) {
    await bouncer.with(PurchaseRequestPolicy).authorize('fullfillableItems')

    const purchaseDetailId = request.input('purchaseDetailId')
    const purchaseDetail = await PurchaseDetail.find(purchaseDetailId)

    const query = PurchaseRequestItem.query()
      .preload('product', (productQuery) => {
        productQuery.preload('unit')
      })
      .preload('purchaseRequest', (prQuery) => {
        prQuery.preload('requesterWarehouse').preload('requesterDivision')
      })
      .whereHas('purchaseRequest', (prQuery) => {
        prQuery.where('status', 'approved')
      })
      .where((subQuery) => {
        subQuery.whereNull('fullfilledByPurchaseDetailId')
        if (purchaseDetail) {
          subQuery.where('productId', purchaseDetail.productId)
        }
        if (purchaseDetailId) {
          subQuery.orWhere('fullfilledByPurchaseDetailId', purchaseDetailId)
        }
      })
      .orderBy('createdAt', 'desc')

    return query
  }

  async approve({ params, auth, bouncer }: HttpContext) {
    await bouncer.with(PurchaseRequestPolicy).authorize('approve')

    const query = PurchaseRequest.query().where('id', params.id)

    if (auth.user?.role === UserRole.branch_warehouse_staff) {
      query.where('requestedBy', auth.user.id)
    }

    const purchaseRequest = await query.firstOrFail()

    if (purchaseRequest.status !== 'approved') {
      purchaseRequest.merge({
        status: 'approved',
        approvedBy: auth.user?.id,
        approvedAt: DateTime.now(),
      })
      await purchaseRequest.save()
    }

    await purchaseRequest.load('requesterWarehouse')
    await purchaseRequest.load('sourceWarehouse')
    await purchaseRequest.load('requesterDivision')
    await purchaseRequest.load('requester')
    await purchaseRequest.load('approver')
    await purchaseRequest.load('items', (q) => q.preload('product'))

    return this.serializePurchaseRequest(purchaseRequest)
  }

  private serializePurchaseRequest(purchaseRequest: PurchaseRequest) {
    const serialized = purchaseRequest.serialize()

    return {
      ...serialized,
      requestedById: serialized.requestedBy,
      approvedById: serialized.approvedBy,
      requestedBy:
        purchaseRequest.requester?.fullName ??
        purchaseRequest.requester?.username ??
        serialized.requestedBy ??
        null,
      approvedBy:
        purchaseRequest.approver?.fullName ??
        purchaseRequest.approver?.username ??
        serialized.approvedBy ??
        null,
    }
  }
}
