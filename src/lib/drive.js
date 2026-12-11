// Each person's own Google Drive, used as their bookshelf between devices.
//
// The site asks Google only for the "drive.file" permission: it can see and change only the files
// it created itself (the "UPSC" folder and what the person saves into it), nothing else in their Drive.
// The person signs in with Google in a pop-up; the site never sees their password, and the key Google
// hands back is kept in memory only (it is gone when the page is closed).
//
// It is switched on by setting VITE_GOOGLE_CLIENT_ID (see README). Without it this file does nothing.
const CLIENT = import.meta.env.VITE_GOOGLE_CLIENT_ID
const SCOPE = 'https://www.googleapis.com/auth/drive.file'
const API = 'https://www.googleapis.com/drive/v3/files'
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files'
const FOLDER = 'UPSC'
const FOLDER_TYPE = 'application/vnd.google-apps.folder'

export const driveConfigured = !!CLIENT

let script = null
function loadGoogle() {
  if (!script) {
    script = new Promise((resolve, reject) => {
      if (window.google && window.google.accounts && window.google.accounts.oauth2) { resolve(); return }
      const el = document.createElement('script')
      el.src = 'https://accounts.google.com/gsi/client'
      el.async = true
      el.onload = () => resolve()
      el.onerror = () => { script = null; reject(new Error('offline')) }
      document.head.appendChild(el)
    })
  }
  return script
}

// Loads Google's sign-in script ahead of the click, so the pop-up opens straight from the press of the button
// (browsers block pop-ups that open after a wait).
export const drivePrepare = () => { loadGoogle().catch(() => {}) }

let token = null // { value, until }
let folderId = null

// Opens Google's sign-in pop-up (only the first time, or when the hour-long key has run out).
export async function driveConnect() {
  if (token && Date.now() < token.until) return true
  await loadGoogle()
  token = await new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT, scope: SCOPE,
      callback: (r) => (r && r.access_token ? resolve({ value: r.access_token, until: Date.now() + (Number(r.expires_in) || 3600) * 1000 - 60000 }) : reject(new Error((r && r.error) || 'refused'))),
      error_callback: (e) => reject(new Error((e && e.type) || 'closed')),
    })
    client.requestAccessToken({ prompt: '' }) // Google asks for consent only the first time
  })
  return true
}
export const driveConnected = () => !!token && Date.now() < token.until
export function driveForget() { token = null; folderId = null }

async function call(url, init = {}) {
  if (!driveConnected()) await driveConnect()
  const res = await fetch(url, { ...init, headers: { ...(init.headers || {}), Authorization: 'Bearer ' + token.value } })
  if (res.status === 401) { token = null; throw new Error('expired') }
  if (!res.ok) throw new Error('Google Drive answered ' + res.status)
  return res
}

// The person's "UPSC" folder: found if this site made it before, otherwise made now.
async function folder() {
  if (folderId) return folderId
  const q = encodeURIComponent(`name = '${FOLDER}' and mimeType = '${FOLDER_TYPE}' and trashed = false`)
  const found = await (await call(`${API}?q=${q}&fields=files(id,name)&spaces=drive&pageSize=10`)).json()
  if (found.files && found.files.length) { folderId = found.files[0].id; return folderId }
  const made = await (await call(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: FOLDER, mimeType: FOLDER_TYPE }) })).json()
  folderId = made.id
  return folderId
}

// PDFs in the UPSC folder: [{ fileId, id (the book's own id), name, size, pages }]
export async function driveList() {
  const parent = await folder()
  const q = encodeURIComponent(`'${parent}' in parents and trashed = false and mimeType = 'application/pdf'`)
  const out = []
  let page = ''
  do {
    const j = await (await call(`${API}?q=${q}&fields=nextPageToken,files(id,name,size,appProperties)&spaces=drive&pageSize=200${page ? '&pageToken=' + encodeURIComponent(page) : ''}`)).json()
    for (const f of j.files || []) out.push({ fileId: f.id, id: (f.appProperties && f.appProperties.book) || '', name: String(f.name || '').replace(/\.pdf$/i, ''), size: Number(f.size) || 0, pages: Number(f.appProperties && f.appProperties.pages) || 0 })
    page = j.nextPageToken || ''
  } while (page)
  return out
}

// Saves one of the person's own PDFs into their UPSC folder. Returns the Drive file id.
export async function driveSave({ id, name, pages, data }) {
  const parent = await folder()
  const meta = { name: name + '.pdf', parents: [parent], mimeType: 'application/pdf', appProperties: { book: id, pages: String(pages) } }
  const bytes = data instanceof Blob ? data : new Blob([data], { type: 'application/pdf' })
  // large files: Google's two-step upload; if the browser is not shown where to send the file, fall back to one request
  if (bytes.size > 4 * 1024 * 1024) {
    const start = await call(`${UPLOAD}?uploadType=resumable`, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'application/pdf', 'X-Upload-Content-Length': String(bytes.size) }, body: JSON.stringify(meta) })
    const where = start.headers.get('Location')
    if (where) return (await (await call(where, { method: 'PUT', headers: { 'Content-Type': 'application/pdf' }, body: bytes })).json()).id
  }
  const edge = 'ias' + Math.random().toString(36).slice(2)
  const body = new Blob([`--${edge}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${edge}\r\nContent-Type: application/pdf\r\n\r\n`, bytes, `\r\n--${edge}--`])
  return (await (await call(`${UPLOAD}?uploadType=multipart&fields=id`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${edge}` }, body })).json()).id
}

export async function driveRead(fileId) {
  return (await call(`${API}/${encodeURIComponent(fileId)}?alt=media`)).arrayBuffer()
}
