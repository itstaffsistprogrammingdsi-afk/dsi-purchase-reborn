import env from '#start/env'
import Purchase from '#models/purchase'
import PurchaseDetail from '#models/purchase_detail'
import PurchaseInvoiceDetail from '#models/purchase_invoice_detail'
import PdfService from '#services/pdf_service'
import { syncPurchaseInvDetailValidator } from '#validators/purchase_invoice_detail'
import type { HttpContext } from '@adonisjs/core/http'
import QRCode from 'qrcode'

export default class PurchaseDetailApiController {
  async index({ request }: HttpContext) {
    const search = request.input('search')
    const supplierPurchaseId = request.input('supplierPurchaseId')
    const purchaseNumber = request.input('purchaseNumber')
    const purchaseId = request.input('purchaseId')
    const batchNumber = request.input('batchNumber')
    const withPurchase = request.input('withPurchase')
    const withSupplierPurchase = request.input('withSupplierPurchase')
    const withProduct = request.input('withProduct')
    const withUnit = request.input('withUnit')
    const withSupplier = request.input('withSupplier')
    const withWarehouse = request.input('withWarehouse')
    const withDivision = request.input('withDivision')
    const availableForInbound = request.input('availableForInbound')
    const limit = request.input('limit', 30)
    const data = PurchaseDetail.query()

    if (batchNumber) {
      const purchase = await Purchase.findByOrFail('batchNumber', batchNumber)
      data.where('purchaseId', purchase.id)
    }

    if (supplierPurchaseId) {
      data.where('supplierPurchaseId', supplierPurchaseId)
    }
    if (purchaseId) {
      data.where('purchaseId', purchaseId)
    }

    if (withPurchase) {
      data.preload('purchase')
    }

    if (withSupplierPurchase) {
      data.preload('supplierPurchase')
    }

    if (withProduct) {
      data.preload('product', (q) => {
        q.preload('mainImage')
        if (withUnit) {
          q.preload('unit')
        }
      })
    } else if (withUnit) {
      data.preload('product', (q) => q.preload('unit'))
    }

    if (withSupplier) {
      data.preload('supplier')
    }

    if (withWarehouse) {
      data.preload('warehouse')
    }

    if (withDivision) {
      data.preload('division')
    }

    if (availableForInbound === true || availableForInbound === 'true') {
      data.whereRaw(
        'COALESCE((SELECT SUM(inbound_items.received_qty) FROM inbound_items WHERE inbound_items.purchase_detail_id = purchase_details.id), 0) < purchase_details.qty'
      )
    }

    const normalizedSearch = typeof search === 'string' ? search.trim() : ''
    if (normalizedSearch) {
      data.where((query) => {
        query
          .whereHas('product', (productQuery) => {
            productQuery.whereILike('name', `%${normalizedSearch}%`)
          })
          .orWhereHas('purchase', (purchaseQuery) => {
            purchaseQuery.whereILike('purchase_number', `%${normalizedSearch}%`)
          })
          .orWhereHas('supplierPurchase', (supplierPurchaseQuery) => {
            supplierPurchaseQuery.whereILike('internal_number', `%${normalizedSearch}%`)
          })

        const purchaseDetailNumber = Number(normalizedSearch)
        if (Number.isInteger(purchaseDetailNumber)) {
          query.orWhere('purchase_details.purchase_detail_number', purchaseDetailNumber)
        }
      })
    }

    if (purchaseNumber) {
      data.whereHas('purchase', (purchaseQuery) => {
        purchaseQuery.whereILike('purchase_number', `%${purchaseNumber}%`)
      })
    }

    data.limit(limit)
    return await data
  }

  async getPurInvoiceDetail({ params: { id } }: HttpContext) {
    const data = await PurchaseInvoiceDetail.findBy('purchaseDetailId', id)

    return data
  }

  async show({ params: { id } }: HttpContext) {
    return PurchaseDetail.query()
      .where('id', id)
      .preload('purchase')
      .preload('supplierPurchase')
      .preload('product', (query) =>
        query
          .preload('mainImage')
          .preload('category')
          .preload('type')
          .preload('unit')
          .preload('components')
      )
      .preload('supplier')
      .firstOrFail()
  }

  async downloadMarkingCode({ params: { id }, response }: HttpContext) {
    const detail = await PurchaseDetail.query()
      .where('id', id)
      .preload('purchase')
      .preload('supplier')
      .preload('product', (query) => query.preload('category').preload('type'))
      .firstOrFail()

    const prefix = env.get('MARKING_CODE_PREFIX')
    const supplierCode = (detail.supplier as { code?: string } | null)?.code
    const categoryCode = (detail.product?.category as { code?: string } | null)?.code
    const typeCode = (detail.product?.type as { code?: string } | null)?.code

    const missingFields = [
      !prefix ? 'Marking code prefix' : null,
      !supplierCode ? 'Supplier code' : null,
      !categoryCode ? 'Product category code' : null,
      !typeCode ? 'Product type code' : null,
    ].filter(Boolean)

    if (missingFields.length > 0) {
      return response.badRequest({
        message: `${missingFields.join(', ')} belum tersedia`,
      })
    }

    const qrValue = `${prefix}/${supplierCode}/${categoryCode}/${typeCode}`
    const buffer = await PdfService.render(
      'pdf/marking_code_qr',
      {
        title: 'Marking Code',
        pageMeta: `${detail.product?.name || '-'} | ${detail.purchase?.purchaseNumber || '-'}`,
        qrValue,
        qrDataUrl: await QRCode.toDataURL(qrValue, {
          margin: 1,
          width: 260,
        }),
      },
      {
        displayHeaderFooter: false,
      }
    )

    response.header('Content-Type', 'application/pdf')
    response.header(
      'Content-Disposition',
      `attachment; filename=marking_code_${qrValue.replace(/[\\/]/g, '-')}.pdf`
    )

    return response.send(buffer)
  }

  async syncPurInvoiceDetail({ params: { id }, request }: HttpContext) {
    const payload = await syncPurchaseInvDetailValidator.validate(request.all())
    const purDetail = await PurchaseDetail.findOrFail(id)
    const invDetail = await PurchaseInvoiceDetail.findBy('purchaseDetailId', id)
    const data = {
      productId: purDetail.productId,
      qty: purDetail.qty,
      pricePerUnit: purDetail.pricePerUnit,
      totalUnitPrice: purDetail.totalUnitPrice,
      mouldPrice: purDetail.mouldPrice,
      mouldQty: purDetail.mouldQty,
      totalMouldPrice: purDetail.totalMouldPrice,
      discount: purDetail.discount,
      shippingCost: purDetail.shippingCost,
      totalPrice: purDetail.totalPrice,
      cbmPerUnit: purDetail.cbmPerUnit,
      totalCbm: purDetail.totalCbm,
      purchaseDetailId: id,
    }
    if (invDetail) {
      invDetail.merge(data)
      await invDetail.save()
    } else {
      await PurchaseInvoiceDetail.create({ ...data, purchaseInvoiceId: payload.invoiceId })
    }

    return 'Ok'
  }
}
