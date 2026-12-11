import React, { useState } from 'react'
import { TX, cx, fmtDay, fmtDate, fmtTime } from '../ui.jsx'
import * as P from '../lib/progress.js'
import { parseIso } from '../engine/planner.js'
import { useNews, Headline } from '../news.jsx'

export default function News({ ctx }) {
  const { s, lang, t, tt, update, today } = ctx
  const news = useNews()
  const [kind, setKind] = useState('all')
  const items = news.items.filter((x) => kind === 'all' || x.k === kind)
  const days = [...new Set(items.map((x) => x.d))].sort().reverse()
  const read = P.isOn((s.daily[today] || {}).news)

  return (
    <div className="stack">
      <section className="sheet pad">
        <h1>{t('nav_news')}</h1>
        <TX v={tt('newsIntro')} lang={lang} className="muted" />
        <div className="row between">
          <div className="chips" role="group">
            {['all', 'ca', 'upsc'].map((k) => <button key={k} className={cx('chip', kind === k && 'on')} aria-pressed={kind === k} onClick={() => setKind(k)}>{t('news_' + k)}</button>)}
          </div>
          <label className="check inline">
            <input type="checkbox" checked={read} onChange={() => update((d) => P.toggleDaily(d, today, 'news'))} />
            <span>{t('readToday')}</span>
          </label>
        </div>
      </section>

      {news.state === 'loading' && <p className="muted">{t('loading')}</p>}
      {news.old && <div className="gate warn" role="status"><TX v={tt('newsOld', { date: fmtDate(new Date(news.at), lang, { day: 'numeric', month: 'long' }), time: fmtTime(news.at, lang) })} lang={lang} /></div>}
      {news.state === 'off' && <section className="sheet pad"><TX v={tt('newsOffLong')} lang={lang} className="read" /></section>}
      {news.state === 'ok' && !days.length && <section className="sheet pad"><TX v={tt('noNewsLong')} lang={lang} className="read" /></section>}

      {days.map((d) => (
        <section className="sheet pad" key={d}>
          <h2>{fmtDay(parseIso(d), lang)}{d === today ? ' ' + t('todayTag') : ''}</h2>
          <ul className="headlines">{items.filter((x) => x.d === d).map((x) => <Headline key={x.u} x={x} lang={lang} />)}</ul>
        </section>
      ))}

      {news.state === 'ok' && !news.old && (
        <p className="muted small">
          {t(news.stored ? 'newsStored' : 'newsNotStored')}{' '}
          {news.feeds.filter((f) => !f.ok).map((f) => t('feedDown', { id: String(f.id).toUpperCase() })).join(' ')}
        </p>
      )}
    </div>
  )
}
