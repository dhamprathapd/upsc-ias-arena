import React from 'react'
import { TX, Meter, fmtDate, duration } from '../ui.jsx'
import * as P from '../lib/progress.js'
import { SUBJECTS } from '../data/syllabus.js'
import { topicScores } from '../engine/insight.js'
import { gateCount, PASS } from '../engine/path.js'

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
