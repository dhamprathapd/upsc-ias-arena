// Checks that every text key the screens use exists in both languages, and that
// the colours meet reading-contrast levels in both themes. Run: npm test
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { TEXT } from '../src/data/text.js'
import { PAPERS, READ_TA } from '../src/data/syllabus.js'

let fails = 0
const bad = (msg) => { fails++; console.log('FAIL:', msg) }

const files = []
const walk = (dir) => { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(jsx?|mjs)$/.test(f) && !p.endsWith('text.js')) files.push(p) } }
walk('src')
const src = files.map((f) => readFileSync(f, 'utf8')).join('\n')

// keys written out in full: t('key'), tt('key'), TT('key'), and keys chosen by a ?: inside those calls.
// Strings that are only compared with (x === 'offline') are not keys.
const used = new Set()
for (const m of src.matchAll(/\b(?:t|tt|TT)\(([^()]*(?:\([^()]*\)[^()]*)*)/g)) {
  const arg = m[1].split(',')[0].replace(/[!=]==?\s*'[^']*'/g, '')
  for (const k of arg.matchAll(/'([A-Za-z0-9_]+)'/g)) if (!k[1].endsWith('_')) used.add(k[1]) // 'kind_' + x is a family, listed below
}
used.delete('key') // the example in a comment
// keys kept in a list and passed on by a variable (for example the test names on the Tests page)
const quoted = new Set([...src.matchAll(/'([A-Za-z][A-Za-z0-9_]*)'/g)].map((m) => m[1]))
// keys built from a prefix
const families = {
  nav_: ['home', 'learn', 'practice', 'tests', 'papers', 'mains', 'plan', 'news', 'rank', 'analysis', 'account'],
  theme_: ['day', 'night', 'auto'],
  kind_: ['read', 'study', 'revise', 'reread', 'gate', 'tick', 'quiz', 'test', 'recall', 'mistakes', 'csat', 'mains', 'mock'],
  paper_: ['gs1', 'csat'],
  skip_: ['object', 'year', 'paper', 'question', 'options', 'answer'],
  news_: ['all', 'ca', 'upsc'],
}
for (const [p, list] of Object.entries(families)) for (const x of list) used.add(p + x)

for (const k of used) if (!(k in TEXT)) bad(`text key "${k}" is used but not defined`)
for (const [k, v] of Object.entries(TEXT)) {
  if (!Array.isArray(v) || v.length !== 2 || !v[0] || !v[1]) { bad(`text "${k}" needs English and Tamil`); continue }
  const holes = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join()
  if (holes(v[0]) !== holes(v[1])) bad(`text "${k}" has different {placeholders} in the two languages`)
  if (!used.has(k) && !quoted.has(k)) bad(`text "${k}" is defined but never used`)
  if (!(!/[A-Za-z]{4,}/.test(v[1].replace(/\{\w+\}/g, '').replace(/IAS Arena|News On AIR|UPSC|CSAT|JSON|README|supabase\/schema\.sql|upsc\.gov\.in|ncert\.nic\.in|gs1|csat|PIB|Google Drive|Google|Drive|NCERT|ePathshala|Textbooks|PDF/g, '')))) bad(`text "${k}" has English words in its Tamil version: ${v[1]}`)
}

for (const p of PAPERS) for (const n of p.nodes) if (!READ_TA[n.read]) bad(`the book list of ${n.id} has no Tamil version`)

/* ---------- colour contrast (WCAG): body text 4.5:1 or better, large text and controls 3:1 ---------- */
const css = readFileSync('src/styles.css', 'utf8')
const block = (re) => Object.fromEntries([...css.match(re)[1].matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]))
const day = block(/:root\s*\{([\s\S]*?)\}/)
const night = { ...day, ...block(/:root\[data-theme='night'\]\s*\{([\s\S]*?)\}/) }
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
const pairs = [
  ['ink', 'page', 7], ['ink', 'sheet', 7], ['ink', 'inset', 7], ['ink-2', 'page', 4.5], ['ink-2', 'sheet', 4.5], ['ink-2', 'inset', 4.5],
  ['pen', 'sheet', 4.5], ['pen', 'page', 4.5], ['pen-ink', 'pen', 4.5], ['ink', 'pen-soft', 7],
  ['buff-ink', 'buff', 7], ['tape', 'sheet', 4.5], ['sheet', 'tape', 4.5], ['ink', 'tape-soft', 7], ['ok', 'sheet', 4.5], ['sheet', 'ok', 4.5], ['ink', 'ok-soft', 7],
  ['sheet', 'ink', 7], ['rule', 'sheet', 1.25],
]
for (const [name, theme] of [['day', day], ['night', night]]) {
  for (const [fg, bg, min] of pairs) {
    const r = ratio(theme[fg], theme[bg])
    if (r < min) bad(`${name}: ${fg} on ${bg} is ${r.toFixed(2)}:1, needs ${min}:1`)
  }
  const glare = ratio('#ffffff', theme.page) < 1.08 || ratio('#000000', theme.page) < 1.08
  if (glare) bad(`${name}: the page colour is too close to pure white or black`)
}

console.log(`${used.size} text keys, ${Object.keys(TEXT).length} texts, ${pairs.length * 2} colour pairs checked, ${fails} problems`)
process.exit(fails ? 1 : 0)
