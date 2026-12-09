import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import axiosIns from '~/helpers/axios'
import {
  clearOutbox,
  deleteQuickItem,
  enqueue,
  getLocalSession,
  listOutbox,
  listQuickItems,
  saveLocalSession,
  saveQuickItem,
  updateOutbox,
  type LocalSession,
} from '../db'
import { syncLocalSession, syncOutbox, syncQuickItems } from '../sync'

vi.mock('~/helpers/axios', () => ({
  default: {
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

const post = vi.mocked(axiosIns.post)
const del = vi.mocked(axiosIns.delete)

function stubBrowser() {
  const dispatchEvent = vi.fn()
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { onLine: true },
  })
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { dispatchEvent, setTimeout, clearTimeout },
  })
  return dispatchEvent
}

describe('syncOutbox', () => {
  beforeEach(async () => {
    await clearOutbox()
    for (const item of await listQuickItems()) await deleteQuickItem(item.id)
    vi.clearAllMocks()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    vi.setSystemTime(1_000)
    stubBrowser()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('menghapus item setelah server mengonfirmasi', async () => {
    post.mockResolvedValue({ data: {} })
    await enqueue({
      type: 'photo',
      sessionId: 'session-1',
      side: 'front',
      fields: { side: 'front' },
      blob: new Blob(['foto']),
      fileName: 'foto.jpg',
    })

    const result = await syncOutbox('session-1')

    expect(result.synced).toBe(1)
    expect(await listOutbox()).toHaveLength(0)
  })

  it('menandai antrean sebagai blocked_auth saat 401', async () => {
    post.mockRejectedValue({ response: { status: 401, data: { message: 'Unauthorized' } } })
    await enqueue({ type: 'complete', sessionId: 'session-1' })

    const result = await syncOutbox('session-1')
    const items = await listOutbox()

    expect(result.authRequired).toBe(true)
    expect(items[0].status).toBe('blocked_auth')
  })

  it('menjadwalkan ulang item saat 503', async () => {
    post.mockRejectedValue({ response: { status: 503, data: { message: 'Down' } } })
    await enqueue({ type: 'complete', sessionId: 'session-1' })

    const result = await syncOutbox('session-1')
    const items = await listOutbox()

    expect(result.authRequired).toBe(false)
    expect(items[0].status).toBe('pending')
    expect(items[0].attempts).toBe(1)
    expect(items[0].nextAttemptAt).toBeGreaterThan(Date.now())
  })

  it('menandai item gagal permanen saat 400', async () => {
    post.mockRejectedValue({ response: { status: 400, data: { message: 'Bad data' } } })
    await enqueue({ type: 'complete', sessionId: 'session-1' })

    await syncOutbox('session-1')
    const items = await listOutbox()

    expect(items[0].status).toBe('failed')
    expect(items[0].lastError).toBe('Bad data')
  })

  it('memblokir complete jika ada foto yang gagal pada sesi yang sama', async () => {
    const photo = await enqueue({ type: 'photo', sessionId: 'session-1', side: 'front' })
    await updateOutbox(photo.id, { status: 'failed', lastError: 'invalid' })
    await enqueue({ type: 'complete', sessionId: 'session-1' })

    const result = await syncOutbox('session-1')
    const items = await listOutbox()

    expect(result.failed).toBe(2)
    expect(items.find((item) => item.type === 'complete')?.status).toBe('blocked_dependency')
    expect(post).not.toHaveBeenCalled()
  })

  it('mengirim complete setelah foto yang menjadi prasyaratnya sukses', async () => {
    post.mockResolvedValue({ data: {} })
    await enqueue({
      type: 'photo',
      sessionId: 'session-1',
      side: 'front',
      blob: new Blob(['foto']),
      fileName: 'foto.jpg',
    })
    await enqueue({ type: 'complete', sessionId: 'session-1' })

    const result = await syncOutbox('session-1')

    expect(result.synced).toBe(2)
    expect(post).toHaveBeenCalledTimes(2)
    expect(await listOutbox()).toHaveLength(0)
  })

  it('memblokir complete jika foto masih menunggu jadwal retry', async () => {
    const photo = await enqueue({ type: 'photo', sessionId: 'session-1', side: 'front' })
    await updateOutbox(photo.id, { status: 'pending', nextAttemptAt: Date.now() + 60_000 })
    await enqueue({ type: 'complete', sessionId: 'session-1' })

    await syncOutbox('session-1')
    const items = await listOutbox()

    expect(post).not.toHaveBeenCalled()
    expect(items.find((item) => item.type === 'complete')?.status).toBe('blocked_dependency')
  })

  it('menganggap 404 saat hapus foto sebagai sukses', async () => {
    del.mockRejectedValue({ response: { status: 404 } })
    await enqueue({
      type: 'deletePhoto',
      sessionId: 'session-1',
      photoId: 'photo-1',
    })

    const result = await syncOutbox('session-1')

    expect(result.synced).toBe(1)
    expect(await listOutbox()).toHaveLength(0)
  })

  it('menghentikan antrean quick capture saat 401 tanpa menghapus data', async () => {
    post.mockRejectedValue({ response: { status: 401, data: { message: 'Unauthorized' } } })
    await saveQuickItem({
      id: crypto.randomUUID(),
      purchaseId: 'purchase-1',
      fields: { name: 'Produk uji' },
      photos: [
        {
          blob: new Blob(['foto']),
          fileName: 'foto.jpg',
          type: 'measure',
        },
      ],
      createdAt: 1,
      attempts: 0,
    })

    const result = await syncQuickItems()
    const items = await listQuickItems()

    expect(result.authRequired).toBe(true)
    expect(items).toHaveLength(1)
    expect(items[0].status).toBe('blocked_auth')
  })

  it('melanjutkan sesi lokal dari foto yang belum terunggah', async () => {
    const local: LocalSession = {
      id: crypto.randomUUID(),
      name: 'Kotak uji',
      unit: 'cm',
      mode: 'reference',
      status: 'completed',
      createdAt: new Date(0).toISOString(),
      updatedAt: new Date(0).toISOString(),
      photos: [
        {
          id: crypto.randomUUID(),
          side: 'front',
          values: { width: 1000, height: 500 },
          blob: new Blob(['depan']),
          fileName: 'depan.jpg',
          createdAt: new Date(0).toISOString(),
        },
        {
          id: crypto.randomUUID(),
          side: 'right',
          values: { length: 800, height: 500 },
          blob: new Blob(['kanan']),
          fileName: 'kanan.jpg',
          createdAt: new Date(0).toISOString(),
        },
      ],
    }
    await saveLocalSession(local)

    let photoCalls = 0
    post.mockImplementation(async (url: string) => {
      if (url === '/api/measure/sessions') return { data: { id: 'server-1' } }
      if (url.endsWith('/complete')) return { data: {} }
      photoCalls += 1
      if (photoCalls === 2) throw { response: { status: 500 } }
      return { data: {} }
    })

    await expect(syncLocalSession(local)).rejects.toBeTruthy()
    const partial = await getLocalSession(local.id)
    expect(partial?.serverId).toBe('server-1')
    expect(partial?.uploadedSides).toEqual(['front'])

    photoCalls = 0
    await syncLocalSession(partial!)
    expect(photoCalls).toBe(1)
    expect(await getLocalSession(local.id)).toBeUndefined()
  })
})
