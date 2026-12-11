import React, { useState } from 'react'
import { TX, cx } from '../ui.jsx'
import * as P from '../lib/progress.js'
import { SUBJECTS } from '../data/syllabus.js'
import { poolSize } from '../engine/bank.js'
import { weakTopics } from '../engine/insight.js'

const KEYS = Object.keys(SUBJECTS).filter((k) => k !== 'pyq')

export default function Practice({ ctx }) {
  const { s, lang, t, tt, run } = ctx
  const [sub, setSub] = useState('polity')
  const [n, setN] = useState(10)
  const sizes = Object.fromEntries(KEYS.filter((k) => k !== 'csat').map((k) => [k, poolSize({ subjects: [k] })]))
  const have = sub === 'csat' ? Infinity : sizes[sub].questions
  const real = Math.min(n, have)
  const mistakes = P.mistakeIds(s).length
  const weak = weakTopics(s).filter((w) => !w.key.startsWith('csat:')).slice(0, 4)

  return (
    <div className="stack">
      <section className="sheet pad">
        <h1>{t('nav_practice')}</h1>
        <TX v={tt('practiceIntro')} lang={lang} className="muted" />
        <h2>{t('subject')}</h2>
        <div className="chips" role="group" aria-label={t('subject')}>
          {KEYS.map((k) => (
            <button key={k} className={cx('chip', sub === k && 'on')} aria-pressed={sub === k} onClick={() => setSub(k)}>
              <TX as="span" v={SUBJECTS[k]} lang={lang} />
              <span className="muted small">{k === 'csat' ? t('unlimited') : sizes[k].questions}</span>
            </button>
          ))}
        </div>
        <h2>{t('howMany')}</h2>
        <div className="chips" role="group" aria-label={t('howMany')}>
          {[10, 20, 30].map((k) => <button key={k} className={cx('chip', n === k && 'on')} aria-pressed={n === k} onClick={() => setN(k)}>{k}</button>)}
        </div>
        {real < n && <TX v={tt('onlyN', { n: have, subject: SUBJECTS[sub] })} lang={lang} className="lockline" />}
        <div className="row">
          <button className="btn" onClick={() => (sub === 'csat' ? run.csat(n) : run.practice({ subjects: [sub] }, n, SUBJECTS[sub]))}>{t('startN', { n: real })}</button>
        </div>
      </section>

      <div className="grid2">
        <section className="sheet pad">
          <h2>{t('myMistakesTitle')}</h2>
          <TX v={tt(mistakes === 0 ? 'mistakesNone' : mistakes === 1 ? 'mistakesOne' : 'mistakesMany', { n: mistakes })} lang={lang} className="muted" />
          <button className="btn sm" disabled={!mistakes} onClick={() => run.mistakes(20)}>{t('practiseThem')}</button>
        </section>
        <section className="sheet pad">
          <h2>{t('weakTopics')}</h2>
          {weak.length ? (
            <>
              <ul className="plain">{weak.map((w) => <li key={w.key}><TX as="span" v={w.name} lang={lang} /> <span className="muted">{w.pct}%</span></li>)}</ul>
              <button className="btn sm" onClick={() => run.practice({ tables: weak.map((w) => w.key) }, 15, tt('weakPractice'))}>{t('practiseThem')}</button>
            </>
          ) : <TX v={tt('weakNone')} lang={lang} className="muted" />}
        </section>
      </div>
    </div>
  )
}
