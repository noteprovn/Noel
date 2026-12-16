const prefix = 'fox-noel-'
const version = prefix + '1'
const assets = [
  './', './index.html', './style.css', './game.js', './audio.js', './runner.js', './scene.js',
  './art/night.webp', './art/night-tall.webp', './art/valley.webp', './art/fox.webp',
  './art/items.webp', './art/logo.svg', './art/icon.png',
  './fonts/baloo-2-latin-800-normal.woff2', './fonts/baloo-2-vietnamese-800-normal.woff2'
]
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(assets)))
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== version) await caches.delete(name)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return
  event.respondWith((async () => {
    const cache = await caches.open(version)
    const response = await cache.match(event.request, { ignoreSearch: true })
    return response || fetch(event.request)
  })())
})
