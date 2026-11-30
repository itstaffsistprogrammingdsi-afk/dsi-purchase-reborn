import { ProductStock } from '#types/response.type'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'

export default class ProductStockApiController {
  /**
   * Display a list of resource
   */
  async index({ request }: HttpContext) {
    const currentPage = Math.max(Number(request.input('page', 1)) || 1, 1)
    const perPage = Math.min(Math.max(Number(request.input('perPage', 24)) || 24, 1), 100)

    const countResult = await db
      .from('stocks as s')
      .countDistinct('s.product_id as total')
      .join('products as p', 'p.id', '=', 's.product_id')
      .leftJoin('images as i', 'i.owner_id', '=', 'p.id')
      .where('i.is_primary', true)

    const total = Number(countResult[0]?.total ?? 0)
    const stocks = await db
      .from('stocks as s')
      .select(['s.product_id', 'p.name', 'i.path', db.raw('sum(s.quantity) as total_stock')])
      .join('products as p', 'p.id', '=', 's.product_id')
      .leftJoin('images as i', 'i.owner_id', '=', 'p.id')
      .where('i.is_primary', true)
      .groupBy('s.product_id', 'p.name', 'i.path')
      .orderBy('p.name', 'asc')
      .offset((currentPage - 1) * perPage)
      .limit(perPage)

    const finalStocks: Array<ProductStock> = stocks.map((d) => ({
      name: d.name,
      path: d.path,
      productId: d.product_id,
      totalStock: Number(d.total_stock),
    }))

    return {
      data: finalStocks,
      meta: {
        total,
        perPage,
        currentPage,
        lastPage: Math.ceil(total / perPage),
      },
    }
  }
}
