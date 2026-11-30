import PurchaseDetail from '#models/purchase_detail'
import PurchaseInvoice from '#models/purchase_invoice'
import PurchaseInvoiceDetail from '#models/purchase_invoice_detail'
import { PurchaseDetailService } from '#services/purchase_detail_service'
import { PurInvDetailService } from '#services/purchase_invoice_detail_service'
import { syncPurchaseDetailValidator } from '#validators/purchase_detail'
import { savePurchaseInvDetailValidator } from '#validators/purchase_invoice'
import type { HttpContext } from '@adonisjs/core/http'
import Product from '#models/product'
import { CbmService } from '#services/cbm_service'

export default class PurchaseInvoiceDetailApiController {
  /**
   * Display a list of resource
   */
  async index({ request }: HttpContext) {
    const purchaseInvoiceId = request.input('purchaseInvoiceId')
    const withRelation = request.input('withRelation')

    const data = PurchaseInvoiceDetail.query()

    if (purchaseInvoiceId) {
      data.where('purchaseInvoiceId', purchaseInvoiceId)
    }

    if (withRelation) {
      data.preload('product', (query) => query.preload('unit'))
    }

    return await data
  }

  async syncPurDetail({ params: { id }, request }: HttpContext) {
    const payload = await syncPurchaseDetailValidator.validate(request.all())
    const invDetail = await PurchaseInvoiceDetail.findOrFail(id)
    const invoice = await PurchaseInvoice.findOrFail(invDetail.purchaseInvoiceId)
    let purDetail = await PurchaseDetail.find(invDetail.purchaseDetailId)

    const purchaseDetailNumber = await PurchaseDetailService.getDetailNumber(payload.purchaseId)

    const data = {
      productId: invDetail.productId,
      qty: invDetail.qty,
      pricePerUnit: invDetail.pricePerUnit,
      totalUnitPrice: invDetail.totalUnitPrice,
      mouldPrice: invDetail.mouldPrice,
      mouldQty: invDetail.mouldQty,
      totalMouldPrice: invDetail.totalMouldPrice,
      discount: invDetail.discount,
      shippingCost: invDetail.shippingCost,
      totalPrice: invDetail.totalPrice,
      cbmPerUnit: invDetail.cbmPerUnit,
      totalCbm: invDetail.totalCbm,
      purchaseId: payload.purchaseId,
      invoiceNumber: invoice.invoiceNumber,
      supplierId: invoice.supplierId,
      purchaseDetailNumber,
    }
    if (purDetail) {
      purDetail.merge(data)
      await purDetail.save()
    } else {
      purDetail = await PurchaseDetail.create(data)
    }

    invDetail.purchaseDetailId = purDetail.id
    await invDetail.save()

    return 'Ok'
  }

  async save({ request, response }: HttpContext) {
    const payload = await savePurchaseInvDetailValidator.validate(request.all())

    const purchaseInvoice = await PurchaseInvoice.findOrFail(payload.purchaseInvoiceId)
    const product = await Product.findOrFail(payload.productId)
    const cbmPerUnit = Number(product.cbmPerUnit ?? 0)
    const authoritativePayload = {
      ...payload,
      cbmPerUnit,
      totalCbm: CbmService.calculateTotal(cbmPerUnit, payload.qty),
    }

    if (payload.id) {
      await PurchaseInvoiceDetail.query().where('id', payload.id).update(authoritativePayload)
    } else {
      await PurchaseInvoiceDetail.create(authoritativePayload)
    }

    await PurInvDetailService.updateTotalAmount(payload.purchaseInvoiceId)

    return response.redirect().toPath(`/purchase/${purchaseInvoice.purchaseId}`)
  }

  /**
   * Handle form submission for the create action
   */
  // async store({ request }: HttpContext) {
  //   const payload = await createSupplierValidator.validate(request.all())
  //   const data = await Unit.create(payload)
  //   return data
  // }

  /**
   * Show individual record
   */
  // async show({ params }: HttpContext) {
  //   const id = params.id ?? null
  //   const data = await Unit.find(id)
  //   return data
  // }

  /**
   * Handle form submission for the edit action
   */
  // async update({ params, request }: HttpContext) {}

  /**
   * Delete record
   */
  // async destroy({ params }: HttpContext) {}
}
