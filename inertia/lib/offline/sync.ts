import axiosIns from '~/helpers/axios'
import {
  countOutbox,
  deleteLocalSession,
  deleteQuickItem,
  listOutbox,
  listQuickItems,
  removeOutbox,
  saveLocalSession,
  saveQuickItem,
  updateOutbox,
  type LocalSession,
  type OutboxItem,
} from './db'
import { classifySyncError, hasPendingPrerequisite, nextBackoffMs } from './policy'

export type SyncResult = {
  synced: number
  pending: number
  failed: number
  errors: string[]
  authRequired: boolean
}

export type QuickSyncResult = {
  synced: number
  pending: number
  failed: number
  errors: string[]
  authRequired: boolean
}

const SYNC_LOCK = 'dsi-purchase-sync'
const BASE_RETRY_MS = 5_000
const MAX_RETRY_MS = 30 * 60_000

let running: Promise<SyncResult> | null = null
let runningQuick: Promise<QuickSyncResult> | null = null
let retryTimer: ReturnType<typeof setTimeout> | null = null
let quickRetryTimer: ReturnType<typeof setTimeout> | null = null

type LockManagerLike = {
  request<T>(name: string, options: { mode: 'exclusive' }, callback: () => Promise<T>): Promise<T>
}

export function syncOutbox(sessionId?: string): Promise<SyncResult> {
  if (running) return running
  if (retryTimer) {
    clearTimeout(retryTimer)
    retryTimer = null
  }
  running = withSyncLock(() => runSync(sessionId)).finally(() => {
    running = null
  })
  return running
}

async function withSyncLock<T>(callback: () => Promise<T>): Promise<T> {
  const locks =
    typeof navigator === 'undefined'
      ? undefined
      : (navigator as Navigator & { locks?: LockManagerLike }).locks
  if (locks) {
    return locks.request(SYNC_LOCK, { mode: 'exclusive' }, callback)
  }
  return callback()
}

async function runSync(sessionId?: string): Promise<SyncResult> {
  const empty = {
    synced: 0,
    pending: await safeCount(sessionId),
    failed: 0,
    errors: [] as string[],
    authRequired: false,
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) return empty

  const items = await listOutbox(sessionId)
  // `complete` selalu diproses setelah foto/AR meskipun timestamp-nya sama.
  items.sort((a, b) => {
    const priority = Number(a.type === 'complete') - Number(b.type === 'complete')
    return priority || a.createdAt - b.createdAt
  })
  let synced = 0
  let authRequired = false
  const errors: string[] = []
  const completed = new Set<string>()

  for (const item of items) {
    if (item.status === 'failed') continue
    if (item.nextAttemptAt && item.nextAttemptAt > Date.now()) continue

    if (item.type === 'complete' && hasPendingPrerequisite(items, item.sessionId, completed)) {
      const message = 'Selesaikan atau buang foto yang belum tersinkron sebelum menutup sesi.'
      errors.push(message)
      await updateOutbox(item.id, { status: 'blocked_dependency', lastError: message })
      continue
    }

    await updateOutbox(item.id, { status: 'sending' })
    try {
      await send(item)
      await removeOutbox(item.id)
      completed.add(item.id)
      synced += 1
    } catch (error) {
      const kind = classifySyncError(error)
      const message = errorMessage(error)

      if (kind === 'auth') {
        authRequired = true
        errors.push(message)
        await markBlocked('blocked_auth', message, sessionId)
        break
      }

      if (kind === 'network' || kind === 'server') {
        const attempts = item.attempts + 1
        const delay = nextBackoffMs(attempts, BASE_RETRY_MS, MAX_RETRY_MS) + jitter()
        await updateOutbox(item.id, {
          status: 'pending',
          attempts,
          nextAttemptAt: Date.now() + delay,
          lastError: message,
        })
        errors.push(message)
        break
      }

      await updateOutbox(item.id, {
        status: 'failed',
        attempts: item.attempts + 1,
        lastError: message,
      })
      errors.push(message)
    }
  }

  const remaining = await listOutbox(sessionId)
  const result: SyncResult = {
    synced,
    pending: remaining.length,
    failed: remaining.filter(
      (item) => item.status === 'failed' || item.status === 'blocked_dependency'
    ).length,
    errors,
    authRequired,
  }
  dispatchSync(result)
  scheduleRetry(sessionId)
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
    try {
      await axiosIns.delete(`/api/measure/sessions/${item.sessionId}/photos/${item.photoId}`)
    } catch (error) {
      // Foto sudah tidak ada di server: tujuan item ini sudah tercapai.
      if ((error as { response?: { status?: number } })?.response?.status === 404) return
      throw error
    }
    return
  }

  await axiosIns.post(`/api/measure/sessions/${item.sessionId}/complete`)
}

async function markBlocked(status: 'blocked_auth', message: string, sessionId?: string) {
  const items = await listOutbox(sessionId)
  for (const item of items) {
    if (item.status === 'failed' || item.status === 'blocked_dependency') continue
    await updateOutbox(item.id, { status, lastError: message })
  }
}

function parseFields(fields: Record<string, string>) {
  const numeric = new Set(['lengthMm', 'widthMm', 'heightMm', 'accuracyPct'])
  const result: Record<string, string | number> = {}
  for (const [key, value] of Object.entries(fields)) {
    result[key] = numeric.has(key) ? Number(value) : value
  }
  return result
}

function errorMessage(error: unknown) {
  const response = (error as { response?: { status?: number; data?: { message?: string } } })
    ?.response
  if (response?.status === 413) {
    return 'Foto terlalu besar. Kurangi jumlah foto atau ambil ulang dengan ukuran lebih kecil.'
  }
  return response?.data?.message ?? (error instanceof Error ? error.message : 'Sinkronisasi gagal.')
}

function jitter() {
  return Math.floor(Math.random() * 1_000)
}

function dispatchSync(result: SyncResult) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('dsi-measure-sync', { detail: result }))
  }
}

async function safeCount(sessionId?: string) {
  try {
    return await countOutbox(sessionId)
  } catch {
    return 0
  }
}

function scheduleRetry(sessionId?: string) {
  if (typeof window === 'undefined') return
  if (retryTimer) clearTimeout(retryTimer)
  retryTimer = null

  void listOutbox(sessionId)
    .then((items) => {
      const now = Date.now()
      const next = items
        .filter((item) => {
          const status = item.status ?? 'pending'
          return status === 'pending' || status === 'sending'
        })
        .map((item) => item.nextAttemptAt ?? now + BASE_RETRY_MS)
        .sort((a, b) => a - b)[0]
      if (next === undefined) return
      retryTimer = setTimeout(
        () => {
          retryTimer = null
          void syncOutbox(sessionId)
        },
        Math.max(1_000, next - now)
      )
    })
    .catch(() => undefined)
}

export async function syncLocalSession(local: LocalSession) {
  return withSyncLock(async () => {
    let current = local
    if (!current.serverId) {
      const { data } = await axiosIns.post<{ id: string }>('/api/measure/sessions', {
        clientId: current.id,
        name: current.name,
        unit: current.unit,
        mode: 'reference',
        notes: current.notes,
      })
      current = { ...current, serverId: data.id }
      await saveLocalSession(current)
    }

    const uploaded = new Set(current.uploadedSides ?? [])
    for (const photo of current.photos) {
      if (!photo.blob || uploaded.has(photo.side)) continue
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
      await axiosIns.post(`/api/measure/sessions/${current.serverId}/photos`, form)
      uploaded.add(photo.side)
      current = { ...current, uploadedSides: [...uploaded] }
      await saveLocalSession(current)
    }

    if (current.status === 'completed') {
      await axiosIns.post(`/api/measure/sessions/${current.serverId}/complete`)
    }

    await deleteLocalSession(current.id)
    return { serverId: current.serverId, photos: current.photos.length }
  })
}

export function syncQuickItems(): Promise<QuickSyncResult> {
  if (runningQuick) return runningQuick
  if (quickRetryTimer) {
    clearTimeout(quickRetryTimer)
    quickRetryTimer = null
  }
  runningQuick = withSyncLock(() => runQuickSync()).finally(() => {
    runningQuick = null
  })
  return runningQuick
}

async function runQuickSync(): Promise<QuickSyncResult> {
  const initial = await listQuickItems().catch(() => [])
  const empty = {
    synced: 0,
    pending: initial.length,
    failed: 0,
    errors: [] as string[],
    authRequired: false,
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) return empty

  const items = await listQuickItems()
  let synced = 0
  let authRequired = false
  const errors: string[] = []

  for (const item of items) {
    if (item.status === 'failed') continue
    if (item.nextAttemptAt && item.nextAttemptAt > Date.now()) continue

    try {
      const form = new FormData()
      form.append('clientId', item.id)
      for (const [key, value] of Object.entries(item.fields)) form.append(key, value)
      item.photos.forEach((photo) => form.append('photos', photo.blob, photo.fileName))
      await axiosIns.post(`/api/purchase-ai/${item.purchaseId}/items/quick`, form)
      await deleteQuickItem(item.id)
      synced += 1
    } catch (error) {
      const kind = classifySyncError(error)
      const message = errorMessage(error)
      errors.push(message)

      if (kind === 'auth') {
        authRequired = true
        await markQuickBlocked(message)
        break
      }

      if (kind === 'network' || kind === 'server') {
        const attempts = item.attempts + 1
        const delay = nextBackoffMs(attempts, BASE_RETRY_MS, MAX_RETRY_MS) + jitter()
        await saveQuickItem({
          ...item,
          status: 'pending',
          attempts,
          nextAttemptAt: Date.now() + delay,
          lastError: message,
        })
        break
      }

      await saveQuickItem({
        ...item,
        status: 'failed',
        attempts: item.attempts + 1,
        lastError: message,
      })
    }
  }

  const remaining = await listQuickItems()
  const result: QuickSyncResult = {
    synced,
    pending: remaining.length,
    failed: remaining.filter((item) => item.status === 'failed').length,
    errors,
    authRequired,
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('dsi-measure-sync', {
        detail: { synced, pending: result.pending, errors },
      })
    )
  }
  scheduleQuickRetry()
  return result
}

async function markQuickBlocked(message: string) {
  const items = await listQuickItems()
  for (const item of items) {
    if (item.status === 'failed') continue
    await saveQuickItem({ ...item, status: 'blocked_auth', lastError: message })
  }
}

function scheduleQuickRetry() {
  if (typeof window === 'undefined') return
  if (quickRetryTimer) clearTimeout(quickRetryTimer)
  quickRetryTimer = null

  void listQuickItems()
    .then((items) => {
      const now = Date.now()
      const next = items
        .filter((item) => {
          const status = item.status ?? 'pending'
          return status === 'pending' || status === 'sending'
        })
        .map((item) => item.nextAttemptAt ?? now + BASE_RETRY_MS)
        .sort((a, b) => a - b)[0]
      if (next === undefined) return
      quickRetryTimer = setTimeout(
        () => {
          quickRetryTimer = null
          void syncQuickItems()
        },
        Math.max(1_000, next - now)
      )
    })
    .catch(() => undefined)
}
