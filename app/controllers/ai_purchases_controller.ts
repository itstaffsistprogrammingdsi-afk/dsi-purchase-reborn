import AiPurchaseItem from '#models/ai_purchase_item'
import Image from '#models/image'
import Product from '#models/product'
import PurchaseBatch from '#models/purchase_batch'
import PurchasePayment from '#models/purchase_payment'
import Supplier from '#models/supplier'
import SupplierPurchase from '#models/supplier_purchase'
import SupplierPurchaseAttachment from '#models/supplier_purchase_attachment'
import PurchasePolicy from '#policies/purchase_policy'
import { ImageService } from '#services/image_service'
import { SupplierPurchaseAttachmentService } from '#services/supplier_purchase_attachment_service'
import {
  SupplierPurchaseService,
  assertPaymentWithinTotal,
  assertReplacementPaymentWithinTotal,
  normalizePaymentAmount,
} from '#services/supplier_purchase_service'
import { ImageOwnerType } from '#types/enum.type'
import { PaymentMethod } from '#types/enum.type'
import {
  createAiPurchaseItemValidator,
  createAiPurchaseValidator,
  createSupplierPurchasePaymentValidator,
  configureAiPurchaseDetailDestinationValidator,
  updateAiPurchaseItemValidator,
  saveAiPurchaseItemMeasurementValidator,
  updateSupplierPurchaseAdditionalInfoValidator,
} from '#validators/ai_purchase'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import { LabelScanService } from '#services/label_scan_service'
import * as XLSX from 'xlsx'
import ProductCategory from '#models/product_category'

export default class AiPurchasesController {
  async purchasesIndex({ inertia, request, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('view')
    const page = request.input('page', 1)
    const purchases = await SupplierPurchase.query()
      .preload('supplier')
      .preload('batch')
      .orderBy('createdAt', 'desc')
      .paginate(page, 20)
    return inertia.render('purchase-canonical/index', { purchases })
  }

  async index({ inertia, params, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('view')
    const purchaseModel = params.id ? await this.getPurchaseHeader(params.id) : null
    const batchModels = await PurchaseBatch.query().orderBy('createdAt', 'desc').limit(50)
    const purchase = purchaseModel
      ? { ...purchaseModel.serialize(), ...(await this.itemStats(purchaseModel.id)) }
      : null
    let itemsPage = null
    if (params.id) {
      const page = await this.itemQuery(params.id).paginate(1, 30)
      itemsPage = page.serialize()
    }
    const batches = batchModels.map((batch) => batch.serialize())
    return inertia.render('purchase-ai/index', { purchase, batches, itemsPage })
  }

  async list({ request, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('view')
    const page = request.input('page', 1)
    return SupplierPurchase.query()
      .preload('supplier')
      .preload('batch')
      .orderBy('createdAt', 'desc')
      .paginate(page, 20)
  }

  async create({ request, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const payload = await createAiPurchaseValidator.validate(request.all())
    if (!payload.supplierId && !payload.supplierName) {
      return response.badRequest({ message: 'Pilih supplier atau isi nama toko.' })
    }

    const purchase = await db.transaction(async (trx) => {
      let supplierId = payload.supplierId
      if (!supplierId && payload.supplierName) {
        const existing = await Supplier.query({ client: trx })
          .whereILike('name', payload.supplierName)
          .first()
        const supplier =
          existing ??
          (await Supplier.create(
            {
              name: payload.supplierName,
              code: `SUP-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
              currency: payload.currency,
            },
            { client: trx }
          ))
        supplierId = supplier.id
      }

      if (payload.purchaseBatchId) {
        const batch = await PurchaseBatch.query({ client: trx })
          .where('id', payload.purchaseBatchId)
          .where('purchaseType', payload.purchaseType)
          .first()
        if (!batch) throw new Error('Keberangkatan tidak sesuai dengan tipe pembelian')
      }

      return SupplierPurchase.create(
        {
          internalNumber: SupplierPurchaseService.generateInternalNumber(),
          purchaseType: payload.purchaseType,
          purchaseBatchId: payload.purchaseBatchId,
          supplierId: supplierId!,
          supplierInvoiceNumber: payload.supplierInvoiceNumber,
          invoiceDate: payload.invoiceDate ? DateTime.fromJSDate(payload.invoiceDate) : null,
          currency: payload.currency.toUpperCase(),
          exchangeRate: payload.exchangeRate,
          dueDate: payload.dueDate ? DateTime.fromJSDate(payload.dueDate) : null,
          status: 'draft',
          inputMethod: 'ai',
          totalAmount: 0,
          totalPaid: 0,
        },
        { client: trx }
      )
    })

    return response.created(purchase)
  }

  async update({ params, request, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const purchase = await SupplierPurchase.findOrFail(params.id)
    if (purchase.status !== 'draft') return response.conflict({ message: 'Pembelian sudah final.' })
    const payload = await createAiPurchaseValidator.validate(request.all())
    if (!payload.supplierId) return response.badRequest({ message: 'Supplier wajib dipilih.' })
    if (payload.purchaseBatchId) {
      const batch = await PurchaseBatch.query()
        .where('id', payload.purchaseBatchId)
        .where('purchaseType', payload.purchaseType)
        .first()
      if (!batch) {
        return response.badRequest({ message: 'Keberangkatan tidak sesuai dengan tipe pembelian.' })
      }
    }
    purchase.merge({
      purchaseType: payload.purchaseType,
      purchaseBatchId: payload.purchaseBatchId,
      supplierId: payload.supplierId,
      supplierInvoiceNumber: payload.supplierInvoiceNumber,
      invoiceDate: payload.invoiceDate ? DateTime.fromJSDate(payload.invoiceDate) : null,
      currency: payload.currency.toUpperCase(),
      exchangeRate: payload.exchangeRate,
      dueDate: payload.dueDate ? DateTime.fromJSDate(payload.dueDate) : null,
    })
    await purchase.save()
    return purchase
  }

  async show({ params, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('view')
    const purchase = await this.getPurchaseHeader(params.id)
    return { ...purchase.serialize(), ...(await this.itemStats(purchase.id)) }
  }

  async updateAdditionalInfo({ params, request, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const purchase = await SupplierPurchase.findOrFail(params.id)
    const payload = await updateSupplierPurchaseAdditionalInfoValidator.validate(request.all())

    purchase.additionalNote = payload.additionalNote || null
    await purchase.save()

    return purchase
  }

  async storeAttachment({ params, request, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const purchase = await SupplierPurchase.findOrFail(params.id)
    const attachmentCount = await SupplierPurchaseAttachment.query()
      .where('supplierPurchaseId', purchase.id)
      .count('* as total')

    if (Number(attachmentCount[0].$extras.total) >= 10) {
      return response.badRequest({ message: 'Maksimal 10 lampiran per pembelian.' })
    }

    const file = request.file('file', {
      size: '10mb',
      extnames: ['jpg', 'jpeg', 'png', 'webp', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'txt'],
    })

    if (!file?.isValid) {
      return response.badRequest({
        message: 'Lampiran wajib berupa gambar, PDF, Office, CSV, atau TXT maksimal 10 MB.',
      })
    }

    const attachment = await SupplierPurchaseAttachmentService.save(file, purchase.id)
    return response.created(attachment)
  }

  async deleteAttachment({ params, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const attachment = await SupplierPurchaseAttachment.query()
      .where('id', params.attachmentId)
      .where('supplierPurchaseId', params.id)
      .firstOrFail()

    await SupplierPurchaseAttachmentService.delete(attachment)
    return response.ok({ message: 'Lampiran dihapus' })
  }

  async storeItem({ params, request, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const purchase = await SupplierPurchase.findOrFail(params.id)
    if (purchase.status !== 'draft') return response.conflict({ message: 'Pembelian sudah final.' })

    const payload = await createAiPurchaseItemValidator.validate(request.all())
    const imageOptions = { size: '10mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] }
    const files = {
      front: request.file('frontImage', imageOptions),
      side: request.file('sideImage', imageOptions),
      back: request.file('backImage', imageOptions),
      left: request.file('leftImage', imageOptions),
      top: request.file('topImage', imageOptions),
      bottom: request.file('bottomImage', imageOptions),
    }

    if (!files.front?.isValid || !files.side?.isValid) {
      return response.badRequest({
        message:
          'Foto depan dan kanan wajib berupa JPG, PNG, atau WebP maksimal 10 MB. Sisi lain boleh ditambahkan.',
      })
    }
    if (Object.values(files).some((file) => file && !file.isValid)) {
      return response.badRequest({
        message: 'Semua foto harus berupa JPG, PNG, atau WebP maksimal 10 MB.',
      })
    }

    const item = await AiPurchaseItem.create({
      supplierPurchaseId: purchase.id,
      qty: payload.qty,
      pricePerUnit: payload.pricePerUnit,
      status: 'pending',
      attemptCount: 0,
    })

    const savedImages: Image[] = []
    try {
      const [frontImage, sideImage, backImage, leftImage, topImage, bottomImage] =
        await Promise.all([
          ImageService.saveOwnedImage(
            files.front!,
            ImageOwnerType.ai_purchase_item,
            item.id,
            'front'
          ),
          ImageService.saveOwnedImage(
            files.side!,
            ImageOwnerType.ai_purchase_item,
            item.id,
            'side'
          ),
          files.back
            ? ImageService.saveOwnedImage(
                files.back,
                ImageOwnerType.ai_purchase_item,
                item.id,
                'other'
              )
            : null,
          files.left
            ? ImageService.saveOwnedImage(
                files.left,
                ImageOwnerType.ai_purchase_item,
                item.id,
                'other'
              )
            : null,
          files.top
            ? ImageService.saveOwnedImage(
                files.top,
                ImageOwnerType.ai_purchase_item,
                item.id,
                'other'
              )
            : null,
          files.bottom
            ? ImageService.saveOwnedImage(
                files.bottom,
                ImageOwnerType.ai_purchase_item,
                item.id,
                'other'
              )
            : null,
        ])
      savedImages.push(
        ...[frontImage, sideImage, backImage, leftImage, topImage, bottomImage].filter(
          (image): image is Image => Boolean(image)
        )
      )
      item.merge({
        frontImageId: frontImage.id,
        sideImageId: sideImage.id,
        backImageId: backImage?.id ?? null,
        leftImageId: leftImage?.id ?? null,
        topImageId: topImage?.id ?? null,
        bottomImageId: bottomImage?.id ?? null,
      })
      await item.save()
      await SupplierPurchaseService.refreshDraftTotal(purchase.id)
      return response.created(await this.getItem(item.id))
    } catch (error) {
      await Promise.all(savedImages.map((image) => ImageService.delete(image)))
      await item.delete()
      throw error
    }
  }

  async updateItem({ params, request, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const item = await AiPurchaseItem.findOrFail(params.itemId)
    const purchase = await SupplierPurchase.findOrFail(item.supplierPurchaseId)
    if (purchase.status !== 'draft') return response.conflict({ message: 'Pembelian sudah final.' })
    const payload = await updateAiPurchaseItemValidator.validate(request.all())
    item.merge(payload)
    await item.save()
    await SupplierPurchaseService.refreshDraftTotal(purchase.id)
    return this.getItem(item.id)
  }

  async saveItemMeasurement({ params, request, response, bouncer, auth }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const item = await AiPurchaseItem.findOrFail(params.itemId)
    const purchase = await SupplierPurchase.findOrFail(item.supplierPurchaseId)
    if (purchase.status !== 'draft') return response.conflict({ message: 'Pembelian sudah final.' })
    const payload = await saveAiPurchaseItemMeasurementValidator.validate(request.all())
    if (
      ![payload.lengthCm, payload.widthCm, payload.heightCm].some(
        (value) => typeof value === 'number' && value > 0
      )
    ) {
      return response.badRequest({ message: 'Isi minimal satu dimensi hasil pengukuran.' })
    }

    item.measurement = {
      ...payload,
      measuredAt: payload.measuredAt ?? new Date().toISOString(),
      measuredBy: auth.user?.fullName ?? auth.user?.username,
    }
    await item.save()
    return this.getItem(item.id)
  }

  async scanLabel({ request, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const file = request.file('photo', {
      size: '10mb',
      extnames: ['jpg', 'jpeg', 'png', 'webp'],
    })
    if (!file?.isValid) {
      return response.badRequest({
        message: 'Foto label wajib JPG, PNG, atau WebP maksimal 10 MB.',
      })
    }
    try {
      return await LabelScanService.scan(file)
    } catch (error) {
      return response.status(503).send({
        message:
          error instanceof Error &&
          /belum dikonfigurasi|terlalu besar|tidak terbaca/i.test(error.message)
            ? error.message
            : 'Scan label gagal. Periksa koneksi/AI atau isi field secara manual.',
      })
    }
  }

  async exportExcel({ params, request, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('view')
    const purchase = await this.getPurchase(params.id)
    const categories = await ProductCategory.all()
    const categoryNames = new Map(categories.map((category) => [category.id, category.name]))
    const origin = `${request.protocol()}://${request.host()}`

    const rows: unknown[][] = [
      [
        'No',
        'Nama Produk',
        'Kode/SKU',
        'Kategori',
        'Qty',
        'MOQ',
        'Harga Satuan',
        'Mata Uang',
        'Subtotal',
        'Panjang (cm)',
        'Lebar (cm)',
        'Tinggi (cm)',
        'Diameter (cm)',
        'Metode Dimensi',
        'Sumber P/L/T',
        'Pembanding',
        'Skala px/mm',
        'Akurasi',
        'Mode Input',
        'Status',
        'Jumlah Foto',
        'Link Foto',
        'Catatan',
      ],
    ]

    purchase.aiItems.forEach((item, index) => {
      const prediction = (item.editedResult ?? item.aiResult ?? {}) as Record<string, any>
      const measurement = (item.measurement ?? {}) as Record<string, any>
      const entryMode = prediction.entryMode === 'quick' ? 'Quick (tanpa AI)' : 'AI'
      const method =
        measurement.method === 'manual_photo'
          ? 'Diukur di foto'
          : measurement.method === 'arcore'
            ? 'ARCore'
            : measurement.method === 'manual'
              ? 'Manual'
              : prediction.lengthCm || prediction.widthCm || prediction.heightCm
                ? 'Estimasi AI'
                : 'Belum ada'
      const photos = (item.photos ?? []).length
        ? item.photos!
        : [
            item.frontImage,
            item.sideImage,
            item.backImage,
            item.leftImage,
            item.topImage,
            item.bottomImage,
          ].filter(Boolean)
      const photoLinks = photos
        .map((photo: any) => `${origin}/${String(photo.path).replace(/^\/+/, '')}`)
        .join('\n')

      rows.push([
        index + 1,
        prediction.name ?? '',
        prediction.code ?? '',
        prediction.categoryId
          ? (categoryNames.get(prediction.categoryId) ?? prediction.categoryId)
          : '',
        item.qty,
        prediction.moq ?? '',
        Number(item.pricePerUnit),
        purchase.currency,
        Number(item.qty) * Number(item.pricePerUnit),
        measurement.lengthCm ?? prediction.lengthCm ?? '',
        measurement.widthCm ?? prediction.widthCm ?? '',
        measurement.heightCm ?? prediction.heightCm ?? '',
        measurement.diameterCm ?? prediction.diameterCm ?? '',
        method,
        method,
        measurement.reference?.label ?? measurement.referenceType ?? '',
        measurement.scalePxPerMm ?? '',
        measurement.accuracyPct ? `${measurement.accuracyPct}%` : (measurement.accuracyCm ?? ''),
        entryMode,
        item.status,
        photos.length,
        photoLinks,
        prediction.notes ?? prediction.description ?? '',
      ])
    })

    const worksheet = XLSX.utils.aoa_to_sheet(rows)
    worksheet['!cols'] = [
      { wch: 5 },
      { wch: 32 },
      { wch: 18 },
      { wch: 22 },
      { wch: 8 },
      { wch: 14 },
      { wch: 10 },
      { wch: 14 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 18 },
      { wch: 18 },
      { wch: 28 },
      { wch: 14 },
      { wch: 12 },
      { wch: 18 },
      { wch: 12 },
      { wch: 12 },
      { wch: 55 },
      { wch: 34 },
    ]
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Produk Purchase')
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
    response.header(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )
    response.header(
      'Content-Disposition',
      `attachment; filename="purchase-${purchase.internalNumber || purchase.id}.xlsx"`
    )
    return response.send(buffer)
  }

  async quickPage({ inertia, params, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('view')
    const purchase = await SupplierPurchase.query()
      .where('id', params.id)
      .preload('supplier')
      .firstOrFail()
    const items = await this.itemQuery(params.id).paginate(1, 30)
    return inertia.render('purchase-ai/quick', {
      purchase: purchase.serialize(),
      items: items.serialize(),
    })
  }

  async itemsPage({ params, request, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('view')
    const page = Math.max(1, Number(request.input('page', 1)) || 1)
    const limit = Math.min(50, Math.max(10, Number(request.input('limit', 30)) || 30))
    return this.itemQuery(params.id).paginate(page, limit)
  }

  async quickStoreItem({ params, request, response, bouncer, auth }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const purchase = await SupplierPurchase.findOrFail(params.id)
    if (purchase.status !== 'draft') return response.conflict({ message: 'Pembelian sudah final.' })

    const clientId = String(request.input('clientId', '') ?? '').trim()
    const validClientId =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(clientId)
    if (validClientId) {
      const existing = await AiPurchaseItem.query()
        .where('id', clientId)
        .where('supplierPurchaseId', purchase.id)
        .first()
      if (existing) return response.ok(await this.getItem(existing.id))
    }

    const name = String(request.input('name', '') ?? '').trim()
    const code = String(request.input('code', '') ?? '').trim()
    const categoryId = String(request.input('categoryId', '') ?? '').trim()
    const lengthCm = Number(request.input('lengthCm', 0))
    const widthCm = Number(request.input('widthCm', 0))
    const heightCm = Number(request.input('heightCm', 0))
    const diameterCm = Number(request.input('diameterCm', 0))
    const moq = Math.max(0, Number(request.input('moq', 0)) || 0)
    const notes = String(request.input('notes', '') ?? '').trim()
    if (!name) return response.badRequest({ message: 'Nama produk wajib diisi.' })
    if (![lengthCm, widthCm, heightCm].some((value) => Number.isFinite(value) && value > 0)) {
      return response.badRequest({ message: 'Isi minimal satu dimensi produk.' })
    }

    const photos = request.files('photos', {
      size: '15mb',
      extnames: ['jpg', 'jpeg', 'png', 'webp'],
    })
    if (!photos.length) {
      return response.badRequest({ message: 'Minimal satu foto produk wajib diunggah.' })
    }
    if (photos.length > 10) {
      return response.badRequest({ message: 'Maksimal 10 foto per produk.' })
    }
    if (photos.some((photo) => !photo.isValid)) {
      return response.badRequest({
        message: 'Semua foto harus JPG, PNG, atau WebP maksimal 15 MB.',
      })
    }
    const allowedTypes = new Set(['main', 'measure', 'label', 'detail', 'other'])
    const requestedTypes = JSON.parse(String(request.input('photoTypes', '[]'))) as string[]
    const photoTypes = photos.map((_photo, index) => {
      const requested = String(requestedTypes[index] ?? '')
      return allowedTypes.has(requested) ? requested : index === 0 ? 'measure' : 'other'
    })
    const primaryIndex = Math.min(
      Math.max(0, Number(request.input('primaryIndex', 0)) || 0),
      photos.length - 1
    )

    const measurement = JSON.parse(String(request.input('measurement', '{}'))) as Record<
      string,
      unknown
    >
    const prediction = {
      name,
      code: code || null,
      tradeName: null,
      description: null,
      lengthCm: Number.isFinite(lengthCm) && lengthCm > 0 ? lengthCm : null,
      widthCm: Number.isFinite(widthCm) && widthCm > 0 ? widthCm : null,
      heightCm: Number.isFinite(heightCm) && heightCm > 0 ? heightCm : null,
      diameterCm: Number.isFinite(diameterCm) && diameterCm > 0 ? diameterCm : null,
      moq,
      notes: notes || null,
      color: null,
      shape: null,
      categoryId: categoryId || null,
      typeId: null,
      unitId: null,
      confidence: {
        name: 1,
        dimensions: 0.7,
        color: 0,
        shape: 0,
        category: 1,
        type: 0,
      },
      uncertaintyNotes: ['Diinput cepat tanpa menunggu AI.'],
      entryMode: 'quick' as const,
    }

    const item = await AiPurchaseItem.create({
      id: validClientId ? clientId : undefined,
      supplierPurchaseId: purchase.id,
      qty: Math.max(1, Number(request.input('qty', 1)) || 1),
      pricePerUnit: Math.max(0, Number(request.input('pricePerUnit', 0)) || 0),
      status: 'succeeded',
      attemptCount: 1,
      aiResult: prediction,
      editedResult: prediction,
      measurement: {
        ...measurement,
        lengthCm: prediction.lengthCm,
        widthCm: prediction.widthCm,
        heightCm: prediction.heightCm,
        diameterCm: prediction.diameterCm,
        method: 'manual_photo',
        measuredAt: String(measurement.measuredAt ?? new Date().toISOString()),
        measuredBy: auth.user?.fullName ?? auth.user?.username,
      },
    })

    const savedImages: Image[] = []
    try {
      for (const [index, photo] of photos.entries()) {
        const image = await ImageService.saveOwnedImage(
          photo,
          ImageOwnerType.ai_purchase_item,
          item.id,
          index === 0 ? 'front' : 'other',
          index
        )
        image.merge({
          photoType: photoTypes[index],
          sortOrder: index,
          isPrimary: index === primaryIndex,
        })
        await image.save()
        savedImages.push(image)
      }
      item.frontImageId = savedImages[primaryIndex].id
      item.sideImageId = savedImages[1]?.id ?? null
      await item.save()
      await SupplierPurchaseService.refreshDraftTotal(purchase.id)
      return response.created(await this.getItem(item.id))
    } catch (error) {
      await Promise.all(savedImages.map((image) => ImageService.delete(image)))
      await item.delete()
      throw error
    }
  }

  async retryItem({ params, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const item = await AiPurchaseItem.findOrFail(params.itemId)
    item.merge({ status: 'pending', attemptCount: 0, errorMessage: null, nextAttemptAt: null })
    await item.save()
    return item
  }

  async deleteItem({ params, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const item = await this.getItem(params.itemId)
    const purchase = await SupplierPurchase.findOrFail(item.supplierPurchaseId)
    if (purchase.status !== 'draft') throw new Error('Pembelian sudah final')
    await Promise.all(
      (
        [
          item.frontImage,
          item.sideImage,
          item.backImage,
          item.leftImage,
          item.topImage,
          item.bottomImage,
        ].filter(Boolean) as unknown as Image[]
      ).map((image) => ImageService.delete(image))
    )
    await item.delete()
    await SupplierPurchaseService.refreshDraftTotal(purchase.id)
    return { message: 'Produk dihapus' }
  }

  async candidates({ params, request, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('view')
    const item = await AiPurchaseItem.findOrFail(params.itemId)
    const prediction = item.editedResult ?? item.aiResult
    const name = String(request.input('name', prediction?.name ?? '')).trim()
    if (!name) return []
    const ignoredWords = new Set([
      'bentuk',
      'warna',
      'produk',
      'barang',
      'ukuran',
      'dengan',
      'untuk',
    ])
    const words = name
      .split(/\s+/)
      .map((word) => word.replace(/[^\p{L}\p{N}-]/gu, ''))
      .filter((word) => word.length > 2 && !ignoredWords.has(word.toLowerCase()))
      .slice(0, 6)
    const query = Product.query()
      .preload('mainImage')
      .preload('frontImage')
      .preload('sideImage')
      .preload('category')
      .preload('unit')
      .limit(5)
    query.where((scope) => {
      scope.whereILike('name', `%${name}%`)
      for (const word of words) scope.orWhereILike('name', `%${word}%`)
    })
    const scoreParts = [
      'case when lower(name) = lower(?) then 1000 when name ilike ? then 500 else 0 end',
      ...words.map(() => 'case when name ilike ? then 10 else 0 end'),
    ]
    const scoreBindings: Array<string> = [name, `%${name}%`, ...words.map((word) => `%${word}%`)]
    if (prediction?.categoryId) {
      scoreParts.push('case when category_id = ? then 3 else 0 end')
      scoreBindings.push(String(prediction.categoryId))
    }
    if (prediction?.typeId) {
      scoreParts.push('case when type_id = ? then 2 else 0 end')
      scoreBindings.push(String(prediction.typeId))
    }
    query.orderByRaw(`(${scoreParts.join(' + ')}) desc, name asc`, scoreBindings)
    return query
  }

  async addPayment({ params, request, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    let purchase = await SupplierPurchase.findOrFail(params.id)
    if (purchase.status === 'cancelled') {
      return response.badRequest({
        message: 'Pembayaran tidak dapat diubah pada pembelian yang dibatalkan.',
      })
    }
    purchase = await SupplierPurchaseService.refreshDraftTotal(purchase.id)
    const payload = await createSupplierPurchasePaymentValidator.validate(request.all())
    const sameCurrency = payload.currency.toUpperCase() === purchase.currency.toUpperCase()
    let baseAmount: number
    try {
      baseAmount = normalizePaymentAmount(payload.amount, sameCurrency, payload.exchangeRate)
      assertPaymentWithinTotal(Number(purchase.totalAmount), Number(purchase.totalPaid), baseAmount)
    } catch (error) {
      return response.badRequest({
        message: error instanceof Error ? error.message : 'Pembayaran tidak valid',
      })
    }

    await PurchasePayment.create({
      paymentNumber: `PAY/${purchase.internalNumber.replaceAll('/', '-')}/${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      supplierPurchaseId: purchase.id,
      paymentDate: DateTime.fromJSDate(payload.paymentDate),
      method: payload.method as PaymentMethod,
      currency: payload.currency.toUpperCase(),
      exchangeRate: payload.exchangeRate,
      amount: payload.amount,
      baseAmount,
      notes: payload.notes,
    })
    await SupplierPurchaseService.refreshTotals(purchase.id)
    return response.created({ message: 'Pembayaran tersimpan' })
  }

  async updatePayment({ params, request, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    let purchase = await SupplierPurchase.findOrFail(params.id)
    if (purchase.status === 'cancelled') {
      return response.badRequest({
        message: 'Pembayaran tidak dapat diubah pada pembelian yang dibatalkan.',
      })
    }
    purchase = await SupplierPurchaseService.refreshDraftTotal(purchase.id)
    const payment = await PurchasePayment.query()
      .where('id', params.paymentId)
      .where('supplierPurchaseId', purchase.id)
      .firstOrFail()
    const payload = await createSupplierPurchasePaymentValidator.validate(request.all())
    const sameCurrency = payload.currency.toUpperCase() === purchase.currency.toUpperCase()
    let baseAmount: number
    try {
      baseAmount = normalizePaymentAmount(payload.amount, sameCurrency, payload.exchangeRate)
      const previousBaseAmount = Number(payment.baseAmount ?? payment.amount)
      assertReplacementPaymentWithinTotal(
        Number(purchase.totalAmount),
        Number(purchase.totalPaid),
        previousBaseAmount,
        baseAmount
      )
    } catch (error) {
      return response.badRequest({
        message: error instanceof Error ? error.message : 'Pembayaran tidak valid',
      })
    }

    payment.merge({
      paymentDate: DateTime.fromJSDate(payload.paymentDate),
      method: payload.method as PaymentMethod,
      currency: payload.currency.toUpperCase(),
      exchangeRate: payload.exchangeRate,
      amount: payload.amount,
      baseAmount,
      notes: payload.notes,
    })
    await payment.save()
    await SupplierPurchaseService.refreshTotals(purchase.id)
    return response.ok({ message: 'Pembayaran diperbarui' })
  }

  async deletePayment({ params, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const purchase = await SupplierPurchase.findOrFail(params.id)
    if (purchase.status === 'cancelled') {
      return response.badRequest({
        message: 'Pembayaran tidak dapat diubah pada pembelian yang dibatalkan.',
      })
    }
    const payment = await PurchasePayment.query()
      .where('id', params.paymentId)
      .where('supplierPurchaseId', purchase.id)
      .firstOrFail()

    await payment.delete()
    await SupplierPurchaseService.refreshTotals(purchase.id)
    return response.ok({ message: 'Pembayaran dihapus' })
  }

  async finalize({ params, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    try {
      const purchase = await SupplierPurchaseService.finalize(params.id)
      return purchase
    } catch (error) {
      return response.badRequest({
        message: error instanceof Error ? error.message : 'Finalisasi gagal',
      })
    }
  }

  async configureDetailDestination({ params, request, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const payload = await configureAiPurchaseDetailDestinationValidator.validate(request.all())

    try {
      const detail = await SupplierPurchaseService.configureDetailDestination(
        params.id,
        params.detailId,
        payload
      )
      return response.ok(detail)
    } catch (error) {
      return response.badRequest({
        message: error instanceof Error ? error.message : 'Gagal membuat kode barang',
      })
    }
  }

  private getPurchaseHeader(id: string) {
    return SupplierPurchase.query()
      .where('id', id)
      .preload('supplier')
      .preload('batch')
      .preload('payments', (payments) => payments.orderBy('paymentDate', 'asc'))
      .preload('attachments', (attachments) => attachments.orderBy('createdAt', 'asc'))
      .preload('details', (details) => {
        details
          .preload('product', (product) => product.preload('frontImage').preload('sideImage'))
          .preload('warehouse')
          .preload('division')
          .preload('purchaseRequestItem', (item) => {
            item.preload('purchaseRequest', (purchaseRequest) => {
              purchaseRequest.preload('requesterWarehouse').preload('requesterDivision')
            })
          })
      })
      .firstOrFail()
  }

  private async itemStats(purchaseId: string) {
    const [total] = await AiPurchaseItem.query()
      .where('supplierPurchaseId', purchaseId)
      .count('* as total')
    const [succeeded] = await AiPurchaseItem.query()
      .where('supplierPurchaseId', purchaseId)
      .where('status', 'succeeded')
      .count('* as total')
    const itemCount = Number(total.$extras.total)
    return {
      aiItemCount: itemCount,
      aiItemsSucceeded: Number(succeeded.$extras.total),
      aiItemsReady: itemCount > 0 && Number(succeeded.$extras.total) === itemCount,
    }
  }

  private itemQuery(purchaseId: string) {
    return AiPurchaseItem.query()
      .where('supplierPurchaseId', purchaseId)
      .preload('frontImage')
      .preload('sideImage')
      .preload('backImage')
      .preload('leftImage')
      .preload('topImage')
      .preload('bottomImage')
      .preload('photos', (photos) => photos.orderBy('sortOrder', 'asc'))
      .preload('selectedProduct', (product) => product.preload('frontImage').preload('sideImage'))
      .orderBy('createdAt', 'asc')
  }

  private getItem(id: string) {
    return AiPurchaseItem.query()
      .where('id', id)
      .preload('frontImage')
      .preload('sideImage')
      .preload('backImage')
      .preload('leftImage')
      .preload('topImage')
      .preload('bottomImage')
      .preload('photos', (photos) => photos.orderBy('sortOrder', 'asc'))
      .preload('selectedProduct', (product) => product.preload('frontImage').preload('sideImage'))
      .firstOrFail()
  }

  private getPurchase(id: string) {
    return SupplierPurchase.query()
      .where('id', id)
      .preload('supplier')
      .preload('batch')
      .preload('payments', (payments) => payments.orderBy('paymentDate', 'asc'))
      .preload('attachments', (attachments) => attachments.orderBy('createdAt', 'asc'))
      .preload('details', (details) => {
        details
          .preload('product', (product) => product.preload('frontImage').preload('sideImage'))
          .preload('warehouse')
          .preload('division')
          .preload('purchaseRequestItem', (item) => {
            item.preload('purchaseRequest', (purchaseRequest) => {
              purchaseRequest.preload('requesterWarehouse').preload('requesterDivision')
            })
          })
      })
      .preload('aiItems', (items) => {
        items
          .preload('frontImage')
          .preload('sideImage')
          .preload('backImage')
          .preload('leftImage')
          .preload('topImage')
          .preload('bottomImage')
          .preload('photos', (photos) => photos.orderBy('sortOrder', 'asc'))
          .preload('selectedProduct', (product) =>
            product.preload('frontImage').preload('sideImage')
          )
          .orderBy('createdAt', 'asc')
      })
      .firstOrFail()
  }
}
