import Product from '#models/product'
import { ImageService } from '#services/image_service'
import { ProductService } from '#services/product_service'
import { ImageOwnerType } from '#types/enum.type'
import { createProductValidator } from '#validators/product'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'

const productImageOptions = { size: '20mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] }

export default class ProductApiController {
  /**
   * Display a list of resource
   */
  async index({ request }: HttpContext) {
    const search = String(request.input('search', '')).trim()
    const withMainImage = request.input('withMainImage')
    const withUnit = request.input('withUnit')
    const withComponents = request.input('withComponents')
    const ids = request.input('ids')
    const data = Product.query()

    if (ids && Array.isArray(ids)) {
      data.whereIn('id', ids)
    } else {
      data.limit(30)
    }

    if (search) {
      data.where((query) => {
        query
          .whereILike('name', `%${search}%`)
          .orWhereILike('code', `%${search}%`)
          .orWhereILike('trade_name', `%${search}%`)
      })
    }

    if (withMainImage) {
      data.preload('mainImage')
    }

    if (withUnit) {
      data.preload('category').preload('unit')
    }

    if (withComponents) {
      data.preload('components', (componentQuery) => componentQuery.orderBy('createdAt', 'asc'))
    }

    return await data
  }

  /**
   * Handle form submission for the create action
   */
  async store({ request, response }: HttpContext) {
    const payload = await createProductValidator.validate(request.all())
    const frontImage = request.file('frontImage', productImageOptions)
    const sideImage = request.file('sideImage', productImageOptions)

    if (!frontImage || !sideImage || !frontImage.isValid || !sideImage.isValid) {
      return response.badRequest({ message: 'Foto front dan side wajib diisi.' })
    }

    const cbmPerUnit = await ProductService.calculateCbm(payload)
    const { components, ...productPayload } = payload
    const data = await db.transaction(async (trx) => {
      const product = new Product()
      product.useTransaction(trx)
      product.merge({ ...productPayload, cbmPerUnit })
      await product.save()
      await ProductService.syncComponents(product.id, components, trx)
      return product
    })
    await Promise.all([
      ImageService.saveOwnedImage(frontImage, ImageOwnerType.product, data.id, 'front'),
      ImageService.saveOwnedImage(sideImage, ImageOwnerType.product, data.id, 'side'),
    ])
    await data.load('frontImage')
    await data.load('sideImage')
    await data.load('mainImage')

    return data
  }

  /**
   * Show individual record
   */
  async show({ params, request }: HttpContext) {
    const id = params.id ?? null

    const withMainImage = request.input('withMainImage')
    const withUnit = request.input('withUnit')
    const withComponents = request.input('withComponents')

    const data = Product.query()

    if (withMainImage) {
      data.preload('mainImage')
    }

    if (withUnit) {
      data.preload('category').preload('unit')
    }

    if (withComponents) {
      data.preload('components', (componentQuery) => componentQuery.orderBy('createdAt', 'asc'))
    }

    return await data.where('id', id).first()
  }

  /**
   * Handle form submission for the edit action
   */
  // async update({ params, request }: HttpContext) {}

  /**
   * Delete record
   */
  // async destroy({ params }: HttpContext) {}
}
