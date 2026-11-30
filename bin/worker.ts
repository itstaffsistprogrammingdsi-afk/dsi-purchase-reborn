/*
|--------------------------------------------------------------------------
| AI purchase worker entrypoint
|--------------------------------------------------------------------------
|
| Entrypoint ini sengaja tidak memakai Ace command loader agar worker tetap
| bisa berjalan meskipun ada masalah pada metadata command. Worker memakai
| application context AdonisJS yang sama dengan server web.
|
*/

import 'reflect-metadata'
import { Ignitor, prettyPrintError } from '@adonisjs/core'

const APP_ROOT = new URL('../', import.meta.url)

const IMPORTER = (filePath: string) => {
  if (filePath.startsWith('./') || filePath.startsWith('../')) {
    return import(new URL(filePath, APP_ROOT).href)
  }
  return import(filePath)
}

async function main() {
  const ignitor = new Ignitor(APP_ROOT, { importer: IMPORTER })
  const app = ignitor.createApp('console')

  app.booting(async () => {
    await import('#start/env')
  })

  await app.init()
  await app.boot()
  await app.start(() => {})

  const { default: env } = await import('#start/env')
  const { AiPurchaseAnalysisService } = await import('#services/ai_purchase_analysis_service')

  if (!env.get('OPENAI_API_KEY')) {
    console.error('OPENAI_API_KEY belum dikonfigurasi. Worker dihentikan.')
    await app.terminate()
    process.exitCode = 1
    return
  }

  let stopping = false
  const stop = () => {
    stopping = true
  }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)

  console.log('Worker Pembelian AI aktif')
  while (!stopping) {
    const processed = await AiPurchaseAnalysisService.processAvailable().catch((error) => {
      console.error(error)
      return 0
    })
    if (!processed) {
      await new Promise((resolve) => setTimeout(resolve, env.get('OPENAI_WORKER_POLL_MS', 2000)))
    }
  }

  await app.terminate()
}

main().catch(prettyPrintError)
