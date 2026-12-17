// The AI coach, browser side: gathers the numbers that are sent, calls /api/coach, and keeps the last answer.
// Only numbers and topic keys leave the browser: no name, no email, no typed text.
import * as P from './progress.js'
import { topicScores } from '../engine/insight.js'
import { gateCount } from '../engine/path.js'
import { ls } from '../ui.jsx'

export const COACH_MIN = 10 // answers needed before the coach has something to read
const KEEP = (owner) => `ias-arena-coach:${owner}`

export function coachInput(s, { lang, daysLeft, planDay, planTotal, behind }) {
  const totals = P.totalsOf(s)
  const now = Date.now()
  const gates = Object.values(s.gate || {})
  const tests = [...(s.tests || [])].sort((x, y) => String(y.date).localeCompare(String(x.date))).slice(0, 6)
  return {
    lang: lang === 'ta' ? 'ta' : 'en',
    answered: totals.a, correct: totals.c,
    passed: P.masteredCount(s), gates: gateCount(), failed: gates.filter((g) => !(g.p > 0)).length,
    mistakes: P.mistakeIds(s).length, pages: P.readingTotals(s).pages,
    daysLeft, planDay, planTotal, behind,
    topics: topicScores(s, 1).slice(0, 40).map((x) => ({ k: x.key, a: x.a, c: x.c })),
    tests: tests.map((x) => ({
      q: (x.correct || 0) + (x.wrong || 0) + (x.skipped || 0), score: x.score, max: x.max, c: x.correct, w: x.wrong, n: x.skipped,
      ago: Math.max(0, Math.floor((now - Date.parse(x.date)) / 86400000)) || 0,
    })),
  }
}

const fail = (kind, more) => Object.assign(new Error(kind), { kind }, more || {})

// Is the coach set up on this site? -> { ready, missing, limit }
export async function coachStatus() {
  const r = await fetch('/api/coach', { headers: { Accept: 'application/json' } })
  if (!r.ok) throw fail('failed')
  return r.json()
}

// Asks for a new analysis. Throws an error whose kind says what to tell the person:
// offline | sign_in | limit | ai_key | setup | no_data | failed
export async function askCoach(sb, input) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw fail('offline')
  let token = ''
  try { token = (await sb.auth.getSession()).data?.session?.access_token || '' } catch { token = '' }
  if (!token) throw fail('sign_in')
  let r
  try {
    r = await fetch('/api/coach', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(input) })
  } catch { throw fail('offline') }
  let j = null
  try { j = await r.json() } catch { j = null }
  if (r.ok && j && j.ok && j.report) return j
  const e = j && j.error
  if (e === 'sign_in') throw fail('sign_in')
  if (e === 'limit') throw fail('limit', { limit: j.limit })
  if (e === 'no_data') throw fail('no_data')
  if (e === 'not_set_up') throw fail(j.missing === 'ai_key' || j.missing === 'sign_in' ? 'ai_key' : 'setup')
  throw fail('failed')
}

export const loadCoach = (owner) => { const x = ls.json(KEEP(owner)); return x && x.report && typeof x.report.summary === 'string' ? x : null }
export const saveCoach = (owner, x) => { ls.set(KEEP(owner), JSON.stringify(x)) }
