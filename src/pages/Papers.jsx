import React, { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { TX, cx, ls } from '../ui.jsx'
import * as P from '../lib/progress.js'
import { parseImport, parseScore, mergeBank, SCORE_MIN, SCORE_MAX } from '../lib/pyq.js'

const BANK = 'ias-pyq-bank'
const PYQ_URL = 'https://upsc.gov.in/examinations/previous-question-papers'
const PAPER_KEYS = ['gs1', 'csat']
const loadBank = () => { const b = ls.json(BANK); return Array.isArray(b) ? b.filter((q) => q && q.id && q.q && Array.isArray(q.options)) : [] }

// A score box that saves only a finished, possible score (between the lowest and highest marks).
// Nothing is saved while typing: the score is saved when the box is left, Enter is pressed, or the page is closed.
// So typing 250 can never leave 25 behind, and an impossible score is refused in words.
function ScoreBox({ value, label, onSave, t }) {
  const [text, setText] = useState(value)
  const [focus, setFocus] = useState(false)
  const [refused, setRefused] = useState('')
  const [seen, setSeen] = useState(value)
  if (value !== seen) { setSeen(value); if (!focus) { setText(value); setRefused('') } } // changed on another device
  const live = useRef({}); live.current = { text, value, focus, onSave }
  // Leaving while the box still has the cursor: a possible score is not lost.
  // Going to another page of the site ends this box; a refresh or a closed tab gives "pagehide", and the
  // score is then written at once (flushSync), because nothing that waits would still run.
  useEffect(() => {
    const pending = () => { const c = live.current; if (!c.focus) return null; const r = parseScore(c.text); return r.ok && r.value !== c.value ? r.value : null }
    const closing = () => { const v = pending(); if (v !== null) flushSync(() => live.current.onSave(v)) }
    window.addEventListener('pagehide', closing)
    return () => { window.removeEventListener('pagehide', closing); const v = pending(); if (v !== null) live.current.onSave(v) }
  }, [])
  const r = parseScore(text)
  const typing = /^-?\d{0,3}(\.\d{0,2})?$/.test(text.trim()) && !/^-?\d{1,3}(\.\d{1,2})?$/.test(text.trim()) // "-", "96." : not finished yet
  const bad = focus && !r.ok && !typing
  const commit = () => {
    setFocus(false)
    const now = parseScore(text)
    if (now.ok) { setText(now.value); setRefused(''); if (now.value !== value) { setSeen(now.value); onSave(now.value) } }
    else { setRefused(text.trim().slice(0, 12)); setText(value) }
  }
  return (
    <span className="scorebox">
      <input className={cx('field', (bad || refused) && 'bad')} inputMode="decimal" value={text} aria-label={label} aria-invalid={bad || !!refused} placeholder={t('score')}
        onFocus={() => { setFocus(true); setRefused('') }} onChange={(e) => { setText(e.target.value); setRefused('') }} onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }} />
      {refused ? <span className="tape-text small" role="alert">{t('scoreRefused', { v: refused, min: SCORE_MIN, max: SCORE_MAX })}</span>
        : bad && <span className="tape-text small" role="alert">{t('scoreRange', { min: SCORE_MIN, max: SCORE_MAX })}</span>}
    </span>
  )
}

export default function Papers({ ctx }) {
  const { s, lang, t, tt, update, run, ask } = ctx
  const [bank, setBank] = useState(loadBank)
  const [raw, setRaw] = useState('')
  const [msg, setMsg] = useState(null)
  const year0 = new Date().getFullYear()
  const years = Array.from({ length: year0 - 2012 }, (_, i) => year0 - i)
  const setOf = (y, p) => bank.filter((b) => b.year === y && b.paper === p)
  const store = (next) => { setBank(next); if (!ls.set(BANK, JSON.stringify(next))) setMsg({ bad: true, v: tt('importFull') }) }

  const doImport = () => {
    const r = parseImport(raw, year0)
    if (!r.ok) { setMsg({ bad: true, v: tt(r.error === 'json' ? 'importNotJson' : r.error === 'list' ? 'importNotList' : 'importEmpty'), detail: r.error === 'json' ? r.detail : '' }); return }
    if (r.questions.length) { store(mergeBank(bank, r.questions)); setRaw('') }
    setMsg({ bad: r.questions.length === 0, v: tt('importDone', { ok: r.questions.length, skip: r.skipped.length }), skipped: r.skipped.slice(0, 8), more: Math.max(0, r.skipped.length - 8) })
  }
  const readFile = (e) => { const f = e.target.files && e.target.files[0]; if (f) f.text().then(setRaw).catch(() => setMsg({ bad: true, v: tt('importNotJson') })); e.target.value = '' }
  const remove = async (y, p) => {
    if (await ask({ title: tt('deletePaperTitle'), body: tt('deletePaperBody', { year: y, paper: t('paper_' + p) }), ok: tt('delete'), cancel: tt('cancel'), danger: true })) store(bank.filter((b) => !(b.year === y && b.paper === p)))
  }

  return (
    <div className="stack">
      <section className="sheet pad">
        <h1>{t('nav_papers')}</h1>
        <TX v={tt('papersIntro')} lang={lang} className="read" />
        <div className="row"><a className="btn" href={PYQ_URL} target="_blank" rel="noopener noreferrer">{t('openOfficialPapers')}</a></div>
      </section>

      <section className="sheet pad">
        <h2>{t('myScores')}</h2>
        <TX v={tt('scoresIntro', { min: SCORE_MIN, max: SCORE_MAX })} lang={lang} className="muted small" />
        <ul className="years">
          {years.map((y) => (
            <li key={y}>
              <b className="year">{y}</b>
              {PAPER_KEYS.map((p) => {
                const key = `${y}-${p}`
                const qs = setOf(y, p)
                return (
                  <div className="paper-cell" key={p}>
                    <span className="label">{t('paper_' + p)}</span>
                    <ScoreBox value={s.pyq[key] ? s.pyq[key].v : ''} label={`${y} ${t('paper_' + p)}`} t={t} onSave={(v) => update((d) => P.setPyq(d, key, v))} />
                    {qs.length > 0 && (
                      <span className="row">
                        <button className="btn sm" onClick={() => run.paper(qs, p === 'csat', [`UPSC ${y} ${p === 'csat' ? 'CSAT' : 'GS Paper I'}`, `UPSC ${y} ${p === 'csat' ? 'CSAT' : 'பொது அறிவு தாள் I'}`])}>{t(qs.length === 1 ? 'startOne' : 'startN', { n: qs.length })}</button>
                        <button className="btn quiet sm" onClick={() => remove(y, p)}>{t('delete')}</button>
                      </span>
                    )}
                  </div>
                )
              })}
            </li>
          ))}
        </ul>
      </section>

      <section className="sheet pad">
        <h2>{t('importTitle')}</h2>
        <TX v={tt('importIntro')} lang={lang} className="muted" />
        <div className="row">
          <label className="btn quiet sm filebtn">{t('chooseFile')}<input type="file" accept=".json,application/json" onChange={readFile} /></label>
          <a href="/pyq-template.json" download>{t('getTemplate')}</a>
        </div>
        <label className="field-label" htmlFor="pyq-raw">{t('orPaste')}</label>
        <textarea id="pyq-raw" className="field" rows={6} value={raw} onChange={(e) => setRaw(e.target.value)} spellCheck={false} placeholder='[{"year": 2024, "paper": "gs1", "q": "…", "options": ["…", "…", "…", "…"], "answer": "B", "explain": "…"}]' />
        <div className="row"><button className="btn" disabled={!raw.trim()} onClick={doImport}>{t('import')}</button></div>
        {msg && (
          <div className={cx('gate', msg.bad ? 'warn' : 'ok')} role="status">
            <div>
              <TX v={msg.v} lang={lang} />
              {msg.detail && <p className="muted small">{msg.detail}</p>}
              {msg.skipped && msg.skipped.length > 0 && (
                <ul className="plain small">
                  {msg.skipped.map((x) => <li key={x.row}>{t('rowN', { n: x.row })}: {t('skip_' + x.reason)}</li>)}
                  {msg.more > 0 && <li>{t('andMore', { n: msg.more })}</li>}
                </ul>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
