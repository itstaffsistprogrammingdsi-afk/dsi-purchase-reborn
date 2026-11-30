import type { HttpContext } from '@adonisjs/core/http'

export default class DocsController {
  index({ inertia }: HttpContext) {
    return inertia.render('docs/main_flow.page', {})
  }
}
