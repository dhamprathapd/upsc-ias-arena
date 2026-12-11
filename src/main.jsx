import React from 'react'
import { createRoot } from 'react-dom/client'
// The two typefaces are served from this site (no outside font service):
// Literata for reading, Anek Tamil for the interface and for all Tamil text.
import '@fontsource-variable/anek-tamil/index.css'
import '@fontsource-variable/literata/index.css'
import './styles.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(<App />)

// Offline support (public/sw.js): once the page has loaded, keep this version's files in the browser.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then((reg) => {
      const entry = document.querySelector('script[type="module"][src]')
      const fonts = performance.getEntriesByType('resource').map((r) => { try { return new URL(r.name).pathname } catch { return '' } }).filter((p) => p.endsWith('.woff2'))
      if (reg.active) reg.active.postMessage({ type: 'refresh', entry: entry ? new URL(entry.src).pathname : '', fonts })
    }).catch(() => { /* offline support is optional: the site works without it */ })
  })
}
