// The AI coach. A signed-in person sends their scores (numbers and topic keys only); this function
// asks an AI model for an analysis and a 7-day plan and sends the answer back.
//
// It needs these in Vercel > Settings > Environment Variables (server side: never with VITE_ in front):
//   ANTHROPIC_API_KEY  (Claude)   or   GEMINI_API_KEY  (Google Gemini)      the AI key
//   SUPABASE_SERVICE_ROLE_KEY  (or SUPABASE_SECRET_KEY)                      to count each person's daily use
// Optional: AI_MODEL (model name), AI_DAILY_LIMIT (analyses per person per day, default 3),
// ANTHROPIC_WORKSPACE_ID (only if your Claude key belongs to the whole organization and the service asks for a workspace).
//
// What keeps the AI key safe from misuse:
//   - only a person who is signed in can call it (their Supabase sign-in is checked on every call);
//   - each person gets a few analyses a day, counted in the table ias_ai_use that only this function can write;
//   - the model never sees free text from the browser: topic names come from this site's own data, the rest are numbers.
import { TABLES } from '../src/data/facts.js'

export const MIN_ANSWERS = 10
const AI_TIMEOUT_MS = 45000
const IST_MS = 5.5 * 3600 * 1000
const CSAT = {
  pct: 'Percentage', pchg: 'Percentage change', profit: 'Profit and loss', si: 'Simple interest', avg: 'Averages', ratio: 'Ratio', work: 'Time and work',
  speed: 'Speed and distance', lcm: 'LCM', ages: 'Ages', series: 'Number series', code: 'Coding', dir: 'Directions', di: 'Data interpretation',
}
const SUBJECT = { history: 'History', geography: 'Geography', polity: 'Polity', economy: 'Economy', environment: 'Environment', science: 'Science and Technology', ethics: 'Ethics' }
const TABLE = Object.fromEntries(TABLES.map((t) => [t.id, t]))

// "pol-articles" -> "Important Articles of the Constitution (Polity)"; unknown keys give ''.
export function topicLabel(key) {
  if (key === 'pyq') return 'Previous year paper questions'
  if (key.startsWith('csat:')) return CSAT[key.slice(5)] ? `CSAT: ${CSAT[key.slice(5)]}` : ''
  const t = TABLE[key]
  return t ? `${t.name[0]} (${SUBJECT[t.subject] || t.subject})` : ''
}

const int = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(Number(v) || 0)))
const dec = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round((Number(v) || 0) * 100) / 100))

// Keeps only what this function understands. Anything else in the request is dropped.
export function cleanInput(raw) {
  const b = raw && typeof raw === 'object' ? raw : {}
  const seen = new Set()
  const topics = (Array.isArray(b.topics) ? b.topics : []).slice(0, 60)
    .map((x) => ({ k: String(x?.k ?? '').slice(0, 40), a: int(x?.a, 0, 99999), c: int(x?.c, 0, 99999) }))
    .filter((x) => x.a > 0 && x.c <= x.a && topicLabel(x.k) && !seen.has(x.k) && seen.add(x.k))
    .slice(0, 40)
  const tests = (Array.isArray(b.tests) ? b.tests : []).slice(0, 8).map((x) => ({
    q: int(x?.q, 1, 200), score: dec(x?.score, -70, 200), max: dec(x?.max, 1, 200), c: int(x?.c, 0, 200), w: int(x?.w, 0, 200), n: int(x?.n, 0, 200), ago: int(x?.ago, 0, 3000),
  })).filter((x) => x.c + x.w + x.n <= 200 && x.score <= x.max)
  return {
    lang: b.lang === 'ta' ? 'ta' : 'en',
    answered: int(b.answered, 0, 999999), correct: int(b.correct, 0, 999999),
    passed: int(b.passed, 0, 200), gates: int(b.gates, 0, 200), failed: int(b.failed, 0, 200),
    mistakes: int(b.mistakes, 0, 99999), pages: int(b.pages, 0, 999999),
    daysLeft: int(b.daysLeft, 0, 5000), planDay: int(b.planDay, 0, 5000), planTotal: int(b.planTotal, 0, 5000), behind: int(b.behind, 0, 500),
    topics, tests,
  }
}

const pct = (c, a) => (a ? Math.round((100 * c) / a) : 0)

// The two texts sent to the model. Everything in them comes from cleanInput, so it is numbers and this site's own topic names.
export function buildPrompt(d) {
  const language = d.lang === 'ta' ? 'Tamil (தமிழ்)' : 'English'
  const system = [
    'You are a study coach for a student preparing for the UPSC Civil Services Examination in India (Prelims and Mains).',
    'You are given the student\'s practice data from a study website: accuracy by topic, recent test results, and where the student stands in the study plan.',
    'Analyse the data and write an improvement plan for the next 7 days.',
    '',
    'Rules:',
    '- Use only the data given. Do not invent scores, topics or facts about the student.',
    '- Be specific. Name the topics. Say exactly what to do: re-read the lesson, make short notes, practise a number of questions, or take the topic test again.',
    '- The website has: lessons with facts and memory shortcuts, practice by topic, topic tests with a pass mark of 80%, mock tests with negative marking (a wrong answer costs one third of the marks of the question), a mistakes list, a daily plan, and Mains answer writing. Refer to these when you suggest actions.',
    '- In mock tests, compare wrong answers with questions not answered, and say whether the student should guess less or attempt more.',
    '- Give most of the plan to the weakest topics, but keep one short revision task for a strong topic.',
    '- Keep every sentence short and plain. No greetings. No praise without a reason from the data.',
    `- Write every text value in ${language}. Keep topic names exactly as they are given.`,
    '- Answer with one JSON object and nothing else, in this shape:',
    '{"summary": "2 or 3 sentences on where the student stands", "strengths": ["1 to 3 short items"], "weak": [{"topic": "topic name", "why": "what the numbers show", "action": "what to do"}], "plan": [{"day": 1, "tasks": ["2 or 3 short tasks"]}], "tip": "one sentence to remember"}',
    '- "weak" has 2 to 5 items, weakest first. "plan" has exactly 7 items, for day 1 to day 7.',
  ].join('\n')
  const lines = [
    'Student data',
    `- Days left to the Prelims exam: ${d.daysLeft}`,
    `- Study plan: day ${d.planDay} of ${d.planTotal}; topic tests behind the plan: ${d.behind}`,
    `- Questions answered: ${d.answered}; right: ${d.correct} (${pct(d.correct, d.answered)}%)`,
    `- Topic tests passed: ${d.passed} of ${d.gates}; tried but not passed yet: ${d.failed}`,
    `- Questions waiting in the mistakes list: ${d.mistakes}`,
    `- Pages of books read on the site: ${d.pages}`,
    '',
    'Accuracy by topic (right / answered), weakest first:',
    ...(d.topics.length ? [...d.topics].sort((x, y) => x.c / x.a - y.c / y.a || y.a - x.a).map((x, i) => `${i + 1}. ${topicLabel(x.k)}: ${x.c} / ${x.a} (${pct(x.c, x.a)}%)`) : ['(no topic has answers yet)']),
    '',
    'Recent timed tests, newest first (GS questions carry 2 marks, a wrong answer costs 0.67):',
    ...(d.tests.length ? d.tests.map((x) => `- ${x.q} questions: score ${x.score} of ${x.max}; ${x.c} right, ${x.w} wrong, ${x.n} not answered; ${x.ago === 0 ? 'today' : x.ago + ' days ago'}`) : ['(no timed test taken yet)']),
  ]
  return { system, user: lines.join('\n') }
}

const str = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')
const list = (v, max) => (Array.isArray(v) ? v : []).slice(0, max)

// The model's answer -> a report with known fields and bounded sizes, or null if it cannot be read.
export function readReport(text) {
  const raw = String(text || '')
  const a = raw.indexOf('{'), b = raw.lastIndexOf('}')
  if (a < 0 || b <= a) return null
  let j
  try { j = JSON.parse(raw.slice(a, b + 1)) } catch { return null }
  if (!j || typeof j !== 'object') return null
  const report = {
    summary: str(j.summary, 900),
    strengths: list(j.strengths, 4).map((x) => str(x, 300)).filter(Boolean),
    weak: list(j.weak, 6).map((x) => ({ topic: str(x?.topic, 160), why: str(x?.why, 400), action: str(x?.action, 500) })).filter((x) => x.topic && (x.why || x.action)),
    plan: list(j.plan, 7).map((x, i) => ({ day: i + 1, tasks: list(x?.tasks, 4).map((y) => str(y, 300)).filter(Boolean) })).filter((x) => x.tasks.length),
    tip: str(j.tip, 400),
  }
  return report.summary && (report.weak.length || report.plan.length) ? report : null
}

async function timed(fetchFn, url, init, ms) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), ms)
  try { return await fetchFn(url, { ...init, signal: ctl.signal }) } finally { clearTimeout(timer) }
}

// Which AI service is set up, if any.
export function aiSetup(env) {
  if (env.ANTHROPIC_API_KEY) return { name: 'claude', key: env.ANTHROPIC_API_KEY, model: env.AI_MODEL || 'claude-haiku-5-5', workspace: env.ANTHROPIC_WORKSPACE_ID || '' }
  if (env.GEMINI_API_KEY) return { name: 'gemini', key: env.GEMINI_API_KEY, model: env.AI_MODEL || 'gemini-3.5-flash' }
  return null
}

async function askModel(fetchFn, ai, prompt) {
  if (ai.name === 'claude') {
    const res = await timed(fetchFn, 'https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'anthropic-version': '2026-10-21', authorization: `Bearer ${ai.key}`, ...(ai.workspace ? { 'anthropic-workspace-id': ai.workspace } : {}) },
      body: JSON.stringify({ model: ai.model, max_tokens: 2400, system: prompt.system, messages: [{ role: 'user', content: prompt.user }] }),
    }, AI_TIMEOUT_MS)
    if (!res.ok) throw new Error(`http_${res.status}`)
    const j = await res.json()
    return (Array.isArray(j?.content) ? j.content : []).filter((x) => x?.type === 'text').map((x) => x.text).join('\n')
  }
  const res = await timed(fetchFn, `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(ai.model)}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': ai.key },
    body: JSON.stringify({ system_instruction: { parts: [{ text: prompt.system }] }, contents: [{ parts: [{ text: prompt.user }] }], generationConfig: { maxOutputTokens: 4000 } }),
  }, AI_TIMEOUT_MS)
  if (!res.ok) throw new Error(`http_${res.status}`)
  const j = await res.json()
  return (j?.candidates?.[0]?.content?.parts || []).map((x) => x?.text || '').join('\n')
}

function supabase(env) {
  const url = String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')
  return {
    url,
    publicKey: env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY || '',
    secret: env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY || '',
  }
}

const reply = (status, json) => ({ status, json })

// Everything the function does, with fetch, env and the clock passed in so it can be tested.
export async function coach({ method = 'GET', headers = {}, body = null, env = {}, fetchFn = fetch, nowMs = Date.now(), log = () => {} } = {}) {
  const ai = aiSetup(env)
  const sb = supabase(env)
  const limit = int(env.AI_DAILY_LIMIT || 3, 1, 50)
  const missing = !ai ? 'ai_key' : !sb.url || !sb.publicKey ? 'sign_in' : !sb.secret ? 'secret_key' : ''
  if (method === 'GET') return reply(200, { ok: true, ready: !missing, missing, limit })
  if (method !== 'POST') return reply(405, { ok: false, error: 'method' })
  if (missing) return reply(503, { ok: false, error: 'not_set_up', missing })

  // 1. who is asking: the sign-in token is checked with Supabase on every call
  const token = String(headers.authorization || headers.Authorization || '').replace(/^Bearer\s+/i, '').trim()
  if (!token || token === sb.publicKey) return reply(401, { ok: false, error: 'sign_in' })
  let userId = ''
  try {
    const who = await timed(fetchFn, `${sb.url}/auth/v1/user`, { headers: { apikey: sb.publicKey, Authorization: `Bearer ${token}` } }, 8000)
    if (!who.ok) return reply(401, { ok: false, error: 'sign_in' })
    userId = String((await who.json())?.id || '')
  } catch { return reply(502, { ok: false, error: 'ai_failed' }) }
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return reply(401, { ok: false, error: 'sign_in' })

  // 2. what they sent
  let parsed = body
  if (typeof body === 'string') { try { parsed = JSON.parse(body) } catch { parsed = null } }
  const data = cleanInput(parsed)
  if (data.answered < MIN_ANSWERS) return reply(400, { ok: false, error: 'no_data', min: MIN_ANSWERS })

  // 3. today's count for this person (India time), kept in a table only the secret key can reach
  const day = new Date(nowMs + IST_MS).toISOString().slice(0, 10)
  const table = `${sb.url}/rest/v1/ias_ai_use`
  const admin = { apikey: sb.secret, Authorization: `Bearer ${sb.secret}`, 'Content-Type': 'application/json' }
  let used = 0
  try {
    const sel = await timed(fetchFn, `${table}?select=n&user_id=eq.${userId}&d=eq.${day}`, { headers: admin }, 8000)
    if (!sel.ok) {
      const why = (await sel.text()).slice(0, 200)
      return reply(503, { ok: false, error: 'not_set_up', missing: sel.status === 404 || /42P01|does not exist|schema cache/i.test(why) ? 'table' : 'secret_key' })
    }
    const rows = await sel.json()
    used = int(rows?.[0]?.n, 0, 9999)
  } catch { return reply(502, { ok: false, error: 'ai_failed' }) }
  if (used >= limit) return reply(429, { ok: false, error: 'limit', limit })

  // 4. count this try before the model is called. With a wrong secret key the table refuses the row,
  //    so nothing is spent on the AI service until the setup is right.
  const setCount = (n) => timed(fetchFn, `${table}?on_conflict=user_id,d`, { method: 'POST', headers: { ...admin, Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ user_id: userId, d: day, n }) }, 8000)
  try {
    const up = await setCount(used + 1)
    if (!up.ok) return reply(503, { ok: false, error: 'not_set_up', missing: 'secret_key' })
  } catch { return reply(502, { ok: false, error: 'ai_failed' }) }

  // 5. the model. If it gives nothing usable, the try is given back.
  //    why = a short code for the site owner (http_401 = the AI key was refused, http_404 = no such model,
  //    http_429 = the AI account's own limit, timeout, network, unreadable = the answer was not the expected JSON).
  let report = null
  let why = ''
  try {
    report = readReport(await askModel(fetchFn, ai, buildPrompt(data)))
    if (!report) why = 'unreadable'
  } catch (e) {
    report = null
    why = /^http_\d{3}$/.test(e?.message || '') ? e.message : e?.name === 'AbortError' ? 'timeout' : 'network'
  }
  if (!report) {
    log(`[coach] the AI service (${ai.name}, model ${ai.model}) gave no usable answer: ${why}`)
    try { await setCount(used) } catch { /* the try stays counted */ }
    return reply(502, { ok: false, error: 'ai_failed', why })
  }
  return reply(200, { ok: true, report, left: Math.max(0, limit - used - 1), limit, at: new Date(nowMs).toISOString() })
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  try {
    const out = await coach({ method: req.method, headers: req.headers || {}, body: req.body, env: process.env, log: (m) => console.error(m) })
    res.status(out.status).json(out.json)
  } catch {
    res.status(500).json({ ok: false, error: 'ai_failed' })
  }
}
