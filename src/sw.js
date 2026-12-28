// Keeps the whole game on the device. vite.config.ts writes the list and copies this file to dist/.

/** Every file of this build, with its fingerprint: [relative URL, integrity][] */
const FILES = '%FILES%'
const VERSION = '%VERSION%'

const { scope } = self.registration
/** Another copy of the game on the same site has another scope, so another cache. */
const PREFIX = `bouge-pas ${scope} `
const CACHE = PREFIX + VERSION
const URLS = new Set(FILES.map(([path]) => new URL(path, scope).href))

// All or nothing. During a deployment, a file from another version does not match
// its fingerprint: the install fails, the previous version stays, and the next visit tries again.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(
    FILES.map(([path, integrity]) => new Request(new URL(path, scope), { integrity, cache: 'no-cache' })))))
})

// Asked by a page that has finished loading, so that no page gets files from two versions.
self.addEventListener('message', (event) => {
  if (event.data === 'activate') self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((names) => Promise.all(
    names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)))))
})

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  url.search = ''
  url.hash = ''
  url.pathname = url.pathname.replace(/\/index\.html$/, '/')
  if (event.request.method !== 'GET' || !URLS.has(url.href)) return
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(url.href, { ignoreVary: true }))
    .catch(() => undefined)
    .then((kept) => kept ?? fetch(event.request)))
})
