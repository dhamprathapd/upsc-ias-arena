// The book shelf: PDF files a person added themselves, kept in this browser (IndexedDB) so they
// open at once and without a connection. Nothing here is sent anywhere.
const DB = 'ias-arena-shelf'
const STORE = 'files'

function open() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('This browser cannot keep files')); return }
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error || new Error('Could not open the shelf'))
  })
}

async function run(mode, work) {
  const db = await open()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      const req = work(tx.objectStore(STORE))
      tx.oncomplete = () => resolve(req ? req.result : undefined)
      tx.onerror = () => reject(tx.error || new Error('The shelf could not be changed'))
      tx.onabort = () => reject(tx.error || new Error('Not enough room to keep this file'))
    })
  } finally { db.close() }
}

// what is on the shelf, without the file contents: [{ id, name, pages, size, added, drive }]
export async function shelfList() {
  const all = (await run('readonly', (s) => s.getAll())) || []
  return all.map(({ data, ...meta }) => meta).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
}
export const shelfGet = (id) => run('readonly', (s) => s.get(id))
export const shelfPut = (rec) => run('readwrite', (s) => s.put(rec))
export const shelfDelete = (id) => run('readwrite', (s) => s.delete(id))
export async function shelfPatch(id, patch) {
  const rec = await shelfGet(id)
  if (rec) await shelfPut({ ...rec, ...patch })
}

// ask the browser not to clear the shelf by itself, and say how much room is used
export async function shelfRoom() {
  try {
    if (navigator.storage && navigator.storage.persist) await navigator.storage.persist()
    const est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null
    return est ? { used: est.usage || 0, quota: est.quota || 0 } : null
  } catch { return null }
}

// pdf.js is large, so it is loaded only when a book is added or opened
let pdfLib = null
export function loadPdf() {
  if (!pdfLib) {
    pdfLib = Promise.all([import('pdfjs-dist/legacy/build/pdf.mjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')]).then(([lib, worker]) => {
      lib.GlobalWorkerOptions.workerSrc = worker.default
      return lib
    }).catch(() => { pdfLib = null; const e = new Error('reader'); e.reader = true; throw e })
  }
  return pdfLib
}

// Frees a document that is no longer shown (the way to do it differs between versions of pdf.js).
export function closePdf(doc) {
  try {
    if (doc && doc.loadingTask && doc.loadingTask.destroy) doc.loadingTask.destroy()
    else if (doc && doc.destroy) doc.destroy()
  } catch { /* already closed */ }
}

// Reads a PDF's own id and length. The id is the same on every device, so reading progress follows the book.
export async function inspect(bytes) {
  const lib = await loadPdf()
  const doc = await lib.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise
  try {
    const id = String((doc.fingerprints && doc.fingerprints[0]) || '').replace(/[^0-9a-f]/gi, '').toLowerCase().slice(0, 64)
    if (!id) throw new Error('no id')
    return { id, pages: doc.numPages }
  } finally { closePdf(doc) }
}

export const cleanTitle = (fileName) => String(fileName || 'Book').replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || 'Book'
