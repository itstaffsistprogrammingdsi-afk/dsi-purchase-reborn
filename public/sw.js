/* DSI Purchase service worker — static asset cache.
   Halaman dan API tidak di-cache karena memuat data sesi pengguna.
   Saat offline, pengguna melihat halaman info; pengukuran memerlukan koneksi. */
const VERSION = 'dsi-measure-v3'
const STATIC_CACHE = `${VERSION}-static`
const CORE = [
  '/site.webmanifest',
  '/offline.html',
  '/android-chrome-192x192.png',
  '/android-chrome-512x512.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/downloads/')) return

  if (request.mode === 'navigate') {
    // Jangan simpan HTML: respons Inertia memuat data sesi pengguna.
    event.respondWith(fetch(request).catch(() => caches.match('/offline.html')))
    return
  }

  const cacheable =
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/vendor/') ||
    url.pathname.startsWith('/workers/') ||
    ['script', 'style', 'image', 'font'].includes(request.destination)
  if (!cacheable) return

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(() => cached)
      return cached || network
    })
  )
})
