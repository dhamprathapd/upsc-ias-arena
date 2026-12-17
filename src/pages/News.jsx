import React, { useState } from 'react'
import { TX, cx, fmtDay, fmtDate, fmtTime } from '../ui.jsx'
import * as P from '../lib/progress.js'
import { parseIso } from '../engine/planner.js'
import { useNews, useHeadlineLang, feedName, Headline } from '../news.jsx'

const LANGS = [['ta', 'தமிழ்'], ['en', 'English']] // the two headline languages, each named in its own script

export default function News({ ctx }) {
  const { s, lang, t, tt, update, today } = ctx
  const news = useNews()
  const [kind, setKind] = useState('all')
  const [hl, setHl] = useHeadlineLang(lang)
  const ofKind = news.items.filter((x) => kind === 'all' || x.k === kind)
  const has = { ta: ofKind.some((x) => x.l === 'ta'), en: ofKind.some((x) => x.l === 'en') }
  // a single language with no headline at all: the other language is shown, with a line that says so
  const missing = news.state === 'ok' && hl !== 'both' && !has[hl] && has[hl === 'ta' ? 'en' : 'ta'] ? hl : ''
  const show = missing ? [missing === 'ta' ? 'en' : 'ta'] : hl === 'both' ? ['ta', 'en'] : [hl]
  const items = ofKind.filter((x) => show.includes(x.l))
  const days = [...new Set(items.map((x) => x.d))].sort().reverse()
  const read = P.isOn((s.daily[today] || {}).news)
  const toTamil = hl === 'en' ? '' : t('trLink')

  return (
    <div className="stack">
      <section className="sheet pad">
        <h1>{t('nav_news')}</h1>
        <TX v={tt('newsIntro')} lang={lang} className="muted" />
        <div className="row between">
          <div className="chips" role="group" aria-label={t('newsLang')}>
            {[...LANGS, ['both', t('langBoth')]].map(([k, name]) => <button key={k} className={cx('chip', hl === k && 'on')} aria-pressed={hl === k} lang={k === 'both' ? undefined : k} onClick={() => setHl(k)}>{name}</button>)}
          </div>
          <label className="check inline">
            <input type="checkbox" checked={read} onChange={() => update((d) => P.toggleDaily(d, today, 'news'))} />
            <span>{t('readToday')}</span>
          </label>
        </div>
        <div className="chips" role="group" aria-label={t('newsKind')}>
          {['all', 'ca', 'upsc'].map((k) => <button key={k} className={cx('chip', kind === k && 'on')} aria-pressed={kind === k} onClick={() => setKind(k)}>{t('news_' + k)}</button>)}
        </div>
        {toTamil && has.en && <TX v={tt('trNote')} lang={lang} className="muted small" />}
      </section>

      {news.state === 'loading' && <p className="muted">{t('loading')}</p>}
      {news.old && <div className="gate warn" role="status"><TX v={tt('newsOld', { date: fmtDate(new Date(news.at), lang, { day: 'numeric', month: 'long' }), time: fmtTime(news.at, lang) })} lang={lang} /></div>}
      {news.state === 'off' && <section className="sheet pad"><TX v={tt('newsOffLong')} lang={lang} className="read" /></section>}
      {news.state === 'ok' && !days.length && <section className="sheet pad"><TX v={tt('noNewsLong')} lang={lang} className="read" /></section>}
      {missing && <div className="gate" role="status"><TX v={tt(missing === 'ta' ? 'newsNoTamil' : 'newsNoEnglish')} lang={lang} /></div>}

      {days.map((d) => (
        <section className="sheet pad" key={d}>
          <h2>{fmtDay(parseIso(d), lang)}{d === today ? ' ' + t('todayTag') : ''}</h2>
          {show.map((l) => {
            const list = items.filter((x) => x.d === d && x.l === l)
            if (!list.length) return null
            return (
              <div className="hlgroup" key={l}>
                {show.length > 1 && <h3 lang={l}>{l === 'ta' ? 'தமிழ்' : 'English'}</h3>}
                <ul className="headlines">{list.map((x) => <Headline key={x.u} x={x} lang={lang} toTamil={toTamil} />)}</ul>
              </div>
            )
          })}
        </section>
      ))}

      {news.state === 'ok' && !news.old && (
        <p className="muted small">
          {t(news.stored ? 'newsStored' : 'newsNotStored')}{' '}
          {news.feeds.filter((f) => !f.ok && (!f.backup || f.used)).map((f) => t('feedDown', { id: feedName(f.id) })).join(' ')}
        </p>
      )}
    </div>
  )
}
