// The daily plan. Pure date arithmetic: the same start date, exam date and optional subject
// always give the same plan, so Home and Plan can never disagree.
//
// The days from the plan start to the exam are split at fixed points:
//   0%-70%   study every unit once (lesson by lesson, or study point by study point)
//   40%      daily Mains answer writing starts
//   70%-100% revision, two units a day; a Saturday essay
//   85%      Sunday mocks become full length
// Each unit gets its own days, and every day of a unit has a different job
// (read, make notes, revise and test), so no two days show the same task.
// A unit is re-read 3, 14 and 45 days after it is finished.
import { PAPERS } from '../data/syllabus.js'
import { LESSONS } from '../data/notes.js'
import { TABLES } from '../data/facts.js'

const DAY = 86400000
const pad = (n) => String(n).padStart(2, '0')
export const localIso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseIso = (x) => { const [y, m, d] = x.split('-').map(Number); return new Date(y, m - 1, d) }
export const dayDiff = (a, b) => Math.round((parseIso(b) - parseIso(a)) / DAY)
export const addDays = (iso, n) => { const d = parseIso(iso); d.setDate(d.getDate() + n); return localIso(d) }
export const todayIso = () => localIso(new Date())

export const REREAD = [3, 14, 45]
const tablesOfNode = (nid) => TABLES.filter((t) => t.nodes.includes(nid)).map((t) => t.id)

// Every unit of study, in syllabus order.
// gate: the test that finishes the unit's lesson or topic (set on the unit where that test falls due)
export function buildUnits(optional) {
  const units = []
  for (const p of PAPERS) {
    if (p.id === 'csat' || p.id === 'essay') continue // CSAT and essays run alongside, see tasksFor
    for (const n of p.nodes) {
      if (n.id === 'pre-ca') continue // current affairs is a daily task, not a unit
      const lessons = p.id === 'pre1' ? LESSONS[n.id] : null
      if (lessons) {
        lessons.forEach((c) => units.push({ id: c.id, pid: p.id, nid: n.id, t: c.t, node: n.t, tables: c.tables || [], gate: 'L:' + c.id }))
      } else {
        const tables = tablesOfNode(n.id)
        const hasLessons = !!LESSONS[n.id]
        n.pts.forEach((pt, k) => {
          const last = k === n.pts.length - 1
          units.push({ id: `${n.id}.${k + 1}`, pid: p.id, nid: n.id, t: pt, node: n.t, tables, gate: last && tables.length && !hasLessons ? 'N:' + n.id : '', tick: last && !tables.length })
        })
      }
    }
  }
  const name = optional ? ` (${optional})` : ''
  for (let i = 1; i <= 30; i++) {
    units.push({ id: `opt.${i}`, pid: 'optional', nid: '', t: [`Part ${i} of 30 of your optional syllabus`, `உங்கள் விருப்பப் பாடத்திட்டத்தின் 30 பகுதிகளில் ${i}-ஆம் பகுதி`], node: [`Optional subject${name}`, `விருப்பப் பாடம்${name}`], tables: [], gate: '' })
  }
  return units
}

export function makePlan(start, exam, optional) {
  const total = Math.max(0, dayDiff(start, exam))
  const units = buildUnits(optional)
  // day numbers where each stage begins: [study, mains writing, revision, full mocks, exam]
  const b = [0, Math.ceil(total * 0.4), Math.floor(total * 0.7), Math.ceil(total * 0.85), total]
  const studyDays = b[2]
  const U = units.length
  const a = [], e = []
  for (let i = 0; i < U; i++) {
    a[i] = studyDays ? Math.floor((i * studyDays) / U) : 0
    e[i] = studyDays ? Math.max(a[i], Math.floor(((i + 1) * studyDays) / U) - 1) : -1
  }
  return { start, exam, optional: optional || '', total, studyDays, b, units, a, e }
}

const T = {
  news: ['Read today\'s current affairs and note what matters for the exam (45 minutes)', 'இன்றைய நடப்பு நிகழ்வுகளைப் படித்து, தேர்வுக்கு முக்கியமானவற்றைக் குறித்துக்கொள்ளவும் (45 நிமிடங்கள்)'],
  all: ['Read this topic and make short notes', 'இந்தத் தலைப்பைப் படித்துச் சுருக்கக் குறிப்புகள் எழுதவும்'],
  read: ['First reading: read the whole topic', 'முதல் வாசிப்பு: தலைப்பை முழுமையாகப் படிக்கவும்'],
  more: ['Continue reading', 'தொடர்ந்து படிக்கவும்'],
  notes: ['Finish reading and make short notes', 'படித்து முடித்துச் சுருக்கக் குறிப்புகள் எழுதவும்'],
  revise: ['Revise from your notes', 'உங்கள் குறிப்புகளிலிருந்து மீள்பார்வை செய்யவும்'],
  notesRevise: ['Make short notes and revise them', 'சுருக்கக் குறிப்புகள் எழுதி மீள்பார்வை செய்யவும்'],
  round: (n) => [`Revision round ${n}: read your notes and the shortcuts`, `மீள்பார்வைச் சுற்று ${n}: உங்கள் குறிப்புகளையும் குறுக்குவழிகளையும் படிக்கவும்`],
  again: (d) => [`Re-read: you finished this ${d} days ago`, `மீள்வாசிப்பு: இதை ${d} நாட்களுக்கு முன் முடித்தீர்கள்`],
  gate: ['Test on this topic. Pass it to open the next topic', 'இந்தத் தலைப்பில் தேர்வு. அடுத்த தலைப்பைத் திறக்க இதில் தேர்ச்சி பெறவும்'],
  tick: ['Mark this topic as studied in Learn to open the next topic', 'அடுத்த தலைப்பைத் திறக்க, கற்றல் பகுதியில் இந்தத் தலைப்பைப் படித்ததாகக் குறிக்கவும்'],
  quiz: ['Daily quiz: 10 mixed questions from the topics covered so far', 'தினசரி வினாடி வினா: இதுவரை படித்த தலைப்புகளிலிருந்து 10 கலப்பு வினாக்கள்'],
  revTest: ['Revision test: 20 questions on today\'s topics', 'மீள்பார்வைத் தேர்வு: இன்றைய தலைப்புகளில் 20 வினாக்கள்'],
  recall: ['Self-test: close the book and write the main points from memory (10 minutes)', 'சுய தேர்வு: நூலை மூடிவிட்டு, முக்கியக் குறிப்புகளை நினைவிலிருந்து எழுதவும் (10 நிமிடங்கள்)'],
  mistakes: ['Practise the questions you got wrong earlier', 'முன்பு தவறாக விடையளித்த வினாக்களில் பயிற்சி செய்யவும்'],
  csat: ['CSAT: 15 questions', 'CSAT: 15 வினாக்கள்'],
  mains: ['Write one Mains answer', 'ஒரு முதன்மைத் தேர்வு விடை எழுதவும்'],
  essay: ['Write one full essay', 'ஒரு முழுக் கட்டுரை எழுதவும்'],
  half: ['Weekly test: half Prelims mock (50 questions)', 'வாராந்திரத் தேர்வு: அரை முதல்நிலை மாதிரித் தேர்வு (50 வினாக்கள்)'],
  full: ['Weekly test: full Prelims mock (100 questions)', 'வாராந்திரத் தேர்வு: முழு முதல்நிலை மாதிரித் தேர்வு (100 வினாக்கள்)'],
}

// what to do on day d of a unit that lasts k days
function stage(d, k) {
  if (k === 1) return T.all
  if (d === 1) return T.read
  if (d === k) return k === 2 ? T.notesRevise : T.revise
  return d === k - 1 ? T.notes : T.more
}

// Tasks for day n of the plan (0 = the start date). Each task: { key, kind, t, sub?, unit?, ... }
//   kind: read | study | revise | reread | gate | tick | quiz | test | recall | mistakes | csat | mains | mock
export function tasksFor(plan, n) {
  const { total, studyDays, b, units, a, e, start } = plan
  if (n < 0 || n >= total) return []
  const dow = parseIso(addDays(start, n)).getDay()
  const tasks = [{ key: 'news', kind: 'read', t: T.news }]
  const todays = []
  const due = [] // tests that fall due today

  if (n < studyDays) {
    units.forEach((u, i) => {
      if (a[i] > n || n > e[i]) return
      const k = e[i] - a[i] + 1, d = n - a[i] + 1
      todays.push(u)
      tasks.push({ key: `u:${u.id}:${d}`, kind: 'study', unit: u, t: u.t, sub: stage(d, k), day: d, days: k })
      if (d === k && u.gate) due.push({ key: 'g:' + u.gate, kind: 'gate', gate: u.gate, unit: u, t: T.gate, sub: u.gate.startsWith('L:') ? u.t : null }) // a lesson test names its lesson
      if (d === k && u.tick) due.push({ key: 'k:' + u.nid, kind: 'tick', unit: u, t: T.tick })
    })
  } else {
    const base = (n - studyDays) * 2
    for (const j of [0, 1]) {
      const u = units[(base + j) % units.length]
      if (todays.includes(u)) continue
      todays.push(u)
      tasks.push({ key: `v:${u.id}:${Math.floor((base + j) / units.length) + 1}`, kind: 'revise', unit: u, t: u.t, sub: T.round(Math.floor((base + j) / units.length) + 1) })
    }
  }

  let rereads = 0
  units.forEach((u, i) => {
    for (const off of REREAD) {
      if (e[i] < 0 || e[i] + off !== n || todays.includes(u) || rereads >= 4) continue
      rereads++
      tasks.push({ key: `r:${u.id}:${off}`, kind: 'reread', unit: u, t: u.t, sub: T.again(off) })
    }
  })

  tasks.push(...due)
  const tb = [...new Set(todays.flatMap((u) => u.tables))]
  if (n >= studyDays) tasks.push(tb.length ? { key: 'test', kind: 'test', tables: tb, count: 20, t: T.revTest } : { key: 'test', kind: 'recall', t: T.recall })
  else if (!due.some((x) => x.kind === 'gate')) {
    const seen = [...new Set(units.filter((_, i) => a[i] <= n).flatMap((u) => u.tables))]
    tasks.push(seen.length ? { key: 'test', kind: 'quiz', tables: seen, count: 10, t: T.quiz } : { key: 'test', kind: 'recall', t: T.recall })
  }
  tasks.push({ key: 'mist', kind: 'mistakes', t: T.mistakes })
  if (dow === 1 || dow === 3 || dow === 5) tasks.push({ key: 'csat', kind: 'csat', t: T.csat })
  if (n >= b[1]) tasks.push(dow === 6 && n >= b[2] ? { key: 'essay', kind: 'mains', essay: true, t: T.essay } : { key: 'mains', kind: 'mains', t: T.mains })
  if (dow === 0) tasks.push(n >= b[3] ? { key: 'mock', kind: 'mock', full: true, t: T.full } : { key: 'mock', kind: 'mock', full: false, t: T.half })
  return tasks
}

export const PHASES = [
  { t: ['Phase 1: Foundation', 'கட்டம் 1: அடித்தளம்'], d: ['Read NCERTs and one standard book for each subject, topic by topic, and pass each topic test. Read current affairs every day. Decide your optional subject.', 'NCERT நூல்களையும் ஒவ்வொரு பாடத்துக்கும் ஒரு தரமான நூலையும் தலைப்பு வாரியாகப் படித்து, ஒவ்வொரு தலைப்புத் தேர்விலும் தேர்ச்சி பெறவும். தினமும் நடப்பு நிகழ்வுகளைப் படிக்கவும். விருப்பப் பாடத்தை முடிவு செய்யவும்.'] },
  { t: ['Phase 2: Mains subjects and optional', 'கட்டம் 2: முதன்மைத் தேர்வுப் பாடங்களும் விருப்பப் பாடமும்'], d: ['Cover GS 1 to 4 and your optional subject. Write one Mains answer every day.', 'GS 1 முதல் 4 வரையும் விருப்பப் பாடத்தையும் படிக்கவும். தினமும் ஒரு முதன்மைத் தேர்வு விடை எழுதவும்.'] },
  { t: ['Phase 3: Revision and answer writing', 'கட்டம் 3: மீள்பார்வை மற்றும் விடை எழுதுதல்'], d: ['Revise two topics a day with a test, keep writing answers, and write an essay every Saturday.', 'தினமும் இரண்டு தலைப்புகளைத் தேர்வுடன் மீள்பார்வை செய்யவும்; விடை எழுதுவதைத் தொடரவும்; ஒவ்வொரு சனிக்கிழமையும் ஒரு கட்டுரை எழுதவும்.'] },
  { t: ['Phase 4: Prelims sprint', 'கட்டம் 4: முதல்நிலைத் தேர்வு இறுதிப் பயிற்சி'], d: ['Take a full mock every Sunday, clear your mistakes list, and keep revising two topics a day.', 'ஒவ்வொரு ஞாயிறும் முழு மாதிரித் தேர்வு எழுதவும்; தவறுகள் பட்டியலை முடிக்கவும்; தினமும் இரண்டு தலைப்புகளை மீள்பார்வை செய்வதைத் தொடரவும்.'] },
]

// Phase dates. They depend only on the plan start and the exam date, never on today.
export function phasesOf(plan, n) {
  const { b, start } = plan
  const cuts = [b[0], b[1], b[2], b[3], b[4]]
  return PHASES.map((p, i) => ({ ...p, from: addDays(start, cuts[i]), to: addDays(start, Math.max(cuts[i], cuts[i + 1] - 1)), days: Math.max(0, cuts[i + 1] - cuts[i]), current: n >= cuts[i] && n < cuts[i + 1] }))
}
