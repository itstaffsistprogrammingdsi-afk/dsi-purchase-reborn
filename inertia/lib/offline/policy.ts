import type { OutboxItem } from './db'

export type SyncErrorKind = 'auth' | 'network' | 'server' | 'permanent'

/**
 * Klasifikasi error sinkronisasi. Hanya 401/419 yang dianggap masalah login;
 * 408/429/5xx boleh dicoba ulang, 4xx lain berarti data harus diperbaiki.
 */
export function classifySyncError(error: unknown): SyncErrorKind {
  const candidate = error as {
    response?: { status?: number }
    code?: string
    message?: string
  }
  if (!candidate?.response) return 'network'
  const status = candidate.response.status ?? 0
  if (status === 401 || status === 419) return 'auth'
  if (status === 0 || status === 408 || status === 429 || status >= 500) return 'server'
  return 'permanent'
}

/** Backoff eksponensial tanpa jitter; pemanggil menambahkan jitter. */
export function nextBackoffMs(attempts: number, baseMs = 5_000, maxMs = 30 * 60_000) {
  const exponent = Math.max(0, attempts - 1)
  return Math.min(maxMs, baseMs * 2 ** exponent)
}

export function isOutboxDue(item: OutboxItem, now = Date.now()) {
  if (item.status === 'failed') return false
  if (item.nextAttemptAt && item.nextAttemptAt > now) return false
  return true
}

/**
 * `complete` hanya boleh dikirim jika semua foto/AR/hapus foto pada sesi yang
 * sama sudah selesai. Item yang masih pending, sedang dikirim, gagal, atau
 * tertunda tetap menjadi penghalang sampai dikirim atau dibuang pengguna.
 */
export function hasPendingPrerequisite(
  items: OutboxItem[],
  sessionId: string,
  completedIds: Set<string>
) {
  return items.some(
    (item) => item.sessionId === sessionId && item.type !== 'complete' && !completedIds.has(item.id)
  )
}

export function countByStatus(items: OutboxItem[]) {
  return items.reduce(
    (total, item) => {
      const status = item.status ?? 'pending'
      total[status] += 1
      return total
    },
    {
      pending: 0,
      sending: 0,
      failed: 0,
      blocked_auth: 0,
      blocked_dependency: 0,
    } satisfies Record<NonNullable<OutboxItem['status']>, number>
  )
}
