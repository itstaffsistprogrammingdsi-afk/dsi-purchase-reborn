import PurchaseInvoice from '#models/purchase_invoice'
import PurchaseInvoiceDetail from '#models/purchase_invoice_detail'

export class PurInvDetailService {
  static async updateTotalAmount(invId: string) {
    const invoice = await PurchaseInvoice.findOrFail(invId)
    const totalAmount = await PurchaseInvoiceDetail.query()
      .where('purchaseInvoiceId', invId)
      .sum('total_price as totalAmount')
    invoice.totalAmount = totalAmount[0].$extras.totalAmount ?? 0
    await invoice.save()
  }
}
