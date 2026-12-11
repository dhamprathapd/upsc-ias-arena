import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    manifest: 'asset-manifest.json', // lists the files of each build; public/sw.js reads it to keep them for offline use
    chunkSizeWarningLimit: 700, // the PDF reader is one large file, loaded only when a book is opened
  },
})
