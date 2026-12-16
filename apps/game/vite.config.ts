import { defineConfig } from 'vite'

const host = process.env.NOISE_DEBT_CLIENT_HOST || '127.0.0.1'
const port = 5174
const backend = `127.0.0.1:${process.env.PORT || 3001}`
const proxy = {
  '/api': { target: `http://${backend}` },
  '/ws': { target: `ws://${backend}`, ws: true },
}

export default defineConfig({
  server: { host, port, strictPort: true, proxy },
  preview: { host, port, strictPort: true, proxy },
})
