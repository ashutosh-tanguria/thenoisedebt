import { test } from 'node:test'
import assert from 'node:assert/strict'
import { library } from '../../packages/content/src/library.ts'
import { balance as b, ticks } from '../../packages/shared/src/config.ts'
import { random } from '../../packages/shared/src/core.ts'
import { idle } from '../../packages/shared/src/input.ts'
import type { Action, Intent } from '../../packages/shared/src/input.ts'
import { ND, project, receipt, Round } from '../../packages/shared/src/round.ts'
import type { Mode, Submission } from '../../packages/shared/src/round.ts'
import { PracticeBot } from '../../packages/shared/src/bots.ts'

const button = Math.round(b.audio.buttonLevel * 255)
const sound = { ...idle, loud: button }
function roundAtHunt(mode: Mode = 'classic', count = 3, collector = 1) {
  const round = new Round(library, { mode, players: count, collector, seed: 71 })
  for (let i = 0; i < round.huntAt; i++) round.step()
  return round
}
function feed(round: Round, id: string, intent: Intent, count = 1, action?: Action) {
  for (let step = 0; step < count; step++) round.step(new Map([[id, { intent, action }]]))
}
function ledger(round: Round) {
  for (const player of round.actors) {
    const s = player.stats
    assert.equal(s.generated + s.received, s.billed + s.sent + s.settled + player.debt.amount)
    assert.ok(player.debt.amount >= 0 && player.debt.amount <= b.debt.capND * ND)
  }
  assert.equal(round.actors.reduce((sum, p) => sum + p.stats.sent - p.stats.received, 0), 0)
}

test('reveal locks all movement, hide locks Collector, and zero input issues no loan', () => {
  const round = new Round(library, { mode: 'hide', collector: 1, seed: 43 })
  const debtor = round.actors[0]
  const hunterY = round.collector.y, debtorY = debtor.y
  const move = { ...idle, y: 1 }
  for (let i = 0; i < round.huntAt - 1; i++) {
    round.step(new Map([['p0', { intent: move }], ['p1', { intent: move }]]))
    if (round.phase === 'reveal') assert.equal(debtor.y, debtorY)
  }
  assert.ok(debtor.y > debtorY)
  assert.equal(round.collector.y, hunterY)
  for (let i = 0; i <= ticks(13); i++) round.step()
  assert.equal(round.actors.reduce((sum, p) => sum + p.stats.bills, 0), 0)
})

test('noise anywhere starts a fixed warning/deadline; stale input stops and bill origin is anonymous and frozen', () => {
  const round = roundAtHunt('hide')
  const actor = round.actors[0]
  feed(round, actor.id, sound)
  const due = actor.debt.due
  feed(round, actor.id, sound, 10)
  assert.equal(actor.debt.due, due)
  for (let i = 0; i < 6; i++) round.step()
  assert.equal(actor.level, 0)
  const amount = actor.debt.amount
  while (round.tick < due - ticks(b.debt.warningSec)) round.step()
  assert.ok(project(round, actor.id).own.warned)
  while (round.tick < due) round.step()
  assert.equal(actor.debt.amount, 0)
  assert.equal(actor.stats.billed, amount)
  const first = project(round, round.collector.id).contacts.find(event => event.kind === 'bill')!
  assert.ok(first)
  assert.equal(Object.hasOwn(first, 'source'), false)
  feed(round, actor.id, { ...idle, x: 1 }, 6)
  assert.deepEqual(project(round, round.collector.id).contacts.find(event => event.id === first.id)?.point, first.point)
  assert.equal(project(round, round.collector.id).actors.some(p => p.id === actor.id), false)
  ledger(round)
})

test('wall occlusion and raw serialized projections hide actor identifiers and exact coordinates', () => {
  const round = roundAtHunt('hide')
  const source = round.actors[0]
  source.id = 'CANARY_HIDDEN_ACTOR_ID'
  Object.assign(source, { x: 7.123456, y: 11.876543 })
  Object.assign(round.collector, { x: 4.5, y: 10.5 })
  feed(round, round.collector.id, { ...sound, loud: 53 }, ticks(.7))
  const result = project(round, round.collector.id)
  assert.ok(!result.actors.length)
  assert.ok(!result.contacts.some(contact => contact.kind === 'echo'))
  for (const canary of [source.id, '7.123456', '11.876543']) assert.ok(!JSON.stringify(result).includes(canary))
  Object.assign(source, { x: 4.5, y: 12.5 })
  feed(round, source.id, sound)
  assert.ok(project(round, round.collector.id).contacts.some(contact => contact.kind === 'ambient'))
  source.role = 'ghost'
  const ghost = project(round, source.id)
  assert.equal(ghost.contacts.length, 0)
  assert.equal(ghost.actors.length, 0)
})

test('atomic transfer keeps the earlier deadline, existing recipient ledger and consumes one token', () => {
  const round = roundAtHunt('hide')
  const [a, , d] = round.actors
  Object.assign(a, { x: 19.3, y: 23.5 }); Object.assign(d, { x: 20.3, y: 23.5 })
  feed(round, a.id, sound, 20)
  feed(round, d.id, sound, 19)
  const amount = a.debt.amount, previous = d.debt.amount
  a.debt.due = round.tick + 30
  const expected = a.debt.due
  round.step(new Map([[a.id, { intent: idle, action: { id: 1, kind: 'pass', target: d.id } }],
    [d.id, { intent: idle, action: { id: 1, kind: 'pass', target: a.id } }]]))
  assert.equal(a.debt.amount, 0)
  assert.equal(d.debt.amount, amount + previous)
  assert.equal(d.debt.due, expected)
  assert.equal(a.tokens, 1)
  assert.equal(d.tokens, 2)
  assert.ok(d.debt.warned)
  assert.ok(!round.getEligible(d, a))
  feed(round, a.id, sound, 1, { id: 1, kind: 'pass', target: d.id })
  assert.equal(a.tokens, 1)
  ledger(round)
})

test('recipient headroom, imminent deadlines, lineage, LOS and two-player rules reject transfers', () => {
  const round = roundAtHunt('hide', 5)
  const [a, , d, c, e] = round.actors
  Object.assign(a, { x: 19, y: 22.5 }); Object.assign(d, { x: 20, y: 22.5 })
  Object.assign(c, { x: 20.7, y: 22.5 }); Object.assign(e, { x: 20.7, y: 23.5 })
  feed(round, a.id, sound, 20)
  const send = (from: typeof a, to: typeof a, id: number) => feed(round, from.id, idle, 1, { id, kind: 'pass', target: to.id })
  d.debt.amount = b.debt.capND * ND
  assert.equal(round.getEligible(a, d), false)
  d.debt.amount = 0
  a.debt.due = round.tick + 9
  assert.equal(round.getEligible(a, d), false)
  a.debt.due = round.tick + 200
  Object.assign(d, { x: 14.5, y: 19.8 }); Object.assign(a, { x: 14.5, y: 21.0 })
  assert.equal(round.getEligible(a, d), false)
  Object.assign(a, { x: 19, y: 21.9 })
  Object.assign(d, { x: 20, y: 22.5 })
  send(a, d, 1)
  send(d, c, 1)
  assert.equal(c.debt.holders.size, 3)
  send(c, e, 1)
  assert.ok(c.debt.amount > 0)
  assert.equal(e.debt.amount, 0)
  ledger(round)
  const pair = roundAtHunt('hide', 2)
  assert.equal(project(pair, 'p0').transferEnabled, false)
})

test('charge premium uses credited pro-rata capacity only and cap blocks free charging', () => {
  const round = roundAtHunt()
  const [a, , d] = round.actors
  const station = round.goals[1]
  Object.assign(a, { x: station.x - .5, y: station.y - .5 })
  Object.assign(d, { x: station.x + .5, y: station.y - .5 })
  const charging = { ...sound, charge: true }
  station.charge = station.capacity - 11
  round.step(new Map([[a.id, { intent: charging }], [d.id, { intent: charging }]]))
  assert.equal(station.charge, station.capacity)
  assert.equal(a.stats.charge, 6)
  assert.equal(d.stats.charge, 5)
  assert.equal(a.debt.amount, 125)
  assert.equal(d.debt.amount, 124)
  station.charge = 0
  a.debt.amount = b.debt.capND * ND
  feed(round, a.id, charging, 20)
  // d's input expires after four more ticks; a cannot charge until settlement.
  assert.equal(a.stats.charge, 6)
  assert.ok(a.stats.rejected > 0)
})

test('QUIET doubles ambient debt, Whisper reduces it, and the telegraphed shush slows briefly', () => {
  const round = roundAtHunt('hide')
  const [a, , d] = round.actors
  Object.assign(a, { x: 35, y: 14.3 })
  Object.assign(d, { x: 23, y: 12.2 })
  round.step(new Map([[a.id, { intent: sound }], [d.id, { intent: sound }]]))
  assert.equal(a.debt.amount, d.debt.amount * 2)
  const before = d.debt.amount
  feed(round, d.id, { ...sound, whisper: true })
  assert.ok(d.debt.amount - before < before)
  feed(round, a.id, { ...sound, loud: 230 }, ticks(library.signature.sustainSec) + 1)
  assert.ok(project(round, a.id).npc)
  assert.ok(project(round, a.id).own.slowed)
  for (let i = 0; i < ticks(library.signature.slowSec) + 1; i++) round.step()
  assert.ok(!project(round, a.id).own.slowed)
})

test('tag settles debt before the bill, Ghost is sanitized, and decoys exhaust charges/cooldowns', () => {
  const round = roundAtHunt('hide')
  const actor = round.actors[0], hunter = round.collector
  Object.assign(hunter, { x: actor.x + .5, y: actor.y })
  feed(round, actor.id, sound)
  actor.debt.due = round.tick + 1
  feed(round, hunter.id, idle, 1, { id: 1, kind: 'tag' })
  assert.equal(actor.role, 'ghost')
  assert.equal(actor.stats.bills, 0)
  assert.ok(actor.stats.settled > 0)
  const drop = (id: number) => feed(round, actor.id, idle, 1, { id, kind: 'decoy', x: actor.x, y: actor.y })
  drop(1); drop(2)
  assert.equal(actor.decoys, 1)
  assert.ok(project(round, hunter.id).contacts.some(contact => contact.kind === 'ambient'))
  assert.equal(project(round, actor.id).actors.length, 0)
  for (let i = 0; i <= ticks(b.ghost.decoyCooldownSec); i++) round.step()
  drop(3); drop(4)
  assert.equal(actor.decoys, 0)
  assert.equal(actor.stats.decoys, 2)
  ledger(round)
})

test('full Classic charge and solo power, last-tick escape, atomic result and real receipt', () => {
  const round = roundAtHunt()
  const a = round.actors[0]
  const charging = { ...sound, charge: true }
  for (const machine of round.goals) {
    Object.assign(a, { x: machine.x - .45, y: machine.y - .5 })
    for (let i = 0; i < ticks(25) && machine.charge < machine.capacity; i++) feed(round, a.id, charging)
    assert.equal(machine.charge, machine.capacity)
  }
  Object.assign(a, { x: library.exit.x, y: library.exit.y - .8 })
  feed(round, a.id, charging, ticks(b.objectives.exitRequiredSec))
  assert.ok(round.exitOpen)
  assert.equal(round.result, null)
  feed(round, a.id, idle, round.endsAt - round.tick - 1)
  assert.equal(round.tick, round.endsAt - 1)
  Object.assign(a, library.exit)
  feed(round, a.id, idle)
  assert.equal(round.result, 'debtors')
  assert.equal(receipt(round, a.id)?.score, 100)
  assert.equal(receipt(round, a.id)?.individual, 'Escaped')
  const tick = round.tick
  round.step()
  assert.equal(round.tick, tick)
  assert.equal(round.events.items.filter(event => event.kind === 'resolve').length, 1)
  ledger(round)
})

test('same-tick tag beats escape; Classic/Pure timeout outcomes differ; a new round resets', () => {
  const round = roundAtHunt()
  const [a, hunter] = round.actors
  for (const goal of round.goals) goal.charge = goal.capacity
  round.exitCharge = ticks(b.objectives.exitRequiredSec) * ND
  Object.assign(a, library.exit); Object.assign(hunter, { x: library.exit.x + .5, y: library.exit.y })
  feed(round, hunter.id, idle, 1, { id: 1, kind: 'tag' })
  assert.equal(a.role, 'ghost')
  assert.equal(round.result, null)
  for (const mode of ['classic', 'hide'] as const) {
    const r = roundAtHunt(mode)
    feed(r, 'p0', idle, r.endsAt - r.tick)
    assert.equal(r.result, mode === 'hide' ? 'debtors' : 'collector')
    assert.equal(r.goals.length, mode === 'hide' ? 0 : 2)
    assert.equal(r.events.items.some(e => e.kind === 'zone'), mode === 'hide')
    ledger(r)
  }
  const rematch = new Round(library, { mode: 'classic', collector: 0, seed: 7 })
  assert.equal(rematch.phase, 'reveal')
  assert.equal(rematch.actors[0].role, 'collector')
  assert.equal(receipt(rematch, 'p0'), null)
})

test('seeded projected bot play is reproducible and reconciles ledgers over thousands of ticks', () => {
  function run(seed: number, mode: Mode, players: number) {
    const round = new Round(library, { mode, collector: 0, seed, players })
    const rng = random(seed)
    const bots = round.actors.map((_, slot) => new PracticeBot(round.grid, slot, seed, false))
    while (!round.result) {
      const submissions = new Map<string, Submission>()
      for (const [slot, actor] of round.actors.entries()) {
        const bot = bots[slot].play(project(round, actor.id))
        if (rng() > .08) submissions.set(actor.id, bot)
      }
      round.step(submissions)
      ledger(round)
    }
    return JSON.stringify({ tick: round.tick, result: round.result, events: round.events.items, ledgers: round.actors.map(a => receipt(round,a.id)) })
  }
  for (const [seed, players] of [[11, 2], [37, 4], [70, 6], [88, 8]]) {
    assert.ok(run(seed, 'hide', players).includes('resolve'))
  }
  assert.equal(run(907, 'classic', 3), run(907, 'classic', 3))
})

test('QUIET doubles credited machine throughput and debt per tick without multiplying the premium twice', () => {
  const round = roundAtHunt('classic', 4)
  const [a, , d] = round.actors
  const [regular, , quiet] = round.goals
  Object.assign(a, { x: quiet.x, y: quiet.y - .6 })
  Object.assign(d, { x: regular.x, y: regular.y - .6 })
  const charge = { ...sound, charge: true }
  round.step(new Map([[a.id, { intent: charge }], [d.id, { intent: charge }]]))
  assert.equal(quiet.charge, 2 * regular.charge)
  assert.ok(Math.abs(a.debt.amount - 2 * d.debt.amount) <= 1)
  ledger(round)
})
