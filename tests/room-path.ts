import { library } from '../packages/content/src/library.ts'
import type { Point } from '../packages/shared/src/core.ts'
import type { LevelMap } from '../packages/shared/src/map.ts'
import { fits, makeGrid } from '../packages/shared/src/map.ts'

export function libraryPath(from: Point, to: Point, compact = true, map: LevelMap = library) {
  const grid = makeGrid(map, compact)
  const start = { x: Math.floor(from.x) + .5, y: Math.floor(from.y) + .5 }
  const end = { x: Math.floor(to.x) + .5, y: Math.floor(to.y) + .5 }
  const key = ({ x, y }: Point) => `${x},${y}`
  const visited = new Set([key(start)])
  const queue: { point: Point; path: Point[] }[] = [{ point: start, path: [start] }]
  for (let i = 0; i < queue.length; i++) {
    const item = queue[i]
    if (key(item.point) === key(end)) {
      return item.path.filter((_, n, all) => n === 0 || n === all.length - 1 ||
        all[n - 1].x !== all[n + 1].x && all[n - 1].y !== all[n + 1].y)
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const point = { x: item.point.x + dx, y: item.point.y + dy }
      if (!fits(grid, point) || visited.has(key(point))) continue
      visited.add(key(point))
      queue.push({ point, path: [...item.path, point] })
    }
  }
  throw new Error('No route on the venue grid.')
}
