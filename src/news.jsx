// Headlines from /api/news: loaded once and reused by Home and the Current affairs page.
// Headlines come in Tamil and in English; each one carries its language in "l".
import React, { useEffect, useState } from 'react'
import { fmtDate, ls } from './ui.jsx'
import { parseIso } from './engine/planner.js'

const KEEP = 'ias-arena-news' // the last headlines that loaded, so they can still be read without a connection
const CHOICE = 'ias-arena-newslang' // which headlines the reader chose to see: 'ta', 'en' or 'both'
let memo = null

// The same rule as the news function: 'ta' when at least 3 of every 10 characters are Tamil, 'en' when at least
// 7 of every 10 are Latin letters, '' for anything else (Hindi, Urdu). It is applied here too, so headlines kept
// in this browser from an earlier version are sorted the same way and other languages are not shown.
export function langOf(text) {
  const s = String(text || '')
  const latin = (s.match(/\p{Script=Latin}/gu) || []).length
  const tamil = (s.match(/\p{Script=Tamil}/gu) || []).length
  const other = (s.match(/\p{L}/gu) || []).filter((ch) => !/\p{Script=Latin}|\p{Script=Tamil}/u.test(ch)).length
  const all = latin + tamil + other
  if (all < 3 || other / all > 0.3) return ''
  return tamil / all >= 0.3 ? 'ta' : latin / all >= 0.7 ? 'en' : ''
}

const tidy = (list) => list
  .filter((x) => x && typeof x.t === 'string' && /^https?:\/\//i.test(x.u) && /^\d{4}-\d{2}-\d{2}$/.test(x.d))
  .map((x) => ({ d: x.d, k: x.k, t: x.t, u: x.u, l: langOf(x.t) }))
  .filter((x) => x.l)

export function useNews() {
  const [st, setSt] = useState(memo || { state: 'loading', items: [] })
  useEffect(() => {
    if (memo && Date.now() - memo.at < 600000) { setSt(memo); return undefined }
    let live = true
    fetch('/api/news?days=14', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((j) => {
        if (!j || !Array.isArray(j.items)) throw new Error('unexpected answer')
        const items = tidy(j.items)
        memo = { state: 'ok', items, stored: !!j.stored, feeds: Array.isArray(j.feeds) ? j.feeds : [], at: Date.now() }
        ls.set(KEEP, JSON.stringify({ items: items.slice(0, 500), stored: memo.stored, at: memo.at }))
        if (live) setSt(memo)
      })
      .catch(() => {
        if (!live) return
        const kept = ls.json(KEEP)
        const old = kept && Array.isArray(kept.items) ? tidy(kept.items) : []
        if (old.length) setSt({ state: 'ok', items: old, stored: !!kept.stored, feeds: [], at: kept.at, old: true })
        else setSt({ state: 'off', items: [] })
      })
    return () => { live = false }
  }, [])
  return st
}

// Which headlines to show. The reader's own choice on the Current affairs page is kept in this browser.
// Without a choice: English headlines when the site is in English, Tamil and English otherwise.
export function useHeadlineLang(siteLang) {
  const [own, setOwn] = useState(() => { const v = ls.get(CHOICE); return v === 'ta' || v === 'en' || v === 'both' ? v : '' })
  const choose = (v) => { ls.set(CHOICE, v); setOwn(v) }
  return [own || (siteLang === 'en' ? 'en' : 'both'), choose]
}

// The first n headlines for a small box: the chosen language, or the other one if it has none.
// For "both": Tamil first, then English, about half each.
export function topHeadlines(items, hl, n) {
  const ta = items.filter((x) => x.l === 'ta'), en = items.filter((x) => x.l === 'en')
  if (hl === 'en') return (en.length ? en : ta).slice(0, n)
  if (hl === 'ta') return (ta.length ? ta : en).slice(0, n)
  const a = ta.slice(0, Math.ceil(n / 2))
  const b = en.slice(0, n - a.length)
  return [...a, ...ta.slice(a.length, n - b.length), ...b]
}

const NAMES = { pib: 'PIB', pibta: 'PIB (தமிழ்)', upsc: 'UPSC', air: 'News On AIR' }
export const feedName = (id) => NAMES[id] || String(id).toUpperCase()

export function sourceOf(u) {
  try {
    const h = new URL(u).hostname.replace(/^www\./, '')
    return h === 'pib.gov.in' ? 'PIB' : h === 'upsc.gov.in' ? 'UPSC' : h === 'newsonair.gov.in' ? 'News On AIR' : h
  } catch { return '' }
}

// An English page opened in Tamil through Google Translate. Not offered for PDF files, which it does not translate in place.
export const canTranslate = (x) => x.l === 'en' && !/\.pdf($|[?#])/i.test(x.u)
export const tamilLink = (u) => 'https://translate.google.com/translate?sl=en&tl=ta&u=' + encodeURIComponent(u)

// toTamil: the label of the "read in Tamil" link, or nothing when the reader sees English only.
export function Headline({ x, lang, showDate, toTamil }) {
  return (
    <li className="headline">
      <a href={x.u} target="_blank" rel="noopener noreferrer" lang={x.l}>{x.t}</a>
      <span className="muted">
        {sourceOf(x.u)}{showDate ? ', ' + fmtDate(parseIso(x.d), lang, { day: 'numeric', month: 'short' }) : ''}
        {toTamil && canTranslate(x) && <a className="tr" href={tamilLink(x.u)} target="_blank" rel="noopener noreferrer" lang={lang === 'ta' ? 'ta' : undefined}>{toTamil}</a>}
      </span>
    </li>
  )
}
