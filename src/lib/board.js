// Rank board (Supabase table ias_board, one small row per user).
// Each user writes only their own row; every signed-in user can read all rows.
import { syncError } from './sync.js'

const TABLE = 'ias_board'
const COLS = 'user_id, name, points, answered, correct, mastered'
// The "pages read" column was added later. Until the site owner has run the new part of schema.sql,
// the board works without it: the first refusal switches the column off for this visit.
let hasPages = true
const noPagesColumn = (error) => /PGRST204|42703/.test(String(error?.code || '')) || /pages/.test(String(error?.message || '')) && /column/i.test(String(error?.message || ''))

export const defaultName = (userId) => 'Aspirant ' + String(userId || '').replace(/-/g, '').slice(0, 4).toUpperCase()
export const cleanName = (name) => String(name || '').replace(/\s+/g, ' ').trim().slice(0, 24)

export function boardRow(userId, name, sum) {
  const n = cleanName(name)
  return { user_id: userId, name: n.length >= 2 ? n : defaultName(userId), points: sum.points, answered: sum.answered, correct: sum.correct, mastered: sum.mastered, pages: sum.pages || 0 }
}

export async function pushBoard(sb, row) {
  const { pages, ...rest } = row
  let res = await sb.from(TABLE).upsert({ ...(hasPages ? row : rest), updated_at: new Date().toISOString() })
  if (res.error && hasPages && noPagesColumn(res.error)) {
    hasPages = false
    res = await sb.from(TABLE).upsert({ ...rest, updated_at: new Date().toISOString() })
  }
  if (res.error) throw syncError(res.error)
}

// The last rank this browser loaded. Home and the Rank page both read it, so they always agree.
export const rankCache = { owner: '', points: -1, at: 0, rank: 0, total: 0 }

// Top rows, how many people are on the board, and this user's rank. reading: whether the board has the pages-read column.
export async function loadBoard(sb, userId, myPoints) {
  const read = () => sb.from(TABLE).select(hasPages ? COLS + ', pages' : COLS, { count: 'exact' }).order('points', { ascending: false }).order('updated_at', { ascending: true }).limit(100)
  let top = await read()
  if (top.error && hasPages && noPagesColumn(top.error)) { hasPages = false; top = await read() }
  if (top.error) throw syncError(top.error)
  const rows = top.data || []
  const total = top.count ?? rows.length
  let rank = rows.findIndex((r) => r.user_id === userId) + 1
  if (!rank && userId) {
    const above = await sb.from(TABLE).select('user_id', { count: 'exact', head: true }).gt('points', myPoints)
    if (above.error) throw syncError(above.error)
    rank = (above.count || 0) + 1
  }
  Object.assign(rankCache, { owner: userId, points: myPoints, at: Date.now(), rank, total })
  return { rows, total, rank, reading: hasPages }
}

export const accuracy = (r) => (r.answered ? Math.round((100 * r.correct) / r.answered) : 0)
// "Top 25%": the share of people at or above this rank
export const topShare = (rank, total) => (total ? Math.max(1, Math.ceil((100 * rank) / total)) : 0)
