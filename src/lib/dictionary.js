// Word meanings for the reading room. The text comes from Wiktionary (CC BY-SA) through the
// Free Dictionary API, with Wiktionary's own service as a second try. Looked-up words are kept
// in this browser, so a word seen once opens at once and works without a connection.
import { ls } from '../ui.jsx'

const KEEP = 'ias-arena-words'
const MAX = 300
const strip = (html) => String(html || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim()

export function cleanWord(text) {
  const w = String(text || '').normalize('NFKC').replace(/[‘’]/g, "'").trim().split(/\s+/).slice(0, 3).join(' ')
  return w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').slice(0, 40).toLowerCase()
}

// the word itself, then likely base forms ("reforms" -> "reform", "governed" -> "govern", "policies" -> "policy")
export function forms(word) {
  const out = [word]
  const add = (x) => { if (x.length > 2 && !out.includes(x)) out.push(x) }
  if (/ies$/.test(word)) add(word.slice(0, -3) + 'y')
  if (/(ches|shes|sses|xes|zes)$/.test(word)) add(word.slice(0, -2))
  if (/s$/.test(word) && !/ss$/.test(word)) add(word.slice(0, -1))
  if (/ed$/.test(word)) { add(word.slice(0, -2)); add(word.slice(0, -1)) }
  if (/ing$/.test(word)) { add(word.slice(0, -3)); add(word.slice(0, -3) + 'e') }
  if (/ly$/.test(word)) add(word.slice(0, -2))
  return out.slice(0, 4)
}

function fromFree(json) {
  if (!Array.isArray(json) || !json.length) return null
  const parts = []
  for (const entry of json) for (const m of entry.meanings || []) {
    const defs = (m.definitions || []).map((d) => ({ text: strip(d.definition), example: strip(d.example) })).filter((d) => d.text).slice(0, 3)
    if (defs.length) parts.push({ kind: String(m.partOfSpeech || ''), defs })
  }
  const sound = (json[0].phonetics || []).map((p) => p && p.text).find(Boolean) || json[0].phonetic || ''
  return parts.length ? { word: String(json[0].word || ''), sound, parts: parts.slice(0, 4) } : null
}

function fromWiktionary(json, word) {
  const list = json && Array.isArray(json.en) ? json.en : null
  if (!list) return null
  const parts = list.map((m) => ({
    kind: String(m.partOfSpeech || '').toLowerCase(),
    defs: (m.definitions || []).map((d) => ({ text: strip(d.definition), example: strip((d.examples || [])[0]) })).filter((d) => d.text).slice(0, 3),
  })).filter((p) => p.defs.length)
  return parts.length ? { word, sound: '', parts: parts.slice(0, 4) } : null
}

async function ask(url, read) {
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (res.status === 404) return null
  if (!res.ok) throw new Error('HTTP ' + res.status)
  return read(await res.json())
}

// Returns { word, sound, parts: [{ kind, defs: [{ text, example }] }], source } or null when no meaning is found.
// Throws when there is no connection.
export async function lookup(text, fetchWord = ask) {
  const word = cleanWord(text)
  if (!word) return null
  const kept = ls.json(KEEP) || {}
  if (kept[word]) return kept[word]
  let failed = null, found = null
  for (const w of forms(word)) {
    const q = encodeURIComponent(w)
    try {
      found = await fetchWord(`https://api.dictionaryapi.dev/api/v2/entries/en/${q}`, fromFree)
    } catch (e) { failed = e }
    if (!found) {
      try { found = await fetchWord(`https://en.wiktionary.org/api/rest_v1/page/definition/${q}`, (j) => fromWiktionary(j, w)) } catch (e) { failed = failed || e }
    }
    if (found) { found = { ...found, word: found.word || w, source: `https://en.wiktionary.org/wiki/${q}` }; break }
  }
  if (!found) { if (failed) throw failed; return null }
  const keys = Object.keys(kept)
  if (keys.length >= MAX) for (const k of keys.slice(0, keys.length - MAX + 1)) delete kept[k]
  kept[word] = found
  ls.set(KEEP, JSON.stringify(kept))
  return found
}
