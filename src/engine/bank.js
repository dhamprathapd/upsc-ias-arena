// Builds MCQs from the fact tables and picks sets of questions.
// A question id fully describes the question, so the same id always rebuilds the same question:
//   <table>:f:<row>  direct question      <table>:r:<row>  reverse question
//   <table>:s:<row>  UPSC-style two-statement question (uses a second fact from the same table)
//   <table>:h:<row>  "How many of the statements given above are correct?" (uses three facts; a form used in recent Prelims papers)
//   csat:<generator>:<seed>
// A "fact" is one table row, written <table>#<row>.
import { TABLES } from '../data/facts.js'
import { rng, ri, shuffle } from './rng.js'
import { buildCsat, GEN_NAMES } from './csat.js'

const byId = Object.fromEntries(TABLES.map((t) => [t.id, t]))
export const tableById = (id) => byId[id]
const row = (x) => ({ k: { en: x[0], ta: x[1] }, v: { en: x[2], ta: x[3] ?? x[2] } })
const fill = (tpl, k, v) => ({
  en: tpl[0].replace('{k}', k.en).replace('{v}', v.en),
  ta: tpl[1].replace('{k}', k.ta).replace('{v}', v.ta),
})

const STMT_OPTS = [
  { en: '1 only', ta: '1 மட்டும்' },
  { en: '2 only', ta: '2 மட்டும்' },
  { en: 'Both 1 and 2', ta: '1 மற்றும் 2 இரண்டும்' },
  { en: 'Neither 1 nor 2', ta: '1-உம் அல்ல, 2-உம் அல்ல' },
]

const HOW_OPTS = [
  { en: 'Only one', ta: 'ஒன்று மட்டும்' },
  { en: 'Only two', ta: 'இரண்டு மட்டும்' },
  { en: 'All the three', ta: 'மூன்றும்' },
  { en: 'None', ta: 'எதுவுமில்லை' },
]

// the second fact used by the two-statement question about row i (first random draw for that id)
export const partnerIndex = (id, i, n) => (i + 1 + ri(rng(id), 0, n - 2)) % n
// the two other facts used by the "how many" question about row i (first two random draws for that id)
const two = (r, i, n) => { const a = ri(r, 1, n - 1); let b = ri(r, 1, n - 2); if (b >= a) b++; return [(i + a) % n, (i + b) % n] }
export const trioIndex = (id, i, n) => two(rng(id), i, n)

// which forms a table's facts can be asked in
export const kindsOf = (t) => ['f', ...(t.rev === false ? [] : ['r']), 's', ...(t.rows.length >= 4 ? ['h'] : [])]

export function buildQuestion(id) {
  const [tid, kind, n] = id.split(':')
  const r = rng(id)
  if (tid === 'csat') return { ...buildCsat(kind, r, id), fact: 'csat:' + kind }
  const t = byId[tid]
  const rows = t.rows.map(row)
  const i = Number(n)
  const me = rows[i]
  const base = { id, subject: t.subject, topic: tid, fact: `${tid}#${i}` }
  const fact = fill(t.st, me.k, me.v)

  if (kind === 'f' || kind === 'r') {
    const side = kind === 'f' ? 'v' : 'k'
    const seen = new Set([me[side].en])
    const wrong = []
    for (const o of shuffle(r, rows)) {
      if (wrong.length === 3) break
      if (!seen.has(o[side].en)) { seen.add(o[side].en); wrong.push(o[side]) }
    }
    const options = shuffle(r, [me[side], ...wrong])
    return { ...base, q: fill(kind === 'f' ? t.qf : t.qr, me.k, me.v), options, answer: options.indexOf(me[side]), explain: fact }
  }

  // statement questions: each fact is shown correctly or with a value swapped in from another row
  const shown = new Set() // wrong values already used in this question, so two statements do not get the same one
  const state = (x, truth) => {
    if (truth) return { truth, text: fill(t.st, x.k, x.v), fact: fill(t.st, x.k, x.v) }
    const others = shuffle(r, rows).filter((o) => o.v.en !== x.v.en)
    const alt = others.find((o) => !shown.has(o.v.en)) || others[0]
    shown.add(alt.v.en)
    return { truth, text: fill(t.st, x.k, alt.v), fact: fill(t.st, x.k, x.v) }
  }
  const mark = (s, lang) => (s.truth ? (lang === 'en' ? 'correct' : 'சரி') : lang === 'en' ? 'wrong' : 'தவறு')

  if (kind === 'h') {
    const trio = [me, ...two(r, i, rows.length).map((p) => rows[p])]
    const count = ri(r, 0, 3) // how many are true; drawn first so that all four answers are equally likely
    const truths = shuffle(r, [0, 1, 2].map((k) => k < count))
    const ss = trio.map((x, k) => state(x, truths[k]))
    return {
      ...base,
      q: {
        en: `Consider the following statements:\n${ss.map((s, k) => `${k + 1}. ${s.text.en}`).join('\n')}\nHow many of the statements given above are correct?`,
        ta: `பின்வரும் கூற்றுகளைக் கவனியுங்கள்:\n${ss.map((s, k) => `${k + 1}. ${s.text.ta}`).join('\n')}\nமேற்கண்ட கூற்றுகளில் எத்தனை சரியானவை?`,
      },
      options: HOW_OPTS,
      answer: count === 0 ? 3 : count - 1,
      explain: {
        en: ss.map((s, k) => `Statement ${k + 1} is ${mark(s, 'en')}. Fact: ${s.fact.en}`).join('\n'),
        ta: ss.map((s, k) => `கூற்று ${k + 1} ${mark(s, 'ta')}. உண்மை: ${s.fact.ta}`).join('\n'),
      },
    }
  }

  const other = rows[(i + 1 + ri(r, 0, rows.length - 2)) % rows.length]
  const s1 = state(me, r() < 0.5), s2 = state(other, r() < 0.5)
  const answer = s1.truth && s2.truth ? 2 : s1.truth ? 0 : s2.truth ? 1 : 3
  return {
    ...base,
    q: {
      en: `Consider the following statements:\n1. ${s1.text.en}\n2. ${s2.text.en}\nWhich of the statements given above is/are correct?`,
      ta: `பின்வரும் கூற்றுகளைக் கவனியுங்கள்:\n1. ${s1.text.ta}\n2. ${s2.text.ta}\nமேற்கண்ட கூற்றுகளில் எது/எவை சரியானவை?`,
    },
    options: STMT_OPTS,
    answer,
    explain: {
      en: `Statement 1 is ${mark(s1, 'en')}. Fact: ${s1.fact.en}\nStatement 2 is ${mark(s2, 'en')}. Fact: ${s2.fact.en}`,
      ta: `கூற்று 1 ${mark(s1, 'ta')}. உண்மை: ${s1.fact.ta}\nகூற்று 2 ${mark(s2, 'ta')}. உண்மை: ${s2.fact.ta}`,
    },
  }
}

// null instead of an error for an id that no longer exists (for example after a table changed)
export function safeBuild(id) {
  try {
    const q = buildQuestion(id)
    return q && q.q && q.options && q.options.length === 4 && q.answer >= 0 ? q : null
  } catch { return null }
}

// every fact a question touches (a two-statement question touches two, a "how many" question three)
export function factsOf(id) {
  const [tid, kind, n] = id.split(':')
  if (tid === 'csat') return ['csat:' + kind]
  const t = byId[tid]
  const i = Number(n)
  if (t && kind === 's') return [`${tid}#${i}`, `${tid}#${partnerIndex(id, i, t.rows.length)}`]
  if (t && kind === 'h') return [`${tid}#${i}`, ...trioIndex(id, i, t.rows.length).map((p) => `${tid}#${p}`)]
  return [`${tid}#${i}`]
}

export function tableIds(t) {
  const ids = []
  t.rows.forEach((_, i) => kindsOf(t).forEach((k) => ids.push(`${t.id}:${k}:${i}`)))
  return ids
}

export const PRELIMS_SUBJECTS = ['history', 'geography', 'polity', 'economy', 'environment', 'science']
export const tablesForNode = (nodeId) => TABLES.filter((t) => t.nodes.includes(nodeId))

/* ---------- pools and pickers ---------- */

// pool = { subjects: [...] } and/or { tables: [...] }
export function factPool({ subjects, tables } = {}) {
  const out = []
  for (const t of TABLES) {
    if (subjects && !subjects.includes(t.subject)) continue
    if (tables && !tables.includes(t.id)) continue
    t.rows.forEach((_, i) => out.push({ t, i, key: `${t.id}#${i}` }))
  }
  return out
}
const variantsOf = (f) => kindsOf(f.t)

export function poolSize(pool) {
  const fs = factPool(pool)
  return { facts: fs.length, questions: fs.reduce((n, f) => n + variantsOf(f).length, 0) }
}

// For tests: at most one question per fact, so no question gives away another.
// About a third are statement questions when there are facts to spare: a two-statement question
// uses up one extra fact and a "how many" question two, so they are only added while enough facts remain.
// Returns at most min(n, number of facts) ids.
export function pickTest(pool, n, seed) {
  const r = rng('T' + seed)
  const facts = shuffle(r, factPool(pool))
  const target = Math.min(n, facts.length)
  const spare = facts.length - target
  const multi = Math.round(target / 3)
  const wantH = Math.min(Math.floor(multi / 2), Math.floor(spare / 2))
  const wantS = Math.max(0, Math.min(multi - wantH, spare - 2 * wantH))
  const used = new Set(), out = []
  const add = (f, kind, want) => {
    if (want <= 0 || used.has(f.key) || !kindsOf(f.t).includes(kind)) return 0
    const id = `${f.t.id}:${kind}:${f.i}`
    const keys = factsOf(id)
    if (keys.slice(1).some((k) => used.has(k))) return 0
    keys.forEach((k) => used.add(k))
    out.push(id)
    return 1
  }
  let left = wantH
  for (const f of facts) { if (left <= 0) break; left -= add(f, 'h', left) }
  left = wantS
  for (const f of facts) { if (left <= 0) break; left -= add(f, 's', left) }
  for (const f of facts) {
    if (out.length >= target) break
    if (used.has(f.key)) continue
    used.add(f.key)
    const kinds = f.t.rev === false ? ['f'] : ['f', 'r']
    out.push(`${f.t.id}:${kinds[Math.floor(r() * kinds.length)]}:${f.i}`)
  }
  return shuffle(r, out)
}

// For practice: every fact once before any fact is asked again in another form.
// Returns at most min(n, number of questions) ids.
export function pickPractice(pool, n, seed) {
  const r = rng('P' + seed)
  const facts = factPool(pool)
  const order = new Map(facts.map((f) => [f.key, shuffle(r, variantsOf(f))]))
  const out = []
  for (let round = 0; round < 4 && out.length < n; round++) {
    const batch = shuffle(r, facts).filter((f) => order.get(f.key)[round]).map((f) => ({ key: f.key, id: `${f.t.id}:${order.get(f.key)[round]}:${f.i}` }))
    if (out.length && batch.length > 1 && batch[0].key === out[out.length - 1].key) batch.push(batch.shift())
    out.push(...batch)
  }
  return out.slice(0, n).map((x) => x.id)
}

// Reorder so questions on the same fact are as far apart as possible.
export function spaceByFact(ids) {
  const groups = new Map()
  for (const id of ids) {
    const k = factsOf(id)[0]
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k).push(id)
  }
  const out = []
  let more = true
  while (more) {
    more = false
    for (const g of groups.values()) if (g.length) { out.push(g.shift()); more = true }
  }
  return out
}

// Practice after a test: every fact you missed is asked once, then each a second way while there is room,
// then other facts from the same tables. So a bad fail still covers everything that was missed.
export function remedialIds(weak, tables, seed, max = 15) {
  const r = rng('R' + seed)
  const out = [], seen = new Set()
  const push = (id) => { if (!seen.has(id) && out.length < max) { seen.add(id); out.push(id) } }
  const gens = [...new Set(weak.filter((k) => k.startsWith('csat:')).map((k) => k.slice(5)))].filter((g) => GEN_NAMES.includes(g))
  if (gens.length) return csatIds(Math.min(max, Math.max(10, gens.length * 4)), 'R' + seed, gens)
  const forms = []
  for (const key of weak) {
    const [tid, i] = key.split('#')
    const t = byId[tid]
    if (!t || !t.rows[i]) continue
    forms.push(shuffle(r, kindsOf(t)).slice(0, 2).map((k) => `${tid}:${k}:${i}`))
  }
  forms.forEach((f) => push(f[0]))
  forms.forEach((f) => { if (f[1]) push(f[1]) })
  const from = tables && tables.length ? tables : [...new Set(weak.map((k) => k.split('#')[0]))].filter((t) => byId[t])
  const missed = new Set(weak) // already asked two ways above: the rest of the set is for the other facts of the topic
  if (from.length) for (const id of pickPractice({ tables: from }, max * 2, seed)) if (!missed.has(factsOf(id)[0])) push(id)
  return spaceByFact(out)
}

export function csatIds(n, seed, gens = GEN_NAMES) {
  const r = rng(seed)
  return Array.from({ length: n }, (_, i) => `csat:${gens[i % gens.length]}:${Math.floor(r() * 1e9)}`)
}

/* ---------- marking ---------- */

// UPSC Prelims marking: a wrong answer costs one-third of the question's marks.
export const GS_MARKS = { right: 2, wrong: 2 / 3 } // Paper I: 100 questions, 200 marks, 120 minutes
export const CSAT_MARKS = { right: 2.5, wrong: 2.5 / 3 } // Paper II: 80 questions, 200 marks, 120 minutes
export const minutesFor = (n, csat) => Math.max(5, Math.round(n * (csat ? 1.5 : 1.2)))

// qs: built questions, ans: { index: chosen option }, marks: { right, wrong }
// weak = facts answered wrong or left blank; by = this test's score per topic
export function grade(qs, ans, marks) {
  let c = 0, w = 0
  const records = [], weak = [], by = {}
  qs.forEach((q, k) => {
    const key = q.subject === 'csat' ? 'csat:' + q.topic : q.topic
    const b = (by[key] = by[key] || { key, n: 0, c: 0 })
    b.n++
    const a = ans[k]
    if (a === undefined || a === null) { if (q.fact) weak.push(q.fact); return }
    const ok = a === q.answer
    records.push({ q, ok })
    if (ok) { c++; b.c++ } else { w++; if (q.fact) weak.push(q.fact) }
  })
  const total = qs.length
  const round2 = (x) => Math.round(x * 100) / 100
  return {
    records,
    result: {
      correct: c, wrong: w, skipped: total - c - w, total,
      score: round2(c * marks.right - w * marks.wrong), max: round2(total * marks.right),
      pct: total ? Math.round((100 * c) / total) : 0,
      weak: [...new Set(weak)], by: Object.values(by),
    },
  }
}
