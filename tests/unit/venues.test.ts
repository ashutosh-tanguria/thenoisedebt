import assert from 'node:assert/strict'
import { test } from 'node:test'
import { maps } from '../../packages/content/src/catalog.ts'
import { hostel, metro, orbital, toy, wedding } from '../../packages/content/src/venues.ts'
import { balance, ticks } from '../../packages/shared/src/config.ts'
import type { Point } from '../../packages/shared/src/core.ts'
import { fits } from '../../packages/shared/src/map.ts'
import { ND, project, Round } from '../../packages/shared/src/round.ts'
import type { Mode, Submission } from '../../packages/shared/src/round.ts'

const input = (loud = 255, charge = false, x = 0): Submission => ({ intent: { x, y: 0, loud, charge, whisper: false } })
const commands = (...entries: [string, Submission][]) => new Map(entries)
function hunt(round: Round, seconds = 0) { round.tick = round.huntAt + ticks(seconds) - 1; return round }

test('both modes initialize every map for each room size and reset their state on fresh rounds', () => {
  for (const map of maps) for (const mode of ['classic', 'hide'] as const) for (let players = 2; players <= 8; players++) {
    const round = hunt(new Round(map, { mode, players, collector: 0, seed: 1 }))
    round.step()
    assert.equal(round.actors.length, players)
    for (const actor of round.actors) {
      const view = project(round, actor.id)
      assert.equal(view.mapId, map.id)
      assert.equal(view.layout, players <= 3 ? 'compact' : players <= 5 ? 'standard' : 'full')
      assert.equal(view.goals.length, mode === 'hide' ? 0 : players <= 3 ? 2 : 3)
      assert.equal(!!view.exit, mode === 'classic')
      assert.equal(view.venue.scheduled, null)
      assert.deepEqual(view.contacts, [])
    }
  }
})

test('Hostel awards capped, attributed simultaneous shares and changes Lights Out on exact ticks', () => {
  const round = hunt(new Round(hostel, { mode: 'classic', players: 3, collector: 0, seed: 2 }))
  const [first, second] = round.living
  const goal = round.goals[0]
  Object.assign(first, { x: goal.x, y: goal.y })
  Object.assign(second, { x: goal.x + .25, y: goal.y })
  round.step(commands([first.id, input(255, true)], [second.id, input(255, true)]))
  assert.equal(goal.charge, 3000)
  assert.equal(first.stats.charge, 1500)
  assert.equal(first.stats.generated, second.stats.generated)
  assert.equal(first.stats.generated, 1400)
  goal.charge = goal.capacity - 9
  round.step()
  assert.equal(goal.charge, goal.capacity)
  assert.equal(first.stats.charge + second.stats.charge, 3009)
  hunt(round, 57).step()
  assert.equal(round.scheduled?.warning, true)
  assert.equal(round.scheduled?.remaining, ticks(3))
  hunt(round, 60).step()
  assert.equal(round.scheduled?.warning, false)
  hunt(round, 65).step()
  assert.equal(round.scheduled, null)
})

test('Metro halves new sonar and bill rings during the exact window with no actor internals in pulse', () => {
  const round = hunt(new Round(metro, { mode: 'hide', collector: 0, seed: 2 }), 32)
  round.step()
  assert.equal(round.scheduled?.warning, true)
  assert.equal(round.radarMultiplier, 1)
  hunt(round, 35).step()
  assert.equal(round.radarMultiplier, .5)
  for (let i = 0; i <= ticks(balance.radar.windupSec); i++) round.step(commands(['p0', input()], ['p1', input()]))
  assert.equal(round.pulse?.radius, 3)
  const view = project(round, 'p0')
  assert.deepEqual(Object.keys(view.sweep!.point).sort(), ['x', 'y'])
  const actor = round.living[0]
  actor.debt.due = round.tick + 1
  round.step()
  const bill = project(round, 'p0').contacts.find(contact => contact.kind === 'bill')
  assert.ok(bill)
  assert.equal(bill.end - bill.start, ticks(balance.debt.billContactSec))
  assert.ok(bill.radius > 1 && bill.radius < 2)
  hunt(round, 41).step()
  assert.equal(round.radarMultiplier, 1)
})

test('Wedding console is a one-round expenditure and the procession slows without displacing', () => {
  assert.ok(wedding.rule.kind === 'wedding')
  for (const mode of ['classic', 'hide'] as const) {
    const round = hunt(new Round(wedding, { mode, collector: 0, seed: 2 }))
    const [first, second] = round.living
    Object.assign(first, wedding.rule.console)
    Object.assign(second, wedding.rule.console)
    for (let i = 0; i < ticks(3) - 1; i++) round.step(commands([first.id, input(153, true)], [second.id, input(153, true)]))
    assert.equal(round.radarMultiplier, 1)
    round.step(commands([first.id, input(153, true)], [second.id, input(153, true)]))
    assert.equal(round.radarMultiplier, .5)
    assert.equal(first.stats.generated - second.stats.generated, 15 * ND)
    assert.equal(round.djUntil - round.tick, ticks(12))
    hunt(round, 57).step()
    assert.equal(round.scheduled?.warning, true)
    const start: Point = wedding.rule.procession[0]
    Object.assign(first, start)
    hunt(round, 60).step()
    assert.deepEqual(round.procession, start)
    assert.ok(project(round, first.id).own.slowed)
    assert.deepEqual({ x: first.x, y: first.y }, start)
    hunt(round, 68).step()
    assert.equal(round.procession, null)
  }
})

test('Orbital contention, silent exterior, bill settlement and oxygen safe return survive cleared input', () => {
  assert.ok(orbital.rule.kind === 'orbital')
  const round = hunt(new Round(orbital, { mode: 'hide', collector: 0, seed: 2 }))
  const [first, second] = round.living
  const lock = orbital.rule.airlocks[0]
  Object.assign(first, lock.inside)
  Object.assign(second, lock.inside)
  round.step(commands([first.id, input(153, true)], [second.id, input(0, true)]))
  assert.equal(first.lockUntil - round.tick, ticks(4))
  assert.equal(second.lockUntil, 0)
  const existing = first.debt.amount
  round.clearInput(first.id)
  for (let i = 0; i < ticks(4); i++) round.step()
  assert.equal(round.inVacuum(first), true)
  assert.equal(first.debt.amount, existing)
  assert.equal(fits(round.grid, first), true)
  for (let i = 0; i < ticks(12) - 1; i++) round.step(commands([first.id, input()]))
  assert.equal(first.stats.generated, existing)
  assert.equal(first.stats.billed, existing)
  round.step()
  assert.equal(round.inVacuum(first), false)
  assert.deepEqual({ x: first.x, y: first.y }, lock.inside)
  assert.equal(fits(round.grid, first), true)
})

test('Toy pads freeze approved noisy contacts with a cooldown; Nap Time adds a bounded premium', () => {
  assert.ok(toy.rule.kind === 'toy')
  for (const mode of ['classic', 'hide'] satisfies Mode[]) {
    const round = hunt(new Round(toy, { mode, collector: 0, seed: 2 }))
    const pad: Point = toy.rule.pads[1]
    const debtor = round.living[0]
    Object.assign(debtor, pad)
    Object.assign(round.collector, { x: pad.x + 2, y: pad.y })
    round.step(commands([debtor.id, input(0, false, 1)]))
    const contacts = project(round, 'p0').contacts
    assert.equal(contacts[0]?.kind, 'ambient')
    assert.deepEqual(contacts[0]?.point, pad)
    round.step(commands([debtor.id, input(0, false, -1)]))
    assert.equal(project(round, 'p0').contacts.length, 1)
    hunt(round, 47).step()
    assert.equal(round.scheduled?.warning, true)
    hunt(round, 50).step(commands([debtor.id, input()]))
    assert.equal(debtor.debt.amount, 500)
    hunt(round, 55).step(commands([debtor.id, input()]))
    assert.equal(round.scheduled, null)
    assert.equal(debtor.debt.amount, 700)
  }
})
