import Product from '#models/product'
import Image from '#models/image'
import MasterPolicy from '#policies/master_policy'
import { ImageService } from '#services/image_service'
import { ProductService } from '#services/product_service'
import { createProductValidator, updateProductValidator } from '#validators/product'
import type { HttpContext } from '@adonisjs/core/http'
import { ImageOwnerType } from '#types/enum.type'
import db from '@adonisjs/lucid/services/db'

const productImageOptions = { size: '20mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] }

export default class ProductMasterController {
  /**
   * Display a list of resource
   */
  async index({ inertia, request, bouncer }: HttpContext) {
    await bouncer.with(MasterPolicy).authorize('view')

    const page = request.input('page', 1)
    const name = request.input('name')
    const limit = 10

    const query = Product.query()
      .preload('category')
      .preload('type')
      .preload('unit')
      .preload('images', (images) => images.orderBy('sortOrder', 'asc'))
      .preload('frontImage')
      .preload('sideImage')
      .preload('mainImage')
      .preload('components', (componentQuery) => componentQuery.orderBy('createdAt', 'asc'))

    if (name) {
      query.whereILike('name', `%${name}%`)
    }

    const data = await query.orderBy('createdAt', 'desc').paginate(page, limit)

    // const serialized = data.serialize()

    // serialized.data = serialized.data.map((item) => {
    //   return {
    //     ...item,
    //     imagePath: item.images?.[0]?.path ?? null,
    //   }
    // })

    return inertia.render('master/product/index', {
      data,
      name,
    })
  }

  /**
   * Display form to create a new record
   */
  async create({ bouncer }: HttpContext) {
    await bouncer.with(MasterPolicy).authorize('create')
  }

  /**
   * Handle form submission for the create action
   */
  async store({ request, response, bouncer }: HttpContext) {
    await bouncer.with(MasterPolicy).authorize('create')

    const data = request.all()
    const payload = await createProductValidator.validate(data)

    const frontImage =
      request.file('frontImage', productImageOptions) ?? request.file('image', productImageOptions)
    const sideImage = request.file('sideImage', productImageOptions)

    if (!frontImage || !sideImage || !frontImage.isValid || !sideImage.isValid) {
      return response.badRequest({ message: 'Foto front dan side wajib diisi.' })
    }
    const cbmPerUnit = await ProductService.calculateCbm(payload)
    const { components, ...productPayload } = payload
    const product = await db.transaction(async (trx) => {
      const createdProduct = new Product()
      createdProduct.useTransaction(trx)
      createdProduct.merge({ ...productPayload, cbmPerUnit })
      await createdProduct.save()
      await ProductService.syncComponents(createdProduct.id, components, trx)
      return createdProduct
    })
    await ImageService.saveOwnedImage(frontImage, ImageOwnerType.product, product.id, 'front')
    await ImageService.saveOwnedImage(sideImage, ImageOwnerType.product, product.id, 'side')

    return response.redirect().toPath('/master/products')
  }
  /**
   * Show individual record
   */
  // async show({ params }: HttpContext) {}

  /**
   * Edit individual record
   */
  // async edit({ params }: HttpContext) {}

  /**
   * Handle form submission for the edit action
   */
  async update({ params, request, response, bouncer }: HttpContext) {
    const id = params.id ?? ''
    const data = request.body()
    for (const field of [
      'lengthCm',
      'widthCm',
      'heightCm',
      'cbmPerUnit',
      'basePrice',
      'branchPickupPrice',
      'weightKg',
    ]) {
      if (data[field] === null) {
        delete data[field]
      }
    }
    const payload = await updateProductValidator.validate({ ...data, id })

    const product = await Product.findOrFail(id)
    await bouncer.with(MasterPolicy).authorize('edit', product)
    const frontImage =
      request.file('frontImage', productImageOptions) ?? request.file('image', productImageOptions)
    const sideImage = request.file('sideImage', productImageOptions)

    const [existingFront, existingSide] = await Promise.all([
      Image.query()
        .where('ownerType', 'product')
        .where('ownerId', product.id)
        .where('role', 'front')
        .first(),
      Image.query()
        .where('ownerType', 'product')
        .where('ownerId', product.id)
        .where('role', 'side')
        .first(),
    ])
    if ((!existingFront && !frontImage) || (!existingSide && !sideImage)) {
      return response.badRequest({
        message: 'Lengkapi foto front dan side sebelum menyimpan perubahan.',
      })
    }
    if ((frontImage && !frontImage.isValid) || (sideImage && !sideImage.isValid)) {
      return response.badRequest({ message: 'Format atau ukuran foto tidak valid.' })
    }
    const cbmPerUnit = await ProductService.calculateCbm(payload)
    const { components, ...productPayload } = payload
    await db.transaction(async (trx) => {
      product.useTransaction(trx)
      await product.merge({ ...productPayload, cbmPerUnit }).save()
      await ProductService.syncComponents(product.id, components, trx)
    })
    if (frontImage)
      await ImageService.saveOwnedImage(frontImage, ImageOwnerType.product, product.id, 'front')
    if (sideImage)
      await ImageService.saveOwnedImage(sideImage, ImageOwnerType.product, product.id, 'side')

    return response.redirect().withQs().toPath('/master/products')
  }

  /**
   * Delete record
   */
  async destroy({ params, response, bouncer }: HttpContext) {
    const product = await Product.findOrFail(params.id)
    await bouncer.with(MasterPolicy).authorize('delete', product)

    const transactionRelations = await ProductService.findTransactionRelations(product.id)

    if (transactionRelations.length > 0) {
      return response.conflict({
        message:
          'Produk tidak dapat dihapus karena masih memiliki data terkait: ' +
          transactionRelations.join(', ') +
          '.',
      })
    }

    const images = await Image.query().where('ownerType', 'product').where('ownerId', product.id)
    await Promise.all(images.map((image) => ImageService.delete(image)))
    await product.delete()

    return response.ok({ message: 'Produk berhasil dihapus' })
  }
}
