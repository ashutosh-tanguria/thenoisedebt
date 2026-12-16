import assert from 'node:assert/strict'
import { test } from 'node:test'
import { balance, parseBalance } from '../../packages/shared/src/config.ts'
import { advanceClock, Queue, random, unit } from '../../packages/shared/src/core.ts'
import { sanitize } from '../../packages/shared/src/input.ts'
import { flood, lineOfSight, move } from '../../packages/shared/src/map.ts'

test('balance accepts the binding file and rejects malformed or unsafe values', () => {
  assert.equal(parseBalance(balance), balance)
  assert.throws(() => parseBalance({}))
  assert.throws(() => parseBalance({ ...balance, audio: { ...balance.audio, activeThreshold: .1 } }))
  assert.throws(() => parseBalance({ ...balance, debt: { ...balance.debt, capND: Infinity } }))
  assert.throws(() => parseBalance({ ...balance, release: { ...balance.release, analytics: true } }))
})

test('fixed clock, PRNG and queue are deterministic and bounded', () => {
  assert.deepEqual(advanceClock(10, 265), { remainder: 25, steps: 4, droppedMs: 50 })
  const seeded = (seed: number) => Array.from({ length: 64 }, random(seed))
  assert.deepEqual(seeded(3), seeded(3))
  assert.notDeepEqual(seeded(3), seeded(4))
  const queue = new Queue<number>(2)
  for (const n of [1, 2, 3]) queue.push(n)
  assert.deepEqual(queue.items, [2, 3])
  assert.ok(Math.abs(Math.hypot(unit(1, 1).x, unit(1, 1).y) - 1) < .001)
  assert.equal(sanitize({ x: NaN, y: 9, loud: 257, charge: false, whisper: false }).loud, 255)
})

test('radius collision slides, sight is blocked, and sound travels the long way around', () => {
  const grid = { width: 4, height: 3, solid: new Uint8Array([0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]) }
  const a = { x: .6, y: .6 }
  assert.deepEqual(move(grid, a, .2, .25), { x: .6, y: .85 })
  assert.equal(lineOfSight(grid, a, { x: 2.5, y: .5 }), false)
  assert.equal(flood(grid, a)[2], 6)
  assert.equal(flood(grid, a, 5)[2], -1)
})
