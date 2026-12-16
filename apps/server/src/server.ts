import { createServer } from 'node:http'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { performance } from 'node:perf_hooks'
import { WebSocketServer } from 'ws'
import { roomBuild } from '../../../packages/content/src/network.ts'
import { balance as b, tickMs } from '../../../packages/shared/src/config.ts'
import { advanceClock } from '../../../packages/shared/src/core.ts'
import { parseCommand, parseCreate, parseHello, wireVersion } from '../../../packages/shared/src/protocol.ts'
import type { ServerMessage } from '../../../packages/shared/src/protocol.ts'
import { serveBuild } from './static.ts'
import { RateLimit, Rooms } from './rooms.ts'

interface Options {
  origins: string[]
  capacity: number
  publicBase?: string
  staticDirectory?: string
  now?: () => number
  manual?: boolean
  onTick?: (duration: number, droppedMs: number) => void
}
const maxSize = b.limits.maxInputBytes
const maxBuffered = 64 * 1024
const respond = (response: ServerResponse, status: number, body: object) => {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
  })
  response.end(JSON.stringify(body))
}
function decode(body: Buffer): unknown {
  try { return JSON.parse(body.toString('utf8')) } catch { return null }
}

async function readJson(request: IncomingMessage) {
  let size = 0
  const chunks: Buffer[] = []
  for await (const chunk of request.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
    size += chunk.length
    if (size > maxSize) return undefined
    chunks.push(chunk)
  }
  return decode(Buffer.concat(chunks, size))
}

export function createRoomServer({ origins, capacity, publicBase, staticDirectory, now = () => performance.now(), manual, onTick }: Options) {
  const rooms = new Rooms(capacity)
  const attempts = new Map<string, { time: number; rate: RateLimit }>()
  const ws = new WebSocketServer({ noServer: true, maxPayload: maxSize, perMessageDeflate: false })
  const serveStatic = staticDirectory ? serveBuild(staticDirectory, origins) : null
  const originsSet = new Set(origins)
  const originAllowed = (request: IncomingMessage) => !!request.headers.origin && originsSet.has(request.headers.origin)

  function allowAttempt(request: IncomingMessage) {
    const address = request.socket.remoteAddress ?? ''
    const time = now()
    let entry = attempts.get(address)
    if (!entry) {
      if (attempts.size >= 1024) return false
      entry = { time, rate: new RateLimit(1, 32, time) }
      attempts.set(address, entry)
    }
    entry.time = time
    return entry.rate.take(time)
  }

  const server = createServer({ requestTimeout: 5000, headersTimeout: 5000, connectionsCheckingInterval: 1000,
    maxHeaderSize: 8192, keepAliveTimeout: 5000 }, (request, response) => {
    void (async () => {
      if (request.method === 'GET' && request.url === '/api/health') return respond(response, 200, { ok: true, service: 'noise-debt-rooms' })
      if (serveStatic?.(request, response)) return
      if (request.method !== 'POST' || request.url !== '/api/rooms') return respond(response, 404, { error: 'not_found' })
      if (!originAllowed(request)) return respond(response, 403, { error: 'origin_denied' })
      if (!allowAttempt(request)) return respond(response, 429, { error: 'rate_limited' })
      if (request.headers['content-type'] !== 'application/json') return respond(response, 415, { error: 'invalid_message' })
      if (Number(request.headers['content-length']) > maxSize) {
        response.setHeader('Connection', 'close')
        return respond(response, 413, { error: 'too_large' })
      }
      const data = await readJson(request)
      if (data === undefined) {
        response.setHeader('Connection', 'close')
        return respond(response, 413, { error: 'too_large' })
      }
      const profile = parseCreate(data, roomBuild)
      if (!profile) return respond(response, 400, { error: 'invalid_message' })
      const created = rooms.create(profile, now())
      if (!created) return respond(response, 503, { error: 'room_capacity' })
      return respond(response, 201, { ...created, base: publicBase ?? request.headers.origin })
    })().catch(() => { if (!response.headersSent && !response.destroyed) respond(response, 400, { error: 'invalid_message' }) })
  })
  server.maxConnections = Math.max(64, capacity * 12)

  server.on('upgrade', (request, socket, head) => {
    socket.on('error', () => socket.destroy())
    const status = request.url !== '/ws' ? '404 Not Found' : !originAllowed(request) ? '403 Forbidden' :
      ws.clients.size >= Math.max(32, capacity * 10) || !allowAttempt(request) ? '429 Too Many Requests' : null
    if (status) { socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); return }
    ws.handleUpgrade(request, socket, head, connection => ws.emit('connection', connection))
  })

  const heartbeats = new Map<import('ws').WebSocket, boolean>()
  ws.on('connection', connection => {
    heartbeats.set(connection, true)
    connection.on('pong', () => heartbeats.set(connection, true))
    const authTimer = setTimeout(() => connection.terminate(), 4000)
    let session: Exclude<ReturnType<Rooms['attach']>, { error: string }> | undefined
    let seq = 0
    const inputRate = new RateLimit(b.limits.maxInputMessagesPerSec, 6, now())
    const actionRate = new RateLimit(b.limits.maxActionsPerSec, 4, now())
    const controlRate = new RateLimit(6, 8, now())
    let nextRateNotice = 0
    const peer = {
      send(message: ServerMessage) {
        if (connection.readyState !== connection.OPEN) return false
        if (connection.bufferedAmount >= maxBuffered) { connection.terminate(); return false }
        connection.send(JSON.stringify({ v: wireVersion, ...message }))
        return true
      },
      close: () => connection.close(1000),
    }
    const fail = (code: string) => { peer.send({ type: 'error', code }); connection.close(1008) }
    connection.on('message', (raw, binary) => {
      if (connection.readyState !== connection.OPEN) return
      if (binary || !Buffer.isBuffer(raw)) return fail('invalid_message')
      const time = now()
      if (!(session ? inputRate.take(time) : true)) {
        if (time >= nextRateNotice) { nextRateNotice = time + 1000; peer.send({ type: 'error', code: 'rate_limited' }) }
        return
      }
      const data = decode(raw)
      if (!session) {
        const hello = parseHello(data, roomBuild)
        if (!hello) return fail('invalid_handshake')
        const attached = rooms.attach(hello, peer, time)
        if (attached.error !== undefined) return fail(attached.error)
        session = attached
        clearTimeout(authTimer)
        return
      }
      const message = parseCommand(data)
      if (!message) return fail('invalid_message')
      if (message.seq <= seq) return
      seq = message.seq
      const limiter = message.type === 'action' ? actionRate : message.type !== 'input' ? controlRate : null
      if (limiter && !limiter.take(time)) {
        if (time >= nextRateNotice) { nextRateNotice = time + 1000; peer.send({ type: 'error', code: 'rate_limited' }) }
        return
      }
      if (message.type === 'ping') { peer.send({ type: 'pong', sent: message.sent, serverTime: time }); return }
      const error = session.command(message, time)
      if (error) peer.send({ type: 'error', code: error })
    })
    connection.on('close', () => {
      heartbeats.delete(connection)
      clearTimeout(authTimer)
      session?.detach(now())
    })
    connection.on('error', () => connection.terminate())
  })

  let previous = now()
  let remainder = 0
  let housekeeping = previous
  const pump = () => {
    const time = now()
    const clock = advanceClock(remainder, time - previous)
    remainder = clock.remainder
    previous = time
    for (let i = 0; i < clock.steps; i++) {
      const begin = performance.now()
      rooms.step(time)
      onTick?.(performance.now() - begin, i === 0 ? clock.droppedMs : 0)
    }
    if (time - housekeeping < 5000) return
    housekeeping = time
    for (const [address, entry] of attempts) if (time - entry.time >= 60_000) attempts.delete(address)
    for (const [connection, alive] of heartbeats) {
      if (!alive) connection.terminate()
      else if (connection.readyState === connection.OPEN) { heartbeats.set(connection, false); connection.ping() }
    }
  }
  const timer = manual ? undefined : setInterval(pump, tickMs / 2)
  return {
    server, pump, roomCount: () => rooms.size, connectionCount: () => ws.clients.size,
    close: () => {
      clearInterval(timer)
      rooms.close(now())
      for (const client of ws.clients) client.terminate()
      ws.close()
      return new Promise<void>(resolve => server.close(() => resolve()))
    },
  }
}
