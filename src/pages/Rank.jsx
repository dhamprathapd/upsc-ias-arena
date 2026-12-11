import React, { useEffect, useState } from 'react'
import { TX, cx } from '../ui.jsx'
import * as P from '../lib/progress.js'
import { loadBoard, accuracy, topShare, defaultName, cleanName } from '../lib/board.js'
import { gateCount } from '../engine/path.js'

export default function Rank({ ctx }) {
  const { s, sb, owner, lang, t, tt, go, sync, update, configured } = ctx
  const [st, setSt] = useState({ state: 'loading' })
  const [turn, setTurn] = useState(0)
  const [name, setName] = useState(s.name)
  const me = P.summaryOf(s)
  const signedIn = owner !== 'guest'

  useEffect(() => {
    if (!signedIn || !sb) return undefined
    if (sync.state === 'loading' || sync.state === 'saving' || sync.state === 'pending') return undefined // wait until this person's own row is up to date
    let live = true
    setSt((x) => ({ ...x, state: x.rows ? 'ok' : 'loading' }))
    loadBoard(sb, owner, me.points)
      .then((b) => { if (live) setSt({ state: 'ok', ...b }) })
      .catch((e) => { if (live) setSt({ state: 'error', kind: e.kind }) })
    return () => { live = false }
  }, [sb, owner, signedIn, sync.state, turn])

  const saveName = () => { const n = cleanName(name); setName(n); update((d) => P.setSetting(d, 'name', n)) }
  const shown = cleanName(s.name).length >= 2 ? cleanName(s.name) : defaultName(owner)
  const nameBad = name.trim().length > 0 && cleanName(name).length < 2

  if (!signedIn) {
    return (
      <section className="sheet pad">
        <h1>{t('nav_rank')}</h1>
        <TX v={tt(configured ? 'rankGuest' : 'rankNoLogin')} lang={lang} className="read" />
        {configured && <button className="btn" onClick={() => go('account')}>{t('signIn')}</button>}
      </section>
    )
  }

  return (
    <div className="stack">
      <section className="sheet pad">
        <h1>{t('nav_rank')}</h1>
        <TX v={tt('rankIntro')} lang={lang} className="muted" />
        {st.state === 'ok' && st.total > 0 && (
          <p className="big">{t('rankOf', { rank: st.rank, total: st.total })} <span className="muted">{t('topShare', { pct: topShare(st.rank, st.total) })}</span></p>
        )}
        <dl className="facts">
          <div><dt>{t('points')}</dt><dd>{me.points}</dd></div>
          <div><dt>{t('accuracy')}</dt><dd>{accuracy(me)}%</dd></div>
          <div><dt>{t('topicsPassed')}</dt><dd>{me.mastered} / {gateCount()}</dd></div>
          <div><dt>{t('pagesRead')}</dt><dd>{me.pages}</dd></div>
        </dl>
        <label className="field-label" htmlFor="board-name">{t('boardName')}</label>
        <div className="row">
          <input id="board-name" className={cx('field', nameBad && 'bad')} value={name} maxLength={24} placeholder={defaultName(owner)} onChange={(e) => setName(e.target.value)} />
          <button className="btn quiet" disabled={nameBad || cleanName(name) === cleanName(s.name)} onClick={saveName}>{t('save')}</button>
        </div>
        <TX v={tt('boardNameHelp', { name: shown })} lang={lang} className="muted small" />
      </section>

      <section className="sheet pad">
        <div className="row between">
          <h2>{t('board')}</h2>
          <button className="btn quiet sm" onClick={() => setTurn(turn + 1)}>{t('refresh')}</button>
        </div>
        {st.state === 'loading' && <p className="muted">{t('loading')}</p>}
        {st.state === 'error' && <TX v={tt(st.kind === 'setup' ? 'boardSetup' : st.kind === 'offline' ? 'boardOffline' : 'boardError')} lang={lang} className="lockline" />}
        {st.state === 'ok' && (st.rows.length ? (
          <div className="scroll">
            <table className="board-table">
              <thead><tr><th scope="col">{t('rankCol')}</th><th scope="col">{t('nameCol')}</th><th scope="col" className="num">{t('points')}</th><th scope="col" className="num">{t('accuracy')}</th><th scope="col" className="num">{t('topicsPassed')}</th>{st.reading && <th scope="col" className="num">{t('pagesRead')}</th>}</tr></thead>
              <tbody>
                {st.rows.map((r, i) => (
                  <tr key={r.user_id} className={cx(r.user_id === owner && 'me')}>
                    <td>{i + 1}</td>
                    <th scope="row">{r.name}{r.user_id === owner ? ' ' + t('youTag') : ''}</th>
                    <td className="num">{r.points}</td>
                    <td className="num">{accuracy(r)}%</td>
                    <td className="num">{r.mastered}</td>
                    {st.reading && <td className="num">{r.pages || 0}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="muted">{t('boardEmpty')}</p>)}
      </section>
    </div>
  )
}
