import React from 'react'
import { TX } from '../ui.jsx'
import { SUBJECTS } from '../data/syllabus.js'
import { poolSize, minutesFor, PRELIMS_SUBJECTS } from '../engine/bank.js'

export default function Tests({ ctx }) {
  const { lang, t, tt, run } = ctx
  const all = poolSize({ subjects: PRELIMS_SUBJECTS }).facts
  const gs = [['fullMock', 100], ['halfMock', 50], ['quickTest', 20]].map(([key, n]) => ({ key, n: Math.min(n, all) }))
  const csat = [['csatFull', 80], ['csatQuick', 20]]

  return (
    <div className="stack">
      <section className="sheet pad">
        <h1>{t('nav_tests')}</h1>
        <TX v={tt('testsIntro')} lang={lang} className="muted" />

        <h2>{t('prelimsGs')}</h2>
        <TX v={tt('gsRule')} lang={lang} className="muted small" />
        <ul className="choices">
          {gs.map((x) => (
            <li key={x.key}>
              <div><TX v={tt(x.key)} lang={lang} className="choice-title" /><span className="muted small">{t('qAndMin', { n: x.n, min: minutesFor(x.n, false) })}</span></div>
              <button className="btn sm" onClick={() => run.test({ subjects: PRELIMS_SUBJECTS }, x.n, tt(x.key), 'mock')}>{t('start')}</button>
            </li>
          ))}
        </ul>

        <h2>{t('csatPaper')}</h2>
        <TX v={tt('csatRule')} lang={lang} className="muted small" />
        <ul className="choices">
          {csat.map(([key, n]) => (
            <li key={key}>
              <div><TX v={tt(key)} lang={lang} className="choice-title" /><span className="muted small">{t('qAndMin', { n, min: minutesFor(n, true) })}</span></div>
              <button className="btn sm" onClick={() => run.csatTest(n, tt(key))}>{t('start')}</button>
            </li>
          ))}
        </ul>

        <h2>{t('subjectTests')}</h2>
        <TX v={tt('subjectRule')} lang={lang} className="muted small" />
        <ul className="choices">
          {PRELIMS_SUBJECTS.map((k) => {
            const n = Math.min(25, poolSize({ subjects: [k] }).facts)
            return (
              <li key={k}>
                <div><TX v={SUBJECTS[k]} lang={lang} className="choice-title" /><span className="muted small">{t('qAndMin', { n, min: minutesFor(n, false) })}</span></div>
                <button className="btn sm" onClick={() => run.test({ subjects: [k] }, n, [SUBJECTS[k][0] + ' test', SUBJECTS[k][1] + ' தேர்வு'], 'subject')}>{t('start')}</button>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
