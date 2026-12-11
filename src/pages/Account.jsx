import React, { useState } from 'react'
import { TX, cx, fmtTime } from '../ui.jsx'

// Supabase replies in English. The common ones are shown in the reader's language.
function authMessage(error, tt) {
  const m = String(error?.message || error || '')
  if (/invalid login credentials/i.test(m)) return tt('errLogin')
  if (/email not confirmed/i.test(m)) return tt('errNotConfirmed')
  if (/already registered|already been registered/i.test(m)) return tt('errRegistered')
  if (/rate limit|too many|security purposes/i.test(m)) return tt('errRate')
  if (/failed to fetch|network|load failed/i.test(m)) return tt('errOffline')
  if (/password should be|weak password|at least 6/i.test(m)) return tt('errPassword')
  if (/valid email|invalid email|invalid format/i.test(m)) return tt('errEmail')
  if (/signups? not allowed|signup is disabled/i.test(m)) return tt('errSignupOff')
  return { en: tt('errOther').en + ' ' + m, ta: tt('errOther').ta + ' ' + m }
}

export default function Account({ ctx }) {
  const { sb, user, owner, configured, lang, t, tt, sync, doSync, signOut, reset, copyGuest, guestHas, recovery, setRecovery, authNote, setAuthNote, auth } = ctx
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null) // { bad, v }
  const site = window.location.origin + window.location.pathname
  const okEmail = /^\S+@\S+\.\S+$/.test(email.trim())

  const call = async (fn, done) => {
    if (!sb || busy) return
    setBusy(true); setMsg(null); setAuthNote('')
    try {
      const res = await fn()
      if (res.error) setMsg({ bad: true, v: authMessage(res.error, tt) })
      else if (done) setMsg(done(res.data))
    } catch (e) { setMsg({ bad: true, v: authMessage(e, tt) }) }
    setBusy(false)
  }
  const needEmail = () => { if (okEmail) return true; setMsg({ bad: true, v: tt('errEmail') }); return false }
  const needPw = (p) => { if (p.length >= 6) return true; setMsg({ bad: true, v: tt('errPassword') }); return false }

  const signIn = (e) => { e.preventDefault(); if (needEmail() && needPw(pw)) call(() => sb.auth.signInWithPassword({ email: email.trim(), password: pw })) }
  const signUp = () => {
    if (!needEmail() || !needPw(pw)) return
    call(() => sb.auth.signUp({ email: email.trim(), password: pw, options: { emailRedirectTo: site } }), (d) => {
      if (d.session) return null
      if (d.user && Array.isArray(d.user.identities) && d.user.identities.length === 0) return { bad: true, v: tt('errRegistered') }
      return { bad: false, v: tt('checkInbox') }
    })
  }
  const emailLink = () => { if (needEmail()) call(() => sb.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: site } }), () => ({ bad: false, v: tt('linkSent') })) }
  const forgot = () => { if (needEmail()) call(() => sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: site }), () => ({ bad: false, v: tt('resetSent') })) }
  const newPassword = (e) => { e.preventDefault(); if (needPw(pw2)) call(() => sb.auth.updateUser({ password: pw2 }), () => { setRecovery(false); setPw2(''); return { bad: false, v: tt('passwordChanged') } }) }

  const note = msg && <div className={cx('gate', msg.bad ? 'warn' : 'ok')} role="status"><TX v={msg.v} lang={lang} /></div>

  if (!configured) {
    return (
      <section className="sheet pad">
        <h1>{t('nav_account')}</h1>
        <TX v={tt('noLogin')} lang={lang} className="read" />
        <div className="row"><button className="btn quiet" onClick={reset}>{t('resetButton')}</button></div>
      </section>
    )
  }

  if (owner !== 'guest') {
    return (
      <div className="stack">
        {recovery && (
          <section className="sheet pad">
            <h1>{t('newPasswordTitle')}</h1>
            <form onSubmit={newPassword} className="form">
              <label className="field-label" htmlFor="pw-new">{t('newPassword')}</label>
              <input id="pw-new" className="field" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
              <div className="row"><button className="btn" disabled={busy}>{t('savePassword')}</button></div>
            </form>
            {note}
          </section>
        )}
        <section className="sheet pad">
          <h1>{user?.email || t('nav_account')}</h1>
          <div className={cx('gate', sync.state === 'error' ? 'warn' : sync.state === 'saved' ? 'ok' : '')} role="status">
            <TX lang={lang} v={
              auth === 'offline' ? tt('syncOfflineLong')
                : sync.state === 'error' ? tt(sync.kind === 'offline' ? 'syncOfflineLong' : sync.kind === 'setup' ? 'syncSetupLong' : sync.kind === 'auth' ? 'syncAuthLong' : 'syncErrorLong')
                  : sync.state === 'saved' ? tt('syncSavedLong', { time: fmtTime(sync.at, lang) })
                    : sync.state === 'loading' ? tt('syncLoading') : tt('syncSavingLong')
            } />
            <button className="btn quiet sm" onClick={() => doSync()}>{t(sync.state === 'error' ? 'tryAgain' : 'saveNow')}</button>
          </div>
          {sync.state === 'error' && sync.kind === 'other' && <p className="muted small">{sync.detail}</p>}
          {!recovery && note}
          <div className="row"><button className="btn" onClick={signOut}>{t('signOut')}</button></div>
        </section>

        {guestHas && (
          <section className="sheet pad">
            <h2>{t('guestCopyTitle')}</h2>
            <TX v={tt('guestCopyBody')} lang={lang} className="read" />
            <div className="row"><button className="btn quiet" onClick={copyGuest}>{t('guestCopy')}</button></div>
          </section>
        )}

        <section className="sheet pad">
          <h2>{t('resetTitle')}</h2>
          <TX v={tt('resetAccount')} lang={lang} className="muted" />
          <div className="row"><button className="btn danger" onClick={reset}>{t('resetButton')}</button></div>
        </section>
      </div>
    )
  }

  return (
    <div className="stack">
      <section className="sheet pad">
        <h1>{t('signIn')}</h1>
        <TX v={tt('signInIntro')} lang={lang} className="read" />
        {authNote && <div className="gate warn" role="alert"><TX v={{ en: tt('linkProblem').en + ' ' + authNote, ta: tt('linkProblem').ta + ' ' + authNote }} lang={lang} /></div>}
        <form onSubmit={signIn} className="form" noValidate>
          <label className="field-label" htmlFor="email">{t('email')}</label>
          <input id="email" className="field" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label className="field-label" htmlFor="pw">{t('password')}</label>
          <input id="pw" className="field" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          <p className="muted small">{t('passwordRule')}</p>
          <div className="row">
            <button className="btn" type="submit" disabled={busy || !sb}>{t('signIn')}</button>
            <button className="btn quiet" type="button" disabled={busy || !sb} onClick={signUp}>{t('createAccount')}</button>
          </div>
          <div className="row">
            <button className="linkbtn" type="button" disabled={busy || !sb} onClick={emailLink}>{t('emailMeLink')}</button>
            <button className="linkbtn" type="button" disabled={busy || !sb} onClick={forgot}>{t('forgotPassword')}</button>
          </div>
        </form>
        {note}
      </section>
      <section className="sheet pad">
        <h2>{t('guestTitleShort')}</h2>
        <TX v={tt('guestNote')} lang={lang} className="muted" />
        <div className="row"><button className="btn quiet" onClick={reset}>{t('resetButton')}</button></div>
      </section>
    </div>
  )
}
