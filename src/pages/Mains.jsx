import React, { useEffect, useRef, useState } from 'react'
import { TX, cx, Stopwatch, fmtTime } from '../ui.jsx'
import * as P from '../lib/progress.js'
import { PAPERS } from '../data/syllabus.js'
import { ALL_MAINS } from '../data/mains.js'

const wordCount = (x) => (x.trim() ? x.trim().split(/\s+/).length : 0)

// The answer is saved by itself a moment after you stop typing, and again when you leave the page.
function Writer({ q, ctx }) {
  const { s, lang, t, tt, go, update } = ctx
  const saved = s.mains[q.id]
  const [text, setText] = useState(saved ? saved.text : '')
  const [show, setShow] = useState(false)
  const [chk, setChk] = useState({})
  const [savedAt, setSavedAt] = useState(0)
  const [since] = useState(() => Date.now())
  const live = useRef({ text, last: saved ? saved.text : '' })
  live.current.text = text

  const save = (extra) => {
    const cur = live.current
    if (cur.text === cur.last && !extra) return
    cur.last = cur.text
    update((d) => P.saveMains(d, q.id, { text: cur.text, ...(extra || {}) }))
    setSavedAt(Date.now())
  }
  useEffect(() => {
    if (text === live.current.last) return undefined
    const id = setTimeout(() => save(), 800)
    return () => clearTimeout(id)
  }, [text])
  useEffect(() => () => { const cur = live.current; if (cur.text !== cur.last) update((d) => P.saveMains(d, q.id, { text: cur.text })) }, [])

  const wc = wordCount(text)
  const target = q.words <= 150 ? 7 : q.words <= 250 ? 11 : 90
  const score = Object.values(chk).filter(Boolean).length
  const dirty = text !== live.current.last

  return (
    <div className="stack">
      <section className="sheet ruled answer">
        <div className="sheet-pad">
          <button className="btn quiet sm" onClick={() => { save(); go('mains/' + q.paper) }}>{t('backToList')}</button>
          <TX v={q.q} lang={lang} className="q read" />
          <p className="muted small">
            <span className={cx(wc > q.words && 'tape-text')}>{t('wordsOf', { n: wc, max: q.words })}</span>{' '}
            <Stopwatch since={since} /> {t('targetMin', { n: target })}
          </p>
        </div>
        <textarea className="paper" value={text} onChange={(e) => setText(e.target.value)} rows={16} aria-label={t('yourAnswerHere')} placeholder={t('yourAnswerHere')} />
        <div className="sheet-pad row between">
          <span className="muted small" role="status">{dirty ? t('saving') : savedAt ? t('savedAt', { time: fmtTime(savedAt, lang) }) : saved && saved.text ? t('savedEarlier') : ''}</span>
          <span className="row">
            <button className="btn quiet" onClick={() => save()}>{t('save')}</button>
            <button className="btn" onClick={() => { save(); setShow(true) }}>{t('showKeyPoints')}</button>
          </span>
        </div>
      </section>
      {show && (
        <section className="sheet pad">
          <h2>{t('keyPoints')}</h2>
          <TX v={tt('keyPointsIntro')} lang={lang} className="muted small" />
          {q.pts.map((p, i) => (
            <label key={i} className="check">
              <input type="checkbox" checked={!!chk[i]} onChange={(e) => setChk({ ...chk, [i]: e.target.checked })} />
              <TX v={p} lang={lang} />
            </label>
          ))}
          <div className="row between">
            <b>{t('pointsCovered', { n: score, total: q.pts.length })}</b>
            <button className="btn" onClick={() => { save({ score }); go('mains/' + q.paper) }}>{t('saveScore')}</button>
          </div>
        </section>
      )}
    </div>
  )
}

export default function Mains({ ctx }) {
  const { s, lang, t, tt, go, route } = ctx
  const papers = PAPERS.filter((p) => p.mains)
  const pid = papers.some((p) => p.id === route.parts[0]) ? route.parts[0] : 'gs1'
  const q = ALL_MAINS.find((x) => x.id === route.parts[1] && x.paper === pid)
  if (q) return <Writer key={q.id} q={q} ctx={ctx} />
  return (
    <div className="stack">
      <section className="sheet pad">
        <h1>{t('nav_mains')}</h1>
        <TX v={tt('mainsIntro')} lang={lang} className="muted" />
        <div className="chips" role="group">
          {papers.map((p) => <button key={p.id} className={cx('chip', pid === p.id && 'on')} aria-pressed={pid === p.id} onClick={() => go('mains/' + p.id)}><TX as="span" v={p.t} lang={lang} /></button>)}
        </div>
        <ul className="choices">
          {ALL_MAINS.filter((x) => x.paper === pid).map((x) => {
            const sv = s.mains[x.id]
            return (
              <li key={x.id}>
                <div>
                  <TX v={x.q} lang={lang} className="choice-title read" />
                  <span className="muted small">{t('wordLimit', { n: x.words })}{sv && sv.score !== undefined ? ' ' + t('pointsCovered', { n: sv.score, total: x.pts.length }) : sv && sv.text ? ' ' + t('draftSaved') : ''}</span>
                </div>
                <button className="btn sm" onClick={() => go(`mains/${pid}/${x.id}`)}>{t(sv && sv.text ? 'continueWriting' : 'write')}</button>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
