import app from '@adonisjs/core/services/app'
import env from '#start/env'
import { isAbsolute, join } from 'node:path'

/**
 * UPLOAD_PATH boleh relatif terhadap root aplikasi (development) atau absolut
 * (volume VPS). Jangan memakai app.makePath untuk path absolut karena akan
 * menempelkannya ke root aplikasi.
 */
export function resolveUploadPath(...parts: string[]) {
  const basePath = env.get('UPLOAD_PATH')
  return isAbsolute(basePath) ? join(basePath, ...parts) : app.makePath(join(basePath, ...parts))
}
