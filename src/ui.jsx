// Small shared pieces: two-language text, dates, clocks, storage, the confirm dialog.
import React, { useEffect, useRef, useState } from 'react'
import { TEXT } from './data/text.js'

export const cx = (...a) => a.filter(Boolean).join(' ')

// Text is stored as [English, Tamil], { en, ta } or a plain string.
export const norm = (v) => (Array.isArray(v) ? { en: v[0] ?? '', ta: v[1] ?? v[0] ?? '' } : typeof v === 'string' ? { en: v, ta: v } : v && typeof v === 'object' ? { en: v.en ?? '', ta: v.ta ?? v.en ?? '' } : { en: '', ta: '' })
// "{name}" in a text is replaced by vars.name; a two-language value puts the right language in each text
export const fill = (s, vars, side) => (vars ? String(s).replace(/\{(\w+)\}/g, (m, k) => {
  if (!(k in vars)) return m
  const v = vars[k]
  return v !== null && typeof v === 'object' ? norm(v)[side || 'en'] : v
}) : s)

// t('key', vars)  -> one string in the reader's language (Tamil in Tamil mode, otherwise English)
// tt('key', vars) -> both languages, for <TX>, which shows one or both
// pick(pair)      -> one string from a two-language value
export function makeT(lang) {
  const tt = (key, vars) => {
    const o = norm(TEXT[key] ?? key)
    return vars ? { en: fill(o.en, vars, 'en'), ta: fill(o.ta, vars, 'ta') } : o
  }
  const pick = (pair) => { const o = norm(pair); return lang === 'ta' ? o.ta : o.en }
  const t = (key, vars) => pick(tt(key, vars))
  return { t, tt, pick }
}

export function TX({ v, lang, as: Tag = 'div', className, ...rest }) {
  const o = norm(v)
  const same = o.en === o.ta
  return (
    <Tag className={cx('tx', className)} {...rest}>
      {(lang !== 'ta' || same) && <span className="en">{o.en}</span>}
      {lang === 'both' && !same && <span className="ta second" lang="ta">{o.ta}</span>}
      {lang === 'ta' && !same && <span className="ta" lang="ta">{o.ta}</span>}
    </Tag>
  )
}

const loc = (lang) => (lang === 'ta' ? 'ta-IN' : 'en-GB')
export const fmtDate = (d, lang, opts) => d.toLocaleDateString(loc(lang), opts || { day: 'numeric', month: 'short', year: 'numeric' })
export const fmtDay = (d, lang) => fmtDate(d, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
export const fmtShortDay = (d, lang) => fmtDate(d, lang, { weekday: 'short', day: 'numeric', month: 'short' })
export const fmtTime = (ms, lang) => new Date(ms).toLocaleTimeString(loc(lang), { hour: '2-digit', minute: '2-digit' })

// "2 h 15 min" or "15 min"
export const duration = (seconds, t) => { const m = Math.round(seconds / 60); return m >= 60 ? t('durH', { h: Math.floor(m / 60), m: m % 60 }) : t('durM', { m }) }

export function clock(sec) {
  const s = Math.max(0, Math.floor(sec))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60
  const p = (n) => String(n).padStart(2, '0')
  return h ? `${h}:${p(m)}:${p(r)}` : `${p(m)}:${p(r)}`
}

// The current time, refreshed on a timer and whenever the tab comes back into view.
// Clocks are always worked out from this, never by counting ticks, so a sleeping tab cannot slow them.
export function useNow(ms = 500) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!ms) return undefined
    const tick = () => setNow(Date.now())
    const id = setInterval(tick, ms)
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('focus', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); window.removeEventListener('focus', tick) }
  }, [ms])
  return now
}

export function Clock({ deadline, className }) {
  const now = useNow(500)
  const left = Math.max(0, Math.ceil((deadline - now) / 1000))
  return <span className={cx('clock', left <= 300 && 'low', className)} role="timer">{clock(left)}</span>
}

export function Stopwatch({ since }) {
  const now = useNow(1000)
  return <span className="clock" role="timer">{clock((now - since) / 1000)}</span>
}

export const ls = {
  get(k) { try { return window.localStorage.getItem(k) } catch { return null } },
  set(k, v) { try { window.localStorage.setItem(k, v); return true } catch { return false } },
  del(k) { try { window.localStorage.removeItem(k) } catch { /* nothing to do */ } },
  json(k) { try { const v = window.localStorage.getItem(k); return v ? JSON.parse(v) : null } catch { return null } },
}

export function Meter({ value, max = 100, label }) {
  const pct = max ? Math.max(0, Math.min(100, Math.round((100 * value) / max))) : 0
  return <div className="meter" role="img" aria-label={label || `${pct}%`}><i style={{ width: pct + '%' }} /></div>
}

// Small marks for lists: finished, open, locked. Drawn here so they look the same on every device.
export function Mark({ state, label }) {
  if (state === 'ok') return <span className="mark ok" role="img" aria-label={label}><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
  if (state === 'lock') return <span className="mark lock" role="img" aria-label={label}><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><rect x="3" y="7" width="10" height="7.5" rx="1.6" fill="currentColor" /><path d="M5.3 7V5.2a2.7 2.7 0 0 1 5.4 0V7" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg></span>
  return <span className="mark" aria-hidden="true"><svg viewBox="0 0 16 16" width="12" height="12"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg></span>
}

// Answer-sheet bubble, as on the Prelims OMR sheet.
export const Bubble = ({ children, state }) => <span className={cx('bubble', state)} aria-hidden="true">{children}</span>

// Catches a page that failed to load or crashed, so one broken page never blanks the whole site.
export class Catch extends React.Component {
  constructor(props) { super(props); this.state = { failed: false } }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidUpdate(prev) { if (prev.where !== this.props.where && this.state.failed) this.setState({ failed: false }) }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

// One dialog for every "are you sure?". d = { title, body, ok, cancel, danger }; the texts are two-language pairs.
export function Dialog({ d, lang, onClose }) {
  const okRef = useRef(null)
  const cancelRef = useRef(null)
  const { pick } = makeT(lang)
  useEffect(() => {
    const first = d.danger && d.cancel ? cancelRef.current : okRef.current
    if (first) first.focus()
    const key = (e) => { if (e.key === 'Escape') onClose(false) }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return (
    <div className="veil" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(false) }}>
      <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dialog-title">
        <TX as="h2" id="dialog-title" v={d.title} lang={lang} />
        {d.body && <TX v={d.body} lang={lang} className="dialog-body" />}
        <div className="row end">
          {d.cancel && <button ref={cancelRef} className="btn quiet" onClick={() => onClose(false)}>{pick(d.cancel)}</button>}
          <button ref={okRef} className={cx('btn', d.danger && 'danger')} onClick={() => onClose(true)}>{pick(d.ok)}</button>
        </div>
      </div>
    </div>
  )
}
