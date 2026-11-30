import { BaseSeeder } from '@adonisjs/lucid/seeders'
import app from '@adonisjs/core/services/app'
import env from '#start/env'
import { KemasanImportService, type KemasanImportMode } from '#services/kemasan_import_service'
import { dirname, isAbsolute } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'

export default class KemasanImportSeeder extends BaseSeeder {
  /**
   * Preview (default):
   *   node ace db:seed --files database/seeders/kemasan_import_seeder.ts
   * Apply after reviewing tmp/kemasan-import-report.json:
   *   KEMASAN_IMPORT_MODE=apply node ace db:seed --files database/seeders/kemasan_import_seeder.ts
   */
  async run() {
    const configuredMode = String(process.env.KEMASAN_IMPORT_MODE ?? 'preview').toLowerCase()
    if (configuredMode !== 'preview' && configuredMode !== 'apply') {
      throw new Error('KEMASAN_IMPORT_MODE harus bernilai preview atau apply')
    }
    const mode = configuredMode as KemasanImportMode
    const workbookPath = app.makePath('database/import/KEMASAN IMPORT.xlsx')
    const configuredUploadPath = env.get('UPLOAD_PATH')
    const uploadRoot = isAbsolute(configuredUploadPath)
      ? configuredUploadPath
      : app.makePath(configuredUploadPath)
    const reportPath = app.makePath('tmp/kemasan-import-report.json')

    const service = new KemasanImportService(workbookPath, uploadRoot)
    const report = await service.run(mode)
    await mkdir(dirname(reportPath), { recursive: true })
    await writeFile(reportPath, JSON.stringify(report, null, 2))

    console.log(
      [
        `KEMASAN import ${mode} complete`,
        `groups=${report.totals.groups}`,
        `applied=${report.totals.appliedGroups}`,
        `skipped=${report.totals.skippedGroups}`,
        `purchases=${report.totals.purchasesCreated}`,
        `duplicates=${report.totals.duplicatePurchases}`,
        `report=${reportPath}`,
      ].join(' | ')
    )
  }
}
