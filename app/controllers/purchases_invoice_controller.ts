import type { HttpContext } from '@adonisjs/core/http'
import PurchaseInvoice from '#models/purchase_invoice'
import PurchaseInvoiceDetail from '#models/purchase_invoice_detail'
import PurchaseDetail from '#models/purchase_detail'
import db from '@adonisjs/lucid/services/db'
import { PurchaseDetailService } from '#services/purchase_detail_service'
import { PurchaseService } from '#services/purchase_service'
import Purchase from '#models/purchase'
import PurchasePolicy from '#policies/purchase_policy'

export default class PurchasesInvoiceController {
  async detailPost({ params, response, bouncer }: HttpContext) {
    const purchaseInvDetailId = params.invoice_detail_id ?? ''

    const detailInv = await PurchaseInvoiceDetail.findOrFail(purchaseInvDetailId)
    const inv = await PurchaseInvoice.findOrFail(detailInv?.purchaseInvoiceId)
    const purchase = await Purchase.findOrFail(inv.purchaseId)

    await bouncer.with(PurchasePolicy).authorize('edit', purchase)

    // const { purchaseInvoiceId, ...cleanDetail } = detailInv?.serialize() as any

    const purchaseDetailNumber = await PurchaseDetailService.getDetailNumber(inv.purchaseId)

    const detail = await PurchaseDetail.create({
      purchaseId: inv.purchaseId,
      invoiceNumber: inv.invoiceNumber,
      supplierId: inv.supplierId,
      currency: inv.currency,
      productId: detailInv.productId,
      qty: detailInv.qty,
      pricePerUnit: detailInv.pricePerUnit,
      totalUnitPrice: detailInv.totalUnitPrice,
      mouldPrice: detailInv.mouldPrice,
      mouldQty: detailInv.mouldQty,
      totalMouldPrice: detailInv.totalMouldPrice,
      discount: detailInv.discount,
      shippingCost: detailInv.shippingCost,
      totalPrice: detailInv.totalPrice,
      cbmPerUnit: detailInv.cbmPerUnit,
      totalCbm: detailInv.totalCbm,
      purchaseDetailNumber,
    })

    detailInv.purchaseDetailId = detail.id
    await detailInv.save()

    await PurchaseService.updateGrandTotalCbm(inv.purchaseId)

    return response.redirect().toPath(`/purchase/${inv.purchaseId}`)
  }

  async detailDelete({ params, response, bouncer }: HttpContext) {
    const purchaseInvDetailId = params.invoice_detail_id ?? ''
    const detail = await PurchaseInvoiceDetail.findOrFail(purchaseInvDetailId)
    const header = await PurchaseInvoice.findOrFail(detail.purchaseInvoiceId)
    const purchase = await Purchase.findOrFail(header.purchaseId)

    await bouncer.with(PurchasePolicy).authorize('edit', purchase)

    await detail.delete()

    return response.redirect().toPath(`/purchase/${header.purchaseId}`)
  }

  async destroy({ params, response, bouncer }: HttpContext) {
    const invoiceId = params.invoice_id
    let purchaseId = ''

    const inHheader = await PurchaseInvoice.findOrFail(invoiceId)
    const purchase = await Purchase.findOrFail(inHheader.purchaseId)

    await bouncer.with(PurchasePolicy).authorize('edit', purchase)

    await db.transaction(async (trx) => {
      const header = await PurchaseInvoice.query({ client: trx })
        .where('id', invoiceId)
        .preload('details')
        .firstOrFail()

      purchaseId = header.purchaseId

      await header.related('details').query().delete()

      await header.delete()
    })

    return response.redirect().toPath(`/purchase/${purchaseId}`)
  }
}
