const root = self.registration.scope
const prefix = 'fintrack-v2:' + root + ':'
const cacheName = prefix + '15e038be2a0a75'
const files = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon.svg']
self.addEventListener('install', (event) =>
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(files.map((file) => new Request(new URL(file, root), { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith(prefix) && k !== cacheName).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  ),
)
self.addEventListener('fetch', (event) => {
  const r = event.request
  if (r.method !== 'GET' || !r.url.startsWith(root)) return
  // Los accesos directos (#registro, #patrimonio…) comparten el mismo HTML.
  const path = r.url.slice(root.length).split(/[?#]/, 1)[0] || 'index.html'
  if (!files.includes(path)) return
  event.respondWith(
    caches.open(cacheName).then(async (cache) => {
      const cached = await cache.match(path)
      // En instalación, el service worker descarga el HTML completo de esta versión.
      // En desarrollo se revalida para previsualizar cada compilación de inmediato.
      if (cached && (self.location.protocol === 'https:' || path !== 'index.html')) return cached
      if (path === 'index.html') {
        try {
          const response = await fetch(r, { signal: AbortSignal.timeout(2000) })
          if (response.ok) return response
        } catch {
          /* Usar la última versión instalada sin conexión. */
        }
      }
      return cached || fetch(r)
    }),
  )
})
