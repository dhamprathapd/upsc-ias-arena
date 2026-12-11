// The reading room: one PDF from the person's own shelf, one page at a time.
// Comfort colours tint the page to the site's paper (day) or slate (night), the page last open is
// remembered, and pages and minutes read are recorded with the rest of the progress.
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { TX, cx } from '../ui.jsx'
import * as P from '../lib/progress.js'
import { shelfGet, loadPdf, closePdf } from '../lib/shelf.js'
import { lookup, cleanWord } from '../lib/dictionary.js'

export const READ_AFTER = 8 // seconds a page must be open to count as read
const IDLE_AFTER = 300 // seconds without any movement before the clock stops (a dense page can take a few minutes)
const SAVE_EVERY = 20 // seconds between saves of the reading record
const MAX_PIXELS = 12e6 // keeps a zoomed page within what a small phone can draw

// The page number can be typed; it is used when Enter is pressed or the box is left.
function PageBox({ page, total, onGo, label }) {
  const [text, setText] = useState(String(page))
  useEffect(() => { setText(String(page)) }, [page])
  const commit = () => { const n = parseInt(text, 10); if (n >= 1 && n <= total) onGo(n); else setText(String(page)) }
  return <input className="field" inputMode="numeric" aria-label={label} value={text} onChange={(e) => setText(e.target.value.replace(/[^0-9]/g, '').slice(0, 5))} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit() } }} />
}

function Dictionary({ ctx, word, onClose }) {
  const { t, tt, lang } = ctx
  const [text, setText] = useState(word)
  const [st, setSt] = useState({ state: 'idle' })
  const find = useCallback((w) => {
    const clean = cleanWord(w)
    if (!clean) return
    setSt({ state: 'loading', word: clean })
    lookup(clean).then((r) => setSt(r ? { state: 'ok', word: clean, r } : { state: 'none', word: clean })).catch(() => setSt({ state: 'offline', word: clean }))
  }, [])
  useEffect(() => { if (word) { setText(word); find(word) } }, [word, find])
  return (
    <aside className="dict" aria-label={t('dictionary')}>
      <div className="row between">
        <h2>{t('dictionary')}</h2>
        <button className="btn quiet sm" onClick={onClose}>{t('closePanel')}</button>
      </div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); find(text) }}>
        <input className="field grow" value={text} onChange={(e) => setText(e.target.value)} aria-label={t('dictWord')} placeholder={t('dictWord')} maxLength={40} autoCapitalize="none" spellCheck={false} />
        <button className="btn sm" type="submit">{t('lookUp')}</button>
      </form>
      <div role="status" className="dict-body">
        {st.state === 'idle' && <TX v={tt('dictHelp')} lang={lang} className="muted" />}
        {st.state === 'loading' && <p className="muted">{t('loading')}</p>}
        {st.state === 'none' && <TX v={tt('dictNone', { word: st.word })} lang={lang} />}
        {st.state === 'offline' && <TX v={tt('dictOffline')} lang={lang} className="lockline" />}
        {st.state === 'ok' && (
          <>
            <p className="big">{st.r.word} {st.r.sound && <span className="muted small">{st.r.sound}</span>}</p>
            {st.r.parts.map((p, i) => (
              <div key={i}>
                <span className="kind">{p.kind}</span>
                <ol className="read">
                  {p.defs.map((d, k) => <li key={k}>{d.text}{d.example && <span className="muted small"> {t('dictExample')} {d.example}</span>}</li>)}
                </ol>
              </div>
            ))}
            <p className="muted small">{t('dictSource')} <a href={st.r.source} target="_blank" rel="noopener noreferrer">Wiktionary</a></p>
          </>
        )}
      </div>
    </aside>
  )
}

export default function Reader({ ctx, id }) {
  const { s, lang, t, tt, go, update, device, ui, setUi } = ctx
  const [st, setSt] = useState({ state: 'loading' }) // loading | ready | missing | broken
  const [page, setPage] = useState(0)
  const [width, setWidth] = useState(0)
  const [noText, setNoText] = useState(false)
  const [picked, setPicked] = useState('')
  const [dict, setDict] = useState(null) // null = closed, otherwise the word to look up ('' = just open)
  const boxRef = useRef(null)
  const canvasRef = useRef(null)
  const textRef = useRef(null)
  const zoom = Math.min(3, Math.max(0.6, Number(ui.zoom) || 1))
  const original = !!ui.pdfOriginal
  const total = st.state === 'ready' ? st.doc.numPages : 0

  // what has been read since the last save
  const live = useRef({ page: 0, seconds: 0, dwell: {}, seen: [], lastMove: Date.now(), sinceSave: 0 })
  const flush = useCallback(() => {
    const cur = live.current
    if (!cur.page || (!cur.seconds && !cur.seen.length && cur.saved === cur.page)) return
    const patch = { page: cur.page, seconds: cur.seconds, seen: cur.seen }
    cur.seconds = 0; cur.seen = []; cur.sinceSave = 0; cur.saved = cur.page
    update((d) => P.addReading(d, device, id, patch))
  }, [update, device, id])

  // open the file from the shelf
  useEffect(() => {
    let alive = true, doc = null
    setSt({ state: 'loading' })
    ;(async () => {
      const rec = await shelfGet(id).catch(() => null)
      if (!rec) { if (alive) setSt({ state: 'missing' }); return }
      try {
        const lib = await loadPdf()
        doc = await lib.getDocument({ data: new Uint8Array(rec.data.slice(0)) }).promise
        if (!alive) { closePdf(doc); return }
        const before = s.books[id]
        const start = Math.max(1, Math.min(doc.numPages, before ? before.at : 1))
        update((d) => P.openBook(d, id, { name: rec.name, pages: doc.numPages }))
        live.current.saved = start
        setPage(start)
        setSt({ state: 'ready', doc, lib, name: rec.name })
      } catch (err) { if (alive) setSt({ state: err && err.reader ? 'noreader' : 'broken' }) }
    })()
    return () => { alive = false; flush(); closePdf(doc) }
  }, [id])

  // the width the page may use
  useEffect(() => {
    const el = boxRef.current
    if (!el) return undefined
    const measure = () => setWidth(Math.floor(el.clientWidth))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [st.state])

  // draw the page and lay its words over it, so they can be selected
  useEffect(() => {
    if (st.state !== 'ready' || !page || !width) return undefined
    let stop = false, task = null, layer = null
    ;(async () => {
      const pg = await st.doc.getPage(page)
      if (stop) return
      const base = pg.getViewport({ scale: 1 })
      const scale = (Math.min(width, 1100) / base.width) * zoom
      const vp = pg.getViewport({ scale })
      let dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (vp.width * vp.height * dpr * dpr > MAX_PIXELS) dpr = Math.max(1, Math.sqrt(MAX_PIXELS / (vp.width * vp.height)))
      const canvas = canvasRef.current, text = textRef.current
      if (!canvas || !text) return
      canvas.width = Math.floor(vp.width * dpr)
      canvas.height = Math.floor(vp.height * dpr)
      canvas.style.width = Math.floor(vp.width) + 'px'
      canvas.style.height = Math.floor(vp.height) + 'px'
      canvas.parentNode.style.width = Math.floor(vp.width) + 'px'
      canvas.parentNode.style.setProperty('--total-scale-factor', String(scale))
      task = pg.render({ canvasContext: canvas.getContext('2d'), canvas, viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined })
      try { await task.promise } catch { return }
      if (stop) return
      text.replaceChildren()
      const content = await pg.getTextContent()
      if (stop) return
      setNoText(!content.items.some((x) => x.str && x.str.trim()))
      layer = new st.lib.TextLayer({ textContentSource: content, container: text, viewport: vp })
      try { await layer.render() } catch { /* drawing was replaced by a newer one */ }
    })()
    return () => { stop = true; if (task) task.cancel(); if (layer) layer.cancel() }
  }, [st, page, width, zoom])

  // the reading clock: runs while the page is in view and the reader has moved in the last two minutes
  useEffect(() => {
    if (st.state !== 'ready' || !page) return undefined
    const cur = live.current
    cur.page = page
    flush() // a page turn is saved at once, together with what was read on the page before
    const moved = () => { cur.lastMove = Date.now() }
    const tick = () => {
      if (document.visibilityState !== 'visible' || Date.now() - cur.lastMove > IDLE_AFTER * 1000) return
      cur.seconds++
      cur.dwell[page] = (cur.dwell[page] || 0) + 1
      if (cur.dwell[page] === READ_AFTER) cur.seen.push(page)
      if (++cur.sinceSave >= SAVE_EVERY) flush()
    }
    const timer = setInterval(tick, 1000)
    const hidden = () => { if (document.visibilityState === 'hidden') flush() }
    for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll']) window.addEventListener(ev, moved, { passive: true, capture: true })
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('pagehide', flush)
    return () => {
      clearInterval(timer)
      for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll']) window.removeEventListener(ev, moved, { capture: true })
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('pagehide', flush)
    }
  }, [st.state, page, flush])

  const turn = useCallback((n) => {
    setPage((p) => { const next = Math.max(1, Math.min(total || 1, n)); if (next !== p) window.scrollTo(0, 0); return next })
  }, [total])

  // keys, and the word picked on the page
  useEffect(() => {
    if (st.state !== 'ready') return undefined
    const key = (e) => {
      const tag = String(e.target && e.target.tagName).toLowerCase()
      if (e.ctrlKey || e.metaKey || e.altKey || tag === 'input' || tag === 'textarea' || tag === 'select') return
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key.toLowerCase() === 'j') { e.preventDefault(); turn(page + 1) }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || e.key.toLowerCase() === 'k') { e.preventDefault(); turn(page - 1) }
    }
    const pick = () => {
      const sel = window.getSelection()
      const inside = sel && !sel.isCollapsed && textRef.current && textRef.current.contains(sel.anchorNode)
      const w = inside ? cleanWord(sel.toString()) : ''
      setPicked(w)
    }
    window.addEventListener('keydown', key)
    document.addEventListener('selectionchange', pick)
    return () => { window.removeEventListener('keydown', key); document.removeEventListener('selectionchange', pick) }
  }, [st.state, page, turn])

  const back = () => { flush(); go('library') }

  if (st.state !== 'ready') {
    return (
      <section className="sheet pad reader-msg">
        {st.state === 'loading' ? <p className="muted">{t('loading')}</p> : <TX v={tt(st.state === 'missing' ? 'bookMissing' : st.state === 'noreader' ? 'readerOffline' : 'bookBroken')} lang={lang} className="read" />}
        <div className="row"><button className="btn" onClick={back}>{t('backToLibrary')}</button></div>
      </section>
    )
  }

  const stats = P.bookStats(s, id)
  return (
    <div className={cx('reader', dict !== null && 'with-dict')}>
      <header className="exambar readerbar">
        <button className="btn quiet sm" onClick={back}>{t('backToLibrary')}</button>
        <b className="exam-title">{st.name}</b>
        <span className="row">
          <button className="btn quiet sm" onClick={() => turn(page - 1)} disabled={page <= 1} aria-label={t('prevPage')}>‹</button>
          <span className="pagebox">
            <PageBox page={page} total={total} onGo={turn} label={t('pageBox')} />
            <span className="muted">{t('ofPages', { total })}</span>
          </span>
          <button className="btn quiet sm" onClick={() => turn(page + 1)} disabled={page >= total} aria-label={t('nextPage')}>›</button>
        </span>
        <span className="row">
          <button className="btn quiet sm" onClick={() => setUi({ zoom: Math.max(0.6, Math.round((zoom - 0.2) * 10) / 10) })} disabled={zoom <= 0.6} aria-label={t('zoomOut')}>A−</button>
          <button className="btn quiet sm" onClick={() => setUi({ zoom: 1 })} disabled={zoom === 1}>{t('fitWidth')}</button>
          <button className="btn quiet sm" onClick={() => setUi({ zoom: Math.min(3, Math.round((zoom + 0.2) * 10) / 10) })} disabled={zoom >= 3} aria-label={t('zoomIn')}>A+</button>
          <button className="btn quiet sm" aria-pressed={!original} onClick={() => setUi({ pdfOriginal: !original })}>{t(original ? 'pageOriginal' : 'pageComfort')}</button>
          <button className={cx('btn sm', dict !== null && 'quiet')} aria-pressed={dict !== null} onClick={() => setDict(dict === null ? picked : null)}>{t('dictionary')}</button>
        </span>
      </header>

      <div className="reader-body">
        <div className="pdf-wrap" ref={boxRef}>
          <div className={cx('pdf-page', !original && 'tint')}>
            <canvas ref={canvasRef} role="img" aria-label={t('pageOf', { n: page, total })} />
            <div className="textLayer" ref={textRef} onDoubleClick={() => { const w = cleanWord(String(window.getSelection())); if (w) setDict(w) }} />
          </div>
          {noText && <TX v={tt('pageNoText')} lang={lang} className="muted small reader-note" />}
          <div className="row between reader-nav">
            <button className="btn quiet" onClick={() => turn(page - 1)} disabled={page <= 1}>{t('prevPage')}</button>
            <span className="muted small">{stats ? t('readOf', { n: stats.read, total: stats.pages }) : ''}</span>
            <button className="btn" onClick={() => turn(page + 1)} disabled={page >= total}>{t('nextPage')}</button>
          </div>
          <p className="muted small reader-note">{t('readHint', { n: READ_AFTER })}</p>
        </div>
        {dict !== null && <Dictionary ctx={ctx} word={dict} onClose={() => setDict(null)} />}
      </div>

      {picked && picked !== dict && (
        <button className="btn lookup" onClick={() => setDict(picked)}>{t('meaningOf', { word: picked })}</button>
      )}
    </div>
  )
}
