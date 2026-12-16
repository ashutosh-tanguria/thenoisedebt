import { findMap } from '../../../packages/content/src/catalog.ts'
import { balance, hz } from '../../../packages/shared/src/config.ts'
import { record } from '../../../packages/shared/src/protocol.ts'
import type { Receipt } from '../../../packages/shared/src/protocol.ts'
import type { EventKind, View } from '../../../packages/shared/src/round.ts'

const memoryLimit = balance.limits.replayMemoryMB * 1024 * 1024
const frameLimit = balance.limits.replayHistorySec * 10
const eventPriority: Partial<Record<EventKind, number>> = { bill: 1, ready: 2, decoy: 3, tag: 4, pass: 5, escape: 6 }
export type ClipMark = { tick: number; title: string; priority: number }
export interface ReplayFile {
  version: 1
  frames: View[]
  highlights: ClipMark[]
  receipt: Pick<Receipt, 'winner' | 'generated' | 'billed' | 'sent' | 'score'>
}

export class ReplayHistory {
  private frames: { tick: number; json: string }[] = []
  private marks: ClipMark[] = []
  private bytes = 0
  private event = 0

  get enabled() { return this.active }
  constructor(private active = false) {}

  enable(value: boolean) {
    this.active = value
    this.clear()
  }

  clear() {
    this.frames = []
    this.marks = []
    this.bytes = this.event = 0
  }

  sample(view: View) {
    if (!this.active || (view.phase !== 'hunt' && view.phase !== 'receipt')) return
    for (const event of view.events) {
      if (event.id <= this.event) continue
      this.event = event.id
      const priority = eventPriority[event.kind]
      if (priority) this.mark(view.tick, event.message, priority)
    }
    if (view.phase === 'receipt') return
    const last = this.frames.at(-1)
    if (last && view.tick - last.tick < hz / 10) return
    // These are the rendered, authorized views. Names, IDs, input and match credentials are omitted.
    const actors = view.actors.map((actor, index) => ({ ...actor, id: `actor-${index}`, name: actor.role === 'collector' ? 'Collector' : 'Debtor' }))
    const frame: View = { ...view, own: { ...view.own, id: 'self', name: 'You' }, actors, legalTargets: [],
      events: view.events.filter(event => view.tick - event.tick <= hz).map(event => ({ ...event })) }
    const json = JSON.stringify(frame)
    if (json.length * 2 > memoryLimit) return
    this.frames.push({ tick: view.tick, json })
    this.bytes += json.length * 2
    while (this.frames.length > frameLimit || this.bytes > memoryLimit || view.tick - this.frames[0].tick >= balance.limits.replayHistorySec * hz) {
      this.bytes -= this.frames.shift()!.json.length * 2
    }
    const first = this.frames[0].tick
    this.marks = this.marks.filter(mark => mark.tick >= first)
  }

  mark(tick: number, title = 'Manual bookmark', priority = 7) {
    if (!this.active || !this.frames.length) return
    const nearby = this.marks.find(mark => Math.abs(mark.tick - tick) < hz)
    if (nearby && nearby.priority >= priority) return
    this.marks = [...this.marks.filter(mark => mark !== nearby), { tick, title, priority }]
      .sort((a, b) => b.priority - a.priority || b.tick - a.tick).slice(0, balance.limits.maxHighlights)
  }

  finish(result: Receipt): ReplayFile | null {
    if (!this.active || this.frames.length < 2) return null
    const { winner, generated, billed, sent, score } = result
    return { version: 1, frames: this.frames.map(frame => JSON.parse(frame.json) as View),
      highlights: [...this.marks].sort((a, b) => a.tick - b.tick), receipt: { winner, generated, billed, sent, score } }
  }
}

const within = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
const label = (value: unknown, max = 80): value is string => typeof value === 'string' && value.length <= max
const oneOf = (value: unknown, options: readonly string[]) => typeof value === 'string' && options.includes(value)

function isView(value: unknown): value is View {
  const frame = record(value)
  if (!frame || !label(frame.mapId, 32)) return false
  const map = findMap(frame.mapId)
  if (!map || !oneOf(frame.layout, ['compact', 'standard', 'full']) || frame.phase !== 'hunt' ||
      !oneOf(frame.mode, ['classic', 'hide']) || ![frame.tick, frame.huntAt, frame.endsAt].every(tick => within(tick, 0, 5000))) return false
  const point = (value: unknown) => {
    const p = record(value)
    return !!p && within(p.x, 0, map.width) && within(p.y, 0, map.height)
  }
  const points = (values: unknown) => Array.isArray(values) && values.length <= map.width * map.height &&
    values.every(cell => within(cell, 0, map.width * map.height - 1) && Number.isInteger(cell))
  const actor = (value: unknown) => {
    const a = record(value)
    return !!a && point(a) && label(a.id, 32) && label(a.name, 24) && within(a.palette, 0, 7) && Number.isInteger(a.palette) &&
      within(a.angle, -7, 7) && oneOf(a.role, ['collector', 'debtor', 'ghost']) && typeof a.moving === 'boolean' && typeof a.bot === 'boolean'
  }
  const own = record(frame.own), venue = record(frame.venue)
  if (!own || !actor(own) || own.id !== 'self' || own.name !== 'You' || !within(own.loud, 0, 1) ||
      !within(own.debt, 0, 100_000) || !within(own.due, 0, 5500) || !venue ||
      ![venue.lockUntil, venue.outsideUntil, venue.djUntil].every(tick => within(tick, 0, 5500)) ||
      !Array.isArray(frame.actors) || frame.actors.length > 7 || !frame.actors.every(a => actor(a) && /^actor-[0-6]$/.test(a.id) &&
        oneOf(a.name, ['Collector', 'Debtor']))) return false
  if (!points(frame.near) || !points(frame.explored) || (frame.npc !== null && !point(frame.npc))) return false
  const sweep = record(frame.sweep)
  if (frame.sweep !== null && (!sweep || !point(sweep.point) || !points(sweep.cells) ||
      !within(sweep.start, 0, 5000) || !within(sweep.radius, 0, 6))) return false
  const exit = record(frame.exit)
  if (frame.exit !== null && (!exit || !point(exit.point) || !within(exit.progress, 0, 1))) return false
  if (venue.procession !== null && !point(venue.procession)) return false
  if (!Array.isArray(frame.contacts) || frame.contacts.length > 96 || !frame.contacts.every(value => {
    const c = record(value)
    return c && point(c.point) && within(c.radius, 0, 12) && within(c.start, 0, 5000) && within(c.end, 0, 5500) &&
      oneOf(c.kind, ['ambient', 'bill', 'scanOrigin', 'echo', 'decoy', 'exit'])
  })) return false
  if (!Array.isArray(frame.goals) || frame.goals.length > 3 || !frame.goals.every(value => {
    const g = record(value)
    return g && point(g) && label(g.name, 48) && label(g.style, 32) && within(g.progress, 0, 1)
  })) return false
  if (!Array.isArray(frame.events) || frame.events.length > 96 || !frame.events.every(value => {
    const e = record(value)
    return e && label(e.kind, 16) && label(e.message) && within(e.tick, 0, 5000) &&
      (e.at === undefined || point(e.at)) && (e.to === undefined || point(e.to))
  })) return false
  return Array.isArray(frame.legalTargets) && frame.legalTargets.length === 0
}

export function openReplay(json: string): ReplayFile | null {
  if (json.length * 2 > memoryLimit + 4096) return null
  try {
    const file = record(JSON.parse(json))
    if (!file || file.version !== 1 || !Array.isArray(file.frames) || file.frames.length < 2 ||
        file.frames.length > frameLimit || !file.frames.every(isView)) return null
    const frames: View[] = file.frames
    const first = frames[0]
    const last = frames.at(-1)!
    if (last.tick - first.tick > balance.limits.replayHistorySec * hz ||
        frames.some((frame, index) => frame.mapId !== first.mapId || frame.layout !== first.layout || frame.mode !== first.mode ||
          index > 0 && frame.tick <= frames[index - 1].tick)) return null
    if (!Array.isArray(file.highlights) || file.highlights.length > balance.limits.maxHighlights || !file.highlights.every(value => {
      const mark = record(value)
      return mark && within(mark.tick, first.tick, last.tick + hz) && label(mark.title) && within(mark.priority, 1, 7)
    })) return null
    const result = record(file.receipt)
    if (!result || !oneOf(result.winner, ['collector', 'debtors']) ||
        ![result.generated, result.billed, result.sent, result.score].every(stat => within(stat, 0, 10_000_000))) return null
    return file as unknown as ReplayFile
  } catch {
    return null
  }
}
