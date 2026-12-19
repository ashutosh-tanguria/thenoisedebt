import { getMap } from '../../../packages/content/src/catalog.ts'
import { roomBuild } from '../../../packages/content/src/network.ts'
import { balance as b, tickMs } from '../../../packages/shared/src/config.ts'
import { clamp, distance } from '../../../packages/shared/src/core.ts'
import { idle } from '../../../packages/shared/src/input.ts'
import type { Action, Intent } from '../../../packages/shared/src/input.ts'
import { makeGrid } from '../../../packages/shared/src/map.ts'
import { roomCodePattern, wireVersion } from '../../../packages/shared/src/protocol.ts'
import type { CommandBody, Hello, LobbyState, Profile, ServerPacket, Snapshot, WireAction } from '../../../packages/shared/src/protocol.ts'
import { moveForRole } from '../../../packages/shared/src/round.ts'
import type { View } from '../../../packages/shared/src/round.ts'

type Credentials = Extract<Hello, { type: 'resume' }>
const storageKey = 'noise-debt.private-room.1'
const builds = { v: wireVersion, build: roomBuild } as const
const clockGrace = b.room.reconnectGraceSec * 1000
const defaultGrid = makeGrid(getMap('midnight_library'))

interface Sample { time: number; view: View }

export class RoomConnection {
  id = ''
  lobby: LobbyState | null = null
  view: View | null = null
  round = 0
  grid = defaultGrid
  rtt = 0
  lastLoudSent: number | null = null
  base = location.origin
  status: 'idle' | 'connecting' | 'connected' | 'reconnecting' = 'idle'
  private eye: Sample[] = []
  private inputs: { seq: number; time: number; intent: Intent }[] = []
  private socket: WebSocket | null = null
  private credentials: Credentials | null = null
  private sequence = 0
  private actionId = 0
  private retry = 0
  private timeout = 0
  private pingTimer = 0
  private recoveryUntil = 0
  private clockTick = -1
  private nextInput = 0
  private offset = 0
  private clockKnown = false
  private lastSnapshot = 0
  private lastMessage = 0
  private snapshotTime = 0
  private failure = ''
  private pingSent = -1

  constructor(private readonly update: (packet?: ServerPacket) => void) {}

  get serverTime() { return performance.now() + this.offset }
  get elapsedSnapshotTicks() {
    return this.clockKnown ? Math.floor(clamp(this.serverTime - this.snapshotTime, 0, b.simulation.staleInputMs) / tickMs) : 0
  }

  async create(profile: Profile) {
    if (this.status !== 'idle') return
    this.status = 'connecting'
    this.update()
    try {
      const response = await fetch('/api/rooms', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...builds, profile }),
        signal: AbortSignal.timeout(5000),
      })
      const reply = await response.json()
      if (this.status !== 'connecting') return
      if (!response.ok) { this.end(reply.error ?? 'unavailable'); return }
      this.base = reply.base
      this.connect({ ...builds, type: 'resume', code: reply.code, token: reply.token })
    } catch { if (this.status === 'connecting') this.end('unavailable') }
  }

  join(code: string, profile: Profile) {
    if (this.status !== 'idle') return
    this.status = 'connecting'
    this.base = location.origin
    this.connect({ ...builds, type: 'join', code, profile })
  }

  restore(code: string | null) {
    try {
      const value = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null')
      if (!value || typeof value.token !== 'string' || !roomCodePattern.test(value.code) || (code && value.code !== code)) return false
      this.credentials = { ...builds, type: 'resume', code: value.code, token: value.token }
      this.recoveryUntil = performance.now() + clockGrace
      this.status = 'reconnecting'
      this.connect(this.credentials)
      return true
    } catch { return false }
  }

  private resetFrames() {
    this.lastLoudSent = null
    this.view = null
    this.eye = []
    this.inputs = []
    this.clockTick = -1
    this.lastSnapshot = 0
  }

  private connect(hello: Hello) {
    const url = new URL('/ws', location.href)
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    const socket = new WebSocket(url)
    this.socket = socket
    this.sequence = 0
    this.failure = ''
    this.clockKnown = false
    this.rtt = 0
    this.pingSent = -1
    this.resetFrames()
    this.update()
    this.timeout = window.setTimeout(() => this.interrupt(socket), 5000)
    socket.onopen = () => { if (this.socket === socket) socket.send(JSON.stringify(hello)) }
    socket.onmessage = event => {
      if (this.socket !== socket || typeof event.data !== 'string') return
      const packet = JSON.parse(event.data) as ServerPacket
      if (packet.v !== wireVersion) return
      this.lastMessage = performance.now()
      switch (packet.type) {
        case 'welcome':
          clearTimeout(this.timeout)
          this.status = 'connected'
          this.id = packet.id
          this.actionId = packet.lastAction
          this.credentials = { ...builds, type: 'resume', code: packet.code, token: packet.token }
          try { sessionStorage.setItem(storageKey, JSON.stringify(this.credentials)) } catch { /* Optional reload recovery. */ }
          this.ping()
          this.pingTimer = window.setInterval(() => {
            if (!document.hidden && performance.now() - this.lastMessage > 6500) this.interrupt(socket)
            else this.ping()
          }, 2000)
          break
        case 'pong': {
          const received = performance.now()
          if (packet.sent !== this.pingSent) return
          const rtt = received - packet.sent
          const offset = packet.serverTime - (packet.sent + received) / 2
          if (!this.clockKnown || rtt <= this.rtt + 40) this.offset = this.clockKnown ? this.offset * .8 + offset * .2 : offset
          this.rtt = this.clockKnown ? this.rtt * .8 + rtt * .2 : rtt
          this.clockKnown = true
          return
        }
        case 'snapshot':
          if (this.snapshot(packet)) this.update(packet)
          return
        case 'lobby':
          this.lobby = packet.lobby
          if (this.lobby.phase === 'lobby') { this.round = 0; this.resetFrames() }
          break
        case 'error':
          if (this.status !== 'connected') { this.failure = packet.code; return }
          break
        case 'closed':
          this.end(packet.code)
          return
      }
      this.update(packet)
    }
    socket.onclose = event => {
      if (this.socket !== socket) return
      if (event.code === 1008 && this.status === 'connected') { this.end('invalid_message'); return }
      this.interrupt(socket)
    }
  }

  interrupt(socket = this.socket) {
    if (!socket || this.socket !== socket) return
    this.socket = null
    socket.close()
    clearTimeout(this.timeout)
    clearInterval(this.pingTimer)
    if (!this.credentials || (this.failure && this.failure !== 'session_in_use')) { this.end(this.failure || 'unavailable'); return }
    if (this.status !== 'reconnecting') this.recoveryUntil = performance.now() + clockGrace
    this.resetFrames()
    this.status = 'reconnecting'
    this.update()
    if (performance.now() >= this.recoveryUntil) { this.end('session_expired'); return }
    this.retry = window.setTimeout(() => { if (this.credentials) this.connect(this.credentials) }, 500)
  }

  private ping() {
    this.pingSent = performance.now()
    this.send({ type: 'ping', sent: this.pingSent })
  }

  send(command: CommandBody) {
    if (this.status !== 'connected' || this.socket?.readyState !== WebSocket.OPEN || this.socket.bufferedAmount > 8192) return 0
    const seq = ++this.sequence
    this.socket.send(JSON.stringify({ v: wireVersion, seq, ...command }))
    return seq
  }

  leave() {
    this.send({ type: 'leave' })
    this.end()
  }

  private end(code?: string) {
    const socket = this.socket
    this.socket = null
    socket?.close()
    clearTimeout(this.retry)
    clearTimeout(this.timeout)
    clearInterval(this.pingTimer)
    this.credentials = null
    try { sessionStorage.removeItem(storageKey) } catch { /* Storage can be disabled. */ }
    this.lobby = null
    this.id = ''
    this.round = 0
    this.status = 'idle'
    this.resetFrames()
    this.update(code ? { v: 1, type: 'error', code } : undefined)
  }

  control(intent: Intent, now: number, action?: Action, immediate = false) {
    if (!this.view || this.view.phase === 'receipt' || this.status !== 'connected') return
    if (now + 1 >= this.nextInput || immediate) {
      this.nextInput += tickMs
      if (immediate || this.nextInput <= now) this.nextInput = now + tickMs
      const dx = Math.round(intent.x * 127), dy = Math.round(intent.y * 127)
      const seq = this.send({ type: 'input', round: this.round, dx, dy, loud: intent.loud, charge: intent.charge, whisper: intent.whisper })
      if (seq) {
        this.lastLoudSent = intent.loud
        this.inputs.push({ seq, time: now, intent: { ...intent, x: dx / 127, y: dy / 127 } })
        if (this.inputs.length > 12) this.inputs.shift()
      }
    }
    if (action) {
      const payload: WireAction =
        action.kind === 'tag' ? { kind: 'tag' }
        : action.kind === 'dash' ? { kind: 'dash' }
        : action.kind === 'ability' ? { kind: 'ability' }
        : action.kind === 'emote' ? { kind: 'emote', emote: action.emote }
        : action.kind === 'pass' ? { kind: 'pass', target: action.target }
        : { kind: 'decoy', x: action.x, y: action.y }
      this.send({ type: 'action', round: this.round, actionId: ++this.actionId, action: payload })
    }
  }

  release() { this.control(idle, performance.now(), undefined, true) }

  private snapshot(packet: Snapshot) {
    if (packet.clockTick <= this.clockTick) return false
    if (packet.full) {
      this.grid = makeGrid(getMap(packet.delta.mapId), packet.delta.layout)
      this.round = packet.round
      this.resetFrames()
      this.nextInput = 0
      this.view = packet.delta
    } else if (this.view && packet.round === this.round) {
      if (packet.delta.own && packet.delta.own.role !== this.view.own.role) this.inputs = []
      this.view = { ...this.view, ...packet.delta }
    } else return false
    this.clockTick = packet.clockTick
    this.lastSnapshot = performance.now()
    this.snapshotTime = packet.serverTime
    if (!this.clockKnown) this.offset = packet.serverTime - this.lastSnapshot
    this.inputs = this.inputs.filter(input => input.seq > packet.ack && this.lastSnapshot - input.time < b.simulation.staleInputMs)
    this.eye.push({ time: packet.serverTime, view: this.view })
    if (this.eye.length > 16) this.eye.shift()
    return true
  }

  displayTick(now: number) {
    return (this.view?.tick ?? 0) + Math.max(0, now - this.lastSnapshot) / tickMs
  }

  display(now: number, current: Intent): View | null {
    const view = this.view
    if (!view || view.phase === 'receipt' || this.status !== 'connected') return view
    if (now - this.lastSnapshot > b.simulation.staleInputMs) return { ...view, actors: [], npc: null, legalTargets: [],
      goals: view.goals.map(goal => ({ ...goal, active: false, progress: view.own.role === 'collector' ? Number(goal.progress === 1) : goal.progress })),
    }
    const when = now + this.offset - Math.max(b.simulation.interpolationMs, this.rtt / 2 + 65)
    const upper = this.eye.findIndex(sample => sample.time >= when)
    const left = this.eye[upper > 0 ? upper - 1 : upper === 0 ? 0 : this.eye.length - 1]
    const right = this.eye[upper < 0 ? this.eye.length - 1 : upper]
    const blend = clamp((when - left.time) / Math.max(1, right.time - left.time), 0, 1)
    const actors = view.actors.map(actor => {
      if (view.own.role !== actor.role) return actor
      const from = left.view.actors.find(sample => sample.id === actor.id && sample.role === actor.role)
      const to = right.view.actors.find(sample => sample.id === actor.id && sample.role === actor.role)
      return from && to ? { ...actor, x: from.x + (to.x - from.x) * blend, y: from.y + (to.y - from.y) * blend } : actor
    })
    const own = view.own
    if (view.venue.lockUntil > view.tick || view.phase === 'reveal' || (view.phase === 'hide' && own.role === 'collector')) {
      return { ...view, actors }
    }
    let point = { x: own.x, y: own.y }
    for (const { intent } of this.inputs) point = moveForRole(this.grid, point, intent, own.role, own.slowed, 1, view.venue.exterior)
    const last = this.inputs.at(-1)
    const fraction = last ? clamp((now - last.time) / tickMs, 0, 1) : 0
    point = moveForRole(this.grid, point, current, own.role, own.slowed, fraction, view.venue.exterior)
    return { ...view, actors, own: { ...own, ...point, moving: distance(own, point) > .001 || own.moving,
      angle: Math.abs(current.x) + Math.abs(current.y) > .05 ? Math.atan2(current.y, current.x) : own.angle } }
  }
}
