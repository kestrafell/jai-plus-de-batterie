// Keeps the whole game on the device. vite.config.ts writes the list and copies this file to dist/.

/** Every file of this build, with its fingerprint: [relative URL, integrity][] */
const FILES = '%FILES%'
const VERSION = '%VERSION%'
/** How long the network may take before the kept copy is used. */
const NETWORK_MS = 3000

const { scope } = self.registration
/** Another copy of the game on the same site has another scope, so another cache. */
const PREFIX = `jai-plus-de-batterie ${scope} `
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

// Names come in the order of creation: those after this one belong to a newer version being installed.
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((names) => Promise.all(
    names.slice(0, names.indexOf(CACHE)).filter((name) => name.startsWith(PREFIX)).map((name) => caches.delete(name)))))
})

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  url.search = ''
  url.hash = ''
  url.pathname = url.pathname.replace(/\/index\.html$/, '/')
  if (event.request.method !== 'GET' || !URLS.has(url.href)) return
  // The names in assets/ change with their content. The others may hide a newer file.
  const answer = url.href.startsWith(`${scope}assets/`) ? keptFirst : networkFirst
  event.respondWith(answer(event.request, url.href))
})

/** The copy on the device, or nothing. */
const kept = (href) => caches.open(CACHE).then((cache) => cache.match(href, { ignoreVary: true })).catch(() => undefined)

async function keptFirst(request, href) {
  return await kept(href) ?? fetch(request)
}

/** Nobody stays on an old version because an install keeps failing: the network has the first word. */
async function networkFirst(request, href) {
  const network = download(request)
  const timeout = new Promise((resolve) => { setTimeout(resolve, NETWORK_MS) })
  const response = await Promise.race([network, timeout]).catch(() => undefined)
  // The browser follows a redirection itself.
  if (response?.ok || response?.type === 'opaqueredirect') return response
  return await kept(href) ?? network
}

/** Resolves once the whole file is there: a connection may also die halfway. */
async function download(request) {
  const response = await fetch(request, { cache: 'no-cache' })
  await response.clone().arrayBuffer()
  return response
}
