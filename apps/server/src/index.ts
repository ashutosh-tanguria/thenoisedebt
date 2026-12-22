import { resolve } from 'node:path'
import { createRoomServer } from './server.ts'

const serveGame = process.argv.includes('--game')
const cloudOrigin =
  process.env.RENDER_EXTERNAL_URL ||
  (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : undefined) ||
  (process.env.FLY_APP_NAME ? `https://${process.env.FLY_APP_NAME}.fly.dev` : undefined) ||
  (process.env.KOYEB_PUBLIC_DOMAIN ? `https://${process.env.KOYEB_PUBLIC_DOMAIN}` : undefined)
const host = process.env.HOST || (cloudOrigin || process.env.RENDER || process.env.RAILWAY_ENVIRONMENT ? '0.0.0.0' : '127.0.0.1')
const port = Number(serveGame ? process.env.NOISE_DEBT_PRODUCTION_PORT || process.env.PORT || 5174 : process.env.PORT || 3001)
const capacity = Number(process.env.ROOM_CAP || 8)
if (!Number.isInteger(port) || port < 1 || port > 65_535) throw new Error('PORT must be between 1 and 65535.')
if (!Number.isInteger(capacity) || capacity < 1 || capacity > 64) throw new Error('ROOM_CAP must be between 1 and 64.')

function origin(value: string) {
  const parsed = new URL(value)
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== value.replace(/\/$/, '')) throw new Error('Expected an HTTP or HTTPS origin.')
  return parsed.origin
}

const defaultOrigins = [
  `http://127.0.0.1:${serveGame ? port : 5174}`,
  `http://localhost:${serveGame ? port : 5174}`,
  ...(cloudOrigin ? [cloudOrigin] : []),
].join(',')
const origins = (process.env.ALLOWED_ORIGINS || defaultOrigins).split(',').map(value => origin(value.trim()))
const publicBase = process.env.PUBLIC_BASE_URL ? origin(process.env.PUBLIC_BASE_URL) : cloudOrigin ? origin(cloudOrigin) : undefined
if (publicBase && !origins.includes(publicBase)) throw new Error('PUBLIC_BASE_URL must appear in ALLOWED_ORIGINS.')
const service = createRoomServer({ origins, capacity, publicBase, staticDirectory: serveGame ? resolve('apps/game/dist') : undefined })
service.server.on('error', (error: NodeJS.ErrnoException) => {
  console.error(error.code === 'EADDRINUSE' ? `Room server port ${host}:${port} is occupied.` : error.message)
  void service.close()
  process.exitCode = 1
})
service.server.listen(port, host, () => console.info(`NOISE DEBT rooms listening on http://${host}:${port}`))
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void service.close())
