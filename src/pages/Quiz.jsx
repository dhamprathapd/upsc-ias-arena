// A running test or practice, and its result. All of its state lives in the saved session,
// so a reload, a closed tab or a trip to another page brings it back exactly as it was.
import React, { useEffect, useMemo } from 'react'
import { TX, cx, Clock, Bubble, Meter } from '../ui.jsx'
import { safeBuild, tableById } from '../engine/bank.js'
import { SUBJECTS } from '../data/syllabus.js'
import { TABLES } from '../data/facts.js'
import { trickFor } from '../data/tricks.js'
import { PASS, nextUp } from '../engine/path.js'
import { topicName } from '../engine/insight.js'

const LETTERS = 'ABCD'

function factText(key) {
  const [tid, i] = key.split('#')
  const tb = tableById(tid)
  const r = tb && tb.rows[i]
  return r ? { k: [r[0], r[1]], v: [r[2], r[3] ?? r[2]] } : null
}

function Result({ ctx, sess, qs }) {
  const { s, lang, t, tt, go, run, closeSession } = ctx
  const f = sess.fin
  const test = sess.mode === 'test'
  const gate = sess.kind === 'gate'
  const pass = gate && f.pct >= PASS
  const next = gate && pass ? nextUp(s) : null
  const weak = f.weak.filter((k) => !k.startsWith('csat:')).map((k) => ({ key: k, text: factText(k) })).filter((x) => x.text).slice(0, 12)
  const by = f.by.filter((b) => b.key !== 'pyq').sort((a, b) => a.c / a.n - b.c / b.n || b.n - a.n)
  const again = () => run.gate(sess.gate)

  return (
    <div className="stack result">
      <section className="sheet pad">
        <TX v={sess.title} lang={lang} className="muted" />
        {gate ? (
          <>
            <h1 className={pass ? 'ok-text' : 'tape-text'}>{t(pass ? 'resultPassed' : 'resultNotYet')}</h1>
            <TX v={tt('gateScore', { c: f.correct, total: f.total, pct: f.pct, pass: PASS })} lang={lang} className="read" />
          </>
        ) : test ? (
          <>
            <h1>{f.score} / {f.max}</h1>
            <p className="muted">{t('scoreLine', { c: f.correct, w: f.wrong, s: f.skipped })}</p>
          </>
        ) : (
          <>
            <h1>{t('practiceDone')}</h1>
            <p className="read">{t('practiceScore', { c: f.correct, total: f.total })}</p>
          </>
        )}

        {gate && pass && next && <TX v={tt('nextOpened', { topic: next.t })} lang={lang} className="read" />}
        {gate && !pass && <TX v={tt('failNext')} lang={lang} className="read" />}
        {sess.kind === 'remedial' && sess.gate && <TX v={tt('remedialDone')} lang={lang} className="read" />}

        <div className="row">
          {gate && pass && next && <button className="btn" onClick={() => { closeSession(`learn/${next.pid}/${next.nid}${next.lesson ? '/' + next.lesson.id : ''}`) }}>{t('openNext')}</button>}
          {gate && !pass && <button className="btn" onClick={() => run.remedial(sess.gate)}>{t('practiseTheseNow')}</button>}
          {sess.kind === 'remedial' && sess.gate && <button className="btn" onClick={again}>{t('takeTestAgain')}</button>}
          {test && !gate && f.weak.length > 0 && sess.kind !== 'pyq' && <button className="btn" onClick={() => run.weak(f.weak)}>{t('practiseWeakNow')}</button>}
          {test && ctx.configured && <button className="btn quiet" onClick={() => closeSession('analysis')}>{t('coachTitle')}</button>}
          <button className="btn quiet" onClick={() => closeSession(sess.from)}>{t('exit')}</button>
        </div>
      </section>

      {test && by.length > 0 && sess.kind !== 'pyq' && (
        <section className="sheet pad">
          <h2>{t('whereToImprove')}</h2>
          <TX v={tt('improveIntro')} lang={lang} className="muted small" />
          <ul className="bars">
            {by.map((b) => (
              <li key={b.key}>
                <TX as="span" v={topicName(b.key)} lang={lang} />
                <Meter value={b.c} max={b.n} />
                <span className="num">{b.c}/{b.n}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {weak.length > 0 && (
        <section className="sheet pad">
          <h2>{t('factsToFix')}</h2>
          <ul className="fixes">
            {weak.map((w) => {
              const trick = trickFor(w.key, TABLES)
              return (
                <li key={w.key}>
                  <TX v={w.text.k} lang={lang} className="fix-k" />
                  <TX v={w.text.v} lang={lang} className="fix-v read" />
                  {trick && <TX v={trick} lang={lang} className="trick" />}
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <details className="sheet pad review" open={qs.length <= 20 || undefined}>
        <summary><h2>{t('reviewAll', { n: qs.length })}</h2></summary>
        <ol className="review-list">
          {qs.map((q, k) => {
            const a = sess.ans[k]
            const right = a === q.answer
            return (
              <li key={k}>
                <TX v={q.q} lang={lang} className="q read" />
                <p><span className="label">{t('yourAnswer')}</span> {a === undefined ? <span className="muted">{t('notAnswered')}</span> : <TX as="span" v={q.options[a]} lang={lang} className={right ? 'ok-text' : 'tape-text'} />}</p>
                {!right && <p><span className="label">{t('rightAnswer')}</span> <TX as="span" v={q.options[q.answer]} lang={lang} className="ok-text" /></p>}
                <TX v={q.explain} lang={lang} className="muted" />
              </li>
            )
          })}
        </ol>
      </details>
    </div>
  )
}

export default function Quiz({ ctx }) {
  const { session: sess, lang, t, tt, pick, answer, goto, review, finishSession, closeSession, saveSession, ask, go } = ctx
  const key = sess ? sess.key : 0
  const finished = !!(sess && sess.fin)
  const qs = useMemo(() => (sess ? sess.questions || sess.ids.map(safeBuild) : []), [key])
  const broken = qs.length === 0 || qs.some((q) => !q)
  const total = qs.length
  const i = sess ? Math.max(0, Math.min(sess.i || 0, total - 1)) : 0
  const test = !!sess && sess.mode === 'test'
  const done = sess ? Object.keys(sess.ans).length : 0
  const rev = (sess && sess.rev) || {}
  const marked = Object.keys(rev).length
  const flag = () => review(i)

  useEffect(() => { if (sess && sess.fin && !sess.seen) saveSession({ ...sess, seen: true }) }, [finished, sess && sess.seen])
  useEffect(() => { window.scrollTo(0, 0) }, [i, finished])
  useEffect(() => {
    if (!sess || finished || broken) return undefined
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.veil')) return
      const tag = String(e.target && e.target.tagName).toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return
      const k = e.key.length === 1 ? e.key.toLowerCase() : ''
      const idx = k ? Math.max('1234'.indexOf(k), 'abcd'.indexOf(k)) : -1
      if (idx >= 0) { e.preventDefault(); answer(i, idx) }
      else if ((e.key === 'ArrowRight' || k === 'j') && i < total - 1) goto(i + 1)
      else if ((e.key === 'ArrowLeft' || k === 'k') && i > 0) goto(i - 1)
      else if (k === 'm' && test) review(i)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [key, finished, broken, i, total, answer, goto, review, test])

  if (!sess) return null
  if (broken) {
    return (
      <section className="sheet pad">
        <TX as="h1" v={tt('sessionBroken')} lang={lang} />
        <button className="btn" onClick={() => closeSession('home')}>{t('exit')}</button>
      </section>
    )
  }
  if (finished) return <Result ctx={ctx} sess={sess} qs={qs} />

  const q = qs[i]
  const mine = sess.ans[i]
  const shown = !test && mine !== undefined
  const mustAll = sess.kind === 'remedial' && !!sess.gate
  const trick = shown && q.fact ? trickFor(q.fact, TABLES) : null

  const submit = async () => {
    const body = tt('submitBody', { done, total, left: total - done })
    const more = marked ? tt('submitMarked', { n: marked }) : null
    if (await ask({ title: tt('submitTitle'), body: more ? { en: body.en + ' ' + more.en, ta: body.ta + ' ' + more.ta } : body, ok: tt('submitOk'), cancel: tt('goBack') })) finishSession()
  }
  const leave = async () => {
    if (await ask({ title: tt('leaveTitle'), body: tt('leaveBody'), ok: tt('leaveOk'), cancel: tt('leaveStay') })) go(sess.from || 'home')
  }
  const exit = async () => {
    if (mustAll && done < total) {
      if (await ask({ title: tt('pauseTitle'), body: tt('pauseBody'), ok: tt('pauseOk'), cancel: tt('leaveStay') })) go(sess.from || 'home')
      return
    }
    closeSession(sess.from)
  }

  return (
    <div className="exam">
      <header className="exambar">
        <b className="exam-title">{pick(sess.title)}</b>
        <span className="muted">{t('qOf', { n: i + 1, total })}</span>
        {test && <Clock deadline={sess.deadline} />}
        <div className="row">
          {test ? (
            <>
              <button className="btn quiet sm" onClick={leave}>{t('leave')}</button>
              <button className="btn sm" onClick={submit}>{t('submitTest')}</button>
            </>
          ) : <button className="btn quiet sm" onClick={exit}>{t('exit')}</button>}
        </div>
      </header>

      <div className={cx('exam-body', (test || mustAll) && 'with-palette')}>
        <section className="sheet ruled question">
          <div className="q-head">
            <TX as="span" v={SUBJECTS[q.subject] || SUBJECTS.pyq} lang={lang} className="kind" />
            {sess.kind === 'gate' && <span className="muted small">{t('passMark', { pct: PASS })}</span>}
          </div>
          <TX v={q.q} lang={lang} className="q read" />
          <ol className="opts">
            {q.options.map((o, k) => {
              const state = test ? (mine === k ? 'sel' : '') : shown ? (k === q.answer ? 'right' : mine === k ? 'bad' : '') : ''
              return (
                <li key={k}>
                  <button className={cx('opt', state)} aria-pressed={mine === k} disabled={shown} onClick={() => answer(i, k)}>
                    <Bubble state={state}>{LETTERS[k]}</Bubble>
                    <TX as="span" v={o} lang={lang} />
                  </button>
                </li>
              )
            })}
          </ol>
          {shown && (
            <div className={cx('explain', mine === q.answer ? 'ok' : 'bad')} role="status">
              <b>{t(mine === q.answer ? 'correct' : 'wrong')}</b>
              <TX v={q.explain} lang={lang} className="read" />
              {trick && <div className="note"><b>{t('shortcut')}</b><TX v={trick} lang={lang} /></div>}
            </div>
          )}
          <div className="row between">
            <span className="row">
              <button className="btn quiet" disabled={i === 0} onClick={() => goto(i - 1)}>{t('previous')}</button>
              {test && <button className={cx('btn quiet', rev[i] && 'flagged')} aria-pressed={!!rev[i]} onClick={flag}>{t(rev[i] ? 'marked' : 'markReview')}</button>}
            </span>
            {i < total - 1 ? <button className="btn" onClick={() => goto(i + 1)}>{t('next')}</button>
              : test ? <button className="btn" onClick={submit}>{t('submitTest')}</button>
                : <button className="btn" disabled={mustAll && done < total} onClick={finishSession}>{t('finish')}</button>}
          </div>
          {mustAll && done < total && <TX v={tt('answerAll', { left: total - done })} lang={lang} className="muted small" />}
          <p className="muted small keys">{t(test ? 'keysHintTest' : 'keysHint')}</p>
        </section>

        {(test || mustAll) && (
          <aside className="palette" aria-label={t('allQuestions')}>
            <div className="palette-grid">
              {qs.map((_, k) => (
                <button key={k} className={cx('bubble', sess.ans[k] !== undefined && 'filled', k === i && 'cur', rev[k] && 'rev')} aria-label={t('qOf', { n: k + 1, total }) + (rev[k] ? ', ' + t('marked') : '')} aria-current={k === i ? 'true' : undefined} onClick={() => goto(k)}>{k + 1}</button>
              ))}
            </div>
            <p className="muted small">{t('answeredOf', { done, total })}</p>
            {test && marked > 0 && <p className="muted small">{t('submitMarked', { n: marked })}</p>}
            {test && <p className="muted small">{t('paletteHelp')}</p>}
          </aside>
        )}
      </div>
    </div>
  )
}
