import type { Mode, View, receipt } from './round.ts'
import type { Action, EmoteKind } from './input.ts'

export const wireVersion = 1
export const roomCodePattern = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/
export interface Profile { name: string; avatar: number }
export type Series = 'single' | 'standard' | 'rotation'
export type RoundDuration = 'short' | 'standard' | 'long'
export type WireAction = Action extends infer Item ? Item extends Action ? Omit<Item, 'id'> : never : never
type Identification = { v: 1; build: string }
export type Hello = Identification & (
  | { type: 'resume'; code: string; token: string }
  | { type: 'join'; code: string; profile: Profile }
)

type CommandBody =
  | { type: 'input'; round: number; dx: number; dy: number; loud: number; charge: boolean; whisper: boolean }
  | { type: 'action'; round: number; actionId: number; action: WireAction }
  | { type: 'ping'; sent: number }
  | { type: 'ready'; ready: boolean }
  | { type: 'profile'; profile: Profile }
  | { type: 'rules'; map: string; mode: Mode; series: Series; transfer: boolean; duration?: RoundDuration }
  | { type: 'lock'; locked: boolean }
  | { type: 'kick'; target: string }
  | { type: 'start' | 'leave' | 'rematch' | 'continue' }
export type Command = CommandBody & { v: 1; seq: number }
export type { CommandBody }

export interface LobbyState {
  code: string
  host: string | null
  locked: boolean
  players: { id: string; name: string; avatar: number; connected: boolean; ready: boolean; continued: boolean; score: number; wins: number }[]
  map: string
  mode: Mode
  series: Series
  transfer: boolean
  duration: RoundDuration
  phase: 'lobby' | 'playing' | 'intermission' | 'finished'
  number: number
  total: number
  receiptUntil: number | null
  canStart: boolean
  notice: 'collector_left' | 'too_few' | null
}
export type Receipt = NonNullable<ReturnType<typeof receipt>>
type SnapshotBase = { type: 'snapshot'; round: number; clockTick: number; serverTime: number; ack: number }
export type Snapshot = SnapshotBase & ({ full: true; delta: View; compact: boolean } | { full: false; delta: Partial<View> })
export type ServerMessage =
  | Snapshot
  | { type: 'welcome'; id: string; code: string; token: string; lastAction: number }
  | { type: 'lobby'; lobby: LobbyState }
  | { type: 'result'; round: number; record: Receipt; score: number; wins: number }
  | { type: 'pong'; sent: number; serverTime: number }
  | { type: 'error' | 'closed'; code: string }
export type ServerPacket = ServerMessage & { v: 1 }

export function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
}
const only = (data: Record<string, unknown>, ...keys: string[]) =>
  Object.keys(data).length === keys.length && keys.every(key => Object.hasOwn(data, key))
const integer = (value: unknown, min = 1, max = Number.MAX_SAFE_INTEGER): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max
const finite = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
const code = (value: unknown): value is string => typeof value === 'string' && roomCodePattern.test(value)
const token = (value: unknown): value is string => typeof value === 'string' && /^[\w-]{43}$/.test(value)
const player = (value: unknown): value is string => typeof value === 'string' && /^[\w-]{12}$/.test(value)

export function parseProfile(value: unknown): Profile | null {
  const data = record(value)
  if (!data || !only(data, 'name', 'avatar') || typeof data.name !== 'string' || data.name.length > 24 ||
      !integer(data.avatar, 0, 7)) return null
  const name = data.name.normalize('NFC').trim().replace(/ +/g, ' ')
  if (!name || !/^[\p{L}\p{M}\p{N} ._'’-]+$/u.test(name)) return null
  return { name, avatar: data.avatar }
}

export function parseCreate(value: unknown, build: string) {
  const data = record(value)
  return data && only(data, 'v', 'build', 'profile') && data.v === wireVersion && data.build === build ? parseProfile(data.profile) : null
}

export function parseHello(value: unknown, build: string): Hello | null {
  const data = record(value)
  if (!data || data.v !== wireVersion || data.build !== build || !code(data.code)) return null
  if (data.type === 'resume' && only(data, 'v', 'build', 'type', 'code', 'token') && token(data.token)) {
    return { v: 1, build, type: 'resume', code: data.code, token: data.token }
  }
  const profile = parseProfile(data.profile)
  return data.type === 'join' && only(data, 'v', 'build', 'type', 'code', 'profile') && profile
    ? { v: 1, build, type: 'join', code: data.code, profile } : null
}

const emotes = new Set<EmoteKind>(['shh', 'panic', 'taunt', 'yay'])
const durations = new Set<RoundDuration>(['short', 'standard', 'long'])

function parseAction(value: unknown): WireAction | null {
  const data = record(value)
  if (!data) return null
  if (data.kind === 'tag' && only(data, 'kind')) return { kind: 'tag' }
  if (data.kind === 'dash' && only(data, 'kind')) return { kind: 'dash' }
  if (data.kind === 'ability' && only(data, 'kind')) return { kind: 'ability' }
  if (data.kind === 'emote' && only(data, 'kind', 'emote') && typeof data.emote === 'string' && emotes.has(data.emote as EmoteKind)) {
    return { kind: 'emote', emote: data.emote as EmoteKind }
  }
  if (data.kind === 'pass' && only(data, 'kind', 'target') && player(data.target)) return { kind: 'pass', target: data.target }
  if (data.kind === 'decoy' && only(data, 'kind', 'x', 'y') && finite(data.x, 0, 128) && finite(data.y, 0, 128)) {
    return { kind: 'decoy', x: data.x, y: data.y }
  }
  return null
}

export function parseCommand(value: unknown): Command | null {
  const data = record(value)
  if (!data || data.v !== wireVersion || !integer(data.seq)) return null
  const envelope = { v: wireVersion, seq: data.seq } as const
  const keys = (...fields: string[]) => only(data, 'v', 'seq', 'type', ...fields)
  switch (data.type) {
    case 'input':
      if (keys('round', 'dx', 'dy', 'loud', 'charge', 'whisper') && integer(data.round) &&
          integer(data.dx, -127, 127) && integer(data.dy, -127, 127) && integer(data.loud, 0, 255) &&
          typeof data.charge === 'boolean' && typeof data.whisper === 'boolean') {
        return { ...envelope, type: 'input', round: data.round, dx: data.dx, dy: data.dy,
          loud: data.loud, charge: data.charge, whisper: data.whisper }
      }
      break
    case 'action': {
      const action = parseAction(data.action)
      if (keys('round', 'actionId', 'action') && integer(data.round) && integer(data.actionId) && action) {
        return { ...envelope, type: 'action', round: data.round, actionId: data.actionId, action }
      }
      break
    }
    case 'ping':
      if (keys('sent') && finite(data.sent, 0, Number.MAX_SAFE_INTEGER)) return { ...envelope, type: 'ping', sent: data.sent }
      break
    case 'ready':
      if (keys('ready') && typeof data.ready === 'boolean') return { ...envelope, type: 'ready', ready: data.ready }
      break
    case 'profile': {
      const profile = parseProfile(data.profile)
      if (keys('profile') && profile) return { ...envelope, type: 'profile', profile }
      break
    }
    case 'rules': {
      const hasDuration = Object.hasOwn(data, 'duration')
      const validKeys = hasDuration
        ? keys('map', 'mode', 'series', 'transfer', 'duration')
        : keys('map', 'mode', 'series', 'transfer')
      const duration = hasDuration ? data.duration : undefined
      if (validKeys && typeof data.map === 'string' && data.map.length <= 32 &&
          (data.mode === 'hide' || data.mode === 'classic') && typeof data.transfer === 'boolean' &&
          (data.series === 'single' || data.series === 'standard' || data.series === 'rotation') &&
          (duration === undefined || (typeof duration === 'string' && durations.has(duration as RoundDuration)))) {
        return { ...envelope, type: 'rules', map: data.map, mode: data.mode, series: data.series, transfer: data.transfer,
          ...(duration ? { duration: duration as RoundDuration } : {}) }
      }
      break
    }
    case 'lock':
      if (keys('locked') && typeof data.locked === 'boolean') return { ...envelope, type: 'lock', locked: data.locked }
      break
    case 'kick':
      if (keys('target') && player(data.target)) return { ...envelope, type: 'kick', target: data.target }
      break
    case 'start': case 'leave': case 'rematch': case 'continue':
      if (keys()) return { ...envelope, type: data.type }
  }
  return null
}
