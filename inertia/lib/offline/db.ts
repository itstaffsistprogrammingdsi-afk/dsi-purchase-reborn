import type { MeasureSide } from '~/lib/measure-core'

export type OutboxType = 'photo' | 'ar' | 'complete' | 'deletePhoto'
export type OutboxStatus = 'pending' | 'sending' | 'failed' | 'blocked_auth' | 'blocked_dependency'

export type OutboxItem = {
  id: string
  type: OutboxType
  sessionId: string
  side?: MeasureSide
  photoId?: string
  fields?: Record<string, string>
  blob?: Blob
  fileName?: string
  createdAt: number
  attempts: number
  status?: OutboxStatus
  nextAttemptAt?: number
  lastError?: string
}

export type LocalPhoto = {
  id: string
  side: MeasureSide
  values: Partial<Record<'length' | 'width' | 'height', number>>
  points?: Record<string, unknown>
  referenceType?: string
  referenceWidthMm?: number
  referenceHeightMm?: number
  scalePxPerMm?: number
  accuracyPct?: number
  blob?: Blob
  fileName?: string
  createdAt: string
}

export type LocalSession = {
  id: string
  name: string
  unit: 'cm' | 'mm'
  mode: 'reference'
  notes?: string
  status: 'draft' | 'completed'
  photos: LocalPhoto[]
  createdAt: string
  updatedAt: string
  serverId?: string
  uploadedSides?: MeasureSide[]
}

const DB_NAME = 'dsi-purchase-offline'
const DB_VERSION = 3
const STORE = 'outbox'
const LOCAL_STORE = 'localSessions'
const QUICK_STORE = 'quickItems'
let dbPromise: Promise<IDBDatabase> | null = null

function openDb() {
  if (dbPromise) return dbPromise
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'))
      return
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' })
        store.createIndex('sessionId', 'sessionId')
        store.createIndex('createdAt', 'createdAt')
      }
      if (!db.objectStoreNames.contains(LOCAL_STORE)) {
        db.createObjectStore(LOCAL_STORE, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(QUICK_STORE)) {
        const store = db.createObjectStore(QUICK_STORE, { keyPath: 'id' })
        store.createIndex('purchaseId', 'purchaseId')
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Gagal membuka penyimpanan offline.'))
  })
  return dbPromise
}

async function withNamedStore<T>(
  name: string,
  mode: IDBTransactionMode,
  callback: (store: IDBObjectStore) => IDBRequest<T>
) {
  const db = await openDb()
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(name, mode)
    const request = callback(transaction.objectStore(name))
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Operasi penyimpanan gagal.'))
  })
}

async function withStore<T>(
  mode: IDBTransactionMode,
  callback: (store: IDBObjectStore) => IDBRequest<T>
) {
  return withNamedStore(STORE, mode, callback)
}

export function newOutboxId() {
  return crypto.randomUUID()
}

export async function enqueue(
  item: Omit<OutboxItem, 'id' | 'createdAt' | 'attempts'> & { id?: string }
) {
  const record: OutboxItem = {
    ...item,
    id: item.id ?? newOutboxId(),
    createdAt: Date.now(),
    attempts: 0,
    status: 'pending',
  }
  await withStore('readwrite', (store) => store.put(record))
  notifyQueueChanged()
  return record
}

export async function listOutbox(sessionId?: string) {
  const items = await withStore<OutboxItem[]>('readonly', (store) => store.getAll())
  return items
    .filter((item) => !sessionId || item.sessionId === sessionId)
    .sort((a, b) => a.createdAt - b.createdAt)
}

export async function removeOutbox(id: string) {
  await withStore('readwrite', (store) => store.delete(id))
  notifyQueueChanged()
}

export async function updateOutbox(id: string, patch: Partial<OutboxItem>) {
  const existing = await withStore<OutboxItem | undefined>('readonly', (store) => store.get(id))
  if (!existing) return
  await withStore('readwrite', (store) => store.put({ ...existing, ...patch }))
  notifyQueueChanged()
}

export async function retryOutboxItem(id: string) {
  await updateOutbox(id, { status: 'pending', nextAttemptAt: undefined })
}

export async function clearOutbox(sessionId?: string) {
  if (!sessionId) {
    await withStore('readwrite', (store) => store.clear())
    notifyQueueChanged()
    return
  }
  const items = await listOutbox(sessionId)
  await Promise.all(items.map((item) => removeOutbox(item.id)))
}

export async function countOutbox(sessionId?: string) {
  const items = await listOutbox(sessionId)
  return items.length
}

function notifyQueueChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('dsi-measure-queue'))
  }
}

export function isNetworkError(error: unknown) {
  const candidate = error as { response?: { status?: number }; code?: string; message?: string }
  if (!candidate?.response) return true
  const status = candidate.response.status ?? 0
  return status >= 500 || status === 0
}

export async function listLocalSessions() {
  const sessions = await withNamedStore<LocalSession[]>('localSessions', 'readonly', (store) =>
    store.getAll()
  )
  return sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function getLocalSession(id: string) {
  return withNamedStore<LocalSession | undefined>('localSessions', 'readonly', (store) =>
    store.get(id)
  )
}

export async function saveLocalSession(session: LocalSession) {
  await withNamedStore('localSessions', 'readwrite', (store) => store.put(session))
  return session
}

export async function deleteLocalSession(id: string) {
  await withNamedStore('localSessions', 'readwrite', (store) => store.delete(id))
}

export type QuickOutboxPhoto = {
  blob: Blob
  fileName: string
  type: string
}

export type QuickOutboxItem = {
  id: string
  purchaseId: string
  fields: Record<string, string>
  photos: QuickOutboxPhoto[]
  createdAt: number
  attempts: number
  status?: OutboxStatus
  nextAttemptAt?: number
  lastError?: string
}

export async function listQuickItems(purchaseId?: string) {
  const items = await withNamedStore<QuickOutboxItem[]>('quickItems', 'readonly', (store) =>
    store.getAll()
  )
  return items
    .filter((item) => !purchaseId || item.purchaseId === purchaseId)
    .sort((a, b) => a.createdAt - b.createdAt)
}

export async function saveQuickItem(item: QuickOutboxItem) {
  await withNamedStore('quickItems', 'readwrite', (store) => store.put(item))
  notifyQueueChanged()
}

export async function deleteQuickItem(id: string) {
  await withNamedStore('quickItems', 'readwrite', (store) => store.delete(id))
  notifyQueueChanged()
}

export async function countQuickItems(purchaseId?: string) {
  const items = await listQuickItems(purchaseId)
  return items.length
}
