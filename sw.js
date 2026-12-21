// Service worker : permet l'utilisation hors ligne après la première visite.
// Stratégie : on sert la copie en cache tout de suite, et on la met à jour en arrière-plan.
const CACHE = 'carrousel-v1'
const MODELS = 'carrousel-models' // modèle de détourage (téléchargé une fois, jamais supprimé)

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== MODELS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) {
    if (url.hostname === 'unpkg.com' && url.pathname.includes('background-removal-data')) {
      e.respondWith(
        caches.open(MODELS).then(async (cache) => {
          const hit = await cache.match(req)
          if (hit) return hit
          const res = await fetch(req)
          if (res && res.ok) cache.put(req, res.clone())
          return res
        }),
      )
    }
    return
  }
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: true })
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) cache.put(req, res.clone())
          return res
        })
        .catch(() => cached)
      return cached || network
    }),
  )
})
