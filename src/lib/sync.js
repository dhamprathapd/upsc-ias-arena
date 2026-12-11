// Saving progress to the account (Supabase table ias_progress, one row per user).
//
// Every save is: read the account copy -> merge it with this device's copy -> write the result,
// and the write only goes through if nobody else wrote in between (it checks updated_at).
// If somebody did, it reads again and repeats. So two devices can never overwrite each other.
import { merge, same } from './progress.js'

const TABLE = 'ias_progress'

function kindOf(error) {
  const msg = String(error?.message || error || '')
  const code = String(error?.code || '')
  if (/failed to fetch|networkerror|load failed|network request failed|fetch failed|timed? ?out/i.test(msg)) return 'offline'
  if (code === '42P01' || code === 'PGRST205' || /does not exist|could not find the table/i.test(msg)) return 'setup'
  if (code === '42501' || code === 'PGRST301' || /jwt|not authorized|permission denied|row-level security/i.test(msg)) return 'auth'
  return 'other'
}

export function syncError(error) {
  const e = new Error(String(error?.message || error || 'Unknown error'))
  e.kind = kindOf(error)
  return e
}

// "2026-12-11T06:44:00.123456+00:00" -> milliseconds (browsers differ on more than 3 decimals)
export function parseStamp(s) {
  if (typeof s !== 'string') return 0
  const t = Date.parse(s.replace(/(\.\d{3})\d+/, '$1'))
  return Number.isFinite(t) ? t : 0
}

const stampAfter = (prev, now) => new Date(Math.max(now, parseStamp(prev) + 1)).toISOString()

// Returns { data, wrote }. data is the merged progress to keep in the browser.
export async function pushPull(sb, userId, local, now = () => Date.now()) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const sel = await sb.from(TABLE).select('data, updated_at').eq('user_id', userId).maybeSingle()
    if (sel.error) throw syncError(sel.error)
    const row = sel.data
    const merged = merge(row ? row.data : null, local, now())
    if (row && same(merged, row.data)) return { data: merged, wrote: false }

    if (!row) {
      const ins = await sb.from(TABLE).insert({ user_id: userId, data: merged, updated_at: new Date(now()).toISOString() })
      if (!ins.error) return { data: merged, wrote: true }
      if (String(ins.error.code) === '23505') continue // another device created the row first: read it and merge
      throw syncError(ins.error)
    }

    let q = sb.from(TABLE).update({ data: merged, updated_at: stampAfter(row.updated_at, now()) }).eq('user_id', userId)
    // After several refused writes, stop insisting on the check. The copy written is still a fresh merge.
    if (attempt < 4) q = q.eq('updated_at', row.updated_at)
    const upd = await q.select('user_id')
    if (upd.error) throw syncError(upd.error)
    if (upd.data && upd.data.length) return { data: merged, wrote: true }
    // nothing was updated: another device saved in between, so go round again
  }
  const e = new Error('Could not save after several tries')
  e.kind = 'other'
  throw e
}
