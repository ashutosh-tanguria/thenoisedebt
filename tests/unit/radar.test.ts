import assert from 'node:assert/strict'
import { test } from 'node:test'
import { library } from '../../packages/content/src/library.ts'
import { balance as b, ticks } from '../../packages/shared/src/config.ts'
import { fits } from '../../packages/shared/src/map.ts'
import { idle } from '../../packages/shared/src/input.ts'
import { beginPulse, quantize, reached, sonarRadius } from '../../packages/shared/src/radar.ts'
import { project, Round } from '../../packages/shared/src/round.ts'
import { roomView, viewDelta } from '../../apps/server/src/projection.ts'

const button = Math.round(b.audio.buttonLevel * 255)
const windup = ticks(b.radar.windupSec) + 1
const expansion = ticks(b.radar.expandSec)
const makeRound = (mode: 'classic' | 'hide' = 'hide', players = 3) => {
  const round = new Round(library, { mode, players, collector: 0, seed: 4 })
  while (round.tick < round.huntAt) round.step()
  return round
}
function feed(round: Round, loud: number, count: number, id = round.collector.id) {
  for (let i = 0; i < count; i++) round.step(new Map([[id, { intent: { ...idle, loud } }]]))
}

test('silence, bounded numeric sweep size, source parity, cooldown, rearm and fresh samples', () => {
  const round = makeRound()
  feed(round, 0, ticks(3))
  assert.equal(round.pulse, null)
  feed(round, 1, windup)
  assert.equal(round.pulse, null)

  const samples = [64, button, 255, 5000].map(loud => {
    const next = makeRound()
    feed(next, loud, windup)
    return next.pulse!.radius
  })
  assert.equal(samples[0], sonarRadius(64 / 255))
  assert.ok(samples[0] < samples[1] && samples[1] < samples[2])
  assert.equal(samples[2], b.radar.maxRadiusTiles)
  assert.equal(samples[3], samples[2])

  const sameScalarFromMic = makeRound(), sameScalarFromButton = makeRound()
  feed(sameScalarFromMic, button, windup + expansion)
  feed(sameScalarFromButton, button, windup + expansion)
  assert.deepEqual(roomView(sameScalarFromMic, 'p0'), roomView(sameScalarFromButton, 'p0'))
  feed(round, button, windup)
  const first = round.pulse!.start
  feed(round, 0, 1)
  feed(round, button, ticks(b.radar.cooldownSec) - 2)
  assert.equal(project(round, 'p0').events.filter(event => event.message === 'Sonar sweep').length, 1)
  feed(round, button, 1)
  assert.equal(roomView(round, 'p0').sweep?.start, first + ticks(b.radar.cooldownSec))
  feed(round, button, ticks(4))
  assert.equal(project(round, 'p0').events.filter(event => event.message === 'Sonar sweep').length, 2)
  assert.equal(round.pulse, null)
  round.step()
  for (let i = 0; i <= ticks(b.simulation.staleInputMs / 1000); i++) round.step()
  assert.equal(round.collector.level, 0)
  assert.equal(round.collector.sonarArmed, true)
  feed(round, button, 2)
  for (let i = 0; i < ticks(3); i++) round.step()
  assert.equal(project(round, 'p0').events.filter(event => event.message === 'Sonar sweep').length, 3)
  assert.equal(round.pulse, null)
})

test('contact reach uses exact bounds and near-field grants live actors through LOS only', () => {
  const round = makeRound()
  const hunter = round.collector, debtor = round.actors[1]
  Object.assign(hunter, { x: 20.5, y: 5.5 })
  Object.assign(debtor, { x: 20.5, y: 6.74 })
  assert.equal(project(round, hunter.id).actors[0]?.id, debtor.id)
  debtor.y = 6.76
  assert.equal(project(round, hunter.id).actors.length, 0)
  assert.equal(project(round, debtor.id).actors[0]?.id, hunter.id)
  Object.assign(hunter, { x: 19.3, y: 7.4 })
  Object.assign(debtor, { x: 18.65, y: 8.3 })
  assert.ok(fits(round.grid, hunter) && fits(round.grid, debtor))
  assert.ok(Math.hypot(hunter.x - debtor.x, hunter.y - debtor.y) < b.movement.nearFieldTiles)
  assert.equal(project(round, hunter.id).actors.length, 0)
  Object.assign(hunter, { x: 17.5, y: 3.6 })
  Object.assign(debtor, { x: 17.5, y: 5.45 })
  assert.equal(project(round, debtor.id).actors.length, 0)
  const origin = { x: 20.5, y: 11.5 }
  const pulse = beginPulse(round.grid, origin, 0, 1)
  assert.equal(reached(round.grid, pulse, { x: 20.5, y: 5.5 }, expansion), true)
  assert.equal(reached(round.grid, pulse, { x: 20.5, y: 5.49 }, expansion), false)
})

test('scan cells illuminate and leave static memory while echoes freeze, fade and expire', () => {
  const round = makeRound()
  const hunter = round.collector, debtor = round.actors[1], distant = round.actors[2]
  Object.assign(hunter, { x: 20.5, y: 6.5 })
  Object.assign(debtor, { x: 18.5, y: 8.5 })
  feed(round, 255, windup + expansion)
  const view = roomView(round, hunter.id)
  const echo = view.contacts.find(c => c.kind === 'echo')!
  assert.deepEqual(echo.point, { x: 18.5, y: 8.5 })
  assert.equal(echo.end - echo.start, ticks(b.radar.revealSec))
  assert.ok(view.sweep!.cells.length > view.near.length)
  assert.equal(view.actors.length, 0)
  assert.deepEqual(project(round, debtor.id).contacts.find(c => c.kind === 'scanOrigin')?.point, quantize(hunter))
  assert.equal(project(round, distant.id).contacts.some(c => c.kind === 'scanOrigin'), false)
  round.step(new Map([[debtor.id, { intent: { ...idle, x: -1 } }]]))
  assert.notEqual(debtor.x, echo.point.x)
  const moved = roomView(round, hunter.id)
  assert.deepEqual(moved.contacts.find(c => c.id === echo.id)?.point, echo.point)
  assert.ok(!JSON.stringify(viewDelta(view, moved)).includes(debtor.id))
  while (round.tick < echo.end) round.step()
  const expired = roomView(round, hunter.id)
  assert.equal(expired.contacts.length, 0)
  assert.equal(expired.sweep, null)
  assert.equal(expired.actors.length, 0)
  assert.ok(expired.explored.includes(view.sweep!.cells.at(-1)!))
})

test('ambient emissions obey intensity, path, separate IDs and expiry, and distant bills remain global', () => {
  const round = makeRound()
  const hunter = round.collector, debtor = round.actors[1]
  Object.assign(hunter, { x: 20.5, y: 3.5 })
  Object.assign(debtor, { x: 20.5, y: 10.51 })
  feed(round, 255, 1, debtor.id)
  assert.equal(project(round, hunter.id).contacts.length, 0)
  const due = debtor.debt.due
  while (round.tick < debtor.nextBlip) round.step()
  Object.assign(debtor, { x: 20.5, y: 10.5 })
  feed(round, 255, 1, debtor.id)
  const first = project(round, hunter.id).contacts[0]
  assert.equal(first.kind, 'ambient')
  assert.deepEqual(first.point, { x: 20.5, y: 10.5 })
  assert.equal(first.id, 1)
  Object.assign(debtor, library.exit)
  for (let i = round.tick; i < first.end; i++) {
    assert.deepEqual(project(round, hunter.id).contacts[0]?.point, first.point)
    round.step()
  }
  assert.equal(project(round, hunter.id).contacts.length, 0)
  while (round.tick < due) round.step()
  const bill = project(round, hunter.id).contacts[0]
  assert.equal(bill.kind, 'bill')
  assert.equal(bill.id, 2)
  assert.equal(bill.end - bill.start, ticks(b.debt.billContactSec))
  assert.deepEqual(bill.point, quantize(library.exit, b.debt.billQuantizationTiles))
  assert.ok(!JSON.stringify(roomView(round, hunter.id)).includes(debtor.id))
})

test('Ghost decoys have the same Collector wire shape as ambient sound and obey cooldown and walls', () => {
  const round = makeRound()
  const [hunter, ghost] = round.actors
  ghost.role = 'ghost'
  Object.assign(hunter, { x: 20.5, y: 5.5 })
  Object.assign(ghost, { x: 20.5, y: 8.5 })
  const decoy = (id: number, x: number, y: number) => round.step(new Map([[ghost.id, { action: { kind: 'decoy', id, x, y } }]]))
  decoy(1, 18.5, 7.5)
  assert.equal(ghost.decoys, 2)
  decoy(2, 20.5, 8.5)
  const fake = project(round, hunter.id).contacts[0]
  assert.equal(fake.kind, 'ambient')
  assert.equal(fake.radius, b.radar.markerRadiusTiles)
  assert.equal(fake.end - fake.start, ticks(b.radar.ambientContactSec))
  assert.ok(!JSON.stringify(roomView(round, hunter.id)).includes(ghost.id))
  assert.deepEqual(project(round, ghost.id).contacts.map(c => c.kind), ['decoy'])
  assert.equal(project(round, ghost.id).actors.length, 0)
  decoy(3, 20.5, 8.5)
  assert.equal(ghost.decoys, 1)
  while (round.tick < fake.end) round.step()
  assert.equal(project(round, hunter.id).contacts.length, 0)
})

test('small and full Library rounds preserve private activity and both modes for 2, 3, 4, 6 and 8 players', () => {
  for (const players of [2, 3, 4, 6, 8]) {
    for (const mode of ['classic', 'hide'] as const) {
      const round = makeRound(mode, players)
      const hunter = round.collector, debtor = round.actors[1]
      assert.equal(roomView(round, hunter.id).actors.length, 0)
      const station = round.goals[0]
      if (station) {
        Object.assign(debtor, { x: station.x, y: station.y })
        const hiddenBefore = roomView(round, hunter.id)
        round.step(new Map([[debtor.id, { intent: { ...idle, charge: true, loud: button } }]]))
        const own = roomView(round, debtor.id)
        assert.ok(own.goals[0].active && own.goals[0].progress > 0)
        const hiddenAfter = roomView(round, hunter.id)
        assert.equal(hiddenAfter.goals[0].active, false)
        assert.equal(hiddenAfter.goals[0].progress, 0)
        assert.equal(viewDelta(hiddenBefore, hiddenAfter).goals, undefined)
      }
      feed(round, 255, windup + expansion)
      assert.ok(roomView(round, hunter.id).sweep!.cells.length < 85)
      assert.equal(roomView(round, hunter.id).actors.length, 0)
    }
  }
})
