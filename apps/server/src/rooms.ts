import { randomBytes, randomInt } from 'node:crypto'
import { findMap, getMap } from '../../../packages/content/src/catalog.ts'
import { balance as b } from '../../../packages/shared/src/config.ts'
import type { Action, Intent } from '../../../packages/shared/src/input.ts'
import type { Command, Hello, LobbyState, Profile, ServerMessage } from '../../../packages/shared/src/protocol.ts'
import { receipt, Round } from '../../../packages/shared/src/round.ts'
import type { Submission, View } from '../../../packages/shared/src/round.ts'
import { roomView, viewDelta } from './projection.ts'

export interface Peer {
  send(message: ServerMessage): boolean
  close(): void
}
interface Seat {
  id: string
  profile: Profile
  token: string
  peer: Peer | null
  expires: number
  ready: boolean
  continued: boolean
  lastAction: number
  lastCollector: number
  score: number
  wins: number
  frame: View | null
  ack: number
  input?: { seq: number; time: number; intent: Intent }
  actions: { time: number; value: Action }[]
}
interface LiveRound { serial: number; state: Round; actors: Map<Seat, string> }
const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const seconds = (value: number) => value * 1000
const grace = seconds(b.room.reconnectGraceSec)
const stale = b.simulation.staleInputMs
const sessionToken = () => randomBytes(32).toString('base64url')
const playerId = () => randomBytes(9).toString('base64url')

class Room {
  readonly players = new Set<Seat>()
  readonly options: Pick<LobbyState, 'map' | 'mode' | 'series' | 'transfer' | 'duration'> = {
    map: 'midnight_library', mode: 'classic', series: 'standard', transfer: true, duration: 'standard',
  }
  host: Seat | null = null
  stage: LobbyState['phase'] = 'lobby'
  locked = false
  touched: number
  emptySince: number | null
  number = 0
  total = 0
  serial = 0
  receiptUntil: number | null = null
  notice: LobbyState['notice'] = null
  live: LiveRound | null = null

  constructor(readonly code: string, now: number) { this.touched = now; this.emptySince = now }

  get connected() { return [...this.players].filter(seat => seat.peer) }
  get ready() { return this.connected.filter(seat => seat.ready) }
  get canStart() { return this.stage === 'lobby' && this.ready.length >= b.room.minPlayers }

  add(profile: Profile, now: number) {
    const seat: Seat = {
      id: playerId(), profile, token: sessionToken(), peer: null, expires: now + grace,
      ready: false, continued: false, lastAction: 0, lastCollector: 0, score: 0, wins: 0, frame: null, ack: 0, actions: [],
    }
    this.players.add(seat)
    return seat
  }

  attach(seat: Seat, peer: Peer, now: number, clockTick: number) {
    seat.token = sessionToken()
    seat.frame = null
    seat.ack = 0
    seat.peer = peer
    this.host ??= this.connected[0]
    this.emptySince = null
    this.touched = now
    peer.send({ type: 'welcome', id: seat.id, code: this.code, token: seat.token, lastAction: seat.lastAction })
    this.broadcast()
    this.snapshot(seat, now, clockTick)
    if (this.stage === 'intermission' || this.stage === 'finished') this.sendReceipt(seat)
  }

  detach(seat: Seat, now: number) {
    seat.peer = null
    seat.expires = now + grace
    if (this.stage === 'lobby') seat.ready = false
    this.freeze(seat)
    this.presence(now)
  }

  remove(seat: Seat, now: number, reason?: string) {
    if (!this.players.delete(seat)) return
    const peer = seat.peer
    seat.peer = null
    seat.token = ''
    this.freeze(seat)
    if (peer) {
      peer.send({ type: 'closed', code: reason ?? 'left' })
      peer.close()
    }
    const id = this.live?.actors.get(seat)
    if (id && this.live && this.stage === 'playing') {
      if (id === this.live.state.collector.id) this.reset('collector_left')
      else this.live.state.forfeitDebtor(id)
    }
    this.presence(now)
  }

  private freeze(seat: Seat) {
    delete seat.input
    seat.actions.length = 0
    const id = this.live?.actors.get(seat)
    if (id) this.live?.state.clearInput(id)
  }

  private presence(now: number) {
    const connected = this.connected
    if (!this.host?.peer) this.host = connected[0] ?? null
    this.emptySince = connected.length ? null : this.emptySince ?? now
    this.touched = now
    this.broadcast()
  }

  private broadcast() {
    const lobby: LobbyState = {
      code: this.code, host: this.host?.id ?? null, locked: this.locked, ...this.options,
      players: [...this.players].map(seat => ({
        id: seat.id, ...seat.profile, connected: !!seat.peer, ready: seat.ready, continued: seat.continued,
        score: seat.score, wins: seat.wins,
      })),
      phase: this.stage, number: this.number, total: this.total, receiptUntil: this.receiptUntil,
      canStart: this.canStart, notice: this.notice,
    }
    for (const seat of this.connected) seat.peer?.send({ type: 'lobby', lobby })
  }

  private reset(notice: LobbyState['notice']) {
    this.stage = 'lobby'
    this.notice = notice
    this.live = null
    this.number = this.total = 0
    this.receiptUntil = null
    for (const seat of this.players) {
      seat.ready = seat.continued = false
      seat.frame = null
      seat.score = seat.wins = 0
      this.freeze(seat)
    }
  }

  private startRound(seats: Seat[]) {
    // A shuffled initial tie, then oldest assignment first. Keep this history through rematches.
    const oldest = Math.min(...seats.map(seat => seat.lastCollector))
    const candidates = seats.filter(seat => seat.lastCollector === oldest)
    const collector = candidates[randomInt(candidates.length)]
    collector.lastCollector = ++this.serial
    for (const seat of this.players) {
      this.freeze(seat)
      seat.frame = null
      seat.ack = 0
      seat.continued = false
    }
    const actors = new Map(seats.map(seat => [seat, playerId()]))
    const state = new Round(getMap(this.options.map), {
      mode: this.options.mode, seed: randomBytes(4).readUInt32LE(), collector: seats.indexOf(collector),
      transfer: this.options.transfer, duration: this.options.duration,
      participants: seats.map(seat => ({ id: actors.get(seat)!, name: seat.profile.name, palette: seat.profile.avatar })),
    })
    this.live = { serial: this.serial, state, actors }
    this.number++
    this.stage = 'playing'
    this.notice = null
    this.receiptUntil = null
    this.broadcast()
  }

  command(seat: Seat, message: Command, now: number): string | undefined {
    if (message.type === 'leave') { this.remove(seat, now); return }
    if (message.type === 'input' || message.type === 'action') {
      if (this.stage !== 'playing' || message.round !== this.live?.serial || !this.live.actors.has(seat)) return
      if (message.type === 'input') {
        seat.input = { seq: message.seq, time: now, intent: { x: message.dx / 127, y: message.dy / 127,
          loud: message.loud, whisper: message.whisper, charge: message.charge } }
      } else if (message.actionId > seat.lastAction && seat.actions.length < 4) {
        seat.lastAction = message.actionId
        seat.actions.push({ time: now, value: { ...message.action, id: message.actionId } })
      }
      return
    }
    if (message.type === 'continue' && this.stage === 'intermission' && (this.live?.actors.has(seat) || seat.ready)) {
      if (!seat.continued) { seat.continued = true; this.broadcast() }
      return
    }
    if (message.type === 'rematch' && this.stage === 'finished') {
      if (this.host !== seat) return 'host_only'
      this.reset(null)
      this.touched = now
      this.broadcast()
      return
    }
    if (this.stage !== 'lobby' && this.stage !== 'intermission') return 'round_active'
    if (message.type === 'ready') seat.ready = message.ready
    else if (message.type === 'profile') seat.profile = message.profile
    else {
      if (this.host !== seat) return 'host_only'
      if (this.stage !== 'lobby') return 'round_active'
      switch (message.type) {
        case 'kick': {
          const target = [...this.players].find(participant => participant.id === message.target && participant !== seat)
          if (!target) return 'unavailable'
          this.remove(target, now, 'kicked')
          return
        }
        case 'start':
          if (!this.canStart) return 'need_ready'
          this.total = this.options.series === 'rotation' ? this.ready.length : this.options.series === 'single' ? 1 : b.room.defaultRounds
          this.startRound(this.ready)
          return
        case 'rules':
          if (!findMap(message.map)) return 'unavailable'
          if (this.options.map !== message.map) for (const player of this.players) player.ready = false
          Object.assign(this.options, {
            map: message.map, mode: message.mode, series: message.series, transfer: message.transfer,
            duration: message.duration ?? this.options.duration,
          })
          break
        case 'lock': this.locked = message.locked; break
        default: return 'unavailable'
      }
    }
    this.touched = now
    this.broadcast()
    return
  }

  private sendReceipt(seat: Seat) {
    if (!this.live) return
    const id = this.live.actors.get(seat)
    const record = id ? receipt(this.live.state, id) : null
    if (record) seat.peer?.send({ type: 'result', round: this.live.serial, record, score: seat.score, wins: seat.wins })
  }

  private snapshot(seat: Seat, now: number, clockTick: number) {
    if (!seat.peer || !this.live) return
    const id = this.live.actors.get(seat)
    if (!id) return
    const view = roomView(this.live.state, id)
    const base = { type: 'snapshot' as const, round: this.live.serial, clockTick, serverTime: now, ack: seat.ack }
    const sent = seat.peer.send(seat.frame
      ? { ...base, full: false, delta: viewDelta(seat.frame, view) }
      : { ...base, full: true, delta: view, compact: this.live.state.compact })
    if (sent) seat.frame = view
  }

  sweep(now: number) {
    for (const seat of this.players) if (!seat.peer && now >= seat.expires) this.remove(seat, now, 'expired')
    return this.emptySince !== null ? now - this.emptySince >= seconds(b.room.emptyIdleSec) :
      (this.stage === 'lobby' || this.stage === 'finished') && now - this.touched >= seconds(b.room.lobbyIdleSec)
  }

  step(now: number, clockTick: number) {
    if (this.stage === 'intermission') {
      const seats = this.connected.filter(seat => this.live?.actors.has(seat) || seat.ready)
      if (now >= this.receiptUntil! || (seats.length >= b.room.minPlayers && seats.every(seat => seat.continued || (!this.live?.actors.has(seat) && seat.ready)))) {
        if (seats.length >= b.room.minPlayers) this.startRound(seats)
        else { this.reset('too_few'); this.touched = now; this.broadcast() }
      }
    }
    if (this.stage !== 'playing' || !this.live) return
    const { state, actors } = this.live
    const submissions = new Map<string, Submission>()
    for (const [seat, id] of actors) {
      if (!seat.peer) continue
      const input = seat.input
      delete seat.input
      if (input) seat.ack = input.seq
      let action = seat.actions.shift()
      while (action && now - action.time >= stale) action = seat.actions.shift()
      const intent = input && now - input.time < stale ? input.intent : undefined
      if (intent || action) submissions.set(id, { intent, action: action?.value })
    }
    state.step(submissions)
    for (const seat of this.connected) this.snapshot(seat, now, clockTick)
    if (!state.result) return
    this.stage = this.number >= this.total ? 'finished' : 'intermission'
    this.receiptUntil = this.stage === 'intermission' ? now + seconds(b.room.receiptSec) : null
    this.touched = now
    for (const [seat, id] of actors) {
      const record = receipt(state, id)!
      seat.score += record.score
      const team = id === state.collector.id ? 'collector' : 'debtors'
      seat.wins += Number(record.winner === team)
    }
    this.broadcast()
    for (const seat of this.connected) this.sendReceipt(seat)
  }

  dispose(now: number) {
    for (const seat of this.players) this.remove(seat, now, 'expired')
  }
}

export class Rooms {
  private readonly rooms = new Map<string, Room>()
  private clockTick = 0
  constructor(private readonly capacity: number) {}

  get size() { return this.rooms.size }
  get tick() { return this.clockTick }

  create(profile: Profile, now: number) {
    if (this.rooms.size >= this.capacity) return null
    let code: string
    do {
      code = Array.from({ length: b.room.codeLength }, () => alphabet[randomInt(alphabet.length)]).join('')
    } while (this.rooms.has(code))
    const room = new Room(code, now)
    this.rooms.set(code, room)
    const seat = room.add(profile, now)
    return { code, token: seat.token }
  }

  attach(hello: Hello, peer: Peer, now: number) {
    const room = this.rooms.get(hello.code)
    if (!room) return { error: 'room_unavailable' } as const
    let seat: Seat
    if (hello.type === 'join') {
      if (room.locked) return { error: 'room_locked' } as const
      if (room.players.size >= b.room.maxPlayers) return { error: 'room_full' } as const
      // A creator's reserved seat gets the first handshake.
      if (!room.host && room.stage === 'lobby' && room.emptySince !== null) return { error: 'room_unavailable' } as const
      seat = room.add(hello.profile, now)
    } else {
      const reserved = [...room.players].find(player => player.token === hello.token)
      if (!reserved || (!reserved.peer && now >= reserved.expires)) return { error: 'session_expired' } as const
      if (reserved.peer) return { error: 'session_in_use' } as const
      seat = reserved
    }
    room.attach(seat, peer, now, this.clockTick)
    return {
      command: (message: Command, time: number) => seat.peer === peer ? room.command(seat, message, time) : undefined,
      detach: (time: number) => { if (seat.peer === peer) room.detach(seat, time) },
    }
  }

  step(now: number) {
    this.clockTick++
    for (const [code, room] of this.rooms) {
      if (room.sweep(now)) { this.rooms.delete(code); room.dispose(now) }
      else room.step(now, this.clockTick)
    }
  }

  close(now: number) {
    for (const room of this.rooms.values()) room.dispose(now)
    this.rooms.clear()
  }
}

export class RateLimit {
  private remaining: number
  constructor(private readonly rate: number, private readonly burst: number, private last: number) { this.remaining = burst }
  take(now: number) {
    this.remaining = Math.min(this.burst, this.remaining + Math.max(0, now - this.last) / (1000 / this.rate))
    this.last = now
    if (this.remaining < 1) return false
    this.remaining--
    return true
  }
}

