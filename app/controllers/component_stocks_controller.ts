import StoragePolicy from '#policies/storage_policy'
import type { HttpContext } from '@adonisjs/core/http'

export default class ComponentStocksController {
  async index({ inertia, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('view')
    return inertia.render('component-stock/index' as never, {})
  }
}
