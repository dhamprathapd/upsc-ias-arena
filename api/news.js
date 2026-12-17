// Headlines for the current affairs page and the UPSC notice board, in Tamil and in English.
// Reads official sources, keeps only headlines written in the language each source is meant to give,
// and returns { d, k, t, u, l } rows:
// d = day (India time), k = kind ('ca' or 'upsc'), t = headline, u = link, l = language ('ta' or 'en').
// If a Supabase secret key is set (see README), every headline is also stored once in the table
// ias_news, and rows older than KEEP_DAYS are deleted.
// The answer is cached for 30 minutes, so the sources are read at most twice an hour however
// many people open the site. vercel.json also calls this once a day, so a day with no visitors is still stored.

// Add or remove sources here. kind 'ca' = current affairs page, 'upsc' = notice board on Home.
// lang = the language the source must give ('en' or 'ta'): a headline in any other language is left out.
// url may list more than one address for the same source: they are tried in order until one gives headlines in that language.
// An address may be an RSS or Atom feed, or a web page that lists press releases (PIB).
// link = added to each link of a PIB page, so that the release opens in the same language.
// backup: true = used only when the current-affairs sources of the same language gave no headline at all.
export const FEEDS = [
  // Press Information Bureau: the English list of today's press releases, then its feed.
  // (In December 2026 the feed answered in Hindi whatever language was asked for, so the page comes first.)
  { id: 'pib', kind: 'ca', lang: 'en', url: ['https://www.pib.gov.in/allRel.aspx?reg=3&lang=1', 'https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3'] },
  // Press Information Bureau, Chennai: the Tamil list of today's press releases (reg=6 is Chennai, lang=11 is Tamil).
  { id: 'pibta', kind: 'ca', lang: 'ta', max: 30, link: '&reg=6&lang=11', url: ['https://www.pib.gov.in/allRel.aspx?reg=6&lang=11'] },
  // Union Public Service Commission, official feed
  { id: 'upsc', kind: 'upsc', lang: 'en', url: ['https://www.upsc.gov.in/rss-feed/'] },
  // News On AIR (Akashvani), national feed in English
  { id: 'air', kind: 'ca', lang: 'en', backup: true, max: 25, url: ['https://newsonair.gov.in/rss-feeds/'] },
]

export const KEEP_DAYS = 120 // how long headlines stay in the database
const PER_FEED = 40
const TIMEOUT_MS = 6000
const IST_MS = 5.5 * 3600 * 1000

// A current-affairs headline that is about UPSC itself goes on the notice board too.
const UPSC_EN = /\b(UPSC|Union Public Service Commission|Civil Services? \(?(Main|Preliminary|Examination)|Civil Services Exam|Indian Forest Service \(?(Main|Preliminary|Examination)|Engineering Services Examination|Combined Defence Services Examination|National Defence Academy and Naval Academy Examination)/i
// the same in Tamil headlines: "UPSC" written in Tamil letters, and the Tamil name of the Commission
const UPSC_TA = /யுபிஎஸ்சி|யு\.பி\.எஸ்\.சி|மத்திய அரசுப் பணியாளர் தேர்வாணைய/
const UPSC_WORDS = { test: (t) => UPSC_EN.test(t) || UPSC_TA.test(t) }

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

// The language a headline is written in: 'ta', 'en', or '' for anything else.
// Tamil: at least 3 of every 10 characters are Tamil (Tamil headlines often carry English names such as
// GST or IIT Madras, and Tamil vowel signs are counted with the letters). English: at least 7 of every 10 are
// Latin letters. A headline with more than 3 in 10 letters of another script (Hindi, Urdu) is left out,
// because the site shows headlines in Tamil and English only.
export function langOf(text) {
  const s = String(text || '')
  const latin = (s.match(/\p{Script=Latin}/gu) || []).length
  const tamil = (s.match(/\p{Script=Tamil}/gu) || []).length
  const other = (s.match(/\p{L}/gu) || []).filter((ch) => !/\p{Script=Latin}|\p{Script=Tamil}/u.test(ch)).length
  const all = latin + tamil + other
  if (all < 3 || other / all > 0.3) return ''
  return tamil / all >= 0.3 ? 'ta' : latin / all >= 0.7 ? 'en' : ''
}
export const isEnglish = (text) => langOf(text) === 'en'
export const isTamil = (text) => langOf(text) === 'ta'

// A web page that lists press releases as links (PIB "All releases") -> [{ d, k, t, u }], all dated today (India time).
export function parsePage(html, feed, nowMs, pageUrl) {
  const today = istDate(nowMs)
  const out = [], seen = new Set()
  const links = String(html || '').match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) || []
  for (const a of links) {
    const href = (a.match(/\bhref\s*=\s*["']([^"']+)["']/i) || [])[1] || ''
    const id = (clean(href).match(/PressRele[a-z]*\.aspx\?[^#]*\bPRID=(\d{5,9})/i) || [])[1]
    if (!id || seen.has(id)) continue
    let t = clean(a.replace(/^<a\b[^>]*>/i, '').replace(/<\/a>$/i, ''))
    if (t.length < 12) t = clean((a.match(/\btitle\s*=\s*"([^"]{12,})"/i) || [])[1] || '')
    if (t.length < 12) continue
    let u = ''
    try { u = new URL(clean(href), pageUrl).href } catch { continue }
    if (feed.link && !/[?&]lang=/i.test(u)) u += feed.link
    if (!/^https?:\/\//i.test(u) || u.length > 500) continue
    if (t.length > 220) t = t.slice(0, 217).trimEnd() + '…'
    seen.add(id)
    out.push({ d: today, k: feed.kind === 'ca' && UPSC_WORDS.test(t) ? 'upsc' : feed.kind, t, u })
    if (out.length >= (feed.max || PER_FEED)) break
  }
  return out
}

const isFeed = (body) => /<(rss|feed|rdf:RDF)\b|<item\b|<entry\b/i.test(String(body || '').slice(0, 4000)) || /<item\b[\s\S]*?<\/item>/i.test(String(body || ''))

async function timed(fetchFn, url, init) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS)
  try { return await fetchFn(url, { ...init, signal: ctl.signal }) } finally { clearTimeout(timer) }
}

// Tries each address of a source until one gives headlines in the language of that source.
// notEnglish (or notTamil) counts the headlines left out because they were in another language.
async function readFeed(fetchFn, feed, nowMs) {
  const want = feed.lang === 'ta' ? 'ta' : 'en'
  let best = { ok: false, error: 'no address', items: [] }
  for (const url of [].concat(feed.url)) {
    let r
    try {
      const res = await timed(fetchFn, url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; IASArenaNews/1.0)', Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, text/html, */*', 'Accept-Language': want === 'ta' ? 'ta-IN,ta;q=0.9,en;q=0.5' : 'en-IN,en;q=0.9' } })
      if (res.ok) {
        const body = await res.text()
        const all = isFeed(body) ? parseFeed(body, feed, nowMs) : parsePage(body, feed, nowMs, url)
        const items = all.filter((x) => langOf(x.t) === want)
        r = { ok: true, count: items.length, items }
        if (all.length > items.length) r[want === 'ta' ? 'notTamil' : 'notEnglish'] = all.length - items.length
      } else r = { ok: false, error: `HTTP ${res.status}`, items: [] }
    } catch (e) {
      r = { ok: false, error: e?.name === 'AbortError' ? 'timed out' : String(e?.message || e), items: [] }
    }
    if (r.items.length) { best = r; break }
    if (!best.ok) best = r // keep an address that answered (even with nothing new); otherwise remember the latest error
  }
  return { id: feed.id, lang: want, ...best }
}

// Adds the language to each row and leaves out rows that are in neither Tamil nor English.
const withLang = (rows) => rows.map((x) => ({ d: x.d, k: x.k, t: x.t, u: x.u, l: langOf(x.t) })).filter((x) => x.l)

function database(env) {
  const url = String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')
  const key = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY || ''
  return url && key ? { url: `${url}/rest/v1/ias_news`, headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' } } : null
}

async function store(fetchFn, db, items, days, nowMs) {
  if (items.length) {
    const ins = await timed(fetchFn, `${db.url}?on_conflict=u`, { method: 'POST', headers: { ...db.headers, Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify(items) })
    if (!ins.ok) {
      const why = (await ins.text()).slice(0, 200)
      if ((ins.status === 401 || ins.status === 403) && /row-level security|permission denied|JWT|api key/i.test(why)) {
        throw new Error('headlines were not saved: the key in SUPABASE_SERVICE_ROLE_KEY is not the service_role (secret) key of this Supabase project. Supabase treated it as the public key. Put the service_role or sb_secret key there and redeploy.')
      }
      throw new Error(`saving headlines failed: HTTP ${ins.status} ${why}`)
    }
  }
  await timed(fetchFn, `${db.url}?d=lt.${istDate(nowMs - KEEP_DAYS * 86400000)}`, { method: 'DELETE', headers: { ...db.headers, Prefer: 'return=minimal' } })
  const sel = await timed(fetchFn, `${db.url}?select=d,k,t,u&d=gte.${istDate(nowMs - (days - 1) * 86400000)}&order=d.desc,id.desc&limit=1500`, { headers: db.headers })
  if (!sel.ok) throw new Error(`reading headlines failed: HTTP ${sel.status} ${(await sel.text()).slice(0, 200)}`)
  return await sel.json()
}

// Everything the function does, with fetch, env and the clock passed in so it can be tested.
export async function collect({ days = 14, env = {}, fetchFn = fetch, nowMs = Date.now(), feeds = FEEDS } = {}) {
  const span = Math.min(KEEP_DAYS, Math.max(1, Math.floor(days) || 14))
  // every source is read at the same time; a backup source is used only when no other current-affairs source
  // of the same language gave a headline
  const all = await Promise.all(feeds.map((f) => readFeed(fetchFn, f, nowMs)))
  const haveMain = (lang) => all.some((r, i) => !feeds[i].backup && feeds[i].kind === 'ca' && r.lang === lang && r.items.length > 0)
  const results = all.map((r, i) => (feeds[i].backup ? { ...r, backup: true, used: !haveMain(r.lang) } : r))
  const seen = new Set()
  const fresh = results.filter((r) => !r.backup || r.used).flatMap((r) => r.items).filter((x) => !seen.has(x.u) && seen.add(x.u))
  const out = { ok: true, at: new Date(nowMs).toISOString(), days: span, stored: false, feeds: results.map(({ items, ...r }) => r), items: withLang(fresh) }
  const db = database(env)
  if (db) {
    // rows in other languages (stored before this rule) are left out here and age out of the table by themselves
    try { out.items = withLang(await store(fetchFn, db, fresh, span, nowMs)); out.stored = true } catch (e) { out.dbError = String(e?.message || e) }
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
