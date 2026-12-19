import { balance as b, hz, ticks } from './config.ts'
import { clamp, distance, Queue, random, unit } from './core.ts'
import type { Point } from './core.ts'
import { idle, sanitize } from './input.ts'
import type { Action, EmoteKind, Intent } from './input.ts'
import type { RoundDuration } from './protocol.ts'
import { acousticField, blocked, contains, layoutFor, lineOfSight, makeGrid, move } from './map.ts'
import type { Grid, Layout, LevelMap, Station } from './map.ts'
import { ambientReach, beginPulse, triggerSonar, canHear, hearsField, nearbyCells, quantize, reached, sweepDistance } from './radar.ts'
import type { Contact, ContactKind, Pulse } from './radar.ts'
import { dj, orbitalRules, processionPoint, scheduledEvent, toyRules } from './venue.ts'

export type Role = 'debtor' | 'collector' | 'ghost'
export type Mode = 'classic' | 'hide'
export type Phase = 'reveal' | 'hide' | 'hunt' | 'receipt'
export type EventKind = 'scan' | 'ambient' | 'warn' | 'bill' | 'pass' | 'tag' | 'decoy' | 'ready' | 'power' | 'escape' | 'shush' | 'zone' | 'reject' | 'resolve' | 'venue' | 'dash' | 'distract' | 'sense' | 'slip' | 'bell' | 'boost'
export interface GameEvent {
  id: number; tick: number; kind: EventKind; message: string
  at?: Point; to?: Point
}
interface Stats {
  generated: number; billed: number; sent: number; received: number; settled: number; rejected: number
  passes: number; bills: number; biggest: number; charge: number; tags: number; decoys: number
  dashes: number; slips: number; distractions: number
}
interface Liability { amount: number; due: number; warned: boolean; holders: Set<string>; last: string; incoming: number }
interface Actor extends Point {
  id: string; name: string; palette: number; bot: boolean; role: Role; escaped: boolean
  angle: number; moving: boolean; level: number; noisy: boolean; whisper: boolean; charge: boolean
  vx: number; vy: number
  dashUntil: number; nextDash: number; dashX: number; dashY: number
  abilityCharges: number; nextAbility: number; senseUntil: number
  slipUntil: number; slipX: number; slipY: number; boostUntil: number; hiding: boolean
  emote: EmoteKind | null; emoteUntil: number; nextEmote: number
  input: Intent; sampled: number; lastAction: number; nextTag: number; nextSonar: number; nextBlip: number
  tokens: number; nextPass: number; repeats: Map<string, number>; debt: Liability; stats: Stats
  decoys: number; nextDecoy: number; slowUntil: number; loudTicks: number; nextShush: number
  outsideUntil: number; consoleHold: number; lockUntil: number; lockIndex: number; lockArmed: boolean
  sonarArmed: boolean; sonarWindupAt: number; nextEvent: number; nextContact: number
  events: Queue<GameEvent>; contacts: Queue<Contact>
}
interface Objective extends Station { charge: number; capacity: number; active: boolean }
export interface Participant { id: string; name: string; palette: number }
export interface RoundOptions {
  mode: Mode; collector: number; seed: number; players?: number; drill?: boolean; transfer?: boolean
  duration?: RoundDuration
  participants?: readonly Participant[]; localAvatar?: number
}
export interface Submission { intent?: Intent; action?: Action }
const names = ['You', 'Stamp', 'Carbon', 'Fold', 'Nib', 'Ledger', 'Patch', 'Memo']
const blankDebt = (): Liability => ({ amount: 0, due: 0, warned: false, holders: new Set(), last: '', incoming: 0 })
const blankStats = (): Stats => ({ generated: 0, billed: 0, sent: 0, received: 0, settled: 0, rejected: 0, passes: 0, bills: 0, biggest: 0, charge: 0, tags: 0, decoys: 0, dashes: 0, slips: 0, distractions: 0 })
export const ND = 1000
const chargePremium = (charge: number) => Math.ceil(charge * b.debt.chargePremiumPerUnit)
const debtCap = b.debt.capND * ND
const actorPoint = (actor: Point): Point => ({ x: actor.x, y: actor.y })

export function moveForRole(grid: Grid, point: Point, input: Point, role: Role, slowed: boolean, elapsedTicks = 1, exterior = false) {
  const vector = unit(input.x, input.y)
  const speed = (role === 'collector' ? b.movement.collectorTilesPerSec : b.movement.debtorTilesPerSec) * (slowed ? .64 : 1) * (exterior ? orbitalRules.movement : 1) / hz
  return move(grid, point, vector.x * speed * elapsedTicks, vector.y * speed * elapsedTicks)
}

export class Round {
  readonly options: RoundOptions
  readonly compact: boolean
  readonly layout: Layout
  readonly grid: ReturnType<typeof makeGrid>
  readonly actors: Actor[]
  readonly goals: Objective[]
  readonly events = new Queue<GameEvent>(96)
  private readonly knownCells = new Set<number>()
  explored: number[] = []
  readonly huntAt: number
  readonly endsAt: number
  phase: Phase = 'reveal'
  tick = 0
  pulse: Pulse | null = null
  exitCharge = 0
  exitIdle = 0
  exitNextPulse = 0
  result: 'debtors' | 'collector' | null = null
  outcome = ''
  nextEvent = 1
  librarian: Point
  djUntil = 0
  private readonly padReady: number[] = []
  private readonly padOccupants: Set<string>[] = []
  private readonly airlockEnds: number[] = []
  private readonly propReady: number[] = []

  get scheduled() { return scheduledEvent(this.map.rule, this.tick - this.huntAt) }
  get procession() { return this.map.rule?.kind === 'wedding' ? processionPoint(this.map.rule, this.tick - this.huntAt) : null }
  get radarMultiplier() {
    const event = this.scheduled
    return (this.map.rule?.kind === 'metro' && event && !event.warning) || this.djUntil > this.tick ? .5 : 1
  }

  constructor(readonly map: LevelMap, options: RoundOptions) {
    this.options = { ...options }
    const players = clamp(Math.floor(options.participants?.length ?? options.players ?? 3), b.room.minPlayers, b.room.maxPlayers)
    if (!Number.isInteger(options.collector) || options.collector < 0 || options.collector >= players ||
        (options.participants && options.participants.length !== players)) throw new Error('Invalid round roster or Collector')
    this.compact = players <= b.objectives.smallPlayersMax
    this.layout = layoutFor(players)
    this.grid = makeGrid(map, this.layout)
    this.librarian = { ...(map.rule ? map.collector : map.shushRoute[0]) }
    this.huntAt = options.drill ? ticks(2) : ticks(b.room.roleRevealSec + b.room.hideStartSec)
    const huntSec = options.drill ? 55
      : options.duration === 'short' ? 90
      : options.duration === 'long' ? 210
      : players < 5 ? b.room.huntSecSmall : b.room.huntSecLarge
    this.endsAt = this.huntAt + ticks(huntSec)
    const rng = random(options.seed)
    const spawn = [...map.debtors]
    if (!options.drill && rng() > .5) [spawn[0], spawn[1]] = [spawn[1], spawn[0]]
    this.actors = Array.from({ length: players }, (_, slot): Actor => {
      const hunter = slot === options.collector
      const point = hunter ? map.collector : spawn.shift()!
      return {
        ...point, ...(options.participants?.[slot] ?? { id: `p${slot}`, name: names[slot], palette: slot || options.localAvatar || 0 }),
        bot: !options.participants && slot > 0,
        role: hunter ? 'collector' : 'debtor', escaped: false,
        angle: Math.PI / 2, moving: false, level: 0, noisy: false, whisper: false, charge: false,
        vx: 0, vy: 0, dashUntil: 0, nextDash: 0, dashX: 0, dashY: 1,
        abilityCharges: hunter ? 99 : 2, nextAbility: 0, senseUntil: 0,
        slipUntil: 0, slipX: 0, slipY: 0, boostUntil: 0, hiding: false,
        emote: null, emoteUntil: 0, nextEmote: 0,
        input: idle, sampled: -100, lastAction: 0, nextTag: 0, nextSonar: 0, nextBlip: 0,
        tokens: b.debt.transferTokens, nextPass: 0, repeats: new Map(), debt: blankDebt(), stats: blankStats(),
        decoys: b.ghost.decoyCharges, nextDecoy: 0, slowUntil: 0, loudTicks: 0, nextShush: 0,
        outsideUntil: 0, consoleHold: 0, lockUntil: 0, lockIndex: -1, lockArmed: true,
        sonarArmed: true, sonarWindupAt: 0, nextEvent: 1, nextContact: 1, events: new Queue(96), contacts: new Queue(96),
      }
    })
    if (options.drill && !map.rule) {
      const first = this.actors[0]
      const other = this.actors.find(actor => actor.role === 'debtor' && actor.bot)
      if (first.role === 'collector' && other) {
        Object.assign(other, { x: 20.5, y: 6.1 })
      } else {
        Object.assign(first, { x: 18.65, y: 23.6 })
        if (other) Object.assign(other, { x: 19.9, y: 23.45 })
      }
    }
    const stations = this.compact ? map.stations.slice(0, 2) : map.stations.slice(0, b.objectives.largeCount)
    this.goals = options.mode === 'hide' ? [] : stations.map(station => ({
      ...station, active: false, charge: 0, capacity: (this.compact ? b.objectives.smallCapacity : b.objectives.largeCapacity) * ND,
    }))
  }

  get collector() { return this.actors[this.options.collector] }
  get living() { return this.actors.filter(actor => actor.role === 'debtor' && !actor.escaped) }
  get transferEnabled() { return this.actors.length > 2 && this.options.transfer !== false }
  get stationsReady() { return this.goals.length > 0 && this.goals.every(goal => goal.charge >= goal.capacity) }
  get exitOpen() { return this.exitCharge >= ticks(b.objectives.exitRequiredSec) * ND }

  clearInput(id: string) {
    const actor = this.actors.find(player => player.id === id)
    if (actor) {
      actor.input = idle; actor.sampled = -100; actor.level = 0; actor.noisy = actor.charge = actor.moving = false
      actor.vx = actor.vy = 0; actor.sonarArmed = true; actor.sonarWindupAt = 0
    }
  }

  forfeitDebtor(id: string) {
    const actor = this.living.find(player => player.id === id)
    if (!actor || this.phase === 'receipt') return
    this.clearInput(id)
    this.settle(actor)
    actor.role = 'ghost'
  }

  step(commands: ReadonlyMap<string, Submission> = new Map()) {
    if (this.phase === 'receipt') return
    this.tick++
    this.phase = this.tick >= this.huntAt ? 'hunt' : this.tick >= (this.options.drill ? 1 : ticks(b.room.roleRevealSec)) ? 'hide' : 'reveal'
    const ordered: { actor: Actor; action: Action }[] = []
    for (const actor of this.actors) {
      const supplied = commands.get(actor.id)
      if (supplied?.intent) { actor.input = sanitize(supplied.intent); actor.sampled = this.tick }
      if (supplied?.action && Number.isSafeInteger(supplied.action.id) && supplied.action.id > actor.lastAction) {
        actor.lastAction = supplied.action.id
        if (this.phase === 'hunt' || (this.phase === 'hide' && (supplied.action.kind === 'dash' || supplied.action.kind === 'emote'))) {
          ordered.push({ actor, action: supplied.action })
        }
      }
      const input = this.tick - actor.sampled < ticks(b.simulation.staleInputMs / 1000) ? actor.input : idle
      this.moveActor(actor, input)
    }
    if (this.phase === 'hide') {
      for (const { actor, action } of ordered) {
        if (action.kind === 'dash') this.dash(actor)
        if (action.kind === 'emote') this.emote(actor, action.emote)
      }
      this.explore(nearbyCells(this.grid, this.collector, b.movement.nearFieldTiles))
    }
    if (this.phase !== 'hunt') return
    this.updateVenue()
    this.updateInteractives()
    if (!this.map.rule) {
      this.moveLibrarian()
      for (const actor of this.living) this.hazard(actor)
    }
    this.radar()
    const transferred = new Set<string>()
    for (const { actor, action } of ordered) {
      if (action.kind === 'pass') this.pass(actor, action.target, transferred)
    }
    for (const { actor, action } of ordered) {
      if (action.kind === 'tag') this.tag(actor)
      if (action.kind === 'decoy') this.decoy(actor, action)
      if (action.kind === 'dash') this.dash(actor)
      if (action.kind === 'ability') this.ability(actor)
      if (action.kind === 'emote') this.emote(actor, action.emote)
    }
    this.accrue()
    this.bill()
    this.exit()
    if (this.result) return
    if (!this.living.length) this.resolve('collector', 'All Debtors tagged')
    else if (this.tick >= this.endsAt) this.resolve(this.options.mode === 'hide' ? 'debtors' : 'collector',
      this.options.mode === 'hide' ? 'A Debtor outlasted the hunt' : this.map.rule ? 'The venue sealed at closing' : 'The Library sealed at closing')
    else if (this.options.mode === 'hide' && (this.tick - this.huntAt) % ticks(b.hideAndSeek.zoneHintIntervalSec) === 0 && this.tick > this.huntAt) {
      const zones = [...new Set(this.living.map(actor => `${actor.y < this.map.height / 2 ? 'north' : 'south'}${actor.x < this.map.width / 2 ? 'west' : 'east'}`))]
      this.emit('zone', `Broad clue · ${zones.join(' / ')}`, 'all')
    }
  }

  private moveActor(actor: Actor, input: Intent) {
    if (actor.escaped || this.phase === 'reveal' || (this.phase === 'hide' && actor.role === 'collector')) {
      actor.level = 0; actor.moving = false; actor.charge = false; actor.vx = 0; actor.vy = 0; actor.hiding = false
      return
    }
    const dashing = actor.dashUntil > this.tick
    const slipping = actor.slipUntil > this.tick
    const boosted = actor.boostUntil > this.tick
    const sensing = actor.senseUntil > this.tick
    const rawVector = unit(input.x, input.y)
    const hasInput = Math.abs(rawVector.x) + Math.abs(rawVector.y) > .05
    const desiredX = slipping ? actor.slipX : dashing ? actor.dashX : rawVector.x
    const desiredY = slipping ? actor.slipY : dashing ? actor.dashY : rawVector.y
    if (!hasInput && !dashing && !slipping) {
      actor.vx = 0
      actor.vy = 0
    } else {
      const blend = slipping ? .18 : dashing ? 1 : .88
      actor.vx += (desiredX - actor.vx) * blend
      actor.vy += (desiredY - actor.vy) * blend
    }
    const speedMult = (dashing ? (actor.role === 'collector' ? 1.95 : 2.05) : 1) *
      (slipping ? 1.55 : 1) * (boosted ? 1.42 : 1) * (sensing ? 1.12 : 1)
    const baseSpeed = (actor.role === 'collector' ? b.movement.collectorTilesPerSec : b.movement.debtorTilesPerSec) *
      (actor.slowUntil > this.tick ? .64 : 1) * (this.inVacuum(actor) ? orbitalRules.movement : 1) * speedMult / hz
    const stepScale = actor.lockUntil ? 0 : 1
    const moved = move(this.grid, actor, actor.vx * baseSpeed * stepScale, actor.vy * baseSpeed * stepScale)
    actor.moving = distance(moved, actor) > .001
    Object.assign(actor, moved)
    if (hasInput && !slipping) actor.angle = Math.atan2(rawVector.y, rawVector.x)
    else if (dashing) actor.angle = Math.atan2(actor.dashY, actor.dashX)
    actor.whisper = input.whisper && actor.role === 'debtor'
    actor.noisy = input.loud / 255 >= (actor.noisy ? b.audio.inactiveThreshold : b.audio.activeThreshold)
    actor.level = (actor.noisy && actor.role !== 'ghost' ? input.loud / 255 : 0)
    actor.charge = input.charge && actor.role !== 'ghost'
    if (actor.emoteUntil <= this.tick) actor.emote = null
  }

  private updateInteractives() {
    const props = this.map.interactives
    if (!props?.length) return
    for (const actor of this.actors) actor.hiding = false
    for (const [index, prop] of props.entries()) {
      if (prop.kind === 'hide') {
        for (const actor of this.living) {
          if (!actor.moving && actor.level === 0 && distance(actor, prop) <= .78 && lineOfSight(this.grid, actor, prop)) {
            actor.hiding = true
          }
        }
        continue
      }
      if ((this.propReady[index] ?? 0) > this.tick) continue
      const triggerer = this.actors.find(actor => !actor.escaped && actor.role !== 'ghost' &&
        actor.moving && distance(actor, prop) <= .68 && lineOfSight(this.grid, actor, prop))
      if (!triggerer) continue
      if (prop.kind === 'slip') {
        this.propReady[index] = this.tick + ticks(4)
        const dir = unit(Math.cos(triggerer.angle), Math.sin(triggerer.angle))
        triggerer.slipUntil = this.tick + ticks(.65)
        triggerer.slipX = dir.x
        triggerer.slipY = dir.y
        triggerer.stats.slips++
        this.emit('slip', `Slipped on ${prop.label}!`, [triggerer.id], actorPoint(prop))
      } else if (prop.kind === 'boost') {
        this.propReady[index] = this.tick + ticks(5)
        triggerer.boostUntil = this.tick + ticks(1.6)
        this.emit('boost', `Speed boost · ${prop.label}!`, [triggerer.id], actorPoint(prop))
      } else if (prop.kind === 'bell') {
        this.propReady[index] = this.tick + ticks(8)
        const hunter = this.collector
        const listeners = triggerer === hunter ? [hunter.id] : [triggerer.id, ...(canHear(this.grid, prop, hunter) ? [hunter.id] : [])]
        if (triggerer !== hunter && canHear(this.grid, prop, hunter)) {
          this.contact('ambient', quantize(prop), b.radar.markerRadiusTiles, b.radar.ambientContactSec, [hunter.id])
        }
        this.emit('bell', `${prop.label} rang!`, listeners, actorPoint(prop))
      }
    }
  }

  private dash(actor: Actor) {
    if (actor.escaped || actor.lockUntil > this.tick || this.tick < actor.nextDash) return
    if (this.phase === 'hide' && actor.role === 'collector') return
    const dir = Math.hypot(actor.vx, actor.vy) > .15
      ? unit(actor.vx, actor.vy)
      : { x: Math.cos(actor.angle), y: Math.sin(actor.angle) }
    actor.dashX = dir.x
    actor.dashY = dir.y
    const dur = actor.role === 'collector' ? .35 : actor.role === 'ghost' ? .4 : .38
    const cd = actor.role === 'ghost' ? 3.5 : 4.5
    actor.dashUntil = this.tick + ticks(dur)
    actor.nextDash = this.tick + ticks(cd)
    actor.stats.dashes++
    this.emit('dash', actor.role === 'collector' ? 'Lunge!' : 'Dash!', [actor.id], actorPoint(actor))
  }

  private ability(actor: Actor) {
    if (actor.escaped || actor.role === 'ghost' || this.tick < actor.nextAbility) return
    if (actor.role === 'collector') {
      actor.senseUntil = this.tick + ticks(3.5)
      actor.nextAbility = this.tick + ticks(12)
      this.emit('sense', 'Overdrive Sense · sight boosted!', [actor.id], actorPoint(actor))
      return
    }
    if (actor.abilityCharges <= 0 || this.inVacuum(actor)) return
    actor.abilityCharges--
    actor.nextAbility = this.tick + ticks(12)
    actor.stats.distractions++
    // Toss distraction 3.5 tiles ahead along facing direction, clamped to walkable LOS tile.
    let target: Point = actorPoint(actor)
    for (let step = 0.5; step <= 3.5; step += 0.5) {
      const candidate = { x: actor.x + Math.cos(actor.angle) * step, y: actor.y + Math.sin(actor.angle) * step }
      if (blocked(this.grid, candidate.x, candidate.y) || !lineOfSight(this.grid, actor, candidate)) break
      target = candidate
    }
    const origin = quantize(target)
    if (canHear(this.grid, target, this.collector, ambientReach(b.ghost.decoyLevel) * this.radarMultiplier)) {
      this.contact('ambient', origin, b.radar.markerRadiusTiles, b.radar.ambientContactSec, [this.collector.id])
      this.emit('ambient', 'Nearby noise blip', [this.collector.id])
    }
    this.contact('decoy', origin, b.radar.markerRadiusTiles, b.radar.ambientContactSec, [actor.id])
    this.emit('distract', 'Distraction tossed!', [actor.id], actorPoint(actor), target)
  }

  private emote(actor: Actor, kind: EmoteKind) {
    if (actor.escaped || this.tick < actor.nextEmote) return
    actor.emote = kind
    actor.emoteUntil = this.tick + ticks(2.2)
    actor.nextEmote = this.tick + ticks(2.0)
  }

  private moveLibrarian() {
    if (this.map.rule) return
    const route = this.map.shushRoute
    const period = ticks(7)
    const step = Math.floor((this.tick - this.huntAt) / period)
    const start = route[step % route.length]
    const end = route[(step + 1) % route.length]
    const u = ((this.tick - this.huntAt) % period) / period
    this.librarian = { x: start.x + (end.x - start.x) * u, y: start.y + (end.y - start.y) * u }
  }

  private hazard(actor: Actor) {
    if (this.map.rule) return
    const rule = this.map.signature
    const inEarshot = distance(actor, this.librarian) <= rule.radius && lineOfSight(this.grid, actor, this.librarian)
    actor.loudTicks = inEarshot && this.effective(actor) > rule.effective ? actor.loudTicks + 1 : 0
    if (actor.loudTicks >= ticks(rule.sustainSec) && actor.nextShush <= this.tick) {
      actor.slowUntil = this.tick + ticks(rule.slowSec)
      actor.nextShush = this.tick + ticks(rule.cooldownSec)
      this.emit('shush', 'Shushed · briefly slowed', [actor.id], actorPoint(actor))
    }
  }

  private effective(actor: Actor) { return actor.level * (actor.whisper ? b.debt.whisperInputMultiplier : 1) }
  private quietRate(actor: Actor) { return !this.map.rule && contains(this.map.quiet, actor.x, actor.y) ? this.map.signature.multiplier : 1 }
  inVacuum(point: Point) {
    const rule = this.map.rule
    return rule?.kind === 'orbital' && contains(rule.vacuum, point.x, point.y)
  }

  private updateVenue() {
    const rule = this.map.rule
    if (!rule) return
    if (rule.kind === 'wedding') {
      const parade = this.procession
      for (const actor of this.actors) {
        if (parade && distance(actor, parade) < 1.7 && lineOfSight(this.grid, actor, parade)) {
          actor.slowUntil = Math.max(actor.slowUntil, this.tick + ticks(.45))
        }
        const hold = !this.djUntil && actor.role === 'debtor' && !actor.escaped && actor.charge &&
          this.effective(actor) >= dj.intensity && distance(actor, rule.console) <= 1.5 && lineOfSight(this.grid, actor, rule.console)
        actor.consoleHold = hold ? Math.min(ticks(dj.hold), actor.consoleHold + 1) : 0
        if (actor.consoleHold >= ticks(dj.hold) && actor.debt.amount <= debtCap - dj.cost * ND) {
          this.generate(actor, dj.cost * ND)
          this.djUntil = this.tick + ticks(dj.duration)
          this.emit('venue', 'DJ console · radar dampened', 'all')
        }
      }
    }
    if (rule.kind === 'orbital') {
      for (const actor of this.actors) {
        if (actor.escaped) continue
        if (!actor.charge) actor.lockArmed = true
        if (actor.lockUntil && actor.lockUntil <= this.tick) {
          const lock = rule.airlocks[actor.lockIndex]
          const outside = this.inVacuum(actor)
          Object.assign(actor, outside ? lock.inside : lock.outside)
          actor.outsideUntil = outside ? 0 : this.tick + ticks(orbitalRules.oxygen)
          actor.lockUntil = 0
          actor.lockIndex = -1
          this.emit('venue', outside ? 'Airlock · cabin pressure' : 'Airlock · oxygen timer started', [actor.id])
        } else if (actor.outsideUntil && actor.outsideUntil <= this.tick && !actor.lockUntil) {
          const closest = [...rule.airlocks].sort((a, b) => distance(actor, a.outside) - distance(actor, b.outside))[0]
          Object.assign(actor, closest.inside)
          actor.outsideUntil = 0
          this.emit('venue', 'Oxygen reserve · returned to the cabin', [actor.id])
        } else if (!actor.lockUntil && actor.lockArmed && actor.charge && actor.role !== 'ghost') {
          const index = rule.airlocks.findIndex(lock => {
            const entry = this.inVacuum(actor) ? lock.outside : lock.inside
            return distance(actor, entry) <= 1.2 && lineOfSight(this.grid, actor, entry)
          })
          if (index >= 0 && (this.airlockEnds[index] ?? 0) <= this.tick) {
            this.airlockEnds[index] = actor.lockUntil = this.tick + ticks(orbitalRules.cycle)
            actor.lockIndex = index
            actor.lockArmed = false
            this.emit('venue', 'Airlock cycling · 4 seconds', [actor.id])
          }
        }
      }
    }
    if (rule.kind === 'toy') {
      for (const [index, pad] of rule.pads.entries()) {
        const prior = this.padOccupants[index]
        const occupying = this.living.filter(actor => distance(actor, pad) <= .6 && lineOfSight(this.grid, actor, pad))
        this.padOccupants[index] = new Set(occupying.map(actor => actor.id))
        if ((this.padReady[index] ?? 0) > this.tick || !occupying.some(actor => actor.moving && !prior?.has(actor.id))) continue
        this.padReady[index] = this.tick + ticks(toyRules.cooldown)
        const hunter = this.collector
        if (canHear(this.grid, pad, hunter)) {
          this.contact('ambient', pad, b.radar.markerRadiusTiles, b.radar.ambientContactSec, [hunter.id])
          this.emit('ambient', 'Nearby noise blip', [hunter.id])
        }
      }
    }
  }

  private acousticAudience(source: Actor, reach: number, includeCollector = true) {
    const candidates = this.actors.filter(actor => actor !== source && actor.role !== 'ghost' && !actor.escaped &&
      (actor.role !== 'collector' ? distance(source, actor) <= Math.min(reach, b.movement.debtorSightTiles) : includeCollector && distance(source, actor) <= reach))
    if (!candidates.length) return []
    const field = acousticField(this.grid, source, reach)
    return candidates.filter(actor => hearsField(this.grid, source, actor, field, reach)).map(actor => actor.id)
  }

  private explore(cells: readonly number[]) {
    for (const cell of cells) this.knownCells.add(cell)
    if (this.knownCells.size !== this.explored.length) this.explored = [...this.knownCells]
  }

  private radar() {
    const hunter = this.collector
    this.explore(nearbyCells(this.grid, hunter, b.movement.nearFieldTiles))
    const exterior = this.inVacuum(hunter)
    const level = exterior ? 0 : hunter.level
    if (triggerSonar(hunter, level, this.tick)) {
      this.pulse = beginPulse(this.grid, actorPoint(hunter), this.tick, level, this.radarMultiplier)
      this.emit('scan', 'Sonar sweep', [hunter.id])
    }
    if (exterior) this.pulse = null
    const pulse = this.pulse
    if (pulse && this.tick - pulse.start <= ticks(b.radar.expandSec)) {
      const rim = sweepDistance(pulse, this.tick)
      let count = pulse.cells.length
      while (count < pulse.arrivals.length && pulse.arrivals[count].cost <= rim) count++
      if (count > pulse.cells.length) {
        const newlyReached = pulse.arrivals.slice(pulse.cells.length, count).map(arrival => arrival.cell)
        pulse.cells = pulse.cells.concat(newlyReached)
        this.explore(newlyReached)
      }
      for (const debtor of this.living) {
        if (pulse.acquired.has(debtor.id) || !reached(this.grid, pulse, debtor, this.tick) ||
            (pulse.start !== this.tick && reached(this.grid, pulse, debtor, this.tick - 1))) continue
        pulse.acquired.add(debtor.id)
        this.contact('echo', quantize(debtor), b.radar.markerRadiusTiles, b.radar.revealSec, [hunter.id])
        this.contact('scanOrigin', quantize(pulse.point), b.radar.markerRadiusTiles, b.radar.scanOriginContactSec, [debtor.id])
        this.emit('scan', 'Sonar contact', [hunter.id])
      }
    } else if (pulse && this.tick - pulse.start >= ticks(b.radar.expandSec + b.radar.geometryHoldSec)) this.pulse = null
    for (const actor of this.living) {
      const level = this.effective(actor)
      if (this.inVacuum(actor) || level <= b.radar.ambientThreshold || actor.nextBlip > this.tick) continue
      actor.nextBlip = this.tick + ticks(b.radar.ambientCooldownSec)
      const listeners = this.acousticAudience(actor, ambientReach(level) * this.radarMultiplier)
      this.contact('ambient', quantize(actor), b.radar.markerRadiusTiles, b.radar.ambientContactSec, listeners)
      this.emit('ambient', 'Nearby noise blip', listeners)
    }
  }

  getEligible(actor: Actor, target: Actor) {
    const a = actor.debt, d = target.debt
    return this.phase === 'hunt' && this.transferEnabled && actor.role === 'debtor' && target.role === 'debtor' &&
      !actor.escaped && !target.escaped && actor !== target && a.amount > 0 && actor.tokens > 0 && actor.nextPass <= this.tick &&
      a.amount + d.amount <= debtCap && distance(actor, target) <= b.debt.transferRadiusTiles &&
      lineOfSight(this.grid, actor, target) && a.due - this.tick >= ticks(b.debt.imminentRejectSec) &&
      (!d.amount || d.due - this.tick >= ticks(b.debt.imminentRejectSec)) &&
      !(a.last === target.id && this.tick - a.incoming < ticks(b.debt.noReturnSec)) &&
      (!actor.repeats.has(target.id) || this.tick - actor.repeats.get(target.id)! >= ticks(b.debt.repeatTargetCooldownSec)) &&
      new Set([...a.holders, ...d.holders, target.id]).size <= b.debt.maxUniqueChainHolders
  }

  private pass(actor: Actor, id: string, touched: Set<string>) {
    const target = this.actors.find(player => player.id === id)
    if (!target || touched.has(actor.id) || touched.has(id) || !this.getEligible(actor, target)) {
      this.emit('reject', 'Bill could not be passed', [actor.id])
      return
    }
    const amt = actor.debt.amount
    target.debt = {
      amount: target.debt.amount + amt,
      due: Math.min(target.debt.due || Infinity, actor.debt.due, this.tick + ticks(b.debt.transferDelaySec)),
      holders: new Set([...actor.debt.holders, ...target.debt.holders, target.id]),
      warned: true, last: actor.id, incoming: this.tick,
    }
    actor.stats.sent += amt
    target.stats.received += amt
    actor.stats.passes++
    actor.debt = blankDebt()
    actor.tokens--
    actor.nextPass = this.tick + ticks(b.debt.transferCooldownSec)
    actor.repeats.set(id, this.tick)
    touched.add(actor.id); touched.add(id)
    const others = this.actors.filter(player => player !== actor && player !== target && player.role === 'debtor' && !player.escaped &&
      distance(player, actor) <= 3 && distance(player, target) <= 3 &&
      lineOfSight(this.grid, player, actor) && lineOfSight(this.grid, player, target)).map(player => player.id)
    this.emit('pass', `Bill passed · ${(amt / ND).toFixed(1)} ND`, [actor.id, ...others], actorPoint(actor), actorPoint(target))
    this.emit('pass', `Incoming bill · ${(amt / ND).toFixed(1)} ND`, [target.id], actorPoint(actor), actorPoint(target))
  }

  private tag(actor: Actor) {
    if (actor.role !== 'collector' || this.tick < actor.nextTag) return
    actor.nextTag = this.tick + ticks(b.movement.tagCooldownSec)
    const target = this.living.filter(player => distance(player, actor) <= b.movement.tagRadiusTiles &&
      lineOfSight(this.grid, actor, player)).sort((a, b) => distance(a, actor) - distance(b, actor))[0]
    if (!target) return
    actor.stats.tags++
    this.settle(target)
    target.role = 'ghost'
    target.level = 0
    target.charge = false
    this.emit('tag', 'Debtor tagged', [actor.id, target.id], actorPoint(target))
  }

  private decoy(actor: Actor, point: Point) {
    if (actor.role !== 'ghost' || !actor.decoys || actor.nextDecoy > this.tick || !Number.isFinite(point.x) ||
        !Number.isFinite(point.y) || blocked(this.grid, point.x, point.y) || distance(actor, point) > b.ghost.placementTiles ||
        !lineOfSight(this.grid, actor, point)) return
    actor.decoys--
    actor.stats.decoys++
    actor.nextDecoy = this.tick + ticks(b.ghost.decoyCooldownSec)
    const origin = quantize(point)
    if (canHear(this.grid, point, this.collector, ambientReach(b.ghost.decoyLevel) * this.radarMultiplier)) {
      this.contact('ambient', origin, b.radar.markerRadiusTiles, b.radar.ambientContactSec, [this.collector.id])
      this.emit('ambient', 'Nearby noise blip', [this.collector.id])
    }
    this.contact('decoy', origin, b.radar.markerRadiusTiles, b.radar.ambientContactSec, [actor.id])
    this.emit('decoy', 'Decoy placed', [actor.id], point)
  }

  private generate(actor: Actor, amount: number) {
    if (amount <= 0) return
    if (!actor.debt.amount) {
      actor.debt = { ...blankDebt(), due: this.tick + ticks(b.debt.billDelaySec), holders: new Set([actor.id]) }
    }
    actor.debt.amount += amount
    actor.stats.generated += amount
  }

  private accrue() {
    const proposals = new Map<Objective, { actor: Actor; possible: number; affordable: number }[]>()
    const scheduled = this.scheduled
    const nap = this.map.rule?.kind === 'toy' && scheduled && !scheduled.warning
    for (const objective of this.goals) objective.active = false
    for (const actor of this.living) {
      const effective = this.effective(actor)
      if (effective <= 0 || this.inVacuum(actor)) continue
      const rate = this.quietRate(actor)
      const ambient = Math.floor(ND * (b.debt.ambientNDPerSec * effective * rate + (nap && effective > toyRules.intensity ? toyRules.premium : 0)) / hz)
      const credited = Math.min(ambient, debtCap - actor.debt.amount)
      this.generate(actor, credited)
      actor.stats.rejected += ambient - credited
      if (!actor.charge) continue
      const goal = this.goals.find(objective => objective.charge < objective.capacity &&
        distance(actor, objective) <= b.objectives.interactionRadiusTiles && lineOfSight(this.grid, actor, objective))
      if (!goal) continue
      const possible = Math.floor(ND * b.objectives.maxChargeUnitsPerSec * effective * rate *
        (actor.whisper ? b.debt.whisperChargeMultiplier : 1) / hz)
      const headroom = debtCap - actor.debt.amount
      const affordable = headroom > 0 ? Math.floor(headroom / b.debt.chargePremiumPerUnit) : 0
      const requests = proposals.get(goal) ?? []
      requests.push({ actor, possible, affordable })
      proposals.set(goal, requests)
    }
    for (const [goal, proposalsForGoal] of proposals) {
      const group = this.map.rule?.kind === 'hostel' && proposalsForGoal.filter(request => request.affordable > 0 &&
        distance(goal, request.actor) <= 2).length >= 2
      const requests = proposalsForGoal.map(({ actor, possible, affordable }) => {
        const boosted = group ? Math.floor(possible * 1.5) : possible
        const demand = Math.min(boosted, affordable)
        actor.stats.rejected += chargePremium(boosted) - chargePremium(demand)
        return { actor, demand }
      }).filter(request => request.demand > 0)
      if (!requests.length) continue
      const available = goal.capacity - goal.charge
      const total = requests.reduce((sum, request) => sum + request.demand, 0)
      const capacity = Math.min(available, total)
      const shares = requests.map(request => Math.floor(request.demand * capacity / total))
      let leftover = capacity - shares.reduce((sum, share) => sum + share, 0)
      for (const [i, request] of requests.entries()) {
        const extra = leftover > 0 && shares[i] < request.demand ? 1 : 0
        leftover -= extra
        const amount = shares[i] + extra
        this.generate(request.actor, chargePremium(amount))
        request.actor.stats.charge += amount
        goal.charge += amount
      }
      goal.active = true
      if (goal.charge === goal.capacity) this.emit('ready', `${goal.name} charged`, 'all', actorPoint(goal))
    }
  }

  private bill() {
    for (const actor of this.living) {
      const debt = actor.debt
      if (!debt.amount) continue
      if (debt.due <= this.tick) {
        const size = b.debt.billRadiusBase + b.debt.billRadiusGain * debt.amount / debtCap
        const origin = quantize(actor, b.debt.billQuantizationTiles)
        const audience = [actor.id, this.collector.id, ...this.acousticAudience(actor, b.radar.ambientMaxReachTiles, false)]
        this.contact('bill', origin, size * this.radarMultiplier, b.debt.billContactSec, audience)
        this.emit('bill', 'Bill issued', audience)
        actor.stats.billed += debt.amount
        actor.stats.biggest = Math.max(actor.stats.biggest, debt.amount)
        actor.stats.bills++
        actor.debt = blankDebt()
      } else if (!debt.warned && debt.due - this.tick <= ticks(b.debt.warningSec)) {
        debt.warned = true
        this.emit('warn', 'Bill due soon', [actor.id])
      }
    }
  }

  private exit() {
    if (!this.stationsReady) return
    const location = this.map.exit
    if (!this.exitOpen) {
      const combined = this.living.filter(actor => actor.charge && distance(actor, location) <= b.objectives.interactionRadiusTiles &&
        lineOfSight(this.grid, actor, location)).reduce((sum, actor) => sum + this.effective(actor), 0)
      if (combined >= b.objectives.exitEffectiveInputThreshold) {
        this.exitCharge += ND
        this.exitIdle = 0
        if (this.tick >= this.exitNextPulse) {
          this.exitNextPulse = this.tick + ticks(b.objectives.exitPulseIntervalSec)
          this.contact('exit', actorPoint(location), 3, b.objectives.exitPulseContactSec, this.actors.filter(a => a.role !== 'ghost').map(a => a.id))
        }
        if (this.exitOpen) this.emit('power', `${this.map.exitName ?? 'Service exit'} open`, 'all', actorPoint(location))
      } else {
        this.exitIdle++
        if (this.exitIdle > ticks(b.objectives.exitPauseGraceSec)) this.exitCharge = Math.max(0, this.exitCharge - b.objectives.exitDecayPerSec * ND)
      }
    }
    if (!this.exitOpen) return
    const escapees = this.living.filter(actor => distance(actor, location) <= .62 && lineOfSight(this.grid, actor, location))
    for (const actor of escapees) {
      this.settle(actor)
      actor.escaped = true
      this.emit('escape', 'Debtor escaped', 'all', actorPoint(location))
    }
    if (escapees.length) this.resolve('debtors', this.map.rule ? 'A Debtor escaped' : 'A Debtor escaped the Library')
  }

  private settle(actor: Actor) {
    actor.stats.settled += actor.debt.amount
    actor.debt = blankDebt()
  }
  private resolve(winner: 'collector' | 'debtors', outcome: string) {
    if (this.result) return
    for (const actor of this.actors) this.settle(actor)
    this.phase = 'receipt'
    this.result = winner
    this.outcome = outcome
    this.emit('resolve', outcome, 'all')
  }
  private emit(kind: EventKind, message: string, audience: string[] | 'all', at?: Point, to?: Point) {
    if (!audience.length) return
    const event = { tick: this.tick, kind, message, at, to }
    this.events.push({ ...event, id: this.nextEvent++ })
    for (const actor of this.actors) {
      if (audience !== 'all' && !audience.includes(actor.id)) continue
      if (actor.role === 'ghost' && !ghostEvent(kind)) continue
      actor.events.push({ ...event, id: actor.nextEvent++ })
    }
  }
  private contact(kind: ContactKind, point: Point, radius: number, duration: number, audience: string[]) {
    if (!audience.length) return
    const end = this.tick + ticks(duration)
    for (const actor of this.actors) {
      if (audience.includes(actor.id)) actor.contacts.push({ id: actor.nextContact++, kind, point, radius, start: this.tick, end })
    }
  }
}

export interface ActorView extends Point {
  id: string; role: Role; palette: number; bot: boolean; name: string; angle: number; moving: boolean
  dashing?: boolean; slipping?: boolean; boosted?: boolean; hiding?: boolean; emote?: EmoteKind | null
}
const publicActor = (actor: Actor, tick: number): ActorView => ({
  x: actor.x, y: actor.y, id: actor.id, role: actor.role, palette: actor.palette, bot: actor.bot,
  name: actor.name, angle: actor.angle, moving: actor.moving,
  ...(actor.dashUntil > tick ? { dashing: true } : {}),
  ...(actor.slipUntil > tick ? { slipping: true } : {}),
  ...(actor.boostUntil > tick ? { boosted: true } : {}),
  ...(actor.hiding ? { hiding: true } : {}),
  ...(actor.emote && actor.emoteUntil > tick ? { emote: actor.emote } : {}),
})
const ghostEvent = (kind: EventKind) => kind === 'tag' || kind === 'decoy' || kind === 'resolve' || kind === 'dash'

export function project(round: Round, id: string) {
  const own = round.actors.find(actor => actor.id === id)
  if (!own) throw new Error('Unknown practice viewer')
  const { grid, map, tick } = round
  const hunter = own.role === 'collector'
  const senseBonus = hunter && own.senseUntil > tick ? 1.5 : 0
  const visibleRadius = (hunter ? b.movement.nearFieldTiles : b.movement.debtorSightTiles) + senseBonus
  const sees = (point: Point) => distance(own, point) <= visibleRadius && lineOfSight(grid, own, point)
  const active = round.phase === 'hunt' || round.phase === 'hide'
  const actors = active && own.role !== 'ghost' ? round.actors.filter(actor => actor !== own && !actor.escaped &&
    actor.role !== 'ghost' && (actor.role !== 'collector' || round.phase === 'hunt') && sees(actor)).map(a => publicActor(a, tick)) : []
  const contacts = active ? own.contacts.items.filter(value => value.end > tick &&
    (own.role !== 'ghost' || value.kind === 'decoy')) : []
  const events = own.events.items.filter(event => own.role !== 'ghost' || ghostEvent(event.kind))
  const pulse = hunter && active ? round.pulse : null
  const sweep = pulse ? {
    point: pulse.point, start: pulse.start, radius: pulse.radius, cells: pulse.cells, rim: sweepDistance(pulse, tick),
  } : null
  const legal = actors.filter(actor => actor.role === 'debtor' &&
    round.getEligible(own, round.actors.find(target => target.id === actor.id)!)).sort((a, b) => distance(own, a) - distance(own, b))
  const revealLibraryNpc = !map.rule && own.role === 'debtor' && active && distance(own, round.librarian) < 8 &&
    lineOfSight(grid, own, round.librarian)
  return {
    tick, phase: round.phase, huntAt: round.huntAt, endsAt: round.endsAt, mode: round.options.mode,
    mapId: map.id, layout: round.layout,
    venue: {
      scheduled: round.scheduled, procession: round.procession, radarMultiplier: round.radarMultiplier,
      djUntil: round.djUntil, consoleHold: own.consoleHold, exterior: round.inVacuum(own),
      outsideUntil: own.outsideUntil, lockUntil: own.lockUntil,
    },
    own: { ...publicActor(own, tick), loud: own.level, whisper: own.whisper, charging: own.charge, debt: own.debt.amount,
      due: own.debt.due, warned: own.debt.warned, tokens: own.tokens, nextPass: own.nextPass, decoys: own.decoys,
      nextTag: own.nextTag, nextSonar: own.nextSonar, sonarArmed: own.sonarArmed, nextDecoy: own.nextDecoy, slowed: own.slowUntil > tick,
      nextDash: own.nextDash, nextAbility: own.nextAbility, abilityCharges: own.abilityCharges, senseUntil: own.senseUntil,
      quiet: !map.rule && contains(map.quiet, own.x, own.y) },
    actors, contacts, events, sweep,
    near: hunter ? nearbyCells(grid, own, visibleRadius) : [],
    explored: hunter ? round.explored : [],
    goals: own.role === 'ghost' ? [] : round.goals.map(goal => {
      const showActivity = active && sees(goal)
      return { id: goal.id, name: goal.name, x: goal.x, y: goal.y, style: goal.style,
        progress: !hunter || showActivity ? goal.charge / goal.capacity : Number(goal.charge >= goal.capacity),
        active: showActivity && goal.active }
    }),
    exit: round.options.mode === 'classic' && own.role !== 'ghost' ? {
      point: { ...map.exit }, available: round.stationsReady,
      progress: !hunter || (active && sees(map.exit)) ? round.exitCharge / (ticks(b.objectives.exitRequiredSec) * ND) : Number(round.exitOpen),
    } : null,
    remaining: round.living.length,
    legalTargets: legal.map(({ id, name, bot }) => ({ id, name, bot })),
    transferEnabled: round.transferEnabled,
    npc: revealLibraryNpc ? { ...round.librarian } : null,
  }
}

export type View = ReturnType<typeof project>
export function receipt(round: Round, id: string) {
  if (!round.result) return null
  const actor = round.actors.find(p => p.id === id)
  if (!actor) return null
  const collector = actor.role === 'collector'
  const survival = actor.escaped || (round.options.mode === 'hide' && actor.role === 'debtor' && round.result === 'debtors')
  const score = collector ? actor.stats.tags * 60 + (round.living.length === 0 ? 40 : 0) : survival ? 100 : round.result === 'debtors' ? 25 : 0
  const award = actor.stats.passes ? 'Paper Trail' : actor.escaped ? 'Last Exit' : actor.stats.decoys ? 'Decoy Artist' :
    actor.stats.slips >= 2 ? 'Slippery Rascal' : actor.stats.distractions >= 2 ? 'Prankster' :
    collector && actor.stats.tags >= 3 ? 'Apex Collector' : actor.stats.dashes >= 4 ? 'Dash Master' :
    actor.stats.biggest > 0 && actor.stats.biggest === Math.max(...round.actors.map(p => p.stats.biggest)) ? 'Biggest Bill' :
    survival && !actor.stats.bills ? 'Bill Dodger' : null
  return {
    winner: round.result, outcome: round.outcome, individual: collector
      ? (round.result === 'collector' ? 'Collection complete' : 'Debtor slipped away')
      : actor.escaped ? 'Escaped' : actor.role === 'ghost' ? 'Tagged' : survival ? 'Survived' : 'Exit missed',
    ...actor.stats, outstanding: actor.debt.amount, score, award,
  }
}
