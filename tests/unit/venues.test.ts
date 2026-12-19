import assert from 'node:assert/strict'
import { test } from 'node:test'
import { maps } from '../../packages/content/src/catalog.ts'
import { hostel, metro, orbital, toy, wedding } from '../../packages/content/src/venues.ts'
import { balance, ticks } from '../../packages/shared/src/config.ts'
import type { Point } from '../../packages/shared/src/core.ts'
import { fits } from '../../packages/shared/src/map.ts'
import { ND, project, receipt, Round } from '../../packages/shared/src/round.ts'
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

test('all six maps complete full Debtor Classic Escape progression in compact (2-station) and full (3-station) layouts', () => {
  const button = Math.round(balance.audio.buttonLevel * 255)
  const charge: Submission = { intent: { x: 0, y: 0, loud: button, charge: true, whisper: false } }
  for (const map of maps) {
    for (const players of [3, 6]) {
      const round = hunt(new Round(map, { mode: 'classic', players, collector: 0, seed: 13 }))
      const debtor = round.living[0]
      assert.equal(round.goals.length, players <= 3 ? 2 : 3, `${map.id}/${players}p goal count`)
      for (const goal of round.goals) {
        Object.assign(debtor, { x: goal.x, y: goal.y })
        let guard = 0
        while (goal.charge < goal.capacity && guard++ < ticks(60)) {
          // Settle pending debt if approaching cap so a single Debtor can complete 3 large stations
          if (debtor.debt.amount > (balance.debt.capND - 15) * ND) debtor.debt.due = round.tick + 1
          round.step(commands([debtor.id, charge]))
        }
        assert.equal(goal.charge, goal.capacity, `${map.id}/${players}p failed to charge ${goal.name}`)
      }
      assert.equal(round.stationsReady, true, `${map.id}/${players}p stationsReady`)
      assert.equal(round.events.items.filter(e => e.kind === 'ready').length, round.goals.length)
      Object.assign(debtor, { x: map.exit.x, y: map.exit.y })
      for (let i = 0; i < ticks(balance.objectives.exitRequiredSec) + 2 && !round.result; i++) {
        if (debtor.debt.amount > (balance.debt.capND - 15) * ND) debtor.debt.due = round.tick + 1
        round.step(commands([debtor.id, charge]))
      }
      assert.equal(round.exitOpen, true, `${map.id}/${players}p exitOpen`)
      assert.equal(round.result, 'debtors', `${map.id}/${players}p Debtor escape win`)
      const report = receipt(round, debtor.id)!
      assert.equal(report.individual, 'Escaped')
      assert.equal(report.score, 100)
      assert.equal(report.generated + report.received, report.billed + report.sent + report.settled + report.outstanding)
    }
  }
})

test('all six maps complete Collector sonar+tag victory, Classic timeout defense, and Pure Hide survival', () => {
  const button = Math.round(balance.audio.buttonLevel * 255)
  for (const map of maps) {
    // 1. Collector sonar + tagging every Debtor
    const tagRound = hunt(new Round(map, { mode: 'classic', players: 4, collector: 0, seed: 29 }))
    const hunter = tagRound.collector
    for (let i = 0; i <= ticks(balance.radar.windupSec); i++) tagRound.step(commands([hunter.id, input(button)]))
    assert.ok(tagRound.pulse && tagRound.pulse.radius > 0, `${map.id} Collector sonar pulse`)
    let actionId = 1
    for (const target of [...tagRound.living]) {
      Object.assign(hunter, { x: target.x, y: target.y })
      while (tagRound.tick < hunter.nextTag) tagRound.step()
      tagRound.step(commands([hunter.id, { intent: { x: 0, y: 0, loud: 0, charge: false, whisper: false }, action: { id: actionId++, kind: 'tag' } }]))
      assert.equal(target.role, 'ghost', `${map.id} tagged Debtor becomes Ghost`)
    }
    assert.equal(tagRound.result, 'collector', `${map.id} Collector tag victory`)
    assert.equal(tagRound.outcome, 'All Debtors tagged')
    const hunterReport = receipt(tagRound, hunter.id)!
    assert.equal(hunterReport.individual, 'Collection complete')
    assert.equal(hunterReport.tags, 3)
    assert.equal(hunterReport.score, 220)

    // 2. Classic Escape timeout -> Collector wins; Pure Hide & Seek timeout -> Debtors win
    for (const mode of ['classic', 'hide'] as const) {
      const timed = hunt(new Round(map, { mode, players: 3, collector: 0, seed: 31 }))
      timed.tick = timed.endsAt - 1
      timed.step()
      assert.equal(timed.result, mode === 'hide' ? 'debtors' : 'collector', `${map.id} ${mode} timeout`)
      if (mode === 'hide') assert.equal(receipt(timed, timed.living[0].id)?.individual, 'Survived')
      else assert.equal(receipt(timed, timed.collector.id)?.individual, 'Collection complete')
    }
  }
})

test('map-specific unique mechanic edge cases: Hostel solo/hide, Wedding limits+Collector slow, Orbital Collector vacuum+crossing, Toy whisper+cap', () => {
  // Hostel: >2 tile teammate does not grant co-op 1.5x boost; Lights Out still runs in Pure Hide
  const hostelRound = hunt(new Round(hostel, { mode: 'classic', players: 3, collector: 0, seed: 41 }))
  const [h1] = hostelRound.living
  Object.assign(h1, hostelRound.goals[0])
  hostelRound.step(commands([h1.id, input(255, true)]))
  assert.equal(hostelRound.goals[0].charge, 1000)
  const hostelHide = hunt(new Round(hostel, { mode: 'hide', players: 3, collector: 0, seed: 42 }), 60)
  hostelHide.step()
  assert.equal(hostelHide.scheduled?.title, 'Lights Out')
  assert.equal(hostelHide.scheduled?.warning, false)

  // Wedding: DJ Console rejects insufficient headroom, cannot fire twice, and Procession slows Collector too
  assert.ok(wedding.rule.kind === 'wedding')
  const wed = hunt(new Round(wedding, { mode: 'classic', players: 3, collector: 0, seed: 43 }))
  const wDebtor = wed.living[0]
  Object.assign(wDebtor, wedding.rule.console)
  wDebtor.debt.amount = (balance.debt.capND - 5) * ND
  wDebtor.debt.due = wed.tick + ticks(12)
  for (let i = 0; i < ticks(3) + 2; i++) wed.step(commands([wDebtor.id, input(153, true)]))
  assert.equal(wed.djUntil, 0)
  wDebtor.debt.amount = 0
  wDebtor.consoleHold = 0
  for (let i = 0; i < ticks(3); i++) wed.step(commands([wDebtor.id, input(153, true)]))
  assert.ok(wed.djUntil > wed.tick)
  const firstDj = wed.djUntil
  wed.tick = firstDj + 5
  wDebtor.consoleHold = 0
  for (let i = 0; i < ticks(3) + 2; i++) wed.step(commands([wDebtor.id, input(153, true)]))
  assert.equal(wed.djUntil, firstDj)
  Object.assign(wed.collector, wedding.rule.procession[0])
  hunt(wed, 60).step()
  assert.equal(project(wed, wed.collector.id).own.slowed, true)

  // Orbital: Collector cycles airlock, sonar is blocked in vacuum, movement is 0.65x, and actor can manually return via airlock B
  assert.ok(orbital.rule.kind === 'orbital')
  const orb = hunt(new Round(orbital, { mode: 'classic', players: 3, collector: 0, seed: 44 }))
  const [lockA, lockB] = orbital.rule.airlocks
  Object.assign(orb.collector, lockA.inside)
  orb.step(commands([orb.collector.id, input(0, true)]))
  assert.equal(orb.collector.lockUntil - orb.tick, ticks(4))
  for (let i = 0; i < ticks(4); i++) orb.step()
  assert.equal(orb.inVacuum(orb.collector), true)
  const beforeX = orb.collector.x
  for (let i = 0; i <= ticks(balance.radar.windupSec) + 2; i++) orb.step(commands([orb.collector.id, input(255, false, 1)]))
  assert.equal(orb.pulse, null)
  assert.ok(orb.collector.x > beforeX && orb.collector.x - beforeX < (ticks(balance.radar.windupSec) + 3) * (balance.movement.collectorTilesPerSec / 20))
  Object.assign(orb.collector, lockB.outside)
  orb.step(commands([orb.collector.id, input(0, false)]))
  orb.step(commands([orb.collector.id, input(0, true)]))
  for (let i = 0; i < ticks(4); i++) orb.step()
  assert.equal(orb.inVacuum(orb.collector), false)
  assert.deepEqual({ x: orb.collector.x, y: orb.collector.y }, lockB.inside)

  // Toy Room: Whispering/quiet (<= 0.3 effective) avoids Nap Time penalty, and Nap Time respects 100 ND cap
  const toyRound = hunt(new Round(toy, { mode: 'hide', players: 3, collector: 0, seed: 45 }), 50)
  const [t1, t2] = toyRound.living
  t2.debt.amount = balance.debt.capND * ND - 100
  t2.debt.due = toyRound.tick + ticks(10)
  toyRound.step(commands(
    [t1.id, { intent: { x: 0, y: 0, loud: 100, charge: false, whisper: true } }],
    [t2.id, input(255)],
  ))
  // Effective = (100/255)*0.55 ≈ 0.216 <= 0.3 -> no +6 ND/sec Nap Time penalty (only ambient ~43 ND)
  assert.ok(t1.debt.amount < 100, `Expected no Nap Time penalty while whispering, got ${t1.debt.amount}`)
  assert.equal(t2.debt.amount, balance.debt.capND * ND)
})
