// The library: a person's own PDF books, kept in this browser and, if they connect it, in the
// "UPSC" folder of their own Google Drive. The site never holds or hands out anybody's books.
import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { TX, cx, Meter, duration } from '../ui.jsx'
import * as P from '../lib/progress.js'
import { shelfList, shelfGet, shelfPut, shelfDelete, shelfPatch, shelfRoom, inspect, cleanTitle } from '../lib/shelf.js'
import { driveConfigured, driveConnect, driveConnected, driveList, driveSave, driveRead, drivePrepare } from '../lib/drive.js'

const Reader = lazy(() => import('./Reader.jsx'))
const MAX_FILE = 300 * 1024 * 1024

export default function Library({ ctx }) {
  const { s, lang, t, tt, go, route, ask } = ctx
  const [books, setBooks] = useState(null) // null while loading
  const [room, setRoom] = useState(null)
  const [busy, setBusy] = useState(null) // { key, n, total }
  const [notes, setNotes] = useState([])
  const [drive, setDrive] = useState({ on: driveConnected(), files: [], error: '' })
  const openId = route.parts[0]

  const refresh = useCallback(() => shelfList().then(setBooks).catch(() => setBooks([])), [])
  useEffect(() => { refresh(); shelfRoom().then(setRoom) }, [refresh, openId])

  const loadDrive = useCallback(async () => {
    try { setDrive({ on: true, files: await driveList(), error: '' }) } catch (e) { setDrive((d) => ({ ...d, on: driveConnected(), error: 'driveError' })) }
  }, [])
  useEffect(() => { if (driveConfigured && driveConnected() && !openId) loadDrive() }, [loadDrive, openId])
  useEffect(() => { if (driveConfigured) drivePrepare() }, [])

  const toDrive = async (list) => {
    let n = 0
    for (const b of list) {
      setBusy({ key: 'driveSaving', n: ++n, total: list.length })
      const rec = await shelfGet(b.id)
      if (!rec) continue
      const fileId = await driveSave(rec)
      await shelfPatch(b.id, { drive: fileId })
    }
  }

  const addFiles = async (e) => {
    const files = [...(e.target.files || [])]
    e.target.value = ''
    if (!files.length) return
    const out = [], added = []
    let n = 0
    for (const f of files) {
      setBusy({ key: 'libAdding', n: ++n, total: files.length })
      try {
        if (f.size > MAX_FILE) throw new Error('big')
        const data = await f.arrayBuffer()
        const info = await inspect(data)
        const old = await shelfGet(info.id)
        const rec = { id: info.id, name: cleanTitle(f.name), pages: info.pages, size: f.size, added: Date.now(), drive: old ? old.drive : '', data }
        try { await shelfPut(rec); added.push(rec) } catch { out.push(tt('libNoRoom', { name: f.name })) }
      } catch (err) {
        console.warn('Could not add', f.name, err) // the reason, for whoever looks into a report
        out.push(err && err.reader ? tt('readerOffline') : tt('libNotPdf', { name: f.name }))
        if (err && err.reader) break
      }
    }
    if (driveConnected() && added.length) { try { await toDrive(added.filter((b) => !b.drive)) } catch { out.push(tt('driveError')) } }
    setBusy(null); setNotes(out)
    await refresh(); shelfRoom().then(setRoom)
    if (driveConnected()) loadDrive()
  }

  const connect = async () => {
    setDrive((d) => ({ ...d, error: '' }))
    try { await driveConnect() } catch (e) { setDrive((d) => ({ ...d, on: false, error: e.message === 'offline' ? 'driveError' : 'driveRefused' })); return }
    await loadDrive()
  }
  const saveAll = async () => {
    try { await toDrive((books || []).filter((b) => !b.drive)) } catch { setDrive((d) => ({ ...d, error: 'driveError' })) }
    setBusy(null); await refresh(); loadDrive()
  }
  const fetchFromDrive = async (f) => {
    setBusy({ key: 'libAdding', n: 1, total: 1 })
    try {
      const data = await driveRead(f.fileId)
      const info = await inspect(data)
      await shelfPut({ id: info.id, name: f.name, pages: info.pages, size: data.byteLength, added: Date.now(), drive: f.fileId, data })
      setBusy(null); await refresh()
      go('library/' + info.id)
    } catch (err) { setBusy(null); setDrive((d) => ({ ...d, error: err && err.reader ? 'readerOffline' : 'driveError' })) }
  }
  const remove = async (b) => {
    if (!(await ask({ title: tt('libRemoveTitle'), body: tt('libRemoveBody', { name: b.name }), ok: tt('libRemove'), cancel: tt('cancel'), danger: true }))) return
    await shelfDelete(b.id)
    refresh(); shelfRoom().then(setRoom)
  }

  if (openId) return <Suspense fallback={<p className="muted loading">{t('loading')}</p>}><Reader key={openId} ctx={ctx} id={openId} /></Suspense>

  const totals = P.readingTotals(s)
  const local = new Set((books || []).map((b) => b.id))
  const driveOnly = drive.files.filter((f) => !f.id || !local.has(f.id))
  const unsaved = (books || []).filter((b) => !b.drive)

  return (
    <div className="stack">
      <section className="sheet pad">
        <h1>{t('nav_library')}</h1>
        <TX v={tt('libIntro')} lang={lang} className="muted" />
        <dl className="facts">
          <div><dt>{t('booksCount')}</dt><dd>{books ? books.length : 0}</dd></div>
          <div><dt>{t('pagesRead')}</dt><dd>{totals.pages}</dd></div>
          <div><dt>{t('readTime')}</dt><dd>{duration(totals.seconds, t)}</dd></div>
        </dl>
        <div className="row">
          <label className={cx('btn filebtn', busy && 'off')}>{t('libAdd')}<input type="file" accept="application/pdf,.pdf" multiple disabled={!!busy} onChange={addFiles} /></label>
          {busy && <span className="muted" role="status">{t(busy.key, { n: busy.n, total: busy.total })}</span>}
        </div>
        {notes.map((v, i) => <div key={i} className="gate warn" role="alert"><TX v={v} lang={lang} /></div>)}
      </section>

      <section className="sheet pad">
        <h2>{t('libShelf')}</h2>
        {books === null ? <p className="muted">{t('loading')}</p> : books.length === 0 ? <TX v={tt('libEmpty')} lang={lang} className="muted" /> : (
          <ul className="choices books">
            {books.map((b) => {
              const st = P.bookStats(s, b.id)
              const read = st ? st.read : 0
              return (
                <li key={b.id}>
                  <div className="grow">
                    <a className="choice-title read" href={'#/library/' + b.id}>{b.name}</a>
                    <Meter value={read} max={b.pages} label={t('readOf', { n: read, total: b.pages })} />
                    <span className="muted small">{t('readOf', { n: read, total: b.pages })}{st && st.seconds >= 30 ? ', ' + duration(st.seconds, t) : ''}</span>
                    <span className="tags"><span className="tag">{t('onDevice')}</span>{b.drive && <span className="tag">{t('inDrive')}</span>}</span>
                  </div>
                  <span className="row">
                    <button className="btn sm" onClick={() => go('library/' + b.id)}>{st && st.at > 1 ? t('continueAt', { n: st.at }) : t('open')}</button>
                    <button className="btn quiet sm" onClick={() => remove(b)}>{t('libRemove')}</button>
                  </span>
                </li>
              )
            })}
          </ul>
        )}
        {room && books && books.length > 0 && <p className="muted small">{t('libKept', { mb: Math.max(1, Math.round(room.used / 1048576)) })}</p>}
      </section>

      <section className="sheet pad">
        <h2>{t('driveTitle')}</h2>
        {!driveConfigured ? <TX v={tt('driveOff')} lang={lang} className="muted" /> : !drive.on ? (
          <>
            <TX v={tt('driveIntro')} lang={lang} className="read" />
            <div className="row"><button className="btn" onClick={connect}>{t('driveConnect')}</button></div>
          </>
        ) : (
          <>
            <div className="gate ok" role="status">
              <TX v={tt('driveOn')} lang={lang} />
              {unsaved.length > 0 && <button className="btn sm" disabled={!!busy} onClick={saveAll}>{t('driveSaveAll', { n: unsaved.length })}</button>}
            </div>
            {driveOnly.length > 0 && (
              <ul className="choices books">
                {driveOnly.map((f) => (
                  <li key={f.fileId}>
                    <div className="grow"><span className="choice-title read">{f.name}</span><span className="muted small">{t('driveOnly')}</span></div>
                    <button className="btn sm" disabled={!!busy} onClick={() => fetchFromDrive(f)}>{t('driveGet')}</button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        {drive.error && <div className="gate warn" role="alert"><TX v={tt(drive.error)} lang={lang} /></div>}
      </section>

      <section className="sheet pad board">
        <h2>{t('libGetTitle')}</h2>
        <TX v={tt('libGet')} lang={lang} className="read" />
      </section>
    </div>
  )
}
