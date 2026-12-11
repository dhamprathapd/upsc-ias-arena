// The learning path: which topics are open, and what has to be passed to open the next one.
//
// Inside a paper, topics open in order. A topic is finished when
//   - every lesson test in it is passed (topics that have lessons), or
//   - its topic test is passed (topics with questions but no lessons), or
//   - it is ticked as studied (topics the site has no questions for yet).
// A lesson opens when the lesson before it is passed. The pass mark is PASS percent.
// After a failed test, the weak-area practice must be finished before the test can be taken again.
import { PAPERS } from '../data/syllabus.js'
import { LESSONS } from '../data/notes.js'
import { TABLES } from '../data/facts.js'
import { isOn } from '../lib/progress.js'
import { pickTest, csatIds, remedialIds } from './bank.js'

export const PASS = 80
export const GATE_MARKS = { right: 1, wrong: 0 }

const tablesOfNode = (nid) => TABLES.filter((t) => t.nodes.includes(nid)).map((t) => t.id)
export const lessonGate = (c) => ({ key: 'L:' + c.id, tables: c.tables || [], size: 10, t: c.t })

export function nodeGate(n) {
  if (LESSONS[n.id]) return null
  const tables = tablesOfNode(n.id)
  if (tables.length) return { key: 'N:' + n.id, tables, size: 15, t: n.t }
  if (n.gens) return { key: 'N:' + n.id, gens: n.gens, size: 15, t: n.t }
  return null
}

export const passed = (rec) => !!(rec && rec.p > 0)
export const needsPractice = (rec) => !!(rec && !rec.p && rec.w)

export function paperPath(s, paper) {
  let prevDone = true
  let blocker = null
  return paper.nodes.map((n) => {
    const open = prevDone
    const lockedBy = open ? null : blocker
    const lessons = LESSONS[n.id]
    let complete, mode, gate = null, rec = null, items = null
    if (lessons) {
      mode = 'lessons'
      let prev = open
      items = lessons.map((c) => {
        const g = lessonGate(c)
        const it = { c, gate: g, rec: s.gate[g.key], open: prev, passed: passed(s.gate[g.key]) }
        prev = prev && it.passed
        return it
      })
      complete = items.every((x) => x.passed)
    } else {
      gate = nodeGate(n)
      if (gate) { mode = 'test'; rec = s.gate[gate.key]; complete = passed(rec) }
      else { mode = 'manual'; complete = isOn(s.done[n.id]) }
    }
    if (open && !complete) blocker = { pid: paper.id, nid: n.id, t: n.t }
    prevDone = open && complete
    return { node: n, open, complete, mode, gate, rec, lessons: items, lockedBy }
  })
}

// Where a test belongs, found from its key (used when a test is resumed or finished).
export function findGate(key) {
  for (const p of PAPERS) {
    for (const n of p.nodes) {
      const ls = LESSONS[n.id]
      if (ls) {
        const c = ls.find((x) => 'L:' + x.id === key)
        if (c) return { gate: lessonGate(c), pid: p.id, nid: n.id, lesson: c }
      } else {
        const g = nodeGate(n)
        if (g && g.key === key) return { gate: g, pid: p.id, nid: n.id }
      }
    }
  }
  return null
}

export const gateTestIds = (gate, seed) => (gate.gens ? csatIds(gate.size, 'G' + seed, gate.gens) : pickTest({ tables: gate.tables }, gate.size, 'G' + seed))
export const gateRemedialIds = (gate, weak, seed) => (gate.gens ? remedialIds(weak.length ? weak : gate.gens.map((g) => 'csat:' + g), null, seed) : remedialIds(weak, gate.tables, seed))

// The first thing still to finish, in syllabus order: { pid, nid, t, lesson? }
export function nextUp(s) {
  for (const p of PAPERS) {
    for (const st of paperPath(s, p)) {
      if (!st.open || st.complete) continue
      if (st.lessons) {
        const it = st.lessons.find((x) => x.open && !x.passed)
        if (it) return { pid: p.id, nid: st.node.id, t: it.c.t, node: st.node.t, lesson: it.c, gate: it.gate, rec: it.rec }
      }
      return { pid: p.id, nid: st.node.id, t: st.node.t, node: p.t, gate: st.gate, rec: st.rec }
    }
  }
  return null
}

// topics finished out of all topics
export function syllabusProgress(s) {
  let done = 0, total = 0
  for (const p of PAPERS) for (const st of paperPath(s, p)) { total++; if (st.complete) done++ }
  return { done, total }
}

export function gateCount() {
  let n = 0
  const seen = new Set()
  for (const p of PAPERS) {
    for (const node of p.nodes) {
      const ls = LESSONS[node.id]
      if (ls) ls.forEach((c) => { if (!seen.has(c.id)) { seen.add(c.id); n++ } })
      else if (nodeGate(node)) n++
    }
  }
  return n
}
