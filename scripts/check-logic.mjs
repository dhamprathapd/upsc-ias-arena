// Checks the logic behind progress, sync, question picking, the learning path and the planner.
// Run: npm test
import * as P from '../src/lib/progress.js'
import { pushPull, parseStamp } from '../src/lib/sync.js'
import { parseImport, parseScore, mergeBank } from '../src/lib/pyq.js'
import { boardRow, topShare, accuracy } from '../src/lib/board.js'
import { TABLES } from '../src/data/facts.js'
import { PAPERS, SUBJECTS } from '../src/data/syllabus.js'
import * as B from '../src/engine/bank.js'
import * as Path from '../src/engine/path.js'
import * as Plan from '../src/engine/planner.js'

let fails = 0, checks = 0
const ok = (cond, msg) => { checks++; if (!cond) { fails++; console.log('FAIL:', msg) } }
const eq = (a, b, msg) => ok(P.same(a, b), `${msg} (got ${JSON.stringify(a)}, expected ${JSON.stringify(b)})`)
const section = (name) => console.log('·', name)

/* ---------- progress: upgrade ---------- */
section('progress: upgrade from version 1 and from bad input')
{
  const v1 = { lang: 'ta', done: { 'pre-history': true }, stats: { polity: { a: 10, c: 7 } }, mistakes: { 'pol-articles:f:0': 2 }, tests: [{ title: 'Quick', date: '2026-12-11T06:00:00.000Z', score: 2.67, max: 40, correct: 6, wrong: 14, skipped: 0 }], mains: { 'gs1-q1': { text: 'abc', score: 3 } }, pyq: { '2024-gs1': '96.66', '2023-gs1': '' }, read: { 'pol-01': true }, daily: { '2026-12-11': { news: true } }, planStart: '2026-12-11', examDate: '2028-05-28', optional: 'History', updated: 5 }
  const u = P.upgrade(v1)
  ok(u.v === 2 && u.lang === 'ta' && u.optional === 'History', 'settings carried over')
  ok(P.isOn(u.done['pre-history']) && P.isOn(u.read['pol-01']) && P.isOn(u.daily['2026-12-11'].news), 'ticks carried over')
  eq(P.statsOf(u).polity, { a: 10, c: 7 }, 'old subject totals kept')
  eq(P.mistakeIds(u), ['pol-articles:f:0'], 'old mistakes kept')
  ok(u.tests.length === 1 && u.tests[0].id && u.tests[0].score === 2.67, 'old test history kept')
  ok(u.mains['gs1-q1'].text === 'abc' && u.mains['gs1-q1'].score === 3, 'old mains answer kept')
  ok(u.pyq['2024-gs1'].v === '96.66' && !u.pyq['2023-gs1'], 'old paper scores kept, blanks dropped')
  eq(P.upgrade(u), u, 'upgrade is stable when run twice')
  for (const bad of [null, undefined, 7, 'x', [], { done: 5, sd: 'x', tests: {}, gate: [], daily: { nope: { a: true } }, lang: 'fr', examDate: '28 May' }]) eq(P.upgrade(bad), P.blank(), `bad input ${JSON.stringify(bad)} gives a blank copy`)
}

/* ---------- progress: merge ---------- */
section('progress: merging two copies')
{
  const q = (id, subject = 'polity', topic = 'pol-articles') => ({ id, subject, topic })
  let a = P.blank(), b = P.blank()
  // ticks: the later change wins, including an un-tick
  a = P.setFlag(a, 'done', 'n1', true, 1000)
  b = P.setFlag(P.setFlag(b, 'done', 'n1', true, 900), 'done', 'n1', false, 2000)
  b = P.setFlag(b, 'done', 'n2', true, 1500)
  let m = P.merge(a, b, 5000)
  ok(!P.isOn(m.done.n1) && P.isOn(m.done.n2), 'a later un-tick beats an earlier tick; other ticks are added')
  eq(P.merge(b, a, 5000), m, 'merge gives the same result in either order')
  eq(P.merge(m, a, 5000), m, 'merging again changes nothing')
  eq(P.merge(a, a, 5000), P.upgrade(a), 'merging a copy with itself changes nothing')

  // answer counts: two devices add up, the same device never double counts
  let d1 = P.blank(), d2 = P.blank()
  for (let i = 0; i < 5; i++) d1 = P.record(d1, 'devA', q('pol-articles:f:' + i), i < 3, 100 + i)
  for (let i = 0; i < 4; i++) d2 = P.record(d2, 'devB', q('pol-articles:r:' + i), i < 1, 200 + i)
  m = P.merge(d1, d2, 5000)
  eq(P.statsOf(m).polity, { a: 9, c: 4 }, 'answers from two devices add up')
  eq(P.statsOf(m)['#pol-articles'], { a: 9, c: 4 }, 'topic counts add up too')
  eq(P.totalsOf(m), { a: 9, c: 4 }, 'totals count each answer once')
  eq(P.statsOf(P.merge(m, d1, 5000)).polity, { a: 9, c: 4 }, 'merging an old copy again does not double count')
  ok(P.mistakeIds(m).length === 2 + 3, 'mistakes from both devices are kept')

  // a mistake cleared on one device stays cleared
  let x = P.record(P.blank(), 'devA', q('t:f:1'), false, 1000)
  let y = P.record(P.upgrade(x), 'devB', q('t:f:1'), true, 2000)
  eq(P.mistakeIds(P.merge(x, y, 5000)), [], 'a mistake answered correctly later is cleared on merge')
  x = P.record(P.merge(x, y, 5000), 'devA', q('t:f:1'), false, 3000)
  eq(P.mistakeIds(P.merge(y, x, 5000)), ['t:f:1'], 'and comes back if it is answered wrong again')
  ok(!('t:f:1' in P.merge(y, y, 2000 + 61 * 86400000).mistakes), 'cleared mistakes are forgotten after 60 days')

  // reset: a copy from before the reset is dropped, in both directions
  let before = P.record(P.setFlag(P.blank(), 'done', 'n1', true, 1000), 'devA', q('t:f:2'), false, 1001)
  const after = P.resetProgress({ ...before, lang: 'ta' }, 9000)
  ok(after.lang === 'ta' && P.isEmpty(after) && after.epoch === 9000, 'reset clears progress and keeps the language')
  eq(P.merge(before, after, 9999), P.upgrade(after), 'reset wins over an old account copy')
  eq(P.merge(after, before, 9999), P.upgrade(after), 'reset wins over an old device copy')
  ok(P.resetProgress(after, 5).epoch === 9001, 'a second reset always gets a later mark')

  // settings
  let s1 = P.setSetting(P.blank(), 'examDate', '2028-06-04', 1000)
  let s2 = P.setSetting(P.blank(), 'examDate', '2028-05-21', 2000)
  ok(P.merge(s1, s2).examDate === '2028-05-21' && P.merge(s2, s1).examDate === '2028-05-21', 'the later setting wins')
  ok(P.merge({ ...P.blank(), planStart: '2026-12-15' }, { ...P.blank(), planStart: '2026-12-11' }).planStart === '2026-12-11', 'an automatic plan start keeps the earlier date')
  ok(P.merge(P.setSetting(P.blank(), 'planStart', '2027-01-01', 500), { ...P.blank(), planStart: '2026-12-11' }).planStart === '2027-01-01', 'a plan start set by hand beats an automatic one')

  // mains and paper scores: the later save wins
  ok(P.merge(P.saveMains(P.blank(), 'q', { text: 'old' }, 100), P.saveMains(P.blank(), 'q', { text: 'new' }, 200)).mains.q.text === 'new', 'later mains save wins')
  ok(P.merge(P.setPyq(P.blank(), 'k', '100', 300), P.setPyq(P.blank(), 'k', '90', 200)).pyq.k.v === '100', 'later score wins')

  // tests: union, newest first, no duplicates
  const t1 = P.addTest(P.blank(), { id: '1', title: ['A', 'அ'], date: '2026-12-01T00:00:00Z', score: 1, max: 2, correct: 1, wrong: 0, skipped: 1 })
  const t2 = P.addTest(P.blank(), { id: '2', title: 'B', date: '2026-12-02T00:00:00Z', score: 1, max: 2, correct: 1, wrong: 0, skipped: 1 })
  eq(P.merge(t1, P.merge(t1, t2)).tests.map((t) => t.id), ['2', '1'], 'test history is joined without duplicates')

  // topic tests
  let g1 = P.gateResult(P.blank(), 'L:x', { pct: 60, wrong: ['a#1'], pass: 80 }, 100)
  ok(g1.gate['L:x'].w === 1 && !g1.gate['L:x'].p, 'a failed topic test asks for practice')
  ok(P.gatePractised(g1, 'L:x', 150).gate['L:x'].w === 0, 'finishing the practice clears that')
  let g2 = P.gateResult(P.blank(), 'L:x', { pct: 90, wrong: [], pass: 80 }, 200)
  m = P.merge(g1, g2)
  ok(m.gate['L:x'].p === 200 && m.gate['L:x'].b === 90 && m.gate['L:x'].w === 0, 'a pass on any device counts, best score kept')
  ok(P.gateResult(m, 'L:x', { pct: 40, wrong: ['a#2'], pass: 80 }, 300).gate['L:x'].p === 200, 'a later fail does not undo a pass')
  eq(P.summaryOf(m), { answered: 0, correct: 0, mastered: 1, points: 10, pages: 0 }, 'rank points: 10 for each topic passed')

  // guest progress copied into an account adds to it
  let acct = P.blank(), guest = P.blank()
  for (let i = 0; i < 3; i++) acct = P.record(acct, 'dev', q('a:f:' + i), true, 10 + i)
  for (let i = 0; i < 2; i++) guest = P.record(guest, 'dev', q('b:f:' + i), true, 20 + i)
  eq(P.totalsOf(P.adoptGuest(acct, guest, 99)), { a: 5, c: 5 }, 'guest answers are added to the account, same device or not')
  ok(P.isEmpty(P.blank()) && !P.isEmpty(acct), 'isEmpty')
}

section('progress: many devices changing things at random still end up identical')
{
  let seed = 42
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n }
  for (let run = 0; run < 30; run++) {
    const devs = [0, 1, 2].map(() => P.blank())
    let cloud = null, clock = 1000, answers = 0, correct = 0, readSecs = 0
    const truth = {}, pagesRead = {}
    for (let step = 0; step < 120; step++) {
      const d = rnd(3)
      clock += 1 + rnd(50)
      const r = rnd(12)
      if (r >= 10) { // reading: open a book, spend time, read a page
        const id = 'book' + rnd(3), pg = 1 + rnd(40), sec = rnd(90)
        devs[d] = P.openBook(devs[d], id, { name: 'Book ' + id, pages: 40, page: pg }, clock)
        devs[d] = P.addReading(devs[d], 'dev' + d, id, { page: pg, seconds: sec, seen: rnd(2) ? [pg] : [] }, clock)
        readSecs += sec; if (P.maskHas(devs[d].books[id].s, pg)) (pagesRead[id] = pagesRead[id] || new Set()).add(pg)
      } else
      if (r < 4) { const okAns = rnd(2) === 1; devs[d] = P.record(devs[d], 'dev' + d, { id: 'q' + rnd(6), subject: 'polity', topic: 't' }, okAns, clock); answers++; if (okAns) correct++ }
      else if (r < 7) { const k = 'n' + rnd(5); const on = !P.isOn(devs[d].done[k]); devs[d] = P.setFlag(devs[d], 'done', k, on, clock); truth[k] = { on, t: Math.abs(devs[d].done[k]) } }
      else { cloud = P.merge(cloud, devs[d], clock); devs[d] = P.merge(cloud, devs[d], clock) } // a sync
    }
    for (let round = 0; round < 2; round++) for (let d = 0; d < 3; d++) { cloud = P.merge(cloud, devs[d], clock); devs[d] = P.merge(cloud, devs[d], clock) }
    ok(P.same(devs[0], devs[1]) && P.same(devs[1], devs[2]) && P.same(devs[0], cloud), `run ${run}: all copies identical after syncing`)
    eq(P.totalsOf(cloud), { a: answers, c: correct }, `run ${run}: every answer counted exactly once`)
    ok(Object.keys(truth).every((k) => P.isOn(cloud.done[k]) === truth[k].on), `run ${run}: every tick ends as its last change left it`)
    const rt = P.readingTotals(cloud)
    ok(rt.seconds === readSecs && rt.pages === Object.values(pagesRead).reduce((n, set) => n + set.size, 0), `run ${run}: reading time and pages read are each counted exactly once (${rt.seconds}s, ${rt.pages} pages)`)
    ok(Object.keys(pagesRead).every((id) => [...pagesRead[id]].every((pg) => P.maskHas(cloud.books[id].s, pg)) && P.bookStats(cloud, id).read === pagesRead[id].size), `run ${run}: no page read on any device is lost`)
  }
}

/* ---------- sync: the save cannot overwrite another device ---------- */
section('sync: read, merge, write with a check')
{
  class FakeDb {
    constructor() { this.rows = new Map(); this.onBeforeUpdate = null; this.failNext = null; this.casWorks = true }
    from() {
      const db = this
      const st = { op: 'select', filters: {}, body: null }
      const api = {
        select() { if (st.op === 'update') st.returning = true; return api },
        insert(body) { st.op = 'insert'; st.body = body; return api },
        update(body) { st.op = 'update'; st.body = body; return api },
        eq(k, v) { st.filters[k] = v; return api },
        maybeSingle() { st.single = true; return api },
        then(res, rej) { return Promise.resolve().then(() => db.run(st)).then(res, rej) },
      }
      return api
    }
    run(st) {
      if (this.failNext) { const e = this.failNext; this.failNext = null; return { data: null, error: e } }
      const id = st.filters.user_id ?? st.body?.user_id
      if (st.op === 'select') return { data: this.rows.has(id) ? structuredClone(this.rows.get(id)) : null, error: null }
      if (st.op === 'insert') {
        if (this.rows.has(id)) return { error: { code: '23505', message: 'duplicate key' } }
        this.rows.set(id, { data: structuredClone(st.body.data), updated_at: st.body.updated_at })
        return { error: null }
      }
      if (this.onBeforeUpdate) { const f = this.onBeforeUpdate; this.onBeforeUpdate = null; f() }
      const row = this.rows.get(id)
      if (!row) return { data: [], error: null }
      if ('updated_at' in st.filters && (!this.casWorks || parseStamp(st.filters.updated_at) !== parseStamp(row.updated_at))) return { data: [], error: null }
      this.rows.set(id, { data: structuredClone(st.body.data), updated_at: st.body.updated_at })
      return { data: [{ user_id: id }], error: null }
    }
  }
  const q = (id) => ({ id, subject: 'polity', topic: 't' })
  const db = new FakeDb()
  let A = P.record(P.blank(), 'A', q('q1'), true, 100)
  let r = await pushPull(db, 'u1', A)
  ok(r.wrote && db.rows.get('u1').data.sd.A.polity.a === 1, 'first save creates the row')
  r = await pushPull(db, 'u1', A)
  ok(!r.wrote, 'nothing is written when nothing changed')

  // device B saves while device A is between its read and its write
  let Bd = P.record(P.blank(), 'B', q('q2'), false, 200)
  A = P.record(A, 'A', q('q3'), true, 300)
  db.onBeforeUpdate = () => { const row = db.rows.get('u1'); db.rows.set('u1', { data: P.merge(row.data, Bd), updated_at: new Date(parseStamp(row.updated_at) + 5).toISOString() }) }
  r = await pushPull(db, 'u1', A)
  const saved = db.rows.get('u1').data
  eq(P.totalsOf(saved), { a: 3, c: 2 }, 'a save that collides with another device keeps both sets of answers')
  eq(P.totalsOf(r.data), { a: 3, c: 2 }, 'and the browser gets the merged copy back')

  // two devices creating the row at the same moment
  const db2 = new FakeDb()
  const origRun = db2.run.bind(db2)
  let first = true
  db2.run = (st) => { if (st.op === 'insert' && first) { first = false; db2.rows.set('u2', { data: P.upgrade(Bd), updated_at: new Date(50).toISOString() }) } return origRun(st) }
  r = await pushPull(db2, 'u2', A)
  eq(P.totalsOf(db2.rows.get('u2').data), { a: 3, c: 2 }, 'two devices creating the row at once keep both')

  // if the check can never succeed, saving still works (as a fresh merge)
  const db3 = new FakeDb(); db3.casWorks = false
  await pushPull(db3, 'u3', A)
  r = await pushPull(db3, 'u3', P.record(A, 'A', q('q9'), true, 900))
  ok(r.wrote && P.totalsOf(db3.rows.get('u3').data).a === 3, 'saving still works if the write check is unusable')

  // errors are reported, not swallowed
  const db4 = new FakeDb(); db4.failNext = { message: 'TypeError: Failed to fetch' }
  let err = null
  try { await pushPull(db4, 'u4', A) } catch (e) { err = e }
  ok(err && err.kind === 'offline', 'a network failure is reported as offline')
  db4.failNext = { code: 'PGRST205', message: "Could not find the table 'public.ias_progress' in the schema cache" }
  err = null
  try { await pushPull(db4, 'u4', A) } catch (e) { err = e }
  ok(err && err.kind === 'setup', 'a missing table is reported as a setup problem')
  ok(parseStamp('2026-12-11T06:44:00.123456+00:00') === Date.parse('2026-12-11T06:44:00.123Z'), 'database time with 6 decimals is read correctly')
}

/* ---------- previous papers ---------- */
section('previous papers: import and score checks')
{
  const good = { year: 2024, paper: 'gs1', q: 'Q?', options: ['a', 'b', 'c', 'd'], answer: 'B' }
  let r = parseImport(JSON.stringify([good, { ...good, answer: null }, { ...good, answer: 2 }, { ...good, answer: 'E' }, { ...good, options: ['a', 'b', 'c'] }, { ...good, year: 'x' }, { ...good, q: '' }, 'text', { ...good, paper: 'mains' }, { ...good, answer: '(c)', q: ['E', 'த'] }]))
  ok(r.ok && r.questions.length === 2, 'only complete rows are accepted')
  eq(r.skipped.map((s) => s.reason), ['answer', 'answer', 'answer', 'options', 'year', 'question', 'object', 'paper'], 'each skipped row has its reason')
  ok(r.questions[0].answer === 1 && r.questions[1].answer === 2 && r.questions[1].q.ta === 'த', 'answers A-D and two-language text are read')
  ok(r.questions[0].id !== r.questions[1].id, 'question ids are unique')
  eq(parseImport('{"a":1}'), { ok: false, error: 'list' }, 'a file that is not a list is refused with a clear reason')
  ok(parseImport('nope').error === 'json' && parseImport('[]').error === 'empty', 'bad JSON and empty lists are refused')
  const bank = mergeBank([{ year: 2024, paper: 'gs1', id: 'old' }, { year: 2023, paper: 'gs1', id: 'keep' }], r.questions)
  ok(bank.length === 3 && !bank.some((b) => b.id === 'old'), 'importing a paper again replaces the earlier copy')
  for (const v of ['999', '201', '-67', 'abc', '1e2', '12.345', '--5']) ok(!parseScore(v).ok, `score ${v} is refused`)
  for (const [v, out] of [['96.66', '96.66'], ['200', '200'], ['-66.67', '-66.67'], ['0', '0'], ['', ''], [' 120 ', '120']]) ok(parseScore(v).ok && parseScore(v).value === out, `score "${v}" is accepted`)
}

/* ---------- reading room ---------- */
section('reading room: pages read, time and the page last open')
{
  let m = ''
  for (const pg of [1, 4, 5, 37, 400]) m = P.maskAdd(m, pg)
  ok([1, 4, 5, 37, 400].every((pg) => P.maskHas(m, pg)) && ![2, 3, 6, 36, 38, 399, 401].some((pg) => P.maskHas(m, pg)) && P.maskCount(m) === 5, 'pages are marked one by one')
  ok(P.maskAdd(m, 37) === m && P.maskOr(m, m) === m && P.maskOr(m, '') === m && P.maskOr('', '') === '', 'marking twice or joining with nothing changes nothing')
  ok(P.maskCount(P.maskOr(P.maskAdd('', 2), P.maskAdd('', 9))) === 2 && P.maskOr(P.maskAdd('', 2), P.maskAdd('', 9)) === P.maskOr(P.maskAdd('', 9), P.maskAdd('', 2)), 'joining two copies keeps the pages of both')
  let s = P.openBook(P.blank(), 'abc', { name: 'Class 11 Polity ch 1.pdf', pages: 30 }, 100)
  eq(P.bookStats(s, 'abc'), { name: 'Class 11 Polity ch 1.pdf', pages: 30, at: 1, read: 0, seconds: 0, t: 100 }, 'a new book starts at page 1 with nothing read')
  ok(P.openBook(s, 'abc', { name: 'Class 11 Polity ch 1.pdf', pages: 30 }, 200) === s, 'opening it again changes nothing')
  s = P.addReading(s, 'd1', 'abc', { page: 3, seconds: 95, seen: [1, 2, 3, 99, 0] }, 300)
  eq([P.bookStats(s, 'abc').at, P.bookStats(s, 'abc').read, P.bookStats(s, 'abc').seconds], [3, 3, 95], 'reading records the page, the pages read (only real pages) and the time')
  ok(P.addReading(s, 'd1', 'abc', { page: 3, seconds: 0, seen: [2] }, 400) === s && P.addReading(s, 'd1', 'nope', { page: 1, seconds: 50, seen: [1] }, 400) === s, 'nothing new, or an unknown book, changes nothing')
  const other = P.addReading(P.openBook(P.blank(), 'abc', { name: 'Class 11 Polity ch 1.pdf', pages: 30, page: 20 }, 350), 'd2', 'abc', { page: 21, seconds: 40, seen: [20, 21, 3] }, 500)
  const both = P.merge(s, other), rev = P.merge(other, s)
  ok(P.same(both, rev), 'two devices merge the same way in either order')
  eq([P.bookStats(both, 'abc').at, P.bookStats(both, 'abc').read, P.bookStats(both, 'abc').seconds], [21, 5, 135], 'the later page is kept, pages read are joined, time is added')
  eq(P.readingTotals(both), { books: 1, pages: 5, seconds: 135 }, 'totals over all books')
  ok(P.summaryOf(both).pages === 5 && !P.isEmpty(both) && P.isEmpty(P.resetProgress(both, 900)) && P.readingTotals(P.merge(P.resetProgress(both, 900), both)).pages === 0, 'reading shows in the summary and is cleared by a reset on every device')
  const up = P.upgrade({ books: { ok: { n: 'A', p: 10, at: 99, s: 'ffff', t: 5 }, bad1: { p: 0 }, bad2: 'x', ['x'.repeat(90)]: { p: 5 } }, bt: { d: { ok: 12.9, no: -4 }, e: 'x' } })
  eq(up.books, { ok: { n: 'A', p: 10, at: 10, s: 'fff', t: 5 } }, 'a damaged reading record is cleaned: page within the book, no pages beyond its end')
  eq(up.bt, { d: { ok: 12 } }, 'and so is the time record')
  const adopted = P.adoptGuest(P.blank(), both, 1000)
  eq(P.readingTotals(adopted), { books: 1, pages: 5, seconds: 135 }, 'reading done before signing in can be copied into the account')
  eq(P.readingTotals(P.adoptGuest(adopted, both, 2000)).seconds, 270, 'copied time is added to what the account has (it comes from a different sitting)')
}

/* ---------- question picking ---------- */
section('questions: no fact twice in a test, honest counts')
{
  const pools = [...Object.keys(SUBJECTS).filter((k) => !['csat', 'pyq'].includes(k)).map((k) => ({ name: k, pool: { subjects: [k] } })), { name: 'prelims', pool: { subjects: B.PRELIMS_SUBJECTS } }, ...TABLES.map((t) => ({ name: t.id, pool: { tables: [t.id] } }))]
  for (const { name, pool } of pools) {
    const size = B.poolSize(pool)
    for (const n of [10, 15, 25, 50, 100]) {
      for (let s = 0; s < 6; s++) {
        const ids = B.pickTest(pool, n, 's' + s)
        const facts = ids.flatMap(B.factsOf)
        ok(ids.length === Math.min(n, size.facts), `${name}: test of ${n} gives ${Math.min(n, size.facts)} questions (got ${ids.length})`)
        ok(new Set(facts).size === facts.length, `${name}: test of ${n} repeats a fact`)
        ok(ids.every((id) => B.safeBuild(id)), `${name}: every test question builds`)
        const pr = B.pickPractice(pool, n, 's' + s)
        ok(pr.length === Math.min(n, size.questions) && new Set(pr).size === pr.length, `${name}: practice of ${n} gives ${Math.min(n, size.questions)} different questions`)
        const firstRound = pr.slice(0, Math.min(pr.length, size.facts)).map((id) => B.factsOf(id)[0])
        ok(new Set(firstRound).size === firstRound.length, `${name}: practice asks every fact once before repeating any`)
        for (let i = 1; i < pr.length; i++) ok(B.factsOf(pr[i])[0] !== B.factsOf(pr[i - 1])[0], `${name}: practice asks the same fact twice in a row`)
      }
    }
  }
  ok(B.poolSize({ subjects: ['ethics'] }).facts === 7 && B.poolSize({ subjects: ['ethics'] }).questions === 28, 'ethics has 7 facts and 28 questions (4 forms each), and the site says so')
  // "how many are correct" questions: the answer matches the statements, and all four answers turn up about equally
  {
    const seen = [0, 0, 0, 0]
    for (const t of TABLES) t.rows.forEach((row, i) => {
      const id = `${t.id}:h:${i}`
      const q = B.buildQuestion(id)
      const lines = q.explain.en.split('\n')
      const right = lines.filter((x) => / is correct\./.test(x)).length
      ok(lines.length === 3 && q.answer === (right === 0 ? 3 : right - 1), `${id}: the answer counts the correct statements`)
      const facts = B.factsOf(id)
      ok(facts.length === 3 && new Set(facts).size === 3, `${id}: uses three different facts`)
      facts.forEach((f, k) => { const p = t.rows[Number(f.split('#')[1])]; ok(lines[k].includes(String(p[2])), `${id}: statement ${k + 1} is about the fact that factsOf reports`) })
      ok(q.q.ta.includes('எத்தனை') && q.options.length === 4, `${id}: has both languages and four options`)
      seen[q.answer]++
    })
    const total = seen.reduce((a, b) => a + b, 0)
    ok(seen.every((n) => n > total * 0.17 && n < total * 0.33), `"how many" answers are spread evenly (${seen.join(', ')})`)
  }
  // a big test mixes the forms, and still never uses a fact twice
  {
    const ids = B.pickTest({ subjects: B.PRELIMS_SUBJECTS }, 100, 'mix')
    const kinds = ids.map((id) => id.split(':')[1])
    ok(kinds.filter((k) => k === 'h').length >= 5 && kinds.filter((k) => k === 's').length >= 5 && kinds.filter((k) => k === 'f' || k === 'r').length >= 50, `a 100-question mock mixes direct, two-statement and "how many" questions (${['f', 'r', 's', 'h'].map((k) => k + ':' + kinds.filter((x) => x === k).length).join(' ')})`)
  }
  // statement questions really use the partner fact that factsOf reports
  for (const t of TABLES) t.rows.forEach((row, i) => { const id = `${t.id}:s:${i}`; const q = B.buildQuestion(id); const p = Number(B.factsOf(id)[1].split('#')[1]); ok(q.q.en.includes(t.rows[p][0]) || q.q.en.includes(String(t.rows[p][2])), `${id}: partner fact is in the question`) })
  ok(B.safeBuild('nope:f:0') === null && B.safeBuild('pol-articles:f:999') === null && B.safeBuild('csat:nope:1') === null, 'unknown question ids are skipped, not a crash')
  const rem = B.remedialIds(['pol-writs#1', 'pol-writs#3'], ['pol-writs', 'pol-cases'], 'x')
  ok(rem.length >= 10 && rem.length <= 15 && rem.filter((id) => B.factsOf(id)[0] === 'pol-writs#1').length === 2 && rem.every(B.safeBuild), 'weak-area practice asks each missed fact two ways and adds the rest of the topic')
  ok(B.remedialIds(['csat:pct'], null, 'x').every((id) => id.startsWith('csat:pct:')), 'CSAT weak-area practice uses the question types that were missed')
  // a bad fail: many facts missed. Every one of them must be practised, none more than twice.
  for (const t of TABLES) {
    const missed = t.rows.map((_, i) => `${t.id}#${i}`).slice(0, 12)
    const ids = B.remedialIds(missed, [t.id], 'bad' + t.id)
    const firsts = ids.map((id) => B.factsOf(id)[0])
    ok(missed.every((f) => firsts.includes(f)) && missed.every((f) => firsts.filter((x) => x === f).length <= 2) && ids.length <= 15 && new Set(ids).size === ids.length, `${t.id}: after a bad fail every missed fact is practised`)
  }
  { const many = TABLES.flatMap((t) => t.rows.map((_, i) => `${t.id}#${i}`)).slice(0, 40); const ids = B.remedialIds(many, null, 'm', 30); ok(ids.length === 30 && new Set(ids.map((id) => B.factsOf(id)[0])).size === 30, 'after a big mock the practice takes 30 different missed facts') }
  const qs = ['pol-writs:f:0', 'pol-writs:f:1', 'pol-writs:f:2', 'pol-cases:f:0'].map(B.buildQuestion)
  const g = B.grade(qs, { 0: qs[0].answer, 1: (qs[1].answer + 1) % 4, 3: qs[3].answer }, { right: 2, wrong: 2 / 3 })
  eq([g.result.correct, g.result.wrong, g.result.skipped, g.result.score, g.result.max, g.result.pct], [2, 1, 1, 3.33, 8, 50], 'marking with negative marks')
  eq(g.result.weak, ['pol-writs#1', 'pol-writs#2'], 'wrong and blank answers are listed as weak facts')
  ok(g.records.length === 3, 'blank answers are not counted as attempts')
}

/* ---------- learning path ---------- */
section('learning path: the next topic opens only after a pass')
{
  const pre = PAPERS.find((p) => p.id === 'pre1')
  let s = P.blank()
  let path = Path.paperPath(s, pre)
  ok(path[0].node.id === 'pre-polity' && path[0].open && !path[0].complete && path[1].open === false && path[1].lockedBy.nid === 'pre-polity', 'at the start only the first topic (Polity) is open')
  const pol = path[0]
  ok(pol.mode === 'lessons' && pol.lessons.length === 15 && pol.lessons[0].open && !pol.lessons[1].open, 'polity opens lesson by lesson')
  ok(Path.nextUp(s).lesson.id === 'pol-01', 'the first thing to do is the first polity lesson')
  for (const it of pol.lessons) { const ids = Path.gateTestIds(it.gate, 7); ok(ids.length >= 5 && ids.length <= 10 && new Set(ids.flatMap(B.factsOf)).size === ids.flatMap(B.factsOf).length, `lesson ${it.c.id} has a fair test (${ids.length} questions)`) }
  const g1 = pol.lessons[0].gate
  s = P.gateResult(s, g1.key, { pct: 60, wrong: [], pass: Path.PASS }, 1)
  ok(!Path.paperPath(s, pre)[0].lessons[1].open && Path.needsPractice(s.gate[g1.key]), 'a fail keeps the next lesson locked and asks for practice')
  s = P.gateResult(P.gatePractised(s, g1.key, 2), g1.key, { pct: 80, wrong: [], pass: Path.PASS }, 3)
  path = Path.paperPath(s, pre)
  ok(path[0].lessons[0].passed && path[0].lessons[1].open && !path[0].lessons[2].open && !path[1].open, 'a pass opens exactly the next lesson')
  ok(Path.nextUp(s).lesson.id === 'pol-02', 'and the next thing to do moves on')
  for (const it of pol.lessons) s = P.gateResult(s, it.gate.key, { pct: 90, wrong: [], pass: Path.PASS }, 10)
  path = Path.paperPath(s, pre)
  ok(path[0].complete && path[1].open && !path[2].open, 'passing every lesson finishes the topic and opens exactly the next topic')
  ok(Path.paperPath(s, PAPERS.find((p) => p.id === 'gs2'))[0].complete, 'the same lessons count where they appear again in Mains')
  const histGate = path[1].gate
  ok(histGate && histGate.key === 'N:pre-history' && Path.gateTestIds(histGate, 1).length === 15, 'history has a 15-question topic test')
  s = P.gateResult(s, histGate.key, { pct: 79, wrong: [], pass: Path.PASS }, 20)
  ok(!Path.paperPath(s, pre)[2].open && Path.needsPractice(s.gate[histGate.key]), '79% is not a pass: the next topic stays locked')
  s = P.gateResult(P.gatePractised(s, histGate.key, 21), histGate.key, { pct: 80, wrong: [], pass: Path.PASS }, 22)
  path = Path.paperPath(s, pre)
  ok(path[1].complete && path[2].open && !path[3].open, '80% is a pass and opens exactly the next topic')
  const csat = Path.paperPath(P.blank(), PAPERS.find((p) => p.id === 'csat'))
  ok(csat[0].mode === 'manual' && csat[1].mode === 'test' && csat[1].gate.gens.length === 3, 'topics without questions use a tick; CSAT topics use generated tests')
  const all = PAPERS.flatMap((p) => Path.paperPath(P.blank(), p))
  for (const st of all) for (const g of st.lessons ? st.lessons.map((x) => x.gate) : st.gate ? [st.gate] : []) ok(Path.findGate(g.key)?.gate.key === g.key, `test ${g.key} can be found again`)
  ok(Path.gateCount() === P.masteredCount(all.reduce((acc, st) => (st.lessons ? st.lessons.map((x) => x.gate) : st.gate ? [st.gate] : []).reduce((a2, g) => P.gateResult(a2, g.key, { pct: 100, wrong: [], pass: 80 }, 1), acc), P.blank())), 'count of topic tests matches')
  ok(Path.syllabusProgress(P.blank()).done === 0 && Path.syllabusProgress(P.blank()).total === all.length, 'syllabus progress counts topics')
}

/* ---------- planner ---------- */
section('planner: every day is different, dates are fixed')
{
  const plan = Plan.makePlan('2026-12-11', '2028-05-28', 'History')
  ok(plan.total === 534 && plan.studyDays === 373, 'default plan is 534 days with 373 study days')
  let prevStudy = '', sameRuns = 0, studied = new Set(), gates = new Set(), rereads = {}
  for (let n = 0; n < plan.total; n++) {
    const tasks = Plan.tasksFor(plan, n)
    ok(tasks.length >= 4 && tasks.length <= 12, `day ${n}: ${tasks.length} tasks`)
    ok(new Set(tasks.map((t) => t.key)).size === tasks.length, `day ${n}: task keys are unique`)
    const sig = tasks.filter((t) => t.kind === 'study' || t.kind === 'revise').map((t) => t.key + '|' + t.t[0] + '|' + (t.sub ? t.sub[0] : '')).join(';')
    if (sig === prevStudy) sameRuns++
    prevStudy = sig
    tasks.filter((t) => t.kind === 'study').forEach((t) => studied.add(t.unit.id))
    tasks.filter((t) => t.kind === 'gate').forEach((t) => gates.add(t.gate))
    tasks.filter((t) => t.kind === 'reread').forEach((t) => { rereads[t.unit.id] = (rereads[t.unit.id] || 0) + 1 })
    ok(tasks.filter((t) => ['gate', 'quiz', 'test', 'recall'].includes(t.kind)).length >= 1, `day ${n}: has a test or self-test`)
  }
  ok(sameRuns === 0, `no two days in a row show the same study task (found ${sameRuns})`)
  ok(studied.size === plan.units.length, 'every unit is scheduled')
  const unitGates = plan.units.filter((u) => u.gate).map((u) => u.gate)
  ok(unitGates.every((g) => gates.has(g) && Path.findGate(g)), 'every topic test falls due on some day and exists')
  ok(Object.values(rereads).every((c) => c <= 3) && Object.keys(rereads).length > plan.units.length * 0.9, 're-reads are scheduled once per interval')
  const d0 = Plan.tasksFor(plan, 0), d1 = Plan.tasksFor(plan, 1), d2 = Plan.tasksFor(plan, 2)
  const st = (ts) => ts.find((t) => t.kind === 'study')
  ok(st(d0).unit.id === st(d1).unit.id && st(d0).sub[0] !== st(d1).sub[0], 'days inside one unit have different jobs')
  ok(Plan.tasksFor(plan, -1).length === 0 && Plan.tasksFor(plan, plan.total).length === 0, 'no tasks outside the plan')
  // phases do not move with today
  const p1 = Plan.phasesOf(plan, 0), p2 = Plan.phasesOf(plan, 300)
  eq(p1.map((p) => [p.from, p.to]), p2.map((p) => [p.from, p.to]), 'phase dates do not depend on today')
  ok(p1[0].from === '2026-12-11' && p1[3].to === '2028-05-27' && p1[0].current && p2[0].current === false && p2.filter((p) => p.current).length === 1, 'phases start at the plan start and end the day before the exam')
  for (let i = 1; i < 4; i++) ok(Plan.addDays(p1[i - 1].to, 1) === p1[i].from, `phase ${i + 1} starts the day after phase ${i} ends`)
  // short and odd plans do not break
  for (const [a, b] of [['2028-05-01', '2028-05-28'], ['2028-05-27', '2028-05-28'], ['2028-05-28', '2028-05-28'], ['2028-06-01', '2028-05-28'], ['2020-01-01', '2028-05-28']]) {
    const pl = Plan.makePlan(a, b, '')
    let seen = new Set()
    for (let n = 0; n < pl.total; n++) Plan.tasksFor(pl, n).filter((t) => t.kind === 'study').forEach((t) => seen.add(t.unit.id))
    ok(pl.total === Math.max(0, Plan.dayDiff(a, b)) && (pl.studyDays === 0 || seen.size === pl.units.length), `plan ${a} to ${b} covers every unit`)
  }
  ok(Plan.addDays('2026-12-31', 1) === '2027-01-01' && Plan.dayDiff('2026-12-11', '2028-05-28') === 534, 'date arithmetic')
}

/* ---------- rank board ---------- */
section('rank board')
{
  eq(boardRow('abcd1234-0000', '  Bujji  ', { points: 12, answered: 10, correct: 2, mastered: 1, pages: 40 }), { user_id: 'abcd1234-0000', name: 'Bujji', points: 12, answered: 10, correct: 2, mastered: 1, pages: 40 }, 'board row')
  ok(boardRow('abcd1234-0000', 'X Y', { points: 1, answered: 1, correct: 1, mastered: 0 }).pages === 0, 'pages read defaults to 0')
  ok(boardRow('abcd1234-0000', '', { points: 0, answered: 0, correct: 0, mastered: 0 }).name === 'Aspirant ABCD', 'a name is made up when none is set; the email is never used')
  ok(topShare(1, 12) === 9 && topShare(12, 12) === 100 && accuracy({ answered: 10, correct: 7 }) === 70, 'rank share and accuracy')
}

console.log(`${checks} checks, ${fails} failed`)
process.exit(fails ? 1 : 0)
