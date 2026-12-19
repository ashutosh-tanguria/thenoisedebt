import { balance } from './config.ts'
import { distance, random } from './core.ts'
import type { Point } from './core.ts'
import { flood, indexAt, lineOfSight } from './map.ts'
import type { Grid, LevelMap } from "./map.ts"
import type { Action } from './input.ts'
import type { Submission, View } from './round.ts'

const button = Math.round(balance.audio.buttonLevel * 255)
export class PracticeBot {
  private order = 1
  private lastTarget?: Point
  private route?: Int16Array
  private readonly rng: () => number
  private waypoint = 0
  private scanUntil = 0
  private nextScan = 0

  constructor(private readonly grid: Grid, private readonly slot: number,
    seed: number, private readonly drill: boolean, private readonly map?: LevelMap) {
    this.rng = random(seed + slot * 4171)
  }

  play(view: View): Submission {
    const { tick, own, phase, huntAt } = view
    let target: Point | undefined
    let loud = 0
    let charge = false
    let whisper = false
    let action: Action | undefined
    if (own.role === 'collector' && phase === 'hunt') {
      const found = view.actors.find(actor => actor.role === 'debtor')
      if (found && distance(own, found) <= balance.movement.tagRadiusTiles && tick >= own.nextTag) {
        action = { kind: 'tag', id: this.order++ }
      } else if (found && distance(own, found) > balance.movement.tagRadiusTiles && distance(own, found) < 4.5 && tick >= own.nextDash) {
        action = { kind: 'dash', id: this.order++ }
      } else if (!found && tick >= own.nextAbility && tick > huntAt + 120 && tick % 90 === this.slot % 90) {
        action = { kind: 'ability', id: this.order++ }
      }
      const contact = [...view.contacts].reverse().find(c => c.kind === 'echo' || c.kind === 'bill' || c.kind === 'ambient' || c.kind === 'exit')
      const patrol = this.map?.rule ? [...this.map.stations, ...this.map.debtors.slice(0, 3)] : [{ x: 20.5, y: 13.4 }, { x: 7, y: 21 }, { x: 21.5, y: 23.5 }, { x: 33.5, y: 21.5 }, { x: 35.5, y: 7.6 }, { x: 19.8, y: 6.4 }]
      if (distance(own, patrol[this.waypoint]) < .9) this.waypoint = (this.waypoint + 1) % patrol.length
      target = found ?? contact?.point ?? patrol[this.waypoint]
      if (tick >= this.nextScan) {
        this.nextScan = tick + 36 + Math.floor(this.rng() * 34)
        this.scanUntil = tick + 5
      }
      if (tick < this.scanUntil) loud = button
      if (this.drill && tick - huntAt < (view.mode === 'classic' ? 760 : 220)) { target = undefined; loud = 0; action = undefined }
    } else if (own.role === 'debtor' && phase !== 'reveal') {
      const collector = view.actors.find(actor => actor.role === 'collector')
      const wanted = view.exit?.available ? { ...view.exit.point, progress: view.exit.progress } : view.goals
        .filter(goal => goal.progress < 1).sort((a, b) => distance(own, a) - distance(own, b))[0]
      if (collector && distance(own, collector) < 4.2) {
        whisper = true
        if (tick >= own.nextDash && distance(own, collector) < 3.4) action = { kind: 'dash', id: this.order++ }
        else if (own.abilityCharges > 0 && tick >= own.nextAbility && distance(own, collector) < 3.8) action = { kind: 'ability', id: this.order++ }
        const refuges = this.map?.rule ? [...this.map.debtors] : [{ x: 6.5, y: 12.5 }, { x: 16.4, y: 18.7 }, { x: 23.5, y: 23.5 }, { x: 34.5, y: 17.5 }]
        target = refuges.sort((a, b) => distance(b, collector) - distance(a, collector))[0]
      } else if (this.drill && view.huntAt + 160 > tick) {
        if (view.own.x > 18) loud = tick % 30 < 18 && view.mode === 'hide' ? button : 0
      } else if (wanted) {
        if (distance(own, wanted) < 1.1 && lineOfSight(this.grid, own, wanted)) {
          charge = phase === 'hunt'
          if (charge) loud = button
          if (wanted.progress >= 1 && view.exit?.available) target = wanted
        } else target = wanted
      } else {
        const hideouts = this.map?.rule ? this.map.debtors : [{ x: 8, y: 14.5 }, { x: 34.5, y: 8 }, { x: 6.6, y: 26 }, { x: 30.5, y: 22.5 }]
        target = hideouts[(this.slot + Math.floor(tick / 900)) % hideouts.length]
        if (distance(own, target) < 1) target = undefined
      }
      const pass = view.legalTargets[0]
      if (pass && own.warned && own.debt >= 20_000 && tick % 6 === this.slot % 6) {
        action = { kind: 'pass', id: this.order++, target: pass.id }
      }
    } else if (own.role === 'ghost' && own.decoys && tick >= own.nextDecoy && tick % 47 === this.slot % 47) {
      action = { kind: 'decoy', id: this.order++, x: own.x, y: own.y }
    }
    const vector = target ? this.vector(own, target) : { x: 0, y: 0 }
    return { intent: { ...vector, loud, charge, whisper }, action }
  }

  private vector(from: Point, to: Point): Point {
    const vectorTo = (point: Point) => {
      const dx = point.x - from.x, dy = point.y - from.y
      const length = Math.max(.12, Math.hypot(dx, dy))
      return { x: dx / length, y: dy / length }
    }
    if (distance(from, to) < .09) return { x: 0, y: 0 }
    if (lineOfSight(this.grid, from, to) &&
        lineOfSight(this.grid, { x: from.x - .22, y: from.y - .22 }, { x: to.x - .22, y: to.y - .22 }) &&
        lineOfSight(this.grid, { x: from.x + .22, y: from.y + .22 }, { x: to.x + .22, y: to.y + .22 })) return vectorTo(to)
    if (!this.lastTarget || indexAt(this.grid, to.x, to.y) !== indexAt(this.grid, this.lastTarget.x, this.lastTarget.y)) {
      this.route = flood(this.grid, to)
      this.lastTarget = to
    }
    const x = Math.floor(from.x), y = Math.floor(from.y)
    const route = this.route!
    let next = { x, y }
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const xx = x + dx, yy = y + dy
      if (xx < 0 || xx >= this.grid.width || yy < 0 || yy >= this.grid.height) continue
      const length = route[indexAt(this.grid, xx, yy)]
      if (length >= 0 && length < route[indexAt(this.grid, next.x, next.y)]) next = { x: xx, y: yy }
    }
    const center = { x: x + .5, y: y + .5 }
    if ((next.x !== x && Math.abs(from.y - center.y) > .16) ||
        (next.y !== y && Math.abs(from.x - center.x) > .16)) return vectorTo(center)
    return vectorTo({ x: next.x + .5, y: next.y + .5 })
  }
}
