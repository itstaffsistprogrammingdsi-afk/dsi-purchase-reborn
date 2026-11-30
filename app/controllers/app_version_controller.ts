import type { HttpContext } from '@adonisjs/core/http'

export default class AppVersionController {
  async show({ response }: HttpContext) {
    response.header('Cache-Control', 'no-store')
    return response.json({
      name: 'DSI Purchase',
      version: process.env.APP_VERSION ?? '1.0.0',
      build: Number(process.env.APP_BUILD ?? 1),
      minSupportedVersion: process.env.APP_MIN_VERSION ?? '1.0.0',
      apkUrl: process.env.APP_APK_URL ?? null,
      notes: process.env.APP_RELEASE_NOTES ?? 'Rilis internal DSI Purchase.',
      serverTime: new Date().toISOString(),
    })
  }
}
