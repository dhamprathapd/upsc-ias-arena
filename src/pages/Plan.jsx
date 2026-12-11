import React, { useState } from 'react'
import { TX, cx, fmtDate, fmtShortDay } from '../ui.jsx'
import * as P from '../lib/progress.js'
import DaySheet from './DaySheet.jsx'
import { tasksFor, phasesOf, parseIso, dayDiff, addDays } from '../engine/planner.js'

export default function Plan({ ctx }) {
  const { s, lang, t, tt, update, plan, today, dayN } = ctx
  const [date, setDate] = useState(today)
  const n = dayDiff(plan.start, date)
  const move = (d) => setDate(addDays(date, d))
  const week = Array.from({ length: 7 }, (_, i) => ({ date: addDays(date, i + 1), n: n + i + 1 })).filter((x) => x.n >= 0 && x.n < plan.total)
  const phases = phasesOf(plan, dayN)
  const badRange = plan.total <= 0

  const controls = (
    <span className="row">
      <button className="btn quiet sm" onClick={() => move(-1)} aria-label={t('prevDay')}>‹</button>
      <button className="btn quiet sm" onClick={() => setDate(today)} disabled={date === today}>{t('today')}</button>
      <button className="btn quiet sm" onClick={() => move(1)} aria-label={t('nextDay')}>›</button>
    </span>
  )

  return (
    <div className="stack">
      <DaySheet ctx={ctx} date={date} controls={controls} />

      {week.length > 0 && (
        <section className="sheet pad">
          <h2>{t('next7')}</h2>
          <ul className="week">
            {week.map((x) => {
              const st = tasksFor(plan, x.n).filter((k) => k.kind === 'study' || k.kind === 'revise')
              return (
                <li key={x.date}>
                  <button className="linkbtn" onClick={() => setDate(x.date)}>{fmtShortDay(parseIso(x.date), lang)}</button>
                  <div>{st.map((k) => <TX key={k.key} v={k.sub ? { en: `${k.t[0]}: ${k.sub[0]}`, ta: `${k.t[1]}: ${k.sub[1]}` } : k.t} lang={lang} />)}</div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section className="sheet pad">
        <h2>{t('planDates')}</h2>
        <div className="grid2">
          <div>
            <label className="field-label" htmlFor="plan-start">{t('planStart')}</label>
            <input id="plan-start" className="field" type="date" value={plan.start} max={addDays(s.examDate, -1)} onChange={(e) => { if (e.target.value) update((d) => P.setSetting(d, 'planStart', e.target.value)) }} />
            <TX v={tt('planStartHelp')} lang={lang} className="muted small" />
          </div>
          <div>
            <label className="field-label" htmlFor="exam-date">{t('examDate')}</label>
            <input id="exam-date" className="field" type="date" value={s.examDate} onChange={(e) => { if (e.target.value) update((d) => P.setSetting(d, 'examDate', e.target.value)) }} />
            <TX v={tt('examDateHelp')} lang={lang} className="muted small" />
          </div>
        </div>
        {badRange && <TX v={tt('planBadRange')} lang={lang} className="lockline" />}
      </section>

      {!badRange && (
        <section className="sheet pad">
          <h2>{t('phases')}</h2>
          <ol className="phases">
            {phases.map((p, i) => (
              <li key={i} className={cx(p.current && 'current')}>
                <TX as="h3" v={p.t} lang={lang} />
                <p className="muted small">{fmtDate(parseIso(p.from), lang)} – {fmtDate(parseIso(p.to), lang)}{p.current ? ' ' + t('youAreHere') : ''}</p>
                <TX v={p.d} lang={lang} className="read" />
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}
