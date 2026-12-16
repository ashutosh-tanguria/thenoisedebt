import assert from 'node:assert/strict'
import { once } from 'node:events'
import { setTimeout as sleep, setImmediate as flush } from 'node:timers/promises'
import { test } from 'node:test'
import { WebSocket } from 'ws'
import { createRoomServer } from '../../apps/server/src/server.ts'
import { maps } from '../../packages/content/src/catalog.ts'
import { library } from '../../packages/content/src/library.ts'
import { roomBuild } from '../../packages/content/src/network.ts'
import type { Point } from '../../packages/shared/src/core.ts'
import { distance } from '../../packages/shared/src/core.ts'
import { balance as b, tickMs, ticks } from '../../packages/shared/src/config.ts'
import type { CommandBody, Hello, LobbyState, Receipt, ServerPacket } from '../../packages/shared/src/protocol.ts'
import { roomCodePattern } from '../../packages/shared/src/protocol.ts'
import type { View } from '../../packages/shared/src/round.ts'
import { libraryPath } from '../room-path.ts'

const origin = 'http://127.0.0.1:5174'
const build = { v: 1, build: roomBuild } as const
const percentile = (values: number[], q: number) => [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) * q)]

class Client {
  readonly packets: { raw: string; data: ServerPacket }[] = []
  seq = 0
  view: View | null = null
  lobby!: LobbyState
  id = ''
  token = ''
  round = 0
  result?: Receipt
  upstream = 0
  downstream = 0
  transport?: import('node:net').Socket

  constructor(readonly socket: WebSocket, readonly delay: number) {
    socket.on('upgrade', response => { this.transport = response.socket })
    socket.on('message', data => {
      const raw = data.toString()
      this.downstream += Buffer.byteLength(raw)
      const accept = () => {
        const data = JSON.parse(raw) as ServerPacket
        this.packets.push({ raw, data })
        if (this.packets.length > 512) this.packets.shift()
        if (data.type === 'lobby') {
          this.lobby = data.lobby
          if (this.lobby.phase === 'lobby') this.view = null
        }
        if (data.type === 'welcome') { this.id = data.id; this.token = data.token }
        if (data.type === 'snapshot') {
          this.round = data.round
          if (data.full) { this.view = data.delta; this.result = undefined }
          else if (this.view) this.view = { ...this.view, ...data.delta }
        }
        if (data.type === 'result') this.result = data.record
      }
      if (delay) setTimeout(accept, delay)
      else accept()
    })
  }

  raw(data: unknown) {
    const value = JSON.stringify(data)
    this.upstream += Buffer.byteLength(value)
    if (this.delay) setTimeout(() => { if (this.socket.readyState === WebSocket.OPEN) this.socket.send(value) }, this.delay)
    else this.socket.send(value)
  }
  send(message: CommandBody, seq = ++this.seq) { this.raw({ v: 1, seq, ...message }) }
  input(dx = 0, dy = 0, loud = 0, charge = false) {
    this.send({ type: 'input', round: this.round, dx, dy, loud, charge, whisper: false })
  }
  async wait(predicate: () => unknown, label: string, timeout = 3500) {
    const deadline = performance.now() + timeout
    while (!predicate()) {
      assert.ok(performance.now() < deadline, `Timed out: ${label}`)
      await sleep(4)
    }
  }
  error(code: string) { return this.packets.some(({ data }) => (data.type === 'error' || data.type === 'closed') && data.code === code) }
  async disconnected() {
    if (this.socket.readyState !== WebSocket.CLOSED) await once(this.socket, 'close')
  }
}

async function harness(manual = true, capacity = 8) {
  let time = 0
  const tickTimes: number[] = []
  let dropped = 0
  const service = createRoomServer({ origins: [origin], capacity, manual,
    now: manual ? () => time : undefined,
    onTick: (duration, droppedMs) => { tickTimes.push(duration); dropped += droppedMs },
  })
  service.server.listen(0, '127.0.0.1')
  await once(service.server, 'listening')
  const address = service.server.address()
  assert.ok(address && typeof address !== 'string')
  const base = `127.0.0.1:${address.port}`
  async function create(name = 'Host') {
    const res = await fetch(`http://${base}/api/rooms`, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...build, profile: { name, avatar: 0 } }) })
    assert.equal(res.status, 201)
    return await res.json() as { code: string; token: string; base: string }
  }
  async function connect(hello: Omit<Extract<Hello, { type: 'resume' }>, 'v' | 'build'> | Omit<Extract<Hello, { type: 'join' }>, 'v' | 'build'>,
    delay = 0) {
    const socket = new WebSocket(`ws://${base}/ws`, { origin })
    const client = new Client(socket, delay)
    await once(socket, 'open')
    client.raw({ ...build, ...hello })
    await client.wait(() => client.id || client.packets.some(({ data }) => data.type === 'error'), 'handshake')
    return client
  }
  async function setup(n: number, delay = 0) {
    const { code, token } = await create()
    const host = await connect({ type: 'resume', code, token }, delay)
    const clients = [host]
    for (let i = 1; i < n; i++) clients.push(await connect({ type: 'join', code, profile: { name: `Reader ${i}`, avatar: i } }, delay))
    return { host, clients, code }
  }
  async function step(count = 1) {
    for (let i = 0; i < count; i++) {
      time += tickMs
      service.pump()
      if (i % 8 === 7) await flush()
    }
    await flush()
  }
  async function start(clients: Client[], mode: 'classic' | 'hide' = 'classic', series: 'single' | 'standard' | 'rotation' = 'single', map = library.id) {
    const host = clients[0]
    host.send({ type: 'rules', map, mode, series, transfer: true })
    for (const client of clients) client.send({ type: 'ready', ready: true })
    await host.wait(() => host.lobby.canStart, 'all ready')
    host.send({ type: 'start' })
    await host.wait(() => host.lobby.phase === 'playing', 'room start')
    if (manual) await step()
    await Promise.all(clients.map(client => client.wait(() => client.view, 'initial per-seat snapshot')))
  }
  return { service, base, create, connect, setup, start, step, tickTimes, dropped: () => dropped }
}

test('eight authenticated human seats get viewer packets, not hidden actors, identities or coordinates', async t => {
  const h = await harness()
  t.after(h.service.close)
  const { host, clients, code } = await h.setup(8)
  assert.match(code, roomCodePattern)
  const full = await h.connect({ type: 'join', code, profile: { name: 'Ninth', avatar: 0 } })
  assert.ok(full.error('room_full'))
  await h.start(clients)
  assert.equal(clients.filter(c => c.view?.own.role === 'collector').length, 1)
  assert.ok(clients.every(c => c.view?.own.bot === false && c.view.goals.length === 3))
  const collector = clients.find(client => client.view?.own.role === 'collector')!
  const hidden = clients.find(client => client !== collector && client !== host &&
    distance(client.view!.own, host.view!.own) > 8)!
  const secret = hidden.view!.own.id
  const from = hidden.view!.own.x
  await h.step(ticks(b.room.roleRevealSec))
  hidden.input(-127)
  await sleep(10)
  const at = hidden.view!.tick
  await h.step(3)
  await hidden.wait(() => hidden.view!.tick > at && hidden.view!.own.x !== from, 'hidden player moved')
  const { x, y } = hidden.view!.own
  for (const viewer of new Set([host, collector])) {
    if (viewer === hidden) continue
    const captured = viewer.packets.filter(({ data }) => data.type !== 'welcome')
    assert.ok(captured.every(({ raw }) => !raw.includes(secret) && !raw.includes(`"x":${x},"y":${y}`)))
    assert.ok(captured.every(({ raw }) => !raw.includes(hidden.token)))
    assert.ok(captured.every(({ data }) => data.type !== 'result'))
  }
  await h.step(ticks(b.room.hideStartSec))
  for (let i = 0; i < 60; i++) {
    for (const [index, client] of clients.entries()) client.input(index % 2 ? 127 : -127, index % 2 ? -127 : 127, 153)
    await flush()
    await h.step()
  }
  const measured = h.tickTimes.slice(-60)
  console.log('Eight-seat manual-clock tick sample', JSON.stringify({
    ticks: measured.length, rssMiB: Math.round(process.memoryUsage().rss / 1024 ** 2), p50: percentile(measured, .5), p95: percentile(measured, .95), p99: percentile(measured, .99), droppedMs: h.dropped(),
  }))
})

test('private lobby permissions, origins, room lock, token expiry, rotation, kicking and cleanup', async t => {
  const h = await harness()
  t.after(h.service.close)
  const denied = new WebSocket(`ws://${h.base}/ws`, { origin: 'http://invalid.example' })
  const [error] = await once(denied, 'error')
  assert.match(error.message, /403/)
  const http = await fetch(`http://${h.base}/api/rooms`, { method: 'POST', headers: { Origin: 'http://invalid.example' } })
  assert.equal(http.status, 403)
  const { host, clients: [, guest], code } = await h.setup(2)
  guest.send({ type: 'lock', locked: true })
  await guest.wait(() => guest.error('host_only'), 'host check')
  host.send({ type: 'lock', locked: true })
  await guest.wait(() => guest.lobby.locked, 'locked')
  assert.ok((await h.connect({ type: 'join', code, profile: { name: 'Locked out', avatar: 1 } })).error('room_locked'))
  const oldToken = host.token
  assert.ok((await h.connect({ type: 'resume', code, token: oldToken })).error('session_in_use'))
  host.socket.terminate()
  await guest.wait(() => guest.lobby.host === guest.id, 'host migration')
  const resumed = await h.connect({ type: 'resume', code, token: oldToken })
  assert.equal(resumed.id, host.id)
  assert.notEqual(resumed.token, oldToken)
  assert.ok((await h.connect({ type: 'resume', code, token: oldToken })).error('session_expired'))
  guest.send({ type: 'kick', target: resumed.id })
  await resumed.wait(() => resumed.error('kicked'), 'kicked')
  assert.ok((await h.connect({ type: 'resume', code, token: resumed.token })).error('session_expired'))
  guest.socket.terminate()
  await sleep(10)
  await h.step(ticks(b.room.reconnectGraceSec) + 1)
  assert.ok((await h.connect({ type: 'resume', code, token: guest.token })).error('session_expired'))
  await h.step(ticks(b.room.emptyIdleSec))
  assert.equal(h.service.roomCount(), 0)
  assert.ok((await h.connect({ type: 'join', code, profile: { name: 'Late', avatar: 1 } })).error('room_unavailable'))
})

test('command checks reject forged fields, malformed JSON, payloads and traffic spikes', async t => {
  const h = await harness()
  t.after(h.service.close)
  const { host, clients: [, guest], code } = await h.setup(2)
  await h.start([host, guest])
  const before = host.view!.own
  host.raw({ v: 1, seq: host.seq + 1, type: 'input', round: host.round, dx: 127, dy: 0, loud: 255, charge: false, whisper: false, x: 27 })
  await host.wait(() => host.error('invalid_message'), 'forged coordinates rejected')
  assert.equal(host.view!.own.x, before.x)
  await guest.wait(() => guest.lobby.host === guest.id, 'host migration')
  const resumed = await h.connect({ type: 'resume', code, token: host.token })
  for (let i = 0; i < 14; i++) resumed.send({ type: 'ping', sent: i })
  await resumed.wait(() => resumed.error('rate_limited'), 'rate limit')
  await h.step(ticks(1))
  resumed.socket.send('{bad JSON')
  await resumed.wait(() => resumed.error('invalid_message'), 'malformed JSON')
  await resumed.disconnected()
  const again = await h.connect({ type: 'resume', code, token: resumed.token })
  const closed = once(again.socket, 'close')
  again.socket.send('x'.repeat(b.limits.maxInputBytes + 1))
  const [status] = await closed
  assert.equal(status, 1009)
})

test('same-tick debt passes and duplicate actions conserve the networked ledger through the receipt', async t => {
  const h = await harness()
  t.after(h.service.close)
  const { clients } = await h.setup(3)
  await h.start(clients, 'hide')
  await h.step(ticks(15))
  const debtors = clients.filter(c => c.view?.own.role === 'debtor')
  const [sender, receiver] = debtors
  sender.input(0, 0, 153)
  receiver.input(0, 0, 153)
  await sleep(8)
  await h.step(3)
  await sender.wait(() => sender.view!.legalTargets.some(p => p.id === receiver.view!.own.id), 'eligible pass')
  const deadline = sender.view!.own.due
  const sendPass = (client: Client, target: string, actionId: number) =>
    client.send({ type: 'action', round: client.round, actionId, action: { kind: 'pass', target } })
  sendPass(sender, 'aaaaaaaaaaaa', 1)
  await sleep(8)
  await h.step()
  await sender.wait(() => sender.view!.events.some(e => e.kind === 'reject'), 'generic illegal pass')
  sendPass(sender, receiver.view!.own.id, 2)
  sendPass(sender, receiver.view!.own.id, 2)
  sendPass(receiver, sender.view!.own.id, 2)
  await sleep(8)
  await h.step(2)
  await sender.wait(() => sender.view!.events.some(e => e.kind === 'pass'), 'transfer')
  assert.equal(receiver.view!.events.filter(e => e.kind === 'pass').length, 1)
  const charged = debtors.find(c => c.view!.own.debt > 0 && c.view!.own.nextPass === 0)!
  assert.ok(charged.view!.own.due < deadline)
  await h.step(ticks(b.debt.transferDelaySec + b.debt.billContactSec + 1))
  const collector = clients.find(c => c.view!.own.role === 'collector')!
  assert.ok(!collector.view!.contacts.some(contact => contact.kind === 'bill'))
  await h.step(ticks(b.room.huntSecSmall))
  await sender.wait(() => sender.result, 'authoritative receipt')
  await receiver.wait(() => receiver.result, 'second receipt')
  assert.equal(debtors.reduce((sum, c) => sum + c.result!.passes, 0), 1)
  assert.equal(debtors.reduce((sum, c) => sum + c.result!.sent - c.result!.received, 0), 0)
  for (const c of debtors) {
    const r = c.result!
    assert.equal(r.generated + r.received, r.sent + r.billed + r.settled + r.outstanding)
    assert.equal(r.winner, 'debtors')
  }
})

test('a live Collector keeps a recoverable seat, then aborts without a scored receipt after grace', async t => {
  const h = await harness()
  t.after(h.service.close)
  const { clients, code } = await h.setup(2)
  await h.start(clients)
  await h.step(ticks(15))
  const collector = clients.find(c => c.view?.own.role === 'collector')!
  const debtor = clients.find(c => c !== collector)!
  collector.input(0, 127, 153)
  await sleep(10)
  const tick = collector.view!.tick
  await h.step(2)
  await collector.wait(() => collector.view!.tick > tick && collector.view!.own.loud > 0, 'Collector action')
  const id = collector.view!.own.id
  collector.socket.terminate()
  await debtor.wait(() => debtor.lobby.players.some(p => p.id === collector.id && !p.connected), 'away state')
  await h.step(ticks(2))
  const restored = await h.connect({ type: 'resume', code, token: collector.token })
  await restored.wait(() => restored.view, 'restored projection')
  assert.equal(restored.view!.own.id, id)
  assert.equal(restored.view!.own.loud, 0)
  assert.equal(restored.view!.own.moving, false)
  const current = restored.view!.tick
  const before = restored.view!.own.y
  restored.input(0, 127)
  await sleep(10)
  await h.step(10)
  await restored.wait(() => restored.view!.tick >= current + 10, 'stale input snapshot')
  assert.ok(Math.abs(restored.view!.own.y - before) <= b.movement.collectorTilesPerSec * b.simulation.staleInputMs / 1000 + 1e-8)
  assert.equal(restored.view!.own.moving, false)
  restored.socket.terminate()
  await debtor.wait(() => debtor.lobby.players.some(p => p.id === collector.id && !p.connected), 'second away state')
  await h.step(ticks(b.room.reconnectGraceSec) + 1)
  await debtor.wait(() => debtor.lobby.phase === 'lobby', 'unscored abort')
  assert.equal(debtor.lobby.notice, 'collector_left')
  assert.equal(debtor.result, undefined)
})

async function controlTick(h: Awaited<ReturnType<typeof harness>>, client: Client, dx: number, dy: number, loud = 0, charge = false, count = 4) {
  const tick = client.view!.tick
  client.input(dx, dy, loud, charge)
  const sent = performance.now()
  client.send({ type: 'ping', sent })
  await client.wait(() => client.packets.some(({ data }) => data.type === 'pong' && data.sent === sent), 'ordered input delivery')
  await h.step(count)
  await client.wait(() => client.view!.tick >= tick + count || client.view!.phase === 'receipt', 'applied regular movement input')
}

async function navigate(h: Awaited<ReturnType<typeof harness>>, client: Client, destination: Point) {
  const speed = client.view!.own.role === 'collector' ? b.movement.collectorTilesPerSec : b.movement.debtorTilesPerSec
  for (const point of libraryPath(client.view!.own, destination)) {
    for (const axis of ['x', 'y'] as const) {
      for (let i = 0; i < 28; i++) {
        const delta = point[axis] - client.view!.own[axis]
        if (Math.abs(delta) < .045) break
        const input = Math.round(Math.max(-127, Math.min(127, delta * 127 / (speed * tickMs * 4 / 1000))))
        await controlTick(h, client, axis === 'x' ? input : 0, axis === 'y' ? input : 0)
      }
      assert.ok(Math.abs(point[axis] - client.view!.own[axis]) < .1, `Clear route to ${JSON.stringify(point)}`)
    }
  }
}

test('actual sonar frames and a resumed full snapshot retain only a frozen echo through an aisle', async t => {
  const h = await harness()
  t.after(h.service.close)
  const { clients, code } = await h.setup(2)
  await h.start(clients, 'hide')
  await h.step(ticks(b.room.roleRevealSec + b.room.hideStartSec))
  const hunter = clients.find(client => client.view?.own.role === 'collector')!
  const debtor = clients.find(client => client !== hunter)!
  await navigate(h, hunter, { x: 20.5, y: 6.5 })
  await navigate(h, debtor, { x: 18.5, y: 8.5 })
  const hiddenId = debtor.view!.own.id
  const quiet = Math.ceil(b.audio.activeThreshold * 255)
  for (let i = 0; i < 4; i++) await controlTick(h, hunter, 0, 0, quiet)
  assert.ok(hunter.view!.sweep)
  assert.deepEqual(hunter.view!.actors, [])
  assert.equal(hunter.view!.contacts.some(c => c.kind === 'echo'), false)
  await controlTick(h, hunter, 0, 0)
  await h.step(ticks(b.radar.cooldownSec))
  const inspectFrom = hunter.view!.tick
  for (let i = 0; i < 4; i++) await controlTick(h, hunter, 0, 0, 255)
  const echo = hunter.view!.contacts.find(c => c.kind === 'echo')!
  assert.ok(echo)
  assert.equal(hunter.view!.sweep?.radius, b.radar.maxRadiusTiles)
  assert.deepEqual(hunter.view!.actors, [])
  assert.deepEqual(echo.point, { x: 18.5, y: 8.5 })
  await controlTick(h, debtor, -127, 0, 0, false, 3)
  const newPosition = debtor.view!.own
  assert.ok(distance(newPosition, echo.point) > .45)
  assert.deepEqual(hunter.view!.contacts.find(c => c.id === echo.id)?.point, echo.point)
  hunter.socket.terminate()
  await debtor.wait(() => debtor.lobby.players.some(p => p.id === hunter.id && !p.connected), 'away state')
  const resumed = await h.connect({ type: 'resume', code, token: hunter.token })
  await resumed.wait(() => resumed.view?.contacts.some(c => c.id === echo.id), 'frozen echo in reconnect snapshot')
  assert.equal(resumed.view!.own.loud, 0)
  assert.deepEqual(resumed.view!.actors, [])
  assert.deepEqual(resumed.view!.contacts.find(c => c.id === echo.id)?.point, echo.point)
  const snapshots = [...hunter.packets, ...resumed.packets].filter(({ data }) =>
    data.type === 'snapshot' && (data.delta.tick ?? 0) >= inspectFrom)
  assert.ok(snapshots.some(({ data }) => data.type === 'snapshot' && data.full))
  assert.ok(snapshots.some(({ data }) => data.type === 'snapshot' && !data.full))
  assert.ok(snapshots.every(({ raw }) => !raw.includes(hiddenId) &&
    !raw.includes(`"x":${newPosition.x},"y":${newPosition.y}`)))
  assert.ok(resumed.packets.every(({ data }) => data.type !== 'result'))
  await h.step(ticks(b.radar.revealSec))
  assert.equal(resumed.view!.contacts.some(c => c.id === echo.id), false)
})

test('two-seat Classic uses real inputs to charge, bill and escape with a reconciled receipt', async t => {
  const h = await harness()
  t.after(h.service.close)
  const { clients } = await h.setup(2)
  await h.start(clients)
  await h.step(ticks(15))
  const debtor = clients.find(c => c.view?.own.role === 'debtor')!
  const collector = clients.find(c => c !== debtor)!
  assert.equal(debtor.view!.transferEnabled, false)
  for (const goal of debtor.view!.goals) {
    await navigate(h, debtor, goal)
    await controlTick(h, debtor, 0, 0, 153, true)
    assert.ok(debtor.view!.goals.find(o => o.id === goal.id)!.progress > 0)
    assert.equal(collector.view!.goals.find(o => o.id === goal.id)?.progress, 0)
    assert.equal(collector.view!.goals.find(o => o.id === goal.id)?.active, false)
    for (let i = 0; i < 85 && debtor.view!.goals.find(o => o.id === goal.id)!.progress < 1; i++) {
      await controlTick(h, debtor, 0, 0, 153, true)
    }
    assert.equal(debtor.view!.goals.find(o => o.id === goal.id)?.progress, 1)
  }
  assert.equal(debtor.view!.exit?.available, true)
  await navigate(h, debtor, library.exit)
  for (let i = 0; i < 45 && debtor.view!.phase !== 'receipt'; i++) await controlTick(h, debtor, 0, 0, 153, true)
  await debtor.wait(() => debtor.result, 'Classic escape receipt')
  await collector.wait(() => collector.result, 'Classic loss receipt')
  const { generated, billed, settled, outstanding, individual, charge } = debtor.result!
  assert.equal(individual, 'Escaped')
  assert.equal(charge, 140000)
  assert.ok(billed > 0)
  assert.equal(generated, billed + settled + outstanding)
  assert.equal(collector.result!.winner, 'debtors')
})

test('tagged Ghost sees no hidden actors and late join waits for the next round', async t => {
  const h = await harness()
  t.after(h.service.close)
  const { clients, code, host } = await h.setup(3)
  await h.start(clients, 'hide', 'standard')
  const hunter = clients.find(c => c.view?.own.role === 'collector')!
  const ghost = clients.find(c => c !== hunter)!
  const survivor = clients.find(c => c !== hunter && c !== ghost)!
  const late = await h.connect({ type: 'join', code, profile: { name: 'Late reader', avatar: 5 } })
  assert.equal(late.view, null)
  assert.equal(late.lobby.phase, 'playing')
  await h.step(ticks(15))
  await navigate(h, hunter, ghost.view!.own)
  hunter.send({ type: 'action', actionId: 1, round: hunter.round, action: { kind: 'tag' } })
  await sleep(8)
  await h.step(2)
  await ghost.wait(() => ghost.view!.own.role === 'ghost', 'tag result')
  assert.deepEqual(ghost.view!.actors, [])
  const ghostId = ghost.view!.own.id
  const otherId = survivor.view!.own.id
  const { x, y } = ghost.view!.own
  const startTick = ghost.view!.tick
  ghost.send({ type: 'action', actionId: 1, round: ghost.round, action: { kind: 'decoy', x, y } })
  await sleep(8)
  await h.step(2)
  await ghost.wait(() => ghost.view!.own.decoys === 1, 'one decoy spent')
  await hunter.wait(() => hunter.view!.contacts.some(contact => contact.kind === 'ambient'), 'collector hears a false contact')
  const activeGhostFrames = ghost.packets.filter(({ data }) => data.type === 'snapshot' && (data.delta.tick ?? 0) > startTick)
  assert.ok(activeGhostFrames.length > 0 && activeGhostFrames.every(({ raw }) => !raw.includes(otherId) && !raw.includes(hunter.view!.own.id)))
  assert.ok(hunter.packets.filter(({ data }) => data.type === 'snapshot' && (data.delta.tick ?? 0) > startTick)
    .every(({ raw }) => !raw.includes(ghostId)))
  await h.step(ticks(b.radar.ambientContactSec) + 2)
  assert.ok(!hunter.view!.contacts.some(c => c.kind === 'ambient'))
  await h.step(hunter.view!.endsAt - hunter.view!.tick)
  await late.wait(() => late.lobby.phase === 'intermission', 'late arrival can ready at intermission')
  assert.equal(late.result, undefined)
  late.send({ type: 'ready', ready: true })
  await host.wait(() => host.lobby.players.some(p => p.id === late.id && p.ready), 'late arrival is ready')
  await h.step(ticks(b.room.receiptSec) + 1)
  await late.wait(() => late.view?.phase === 'reveal', 'late arrival enters next round')
  assert.equal(late.lobby.number, 2)
  await hunter.wait(() => hunter.round === late.round, 'first Collector enters next round')
  assert.equal(hunter.view!.own.role, 'debtor')
})

for (const rtt of [100, 250]) {
  test(`Classic and Pure with ${rtt} ms injected RTT, four and six seats, and real-time server ticks`, async t => {
    const h = await harness(false)
    t.after(h.service.close)
    const profiles = await Promise.all([h.setup(4, rtt / 2), h.setup(6, rtt / 2)])
    await Promise.all(profiles.map((room, i) => h.start(room.clients, i === 0 ? 'classic' : 'hide')))
    await Promise.all(profiles.map(room => room.host.wait(() => room.host.view?.phase === 'hunt', 'live Hunt', 20_000)))
    const tickStart = h.tickTimes.length
    const traffic = await Promise.all(profiles.map(async ({ clients, host }, i) => {
      const { upstream, downstream } = host
      const socket = host.transport!
      const before = { up: socket.bytesWritten, down: socket.bytesRead }
      const start = performance.now()
      const deb = clients.filter(c => c.view!.own.role === 'debtor').sort((a, b) =>
        distance(a.view!.own, library.stations[1]) - distance(b.view!.own, library.stations[1]))[0]
      const hunter = clients.find(c => c.view!.own.role === 'collector')!
      const tick = host.view!.tick
      const sent = performance.now()
      hunter.send({ type: 'ping', sent })
      await hunter.wait(() => hunter.packets.some(({ data }) => data.type === 'pong' && data.sent === sent), 'clock ping with delay')
      const observedRtt = performance.now() - sent
      assert.ok(observedRtt >= rtt - 8)
      const sender = setInterval(() => {
        for (const client of clients) client.input(0, 0, 153, client === deb)
      }, 50)
      try {
        await hunter.wait(() => !!hunter.view!.sweep, 'Collector sonar under latency')
        await deb.wait(() => deb.view!.own.debt > 0, 'Debtor intensity under latency')
        if (i === 0) {
          const teammate = clients.find(client => client !== deb && client !== hunter)!
          await teammate.wait(() => teammate.view!.goals.some(goal => goal.progress > .15), 'Classic machine progress synchronizes for Debtors')
          assert.ok(hunter.view!.goals.every(goal => goal.progress === 0 && !goal.active))
        }
        else assert.deepEqual(host.view!.goals, [])
        const due = deb.view!.own.due
        await deb.wait(() => deb.view!.tick >= tick + ticks(3), 'authoritative ticks under load')
        assert.equal(deb.view!.own.due, due)
      } finally { clearInterval(sender) }
      await deb.wait(() => deb.view!.own.loud === 0, 'stale loudness zeros without an update')
      const elapsed = (performance.now() - start) / 1000
      return { players: clients.length, mode: host.view!.mode, rttMs: observedRtt, measuredSeconds: elapsed,
        appUpBps: (host.upstream - upstream) / elapsed, appDownBps: (host.downstream - downstream) / elapsed,
        socketUpBps: (socket.bytesWritten - before.up) / elapsed, socketDownBps: (socket.bytesRead - before.down) / elapsed }
    }))
    const windows = h.tickTimes.slice(tickStart)
    console.log('Live latency and traffic sample', JSON.stringify({
      injectedRttMs: rtt, traffic, ticks: windows.length, tickP50Ms: percentile(windows, .5), tickP95Ms: percentile(windows, .95),
      tickP99Ms: percentile(windows, .99), droppedMs: h.dropped(),
    }))
  })
}


test('both modes start on all six maps over actual sockets; host rematches reset the map and old view', async t => {
  const h = await harness()
  t.after(h.service.close)
  for (const [index, map] of maps.entries()) {
    const { host, clients } = await h.setup(2 + index)
    const guest = clients[1]
    for (const mode of ['classic', 'hide'] as const) {
      guest.send({ type: 'rules', map: maps.at(-1)!.id, mode, series: 'single', transfer: true })
      await guest.wait(() => guest.error('host_only'), 'rule ownership')
      await h.start(clients, mode, 'single', map.id)
      assert.ok(clients.every(c => c.view?.mapId === map.id && c.view.mode === mode))
      assert.equal(clients.filter(c => c.view?.own.role === 'collector').length, 1)
      assert.ok(clients.every(c => c.view?.actors.length === 0))
      host.send({ type: 'rules', map: maps.at(-1)!.id, mode, series: 'single', transfer: true })
      await host.wait(() => host.error('round_active'), 'active map locked')
      await h.step(host.view!.endsAt - host.view!.tick + 2)
      await host.wait(() => host.lobby.phase === 'finished', 'finished round')
      host.send({ type: 'rematch' })
      await host.wait(() => host.lobby.phase === 'lobby' && !host.view, 'lobby cleared')
    }
    for (const client of clients) client.socket.close()
  }
})

test('variable delivery delays and a repeated pass resolve to a single balanced transfer', async t => {
  const h = await harness()
  t.after(h.service.close)
  const { clients } = await h.setup(3)
  await h.start(clients, 'hide')
  await h.step(ticks(b.room.roleRevealSec + b.room.hideStartSec))
  const [sender, receiver] = clients.filter(client => client.view?.own.role === 'debtor')
  assert.ok(sender && receiver)
  const waitForInput = async (delay: number, loud: number) => {
    await sleep(delay)
    sender.input(0, 0, loud)
    await sleep(8)
    await h.step(Math.max(1, Math.round(delay / tickMs)))
  }
  for (const delay of [42, 95, 58, 110, 50]) await waitForInput(delay, 153)
  await sender.wait(() => sender.view!.own.debt > 0 && sender.view!.legalTargets.length > 0, 'eligible debt after jitter')
  const amount = sender.view!.own.debt
  const target = receiver.view!.own.id
  sender.input()
  await sleep(8)
  await h.step()
  for (const delay of [60, 17, 105]) {
    await sleep(delay)
    sender.send({ type: 'action', round: sender.round, actionId: 1, action: { kind: 'pass', target } })
    await sleep(8)
    await h.step()
  }
  await receiver.wait(() => receiver.view!.own.debt === amount, 'single received amount')
  assert.equal(sender.view!.own.debt, 0)
  assert.equal(sender.view!.own.tokens, b.debt.transferTokens - 1)
  assert.equal(receiver.view!.events.filter(event => event.kind === 'pass').length, 1)
})
