// Previous-year papers: checking an import file and a typed score. No browser code here.

export const SCORE_MIN = -66.67 // every answer wrong: 100 x 0.6667 (GS) or 80 x 0.8333 (CSAT)
export const SCORE_MAX = 200

// '' clears the score. Returns { ok, value }.
export function parseScore(text) {
  const raw = String(text ?? '').trim()
  if (raw === '') return { ok: true, value: '' }
  if (!/^-?\d{1,3}(\.\d{1,2})?$/.test(raw)) return { ok: false }
  const n = Number(raw)
  if (!Number.isFinite(n) || n < SCORE_MIN || n > SCORE_MAX) return { ok: false }
  return { ok: true, value: String(n) }
}

// A text may be "plain", ["English", "Tamil"] or { en, ta }. Returns { en, ta } or null.
function text(x) {
  const s = (v) => (typeof v === 'string' ? v.trim() : '')
  if (typeof x === 'string') return s(x) ? { en: s(x), ta: s(x) } : null
  if (Array.isArray(x)) return s(x[0]) ? { en: s(x[0]), ta: s(x[1]) || s(x[0]) } : null
  if (x && typeof x === 'object') return s(x.en) ? { en: s(x.en), ta: s(x.ta) || s(x.en) } : null
  return null
}

function answerIndex(a) {
  if (typeof a !== 'string') return -1
  const m = a.trim().match(/^\(?([A-Da-d])\)?$/)
  return m ? 'ABCD'.indexOf(m[1].toUpperCase()) : -1
}

// Returns { ok: false, error: 'json' | 'list' | 'empty', detail } or
//         { ok: true, questions: [...], skipped: [{ row, reason }] }
// reason is one of: object, year, paper, question, options, answer
export function parseImport(raw, thisYear = new Date().getFullYear()) {
  let data
  try { data = JSON.parse(raw) } catch (e) { return { ok: false, error: 'json', detail: String(e.message || e) } }
  if (!Array.isArray(data)) return { ok: false, error: 'list' }
  if (!data.length) return { ok: false, error: 'empty' }
  const questions = [], skipped = [], counter = {}
  data.forEach((x, idx) => {
    const row = idx + 1
    const bad = (reason) => skipped.push({ row, reason })
    if (!x || typeof x !== 'object' || Array.isArray(x)) return bad('object')
    const year = Number(x.year)
    if (!Number.isInteger(year) || year < 1979 || year > thisYear + 1) return bad('year')
    const p = x.paper == null ? 'gs1' : String(x.paper).trim().toLowerCase()
    if (p !== 'gs1' && p !== 'csat') return bad('paper')
    const q = text(x.q)
    if (!q) return bad('question')
    const options = Array.isArray(x.options) && x.options.length === 4 ? x.options.map(text) : null
    if (!options || options.some((o) => !o)) return bad('options')
    const answer = answerIndex(x.answer)
    if (answer < 0) return bad('answer')
    const k = `${year}:${p}`
    const n = (counter[k] = (counter[k] ?? -1) + 1)
    questions.push({ id: `pyq:${year}:${p}:${n}`, year, paper: p, subject: 'pyq', topic: 'pyq', q, options, answer, explain: text(x.explain) || { en: '—', ta: '—' } })
  })
  return { ok: true, questions, skipped }
}

// Papers in the new file replace the same year and paper already stored.
export function mergeBank(bank, questions) {
  const fresh = new Set(questions.map((q) => `${q.year}:${q.paper}`))
  return [...bank.filter((b) => !fresh.has(`${b.year}:${b.paper}`)), ...questions]
}
