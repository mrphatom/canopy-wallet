const CACHE_NAME = 'canopy-shell-v2'
const APP_SHELL = ['/', '/index.html', '/canopy.webmanifest', '/favicon.svg', '/icons/icon-192.png', '/icons/icon-512.png']
const STATIC_ASSET_PREFIX = '/assets/'

function isStaticAppAsset(request, url) {
  return request.method === 'GET'
    && url.origin === self.location.origin
    && (APP_SHELL.includes(url.pathname) || url.pathname.startsWith(STATIC_ASSET_PREFIX))
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()))
})

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).then((response) => response).catch(() => caches.match('/')))
    return
  }
  if (!isStaticAppAsset(event.request, url)) return
  event.respondWith(caches.match(event.request).then((cached) => cached ?? fetch(event.request).then((response) => {
    if (response.ok) void caches.open(CACHE_NAME).then((cache) => cache.put(url.pathname, response.clone()))
    return response
  })))
})
