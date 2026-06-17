import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Required for Electron: assets must use relative paths so they
  // load correctly from the file:// protocol in the packaged app.
  base: "./",
})
