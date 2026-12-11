// Offline support for IAS Arena.
//
// Keeps a copy of the site's own files (the page, its scripts, styles and fonts) in the browser,
// so the site opens and works with a weak connection or none at all. Progress is already kept in
// the browser and sent to the account when the connection is back, so study never has to stop.
//
// It deliberately leaves everything else alone: /api/ (news), sign-in, saved progress and
// anything on another site always go straight to the network.

const CACHE = 'ias-arena-files-v1'
const LIST = '/asset-manifest.json' // written by the build: the files of the current version
const WAIT_MS = 4000 // how long to wait for the network before showing the stored page

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(refresh({}).catch(() => {}))
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('ias-arena-files') && k !== CACHE) await caches.delete(k)
    await self.clients.claim()
  })())
})

// Store the files of the current version that are not stored yet.
// Files of older versions are removed only when the page that asked is itself running the current
// version, so a page that is still open on the older version keeps working until it is reloaded.
async function refresh({ entry, fonts }) {
  const res = await fetch(LIST, { cache: 'no-store' })
  if (!res.ok) return
  const list = await res.json()
  const want = new Set() // stored straight away
  const known = new Set() // every file of this version; the ones not in "want" are stored the first time they are used
  let current = false
  for (const x of Object.values(list)) {
    if (!x || typeof x.file !== 'string') continue
    for (const f of [x.file, ...(x.css || []), ...(x.assets || [])]) known.add('/' + f)
    // not stored in advance: fonts (only the ones this browser uses, sent by the page) and the large
    // PDF reader, which is kept from the first time the library is used
    if (!/\.(js|css)$/.test(x.file) || /^assets\/pdf[.-]/.test(x.file)) continue
    want.add('/' + x.file)
    for (const c of x.css || []) want.add('/' + c)
    if (x.isEntry && entry === '/' + x.file) current = true
  }
  for (const f of fonts || []) if (typeof f === 'string' && /^\/assets\/[\w.-]+\.woff2$/.test(f)) want.add(f)
  const cache = await caches.open(CACHE)
  const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname))
  await Promise.all([...want].filter((p) => !have.has(p)).map((p) => cache.add(new Request(p, { cache: 'reload' })).catch(() => {})))
  const page = await fetch('/', { cache: 'no-store' }).catch(() => null)
  if (page && page.ok) await cache.put('/', page)
  if (!current) return
  for (const req of await cache.keys()) {
    const p = new URL(req.url).pathname
    if (p.startsWith('/assets/') && !want.has(p) && !known.has(p) && !p.endsWith('.woff2')) await cache.delete(req)
  }
}

self.addEventListener('message', (e) => {
  const d = e.data
  if (d && d.type === 'refresh') e.waitUntil(refresh(d).catch(() => {}))
})

// The page itself: the network first, so a new version shows up at once; the stored copy if the
// network is down or too slow.
async function page(req) {
  const cache = await caches.open(CACHE)
  const net = fetch(req).then((res) => { if (res.ok) cache.put('/', res.clone()); return res }).catch(() => null)
  const first = await Promise.race([net, new Promise((resolve) => setTimeout(() => resolve(null), WAIT_MS))])
  if (first && first.ok) return first
  return (await cache.match('/')) || first || (await net) || Response.error()
}

// Scripts, styles and fonts have a fingerprint in their name and never change: stored copy first.
async function asset(req) {
  const cache = await caches.open(CACHE)
  const hit = await cache.match(req, { ignoreVary: true, ignoreSearch: true })
  if (hit) return hit
  const res = await fetch(req)
  // never keep a web page under a script's name (what a server may send for a file that no longer exists)
  if (res.ok && res.type === 'basic' && !(res.headers.get('content-type') || '').includes('text/html')) cache.put(req, res.clone())
  return res
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  if (req.mode === 'navigate') {
    if (url.pathname === '/' || url.pathname === '/index.html') e.respondWith(page(req))
    return
  }
  if (url.pathname.startsWith('/assets/')) e.respondWith(asset(req))
})
