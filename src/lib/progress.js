// A learner's progress: its shape, upgrading older saved copies, merging two copies,
// and every action that changes it. Nothing here touches the browser or the network.
//
// Two copies of the same progress (two devices, two tabs, browser and account) must merge
// without losing either side, so every value records when it was last changed:
//   done / read / daily / mistakes : +time means on, -time means off; the later change wins
//   sd (answer counts)             : kept per device and added up; a device only raises its own
//   gate (topic tests)             : first pass is kept for good; best score is the highest seen
//   mains / pyq                    : { ..., t: time }; the later save wins
//   lang, examDate, optional, planStart, name : time of the last change is kept in st
//   books (reading room)           : name, length and last page from the later change; pages read are OR-ed together
//   bt (reading time)              : seconds per device and book, added up like the answer counts
//   epoch                          : time of the last "reset progress"; a copy from before a reset is dropped

export const SETTINGS = ['lang', 'examDate', 'optional', 'planStart', 'name']
const LANGS = ['en', 'ta', 'both']
const DAY = 86400000
const KEEP_CLEARED = 60 * DAY // how long a cleared mistake is remembered, so another device cannot bring it back
const ISO = /^\d{4}-\d{2}-\d{2}$/

export const blank = () => ({
  v: 2, epoch: 0,
  lang: 'both', examDate: '2028-05-28', optional: '', planStart: '', name: '', st: {},
  done: {}, read: {}, daily: {}, mistakes: {}, sd: {}, gate: {}, tests: [], mains: {}, pyq: {},
  books: {}, bt: {},
})

const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x)
const fin = (x) => typeof x === 'number' && Number.isFinite(x)
const whole = (x) => (fin(x) && x > 0 ? Math.floor(x) : 0)
const mag = (v) => (v === true ? 1 : fin(v) ? Math.abs(v) : 0)
const bump = (prev, now) => Math.max(now, mag(prev) + 1)

export const isOn = (v) => v === true || (fin(v) && v > 0)

/* ---------- pages read: one bit per page, kept as hex text so two copies can be OR-ed together ---------- */
const HEX = /^[0-9a-f]*$/
const trimMask = (m) => m.replace(/0+$/, '')
export function maskAdd(mask, page) {
  const i = page - 1, pos = i >> 2
  const m = mask.padEnd(pos + 1, '0')
  return m.slice(0, pos) + (parseInt(m[pos], 16) | (1 << (i & 3))).toString(16) + m.slice(pos + 1)
}
export function maskOr(x, y) {
  let out = ''
  for (let i = 0; i < Math.max(x.length, y.length); i++) out += (parseInt(x[i] || '0', 16) | parseInt(y[i] || '0', 16)).toString(16)
  return trimMask(out)
}
export const maskHas = (mask, page) => ((parseInt(mask[(page - 1) >> 2] || '0', 16) >> ((page - 1) & 3)) & 1) === 1
export function maskCount(mask) {
  let n = 0
  for (const ch of mask) { let d = parseInt(ch, 16); while (d) { n += d & 1; d >>= 1 } }
  return n
}

/* ---------- upgrade: turn anything that was ever saved into a clean current copy ---------- */

function flags(x) {
  const out = {}
  if (!isObj(x)) return out
  for (const k of Object.keys(x)) {
    const v = x[k]
    if (v === true) out[k] = 1
    else if (v === false) out[k] = -1
    else if (fin(v) && v !== 0) out[k] = v
  }
  return out
}

function testRec(t) {
  if (!isObj(t) || typeof t.date !== 'string') return null
  const title = Array.isArray(t.title) ? [String(t.title[0] ?? ''), String(t.title[1] ?? t.title[0] ?? '')] : String(t.title ?? '')
  const n = (x) => (fin(x) ? x : 0)
  return {
    id: String(t.id ?? `${t.date}|${Array.isArray(title) ? title[0] : title}`), date: t.date, title,
    score: n(t.score), max: n(t.max), correct: n(t.correct), wrong: n(t.wrong), skipped: n(t.skipped),
  }
}

function sortTests(list) {
  const seen = new Set()
  return list
    .filter((t) => t && !seen.has(t.id) && seen.add(t.id))
    .sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : x.id < y.id ? -1 : x.id > y.id ? 1 : 0))
    .slice(0, 50)
}

function gateRec(g) {
  if (!isObj(g)) return null
  const p = whole(g.p)
  return {
    p, b: Math.min(100, whole(g.b)), n: whole(g.n), t: whole(g.t), l: Math.min(100, whole(g.l)),
    w: p ? 0 : g.w ? 1 : 0,
    x: Array.isArray(g.x) ? g.x.filter((k) => typeof k === 'string').slice(0, 20) : [],
  }
}

export function upgrade(raw) {
  const out = blank()
  if (!isObj(raw)) return out
  out.epoch = whole(raw.epoch)
  if (LANGS.includes(raw.lang)) out.lang = raw.lang
  if (typeof raw.examDate === 'string' && ISO.test(raw.examDate)) out.examDate = raw.examDate
  if (typeof raw.optional === 'string') out.optional = raw.optional.slice(0, 60)
  if (typeof raw.planStart === 'string' && ISO.test(raw.planStart)) out.planStart = raw.planStart
  if (typeof raw.name === 'string') out.name = raw.name.trim().slice(0, 24)
  if (isObj(raw.st)) for (const k of SETTINGS) if (whole(raw.st[k])) out.st[k] = whole(raw.st[k])

  out.done = flags(raw.done)
  out.read = flags(raw.read)
  out.mistakes = flags(raw.mistakes)
  if (isObj(raw.daily)) {
    for (const d of Object.keys(raw.daily)) {
      if (!ISO.test(d)) continue
      const f = flags(raw.daily[d])
      if (Object.keys(f).length) out.daily[d] = f
    }
  }

  const counts = (x) => {
    const o = {}
    if (isObj(x)) for (const k of Object.keys(x)) if (isObj(x[k])) { const a = whole(x[k].a); if (a) o[k] = { a, c: Math.min(a, whole(x[k].c)) } }
    return o
  }
  if (isObj(raw.sd)) for (const dev of Object.keys(raw.sd)) { const c = counts(raw.sd[dev]); if (Object.keys(c).length) out.sd[dev] = c }
  if (isObj(raw.stats)) { const c = counts(raw.stats); if (Object.keys(c).length) out.sd._v1 = maxCounts(out.sd._v1 || {}, c) } // version 1 kept one total per subject

  if (isObj(raw.gate)) for (const k of Object.keys(raw.gate)) { const g = gateRec(raw.gate[k]); if (g && (g.n || g.p)) out.gate[k] = g }
  out.tests = sortTests((Array.isArray(raw.tests) ? raw.tests : []).map(testRec))

  if (isObj(raw.mains)) {
    for (const k of Object.keys(raw.mains)) {
      const m = raw.mains[k]
      if (!isObj(m)) continue
      const rec = { text: typeof m.text === 'string' ? m.text.slice(0, 20000) : '', t: whole(m.t) || 1 }
      if (fin(m.score)) rec.score = whole(m.score)
      out.mains[k] = rec
    }
  }
  if (isObj(raw.pyq)) {
    for (const k of Object.keys(raw.pyq)) {
      const p = raw.pyq[k]
      if (isObj(p)) out.pyq[k] = { v: String(p.v ?? ''), t: whole(p.t) || 1 }
      else if ((typeof p === 'string' || fin(p)) && String(p) !== '') out.pyq[k] = { v: String(p), t: 1 }
    }
  }
  if (isObj(raw.books)) {
    for (const id of Object.keys(raw.books).slice(0, 3000)) {
      const b = raw.books[id]
      const p = isObj(b) ? Math.min(20000, whole(b.p)) : 0
      if (!p || id.length > 80) continue
      const mask = typeof b.s === 'string' && HEX.test(b.s) ? trimMask(b.s.slice(0, Math.ceil(p / 4))) : ''
      out.books[id] = { n: String(b.n ?? '').slice(0, 120), p, at: Math.max(1, Math.min(p, whole(b.at) || 1)), s: mask, t: whole(b.t) || 1 }
    }
  }
  if (isObj(raw.bt)) {
    for (const dev of Object.keys(raw.bt)) {
      if (!isObj(raw.bt[dev])) continue
      const o = {}
      for (const id of Object.keys(raw.bt[dev])) { const sec = whole(raw.bt[dev][id]); if (sec) o[id] = sec }
      if (Object.keys(o).length) out.bt[dev] = o
    }
  }
  return out
}

/* ---------- merge ---------- */

function maxCounts(x, y) {
  const o = {}
  for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
    const a = Math.max(x[k]?.a || 0, y[k]?.a || 0)
    o[k] = { a, c: Math.min(a, Math.max(x[k]?.c || 0, y[k]?.c || 0)) }
  }
  return o
}

function mergeFlags(x, y) {
  const o = { ...x }
  for (const k of Object.keys(y)) if (!(k in o) || mag(y[k]) > mag(o[k])) o[k] = y[k]
  return o
}

function mergeGate(x, y) {
  if (!x) return y
  if (!y) return x
  const late = y.t > x.t ? y : x
  const p = x.p && y.p ? Math.min(x.p, y.p) : x.p || y.p
  return { p, b: Math.max(x.b, y.b), n: Math.max(x.n, y.n), t: late.t, l: late.l, w: p ? 0 : late.w, x: late.x }
}

const laterOf = (x, y) => (!x ? y : !y ? x : y.t > x.t ? y : x)

function mergeBook(x, y) {
  if (!x) return y
  if (!y) return x
  const late = y.t > x.t ? y : x
  return { n: late.n, p: late.p, at: late.at, s: trimMask(maskOr(x.s, y.s).slice(0, Math.ceil(late.p / 4))), t: late.t }
}
function maxNums(x, y) {
  const o = { ...x }
  for (const k of Object.keys(y)) o[k] = Math.max(o[k] || 0, y[k])
  return o
}

function mergeMap(x, y, fn) {
  const o = {}
  for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) o[k] = fn(x[k], y[k])
  return o
}

function prune(s, now) {
  const cut = now - KEEP_CLEARED
  let mistakes = s.mistakes
  for (const k of Object.keys(mistakes)) {
    const v = mistakes[k]
    if (v < 0 && -v < cut) { if (mistakes === s.mistakes) mistakes = { ...mistakes }; delete mistakes[k] }
  }
  return mistakes === s.mistakes ? s : { ...s, mistakes }
}

// Merge two copies. On an exact tie the first copy (the "official" one, for example the account) is kept.
export function merge(first, second, now = Date.now()) {
  const a = upgrade(first), b = upgrade(second)
  if (a.epoch !== b.epoch) return prune(a.epoch > b.epoch ? a : b, now)
  const base = blank()
  const out = blank()
  out.epoch = a.epoch
  for (const k of SETTINGS) {
    const ta = a.st[k] || 0, tb = b.st[k] || 0
    if (tb > ta) { out[k] = b[k]; out.st[k] = tb }
    else if (ta > tb) { out[k] = a[k]; out.st[k] = ta }
    else {
      if (ta) out.st[k] = ta
      if (k === 'planStart') out[k] = a[k] && b[k] ? (a[k] < b[k] ? a[k] : b[k]) : a[k] || b[k] // never set by hand: the earlier start is the real one
      else out[k] = a[k] !== base[k] ? a[k] : b[k]
    }
  }
  out.done = mergeFlags(a.done, b.done)
  out.read = mergeFlags(a.read, b.read)
  out.mistakes = mergeFlags(a.mistakes, b.mistakes)
  out.daily = mergeMap(a.daily, b.daily, (x, y) => mergeFlags(x || {}, y || {}))
  out.sd = mergeMap(a.sd, b.sd, (x, y) => maxCounts(x || {}, y || {}))
  out.gate = mergeMap(a.gate, b.gate, mergeGate)
  out.tests = sortTests([...a.tests, ...b.tests])
  out.mains = mergeMap(a.mains, b.mains, laterOf)
  out.pyq = mergeMap(a.pyq, b.pyq, laterOf)
  out.books = mergeMap(a.books, b.books, mergeBook)
  out.bt = mergeMap(a.bt, b.bt, (x, y) => maxNums(x || {}, y || {}))
  return prune(out, now)
}

// Deep equality that ignores key order (a database may store keys in a different order).
export function same(x, y) {
  if (x === y) return true
  if (typeof x !== typeof y || x === null || y === null || typeof x !== 'object') return false
  if (Array.isArray(x) !== Array.isArray(y)) return false
  if (Array.isArray(x)) return x.length === y.length && x.every((v, i) => same(v, y[i]))
  const kx = Object.keys(x), ky = Object.keys(y)
  return kx.length === ky.length && kx.every((k) => Object.prototype.hasOwnProperty.call(y, k) && same(x[k], y[k]))
}

/* ---------- reading ---------- */

export function statsOf(s) {
  const o = {}
  for (const dev of Object.keys(s.sd)) {
    for (const k of Object.keys(s.sd[dev])) {
      const cur = (o[k] = o[k] || { a: 0, c: 0 })
      cur.a += s.sd[dev][k].a
      cur.c += s.sd[dev][k].c
    }
  }
  return o
}

// totals over subjects only (keys starting with # are per-topic counts of the same answers)
export function totalsOf(s) {
  const st = statsOf(s)
  let a = 0, c = 0
  for (const k of Object.keys(st)) if (!k.startsWith('#')) { a += st[k].a; c += st[k].c }
  return { a, c }
}

export const mistakeIds = (s) => Object.keys(s.mistakes).filter((k) => s.mistakes[k] > 0).sort((x, y) => s.mistakes[x] - s.mistakes[y])
export const masteredCount = (s) => Object.keys(s.gate).filter((k) => s.gate[k].p > 0).length

// reading room: one book, and everything together
export function bookStats(s, id) {
  const b = s.books[id]
  if (!b) return null
  let seconds = 0
  for (const dev of Object.keys(s.bt)) seconds += s.bt[dev][id] || 0
  return { name: b.n, pages: b.p, at: b.at, read: maskCount(b.s), seconds, t: b.t }
}
export function readingTotals(s) {
  let pages = 0, seconds = 0
  for (const id of Object.keys(s.books)) pages += maskCount(s.books[id].s)
  for (const dev of Object.keys(s.bt)) for (const id of Object.keys(s.bt[dev])) seconds += s.bt[dev][id]
  return { books: Object.keys(s.books).length, pages, seconds }
}

export function summaryOf(s) {
  const { a, c } = totalsOf(s)
  const mastered = masteredCount(s)
  return { answered: a, correct: c, mastered, points: c + 10 * mastered, pages: readingTotals(s).pages }
}

export function isEmpty(s) {
  const anyOn = (m) => Object.values(m).some(isOn)
  return !anyOn(s.done) && !anyOn(s.read) && !anyOn(s.mistakes) && !Object.values(s.daily).some(anyOn) &&
    totalsOf(s).a === 0 && !Object.keys(s.gate).length && !s.tests.length &&
    !Object.values(s.mains).some((m) => m.text || m.score !== undefined) && !Object.values(s.pyq).some((p) => p.v !== '') &&
    !Object.keys(s.books).length
}

/* ---------- actions (each returns a new copy) ---------- */

export function setFlag(s, field, key, on, now = Date.now()) {
  const t = bump(s[field][key], now)
  return { ...s, [field]: { ...s[field], [key]: on ? t : -t } }
}

export function toggleDaily(s, date, key, now = Date.now()) {
  const day = s.daily[date] || {}
  const t = bump(day[key], now)
  return { ...s, daily: { ...s.daily, [date]: { ...day, [key]: isOn(day[key]) ? -t : t } } }
}

export function setSetting(s, key, value, now = Date.now()) {
  if (s[key] === value) return s
  return { ...s, [key]: value, st: { ...s.st, [key]: Math.max(now, (s.st[key] || 0) + 1) } }
}

// One answered question: counts for its subject and its topic, and the mistakes list.
export function record(s, device, q, ok, now = Date.now()) {
  const dev = { ...(s.sd[device] || {}) }
  const add = (key) => { const cur = dev[key] || { a: 0, c: 0 }; dev[key] = { a: cur.a + 1, c: cur.c + (ok ? 1 : 0) } }
  add(q.subject)
  if (q.subject === 'csat') add('#csat:' + q.topic)
  else if (q.subject !== 'pyq') add('#' + q.topic)
  let mistakes = s.mistakes
  if (q.subject !== 'pyq') {
    const cur = mistakes[q.id]
    if (!ok) mistakes = { ...mistakes, [q.id]: bump(cur, now) }
    else if (isOn(cur)) mistakes = { ...mistakes, [q.id]: -bump(cur, now) }
  }
  return { ...s, sd: { ...s.sd, [device]: dev }, mistakes }
}

export const addTest = (s, rec) => ({ ...s, tests: sortTests([testRec(rec), ...s.tests]) })

export function saveMains(s, qid, patch, now = Date.now()) {
  const old = s.mains[qid] || { text: '', t: 0 }
  return { ...s, mains: { ...s.mains, [qid]: { ...old, ...patch, t: Math.max(now, old.t + 1) } } }
}

export function setPyq(s, key, v, now = Date.now()) {
  const old = s.pyq[key]
  if (old && old.v === v) return s
  return { ...s, pyq: { ...s.pyq, [key]: { v, t: Math.max(now, (old?.t || 0) + 1) } } }
}

// Result of a topic test. A pass is kept for good; a fail asks for weak-area practice before the next try.
export function gateResult(s, key, { pct, wrong, pass }, now = Date.now()) {
  const old = s.gate[key] || { p: 0, b: 0, n: 0, t: 0, l: 0, w: 0, x: [] }
  const ok = pct >= pass
  const p = old.p || (ok ? now : 0)
  return { ...s, gate: { ...s.gate, [key]: { p, b: Math.max(old.b, pct), n: old.n + 1, t: Math.max(now, old.t + 1), l: pct, w: p ? 0 : 1, x: ok ? [] : wrong.slice(0, 20) } } }
}

export function gatePractised(s, key, now = Date.now()) {
  const old = s.gate[key]
  if (!old || !old.w) return s
  return { ...s, gate: { ...s.gate, [key]: { ...old, w: 0, t: Math.max(now, old.t + 1) } } }
}

// A book opened in the reading room: remembers its name, its length and the page that is open.
export function openBook(s, id, { name, pages, page }, now = Date.now()) {
  const old = s.books[id]
  const p = Math.max(1, Math.min(20000, Math.floor(pages) || 1))
  const at = Math.max(1, Math.min(p, Math.floor(page) || (old ? old.at : 1)))
  const n = String(name ?? '').slice(0, 120)
  if (old && old.n === n && old.p === p && old.at === at) return s
  return { ...s, books: { ...s.books, [id]: { n, p, at, s: old ? old.s : '', t: Math.max(now, (old ? old.t : 0) + 1) } } }
}

// Reading since the last save: the page now open, seconds spent, and the pages that were open long enough to count as read.
export function addReading(s, device, id, { page, seconds, seen }, now = Date.now()) {
  const old = s.books[id]
  if (!old) return s
  let mask = old.s
  for (const pg of seen || []) if (pg >= 1 && pg <= old.p) mask = maskAdd(mask, pg)
  const at = page ? Math.max(1, Math.min(old.p, Math.floor(page))) : old.at
  const sec = whole(seconds)
  const changed = mask !== old.s || at !== old.at
  if (!changed && !sec) return s
  const out = { ...s }
  if (changed) out.books = { ...s.books, [id]: { ...old, at, s: mask, t: Math.max(now, old.t + 1) } }
  if (sec) out.bt = { ...s.bt, [device]: { ...(s.bt[device] || {}), [id]: ((s.bt[device] || {})[id] || 0) + sec } }
  return out
}

// Clears all progress. Language, exam date, optional subject and display name are kept.
export function resetProgress(s, now = Date.now()) {
  const out = { ...blank(), epoch: Math.max(now, s.epoch + 1) }
  for (const k of ['lang', 'examDate', 'optional', 'name']) { out[k] = s[k]; if (s.st[k]) out.st[k] = s.st[k] }
  return out
}

// Copy progress made in this browser before signing in into an account.
// Its answer counts are filed under a new name so they add to the account's instead of replacing them.
export function adoptGuest(account, guest, now = Date.now()) {
  const g = upgrade(guest)
  const sd = {}, bt = {}
  for (const d of Object.keys(g.sd)) sd[`${d}~g${now}`] = g.sd[d]
  for (const d of Object.keys(g.bt)) bt[`${d}~g${now}`] = g.bt[d]
  return merge(account, { ...g, epoch: upgrade(account).epoch, sd, bt }, now)
}
