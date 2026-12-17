import React, { useEffect, useState } from 'react'
import { TX, Meter } from '../ui.jsx'
import * as P from '../lib/progress.js'
import DaySheet from './DaySheet.jsx'
import { nextUp, syllabusProgress, needsPractice, passed, PASS } from '../engine/path.js'
import { loadBoard, topShare, rankCache } from '../lib/board.js'
import { useNews, useHeadlineLang, topHeadlines, Headline } from '../news.jsx'

function RankLine({ ctx }) {
  const { sb, owner, s, t, go, sync } = ctx
  const points = P.summaryOf(s).points
  // reuse the rank loaded a moment ago (here or on the Rank page) unless the points have changed since
  const fresh = () => rankCache.owner === owner && rankCache.points === points && Date.now() - rankCache.at < 120000
  const [r, setR] = useState(() => (fresh() ? { rank: rankCache.rank, total: rankCache.total } : null))
  useEffect(() => {
    if (!sb || owner === 'guest' || sync.state === 'loading') return undefined
    if (fresh()) { setR({ rank: rankCache.rank, total: rankCache.total }); return undefined }
    let live = true
    loadBoard(sb, owner, points).then((b) => { if (live) setR({ rank: b.rank, total: b.total }) }).catch(() => {})
    return () => { live = false }
  }, [sb, owner, sync.state, points])
  return (
    <section className="sheet pad">
      <h2>{t('yourRank')}</h2>
      {owner === 'guest' ? <p className="muted">{t('rankSignIn')}</p>
        : r && r.total ? <p className="big">{t('rankOf', { rank: r.rank, total: r.total })} <span className="muted">{t('topShare', { pct: topShare(r.rank, r.total) })}</span></p>
          : <p className="muted">{t('rankNone')}</p>}
      <button className="btn quiet sm" onClick={() => go('rank')}>{t('openRank')}</button>
    </section>
  )
}

function NoticeBoard({ ctx }) {
  const { t, lang, go } = ctx
  const news = useNews()
  const [hl] = useHeadlineLang(lang)
  const toTamil = hl === 'en' ? '' : t('trLink')
  const notices = topHeadlines(news.items.filter((x) => x.k === 'upsc'), hl, 5)
  const today = topHeadlines(news.items.filter((x) => x.k === 'ca'), hl, 6)
  return (
    <div className="grid2">
      <section className="sheet pad board">
        <h2>{t('noticeBoard')}</h2>
        {news.state === 'loading' ? <p className="muted">{t('loading')}</p>
          : notices.length ? <ul className="headlines">{notices.map((x) => <Headline key={x.u} x={x} lang={lang} showDate toTamil={toTamil} />)}</ul>
            : <p className="muted">{t(news.state === 'off' ? 'newsOff' : 'noNotices')}</p>}
        <a className="btn quiet sm" href="https://upsc.gov.in/" target="_blank" rel="noopener noreferrer">{t('openUpsc')}</a>
      </section>
      <section className="sheet pad">
        <h2>{t('caToday')}</h2>
        {news.state === 'loading' ? <p className="muted">{t('loading')}</p>
          : today.length ? <ul className="headlines">{today.map((x) => <Headline key={x.u} x={x} lang={lang} showDate toTamil={toTamil} />)}</ul>
            : <p className="muted">{t(news.state === 'off' ? 'newsOff' : 'noNews')}</p>}
        <button className="btn quiet sm" onClick={() => go('news')}>{t('openNews')}</button>
      </section>
    </div>
  )
}

export default function Home({ ctx }) {
  const { s, lang, t, tt, go, run, today, plan, dayN } = ctx
  const totals = P.totalsOf(s)
  const prog = syllabusProgress(s)
  const next = nextUp(s)
  const mistakes = P.mistakeIds(s).length
  // topic tests the plan expected by yesterday that are not passed yet
  const behind = plan.units.filter((u, i) => u.gate && plan.e[i] >= 0 && plan.e[i] < dayN && !passed(s.gate[u.gate])).length
  const openNext = () => go(`learn/${next.pid}/${next.nid}${next.lesson ? '/' + next.lesson.id : ''}`)

  return (
    <div className="stack">
      <DaySheet ctx={ctx} date={today} home />

      <div className="grid2">
        <section className="sheet pad">
          <h2>{t('nextToPass')}</h2>
          {next ? (
            <>
              <TX v={next.t} lang={lang} className="big read" />
              <TX v={next.node} lang={lang} className="muted small" />
              <p className="muted">{behind > 0 ? t(behind === 1 ? 'behindOne' : 'behindMany', { n: behind }) : t('onTrack')}</p>
              <div className="row">
                <button className="btn sm" onClick={openNext}>{t('openTopic')}</button>
                {next.gate && (needsPractice(next.rec)
                  ? <button className="btn quiet sm" onClick={() => run.remedial(next.gate.key)}>{t('practiseWeak')}</button>
                  : <button className="btn quiet sm" onClick={() => run.gate(next.gate.key)}>{t('startTest')}</button>)}
              </div>
            </>
          ) : <p className="muted">{t('allPassed')}</p>}
        </section>
        <section className="sheet pad">
          <h2>{t('myMistakesTitle')}</h2>
          <p className="big">{mistakes}</p>
          <TX v={tt(mistakes === 0 ? 'mistakesNone' : mistakes === 1 ? 'mistakesOne' : 'mistakesMany', { n: mistakes })} lang={lang} className="muted" />
          <button className="btn sm" disabled={!mistakes} onClick={() => run.mistakes(20)}>{t('practiseThem')}</button>
        </section>
      </div>

      <NoticeBoard ctx={ctx} />

      <div className="grid2">
        <section className="sheet pad">
          <h2>{t('progress')}</h2>
          <dl className="facts">
            <div><dt>{t('topicsDone')}</dt><dd>{prog.done} / {prog.total}</dd></div>
            <div><dt>{t('accuracy')}</dt><dd>{totals.a ? Math.round((100 * totals.c) / totals.a) + '%' : '0%'}</dd></div>
            <div><dt>{t('answered')}</dt><dd>{totals.a}</dd></div>
          </dl>
          <Meter value={prog.done} max={prog.total} label={t('topicsDone')} />
          <p className="muted small">{t('passRule', { pct: PASS })}</p>
        </section>
        <RankLine ctx={ctx} />
      </div>
    </div>
  )
}
