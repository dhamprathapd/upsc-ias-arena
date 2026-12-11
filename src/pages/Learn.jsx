import React, { useEffect, useMemo, useRef } from 'react'
import { TX, cx, Mark } from '../ui.jsx'
import * as P from '../lib/progress.js'
import { PAPERS, OPTIONALS, READ_TA } from '../data/syllabus.js'
import { TABLES } from '../data/facts.js'
import { TABLE_TRICKS, LESSON_TRICKS } from '../data/tricks.js'
import { paperPath, passed, needsPractice, PASS } from '../engine/path.js'

const tableOf = (id) => TABLES.find((x) => x.id === id)

// A revision table with its memory shortcuts.
function FactTable({ table, lang, t }) {
  const tr = TABLE_TRICKS[table.id]
  return (
    <details className="facts-table">
      <summary><TX as="span" v={table.name} lang={lang} /> <span className="muted">{t('nFacts', { n: table.rows.length })}</span></summary>
      {tr && <div className="note"><b>{t('shortcut')}</b><TX v={tr.tip} lang={lang} /></div>}
      <div className="scroll">
        <table><tbody>
          {table.rows.map((r, i) => (
            <tr key={i}>
              <th scope="row"><TX v={[r[0], r[1]]} lang={lang} /></th>
              <td>
                <TX v={[r[2], r[3] ?? r[2]]} lang={lang} />
                {tr && tr.rows[r[0]] && <TX v={tr.rows[r[0]]} lang={lang} className="trick" />}
              </td>
            </tr>
          ))}
        </tbody></table>
      </div>
    </details>
  )
}

// The test that finishes a lesson or topic, with what to do next.
function GateBox({ gate, rec, ctx, size }) {
  const { t, tt, lang, run } = ctx
  if (passed(rec)) {
    return (
      <div className="gate ok">
        <TX v={tt('gatePassed', { pct: rec.b, n: rec.n })} lang={lang} />
        <button className="btn quiet sm" onClick={() => run.gate(gate.key)}>{t('takeAgain')}</button>
      </div>
    )
  }
  if (needsPractice(rec)) {
    return (
      <div className="gate warn">
        <TX v={tt('gateFailed', { pct: rec.l, pass: PASS })} lang={lang} />
        <button className="btn sm" onClick={() => run.remedial(gate.key)}>{t('practiseWeak')}</button>
      </div>
    )
  }
  return (
    <div className="gate">
      <TX v={tt(rec ? 'gateRetry' : 'gateIntro', { n: size, pass: PASS, pct: rec ? rec.l : 0 })} lang={lang} />
      <button className="btn sm" onClick={() => run.gate(gate.key)}>{t('startTest')}</button>
    </div>
  )
}

export default function Learn({ ctx }) {
  const { s, lang, t, tt, go, route, update, run } = ctx
  const [p0, n0, l0] = route.parts
  const pid = p0 === 'optional' ? 'optional' : PAPERS.some((p) => p.id === p0) ? p0 : 'pre1'
  const paper = PAPERS.find((p) => p.id === pid)
  const paths = useMemo(() => Object.fromEntries(PAPERS.map((p) => [p.id, paperPath(s, p)])), [s.gate, s.done])
  const path = paper ? paths[pid] : []
  const st = paper ? path.find((x) => x.node.id === n0) || path.find((x) => x.open && !x.complete) || path[0] : null
  const bodyRef = useRef(null)
  const lessonRef = useRef(null)

  // on a phone the topic list is above the content: bring the chosen topic or lesson into view
  useEffect(() => {
    const el = l0 && lessonRef.current ? lessonRef.current : n0 && window.innerWidth < 1000 ? bodyRef.current : null
    if (el) el.scrollIntoView({ block: 'start' })
  }, [pid, n0, l0])

  const mark = (x) => <Mark state={x.complete ? 'ok' : x.open ? 'open' : 'lock'} label={t(x.complete ? 'finished' : 'locked')} />

  const list = (
    <nav className="topics" aria-label={t('nav_learn')}>
      {PAPERS.map((p) => {
        const done = paths[p.id].filter((x) => x.complete).length
        return (
          <div key={p.id}>
            <a href={`#/learn/${p.id}`} className={cx('paper', pid === p.id && 'on')} onClick={(e) => { e.preventDefault(); go(`learn/${p.id}`) }}>
              <TX as="span" v={p.t} lang={lang} />
              <span className="muted small">{done}/{p.nodes.length}</span>
            </a>
            {pid === p.id && paths[p.id].map((x) => (
              <a key={x.node.id} href={`#/learn/${p.id}/${x.node.id}`} className={cx('node', st && st.node.id === x.node.id && 'on', !x.open && 'locked')} onClick={(e) => { e.preventDefault(); go(`learn/${p.id}/${x.node.id}`) }}>
                {mark(x)}<TX as="span" v={x.node.t} lang={lang} />
              </a>
            ))}
          </div>
        )
      })}
      <a href="#/learn/optional" className={cx('paper', pid === 'optional' && 'on')} onClick={(e) => { e.preventDefault(); go('learn/optional') }}>
        <TX as="span" v={tt('optionalPaper')} lang={lang} />
      </a>
    </nav>
  )

  if (pid === 'optional') {
    return (
      <div className="learn">
        {list}
        <section className="sheet pad" ref={bodyRef}>
          <TX as="h1" v={tt('optionalTitle')} lang={lang} />
          <TX v={tt('optionalBody')} lang={lang} className="read" />
          <label className="field-label" htmlFor="optional">{t('optionalChoose')}</label>
          <select id="optional" className="field" value={s.optional} onChange={(e) => update((d) => P.setSetting(d, 'optional', e.target.value))}>
            <option value="">{t('notChosen')}</option>
            {OPTIONALS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </section>
      </div>
    )
  }

  const node = st.node
  const tables = TABLES.filter((x) => x.nodes.includes(node.id))

  return (
    <div className="learn">
      {list}
      <section className="sheet pad" ref={bodyRef}>
        <TX v={paper.info} lang={lang} className="muted small" />
        <TX as="h1" v={node.t} lang={lang} />

        {!st.open && (
          <div className="gate lockbox">
            <TX v={tt('topicLocked', { topic: st.lockedBy.t })} lang={lang} />
            <button className="btn sm" onClick={() => go(`learn/${st.lockedBy.pid}/${st.lockedBy.nid}`)}>{t('goThere')}</button>
          </div>
        )}

        <h2>{t(st.open ? 'whatToStudy' : 'whatItCovers')}</h2>
        <ul className="read">{node.pts.map((p, i) => <li key={i}><TX v={p} lang={lang} /></li>)}</ul>

        {st.open && (
          <>
            <h2>{t('books')}</h2>
            <TX v={[node.read, READ_TA[node.read] || node.read]} lang={lang} className="read read-books" />

            {st.lessons && (
              <>
                <h2>{t('lessons')} <span className="muted">{st.lessons.filter((x) => x.passed).length}/{st.lessons.length}</span></h2>
                <TX v={tt('lessonRule', { pass: PASS })} lang={lang} className="muted" />
                {st.lessons.map((it, i) => {
                  const isOpen = it.open
                  const startOpen = l0 ? l0 === it.c.id : isOpen && !it.passed
                  const tricks = LESSON_TRICKS[it.c.id] || []
                  return (
                    <details key={it.c.id} className={cx('lesson', !isOpen && 'locked')} open={startOpen || undefined} ref={l0 === it.c.id ? lessonRef : undefined}>
                      <summary>
                        <Mark state={it.passed ? 'ok' : isOpen ? 'open' : 'lock'} label={t(it.passed ? 'finished' : 'locked')} />
                        <span className="num">{i + 1}.</span>
                        <TX as="span" v={it.c.t} lang={lang} />
                        {it.passed && <span className="muted small">{it.rec.b}%</span>}
                      </summary>
                      {!isOpen ? <TX v={tt('lessonLocked', { n: i })} lang={lang} className="muted" /> : (
                        <>
                          {tricks.length > 0 && (
                            <div className="note">
                              <b>{t('shortcuts')}</b>
                              <ul>{tricks.map((x, k) => <li key={k}><TX v={x} lang={lang} /></li>)}</ul>
                            </div>
                          )}
                          <ul className="read">{it.c.pts.map((p, k) => <li key={k}><TX v={p} lang={lang} /></li>)}</ul>
                          {(it.c.tables || []).length > 0 && <h3>{t('factsForTest')}</h3>}
                          {(it.c.tables || []).map((id) => tableOf(id)).filter(Boolean).map((tb) => <FactTable key={tb.id} table={tb} lang={lang} t={t} />)}
                          <GateBox gate={it.gate} rec={it.rec} ctx={ctx} size={it.gate.size} />
                          <div className="row">
                            <button className="btn quiet sm" onClick={() => run.practice({ tables: it.c.tables }, 12, it.c.t)}>{t('practiseLesson')}</button>
                          </div>
                        </>
                      )}
                    </details>
                  )
                })}
              </>
            )}

            {!st.lessons && tables.length > 0 && (
              <>
                <h2>{t('revision')}</h2>
                {tables.map((tb) => <FactTable key={tb.id} table={tb} lang={lang} t={t} />)}
              </>
            )}

            {st.mode === 'test' && <><h2>{t('topicTest')}</h2><GateBox gate={st.gate} rec={st.rec} ctx={ctx} size={st.gate.size} /></>}
            {st.mode === 'manual' && (
              <div className={cx('gate', st.complete && 'ok')}>
                <TX v={tt(st.complete ? 'manualDone' : 'manualIntro')} lang={lang} />
                <button className={cx('btn sm', st.complete && 'quiet')} onClick={() => update((d) => P.setFlag(d, 'done', node.id, !P.isOn(d.done[node.id])))}>{t(st.complete ? 'unmark' : 'markStudied')}</button>
              </div>
            )}

            <div className="row">
              {!st.lessons && tables.length > 0 && <button className="btn quiet sm" onClick={() => run.practice({ tables: tables.map((x) => x.id) }, 15, node.t)}>{t('practiseTopic')}</button>}
              {node.gens && <button className="btn quiet sm" onClick={() => run.csat(15, node.gens, node.t)}>{t('practiseTopic')}</button>}
              {paper.mains && <button className="btn quiet sm" onClick={() => go('mains/' + paper.id)}>{t('writeAnswer')}</button>}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
