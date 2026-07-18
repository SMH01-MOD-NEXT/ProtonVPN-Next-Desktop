import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const desktopPackage = JSON.parse(
  readFileSync(new URL('../electron/package.json', import.meta.url), 'utf8')
)

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(desktopPackage.version),
  },
})
