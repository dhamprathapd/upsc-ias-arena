import React, { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from './lib/supabase.js'
import { PAPERS, ALL_NODES, SUBJECTS, OPTIONALS } from './data/syllabus.js'
import { ALL_MAINS } from './data/mains.js'
import { LESSONS } from './data/notes.js'
import { buildQuestion, poolIds, csatIds, sample, tablesForNode, tableIds, PRELIMS_SUBJECTS } from './engine/bank.js'

const KEY = 'ias-arena-v1'
const DEF = { lang: 'both', done: {}, stats: {}, mistakes: {}, tests: [], mains: {}, pyq: {}, read: {}, daily: {}, planStart: '', examDate: '2028-05-28', optional: '', updated: 0 }
const GS_MARKS = { right: 2, wrong: 2 / 3 }
const CSAT_MARKS = { right: 2.5, wrong: 2.5 / 3 }

const U = {
  home: ['Home', 'முகப்பு'], learn: ['Learn', 'கற்றல்'], practice: ['Practice', 'பயிற்சி'], test: ['Tests', 'தேர்வுகள்'],
  pyq: ['Previous papers', 'முந்தைய ஆண்டு வினாத்தாள்கள்'], mains: ['Mains', 'முதன்மைத் தேர்வு'], plan: ['Plan 2028', 'திட்டம் 2028'], analysis: ['Analysis', 'பகுப்பாய்வு'], account: ['Account', 'கணக்கு'],
  lessons: ['Lessons', 'பாடங்கள்'], today: ['Today', 'இன்று'], open: ['Open', 'திற'],
  start: ['Start', 'தொடங்கு'], next: ['Next', 'அடுத்து'], prev: ['Previous', 'முந்தையது'], finish: ['Finish', 'முடி'], submit: ['Submit test', 'தேர்வைச் சமர்ப்பி'],
  exit: ['Exit', 'வெளியேறு'], explain: ['Explanation', 'விளக்கம்'], correct: ['Correct', 'சரி'], wrong: ['Wrong', 'தவறு'], skipped: ['Skipped', 'விடையளிக்கவில்லை'],
  score: ['Score', 'மதிப்பெண்'], markDone: ['Mark as studied', 'படித்ததாகக் குறி'], done: ['Studied', 'படித்தது'], practiseTopic: ['Practise this topic', 'இந்தத் தலைப்பில் பயிற்சி'],
  whatToStudy: ['What to study', 'படிக்க வேண்டியவை'], sources: ['Sources', 'நூல்கள்'], revision: ['Quick revision', 'விரைவு மீள்பார்வை'],
  mistakes: ['Practise my mistakes', 'என் தவறுகளில் பயிற்சி'], daysLeft: ['days to Prelims', 'நாட்கள் – முதல்நிலைத் தேர்வுக்கு'],
  syllabusDone: ['Syllabus studied', 'படித்த பாடத்திட்டம்'], accuracy: ['Accuracy', 'துல்லியம்'], answered: ['Questions answered', 'விடையளித்த வினாக்கள்'],
  write: ['Write answer', 'விடை எழுது'], showPts: ['Show key points and evaluate', 'முக்கியக் குறிப்புகளைக் காட்டி மதிப்பிடு'], save: ['Save', 'சேமி'], words: ['words', 'சொற்கள்'],
  back: ['Back', 'பின்செல்'], review: ['Review answers', 'விடைகளை மீள்பார்வை செய்'], yourAns: ['Your answer', 'உங்கள் விடை'], rightAns: ['Correct answer', 'சரியான விடை'],
}

const norm = (v) => (Array.isArray(v) ? { en: v[0], ta: v[1] ?? v[0] } : typeof v === 'string' ? { en: v, ta: v } : v)

function TX({ v, lang, as: Tag = 'div', className = '' }) {
  const o = norm(v)
  const same = o.en === o.ta
  return (
    <Tag className={'tx ' + className}>
      {(lang !== 'ta' || same) && <span className="en">{o.en}</span>}
      {lang === 'both' && !same && <br />}
      {lang !== 'en' && !same && <span className="ta">{o.ta}</span>}
    </Tag>
  )
}

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0)
const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
const wordCount = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0)

export default function App() {
  const [s, setS] = useState(() => {
    try { return { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return DEF }
  })
  const [user, setUser] = useState(null)
  const [synced, setSynced] = useState(false)
  const [view, setView] = useState('home')
  const [session, setSession] = useState(null)
  const [learnAt, setLearnAt] = useState(null)
  const sRef = useRef(s)
  sRef.current = s
  const update = (fn) => setS((p) => ({ ...fn(p), updated: Date.now() }))
  const lang = s.lang
  const l = (k) => { const o = norm(U[k] || k); return lang === 'ta' ? o.ta : o.en }

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user || null))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, sess) => { setUser(sess?.user || null); setSynced(false) })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!user) return
    supabase.from('ias_progress').select('data').eq('user_id', user.id).maybeSingle().then(({ data }) => {
      if (data?.data && (data.data.updated || 0) > (sRef.current.updated || 0)) setS({ ...DEF, ...data.data })
      setSynced(true)
    })
  }, [user])

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* storage full or blocked */ }
    if (!user || !synced) return
    const t = setTimeout(() => {
      supabase.from('ias_progress').upsert({ user_id: user.id, data: s, updated_at: new Date().toISOString() }).then(() => {})
    }, 1500)
    return () => clearTimeout(t)
  }, [s, user, synced])

  const record = (q, ok) => update((p) => {
    const st = { ...(p.stats[q.subject] || { a: 0, c: 0 }) }
    st.a++
    if (ok) st.c++
    const m = { ...p.mistakes }
    if (ok) delete m[q.id]
    else if (!q.id.startsWith('pyq:')) m[q.id] = (m[q.id] || 0) + 1
    return { ...p, stats: { ...p.stats, [q.subject]: st }, mistakes: m }
  })

  const start = (cfg) => setSession({ ...cfg, key: Date.now() })
  const endSession = (result) => {
    if (result && session.mode === 'test') update((p) => ({ ...p, tests: [{ ...result, title: session.title, date: new Date().toISOString() }, ...p.tests].slice(0, 50) }))
  }

  const goLearn = (pid, nid) => { setLearnAt({ pid, nid }); setSession(null); setView('learn') }
  const ctx = { s, update, lang, l, start, setView, user, goLearn, learnAt }

  return (
    <div className="app">
      <header>
        <div className="brand" onClick={() => { setSession(null); setView('home') }}>IAS <b>Arena</b><small>UPSC CSE 2028</small></div>
        <nav>
          {['home', 'learn', 'practice', 'test', 'pyq', 'mains', 'plan', 'analysis', 'account'].map((v) => (
            <button key={v} className={!session && view === v ? 'on' : ''} onClick={() => { setSession(null); setView(v) }}>{l(v)}</button>
          ))}
        </nav>
        <div className="langs">
          {[['en', 'EN'], ['ta', 'தமிழ்'], ['both', 'EN + தமிழ்']].map(([k, n]) => (
            <button key={k} className={lang === k ? 'on' : ''} onClick={() => update((p) => ({ ...p, lang: k }))}>{n}</button>
          ))}
        </div>
      </header>
      <main>
        {session ? (
          <Quiz key={session.key} {...session} lang={lang} l={l} onRecord={record} onResult={endSession} onExit={() => setSession(null)} />
        ) : view === 'home' ? <Home {...ctx} />
          : view === 'learn' ? <Learn {...ctx} />
          : view === 'practice' ? <Practice {...ctx} />
          : view === 'test' ? <Tests {...ctx} />
          : view === 'pyq' ? <Pyq {...ctx} />
          : view === 'mains' ? <Mains {...ctx} />
          : view === 'plan' ? <Plan {...ctx} />
          : view === 'analysis' ? <Analysis {...ctx} />
          : <Account {...ctx} />}
      </main>
      <footer>IAS Arena · {user ? user.email : supabase ? 'Not signed in' : 'Guest mode (progress saved in this browser)'}</footer>
    </div>
  )
}

/* ---------- Home ---------- */
function daysTo(date) { return Math.max(0, Math.ceil((new Date(date) - new Date()) / 86400000)) }
function totals(s) {
  const a = Object.values(s.stats).reduce((x, y) => x + y.a, 0), c = Object.values(s.stats).reduce((x, y) => x + y.c, 0)
  return { a, c }
}

function Home({ s, lang, l, setView, start }) {
  const { a, c } = totals(s)
  const doneN = ALL_NODES.filter((n) => s.done[n.id]).length
  const order = [...PRELIMS_SUBJECTS, 'csat']
  const today = order[Math.floor(Date.now() / 86400000) % order.length]
  const mis = Object.keys(s.mistakes)
  return (
    <div>
      <section className="hero">
        <div className="count"><b>{daysTo(s.examDate)}</b><span>{l('daysLeft')}</span></div>
        <div>
          <h1>{lang === 'ta' ? 'UPSC குடிமைப் பணித் தேர்வு 2028' : 'UPSC Civil Services Examination 2028'}</h1>
          <TX lang={lang} v={['Learn by syllabus, practise with explanations, and test yourself under exam rules.', 'பாடத்திட்ட வாரியாகக் கற்று, விளக்கங்களுடன் பயிற்சி செய்து, தேர்வு விதிகளின்படி உங்களைச் சோதியுங்கள்.']} />
        </div>
      </section>
      <div className="grid3">
        <div className="card stat"><b>{pct(doneN, ALL_NODES.length)}%</b><span>{l('syllabusDone')} ({doneN}/{ALL_NODES.length})</span></div>
        <div className="card stat"><b>{pct(c, a)}%</b><span>{l('accuracy')}</span></div>
        <div className="card stat"><b>{a}</b><span>{l('answered')}</span></div>
      </div>
      <div className="grid2">
        <div className="card">
          <h3>{lang === 'ta' ? 'இன்றைய இலக்கு' : "Today's focus"}</h3>
          <TX lang={lang} v={SUBJECTS[today]} className="big" />
          <div className="row">
            <button className="btn" onClick={() => start(today === 'csat'
              ? { ids: csatIds(15, 'd' + Date.now()), mode: 'practice', title: 'CSAT' }
              : { ids: sample(poolIds({ subjects: [today] }), 15, 'd' + Date.now()), mode: 'practice', title: SUBJECTS[today][0] })}>
              {lang === 'ta' ? '15 வினாப் பயிற்சி' : 'Practise 15 questions'}
            </button>
            <button className="btn ghost" onClick={() => setView('plan')}>{lang === 'ta' ? 'இன்றைய திட்டம்' : "Today's plan"}</button>
          </div>
        </div>
        <div className="card">
          <h3>{l('mistakes')}</h3>
          <p>{mis.length} {lang === 'ta' ? 'வினாக்கள் மீண்டும் பயிற்சிக்காகக் காத்திருக்கின்றன' : 'questions are waiting for another try'}</p>
          <button className="btn" disabled={!mis.length} onClick={() => start({ ids: mis.slice(0, 20), mode: 'practice', title: 'My mistakes' })}>{l('start')}</button>
        </div>
      </div>
    </div>
  )
}

/* ---------- Learn ---------- */
function Learn({ s, update, lang, l, start, setView, learnAt }) {
  const [pid, setPid] = useState(learnAt?.pid || 'pre1')
  const [nid, setNid] = useState(learnAt?.nid || 'pre-history')
  const paper = PAPERS.find((p) => p.id === pid)
  const node = paper?.nodes.find((n) => n.id === nid) || paper?.nodes[0]
  const tables = node ? tablesForNode(node.id) : []
  const lessons = (node && LESSONS[node.id]) || []
  const rd = s.read || {}
  const practise = () => {
    if (node.gens) return start({ ids: csatIds(15, node.id + Date.now(), node.gens), mode: 'practice', title: node.t[0] })
    start({ ids: sample(tables.flatMap(tableIds), 15, node.id + Date.now()), mode: 'practice', title: node.t[0] })
  }
  return (
    <div className="learn">
      <aside>
        {PAPERS.map((p) => (
          <div key={p.id}>
            <button className={'paper' + (pid === p.id ? ' on' : '')} onClick={() => { setPid(p.id); setNid(p.nodes[0].id) }}>
              <TX lang={lang} v={p.t} as="span" />
            </button>
            {pid === p.id && p.nodes.map((n) => (
              <button key={n.id} className={'node' + (node?.id === n.id ? ' on' : '')} onClick={() => setNid(n.id)}>
                <span className={'tick' + (s.done[n.id] ? ' yes' : '')}>{s.done[n.id] ? '✓' : '○'}</span>
                <TX lang={lang} v={n.t} as="span" />
              </button>
            ))}
          </div>
        ))}
        <button className={'paper' + (pid === 'optional' ? ' on' : '')} onClick={() => setPid('optional')}>
          <TX lang={lang} v={['Mains – Optional subject', 'முதன்மைத் தேர்வு – விருப்பப் பாடம்']} as="span" />
        </button>
      </aside>
      {pid === 'optional' ? (
        <section className="card">
          <h2><TX lang={lang} v={['Optional subject (Papers VI and VII, 250 marks each)', 'விருப்பப் பாடம் (தாள் VI மற்றும் VII, தலா 250 மதிப்பெண்)']} as="span" /></h2>
          <TX lang={lang} v={['Choose your optional. Its detailed syllabus and questions are not in this version yet.', 'உங்கள் விருப்பப் பாடத்தைத் தேர்ந்தெடுக்கவும். அதன் விரிவான பாடத்திட்டமும் வினாக்களும் இந்தப் பதிப்பில் இன்னும் சேர்க்கப்படவில்லை.']} />
          <select value={s.optional} onChange={(e) => update((p) => ({ ...p, optional: e.target.value }))}>
            <option value="">—</option>
            {OPTIONALS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </section>
      ) : (
        <section className="card">
          <TX lang={lang} v={paper.info} className="muted" />
          <h2><TX lang={lang} v={node.t} as="span" /></h2>
          <h4>{l('whatToStudy')}</h4>
          <ul>{node.pts.map((p, i) => <li key={i}><TX lang={lang} v={p} /></li>)}</ul>
          <h4>{l('sources')}</h4>
          <p>{node.read}</p>
          {lessons.length > 0 && <h4>{l('lessons')} ({lessons.filter((c) => rd[c.id]).length}/{lessons.length})</h4>}
          {lessons.map((c, i) => (
            <details key={c.id} className="lesson">
              <summary><span className={'tick' + (rd[c.id] ? ' yes' : '')}>{rd[c.id] ? '✓' : '○'}</span> {i + 1}. <TX lang={lang} v={c.t} as="span" /></summary>
              <ul>{c.pts.map((p, k) => <li key={k}><TX lang={lang} v={p} /></li>)}</ul>
              <div className="row">
                <button className={'btn sm' + (rd[c.id] ? ' ok' : '')} onClick={() => update((p) => ({ ...p, read: { ...(p.read || {}), [c.id]: !(p.read || {})[c.id] } }))}>{rd[c.id] ? '✓ ' + l('done') : l('markDone')}</button>
                {c.tables && <button className="btn ghost sm" onClick={() => start({ ids: sample(poolIds({ tables: c.tables }), 10, c.id + Date.now()), mode: 'practice', title: c.t[0] })}>{l('practiseTopic')}</button>}
              </div>
            </details>
          ))}
          {tables.length > 0 && <h4>{l('revision')}</h4>}
          {tables.map((t) => (
            <details key={t.id}>
              <summary><TX lang={lang} v={t.name} as="span" /> ({t.rows.length})</summary>
              <table><tbody>
                {t.rows.map((r, i) => (
                  <tr key={i}><td><TX lang={lang} v={[r[0], r[1]]} /></td><td><TX lang={lang} v={[r[2], r[3] ?? r[2]]} /></td></tr>
                ))}
              </tbody></table>
            </details>
          ))}
          <div className="row">
            <button className={'btn' + (s.done[node.id] ? ' ok' : '')} onClick={() => update((p) => ({ ...p, done: { ...p.done, [node.id]: !p.done[node.id] } }))}>
              {s.done[node.id] ? '✓ ' + l('done') : l('markDone')}
            </button>
            {(tables.length > 0 || node.gens) && <button className="btn ghost" onClick={practise}>{l('practiseTopic')}</button>}
            {paper.mains && <button className="btn ghost" onClick={() => setView('mains')}>{l('write')}</button>}
          </div>
        </section>
      )}
    </div>
  )
}

/* ---------- Practice ---------- */
function Practice({ s, lang, l, start }) {
  const [sub, setSub] = useState('polity')
  const [n, setN] = useState(10)
  const mis = Object.keys(s.mistakes)
  const go = () => start(sub === 'csat'
    ? { ids: csatIds(n, 'p' + Date.now()), mode: 'practice', title: 'CSAT' }
    : { ids: sample(poolIds({ subjects: [sub] }), n, 'p' + Date.now()), mode: 'practice', title: SUBJECTS[sub][0] })
  return (
    <div className="card">
      <h2>{l('practice')}</h2>
      <TX lang={lang} className="muted" v={['No timer. You see the explanation right after each answer. Wrong answers go to your mistakes list.', 'நேரக் கட்டுப்பாடு இல்லை. ஒவ்வொரு விடைக்கும் உடனே விளக்கம் காட்டப்படும். தவறான விடைகள் உங்கள் தவறுகள் பட்டியலில் சேரும்.']} />
      <div className="chips">
        {Object.keys(SUBJECTS).filter((k) => k !== 'pyq').map((k) => (
          <button key={k} className={sub === k ? 'on' : ''} onClick={() => setSub(k)}><TX lang={lang} v={SUBJECTS[k]} as="span" /></button>
        ))}
      </div>
      <div className="chips">
        {[10, 20, 30].map((k) => <button key={k} className={n === k ? 'on' : ''} onClick={() => setN(k)}>{k}</button>)}
      </div>
      <div className="row">
        <button className="btn" onClick={go}>{l('start')}</button>
        <button className="btn ghost" disabled={!mis.length} onClick={() => start({ ids: mis.slice(0, 20), mode: 'practice', title: 'My mistakes' })}>{l('mistakes')} ({mis.length})</button>
      </div>
    </div>
  )
}

/* ---------- Tests ---------- */
function Tests({ lang, start }) {
  const gs = (n, min, title, subjects = PRELIMS_SUBJECTS) => start({ ids: sample(poolIds({ subjects }), n, 't' + Date.now()), mode: 'test', minutes: min, marks: GS_MARKS, title })
  const cs = (n, min, title) => start({ ids: csatIds(n, 't' + Date.now()), mode: 'test', minutes: min, marks: CSAT_MARKS, title })
  const cards = [
    [['Prelims GS I – full mock', 'முதல்நிலை GS I – முழு மாதிரித் தேர்வு'], '100 Q · 120 min · +2 / −0.66', () => gs(100, 120, 'Prelims GS I full mock')],
    [['Prelims GS I – half mock', 'முதல்நிலை GS I – அரை மாதிரித் தேர்வு'], '50 Q · 60 min · +2 / −0.66', () => gs(50, 60, 'Prelims GS I half mock')],
    [['Prelims GS I – quick test', 'முதல்நிலை GS I – விரைவுத் தேர்வு'], '20 Q · 24 min · +2 / −0.66', () => gs(20, 24, 'Prelims GS I quick test')],
    [['CSAT – full mock (numeracy and reasoning)', 'CSAT – முழு மாதிரித் தேர்வு (எண்ணறிவு மற்றும் தர்க்கம்)'], '80 Q · 120 min · +2.5 / −0.83', () => cs(80, 120, 'CSAT full mock')],
    [['CSAT – quick test', 'CSAT – விரைவுத் தேர்வு'], '20 Q · 30 min · +2.5 / −0.83', () => cs(20, 30, 'CSAT quick test')],
  ]
  return (
    <div>
      <div className="grid2">
        {cards.map(([t, info, fn], i) => (
          <div className="card" key={i}><h3><TX lang={lang} v={t} as="span" /></h3><p className="muted">{info}</p><button className="btn" onClick={fn}>Start</button></div>
        ))}
      </div>
      <h3 className="sec"><TX lang={lang} v={['Subject tests (25 questions, 30 minutes)', 'பாட வாரித் தேர்வுகள் (25 வினாக்கள், 30 நிமிடங்கள்)']} as="span" /></h3>
      <div className="chips">
        {PRELIMS_SUBJECTS.map((k) => (
          <button key={k} onClick={() => gs(25, 30, SUBJECTS[k][0] + ' test', [k])}><TX lang={lang} v={SUBJECTS[k]} as="span" /></button>
        ))}
      </div>
    </div>
  )
}

/* ---------- Quiz (practice and test) ---------- */
function Quiz({ ids, questions, mode, minutes = 0, marks = GS_MARKS, title, lang, l, onRecord, onResult, onExit }) {
  const qs = useMemo(() => questions || ids.map(buildQuestion), [ids, questions])
  const [i, setI] = useState(0)
  const [ans, setAns] = useState({})
  const [left, setLeft] = useState(minutes * 60)
  const [fin, setFin] = useState(null)
  const test = mode === 'test'
  const q = qs[i]

  const finish = () => {
    let c = 0, w = 0
    qs.forEach((x, k) => {
      if (ans[k] === undefined) return
      const ok = ans[k] === x.answer
      ok ? c++ : w++
      if (test) onRecord(x, ok)
    })
    const res = { correct: c, wrong: w, skipped: qs.length - c - w, total: qs.length, score: Math.round((c * marks.right - w * marks.wrong) * 100) / 100, max: qs.length * marks.right }
    setFin(res)
    onResult(res)
  }

  useEffect(() => {
    if (!test || fin) return
    if (left <= 0) { finish(); return }
    const t = setTimeout(() => setLeft((x) => x - 1), 1000)
    return () => clearTimeout(t)
  }, [left, fin])

  const choose = (k) => {
    if (test) return setAns((a) => { const b = { ...a }; if (b[i] === k) delete b[i]; else b[i] = k; return b })
    if (ans[i] !== undefined) return
    setAns((a) => ({ ...a, [i]: k }))
    onRecord(q, k === q.answer)
  }

  if (fin) {
    return (
      <div>
        <div className="card">
          <h2>{title}</h2>
          <div className="grid3">
            {test && <div className="stat"><b>{fin.score} / {fin.max}</b><span>{l('score')}</span></div>}
            <div className="stat"><b className="g">{fin.correct}</b><span>{l('correct')}</span></div>
            <div className="stat"><b className="r">{fin.wrong}</b><span>{l('wrong')}</span></div>
            <div className="stat"><b>{fin.skipped}</b><span>{l('skipped')}</span></div>
          </div>
          <button className="btn" onClick={onExit}>{l('exit')}</button>
        </div>
        <h3 className="sec">{l('review')}</h3>
        {qs.map((x, k) => (
          <div className="card rev" key={k}>
            <TX lang={lang} v={x.q} className="q" />
            <p><b>{l('yourAns')}:</b> {ans[k] === undefined ? l('skipped') : <TX lang={lang} v={x.options[ans[k]]} as="span" className={ans[k] === x.answer ? 'g' : 'r'} />}</p>
            <p><b>{l('rightAns')}:</b> <TX lang={lang} v={x.options[x.answer]} as="span" className="g" /></p>
            <TX lang={lang} v={x.explain} className="exp" />
          </div>
        ))}
      </div>
    )
  }

  const shown = !test && ans[i] !== undefined
  return (
    <div className="quiz">
      <div className="qbar">
        <b>{title}</b>
        <span>{i + 1} / {qs.length}</span>
        {test && <span className={'timer' + (left < 300 ? ' r' : '')}>{fmtTime(left)}</span>}
        <button className="btn ghost sm" onClick={() => (test ? finish() : onExit())}>{test ? l('submit') : l('exit')}</button>
      </div>
      <div className="card">
        <div className="tag"><TX lang={lang} v={SUBJECTS[q.subject]} as="span" /></div>
        <TX lang={lang} v={q.q} className="q" />
        <div className="opts">
          {q.options.map((o, k) => {
            let c = ''
            if (test) c = ans[i] === k ? 'sel' : ''
            else if (shown) c = k === q.answer ? 'right' : ans[i] === k ? 'bad' : ''
            return <button key={k} className={c} onClick={() => choose(k)}><b>{'ABCD'[k]}</b><TX lang={lang} v={o} as="span" /></button>
          })}
        </div>
        {shown && (
          <div className="exp">
            <b className={ans[i] === q.answer ? 'g' : 'r'}>{ans[i] === q.answer ? '✓ ' + l('correct') : '✗ ' + l('wrong')}</b>
            <h4>{l('explain')}</h4>
            <TX lang={lang} v={q.explain} />
          </div>
        )}
        <div className="row">
          <button className="btn ghost" disabled={i === 0} onClick={() => setI(i - 1)}>{l('prev')}</button>
          {i < qs.length - 1 ? <button className="btn" onClick={() => setI(i + 1)}>{l('next')}</button> : <button className="btn" onClick={finish}>{test ? l('submit') : l('finish')}</button>}
        </div>
      </div>
      {test && (
        <div className="palette">
          {qs.map((_, k) => <button key={k} className={(k === i ? 'cur ' : '') + (ans[k] !== undefined ? 'ansd' : '')} onClick={() => setI(k)}>{k + 1}</button>)}
        </div>
      )}
    </div>
  )
}

/* ---------- Previous year papers ---------- */
const PYQ_KEY = 'ias-pyq-bank'
const PYQ_URL = 'https://upsc.gov.in/examinations/previous-question-papers'
const PYQ_YEARS = Array.from({ length: 14 }, (_, i) => 2026 - i)
const loadBank = () => { try { return JSON.parse(localStorage.getItem(PYQ_KEY) || '[]') } catch { return [] } }

function Pyq({ s, update, lang, l, start }) {
  const [bank, setBank] = useState(loadBank)
  const [raw, setRaw] = useState('')
  const [msg, setMsg] = useState('')
  const scores = s.pyq || {}
  const setScore = (k, v) => update((p) => ({ ...p, pyq: { ...(p.pyq || {}), [k]: v } }))
  const count = (y, paper) => bank.filter((b) => b.year === y && b.paper === paper).length

  const importQ = () => {
    try {
      const arr = JSON.parse(raw)
      const ok = arr
        .filter((x) => x && x.year && x.q && Array.isArray(x.options) && x.options.length === 4)
        .map((x, i) => {
          const paper = x.paper === 'csat' ? 'csat' : 'gs1'
          const answer = typeof x.answer === 'string' ? 'ABCD'.indexOf(x.answer.trim().toUpperCase()) : Number(x.answer)
          return { id: `pyq:${x.year}:${paper}:${i}`, year: Number(x.year), paper, subject: 'pyq', topic: 'pyq', q: norm(x.q), options: x.options.map(norm), answer, explain: norm(x.explain || '—') }
        })
        .filter((x) => x.answer >= 0 && x.answer < 4)
      const merged = [...bank.filter((b) => !ok.some((o) => o.year === b.year && o.paper === b.paper)), ...ok]
      localStorage.setItem(PYQ_KEY, JSON.stringify(merged))
      setBank(merged)
      setRaw('')
      setMsg(`${ok.length} questions added, ${arr.length - ok.length} skipped.`)
    } catch (e) { setMsg('Could not read the file: ' + e.message) }
  }
  const readFile = (e) => { const f = e.target.files?.[0]; if (f) f.text().then(setRaw) }
  const run = (y, paper) => {
    const qs = bank.filter((b) => b.year === y && b.paper === paper)
    const csat = paper === 'csat'
    start({ questions: qs, ids: [], mode: 'test', minutes: Math.max(5, Math.round(qs.length * (csat ? 1.5 : 1.2))), marks: csat ? CSAT_MARKS : GS_MARKS, title: `UPSC ${y} ${csat ? 'CSAT' : 'GS Paper I'}` })
  }

  return (
    <div>
      <div className="card">
        <h2>{l('pyq')}</h2>
        <TX lang={lang} v={['Download the official papers from the UPSC website, solve them with a timer, and record your score here. To take a paper inside this site, import its questions below.', 'அதிகாரப்பூர்வ வினாத்தாள்களை UPSC இணையதளத்திலிருந்து பதிவிறக்கி, நேரம் வைத்து எழுதி, உங்கள் மதிப்பெண்ணை இங்கே பதிவு செய்யுங்கள். இந்தத் தளத்திலேயே தேர்வு எழுத, கீழே வினாக்களை இறக்குமதி செய்யுங்கள்.']} />
        <div className="row"><a className="btn" href={PYQ_URL} target="_blank" rel="noreferrer">upsc.gov.in – Previous Question Papers ↗</a></div>
      </div>
      <div className="card">
        <table className="pyq"><thead><tr><th>Year</th><th>GS Paper I (/200)</th><th>CSAT (/200)</th></tr></thead><tbody>
          {PYQ_YEARS.map((y) => (
            <tr key={y}>
              <td><b>{y}</b></td>
              {['gs1', 'csat'].map((p) => (
                <td key={p}>
                  <input type="number" min="-67" max="200" step="0.01" placeholder="score" value={scores[`${y}-${p}`] ?? ''} onChange={(e) => setScore(`${y}-${p}`, e.target.value)} />
                  {count(y, p) > 0 && <button className="btn sm" onClick={() => run(y, p)}>{l('start')} ({count(y, p)})</button>}
                </td>
              ))}
            </tr>
          ))}
        </tbody></table>
      </div>
      <div className="card">
        <h3><TX lang={lang} v={['Import questions', 'வினாக்களை இறக்குமதி செய்']} as="span" /></h3>
        <TX lang={lang} className="muted" v={['Choose a JSON file in the template format, or paste it. Importing a year and paper again replaces the earlier copy. Imported papers stay in this browser.', 'மாதிரி வடிவத்தில் உள்ள JSON கோப்பைத் தேர்ந்தெடுக்கவும் அல்லது ஒட்டவும். ஒரே ஆண்டு மற்றும் தாளை மீண்டும் இறக்குமதி செய்தால் முந்தையது மாற்றப்படும். இறக்குமதி செய்த தாள்கள் இந்த உலாவியில் மட்டும் இருக்கும்.']} />
        <div className="row"><input type="file" accept=".json,application/json" onChange={readFile} /><a href="/pyq-template.json" download>pyq-template.json</a></div>
        <textarea rows={6} value={raw} onChange={(e) => setRaw(e.target.value)} placeholder='[{"year": 2024, "paper": "gs1", "q": "...", "options": ["...", "...", "...", "..."], "answer": "B", "explain": "..."}]' />
        <div className="row"><button className="btn" disabled={!raw.trim()} onClick={importQ}>Import</button><span className="muted">{msg}</span></div>
      </div>
    </div>
  )
}

/* ---------- Mains ---------- */
function Mains({ s, update, lang, l }) {
  const papers = PAPERS.filter((p) => p.mains)
  const [pid, setPid] = useState('gs1')
  const [qid, setQid] = useState(null)
  const q = ALL_MAINS.find((x) => x.id === qid)
  if (q) return <Writer q={q} saved={s.mains[q.id]} lang={lang} l={l} onBack={() => setQid(null)} onSave={(v) => update((p) => ({ ...p, mains: { ...p.mains, [q.id]: v } }))} />
  return (
    <div>
      <div className="chips">
        {papers.map((p) => <button key={p.id} className={pid === p.id ? 'on' : ''} onClick={() => setPid(p.id)}><TX lang={lang} v={p.t} as="span" /></button>)}
      </div>
      <TX lang={lang} className="muted" v={['Write your answer within the word limit, then compare it with the key points and score yourself. You may write Mains in English or Tamil.', 'சொல் வரம்புக்குள் விடை எழுதி, பின்னர் முக்கியக் குறிப்புகளுடன் ஒப்பிட்டு உங்களை மதிப்பிடுங்கள். முதன்மைத் தேர்வை ஆங்கிலத்திலோ தமிழிலோ எழுதலாம்.']} />
      {ALL_MAINS.filter((x) => x.paper === pid).map((x) => {
        const sv = s.mains[x.id]
        return (
          <div className="card rowcard" key={x.id}>
            <div>
              <TX lang={lang} v={x.q} className="q" />
              <span className="muted">{x.words} {l('words')}{sv?.score !== undefined ? ` · ${sv.score}/${x.pts.length}` : ''}</span>
            </div>
            <button className="btn" onClick={() => setQid(x.id)}>{l('write')}</button>
          </div>
        )
      })}
    </div>
  )
}

function Writer({ q, saved, lang, l, onBack, onSave }) {
  const [text, setText] = useState(saved?.text || '')
  const [show, setShow] = useState(false)
  const [chk, setChk] = useState({})
  const [sec, setSec] = useState(0)
  useEffect(() => { const t = setInterval(() => setSec((x) => x + 1), 1000); return () => clearInterval(t) }, [])
  const wc = wordCount(text)
  const target = q.words === 150 ? 7 : q.words === 250 ? 11 : 90
  const score = Object.values(chk).filter(Boolean).length
  return (
    <div className="card">
      <button className="btn ghost sm" onClick={onBack}>← {l('back')}</button>
      <TX lang={lang} v={q.q} className="q" />
      <p className="muted">{wc} / {q.words} {l('words')} · {fmtTime(sec)} ({lang === 'ta' ? 'இலக்கு' : 'target'} {target} min)</p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={14} placeholder="…" />
      <div className="row">
        <button className="btn ghost" onClick={() => onSave({ ...saved, text })}>{l('save')}</button>
        <button className="btn" onClick={() => setShow(true)}>{l('showPts')}</button>
      </div>
      {show && (
        <div className="exp">
          {q.pts.map((p, i) => (
            <label key={i} className="chk"><input type="checkbox" checked={!!chk[i]} onChange={(e) => setChk({ ...chk, [i]: e.target.checked })} /><TX lang={lang} v={p} /></label>
          ))}
          <div className="row"><b>{score} / {q.pts.length}</b><button className="btn" onClick={() => { onSave({ text, score }); onBack() }}>{l('save')}</button></div>
        </div>
      )}
    </div>
  )
}

/* ---------- Daily planner ---------- */
const DAY = 86400000
const localIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const parseIso = (x) => { const [y, m, d] = x.split('-').map(Number); return new Date(y, m - 1, d) }
const dayDiff = (a, b) => Math.round((parseIso(b) - parseIso(a)) / DAY)

// every study unit in order; a lesson is one slot, a topic without lessons gets four slots
function buildSlots(optional) {
  const slots = []
  for (const p of PAPERS) {
    if (p.id === 'csat' || p.id === 'essay') continue
    for (const n of p.nodes) {
      if (n.id === 'pre-ca') continue
      const ls = p.id === 'pre1' ? LESSONS[n.id] : null
      if (ls) ls.forEach((c) => slots.push({ pid: p.id, nid: n.id, t: [`${n.t[0]} – ${c.t[0]}`, `${n.t[1]} – ${c.t[1]}`], tables: c.tables }))
      else for (let i = 1; i <= 4; i++) slots.push({ pid: p.id, nid: n.id, t: [`${n.t[0]} (part ${i} of 4)`, `${n.t[1]} (பகுதி ${i}/4)`], tables: tablesForNode(n.id).map((x) => x.id) })
    }
  }
  for (let i = 1; i <= 30; i++) slots.push({ pid: 'optional', t: [`Optional subject${optional ? ': ' + optional : ''} (part ${i} of 30)`, `விருப்பப் பாடம்${optional ? ': ' + optional : ''} (பகுதி ${i}/30)`], tables: [] })
  return slots
}

function dayPlan(n, total, slots, date) {
  const studyDays = Math.max(1, Math.floor(total * 0.7))
  const at = (m) => Math.min(slots.length - 1, Math.floor((m * slots.length) / studyDays))
  const frac = total ? n / total : 1
  const dow = date.getDay()
  const tasks = []
  tasks.push({ key: 'ca', kind: 'read', t: ['Read the newspaper and note current affairs (45 minutes)', 'செய்தித்தாள் படித்து நடப்பு நிகழ்வுகளைக் குறித்துக்கொள்ளவும் (45 நிமிடங்கள்)'] })
  let today = []
  if (n < studyDays) today = [at(n)]
  else { const k = ((n - studyDays) * 2) % slots.length; today = [k, (k + 1) % slots.length] }
  today.forEach((i) => tasks.push({ key: 'study' + i, kind: n < studyDays ? 'study' : 'reread', slot: slots[i], t: slots[i].t }))
  if (n < studyDays) {
    const seen = new Set(today)
    for (const back of [3, 14, 45]) {
      const m = n - back
      if (m < 0) continue
      const i = at(m)
      if (seen.has(i)) continue
      seen.add(i)
      tasks.push({ key: 'reread' + i, kind: 'reread', slot: slots[i], t: slots[i].t })
    }
  }
  const tb = [...new Set(today.flatMap((i) => slots[i].tables || []))]
  tasks.push({ key: 'test', kind: 'test', tables: tb, t: tb.length ? ["Test: 15 questions on today's topic", 'தேர்வு: இன்றைய தலைப்பில் 15 வினாக்கள்'] : ['Test: 15 mixed GS questions', 'தேர்வு: 15 கலப்பு GS வினாக்கள்'] })
  tasks.push({ key: 'mist', kind: 'mistakes', t: ['Re-test: practise my mistakes', 'மறு தேர்வு: என் தவறுகளில் பயிற்சி'] })
  if ([1, 3, 5].includes(dow)) tasks.push({ key: 'csat', kind: 'csat', t: ['CSAT: 15 questions', 'CSAT: 15 வினாக்கள்'] })
  if (frac >= 0.4) tasks.push({ key: 'mains', kind: 'mains', t: dow === 6 && frac >= 0.7 ? ['Write one full essay (Mains tab)', 'ஒரு முழுக் கட்டுரை எழுதவும் (முதன்மைத் தேர்வு பகுதி)'] : ['Write one Mains answer (Mains tab)', 'ஒரு முதன்மைத் தேர்வு விடை எழுதவும் (முதன்மைத் தேர்வு பகுதி)'] })
  if (dow === 0) tasks.push({ key: 'mock', kind: 'mock', full: frac >= 0.85, t: frac >= 0.85 ? ['Weekly test: full Prelims mock (100 questions)', 'வாராந்திரத் தேர்வு: முழு முதல்நிலை மாதிரித் தேர்வு (100 வினாக்கள்)'] : ['Weekly test: half Prelims mock (50 questions)', 'வாராந்திரத் தேர்வு: அரை முதல்நிலை மாதிரித் தேர்வு (50 வினாக்கள்)'] })
  return tasks
}

const KIND = { study: ['Study', 'படி'], reread: ['Re-read', 'மீள்படி'], read: ['Read', 'வாசி'], test: ['Test', 'தேர்வு'], mistakes: ['Re-test', 'மறு தேர்வு'], csat: ['CSAT', 'CSAT'], mains: ['Write', 'எழுது'], mock: ['Mock', 'மாதிரித் தேர்வு'] }

function Planner({ s, update, lang, l, start, setView, goLearn }) {
  const todayIso = localIso(new Date())
  const [date, setDate] = useState(todayIso)
  useEffect(() => { if (!s.planStart) update((p) => ({ ...p, planStart: todayIso })) }, [])
  const startIso = s.planStart || todayIso
  const slots = useMemo(() => buildSlots(s.optional), [s.optional])
  const total = Math.max(1, dayDiff(startIso, s.examDate))
  const n = dayDiff(startIso, date)
  const inRange = n >= 0 && n < total
  const tasks = inRange ? dayPlan(n, total, slots, parseIso(date)) : []
  const ticks = (s.daily || {})[date] || {}
  const toggle = (k) => update((p) => ({ ...p, daily: { ...(p.daily || {}), [date]: { ...((p.daily || {})[date] || {}), [k]: !ticks[k] } } }))
  const move = (d) => setDate(localIso(new Date(parseIso(date).getTime() + d * DAY + 3600000)))
  const mis = Object.keys(s.mistakes)
  const act = (t) => {
    if (t.slot) return goLearn(t.slot.pid, t.slot.nid)
    if (t.kind === 'test') return start({ ids: sample(poolIds(t.tables.length ? { tables: t.tables } : { subjects: PRELIMS_SUBJECTS }), 15, 'dp' + Date.now()), mode: 'practice', title: 'Daily test' })
    if (t.kind === 'mistakes') return mis.length && start({ ids: mis.slice(0, 15), mode: 'practice', title: 'My mistakes' })
    if (t.kind === 'csat') return start({ ids: csatIds(15, 'dp' + Date.now()), mode: 'practice', title: 'CSAT' })
    if (t.kind === 'mains') return setView('mains')
    if (t.kind === 'mock') return start({ ids: sample(poolIds({ subjects: PRELIMS_SUBJECTS }), t.full ? 100 : 50, 'wk' + Date.now()), mode: 'test', minutes: t.full ? 120 : 60, marks: GS_MARKS, title: t.full ? 'Weekly full mock' : 'Weekly half mock' })
  }
  const done = tasks.filter((t) => ticks[t.key]).length
  const fmt = (x) => parseIso(x).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
  const week = Array.from({ length: 7 }, (_, i) => localIso(new Date(parseIso(date).getTime() + (i + 1) * DAY + 3600000)))
  return (
    <div className="card">
      <h2><TX lang={lang} v={['Daily planner', 'தினசரித் திட்டம்']} as="span" /></h2>
      <div className="row">
        <button className="btn ghost sm" onClick={() => move(-1)}>◀</button>
        <b>{fmt(date)}{date === todayIso ? ' · ' + l('today') : ''}</b>
        <button className="btn ghost sm" onClick={() => move(1)}>▶</button>
        {date !== todayIso && <button className="btn sm" onClick={() => setDate(todayIso)}>{l('today')}</button>}
        {inRange && <span className="muted">Day {n + 1} / {total} · {done}/{tasks.length} ✓</span>}
      </div>
      {!inRange && <p className="muted">—</p>}
      {tasks.map((t) => (
        <div className={'task' + (ticks[t.key] ? ' dn' : '')} key={t.key}>
          <input type="checkbox" checked={!!ticks[t.key]} onChange={() => toggle(t.key)} />
          <span className={'kind k-' + t.kind}>{lang === 'ta' ? KIND[t.kind][1] : KIND[t.kind][0]}</span>
          <TX lang={lang} v={t.t} />
          {t.kind !== 'read' && <button className="btn ghost sm" disabled={t.kind === 'mistakes' && !mis.length} onClick={() => act(t)}>{t.slot ? l('open') : l('start')}</button>}
        </div>
      ))}
      {inRange && <h4><TX lang={lang} v={['Next 7 days', 'அடுத்த 7 நாட்கள்']} as="span" /></h4>}
      {inRange && (
        <table><tbody>
          {week.map((d) => {
            const m = dayDiff(startIso, d)
            if (m >= total) return null
            const st = dayPlan(m, total, slots, parseIso(d)).filter((t) => t.kind === 'study' || (t.kind === 'reread' && t.key.startsWith('study')))
            return <tr key={d}><td style={{ whiteSpace: 'nowrap' }}>{fmt(d)}</td><td>{st.map((t) => <TX key={t.key} lang={lang} v={t.t} />)}</td></tr>
          })}
        </tbody></table>
      )}
    </div>
  )
}

/* ---------- Plan ---------- */
const PHASES = [
  [0.4, ['Phase 1 – Foundation', 'கட்டம் 1 – அடித்தளம்'], ['Read NCERTs and one standard book per subject. Finish the Learn section once. Read a newspaper daily. Decide your optional subject.', 'NCERT நூல்களையும் ஒவ்வொரு பாடத்துக்கும் ஒரு தரமான நூலையும் படிக்கவும். கற்றல் பகுதியை ஒருமுறை முடிக்கவும். தினமும் செய்தித்தாள் படிக்கவும். விருப்பப் பாடத்தை முடிவு செய்யவும்.']],
  [0.3, ['Phase 2 – Mains GS and optional', 'கட்டம் 2 – முதன்மைத் தேர்வு GS மற்றும் விருப்பப் பாடம்'], ['Cover GS 1 to 4 in depth and complete the optional syllabus. Write two Mains answers a day.', 'GS 1 முதல் 4 வரை ஆழமாகப் படித்து, விருப்பப் பாடத்தை முடிக்கவும். தினமும் இரண்டு முதன்மைத் தேர்வு விடைகள் எழுதவும்.']],
  [0.15, ['Phase 3 – Answer writing and revision', 'கட்டம் 3 – விடை எழுதுதல் மற்றும் மீள்பார்வை'], ['Write one essay a week, revise all notes, and take one subject test every two days.', 'வாரம் ஒரு கட்டுரை எழுதவும், அனைத்துக் குறிப்புகளையும் மீள்பார்வை செய்யவும், இரண்டு நாட்களுக்கு ஒரு பாடத் தேர்வு எழுதவும்.']],
  [0.15, ['Phase 4 – Prelims sprint', 'கட்டம் 4 – முதல்நிலைத் தேர்வு இறுதிப் பயிற்சி'], ['Two full mocks a week, clear your mistakes list, revise current affairs, and practise CSAT three times a week.', 'வாரம் இரண்டு முழு மாதிரித் தேர்வுகள், தவறுகள் பட்டியலை முடித்தல், நடப்பு நிகழ்வுகள் மீள்பார்வை, வாரம் மூன்று முறை CSAT பயிற்சி.']],
]

function Plan(ctx) {
  const { s, update, lang, l } = ctx
  const startD = new Date(), end = new Date(s.examDate), span = Math.max(0, end - startD)
  let acc = 0
  const fmt = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  return (
    <div>
      <Planner {...ctx} />
      <div className="card">
        <h2>{l('plan')}</h2>
        <TX lang={lang} className="muted" v={['UPSC has not announced the 2028 Prelims date yet. A late-May date is assumed here; change it when the calendar is published.', '2028 முதல்நிலைத் தேர்வு தேதியை UPSC இன்னும் அறிவிக்கவில்லை. இங்கு மே மாத இறுதி எனக் கொள்ளப்பட்டுள்ளது; தேர்வு அட்டவணை வெளியானதும் மாற்றவும்.']} />
        <div className="row">
          <input type="date" value={s.examDate} onChange={(e) => e.target.value && update((p) => ({ ...p, examDate: e.target.value }))} />
          <b>{daysTo(s.examDate)} {l('daysLeft')}</b>
        </div>
      </div>
      {PHASES.map(([f, t, d], i) => {
        const a = new Date(startD.getTime() + span * acc)
        acc += f
        const b = new Date(startD.getTime() + span * acc)
        return (
          <div className="card" key={i}>
            <h3><TX lang={lang} v={t} as="span" /></h3>
            <p className="muted">{fmt(a)} → {fmt(b)}</p>
            <TX lang={lang} v={d} />
          </div>
        )
      })}
    </div>
  )
}

/* ---------- Analysis ---------- */
function Analysis({ s, lang, l }) {
  const { a, c } = totals(s)
  const rows = Object.keys(SUBJECTS).map((k) => ({ k, ...(s.stats[k] || { a: 0, c: 0 }) }))
  const weak = rows.filter((r) => r.a >= 5).sort((x, y) => x.c / x.a - y.c / y.a)[0]
  return (
    <div>
      <div className="grid3">
        <div className="card stat"><b>{a}</b><span>{l('answered')}</span></div>
        <div className="card stat"><b>{pct(c, a)}%</b><span>{l('accuracy')}</span></div>
        <div className="card stat"><b>{Object.keys(s.mistakes).length}</b><span>{l('mistakes')}</span></div>
      </div>
      <div className="card">
        {rows.map((r) => (
          <div className="bar" key={r.k}>
            <TX lang={lang} v={SUBJECTS[r.k]} as="span" />
            <div><i style={{ width: pct(r.c, r.a) + '%' }} /></div>
            <span>{r.a ? `${pct(r.c, r.a)}% (${r.c}/${r.a})` : '—'}</span>
          </div>
        ))}
        {weak && <TX lang={lang} className="tip" v={[`Suggestion: your weakest subject is ${SUBJECTS[weak.k][0]}. Re-read it in Learn and practise 20 questions.`, `பரிந்துரை: உங்கள் பலவீனமான பாடம் ${SUBJECTS[weak.k][1]}. கற்றல் பகுதியில் மீண்டும் படித்து 20 வினாக்கள் பயிற்சி செய்யவும்.`]} />}
      </div>
      <div className="card">
        <h3>{l('test')}</h3>
        {s.tests.length === 0 ? <p className="muted">—</p> : (
          <table><tbody>
            {s.tests.map((t, i) => (
              <tr key={i}><td>{new Date(t.date).toLocaleDateString('en-GB')}</td><td>{t.title}</td><td><b>{t.score} / {t.max}</b></td><td className="g">{t.correct}</td><td className="r">{t.wrong}</td><td>{t.skipped}</td></tr>
            ))}
          </tbody></table>
        )}
      </div>
    </div>
  )
}

/* ---------- Account ---------- */
function Account({ user, lang, update }) {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')
  const reset = () => { if (window.confirm('Clear all progress on this device?')) update(() => ({ ...DEF, lang })) }
  if (!supabase) {
    return (
      <div className="card">
        <h2>Account</h2>
        <TX lang={lang} v={['Login is not set up yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel (see README). Until then your progress is saved in this browser.', 'உள்நுழைவு இன்னும் அமைக்கப்படவில்லை. Vercel-இல் VITE_SUPABASE_URL மற்றும் VITE_SUPABASE_ANON_KEY ஆகியவற்றைச் சேர்க்கவும் (README பார்க்கவும்). அதுவரை உங்கள் முன்னேற்றம் இந்த உலாவியில் சேமிக்கப்படும்.']} />
        <button className="btn ghost" onClick={reset}>Reset progress</button>
      </div>
    )
  }
  if (user) {
    return (
      <div className="card">
        <h2>{user.email}</h2>
        <TX lang={lang} v={['Your progress is saved to your account.', 'உங்கள் முன்னேற்றம் உங்கள் கணக்கில் சேமிக்கப்படுகிறது.']} />
        <div className="row"><button className="btn" onClick={() => supabase.auth.signOut()}>Sign out</button><button className="btn ghost" onClick={reset}>Reset progress</button></div>
      </div>
    )
  }
  const run = async (fn) => {
    setMsg('…')
    const { error } = await fn({ email, password: pw })
    setMsg(error ? error.message : 'Done. If email confirmation is on, check your inbox.')
  }
  return (
    <div className="card form">
      <h2>Sign in</h2>
      <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input type="password" placeholder="Password (6+ characters)" value={pw} onChange={(e) => setPw(e.target.value)} />
      <div className="row">
        <button className="btn" onClick={() => run((c) => supabase.auth.signInWithPassword(c))}>Sign in</button>
        <button className="btn ghost" onClick={() => run((c) => supabase.auth.signUp(c))}>Create account</button>
      </div>
      <p className="muted">{msg}</p>
    </div>
  )
}
