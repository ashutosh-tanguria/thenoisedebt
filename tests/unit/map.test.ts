import { test } from 'node:test'
import assert from 'node:assert/strict'
import { library } from '../../packages/content/src/library.ts'
import { maps } from '../../packages/content/src/catalog.ts'
import { acousticField, flood, indexAt, makeGrid, fits, lineOfSight } from '../../packages/shared/src/map.ts'
import { beginPulse, reached, canHear } from '../../packages/shared/src/radar.ts'
import { balance, ticks } from '../../packages/shared/src/config.ts'

test('Library variants: every spawn reaches every station and dual exit approaches', () => {
  for (const variant of [false, true]) {
    const grid = makeGrid(library, variant)
    for (const start of [library.collector, ...library.debtors]) {
      const distances = flood(grid, start)
      for (const destination of [...library.stations, library.exit, { x: 33.5, y: 26.5 }, { x: 34.5, y: 25.5 }]) {
        assert.ok(fits(grid, destination))
        assert.ok(distances[indexAt(grid, destination.x, destination.y)] >= 0)
      }
    }
    const distance = flood(grid, library.collector)
    assert.ok(library.debtors.every(p => distance[indexAt(grid, p.x, p.y)] >= 8))
  }
})

test('sonar expands on ticks and cannot cross a shelf that sound cannot route around', () => {
  const grid = makeGrid(library)
  const origin = { x: 4.5, y: 9.5 }
  const pulse = beginPulse(grid, origin, 30, .6)
  assert.equal(pulse.radius, 4.4)
  assert.equal(reached(grid, pulse, { x: 4.5, y: 10.5 }, 30), false)
  assert.equal(reached(grid, pulse, { x: 4.5, y: 10.5 }, 30 + ticks(balance.radar.expandSec)), true)
  assert.equal(reached(grid, beginPulse(grid, origin, 30, 0), { x: 6.5, y: 9.5 }, 40), false)
  assert.equal(canHear(grid, origin, library.exit), false)
})

test('a shelf blocks sight while sound can round its corner through an open aisle', () => {
  const grid = makeGrid(library)
  const source = { x: 20.5, y: 6.5 }
  const shadow = { x: 18.5, y: 8.5 }
  const deepShadow = { x: 15.5, y: 8.5 }
  const full = 30 + ticks(balance.radar.expandSec)
  assert.equal(lineOfSight(grid, source, shadow), false)
  assert.equal(reached(grid, beginPulse(grid, source, 30, .2), shadow, full), false)
  assert.equal(reached(grid, beginPulse(grid, source, 30, 1), shadow, full), true)
  assert.equal(reached(grid, beginPulse(grid, source, 30, 1), deepShadow, full), false)
})

test('approved acoustic portals attenuate sound without opening collision or sight', () => {
  const source = { x: 17.5, y: 3.5 }, listener = { x: 17.5, y: 5.5 }
  const portal = { from: source, to: listener, costTiles: 3 }
  const grid = makeGrid({ ...library, acousticPortals: [portal] })
  assert.equal(lineOfSight(grid, source, listener), false)
  assert.equal(lineOfSight(grid, listener, source), false)
  assert.equal(canHear(grid, source, listener, 2.99), false)
  assert.equal(canHear(grid, source, listener, 3), true)
  assert.equal(acousticField(grid, listener, 3)[indexAt(grid, source.x, source.y)], 3)
  assert.throws(() => makeGrid({ ...library, acousticPortals: [{ ...portal, costTiles: 2 }] }), /Invalid acoustic portal/)
})

test('a closed wall corner cannot be used as a diagonal sight line', () => {
  const grid = { width: 3, height: 3, solid: new Uint8Array([0, 1, 0, 0, 0, 0, 0, 0, 0]) }
  assert.equal(lineOfSight(grid, { x: .5, y: .5 }, { x: 1.5, y: 1.5 }), false)
})

test('six unique launch manifests have reachable missions and separate entrances across all populations', () => {
  assert.deepEqual(maps.map(map => map.id), balance.release.requiredMaps)
  assert.equal(new Set(maps.map(map => map.version)).size, maps.length)
  for (const map of maps) for (const variant of ['compact', 'standard', 'full'] as const) {
    const grid = makeGrid(map, variant)
    const fromCollector = acousticField(grid, map.collector, grid.solid.length)
    const objectives = [...map.stations, map.exit]
    for (const from of [map.collector, ...map.debtors]) {
      assert.ok(fits(grid, from), `${map.id}/${variant} spawn`)
      assert.ok(from === map.collector || fromCollector[indexAt(grid, from.x, from.y)] >= 8, `${map.id}/${variant} separation`)
      const routes = flood(grid, from)
      for (const point of objectives) {
        assert.ok(routes[indexAt(grid, point.x, point.y)] > 0, `${map.id}/${variant} reachable objective`)
        const approaches = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => fits(grid, { x: point.x + dx, y: point.y + dy }))
        assert.ok(approaches.length >= 2, `${map.id}/${variant} alternate approach`)
      }
    }
    if (map.rule?.kind === 'orbital') {
      const [first, second] = map.rule.airlocks
      assert.equal(fromCollector[indexAt(grid, first.outside.x, first.outside.y)], -1)
      const exterior = flood(grid, first.outside)
      assert.ok(exterior[indexAt(grid, second.outside.x, second.outside.y)] >= 0)
      assert.ok(fromCollector[indexAt(grid, first.inside.x, first.inside.y)] >= 0)
      assert.ok(fromCollector[indexAt(grid, second.inside.x, second.inside.y)] >= 0)
    }
  }
})
