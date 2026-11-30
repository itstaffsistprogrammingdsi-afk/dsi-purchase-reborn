import axiosIns from '~/helpers/axios'
import {
  countOutbox,
  deleteLocalSession,
  deleteQuickItem,
  listQuickItems,
  saveQuickItem,
  isNetworkError,
  listOutbox,
  removeOutbox,
  saveLocalSession,
  updateOutbox,
  type LocalSession,
  type OutboxItem,
} from './db'

export type SyncResult = {
  synced: number
  pending: number
  failed: number
  errors: string[]
}

let running: Promise<SyncResult> | null = null

export function syncOutbox(sessionId?: string): Promise<SyncResult> {
  if (running) return running
  running = runSync(sessionId).finally(() => {
    running = null
  })
  return running
}

async function runSync(sessionId?: string): Promise<SyncResult> {
  const empty = {
    synced: 0,
    pending: await safeCount(sessionId),
    failed: 0,
    errors: [] as string[],
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) return empty

  const items = await listOutbox()
  let synced = 0
  let failed = 0
  const errors: string[] = []

  for (const item of items) {
    try {
      await send(item)
      await removeOutbox(item.id)
      synced += 1
    } catch (error) {
      if (isNetworkError(error)) break
      failed += 1
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        (error instanceof Error ? error.message : 'Sinkronisasi gagal.')
      errors.push(message)
      await updateOutbox(item.id, {
        attempts: item.attempts + 1,
        lastError: message,
      })
    }
  }

  const result: SyncResult = {
    synced,
    pending: await safeCount(sessionId),
    failed,
    errors,
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('dsi-measure-sync', { detail: result }))
  }
  return result
}

async function send(item: OutboxItem) {
  if (item.type === 'photo') {
    const form = new FormData()
    for (const [key, value] of Object.entries(item.fields ?? {})) {
      if (value !== undefined && value !== '') form.append(key, value)
    }
    if (item.blob) form.append('photo', item.blob, item.fileName ?? 'foto.jpg')
    await axiosIns.post(`/api/measure/sessions/${item.sessionId}/photos`, form)
    return
  }

  if (item.type === 'ar') {
    await axiosIns.post(
      `/api/measure/sessions/${item.sessionId}/ar`,
      parseFields(item.fields ?? {})
    )
    return
  }

  if (item.type === 'deletePhoto') {
    await axiosIns.delete(`/api/measure/sessions/${item.sessionId}/photos/${item.photoId}`)
    return
  }

  await axiosIns.post(`/api/measure/sessions/${item.sessionId}/complete`)
}

function parseFields(fields: Record<string, string>) {
  const numeric = new Set(['lengthMm', 'widthMm', 'heightMm', 'accuracyPct'])
  const result: Record<string, string | number> = {}
  for (const [key, value] of Object.entries(fields)) {
    result[key] = numeric.has(key) ? Number(value) : value
  }
  return result
}

async function safeCount(sessionId?: string) {
  try {
    return await countOutbox(sessionId)
  } catch {
    return 0
  }
}

export async function syncLocalSession(local: LocalSession) {
  let serverId = local.serverId
  if (!serverId) {
    const { data } = await axiosIns.post<{ id: string }>('/api/measure/sessions', {
      name: local.name,
      unit: local.unit,
      mode: 'reference',
      notes: local.notes,
    })
    serverId = data.id
    await saveLocalSession({ ...local, serverId })
  }

  for (const photo of local.photos) {
    if (!photo.blob) continue
    const form = new FormData()
    form.append('side', photo.side)
    form.append('values', JSON.stringify(photo.values))
    if (photo.points) form.append('points', JSON.stringify(photo.points))
    if (photo.referenceType) form.append('referenceType', photo.referenceType)
    if (photo.referenceWidthMm) form.append('referenceWidthMm', String(photo.referenceWidthMm))
    if (photo.referenceHeightMm) form.append('referenceHeightMm', String(photo.referenceHeightMm))
    if (photo.scalePxPerMm) form.append('scalePxPerMm', String(photo.scalePxPerMm))
    if (photo.accuracyPct) form.append('accuracyPct', String(photo.accuracyPct))
    form.append('method', 'reference')
    form.append('photo', photo.blob, photo.fileName ?? `ukur-${photo.side}.jpg`)
    await axiosIns.post(`/api/measure/sessions/${serverId}/photos`, form)
  }

  if (local.status === 'completed') {
    await axiosIns.post(`/api/measure/sessions/${serverId}/complete`)
  }

  await deleteLocalSession(local.id)
  return { serverId, photos: local.photos.length }
}

export async function syncQuickItems() {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const queued = await listQuickItems()
    return { synced: 0, pending: queued.length, errors: [] as string[] }
  }
  const items = await listQuickItems()
  let synced = 0
  const errors: string[] = []
  for (const item of items) {
    try {
      const form = new FormData()
      form.append('clientId', item.id)
      for (const [key, value] of Object.entries(item.fields)) form.append(key, value)
      item.photos.forEach((photo) => form.append('photos', photo.blob, photo.fileName))
      await axiosIns.post(`/api/purchase-ai/${item.purchaseId}/items/quick`, form)
      await deleteQuickItem(item.id)
      synced += 1
    } catch (error) {
      if (isNetworkError(error)) break
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        (error instanceof Error ? error.message : 'Sinkronisasi produk gagal.')
      errors.push(message)
      await saveQuickItem({
        ...item,
        attempts: item.attempts + 1,
        lastError: message,
      })
    }
  }
  const remaining = await listQuickItems()
  const pending = remaining.length
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('dsi-measure-sync', { detail: { synced, pending, errors } })
    )
  }
  return { synced, pending, errors }
}
