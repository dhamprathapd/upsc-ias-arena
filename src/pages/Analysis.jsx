import React, { useEffect, useState } from 'react'
import { TX, Meter, cx, fmtDate, fmtTime, duration } from '../ui.jsx'
import * as P from '../lib/progress.js'
import { SUBJECTS } from '../data/syllabus.js'
import { topicScores } from '../engine/insight.js'
import { gateCount, passed, PASS } from '../engine/path.js'
import { dayDiff } from '../engine/planner.js'
import { COACH_MIN, coachInput, coachStatus, askCoach, loadCoach, saveCoach } from '../lib/coach.js'

// The AI coach: sends the person's scores (numbers and topic keys only) to /api/coach and shows the answer.
// The last answer is kept in this browser, so it is there again on the next visit without a new call.
function Coach({ ctx }) {
  const { s, sb, owner, configured, lang, t, tt, plan, dayN, today } = ctx
  const [saved, setSaved] = useState(() => loadCoach(owner))
  const [state, setState] = useState({ busy: false, kind: '', limit: 0 })
  const [info, setInfo] = useState(null) // { ready, missing, limit } from the site
  useEffect(() => { setSaved(loadCoach(owner)); setState({ busy: false, kind: '', limit: 0 }) }, [owner])
  useEffect(() => {
    if (!configured) return undefined
    let live = true
    coachStatus().then((x) => { if (live) setInfo(x) }).catch(() => {})
    return () => { live = false }
  }, [configured])

  const answered = P.totalsOf(s).a
  const usedUp = !!saved && saved.left === 0 && String(saved.day) === today
  const ask = async () => {
    if (state.busy) return
    setState({ busy: true, kind: '', limit: 0 })
    try {
      const behind = plan.units.filter((u, i) => u.gate && plan.e[i] >= 0 && plan.e[i] < dayN && !passed(s.gate[u.gate])).length
      const out = await askCoach(sb, coachInput(s, { lang, daysLeft: Math.max(0, dayDiff(today, plan.exam)), planDay: Math.min(plan.total, Math.max(0, dayN + 1)), planTotal: plan.total, behind }))
      const next = { report: out.report, at: Date.parse(out.at) || Date.now(), left: out.left, limit: out.limit, day: today }
      saveCoach(owner, next); setSaved(next)
      setState({ busy: false, kind: '', limit: 0 })
    } catch (e) {
      setState({ busy: false, kind: e.kind || 'failed', limit: e.limit || 0 })
    }
  }

  const off = !configured ? 'coachGuest' : info && !info.ready ? (info.missing === 'secret_key' ? 'coachSetup' : 'coachOff') : ''
  const problem = state.kind === 'offline' ? tt('coachOffline') : state.kind === 'sign_in' ? tt('coachSignIn') : state.kind === 'limit' ? tt('coachLimit', { n: state.limit || (info && info.limit) || 3 })
    : state.kind === 'ai_key' ? tt('coachOff') : state.kind === 'setup' ? tt('coachSetup') : state.kind === 'no_data' ? tt('coachNeedData', { n: COACH_MIN }) : state.kind ? tt('coachFailed') : null
  const r = saved && saved.report

  return (
    <section className="sheet pad coach">
      <h2>{t('coachTitle')}</h2>
      <TX v={tt('coachIntro')} lang={lang} className="muted" />
      {off ? <TX v={tt(off)} lang={lang} className="lockline" /> : answered < COACH_MIN ? <TX v={tt('coachNeedData', { n: COACH_MIN })} lang={lang} className="lockline" /> : (
        <>
          <div className="row">
            <button className="btn" disabled={state.busy || usedUp} onClick={ask}>{t(r ? 'coachAgain' : 'coachAsk')}</button>
            {saved && String(saved.day) === today && typeof saved.left === 'number' && <span className="muted small">{t('coachLeft', { n: saved.left })}</span>}
          </div>
          {state.busy && <p className="muted" role="status">{t('coachBusy')}</p>}
          {usedUp && !state.busy && !problem && <TX v={tt('coachLimit', { n: saved.limit || 3 })} lang={lang} className="muted small" />}
          {problem && <div className="gate warn" role="alert"><TX v={problem} lang={lang} /></div>}
        </>
      )}
      {r && (
        <div className={cx('coach-report', state.busy && 'dim')}>
          <p className="read">{r.summary}</p>
          {r.strengths.length > 0 && <><h3>{t('coachStrong')}</h3><ul>{r.strengths.map((x, i) => <li key={i} className="read">{x}</li>)}</ul></>}
          {r.weak.length > 0 && (
            <>
              <h3>{t('coachWeak')}</h3>
              <ul className="plain coach-weak">
                {r.weak.map((x, i) => (
                  <li key={i}>
                    <b>{x.topic}</b>
                    {x.why && <p className="read"><span className="label">{t('coachWhy')}</span> {x.why}</p>}
                    {x.action && <p className="read"><span className="label">{t('coachDo')}</span> {x.action}</p>}
                  </li>
                ))}
              </ul>
            </>
          )}
          {r.plan.length > 0 && (
            <>
              <h3>{t('coachPlan')}</h3>
              <ol className="plain coach-plan">
                {r.plan.map((d) => <li key={d.day}><b>{t('coachDay', { n: d.day })}</b><ul>{d.tasks.map((x, i) => <li key={i} className="read">{x}</li>)}</ul></li>)}
              </ol>
            </>
          )}
          {r.tip && <><h3>{t('coachTip')}</h3><p className="read">{r.tip}</p></>}
          <p className="muted small">{t('coachMadeAt', { date: fmtDate(new Date(saved.at), lang, { day: 'numeric', month: 'long' }), time: fmtTime(saved.at, lang) })}</p>
        </div>
      )}
    </section>
  )
}

export default function Analysis({ ctx }) {
  const { s, lang, t, tt, run, go } = ctx
  const st = P.statsOf(s)
  const totals = P.totalsOf(s)
  const subjects = Object.keys(SUBJECTS).map((k) => ({ k, ...(st[k] || { a: 0, c: 0 }) }))
  const topics = topicScores(s)
  const weak = topics.filter((x) => x.pct < PASS)
  const strong = topics.filter((x) => x.pct >= PASS)
  const tried = subjects.filter((x) => x.a >= 5).sort((x, y) => x.c / x.a - y.c / y.a)[0]
  const practise = (w) => (w.key.startsWith('csat:') ? run.csat(15, [w.key.slice(5)], w.name) : run.practice({ tables: [w.key] }, 15, w.name))

  return (
    <div className="stack">
      <section className="sheet pad">
        <h1>{t('nav_analysis')}</h1>
        <dl className="facts">
          <div><dt>{t('answered')}</dt><dd>{totals.a}</dd></div>
          <div><dt>{t('accuracy')}</dt><dd>{totals.a ? Math.round((100 * totals.c) / totals.a) : 0}%</dd></div>
          <div><dt>{t('topicsPassed')}</dt><dd>{P.masteredCount(s)} / {gateCount()}</dd></div>
          <div><dt>{t('myMistakesTitle')}</dt><dd>{P.mistakeIds(s).length}</dd></div>
          <div><dt>{t('pagesRead')}</dt><dd>{P.readingTotals(s).pages}</dd></div>
          <div><dt>{t('readTime')}</dt><dd>{duration(P.readingTotals(s).seconds, t)}</dd></div>
        </dl>
      </section>

      <Coach ctx={ctx} />

      <section className="sheet pad">
        <h2>{t('whereToImprove')}</h2>
        {weak.length ? (
          <>
            <TX v={tt('weakIntro', { pass: PASS })} lang={lang} className="muted" />
            <ul className="choices">
              {weak.slice(0, 8).map((w) => (
                <li key={w.key}>
                  <div className="grow">
                    <TX v={w.name} lang={lang} className="choice-title" />
                    <Meter value={w.c} max={w.a} />
                    <span className="muted small">{t('rightOf', { c: w.c, a: w.a, pct: w.pct })}</span>
                  </div>
                  <button className="btn sm" onClick={() => practise(w)}>{t('practise')}</button>
                </li>
              ))}
            </ul>
          </>
        ) : <TX v={tt(topics.length ? 'weakNoneGood' : 'weakNone')} lang={lang} className="muted" />}
        {tried && <TX v={tt('weakestSubject', { subject: SUBJECTS[tried.k] })} lang={lang} className="read" />}
        {strong.length > 0 && <p className="muted small">{t('strongCount', { n: strong.length })}</p>}
      </section>

      <section className="sheet pad">
        <h2>{t('bySubject')}</h2>
        <ul className="bars">
          {subjects.map((r) => (
            <li key={r.k}>
              <TX as="span" v={SUBJECTS[r.k]} lang={lang} />
              <Meter value={r.c} max={r.a} />
              <span className="num">{r.a ? `${Math.round((100 * r.c) / r.a)}% (${r.c}/${r.a})` : t('none')}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="sheet pad">
        <h2>{t('testHistory')}</h2>
        {s.tests.length === 0 ? (
          <>
            <p className="muted">{t('noTests')}</p>
            <button className="btn quiet sm" onClick={() => go('tests')}>{t('nav_tests')}</button>
          </>
        ) : (
          <div className="scroll">
            <table>
              <thead><tr><th scope="col">{t('dateCol')}</th><th scope="col">{t('testCol')}</th><th scope="col" className="num">{t('score')}</th><th scope="col" className="num">{t('correct')}</th><th scope="col" className="num">{t('wrong')}</th><th scope="col" className="num">{t('skipped')}</th></tr></thead>
              <tbody>
                {s.tests.map((x) => (
                  <tr key={x.id}>
                    <td>{fmtDate(new Date(x.date), lang)}</td>
                    <th scope="row"><TX as="span" v={x.title} lang={lang} /></th>
                    <td className="num">{x.score} / {x.max}</td>
                    <td className="num ok-text">{x.correct}</td>
                    <td className="num tape-text">{x.wrong}</td>
                    <td className="num">{x.skipped}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
