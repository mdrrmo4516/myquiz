/**
 * Service Worker — offline-first caching for the Quiz Bee app.
 *
 * Strategy:
 * - App shell (HTML/JS/CSS): stale-while-revalidate (instant load from cache,
 *   update in background). This lets the app boot even with no network.
 * - API requests: network-first (fall back to cache if offline). The poll
 *   data and state are always fresh when online; cached when offline.
 * - Static assets (images, fonts): cache-first (they rarely change).
 *
 * The SW is registered in layout.tsx via a small inline script.
 */

const CACHE_VERSION = 'quizbee-v1'
const APP_SHELL = [
  '/',
  '/manifest.json',
  '/favicon.svg',
]

// Install: pre-cache the app shell so the app boots offline.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  )
  self.skipWaiting()
})

// Activate: clean up old caches.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
    )
  )
  self.clients.claim()
})

// Fetch: route requests to the right caching strategy.
self.addEventListener('fetch', (event) => {
  const { request } = event

  // Only handle GET requests.
  if (request.method !== 'GET') return

  const url = new URL(request.url)

  // Skip Next.js dev HMR + internal requests.
  if (url.pathname.startsWith('/_next/webpack-hmr')) return

  // API requests: network-first (fall back to cache).
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Cache successful GET responses for offline fallback.
          if (response.ok) {
            const clone = response.clone()
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, clone)).catch(() => {})
          }
          return response
        })
        .catch(() => caches.match(request).then((cached) => cached || new Response('Offline', { status: 503 })))
    )
    return
  }

  // App shell + static assets: stale-while-revalidate.
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone()
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, clone)).catch(() => {})
          }
          return response
        })
        .catch(() => cached)
      return cached || networkFetch
    })
  )
})
