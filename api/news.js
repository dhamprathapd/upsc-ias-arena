// Vercel Function: GET /api/news?days=14
//
// Reads the news feeds below (Press Information Bureau and UPSC; News On AIR if PIB gives nothing),
// keeps each headline and its link, and returns the last few days.
// If a Supabase secret key is set (see README), every headline is also stored once in the table
// ias_news under the day it was first seen, so the site builds a day-by-day record.
// Only the headline and the link are kept: no article text, so the table stays very small,
// and rows older than KEEP_DAYS are deleted.
//
// The response is cached for 30 minutes, so the feeds are read at most twice an hour however
// many people open the site. vercel.json also calls this once a day, so a day with no visitors is still stored.

// Add or remove feeds here. kind 'ca' = current affairs page, 'upsc' = notice board on Home.
// url may list more than one address for the same feed: they are tried in order.
// backup: true = read only when the current-affairs feeds above it gave no headline at all.
export const FEEDS = [
  // Press Information Bureau, English press releases
  { id: 'pib', kind: 'ca', url: ['https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3', 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3'] },
  // Union Public Service Commission, official feed
  { id: 'upsc', kind: 'upsc', url: ['https://www.upsc.gov.in/rss-feed/'] },
  // News On AIR (Akashvani), national feed
  { id: 'air', kind: 'ca', backup: true, max: 25, url: ['https://newsonair.gov.in/rss-feeds/'] },
]

export const KEEP_DAYS = 120 // how long headlines stay in the database
const PER_FEED = 40
const TIMEOUT_MS = 6000
const IST_MS = 5.5 * 3600 * 1000

// A current-affairs headline that is about UPSC itself goes on the notice board too.
const UPSC_WORDS = /\b(UPSC|Union Public Service Commission|Civil Services? \(?(Main|Preliminary|Examination)|Civil Services Exam|Indian Forest Service \(?(Main|Preliminary|Examination)|Engineering Services Examination|Combined Defence Services Examination|National Defence Academy and Naval Academy Examination)/i

export const istDate = (ms) => new Date(ms + IST_MS).toISOString().slice(0, 10)

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…' }
export function clean(s) {
  if (!s) return ''
  let x = String(s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  for (let i = 0; i < 2; i++) { // entities can be escaped twice in feeds
    x = x.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16) || 32))
      .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d) || 32))
      .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
  }
  return x.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

const tag = (block, name) => { const m = block.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, 'i')); return m ? m[1] : '' }

function fromFileName(url) {
  try {
    const last = decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).pop() || '')
    return last.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[-_]+/g, ' ').trim()
  } catch { return '' }
}

// The day a feed item is dated (India time), or '' if it has no usable date.
// Understands standard feed dates and the "DD-MM-YYYY" form used by Indian sites.
function dayOf(raw, nowMs) {
  const m = raw.match(/^(\d{2})-(\d{2})-(\d{4})\b/)
  if (m) {
    const iso = `${m[3]}-${m[2]}-${m[1]}`
    return Number(m[2]) >= 1 && Number(m[2]) <= 12 && Number(m[1]) >= 1 && Number(m[1]) <= 31 && iso >= '2000-01-01' && iso <= istDate(nowMs + 86400000) ? iso : ''
  }
  const stamp = Date.parse(raw)
  return Number.isFinite(stamp) && stamp > Date.UTC(2000, 0, 1) && stamp < nowMs + 2 * 86400000 ? istDate(stamp) : ''
}

// RSS 2.0 or Atom text -> [{ d, k, t, u }]. Items with no usable date get today's date (India time).
export function parseFeed(xml, feed, nowMs) {
  const text = String(xml || '')
  const today = istDate(nowMs)
  const head = text.split(/<item\b|<entry\b/i)[0]
  const channelTitle = clean(tag(head, 'title'))
  const blocks = text.match(/<item\b[\s\S]*?<\/item>|<entry\b[\s\S]*?<\/entry>/gi) || []
  const out = [], seen = new Set()
  for (const b of blocks) {
    let u = clean(tag(b, 'link'))
    if (!u) { const m = b.match(/<link\b[^>]*href=["']([^"']+)["']/i); if (m) u = clean(m[1]) }
    if (!/^https?:\/\//i.test(u)) { const g = clean(tag(b, 'guid')); if (/^https?:\/\//i.test(g)) u = g }
    if (!/^https?:\/\//i.test(u) || u.length > 500 || seen.has(u)) continue
    let t = clean(tag(b, 'title'))
    if (!t || t.toLowerCase() === channelTitle.toLowerCase()) {
      const desc = clean(tag(b, 'description') || tag(b, 'summary'))
      t = desc && desc.toLowerCase() !== channelTitle.toLowerCase() ? desc : fromFileName(u)
    }
    if (!t) continue
    if (t.length > 220) t = t.slice(0, 217).trimEnd() + '…'
    const day = dayOf(clean(tag(b, 'pubDate') || tag(b, 'updated') || tag(b, 'published') || tag(b, 'dc:date') || tag(b, 'date')), nowMs)
    const k = feed.kind === 'ca' && UPSC_WORDS.test(t) ? 'upsc' : feed.kind
    seen.add(u)
    out.push({ d: day || today, k, t, u })
    if (out.length >= (feed.max || PER_FEED)) break
  }
  return out
}

async function timed(fetchFn, url, init) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS)
  try { return await fetchFn(url, { ...init, signal: ctl.signal }) } finally { clearTimeout(timer) }
}

// Tries each address of a feed until one gives headlines.
async function readFeed(fetchFn, feed, nowMs) {
  let best = { ok: false, error: 'no address', items: [] }
  for (const url of [].concat(feed.url)) {
    let r
    try {
      const res = await timed(fetchFn, url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; IASArenaNews/1.0)', Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*' } })
      if (res.ok) { const items = parseFeed(await res.text(), feed, nowMs); r = { ok: true, count: items.length, items } }
      else r = { ok: false, error: `HTTP ${res.status}`, items: [] }
    } catch (e) {
      r = { ok: false, error: e?.name === 'AbortError' ? 'timed out' : String(e?.message || e), items: [] }
    }
    if (r.items.length) { best = r; break }
    if (!best.ok) best = r // keep an address that answered (even with nothing new); otherwise remember the latest error
  }
  return { id: feed.id, ...best }
}

function database(env) {
  const url = String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')
  const key = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY || ''
  return url && key ? { url: `${url}/rest/v1/ias_news`, headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' } } : null
}

async function store(fetchFn, db, items, days, nowMs) {
  if (items.length) {
    const ins = await timed(fetchFn, `${db.url}?on_conflict=u`, { method: 'POST', headers: { ...db.headers, Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify(items) })
    if (!ins.ok) throw new Error(`saving headlines failed: HTTP ${ins.status} ${(await ins.text()).slice(0, 200)}`)
  }
  await timed(fetchFn, `${db.url}?d=lt.${istDate(nowMs - KEEP_DAYS * 86400000)}`, { method: 'DELETE', headers: { ...db.headers, Prefer: 'return=minimal' } })
  const sel = await timed(fetchFn, `${db.url}?select=d,k,t,u&d=gte.${istDate(nowMs - (days - 1) * 86400000)}&order=d.desc,id.desc&limit=1500`, { headers: db.headers })
  if (!sel.ok) throw new Error(`reading headlines failed: HTTP ${sel.status} ${(await sel.text()).slice(0, 200)}`)
  return await sel.json()
}

// Everything the function does, with fetch, env and the clock passed in so it can be tested.
export async function collect({ days = 14, env = {}, fetchFn = fetch, nowMs = Date.now(), feeds = FEEDS } = {}) {
  const span = Math.min(KEEP_DAYS, Math.max(1, Math.floor(days) || 14))
  const main = feeds.filter((f) => !f.backup)
  const results = await Promise.all(main.map((f) => readFeed(fetchFn, f, nowMs)))
  // backup feeds are read only when no current-affairs feed gave a headline
  if (!results.some((r, i) => main[i].kind === 'ca' && r.items.length > 0)) {
    results.push(...await Promise.all(feeds.filter((f) => f.backup).map((f) => readFeed(fetchFn, f, nowMs))))
  }
  const seen = new Set()
  const fresh = results.flatMap((r) => r.items).filter((x) => !seen.has(x.u) && seen.add(x.u))
  const out = { ok: true, at: new Date(nowMs).toISOString(), days: span, stored: false, feeds: results.map(({ items, ...r }) => r), items: fresh }
  const db = database(env)
  if (db) {
    try { out.items = await store(fetchFn, db, fresh, span, nowMs); out.stored = true } catch (e) { out.dbError = String(e?.message || e) }
  }
  return out
}

export default async function handler(req, res) {
  let days = 14
  try { days = Number(new URL(req.url, 'http://x').searchParams.get('days')) || 14 } catch { /* keep default */ }
  try {
    const out = await collect({ days, env: process.env })
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=43200')
    res.status(200).json(out)
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store')
    res.status(200).json({ ok: false, error: String(e?.message || e), items: [], feeds: [] })
  }
}
