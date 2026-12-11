// Headlines from /api/news: loaded once and reused by Home and the Current affairs page.
import React, { useEffect, useState } from 'react'
import { fmtDate, ls } from './ui.jsx'
import { parseIso } from './engine/planner.js'

const KEEP = 'ias-arena-news' // the last headlines that loaded, so they can still be read without a connection
let memo = null

export function useNews() {
  const [st, setSt] = useState(memo || { state: 'loading', items: [] })
  useEffect(() => {
    if (memo && Date.now() - memo.at < 600000) { setSt(memo); return undefined }
    let live = true
    fetch('/api/news?days=14', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((j) => {
        if (!j || !Array.isArray(j.items)) throw new Error('unexpected answer')
        const items = j.items.filter((x) => x && typeof x.t === 'string' && /^https?:\/\//i.test(x.u) && /^\d{4}-\d{2}-\d{2}$/.test(x.d))
        memo = { state: 'ok', items, stored: !!j.stored, feeds: Array.isArray(j.feeds) ? j.feeds : [], at: Date.now() }
        ls.set(KEEP, JSON.stringify({ items: items.slice(0, 400), stored: memo.stored, at: memo.at }))
        if (live) setSt(memo)
      })
      .catch(() => {
        if (!live) return
        const kept = ls.json(KEEP)
        if (kept && Array.isArray(kept.items) && kept.items.length) setSt({ state: 'ok', items: kept.items, stored: !!kept.stored, feeds: [], at: kept.at, old: true })
        else setSt({ state: 'off', items: [] })
      })
    return () => { live = false }
  }, [])
  return st
}

export function sourceOf(u) {
  try {
    const h = new URL(u).hostname.replace(/^www\./, '')
    return h === 'pib.gov.in' ? 'PIB' : h === 'upsc.gov.in' ? 'UPSC' : h === 'newsonair.gov.in' ? 'News On AIR' : h
  } catch { return '' }
}

export function Headline({ x, lang, showDate }) {
  return (
    <li className="headline">
      <a href={x.u} target="_blank" rel="noopener noreferrer">{x.t}</a>
      <span className="muted">{sourceOf(x.u)}{showDate ? ', ' + fmtDate(parseIso(x.d), lang, { day: 'numeric', month: 'short' }) : ''}</span>
    </li>
  )
}
