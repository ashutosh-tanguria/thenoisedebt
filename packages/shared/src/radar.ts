import { balance as b, ticks } from './config.ts'
import { distance, clamp } from './core.ts'
import type { Point } from './core.ts'
import { acousticField, blocked, indexAt, lineOfSight } from './map.ts'
import type { Grid } from './map.ts'

export type ContactKind = 'ambient' | 'bill' | 'scanOrigin' | 'echo' | 'decoy' | 'exit'
export interface Contact {
  point: Point; kind: ContactKind; id: number; radius: number; start: number; end: number
}
export interface Pulse {
  point: Point; start: number; radius: number; distances: Int16Array
  arrivals: { cell: number; cost: number }[]; cells: number[]; acquired: Set<string>
}
export function quantize(point: Point, step = b.radar.contactQuantizationTiles): Point {
  return { x: Math.round(point.x / step) * step, y: Math.round(point.y / step) * step }
}

export interface SonarTrigger { sonarArmed: boolean; sonarWindupAt: number; nextSonar: number }

export function triggerSonar(state: SonarTrigger, level: number, tick: number) {
  if (level < b.audio.activeThreshold) {
    state.sonarWindupAt = 0
    if (level === 0) state.sonarArmed = true
    return false
  }
  if (!state.sonarArmed) return false
  if (state.sonarWindupAt === 0) state.sonarWindupAt = tick
  if (tick < state.nextSonar || tick - state.sonarWindupAt < ticks(b.radar.windupSec)) return false
  state.sonarArmed = false
  state.nextSonar = tick + ticks(b.radar.cooldownSec)
  return true
}

export function sonarRadius(level: number) {
  return Math.min(b.radar.maxRadiusTiles, b.radar.baseRadiusTiles + b.radar.gainRadiusTiles * clamp(level, 0, 1))
}
export function beginPulse(grid: Grid, point: Point, tick: number, level: number, multiplier = 1): Pulse {
  const radius = sonarRadius(level) * multiplier
  const distances = acousticField(grid, point, radius)
  const arrivals: Pulse['arrivals'] = []
  distances.forEach((cost, cell) => { if (cost >= 0) arrivals.push({ cell, cost }) })
  arrivals.sort((a, b) => a.cost - b.cost || a.cell - b.cell)
  return { point: { x: point.x, y: point.y }, start: tick, radius, distances, arrivals, cells: [], acquired: new Set() }
}
export function sweepDistance(pulse: Pulse, tick: number) {
  return pulse.radius * clamp((tick - pulse.start) / ticks(b.radar.expandSec), 0, 1)
}
export function hearsField(grid: Grid, source: Point, listener: Point, distances: Int16Array, reach: number) {
  if (blocked(grid, listener.x, listener.y) || distance(source, listener) > reach) return false
  const cost = distances[indexAt(grid, listener.x, listener.y)]
  return cost >= 0 && cost <= reach
}
export function reached(grid: Grid, pulse: Pulse, point: Point, tick: number) {
  return hearsField(grid, pulse.point, point, pulse.distances, sweepDistance(pulse, tick))
}
export function ambientReach(level: number) {
  const { ambientMinReachTiles, ambientMaxReachTiles } = b.radar
  return ambientMinReachTiles + (ambientMaxReachTiles - ambientMinReachTiles) * clamp(level, 0, 1)
}
export function canHear(grid: Grid, source: Point, listener: Point, reach = b.radar.ambientMaxReachTiles) {
  if (distance(source, listener) > reach) return false
  return hearsField(grid, source, listener, acousticField(grid, source, reach), reach)
}
export function nearbyCells(grid: Grid, source: Point, radius: number) {
  const cells: number[] = []
  const minX = Math.max(0, Math.floor(source.x - radius))
  const minY = Math.max(0, Math.floor(source.y - radius))
  for (let y = minY; y < Math.min(grid.height, source.y + radius); y++) {
    for (let x = minX; x < Math.min(grid.width, source.x + radius); x++) {
      const tile = { x: x + .5, y: y + .5 }
      if (distance(source, tile) <= radius && lineOfSight(grid, source, tile)) cells.push(indexAt(grid, x, y))
    }
  }
  return cells
}
