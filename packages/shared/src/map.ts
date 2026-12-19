import type { Point } from './core.ts'

export interface Rect extends Point { w: number; h: number }
export type PropKind = 'bed' | 'desk' | 'laundry' | 'locker' | 'table' | 'notice' | 'turnstile' | 'train' | 'kiosk' | 'luggage' | 'signal' | 'dais' | 'floral' | 'fabric' | 'buffet' | 'dhol' | 'crate' | 'lab' | 'tank' | 'garden' | 'pod' | 'solar' | 'blocks' | 'castle' | 'plush' | 'rings' | 'toytrain' | 'shelf' | 'study' | 'cabinet' | 'counter' | 'planter' | 'pillar' | 'globe' | 'cart' | 'bench' | 'ladder'
export interface Prop extends Rect { kind: PropKind; shade?: number }
export type InteractiveKind = 'slip' | 'bell' | 'boost' | 'hide'
export interface InteractiveProp extends Point { id: string; kind: InteractiveKind; label: string }
export interface Station extends Point { id: string; name: string; style: string }
export interface AcousticPortal { from: Point; to: Point; costTiles: number }
export type Layout = 'compact' | 'standard' | 'full'
export type VenueRule =
  | { kind: 'hostel' }
  | { kind: 'metro' }
  | { kind: 'wedding'; console: Point; procession: readonly [Point, Point] }
  | { kind: 'orbital'; vacuum: Rect; airlocks: readonly { inside: Point; outside: Point }[] }
  | { kind: 'toy'; pads: readonly Point[] }
export interface BaseMap {
  id: string; version: string; name: string; width: number; height: number
  rooms: (Rect & { name: string; hue: 'oak' | 'slate' | 'rose' | 'jade' })[]
  walls: Rect[]
  props: Prop[]
  lamps: Point[]
  stations: Station[]
  collector: Point
  debtors: Point[]
  exit: Point
  exitName?: string
  interactives?: readonly InteractiveProp[]
  acousticPortals?: readonly AcousticPortal[]
  closures?: Partial<Record<Layout, readonly Rect[]>>
}
export interface LibraryMap extends BaseMap {
  rule?: undefined
  quiet: Rect
  shushRoute: Point[]
  signature: { multiplier: number; radius: number; effective: number; sustainSec: number; slowSec: number; cooldownSec: number }
}
export interface VenueMap extends BaseMap { rule: VenueRule }
export type LevelMap = LibraryMap | VenueMap
export const layoutFor = (players: number): Layout => players <= 3 ? 'compact' : players <= 5 ? 'standard' : 'full'
export const contains = (r: Rect, x: number, y: number) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h

export interface Grid {
  width: number
  height: number
  solid: Uint8Array
  acousticLinks?: ReadonlyMap<number, readonly { to: number; cost: number }[]>
}

export const indexAt = (grid: Grid, x: number, y: number) => Math.floor(y) * grid.width + Math.floor(x)

export function blocked(grid: Grid, x: number, y: number) {
  return x < 0 || y < 0 || x >= grid.width || y >= grid.height || grid.solid[indexAt(grid, x, y)] !== 0
}

export function fits(grid: Grid, p: Point, r = 0.27) {
  return !blocked(grid, p.x - r, p.y - r) && !blocked(grid, p.x + r, p.y - r) &&
    !blocked(grid, p.x - r, p.y + r) && !blocked(grid, p.x + r, p.y + r)
}

export function makeGrid(map: LevelMap, variant: Layout | boolean = 'full'): Grid {
  const layout = typeof variant === 'boolean' ? variant ? 'compact' : 'full' : variant
  const closures = map.closures?.[layout] ?? (!map.rule && layout === 'compact' ? [{ x: 1, y: 2, w: 6, h: 4 }] : [])
  const rule = map.rule
  const zones = !rule ? [map.quiet] : rule.kind === 'orbital' ? [rule.vacuum] : []
  const landmarks = !rule ? map.shushRoute : rule.kind === 'wedding' ? [rule.console, ...rule.procession] :
    rule.kind === 'orbital' ? rule.airlocks.flatMap(lock => [lock.inside, lock.outside]) : rule.kind === 'toy' ? rule.pads : []
  if (!map.id || !map.version || !Number.isInteger(map.width) || !Number.isInteger(map.height) ||
      map.width < 4 || map.height < 4 || map.width * map.height > 6000) throw new Error('Invalid map dimensions')
  const { width, height } = map
  for (const bounds of [...map.rooms, ...map.walls, ...map.props, ...closures, ...zones]) {
    if (![bounds.x, bounds.y, bounds.w, bounds.h].every(Number.isInteger) ||
        bounds.x < 0 || bounds.y < 0 || bounds.w < 1 || bounds.h < 1 ||
        bounds.x + bounds.w > width || bounds.y + bounds.h > height) {
      throw new Error('Invalid map rectangle')
    }
  }
  const grid: Grid = { width, height, solid: new Uint8Array(width * height).fill(1) }
  for (const room of map.rooms) {
    for (let y = room.y; y < room.y + room.h; y++) {
      for (let x = room.x; x < room.x + room.w; x++) grid.solid[indexAt(grid, x, y)] = 0
    }
  }
  for (const wall of [...map.walls, ...map.props, ...closures]) {
    for (let y = wall.y; y < wall.y + wall.h; y++) {
      for (let x = wall.x; x < wall.x + wall.w; x++) grid.solid[indexAt(grid, x, y)] = 1
    }
  }
  for (const point of [map.collector, ...map.debtors, ...map.stations, map.exit, ...(map.interactives ?? []), ...landmarks]) {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y) || !fits(grid, point)) throw new Error(`Blocked map point: ${point.x},${point.y}`)
  }
  if (map.stations.length < 3 || new Set(map.stations.map(station => station.id)).size !== map.stations.length ||
      map.debtors.length !== 7 ||
      (!rule && (map.shushRoute.length < 2 || !Object.values(map.signature).every(value => Number.isFinite(value) && value > 0)))) {
    throw new Error('Invalid map stations, spawns or signature')
  }
  if (map.acousticPortals?.length) {
    const links = new Map<number, { to: number; cost: number }[]>()
    for (const { from, to, costTiles } of map.acousticPortals) {
      const a = indexAt(grid, from.x, from.y), b = indexAt(grid, to.x, to.y)
      const separation = Math.hypot(a % width - b % width, Math.floor(a / width) - Math.floor(b / width))
      if (![from.x, from.y, to.x, to.y, costTiles].every(Number.isFinite) ||
          blocked(grid, from.x, from.y) || blocked(grid, to.x, to.y) || a === b ||
          !Number.isInteger(costTiles) || costTiles <= Math.max(1, separation) || costTiles > grid.solid.length) {
        throw new Error('Invalid acoustic portal')
      }
      for (const [source, target] of [[a, b], [b, a]]) {
        const neighbors = links.get(source) ?? []
        neighbors.push({ to: target, cost: costTiles })
        links.set(source, neighbors)
      }
    }
    grid.acousticLinks = links
  }
  return grid
}

export function move(grid: Grid, p: Point, dx: number, dy: number): Point {
  const x = fits(grid, { x: p.x + dx, y: p.y }) ? p.x + dx : p.x
  const y = fits(grid, { x, y: p.y + dy }) ? p.y + dy : p.y
  return { x, y }
}

export function lineOfSight(grid: Grid, from: Point, to: Point) {
  if (blocked(grid, from.x, from.y) || blocked(grid, to.x, to.y)) return false
  let x = Math.floor(from.x), y = Math.floor(from.y)
  const endX = Math.floor(to.x), endY = Math.floor(to.y)
  const dx = to.x - from.x, dy = to.y - from.y
  const stepX = Math.sign(dx), stepY = Math.sign(dy)
  const strideX = 1 / Math.abs(dx), strideY = 1 / Math.abs(dy)
  let crossX = dx ? (dx > 0 ? x + 1 - from.x : from.x - x) * strideX : Infinity
  let crossY = dy ? (dy > 0 ? y + 1 - from.y : from.y - y) * strideY : Infinity
  while (x !== endX || y !== endY) {
    // A corner touching a solid side cannot be used as a line of sight.
    if (x !== endX && y !== endY && Math.abs(crossX - crossY) < 1e-9) {
      if (blocked(grid, x + stepX, y) || blocked(grid, x, y + stepY)) return false
      x += stepX; y += stepY; crossX += strideX; crossY += strideY
    } else if (y === endY || (x !== endX && crossX < crossY)) {
      x += stepX; crossX += strideX
    } else {
      y += stepY; crossY += strideY
    }
    if (blocked(grid, x, y)) return false
  }
  return true
}

export function acousticField(grid: Grid, origin: Point, reach: number): Int16Array {
  if (!grid.acousticLinks) return flood(grid, origin, reach)
  const distances = new Int16Array(grid.solid.length).fill(-1)
  if (blocked(grid, origin.x, origin.y)) return distances
  const max = Math.floor(reach)
  const frontier: number[][] = Array.from({ length: max + 1 }, () => [])
  const start = indexAt(grid, origin.x, origin.y)
  frontier[0].push(start)
  distances[start] = 0
  const visit = (cell: number, cost: number) => {
    if (cell < 0 || cell >= distances.length || grid.solid[cell] ||
        cost > max || (distances[cell] >= 0 && distances[cell] <= cost)) return
    distances[cell] = cost
    frontier[cost].push(cell)
  }
  for (let cost = 0; cost <= max; cost++) {
    for (const cell of frontier[cost]) {
      if (distances[cell] !== cost) continue
      const column = cell % grid.width
      if (column > 0) visit(cell - 1, cost + 1)
      if (column + 1 < grid.width) visit(cell + 1, cost + 1)
      visit(cell - grid.width, cost + 1)
      visit(cell + grid.width, cost + 1)
      for (const link of grid.acousticLinks.get(cell) ?? []) visit(link.to, cost + link.cost)
    }
  }
  return distances
}

export function flood(grid: Grid, origin: Point, max = grid.solid.length): Int16Array {
  const distances = new Int16Array(grid.solid.length).fill(-1)
  if (blocked(grid, origin.x, origin.y)) return distances
  const queue = new Int16Array(grid.solid.length)
  const start = indexAt(grid, origin.x, origin.y)
  let read = 0
  let end = 1
  queue[0] = start
  distances[start] = 0
  while (read < end) {
    const cell = queue[read++]
    const next = distances[cell] + 1
    if (next > max) continue
    const column = cell % grid.width
    for (let direction = 0; direction < 4; direction++) {
      if ((direction === 0 && column === 0) || (direction === 1 && column === grid.width - 1)) continue
      const neighbor = cell + (direction === 0 ? -1 : direction === 1 ? 1 : direction === 2 ? -grid.width : grid.width)
      if (neighbor < 0 || neighbor >= distances.length || grid.solid[neighbor] || distances[neighbor] !== -1) continue
      distances[neighbor] = next
      queue[end++] = neighbor
    }
  }
  return distances
}
