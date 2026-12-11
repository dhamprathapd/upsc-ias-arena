// Supabase is loaded only when it is configured, and only after the first screen is drawn,
// so the site opens fast and works without it (guest mode).
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY // either name works

export const configured = !!(url && key)

let client = null
export function loadSupabase() {
  if (!configured) return Promise.resolve(null)
  if (!client) client = import('@supabase/supabase-js').then((m) => m.createClient(url, key))
  return client
}

// Best guess at who is signed in before Supabase has loaded (it keeps its session in localStorage).
// Used once, to file progress saved by version 1 of the site under the right person.
export function guessSignedInUser() {
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i)
      if (!/^sb-.*-auth-token$/.test(k)) continue
      const v = JSON.parse(window.localStorage.getItem(k))
      if (v && v.user && typeof v.user.id === 'string') return v.user.id
    }
  } catch { /* storage blocked or unreadable */ }
  return null
}
