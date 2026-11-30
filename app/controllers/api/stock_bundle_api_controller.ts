import StockBundle from '#models/stock_bundle'
import InboundPolicy from '#policies/inbound_policy'
import StoragePolicy from '#policies/storage_policy'
import PdfService from '#services/pdf_service'
import StockBundleService from '#services/stock_bundle_service'
import { createStockBundlesValidator, splitStockBundleValidator } from '#validators/stock_bundle'
import type { HttpContext } from '@adonisjs/core/http'
import QRCode from 'qrcode'

export default class StockBundleApiController {
  async index({ params, bouncer }: HttpContext) {
    await bouncer.with(InboundPolicy).authorize('view')
    return StockBundleService.listForInboundItem(params.itemId)
  }

  async store({ params, request, auth, bouncer }: HttpContext) {
    await bouncer.with(InboundPolicy).authorize('create')
    const payload = await createStockBundlesValidator.validate(request.all())
    return StockBundleService.generate(params.itemId, payload.quantities, auth.user?.id)
  }

  async scan({ request, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('view')
    const value = String(request.input('value', '')).trim()
    if (!value) throw new Error('QR value wajib diisi')
    return { type: 'bundle' as const, bundle: await StockBundleService.findByCode(value) }
  }

  async split({ params, request, auth, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('edit')
    const payload = await splitStockBundleValidator.validate(request.all())
    return StockBundleService.split(params.id, payload.quantity, auth.user?.id)
  }

  async downloadInboundLabels({ params, response, bouncer }: HttpContext) {
    await bouncer.with(InboundPolicy).authorize('print')
    const bundles = await this.labelQuery()
      .where('inboundItemId', params.itemId)
      .where('status', 'active')
    if (!bundles.length) throw new Error('Belum ada bundle aktif untuk dicetak')
    return this.sendLabels(bundles, response, `bundle_${params.itemId}.pdf`)
  }

  async downloadLabel({ params, response, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('view')
    const bundle = await this.labelQuery().where('id', params.id).firstOrFail()
    if (bundle.status !== 'active')
      throw new Error('Label bundle lama tidak dapat dicetak ulang setelah split')
    return this.sendLabels(
      [bundle],
      response,
      `bundle_${bundle.qrValue.replace(/[\\/]/g, '-')}.pdf`
    )
  }

  private labelQuery() {
    return StockBundle.query()
      .preload('units', (query) => query.orderBy('pieceNo', 'asc'))
      .preload('inboundItem', (query) => {
        query.preload('purchaseDetail', (detailQuery) => {
          detailQuery.preload('purchase').preload('product', (productQuery) => {
            productQuery.preload('category')
          })
        })
      })
      .orderBy('createdAt', 'asc')
  }

  private async sendLabels(
    bundles: StockBundle[],
    response: HttpContext['response'],
    filename: string
  ) {
    const labels = await Promise.all(
      bundles.map(async (bundle) => ({
        value: bundle.qrValue,
        quantity: bundle.units.length,
        productName: bundle.inboundItem.purchaseDetail.product?.name || '-',
        productCode: bundle.inboundItem.purchaseDetail.product?.code || '-',
        batchNumber: bundle.inboundItem.purchaseDetail.purchase?.batchNumber || '-',
        qrDataUrl: await QRCode.toDataURL(bundle.qrValue, { margin: 1, width: 600 }),
      }))
    )
    const buffer = await PdfService.render(
      'pdf/stock_bundle_qr',
      { title: 'Bundle QR', labels },
      {
        displayHeaderFooter: false,
        width: '100mm',
        height: '150mm',
        margin: { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' },
        preferCSSPageSize: true,
      }
    )
    response.header('Content-Type', 'application/pdf')
    response.header('Content-Disposition', `attachment; filename=${filename}`)
    return response.send(buffer)
  }
}
