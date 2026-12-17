// The shell: who is signed in, their progress and how it is saved, page addresses,
// the running test or practice, confirm dialogs, theme, and the navigation.
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { configured, loadSupabase, guessSignedInUser } from './lib/supabase.js'
import * as P from './lib/progress.js'
import { pushPull } from './lib/sync.js'
import { boardRow, pushBoard } from './lib/board.js'
import { ls, makeT, TX, Dialog, Clock, Catch, cx, fmtTime } from './ui.jsx'
import { safeBuild, grade, pickPractice, pickTest, csatIds, remedialIds, spaceByFact, GS_MARKS, CSAT_MARKS, minutesFor } from './engine/bank.js'
import { findGate, gateTestIds, gateRemedialIds, PASS, GATE_MARKS } from './engine/path.js'
import { makePlan, todayIso, dayDiff } from './engine/planner.js'
import Home from './pages/Home.jsx'

const PAGES = {
  learn: lazy(() => import('./pages/Learn.jsx')),
  practice: lazy(() => import('./pages/Practice.jsx')),
  tests: lazy(() => import('./pages/Tests.jsx')),
  papers: lazy(() => import('./pages/Papers.jsx')),
  mains: lazy(() => import('./pages/Mains.jsx')),
  plan: lazy(() => import('./pages/Plan.jsx')),
  library: lazy(() => import('./pages/Library.jsx')),
  news: lazy(() => import('./pages/News.jsx')),
  rank: lazy(() => import('./pages/Rank.jsx')),
  analysis: lazy(() => import('./pages/Analysis.jsx')),
  account: lazy(() => import('./pages/Account.jsx')),
  session: lazy(() => import('./pages/Quiz.jsx')),
}
const NAV = ['home', 'learn', 'library', 'practice', 'tests', 'papers', 'mains', 'plan', 'news', 'rank', 'analysis']
const VIEWS = ['home', ...Object.keys(PAGES)]
const TT = makeT('en').tt // two-language text for code that runs outside a render

/* ---------- storage ---------- */
// Progress is kept per person: one copy for "guest" (nobody signed in) and one for each account.
// Signing out goes back to the guest copy, so one person's progress never ends up in another's account.
const K = {
  legacy: 'ias-arena-v1', data: (owner) => `ias-arena-v2:${owner}`, owner: 'ias-arena-owner', device: 'ias-arena-device',
  session: 'ias-arena-session', ui: 'ias-arena-ui', board: (owner) => `ias-arena-board:${owner}`,
}
const loadData = (owner) => P.upgrade(ls.json(K.data(owner)))
const saveData = (owner, data) => ls.set(K.data(owner), JSON.stringify(data))

function deviceId() {
  let d = ls.get(K.device)
  if (!d) { d = Math.random().toString(36).slice(2, 10); ls.set(K.device, d) }
  return d
}

// Version 1 kept one copy for everybody. File it once under the person who was signed in, or under guest.
function moveLegacy() {
  const old = ls.json(K.legacy)
  if (ls.get(K.legacy) === null) return
  if (old) {
    const owner = (configured && guessSignedInUser()) || 'guest'
    saveData(owner, P.merge(loadData(owner), old))
    if (owner !== 'guest') ls.set(K.owner, owner)
  }
  ls.del(K.legacy)
}

function initialBox() {
  moveLegacy()
  const owner = (configured && ls.get(K.owner)) || 'guest'
  return { owner, data: loadData(owner) }
}

const readSession = () => {
  const x = ls.json(K.session)
  return x && typeof x === 'object' && x.key && (Array.isArray(x.ids) || Array.isArray(x.questions)) && x.ans && typeof x.ans === 'object' ? x : null
}
const readUi = () => ({ theme: 'auto', size: 0, zoom: 1, pdfOriginal: false, ...(ls.json(K.ui) || {}) })

/* ---------- page addresses: #/learn/pre1/pre-polity ---------- */
function readRoute() {
  const h = window.location.hash || ''
  if (!h.startsWith('#/')) return { view: 'home', parts: [] } // includes the #access_token=... links Supabase sends by email
  const parts = h.slice(2).split('/').filter(Boolean).map((x) => { try { return decodeURIComponent(x) } catch { return x } })
  return VIEWS.includes(parts[0]) ? { view: parts[0], parts: parts.slice(1) } : { view: 'home', parts: [] }
}

// a failed email link (expired, already used) arrives as #error_description=...
const AUTH_NOTE = (() => {
  const m = (window.location.hash || '').match(/error_description=([^&]+)/)
  try { return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '' } catch { return '' }
})()

const questionsOf = (sess) => sess.questions || sess.ids.map(safeBuild)

export default function App() {
  const [box, setBox] = useState(initialBox)
  const [sb, setSb] = useState(null)
  const [user, setUser] = useState(null)
  const [auth, setAuth] = useState(configured ? 'pending' : 'known') // pending | known | offline
  const [recovery, setRecovery] = useState(false)
  const [authNote, setAuthNote] = useState(AUTH_NOTE)
  const [sync, setSync] = useState({ state: 'off' })
  const [loadedFor, setLoadedFor] = useState('')
  const [guestHas, setGuestHas] = useState(false)
  const [route, setRoute] = useState(readRoute)
  const [session, setSession] = useState(readSession)
  const [dialog, setDialog] = useState(null)
  const [ui, setUiState] = useState(readUi)
  const [menu, setMenu] = useState(false)

  const device = useRef(deviceId()).current
  const boxRef = useRef(box); boxRef.current = box
  const sbRef = useRef(sb); sbRef.current = sb
  const sessRef = useRef(session); sessRef.current = session
  const ctl = useRef({ promise: null, queued: false, timer: 0, lastTry: 0, clean: null, changed: 0, offered: '', boardOff: false }).current

  const s = box.data
  const owner = box.owner
  const lang = s.lang
  const { t, tt, pick } = useMemo(() => makeT(lang), [lang])
  const uid = user?.id || null
  const whoRef = useRef(null); whoRef.current = auth === 'known' ? uid : null // the person Supabase says is signed in
  const mine = session && session.owner === owner ? session : null

  /* ---------- confirm dialog ---------- */
  const dialogRef = useRef(null); dialogRef.current = dialog
  const ask = useCallback((d) => new Promise((resolve) => {
    if (dialogRef.current) dialogRef.current.resolve(false)
    setDialog({ ...d, resolve })
  }), [])
  const closeDialog = (v) => { const d = dialogRef.current; setDialog(null); if (d) d.resolve(v) }

  /* ---------- navigation ---------- */
  const go = useCallback((path, replace) => {
    const h = '#/' + path
    setMenu(false)
    if (window.location.hash === h) return
    if (replace) { window.history.replaceState(null, '', h); setRoute(readRoute()) } else window.location.hash = h
  }, [])
  useEffect(() => {
    const f = () => setRoute(readRoute())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [route.view])

  /* ---------- saving to the account ---------- */
  const schedule = useCallback((ms) => { clearTimeout(ctl.timer); ctl.timer = setTimeout(() => doSyncRef.current(), ms) }, [])

  const update = useCallback((fn) => {
    setBox((b) => { const data = fn(b.data); return data === b.data ? b : { owner: b.owner, data } })
    ctl.changed++
    if (boxRef.current.owner !== 'guest') {
      setSync((x) => (x.state === 'saved' || x.state === 'saving' ? { ...x, state: 'pending' } : x))
      schedule(2500)
    }
  }, [schedule])

  const copyGuest = useCallback(() => {
    const guest = loadData('guest')
    if (P.isEmpty(guest)) return
    update((d) => P.adoptGuest(d, guest))
    saveData('guest', { ...P.blank(), lang: guest.lang })
    setGuestHas(false)
  }, [update])

  const doSync = useCallback(() => {
    clearTimeout(ctl.timer)
    const client = sbRef.current
    const who = boxRef.current.owner
    if (!client || who === 'guest') return Promise.resolve(true)
    if (whoRef.current !== who) return Promise.resolve(false) // sign-in not confirmed for this copy: never send it
    if (ctl.promise) { ctl.queued = true; return ctl.promise }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      // certainly offline: say so at once instead of waiting for requests to fail; the "online" event tries again
      setSync({ state: 'error', kind: 'offline', detail: '', at: Date.now() })
      setLoadedFor(who)
      schedule(30000)
      return Promise.resolve(false)
    }
    const mark = ctl.changed
    ctl.lastTry = Date.now()
    // while trying again after a failure the message stays as it is, so the menu never says "Saving" when nothing can be saved
    setSync((x) => (x.state === 'loading' || x.state === 'error' ? x : { ...x, state: 'saving' }))
    ctl.promise = (async () => {
      let ok = false
      try {
        const res = await pushPull(client, who, boxRef.current.data)
        ok = true
        if (boxRef.current.owner === who) {
          setBox((b) => {
            if (b.owner !== who) return b
            const m = P.merge(res.data, b.data)
            return P.same(m, b.data) ? b : { owner: who, data: m }
          })
          const merged = P.merge(res.data, boxRef.current.data)
          setSync({ state: ctl.changed === mark ? 'saved' : 'pending', at: Date.now() })
          setLoadedFor(who)
          if (ctl.offered !== who) {
            ctl.offered = who
            const guest = loadData('guest')
            setGuestHas(!P.isEmpty(guest))
            if (P.isEmpty(merged) && !P.isEmpty(guest)) {
              ask({ title: TT('guestTitle'), body: TT('guestBody'), ok: TT('guestCopy'), cancel: TT('notNow') }).then((yes) => { if (yes && boxRef.current.owner === who) copyGuest() })
            }
          }
          // rank board: a tiny row with this person's totals, written only when it changes
          if (!ctl.boardOff) {
            const row = boardRow(who, merged.name, P.summaryOf(merged))
            const sig = JSON.stringify(row)
            if (sig !== ls.get(K.board(who))) pushBoard(client, row).then(() => ls.set(K.board(who), sig)).catch((e) => { if (e.kind === 'setup') ctl.boardOff = true })
          }
        }
      } catch (e) {
        if (boxRef.current.owner === who) {
          setSync({ state: 'error', kind: e.kind || 'other', detail: String(e.message || e), at: Date.now() })
          setLoadedFor(who)
          schedule(30000)
        }
      } finally {
        ctl.promise = null
        if (ok && (ctl.queued || ctl.changed !== mark) && boxRef.current.owner === who) schedule(800)
        ctl.queued = false
      }
      return ok
    })()
    return ctl.promise
  }, [ask, copyGuest, schedule])
  const doSyncRef = useRef(doSync); doSyncRef.current = doSync

  // Supabase and the signed-in person
  useEffect(() => {
    if (!configured) return undefined
    let alive = true, sub = null
    const decide = (sess, event, error) => {
      if (!alive) return
      if (sess?.user) { setUser(sess.user); setAuth('known'); return }
      const offline = (typeof navigator !== 'undefined' && navigator.onLine === false) || /fetch|network/i.test(String(error?.message || ''))
      if (event !== 'SIGNED_OUT' && offline && ls.get(K.owner)) { setAuth('offline'); return } // cannot check now: keep showing this browser's copy
      setUser(null); setAuth('known')
    }
    loadSupabase().then((client) => {
      if (!alive || !client) return
      setSb(client)
      const res = client.auth.onAuthStateChange((event, sess) => {
        if (event === 'INITIAL_SESSION' && !sess) return // decided by getSession below, which also reports errors
        decide(sess, event)
        if (event === 'PASSWORD_RECOVERY') { setRecovery(true); go('account') }
      })
      sub = res.data.subscription
      client.auth.getSession().then(({ data, error }) => {
        decide(data?.session, 'INIT', error)
        if (AUTH_NOTE) go('account')
      })
    }).catch(() => { if (alive) setAuth(ls.get(K.owner) ? 'offline' : 'known') })
    return () => { alive = false; if (sub) sub.unsubscribe() }
  }, [go])

  // Switch to the right person's copy when someone signs in or out.
  useEffect(() => {
    if (!configured || auth !== 'known') return
    const next = uid || 'guest'
    const prev = boxRef.current.owner
    if (prev === next) return
    const before = boxRef.current.data // what was on the screen until now
    if (prev !== 'guest' && ctl.clean === prev) { ls.del(K.data(prev)); ls.del(K.board(prev)); if (sessRef.current?.owner === prev) { ls.del(K.session); setSession(null) } }
    ctl.clean = null
    clearTimeout(ctl.timer)
    let data = loadData(next)
    if (next === 'guest') {
      // the sign-in page stays in the language that was in use. It is only shown: it is not a choice of the next person.
      const { lang: _shown, ...st } = data.st
      data = { ...data, lang: before.lang, st }
    } else if (prev === 'guest') {
      // a language chosen on the sign-in page stays after sign-in, unless this person chose one later somewhere else
      // (st.lang is the time of a choice; the page's shown-only language has none)
      const chosen = before.st.lang || 0, own = data.st.lang || 0
      if (chosen > own) data = { ...data, lang: before.lang, st: { ...data.st, lang: chosen } }
      else if (!chosen && !own && before.lang !== data.lang) data = { ...data, lang: before.lang }
    }
    setBox({ owner: next, data })
    if (next === 'guest') ls.del(K.owner); else ls.set(K.owner, next)
    setSync(next === 'guest' ? { state: 'off' } : { state: 'loading' })
    setGuestHas(false)
  }, [uid, auth])

  useEffect(() => {
    if (owner === 'guest') return
    if (sb && auth === 'known' && uid === owner) doSync()
    else if (auth === 'offline') { setSync({ state: 'error', kind: 'offline', detail: '', at: Date.now() }); setLoadedFor(owner) }
  }, [owner, sb, auth, uid, doSync])

  // keep this browser's copy up to date on every change
  useEffect(() => { saveData(box.owner, box.data) }, [box])

  // another tab of this browser changed something
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === K.data(boxRef.current.owner) && e.newValue) {
        try {
          const incoming = JSON.parse(e.newValue)
          setBox((b) => { const m = P.merge(incoming, b.data); return P.same(m, b.data) ? b : { owner: b.owner, data: m } })
        } catch { /* ignore a half-written value */ }
      }
      if (e.key === K.session) setSession(readSession())
      if (e.key === K.ui) setUiState(readUi())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // fetch changes from other devices when the tab is looked at again, and retry when the connection returns
  useEffect(() => {
    const wake = () => { if (document.visibilityState === 'visible' && Date.now() - ctl.lastTry > 15000) doSyncRef.current() }
    const online = () => {
      const c = sbRef.current
      if (c && boxRef.current.owner !== 'guest') { c.auth.getSession().then(({ data }) => { if (data?.session?.user) { setUser(data.session.user); setAuth('known') } }); doSyncRef.current() }
    }
    const hidden = () => { if (document.visibilityState === 'hidden' && ctl.timer) doSyncRef.current() }
    window.addEventListener('focus', wake)
    document.addEventListener('visibilitychange', wake)
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('online', online)
    return () => { window.removeEventListener('focus', wake); document.removeEventListener('visibilitychange', wake); document.removeEventListener('visibilitychange', hidden); window.removeEventListener('online', online) }
  }, [])

  const ready = owner === 'guest' || loadedFor === owner

  /* ---------- the daily plan (shared by Home and Plan) ---------- */
  const today = todayIso()
  const planStart = s.planStart || today
  const plan = useMemo(() => makePlan(planStart, s.examDate, s.optional), [planStart, s.examDate, s.optional])
  const dayN = dayDiff(planStart, today)
  // The plan starts on the first day the site is used. No time is recorded for this automatic start,
  // so an earlier start from another device, or one set by hand, always wins.
  useEffect(() => { if (ready && !s.planStart) update((d) => (d.planStart ? d : { ...d, planStart: todayIso() })) }, [ready, s.planStart, update])

  /* ---------- the running test or practice ---------- */
  const saveSession = useCallback((next) => {
    sessRef.current = next
    setSession(next)
    if (next) ls.set(K.session, JSON.stringify(next)); else ls.del(K.session)
  }, [])

  const finishSession = useCallback(() => {
    const mem = sessRef.current
    if (!mem || mem.fin || mem.owner !== boxRef.current.owner) return
    const stored = readSession()
    if (stored && stored.key === mem.key && stored.fin) { sessRef.current = stored; setSession(stored); return } // another tab finished it first
    const qs = questionsOf(mem)
    if (qs.some((q) => !q)) { saveSession(null); return }
    const g = grade(qs, mem.ans, mem.marks)
    const now = Date.now()
    update((d) => {
      let x = d
      if (mem.mode === 'test') g.records.forEach(({ q, ok }) => { x = P.record(x, device, q, ok, now) })
      if (mem.kind === 'gate') x = P.gateResult(x, mem.gate, { pct: g.result.pct, wrong: g.result.weak, pass: PASS }, now)
      if (mem.kind === 'remedial' && mem.gate) x = P.gatePractised(x, mem.gate, now)
      if (mem.mode === 'test' && mem.kind !== 'gate') x = P.addTest(x, { id: String(mem.key), title: mem.title, date: new Date(now).toISOString(), ...g.result })
      return x
    })
    saveSession({ ...mem, fin: { ...g.result, at: now } })
  }, [update, saveSession, device])

  const answer = useCallback((i, k) => {
    const mem = sessRef.current
    if (!mem || mem.fin) return
    if (mem.mode === 'test') {
      if (Date.now() >= mem.deadline) { finishSession(); return }
      const ans = { ...mem.ans }
      if (ans[i] === k) delete ans[i]; else ans[i] = k
      saveSession({ ...mem, ans })
      return
    }
    if (mem.ans[i] !== undefined) return
    const q = questionsOf(mem)[i]
    if (!q) return
    saveSession({ ...mem, ans: { ...mem.ans, [i]: k } })
    update((d) => P.record(d, device, q, k === q.answer))
  }, [finishSession, saveSession, update, device])

  const goto = useCallback((i) => { const mem = sessRef.current; if (mem && !mem.fin) saveSession({ ...mem, i }) }, [saveSession])
  // "mark for review": a reminder to come back to a question before submitting; it does not change the score
  const review = useCallback((i) => {
    const mem = sessRef.current
    if (!mem || mem.fin) return
    const rev = { ...(mem.rev || {}) }
    if (rev[i]) delete rev[i]; else rev[i] = 1
    saveSession({ ...mem, rev })
  }, [saveSession])
  const closeSession = useCallback((to) => { saveSession(null); go(to || 'home', true) }, [saveSession, go])

  const startSession = useCallback(async (cfg) => {
    const list = cfg.questions || cfg.ids || []
    if (!list.length) return false
    const cur = sessRef.current
    if (cur && cur.owner === boxRef.current.owner && !cur.fin && cur.mode === 'test') {
      const yes = await ask({ title: TT('replaceTitle'), body: TT('replaceBody'), ok: TT('replaceOk'), cancel: TT('replaceKeep'), danger: true })
      if (!yes) { go('session'); return false }
    }
    const now = Date.now()
    const from = (window.location.hash || '#/home').slice(2)
    saveSession({
      key: now, owner: boxRef.current.owner, mode: cfg.mode, kind: cfg.kind || cfg.mode, title: cfg.title, gate: cfg.gate || '',
      ids: cfg.questions ? null : cfg.ids, questions: cfg.questions || null, marks: cfg.marks || GS_MARKS, minutes: cfg.minutes || 0,
      startedAt: now, deadline: cfg.mode === 'test' ? now + (cfg.minutes || 1) * 60000 : 0, i: 0, ans: {}, fin: null, from: from.startsWith('session') ? 'home' : from,
    })
    go('session')
    return true
  }, [ask, go, saveSession])

  // Time is taken from the clock, so a test ends on time even if the tab was asleep or the page was reloaded.
  const running = mine && !mine.fin && mine.mode === 'test' ? mine.deadline : 0
  useEffect(() => {
    if (!running) return undefined
    const check = () => { if (Date.now() >= running) finishSession() }
    check()
    const id = setTimeout(check, Math.max(0, running - Date.now()) + 50)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    return () => { clearTimeout(id); document.removeEventListener('visibilitychange', check); window.removeEventListener('focus', check) }
  }, [running, finishSession])

  useEffect(() => { if (route.view === 'session' && !mine && auth !== 'pending') go('home', true) }, [route.view, mine, auth, go])

  // ready-made ways to start something, used by every page
  const run = useMemo(() => {
    const seed = () => String(Date.now())
    return {
      practice: (pool, n, title) => startSession({ mode: 'practice', ids: pickPractice(pool, n, seed()), title }),
      csat: (n, gens, title) => startSession({ mode: 'practice', ids: csatIds(n, 'c' + seed(), gens), title: title || TT('csatPractice') }),
      mistakes: (n) => startSession({ mode: 'practice', kind: 'mistakes', ids: spaceByFact(P.mistakeIds(boxRef.current.data).filter(safeBuild).slice(0, n)), title: TT('myMistakes') }),
      test: (pool, n, title, kind) => { const ids = pickTest(pool, n, seed()); return startSession({ mode: 'test', kind: kind || 'subject', ids, minutes: minutesFor(ids.length, false), marks: GS_MARKS, title }) },
      csatTest: (n, title) => startSession({ mode: 'test', kind: 'mock', ids: csatIds(n, 't' + seed()), minutes: minutesFor(n, true), marks: CSAT_MARKS, title }),
      paper: (questions, csat, title) => startSession({ mode: 'test', kind: 'pyq', questions, minutes: minutesFor(questions.length, csat), marks: csat ? CSAT_MARKS : GS_MARKS, title }),
      gate: (key) => {
        const g = findGate(key)
        if (!g) return false
        const ids = gateTestIds(g.gate, seed())
        return startSession({ mode: 'test', kind: 'gate', gate: key, ids, minutes: Math.max(5, Math.ceil(ids.length * 1.2)), marks: GATE_MARKS, title: g.gate.t })
      },
      remedial: (key) => {
        const g = findGate(key)
        if (!g) return false
        const rec = boxRef.current.data.gate[key]
        return startSession({ mode: 'practice', kind: 'remedial', gate: key, ids: gateRemedialIds(g.gate, rec?.x || [], seed()), title: g.gate.t })
      },
      weak: (weak, title) => startSession({ mode: 'practice', kind: 'remedial', ids: remedialIds(weak, null, seed(), Math.min(30, Math.max(15, weak.length))), title: title || TT('weakPractice') }),
    }
  }, [startSession])

  /* ---------- account actions ---------- */
  const signOut = useCallback(async () => {
    const client = sbRef.current
    const who = boxRef.current.owner
    if (!client || who === 'guest') return
    const cur = sessRef.current
    if (cur && cur.owner === who && !cur.fin && cur.mode === 'test') { // never drop a running test without asking
      const go2 = await ask({ title: TT('signOutTitle'), body: TT('signOutTest'), ok: TT('signOutAnyway'), cancel: TT('cancel'), danger: true })
      if (!go2) return
    }
    const saved = await doSync()
    if (!saved) {
      const yes = await ask({ title: TT('signOutTitle'), body: TT('signOutUnsaved'), ok: TT('signOutAnyway'), cancel: TT('cancel') })
      if (!yes) return
    }
    ctl.clean = saved ? who : null // a fully saved copy is removed from this browser on the way out
    const { error } = await client.auth.signOut()
    if (error) { ctl.clean = null; await ask({ title: TT('signOutTitle'), body: TT('signOutFailed'), ok: TT('ok') }) }
  }, [ask, doSync])

  const reset = useCallback(async () => {
    const signedIn = boxRef.current.owner !== 'guest'
    const yes = await ask({ title: TT('resetTitle'), body: TT(signedIn ? 'resetAccount' : 'resetBrowser'), ok: TT('resetOk'), cancel: TT('cancel'), danger: true })
    if (!yes) return
    if (sessRef.current?.owner === boxRef.current.owner) saveSession(null)
    update((d) => P.resetProgress(d))
  }, [ask, update, saveSession])

  /* ---------- look: theme and text size (kept per device) ---------- */
  const setUi = useCallback((patch) => setUiState((u) => { const n = { ...u, ...patch }; ls.set(K.ui, JSON.stringify(n)); return n }), [])
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const night = ui.theme === 'night' || (ui.theme === 'auto' && mq.matches)
      const root = document.documentElement
      root.dataset.theme = night ? 'night' : 'day'
      root.style.fontSize = [100, 109, 118][ui.size] + '%'
      const meta = document.querySelector('meta[name="theme-color"]')
      if (meta) meta.setAttribute('content', night ? '#18201E' : '#E6ECE3')
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [ui])
  useEffect(() => { document.documentElement.lang = lang === 'ta' ? 'ta' : 'en' }, [lang])

  const setLang = (k) => update((d) => P.setSetting(d, 'lang', k))

  /* ---------- leaving a running test from the menu ---------- */
  const nav = async (view) => {
    if (route.view === 'session' && mine && !mine.fin && mine.mode === 'test') {
      const yes = await ask({ title: tt('leaveTitle'), body: tt('leaveBody'), ok: tt('leaveOk'), cancel: tt('leaveStay') })
      if (!yes) return
    }
    go(view)
  }

  const ctx = {
    s, owner, user, sb, configured, lang, t, tt, pick, go, route, update, ask, device, ready, auth,
    session: mine, startSession, finishSession, answer, goto, review, closeSession, saveSession, run,
    sync, doSync, signOut, reset, copyGuest, guestHas, recovery, setRecovery, authNote, setAuthNote,
    plan, today, dayN, ui, setUi, setLang,
  }

  const focus = (route.view === 'session' && !!mine) || (route.view === 'library' && !!route.parts[0]) // a test, or a book that is open
  const locked = configured && owner === 'guest' // sign-in is required wherever it is set up
  const Page = PAGES[route.view]
  const syncLine = !configured ? t('savedBrowser') : owner === 'guest' ? t('savedGuest')
    : sync.state === 'error' ? t(sync.kind === 'offline' ? 'syncOffline' : 'syncError')
      : sync.state === 'saved' ? t('syncSaved', { time: fmtTime(sync.at, lang) }) : sync.state === 'loading' ? t('syncLoading') : t('syncSaving')

  const switches = (
    <>
      <div className="seg" role="group" aria-label={t('language')}>
        {[['en', 'English'], ['ta', 'தமிழ்'], ['both', t('langBoth')]].map(([k, n]) => <button key={k} className={cx(lang === k && 'on')} aria-pressed={lang === k} onClick={() => setLang(k)}>{n}</button>)}
      </div>
      <div className="seg" role="group" aria-label={t('theme')}>
        {['day', 'night', 'auto'].map((k) => <button key={k} className={cx(ui.theme === k && 'on')} aria-pressed={ui.theme === k} onClick={() => setUi({ theme: k })}>{t('theme_' + k)}</button>)}
      </div>
      <div className="seg" role="group" aria-label={t('textSize')}>
        {[0, 1, 2].map((k) => <button key={k} className={cx(ui.size === k && 'on', 'size' + k)} aria-pressed={ui.size === k} aria-label={t('textSize') + ' ' + (k + 1)} onClick={() => setUi({ size: k })}>{t('sizeLetter')}</button>)}
      </div>
    </>
  )

  // Sign-in is set up and nobody is signed in: nothing opens. Every address shows the sign-in page,
  // and after signing in the person lands on the page they asked for.
  if (locked) {
    const SignIn = PAGES.account
    return (
      <div className="app gate">
        <header className="gatebar">
          <span className="brand">IAS Arena<small>{t('brandLine')}</small></span>
          <div className="gate-tools">{switches}</div>
        </header>
        <main className="main" id="main">
          {auth === 'pending' ? <p className="muted loading">{t('loading')}</p> : (
            <Suspense fallback={<p className="muted loading">{t('loading')}</p>}><SignIn ctx={ctx} /></Suspense>
          )}
        </main>
        {dialog && <Dialog d={dialog} lang={lang} onClose={closeDialog} />}
      </div>
    )
  }

  return (
    <div className={cx('app', focus && 'focus', menu && 'menu-open')}>
      {!focus && (
        <header className="topbar">
          <button className="btn quiet sm" aria-expanded={menu} aria-controls="rail" onClick={() => setMenu(!menu)}>{t('menu')}</button>
          <button className="brand" onClick={() => nav('home')}>IAS Arena</button>
        </header>
      )}
      {!focus && (
        <aside className="rail" id="rail">
          <button className="brand" onClick={() => nav('home')}>IAS Arena<small>{t('brandLine')}</small></button>
          <nav aria-label={t('menu')}>
            {NAV.map((v) => (
              <a key={v} href={'#/' + v} className={cx(route.view === v && 'on')} aria-current={route.view === v ? 'page' : undefined} onClick={(e) => { e.preventDefault(); nav(v) }}>{t('nav_' + v)}</a>
            ))}
          </nav>
          <div className="rail-foot">
            {switches}
            <a href="#/account" className={cx('acct', route.view === 'account' && 'on')} onClick={(e) => { e.preventDefault(); nav('account') }}>
              <b>{owner !== 'guest' ? (user?.email || t('nav_account')) : configured ? t('signIn') : t('nav_account')}</b>
              <span className={cx(sync.state === 'error' && owner !== 'guest' && 'warn')}>{syncLine}</span>
            </a>
          </div>
        </aside>
      )}
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <main className="main" id="main">
        {!focus && mine && <Banner sess={mine} ctx={ctx} />}
        <Catch where={route.view} fallback={(
          <section className="sheet pad" role="alert">
            <h1>{t('pageDownTitle')}</h1>
            <p className="read">{t('pageDownBody')}</p>
            <div className="row"><button className="btn" onClick={() => window.location.reload()}>{t('reload')}</button></div>
          </section>
        )}>
          <Suspense fallback={<p className="muted loading">{t('loading')}</p>}>
            {route.view === 'home' || !Page ? <Home ctx={ctx} /> : <Page ctx={ctx} />}
          </Suspense>
        </Catch>
      </main>
      {dialog && <Dialog d={dialog} lang={lang} onClose={closeDialog} />}
    </div>
  )
}

// Shown on every page while a test or practice is unfinished, so it can never be lost by leaving the page.
function Banner({ sess, ctx }) {
  const { t, lang, go, finishSession, closeSession, ask, tt } = ctx
  if (sess.fin && sess.seen) return null
  const done = Object.keys(sess.ans).length
  const total = (sess.questions || sess.ids).length
  const submit = async () => { if (await ask({ title: tt('submitTitle'), body: tt('submitBody', { done, total, left: total - done }), ok: tt('submitOk'), cancel: tt('goBack') })) { finishSession(); go('session') } }
  return (
    <div className="banner" role="status">
      <div>
        <b>{t(sess.fin ? 'bannerDone' : sess.mode === 'test' ? 'bannerTest' : 'bannerPractice')}</b>
        <TX as="span" v={sess.title} lang={lang} />
        {!sess.fin && <span className="muted">{t('answeredOf', { done, total })}</span>}
      </div>
      {!sess.fin && sess.mode === 'test' && <Clock deadline={sess.deadline} />}
      <div className="row">
        <button className="btn sm" onClick={() => go('session')}>{t(sess.fin ? 'seeResult' : 'resume')}</button>
        {!sess.fin && sess.mode === 'test' && <button className="btn quiet sm" onClick={submit}>{t('submitNow')}</button>}
        {!sess.fin && sess.mode !== 'test' && <button className="btn quiet sm" onClick={() => closeSession((window.location.hash || '#/home').slice(2))}>{t('close')}</button>}
      </div>
    </div>
  )
}
