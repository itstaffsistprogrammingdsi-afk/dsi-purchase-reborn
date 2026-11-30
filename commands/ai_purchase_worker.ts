import { BaseCommand } from '@adonisjs/core/ace'
import env from '#start/env'
import { AiPurchaseAnalysisService } from '#services/ai_purchase_analysis_service'

export default class AiPurchaseWorker extends BaseCommand {
  static commandName = 'purchase-ai:worker'
  static description = 'Process persistent AI purchase image analysis jobs'
  static options = { startApp: true, staysAlive: true }

  async run() {
    if (!env.get('OPENAI_API_KEY')) {
      this.logger.error(
        'OPENAI_API_KEY belum dikonfigurasi. Worker dihentikan tanpa mengambil job.'
      )
      this.exitCode = 1
      return
    }
    this.logger.info('Worker Pembelian AI aktif')
    let stopping = false
    const stop = () => {
      stopping = true
    }
    process.once('SIGINT', stop)
    process.once('SIGTERM', stop)

    while (!stopping) {
      const processed = await AiPurchaseAnalysisService.processAvailable().catch((error) => {
        this.logger.error(error)
        return 0
      })
      if (!processed) {
        await new Promise((resolve) => setTimeout(resolve, env.get('OPENAI_WORKER_POLL_MS', 2000)))
      }
    }
  }
}
