import { describe, expect, it } from 'vitest'
import {
  classifySyncError,
  countByStatus,
  hasPendingPrerequisite,
  isOutboxDue,
  nextBackoffMs,
} from '../policy'
import type { OutboxItem } from '../db'

function item(patch: Partial<OutboxItem>): OutboxItem {
  return {
    id: crypto.randomUUID(),
    type: 'photo',
    sessionId: 'session-1',
    createdAt: 1,
    attempts: 0,
    ...patch,
  }
}

describe('classifySyncError', () => {
  it('menandai 401 dan 419 sebagai masalah login', () => {
    expect(classifySyncError({ response: { status: 401 } })).toBe('auth')
    expect(classifySyncError({ response: { status: 419 } })).toBe('auth')
  })

  it('menandai koneksi tanpa respons sebagai network', () => {
    expect(classifySyncError(new Error('Network Error'))).toBe('network')
  })

  it('menandai 5xx, 408, dan 429 sebagai server sementara', () => {
    expect(classifySyncError({ response: { status: 503 } })).toBe('server')
    expect(classifySyncError({ response: { status: 408 } })).toBe('server')
    expect(classifySyncError({ response: { status: 429 } })).toBe('server')
  })

  it('menandai 4xx lain sebagai permanen', () => {
    expect(classifySyncError({ response: { status: 400 } })).toBe('permanent')
    expect(classifySyncError({ response: { status: 413 } })).toBe('permanent')
  })
})

describe('nextBackoffMs', () => {
  it('naik eksponensial dan berhenti di batas maksimum', () => {
    expect(nextBackoffMs(1)).toBe(5_000)
    expect(nextBackoffMs(2)).toBe(10_000)
    expect(nextBackoffMs(3)).toBe(20_000)
    expect(nextBackoffMs(20)).toBe(30 * 60_000)
  })
})

describe('isOutboxDue', () => {
  it('melewati item yang masih menunggu jadwal', () => {
    expect(isOutboxDue(item({ nextAttemptAt: 2_000 }), 1_000)).toBe(false)
    expect(isOutboxDue(item({ nextAttemptAt: 1_000 }), 1_000)).toBe(true)
  })

  it('tidak otomatis mengulang item yang gagal permanen', () => {
    expect(isOutboxDue(item({ status: 'failed' }), 10_000)).toBe(false)
  })
})

describe('hasPendingPrerequisite', () => {
  it('memblokir complete selama foto sesi yang sama belum selesai', () => {
    const items = [item({ type: 'photo', status: 'failed' }), item({ type: 'complete' })]
    expect(hasPendingPrerequisite(items, 'session-1', new Set())).toBe(true)
  })

  it('tidak memblokir complete setelah semua foto selesai', () => {
    const photo = item({ type: 'photo' })
    const items = [photo, item({ type: 'complete' })]
    expect(hasPendingPrerequisite(items, 'session-1', new Set([photo.id]))).toBe(false)
  })

  it('mengizinkan complete jika prasyarat hanya ada di sesi lain', () => {
    const items = [
      item({ type: 'photo', sessionId: 'session-2', status: 'failed' }),
      item({ type: 'complete', sessionId: 'session-1' }),
    ]
    expect(hasPendingPrerequisite(items, 'session-1', new Set())).toBe(false)
  })

  it('tidak menghitung item complete sebagai prasyarat', () => {
    const items = [item({ type: 'complete', status: 'failed' })]
    expect(hasPendingPrerequisite(items, 'session-1', new Set())).toBe(false)
  })
})

describe('countByStatus', () => {
  it('menghitung item lama tanpa status sebagai pending', () => {
    const counts = countByStatus([item({}), item({ status: 'failed' })])
    expect(counts.pending).toBe(1)
    expect(counts.failed).toBe(1)
  })
})
