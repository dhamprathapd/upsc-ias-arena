// Builds MCQs from the fact tables. A question id fully describes the question,
// so the same id always rebuilds the same question (used for "my mistakes").
//   <table>:f:<row>  direct question      <table>:r:<row>  reverse question
//   <table>:s:<row>  UPSC-style two-statement question
//   csat:<generator>:<seed>
import { TABLES } from '../data/facts.js'
import { rng, ri, shuffle } from './rng.js'
import { buildCsat, GEN_NAMES } from './csat.js'

const byId = Object.fromEntries(TABLES.map((t) => [t.id, t]))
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

export function buildQuestion(id) {
  const [tid, kind, n] = id.split(':')
  const r = rng(id)
  if (tid === 'csat') return buildCsat(kind, r, id)
  const t = byId[tid]
  const rows = t.rows.map(row)
  const i = Number(n)
  const me = rows[i]
  const base = { id, subject: t.subject, topic: tid }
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

  // statement question: two facts, each shown correctly or with a swapped value
  const other = rows[(i + 1 + ri(r, 0, rows.length - 2)) % rows.length]
  const make = (x) => {
    const truth = r() < 0.5
    if (truth) return { truth, text: fill(t.st, x.k, x.v), fact: fill(t.st, x.k, x.v) }
    const alt = shuffle(r, rows).find((o) => o.v.en !== x.v.en)
    return { truth, text: fill(t.st, x.k, alt.v), fact: fill(t.st, x.k, x.v) }
  }
  const s1 = make(me), s2 = make(other)
  const answer = s1.truth && s2.truth ? 2 : s1.truth ? 0 : s2.truth ? 1 : 3
  const mark = (s, lang) => (s.truth ? (lang === 'en' ? 'correct' : 'சரி') : lang === 'en' ? 'wrong' : 'தவறு')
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

export function tableIds(t) {
  const ids = []
  t.rows.forEach((_, i) => {
    ids.push(`${t.id}:f:${i}`, `${t.id}:s:${i}`)
    if (t.rev !== false) ids.push(`${t.id}:r:${i}`)
  })
  return ids
}

export const PRELIMS_SUBJECTS = ['history', 'geography', 'polity', 'economy', 'environment', 'science']

// ids for a set of subjects and/or tables
export function poolIds({ subjects, tables }) {
  return TABLES.filter((t) => (subjects ? subjects.includes(t.subject) : true) && (tables ? tables.includes(t.id) : true)).flatMap(tableIds)
}

export function csatIds(n, seed, gens = GEN_NAMES) {
  const r = rng(seed)
  return Array.from({ length: n }, (_, i) => `csat:${gens[i % gens.length]}:${Math.floor(r() * 1e9)}`)
}

export function sample(ids, n, seed) {
  return shuffle(rng(seed), ids).slice(0, n)
}

export const tablesForNode = (nodeId) => TABLES.filter((t) => t.nodes.includes(nodeId))
