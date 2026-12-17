// Checks the news function with sample feeds shaped like the real ones (no network needed).
// Run: npm test
import handler, { collect, parseFeed, parsePage, isEnglish, isTamil, langOf, clean, istDate, FEEDS, KEEP_DAYS } from '../api/news.js'

let fails = 0, checks = 0
const ok = (cond, msg) => { checks++; if (!cond) { fails++; console.log('FAIL:', msg) } }
const F = (id) => FEEDS.find((f) => f.id === id)          // a source by its name
const fo = (out, id) => out.feeds.find((f) => f.id === id) // what the answer says about a source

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
const upsc = parseFeed(UPSC, F('upsc'), now)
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
const upscLive = parseFeed(`<rss><channel><title>Union Public Service Commission</title><item><title>Union Public Service Commission</title><link>https://www.upsc.gov.in/uploads/2026/12/AdvtNo-15-2026-Engl-111226.pdf</link><guid>Advertisement No. 15 - 2026</guid><description>Advertisement No. 15 - 2026</description><pubDate>Fri, 11 Dec 2026 16:55:00 +0000</pubDate></item><item><description>Advertisement No. 15 - 2026</description><pubDate>Thu, 01 Jan 1970 00:00:00 +0000</pubDate></item></channel></rss>`, F('upsc'), Date.UTC(2026, 11, 11, 18, 0, 0))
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
ok(out.feeds[0].ok && out.feeds[0].count === 3 && !fo(out, 'upsc').ok && fo(out, 'upsc').error === 'HTTP 503', 'each feed reports whether it worked')
ok(!calls.some((c) => c.url.includes('/rest/v1/')), 'no database key: the database is not called')
ok(out.feeds.length === 4 && fo(out, 'air').backup && fo(out, 'air').used === false && !out.items.some((x) => x.u.includes('newsonair')), 'the backup source is not used while PIB gives English headlines')

// PIB's first address fails, the second works
calls.length = 0
out = await collect({ nowMs: now, env: {}, fetchFn: net([['allRel.aspx', text('nope', 404)], ['RssMain.aspx', text(PIB)], ['upsc.gov.in', text(UPSC)]]) })
ok(out.feeds[0].ok && out.feeds[0].count === 3 && calls.filter((c) => /reg=3&lang=1|RssMain/.test(c.url)).length === 2, 'if the first PIB address fails the second is tried')
// PIB is down altogether: the backup source fills in
calls.length = 0
out = await collect({ nowMs: now, env: {}, fetchFn: net([['pib.gov.in', text('Forbidden', 403)], ['upsc.gov.in', text(UPSC)], ['newsonair.gov.in', text(air(30))]]) })
ok(out.feeds.length === 4 && !out.feeds[0].ok && out.feeds[0].error === 'HTTP 403' && fo(out, 'air').ok && fo(out, 'air').count === 25 && fo(out, 'air').used === true, 'if PIB gives nothing, News On AIR is used instead, and the answer says PIB failed')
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
ok(out.ok && out.items.length === 0 && out.feeds.length === 4 && out.feeds.every((f) => !f.ok), 'if every feed is unreachable the answer is an empty list, not an error page')

// ---------- English only (re-test report of 11 December 2026, NEW-3: the PIB feed answered in Hindi) ----------
ok(isEnglish('India and Czech Republic sign seven agreements') && isEnglish('Advertisement No. 15 - 2026') && isEnglish('ISRO launches PSLV-C62 (पीएसएलवी)'), 'English headlines count as English, also with a short word in another script')
ok(!isEnglish('प्रधानमंत्री ने चेक गणराज्य के राष्ट्रपति से मुलाकात की') && !isEnglish('எல்லா செய்திகளும் இங்கே') && !isEnglish('IWAI ने कोलकाता में हितधारक सम्मेलन आयोजित किया') && !isEnglish('وزیر اعظم کا خطاب') && !isEnglish('') && !isEnglish('12'), 'Hindi, Tamil, Urdu, mixed and empty headlines do not')
const HINDI = `<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel><title>Press Information Bureau </title><link>https://pib.gov.in</link>
<item><title>भारत और सऊदी अरब के बीच हज प्रबंधन में सहयोग मज़बूत करने के लिए द्विपक्षीय बैठक</title><link>https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2348527</link></item>
<item><title>प्रधानमंत्री ने चेक गणराज्य के राष्ट्रपति से मुलाकात की</title><link>https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2348364</link></item>
<item><title>एचएलएल लाइफकेयर लिमिटेड ने केंद्र सरकार को लाभांश दिया</title><link>https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2348537</link></item>
</channel></rss>`
// the PIB page that lists the day's releases in English
const PAGE = `<!DOCTYPE html><html><head><title>Press Information Bureau</title></head><body><form><div class="content-area"><ul class="num">
<li><h3>President's Secretariat</h3><ul><li><a title="PRESIDENT OF INDIA PAYS FLORAL TRIBUTES" href="PressReleaseDetail.aspx?PRID=2328852&amp;reg=3&amp;lang=1" target="_blank">PRESIDENT OF INDIA PAYS FLORAL TRIBUTES TO SHRI K.R. NARAYANAN ON HIS BIRTH ANNIVERSARY</a></li></ul></li>
<li><h3>Lok Sabha Secretariat</h3><ul><li><a href='/PressReleaseDetail.aspx?PRID=2329065&reg=3&lang=1'><span>Joint Declaration 12th BRICS Parliamentary Forum New Delhi, India</span></a></li>
<li><a href="/PressReleaseDetail.aspx?PRID=2329065&reg=3&lang=1">Joint Declaration 12th BRICS Parliamentary Forum New Delhi, India</a></li></ul></li>
<li><a href="PressReleaseDetail.aspx?PRID=2329100">Union Public Service Commission declares final result of Civil Services Examination, 2025</a></li>
<li><a href="index.aspx">Home</a> <a href="allRel.aspx?reg=3&lang=2">हिन्दी</a> <a href="PressReleaseDetail.aspx?PRID=12">short</a></li>
</ul></div></form></body></html>`
const page = parsePage(PAGE, FEEDS[0], now, 'https://www.pib.gov.in/allRel.aspx?reg=3&lang=1')
ok(page.length === 3 && page[0].t.startsWith('PRESIDENT OF INDIA PAYS FLORAL TRIBUTES TO SHRI') && page[0].u === 'https://www.pib.gov.in/PressReleaseDetail.aspx?PRID=2328852&reg=3&lang=1', `the PIB page of English releases is read: 3 releases, each once (got ${page.length})`)
ok(page.every((x) => x.d === '2026-12-11') && page[1].t === 'Joint Declaration 12th BRICS Parliamentary Forum New Delhi, India' && page[2].k === 'upsc', 'they are dated today, tags inside a link are dropped, and a UPSC release goes to the notice board')
ok(FEEDS[0].url[0].includes('allRel.aspx') && FEEDS[0].url[0].includes('lang=1'), 'the English page is the first PIB address')
// the page works: the feed is not needed
calls.length = 0
out = await collect({ nowMs: now, env: {}, fetchFn: net([['allRel.aspx', text(PAGE)], ['RssMain.aspx', text(HINDI)], ['upsc.gov.in', text(UPSC)], ['newsonair.gov.in', text(air(5))]]) })
ok(out.feeds[0].count === 3 && !calls.some((c) => c.url.includes('RssMain.aspx')) && out.items.filter((x) => x.u.includes('pib.gov.in')).length === 3 && !out.items.some((x) => x.u.includes('newsonair')), 'when the English page answers, its releases are shown and nothing else is needed')
// exactly what the live site got on 11 December 2026: Hindi from PIB whatever was asked
calls.length = 0
out = await collect({ nowMs: now, env: {}, fetchFn: net([['pib.gov.in', text(HINDI)], ['upsc.gov.in', text(UPSC)], ['newsonair.gov.in', text(air(30))]]) })
ok(out.feeds[0].ok && out.feeds[0].count === 0 && out.feeds[0].notEnglish === 3 && calls.filter((c) => /reg=3&lang=1|RssMain/.test(c.url)).length === 2, 'Hindi headlines from PIB are left out and counted, and the second address is tried')
ok(fo(out, 'air').used === true && out.items.filter((x) => x.k === 'ca').length === 25 && out.items.every((x) => isEnglish(x.t)), 'English headlines from News On AIR are shown in their place: no Hindi headline is left')
// Hindi rows stored before this rule are not shown
const old = [{ d: '2026-12-10', k: 'ca', t: 'प्रधानमंत्री ने चेक गणराज्य के राष्ट्रपति से मुलाकात की', u: 'https://pib.gov.in/PressReleaseIframePage.aspx?PRID=1' }, { d: '2026-12-10', k: 'ca', t: 'An English headline stored earlier', u: 'https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2' }]
out = await collect({ nowMs: now, env, fetchFn: net([['pib.gov.in', text(PAGE)], ['upsc.gov.in', text(UPSC)], ['/rest/v1/ias_news', (url, init) => (init.method === 'POST' ? text('', 201) : init.method === 'DELETE' ? text('', 204) : text(JSON.stringify(old)))]]) })
ok(out.stored && out.items.length === 1 && out.items[0].t === 'An English headline stored earlier', 'Hindi rows stored before the rule are not shown')
// the secret key in Vercel is really the public key: the reason is said in words
out = await collect({ nowMs: now, env, fetchFn: net([['pib.gov.in', text(PAGE)], ['upsc.gov.in', text(UPSC)], ['/rest/v1/ias_news', text('{"code":"42501","message":"new row violates row-level security policy for table \\"ias_news\\""}', 401)]]) })
ok(out.ok && !out.stored && out.items.length === 5 && /not the service_role \(secret\) key/.test(out.dbError), 'a public key in place of the secret key is explained, and the live headlines still show')

// ---------- Tamil and English (request of 17 December 2026: current affairs in Tamil, with English also) ----------
ok(langOf('பிரதமர் நாளை சென்னையில் புதிய திட்டங்களைத் தொடங்கி வைக்கிறார்') === 'ta' && langOf('GST வசூல் 2026 நவம்பரில் ரூ.1.9 லட்சம் கோடி') === 'ta' && langOf('CSIR-CLRI மற்றும் IIT Madras இடையே MoU') === 'ta', 'Tamil headlines count as Tamil, also with English names in them')
ok(langOf('Cabinet approves a new scheme') === 'en' && langOf('Kashi Tamil Sangamam begins with the theme தமிழ்') === 'en' && langOf('प्रधानमंत्री ने मुलाकात की') === '' && langOf('PM-KISAN योजना की 21वीं किस्त जारी') === '' && langOf('2026') === '', 'English stays English, and Hindi or a bare number is neither')
ok(isTamil('தமிழ்நாட்டில் புதிய ரயில் பாதை') && !isTamil('New rail line in Tamil Nadu') && !isEnglish('தமிழ்நாட்டில் புதிய ரயில் பாதை'), 'isTamil and isEnglish agree with it')
// the PIB Chennai page that lists the day's releases in Tamil: links carry no language
const TA_PAGE = `<!DOCTYPE html><html lang="ta"><head><title>பத்திரிகை தகவல் அலுவலகம்</title></head><body><form><div class="content-area"><ul class="num">
<li><h3>பிரதமர் அலுவலகம்</h3><ul><li><a title="x" href="/PressReleaseDetail.aspx?PRID=2350101" target="_blank">பிரதமர் நாளை சென்னையில் புதிய ரயில் திட்டங்களைத் தொடங்கி வைக்கிறார்</a></li>
<li><a href="/PressReleaseDetail.aspx?PRID=2350102">GST வசூல் 2026 நவம்பரில் ரூ.1.9 லட்சம் கோடியைத் தாண்டியது</a></li></ul></li>
<li><h3>பணியாளர் நலன் அமைச்சகம்</h3><ul><li><a href="PressReleaseDetail.aspx?PRID=2350103&amp;reg=6&amp;lang=11">யுபிஎஸ்சி குடிமைப் பணிகள் முதன்மைத் தேர்வு 2026 முடிவுகள் வெளியீடு</a></li>
<li><a href="/PressReleaseDetail.aspx?PRID=2350104">Press note in English that was put on the Tamil page</a></li></ul></li>
<li><a href="allRel.aspx?reg=6&lang=1">English</a> <a href="allRel.aspx?reg=6&lang=2">हिन्दी</a></li>
</ul></div></form></body></html>`
const TA = F('pibta')
const taPage = parsePage(TA_PAGE, TA, now, TA.url[0])
ok(TA && TA.lang === 'ta' && TA.url[0] === 'https://www.pib.gov.in/allRel.aspx?reg=6&lang=11' && taPage.length === 4, `the Tamil source is the PIB Chennai page in Tamil, and its page is read (got ${taPage.length})`)
ok(taPage[0].u === 'https://www.pib.gov.in/PressReleaseDetail.aspx?PRID=2350101&reg=6&lang=11' && taPage[2].u === 'https://www.pib.gov.in/PressReleaseDetail.aspx?PRID=2350103&reg=6&lang=11', 'each Tamil link opens the release in Tamil: the language is added once, not twice')
ok(taPage[0].k === 'ca' && taPage[2].k === 'upsc' && taPage[0].d === '2026-12-11', 'a Tamil headline about UPSC goes to the notice board')
ok(parsePage(PAGE, FEEDS[0], now, FEEDS[0].url[0])[2].u === 'https://www.pib.gov.in/PressReleaseDetail.aspx?PRID=2329100', 'links of the English page are left as they are')
const both = [['reg=6&lang=11', text(TA_PAGE)], ['allRel.aspx', text(PAGE)], ['upsc.gov.in', text(UPSC)], ['newsonair.gov.in', text(air(5))]]
calls.length = 0
out = await collect({ nowMs: now, env: {}, fetchFn: net(both) })
ok(fo(out, 'pibta').ok && fo(out, 'pibta').count === 3 && fo(out, 'pibta').notTamil === 1 && fo(out, 'pibta').lang === 'ta' && out.feeds[0].lang === 'en', 'the Tamil source keeps its 3 Tamil headlines and counts the one that is not Tamil')
ok(out.items.filter((x) => x.l === 'ta').length === 3 && out.items.filter((x) => x.l === 'en').length === 5 && out.items.every((x) => x.l === langOf(x.t)), 'every headline says its language: 3 Tamil and 5 English')
ok(out.items.filter((x) => x.l === 'ta' && x.k === 'upsc').length === 1 && fo(out, 'air').used === false, 'Tamil and English are shown together, and the backup is not needed')
ok(calls.find((c) => c.url.includes('reg=6&lang=11')).headers['Accept-Language'].startsWith('ta') && calls.find((c) => c.url.includes('reg=3&lang=1')).headers['Accept-Language'].startsWith('en'), 'each source is asked in its own language')
// the Tamil page answers in English or Hindi (as the PIB feed did): nothing wrong is shown as Tamil
out = await collect({ nowMs: now, env: {}, fetchFn: net([['RssMain', text(HINDI)], ['pib.gov.in', text(PAGE)], ['upsc.gov.in', text(UPSC)]]) })
ok(fo(out, 'pibta').ok && fo(out, 'pibta').count === 0 && fo(out, 'pibta').notTamil === 3 && !out.items.some((x) => x.l === 'ta') && out.items.length === 5, 'if the Tamil page answers in another language, no headline is shown as Tamil and the English ones stay')
// Tamil works, PIB English is down: the English backup is still used
out = await collect({ nowMs: now, env: {}, fetchFn: net([['reg=6&lang=11', text(TA_PAGE)], ['pib.gov.in', text('Forbidden', 403)], ['upsc.gov.in', text(UPSC)], ['newsonair.gov.in', text(air(5))]]) })
ok(fo(out, 'air').used === true && out.items.filter((x) => x.u.includes('newsonair')).length === 5 && out.items.filter((x) => x.l === 'ta').length === 3, 'Tamil headlines do not stop the English backup when PIB English gives nothing')
// the Tamil source is down: English is unaffected, and the answer says so
out = await collect({ nowMs: now, env: {}, fetchFn: net([['reg=6&lang=11', text('Forbidden', 403)], ['pib.gov.in', text(PAGE)], ['upsc.gov.in', text(UPSC)]]) })
ok(!fo(out, 'pibta').ok && fo(out, 'pibta').error === 'HTTP 403' && out.items.length === 5 && out.items.every((x) => x.l === 'en'), 'if the Tamil source fails, the English headlines still show')
// stored: Tamil rows go in like the others (no extra column) and come back with their language
calls.length = 0
const table2 = []
const dbRoute2 = (url, init) => {
  if (init.method === 'POST') { for (const r of JSON.parse(init.body)) if (!table2.some((x) => x.u === r.u)) table2.push(r); return text('', 201) }
  if (init.method === 'DELETE') return text('', 204)
  return text(JSON.stringify([...table2].reverse()))
}
out = await collect({ nowMs: now, env, fetchFn: net([['/rest/v1/ias_news', dbRoute2], ...both]) })
const post2 = JSON.parse(calls.find((c) => c.method === 'POST').body)
ok(out.stored && table2.length === 8 && post2.every((r) => Object.keys(r).sort().join() === 'd,k,t,u') && post2.every((r) => r.t.length <= 220), 'Tamil headlines are stored in the same four columns: the table needs no change')
ok(out.items.length === 8 && out.items.filter((x) => x.l === 'ta').length === 3 && out.items.every((x) => Object.keys(x).sort().join() === 'd,k,l,t,u'), 'stored headlines come back with their language')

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
