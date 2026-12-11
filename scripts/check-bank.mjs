// Checks every question the site can generate: 4 distinct options, a valid answer,
// no "undefined"/"NaN" text, and both languages present. Run: npm test
import { TABLES } from '../src/data/facts.js'
import { buildQuestion, tableIds, csatIds } from '../src/engine/bank.js'
import { GEN_NAMES } from '../src/engine/csat.js'

const ids = [...TABLES.flatMap(tableIds), ...csatIds(GEN_NAMES.length * 300, 'check')]
let bad = 0
for (const id of ids) {
  const q = buildQuestion(id)
  const text = JSON.stringify(q)
  const errs = []
  if (/undefined|NaN|\{k\}|\{v\}/.test(text)) errs.push('bad text')
  if (q.options.length !== 4) errs.push('needs 4 options')
  if (new Set(q.options.map((o) => o.en)).size !== 4) errs.push('duplicate options')
  if (!(q.answer >= 0 && q.answer < 4)) errs.push('bad answer index')
  for (const f of [q.q, q.explain, ...q.options]) if (!f?.en || !f?.ta) errs.push('missing language')
  if (errs.length) { bad++; console.log(id, errs.join(', ')) }
}
const fixed = TABLES.flatMap(tableIds).length
console.log(`${TABLES.length} tables, ${TABLES.reduce((n, t) => n + t.rows.length, 0)} facts, ${fixed} fact questions, ${ids.length - fixed} CSAT samples checked, ${bad} problems`)
process.exit(bad ? 1 : 0)
