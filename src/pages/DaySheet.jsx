// One day of the plan, drawn as a note sheet with a margin for the ticks.
// Home shows today's sheet and Plan shows any day, both from the same plan, so they cannot disagree.
import React, { useMemo } from 'react'
import { TX, cx, fmtDay, fmtDate } from '../ui.jsx'
import * as P from '../lib/progress.js'
import { tasksFor, parseIso, dayDiff } from '../engine/planner.js'
import { paperPath, passed, needsPractice } from '../engine/path.js'
import { PAPERS } from '../data/syllabus.js'
import { PRELIMS_SUBJECTS } from '../engine/bank.js'

export default function DaySheet({ ctx, date, controls, home }) {
  const { s, plan, lang, t, tt, go, run, update } = ctx
  const n = dayDiff(plan.start, date)
  const tasks = useMemo(() => tasksFor(plan, n), [plan, n])
  const ticks = s.daily[date] || {}
  const paths = useMemo(() => Object.fromEntries(PAPERS.map((p) => [p.id, paperPath(s, p)])), [s.gate, s.done])
  const mistakes = P.mistakeIds(s).length

  // is the unit's topic (and lesson) open yet? if not, what has to be finished first
  const lockOf = (u) => {
    const st = u && paths[u.pid] ? paths[u.pid].find((x) => x.node.id === u.nid) : null
    if (!st) return null
    if (!st.open) return st.lockedBy
    if (st.lessons && u.gate.startsWith('L:')) {
      const it = st.lessons.find((x) => x.gate.key === u.gate)
      if (it && !it.open) { const need = st.lessons.find((x) => x.open && !x.passed); return { pid: u.pid, nid: u.nid, lesson: need ? need.c.id : '', t: need ? need.c.t : st.node.t } }
    }
    return null
  }
  const openUnit = (u) => go(u.pid === 'optional' ? 'learn/optional' : `learn/${u.pid}/${u.nid}${u.gate.startsWith('L:') ? '/' + u.id : ''}`)
  const openLock = (lock) => go(`learn/${lock.pid}/${lock.nid}${lock.lesson ? '/' + lock.lesson : ''}`)

  const row = (task) => {
    const lock = task.unit ? lockOf(task.unit) : null
    const rec = task.gate ? s.gate[task.gate] : null
    let done = P.isOn(ticks[task.key]), auto = false, label = '', act = null, off = false, note = null
    switch (task.kind) {
      case 'read': label = t('open'); act = () => go('news'); break
      case 'study': case 'revise': case 'reread':
        if (lock) { label = t('openFirst'); act = () => openLock(lock) } else { label = t('open'); act = () => openUnit(task.unit) }
        break
      case 'gate':
        auto = true; done = passed(rec)
        if (done) note = tt('passedBest', { pct: rec.b })
        else if (lock) { label = t('openFirst'); act = () => openLock(lock) }
        else if (needsPractice(rec)) { label = t('practiseWeak'); act = () => run.remedial(task.gate); note = tt('lastTry', { pct: rec.l }) }
        else { label = t('startTest'); act = () => run.gate(task.gate) }
        break
      case 'tick': auto = true; done = P.isOn(s.done[task.unit.nid]); label = t('open'); act = () => (lock ? openLock(lock) : openUnit(task.unit)); break
      case 'quiz': label = t('start'); act = () => run.practice({ tables: task.tables }, task.count, tt('dailyQuiz')); break
      case 'test': label = t('start'); act = () => run.test({ tables: task.tables }, task.count, tt('revisionTest'), 'subject'); break
      case 'mistakes': label = t('start'); off = !mistakes; act = () => run.mistakes(15); note = tt(mistakes === 0 ? 'mistakesNone' : mistakes === 1 ? 'mistakesOne' : 'mistakesMany', { n: mistakes }); break
      case 'csat': label = t('start'); act = () => run.csat(15); break
      case 'mains': label = t('open'); act = () => go(task.essay ? 'mains/essay' : 'mains'); break
      case 'mock': label = t('start'); act = () => run.test({ subjects: PRELIMS_SUBJECTS }, task.full ? 100 : 50, tt(task.full ? 'fullMock' : 'halfMock'), 'mock'); break
      default: break
    }
    return (
      <li key={task.key} className={cx('task', done && 'done')}>
        <span className="margin">
          <input type="checkbox" checked={done} disabled={auto} aria-label={t('markDone')} onChange={() => update((d) => P.toggleDaily(d, date, task.key))} />
        </span>
        <div className="task-body">
          <span className={cx('kind', 'k-' + task.kind)}>{t('kind_' + task.kind)}</span>
          <TX v={task.t} lang={lang} className={cx('task-title', task.unit && 'read')} />
          {task.sub && <TX v={task.day ? { en: `${task.sub[0]} (${tt('dayOfUnit', { d: task.day, k: task.days }).en})`, ta: `${task.sub[1]} (${tt('dayOfUnit', { d: task.day, k: task.days }).ta})` } : task.sub} lang={lang} className="task-sub" />}
          {task.unit && <TX v={task.unit.node} lang={lang} className="muted small" />}
          {lock && !done && <TX v={tt('opensAfter', { topic: lock.t })} lang={lang} className="lockline" />}
          {note && <TX v={note} lang={lang} className="muted small" />}
        </div>
        {act && label && <button className="btn quiet sm" disabled={off} onClick={act}>{label}</button>}
      </li>
    )
  }

  const total = tasks.length
  const doneCount = tasks.filter((task) => (task.kind === 'gate' ? passed(s.gate[task.gate]) : task.kind === 'tick' ? P.isOn(s.done[task.unit.nid]) : P.isOn(ticks[task.key]))).length
  const d = parseIso(date)
  const left = Math.max(0, dayDiff(date, plan.exam))

  return (
    <section className="sheet ruled day">
      <header className="sheet-head">
        <div>
          <h1 className="date">{fmtDay(d, lang)}</h1>
          <p className="muted">
            {n >= 0 && n < plan.total ? t('dayOf', { n: n + 1, total: plan.total }) : n < 0 ? t('planStartsOn', { date: fmtDate(parseIso(plan.start), lang) }) : t('afterExam')}
            {home && left > 0 ? ' ' + t('daysToPrelims', { n: left }) : ''}
          </p>
        </div>
        <div className="head-side">
          {total > 0 && <span className="count">{t('doneOf', { done: doneCount, total })}</span>}
          {controls}
        </div>
      </header>
      {total > 0 ? <ol className="tasks">{tasks.map(row)}</ol> : <p className="sheet-pad muted">{t(n < 0 ? 'noPlanBefore' : 'noPlanAfter')}</p>}
    </section>
  )
}
