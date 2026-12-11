// Checks the news function with sample feeds shaped like the real ones (no network needed).
// Run: npm test
import handler, { collect, parseFeed, clean, istDate, FEEDS, KEEP_DAYS } from '../api/news.js'

let fails = 0, checks = 0
const ok = (cond, msg) => { checks++; if (!cond) { fails++; console.log('FAIL:', msg) } }

// PIB: RSS 2.0, items have only title and link
const PIB = `<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel><title>Press Information Bureau </title><link>https://pib.gov.in</link>
<item><title>Cabinet approves a new scheme for coastal &amp; island communities</title><link>https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2348364</link></item>
<item><title>Union Public Service Commission declares the final result of Civil Services Examination, 2026</title><link>https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2348366</link></item>
<item><title><![CDATA[RBI &#38; Government sign  an agreement]]></title><link>https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2348281</link></item>
<item><title>Duplicate link</title><link>https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2348281</link></item>
<item><title>No link here</title></item>
</channel></rss>`

// UPSC: RSS 2.0 with pubDate; the item title repeats the channel title; one empty item dated 1970
const UPSC = `<?xml version="1.0"?><rss version="2.0"><channel><title>Union Public Service Commission</title><link>https://www.upsc.gov.in</link>
<item><title>Union Public Service Commission</title><link>https://www.upsc.gov.in/uploads/2026/11/AdvtNo-14-2026-Engl-271126.pdf</link><guid>https://www.upsc.gov.in/uploads/2026/11/AdvtNo-14-2026-Engl-271126.pdf</guid><pubDate>Fri, 27 Nov 2026 16:50:00 +0000</pubDate><description>Advertisement No. 14/2026 for various recruitment posts</description></item>
<item><pubDate>Thu, 01 Jan 1970 00:00:00 +0000</pubDate><description></description></item>
<item><title>Union Public Service Commission</title><link>https://www.upsc.gov.in/uploads/2026/12/Notice-CSM-2026.pdf</link><pubDate>Thu, 10 Dec 2026 20:00:00 +0000</pubDate></item>
</channel></rss>`

const now = Date.UTC(2026, 11, 11, 4, 0, 0) // 11 Dec 2026, 09:30 India time
const pib = parseFeed(PIB, FEEDS[0], now)
ok(pib.length === 3, `PIB: 3 usable items (got ${pib.length})`)
ok(pib.every((x) => x.d === '2026-12-11'), 'PIB items have no date, so they are filed under today (India time)')
ok(pib[0].t === 'Cabinet approves a new scheme for coastal & island communities' && pib[2].t === 'RBI & Government sign an agreement', 'entities and CDATA are decoded')
ok(pib[0].k === 'ca' && pib[1].k === 'upsc', 'a PIB headline about UPSC goes to the notice board')
const upsc = parseFeed(UPSC, FEEDS[1], now)
ok(upsc.length === 2, `UPSC: 2 usable items, the empty one is skipped (got ${upsc.length})`)
ok(upsc[0].t === 'Advertisement No. 14/2026 for various recruitment posts' && upsc[0].d === '2026-11-27', 'UPSC: the description is used when the title only repeats the site name; date read from the feed')
ok(upsc[1].t === 'Notice CSM 2026' && upsc[1].d === '2026-12-11', 'UPSC: with no description the file name is used; 20:00 UTC is the next day in India')
ok(clean('<b>A</b> &amp;amp; B&nbsp;C') === 'A & B C' && istDate(Date.UTC(2026, 11, 10, 19, 0)) === '2026-12-11', 'helpers')
ok(parseFeed('not xml', FEEDS[0], now).length === 0 && parseFeed('', FEEDS[0], now).length === 0, 'a broken feed gives no items, not a crash')
const atom = parseFeed('<feed><title>X</title><entry><title>Atom item</title><link href="https://example.org/a"/><updated>2026-12-09T10:00:00Z</updated></entry></feed>', { id: 'x', kind: 'ca' }, now)
ok(atom.length === 1 && atom[0].u === 'https://example.org/a' && atom[0].d === '2026-12-09', 'Atom feeds work too')

// News On AIR: dates written as "DD-MM-YYYY | hh:mm am"
const air = (n) => `<?xml version="1.0"?><rss version="2.0"><channel><title>Newsonair national feed</title><link>https://newsonair.gov.in/</link>
${Array.from({ length: n }, (_, i) => `<item><title>AIR headline ${i + 1} &#8211; India &#038; the world</title><link>https://newsonair.gov.in/story-${i + 1}/</link><pubDate>${i < 2 ? '11-12-2026 | 06:40 am' : i === 2 ? '09-12-2026 | 11:00 pm' : i === 3 ? '45-13-2026 | 01:00 am' : '10-12-2026 | 08:00 pm'}</pubDate></item>`).join('\n')}
</channel></rss>`
const AIR = FEEDS.find((f) => f.id === 'air')
const airItems = parseFeed(air(30), AIR, now)
ok(AIR && AIR.backup && airItems.length === 25, `the backup feed is capped at 25 headlines a time (got ${airItems.length})`)
ok(airItems[0].d === '2026-12-11' && airItems[2].d === '2026-12-09' && airItems[4].d === '2026-12-10', 'dates written day-month-year are read correctly')
ok(airItems[3].d === '2026-12-11', 'an impossible date falls back to today')
ok(airItems[0].t === 'AIR headline 1 – India & the world' && airItems[0].k === 'ca', 'numbered entities in headlines are decoded')
// the UPSC feed exactly as it is served: the headline is in the description
const upscLive = parseFeed(`<rss><channel><title>Union Public Service Commission</title><item><title>Union Public Service Commission</title><link>https://www.upsc.gov.in/uploads/2026/12/AdvtNo-15-2026-Engl-111226.pdf</link><guid>Advertisement No. 15 - 2026</guid><description>Advertisement No. 15 - 2026</description><pubDate>Fri, 11 Dec 2026 16:55:00 +0000</pubDate></item><item><description>Advertisement No. 15 - 2026</description><pubDate>Thu, 01 Jan 1970 00:00:00 +0000</pubDate></item></channel></rss>`, FEEDS[1], Date.UTC(2026, 11, 11, 18, 0, 0))
ok(upscLive.length === 1 && upscLive[0].t === 'Advertisement No. 15 - 2026' && upscLive[0].d === '2026-12-11' && upscLive[0].k === 'upsc', 'the live UPSC feed gives "Advertisement No. 15 - 2026" with its date')

// without a database key: live headlines only
const calls = []
const net = (routes) => async (url, init = {}) => {
  calls.push({ url, method: init.method || 'GET', body: init.body, headers: init.headers })
  for (const [match, reply] of routes) if (url.includes(match)) return typeof reply === 'function' ? reply(url, init) : reply
  throw new Error('fetch failed')
}
const text = (body, status = 200) => ({ ok: status < 400, status, text: async () => body, json: async () => JSON.parse(body) })
let out = await collect({ nowMs: now, env: {}, fetchFn: net([['pib.gov.in', text(PIB)], ['upsc.gov.in', text('', 503)]]) })
ok(out.ok && !out.stored && out.items.length === 3, 'no database key: returns the live headlines')
ok(out.feeds[0].ok && out.feeds[0].count === 3 && !out.feeds[1].ok && out.feeds[1].error === 'HTTP 503', 'each feed reports whether it worked')
ok(!calls.some((c) => c.url.includes('/rest/v1/')), 'no database key: the database is not called')
ok(!calls.some((c) => c.url.includes('newsonair')) && out.feeds.length === 2, 'the backup source is not read while PIB gives headlines')

// PIB's first address fails, the second works
calls.length = 0
out = await collect({ nowMs: now, env: {}, fetchFn: net([['www.pib.gov.in', text('nope', 404)], ['pib.gov.in', text(PIB)], ['upsc.gov.in', text(UPSC)]]) })
ok(out.feeds[0].ok && out.feeds[0].count === 3 && calls.filter((c) => c.url.includes('pib.gov.in')).length === 2 && !calls.some((c) => c.url.includes('newsonair')), 'if the first PIB address fails the second is tried')
// PIB is down altogether: the backup source fills in
calls.length = 0
out = await collect({ nowMs: now, env: {}, fetchFn: net([['pib.gov.in', text('Forbidden', 403)], ['upsc.gov.in', text(UPSC)], ['newsonair.gov.in', text(air(30))]]) })
ok(out.feeds.length === 3 && !out.feeds[0].ok && out.feeds[0].error === 'HTTP 403' && out.feeds[2].id === 'air' && out.feeds[2].ok && out.feeds[2].count === 25, 'if PIB gives nothing, News On AIR is read instead, and the answer says PIB failed')
ok(out.items.filter((x) => x.u.includes('newsonair')).length === 25 && out.items.filter((x) => x.k === 'upsc').length === 2, 'its headlines are returned next to the UPSC notices')
// PIB answers but with an empty page
out = await collect({ nowMs: now, env: {}, fetchFn: net([['pib.gov.in', text('<html><body>Service unavailable</body></html>')], ['upsc.gov.in', text(UPSC)], ['newsonair.gov.in', text(air(5))]]) })
ok(out.feeds[0].ok && out.feeds[0].count === 0 && out.items.filter((x) => x.u.includes('newsonair')).length === 5, 'a PIB page with no headlines also brings in the backup source')

// with a database key: store, prune, read back
calls.length = 0
const table = []
const dbRoute = (url, init) => {
  if (init.method === 'POST') { for (const r of JSON.parse(init.body)) if (!table.some((x) => x.u === r.u)) table.push(r); return text('', 201) }
  if (init.method === 'DELETE') return text('', 204)
  return text(JSON.stringify([...table].reverse()))
}
const env = { VITE_SUPABASE_URL: 'https://proj.supabase.co/', SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_x' }
out = await collect({ nowMs: now, env, fetchFn: net([['pib.gov.in', text(PIB)], ['upsc.gov.in', text(UPSC)], ['/rest/v1/ias_news', dbRoute]]) })
ok(out.stored && table.length === 5 && out.items.length === 5, 'database key set: headlines are stored and read back')
const post = calls.find((c) => c.method === 'POST')
ok(post.url === 'https://proj.supabase.co/rest/v1/ias_news?on_conflict=u' && post.headers.Prefer.includes('ignore-duplicates') && post.headers.apikey === 'sb_secret_x' && post.headers.Authorization === 'Bearer sb_secret_x', 'stored with duplicates ignored, key sent the way Supabase expects')
ok(Object.keys(JSON.parse(post.body)[0]).sort().join() === 'd,k,t,u', 'only date, kind, headline and link are stored')
const del = calls.find((c) => c.method === 'DELETE')
ok(del.url.endsWith(`d=lt.${istDate(now - KEEP_DAYS * 86400000)}`), `rows older than ${KEEP_DAYS} days are deleted`)
ok(calls.find((c) => c.method === 'GET' && c.url.includes('/rest/v1/')).url.includes('d=gte.2026-11-28'), 'the last 14 days are read')
out = await collect({ nowMs: now + 3600000, env, fetchFn: net([['pib.gov.in', text(PIB)], ['upsc.gov.in', text(UPSC)], ['/rest/v1/ias_news', dbRoute]]) })
ok(table.length === 5, 'reading the same feeds again stores nothing twice')

// database trouble does not hide the live headlines
out = await collect({ nowMs: now, env, fetchFn: net([['pib.gov.in', text(PIB)], ['upsc.gov.in', text(UPSC)], ['/rest/v1/ias_news', text('{"message":"relation does not exist"}', 404)]]) })
ok(out.ok && !out.stored && out.items.length === 5 && /HTTP 404/.test(out.dbError), 'if the table is missing, live headlines are still returned and the reason is reported')
out = await collect({ nowMs: now, env: {}, fetchFn: async () => { throw new Error('getaddrinfo ENOTFOUND') } })
ok(out.ok && out.items.length === 0 && out.feeds.length === 3 && out.feeds.every((f) => !f.ok), 'if every feed is unreachable the answer is an empty list, not an error page')

// the HTTP wrapper
const res = { headers: {}, setHeader(k, v) { this.headers[k] = v }, status(c) { this.code = c; return this }, json(b) { this.body = b } }
const realFetch = globalThis.fetch
globalThis.fetch = net([['pib.gov.in', text(PIB)], ['upsc.gov.in', text(UPSC)]])
const savedEnv = { ...process.env }
delete process.env.SUPABASE_SERVICE_ROLE_KEY; delete process.env.SUPABASE_SECRET_KEY
await handler({ url: '/api/news?days=7' }, res)
globalThis.fetch = realFetch
Object.assign(process.env, savedEnv)
ok(res.code === 200 && res.body.days === 7 && res.body.items.length === 5 && /s-maxage=1800/.test(res.headers['Cache-Control']), 'the function answers with JSON and a 30-minute cache')

console.log(`${checks} checks, ${fails} failed`)
process.exit(fails ? 1 : 0)
