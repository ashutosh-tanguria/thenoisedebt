import assert from 'node:assert/strict'
import test from 'node:test'
import { maps } from '../../packages/content/src/catalog.ts'
import { library } from '../../packages/content/src/library.ts'
import { idle } from '../../packages/shared/src/input.ts'
import { parseCommand } from '../../packages/shared/src/protocol.ts'
import { project, Round } from '../../packages/shared/src/round.ts'
import type { Submission } from '../../packages/shared/src/round.ts'

function stepUntilHunt(round: Round) {
  while (round.phase !== 'hunt') round.step()
}

test('dash accelerates both Debtors and Collectors with cooldown and stats', () => {
  const round = new Round(library, { mode: 'classic', collector: 1, seed: 42, players: 3, drill: true })
  stepUntilHunt(round)
  const before = { x: round.actors[0].x, y: round.actors[0].y }
  round.step(new Map<string, Submission>([['p0', { intent: { ...idle, x: 1 }, action: { id: 1, kind: 'dash' } }]]))
  for (let i = 0; i < 6; i++) round.step(new Map<string, Submission>([['p0', { intent: { ...idle, x: 1 } }]]))
  const after = { x: round.actors[0].x, y: round.actors[0].y }
  assert.ok(after.x - before.x > 1.2, 'Debtor dash should surge forward faster than normal walking')
  assert.equal(round.actors[0].stats.dashes, 1)
  const view = project(round, 'p0')
  assert.ok(view.own.nextDash > view.tick, 'Dash should enforce cooldown')
  // Collector lunge also works
  round.step(new Map<string, Submission>([['p1', { intent: { ...idle, y: 1 }, action: { id: 1, kind: 'dash' } }]]))
  assert.equal(round.actors[1].stats.dashes, 1)
})

test('role abilities: Debtor distraction tosses a blip and Collector Overdrive Sense expands sight', () => {
  const round = new Round(library, { mode: 'classic', collector: 1, seed: 7, players: 3, drill: true })
  stepUntilHunt(round)
  const debtor = round.actors[0]
  assert.equal(debtor.abilityCharges, 2)
  round.step(new Map<string, Submission>([['p0', { intent: { ...idle, x: 1 }, action: { id: 1, kind: 'ability' } }]]))
  assert.equal(debtor.abilityCharges, 1)
  assert.equal(debtor.stats.distractions, 1)
  const debtorView = project(round, 'p0')
  assert.ok(debtorView.contacts.some(c => c.kind === 'decoy'), 'Debtor should see their tossed distraction blip')

  const collectorBefore = project(round, 'p1').near.length
  round.step(new Map<string, Submission>([['p1', { intent: idle, action: { id: 1, kind: 'ability' } }]]))
  const collectorAfter = project(round, 'p1')
  assert.ok(collectorAfter.own.senseUntil > collectorAfter.tick)
  assert.ok(collectorAfter.near.length >= collectorBefore, 'Overdrive Sense should expand near-field awareness')
})

test('emotes are projected only to viewers with line of sight and expire cleanly', () => {
  const round = new Round(library, { mode: 'classic', collector: 1, seed: 11, players: 3, drill: true })
  stepUntilHunt(round)
  round.step(new Map<string, Submission>([['p0', { intent: idle, action: { id: 1, kind: 'emote', emote: 'taunt' } }]]))
  assert.equal(project(round, 'p0').own.emote, 'taunt')
  // Collector across the library cannot see hidden Debtor or their emote
  const collectorView = project(round, 'p1')
  assert.equal(collectorView.actors.length, 0)
  // Teammate next to p0 in drill sees the emote
  const buddyView = project(round, 'p2')
  const seen = buddyView.actors.find(a => a.id === 'p0')
  assert.equal(seen?.emote, 'taunt')
})

test('interactive party props trigger slip, boost, bell, and hide across maps', () => {
  for (const map of maps) {
    assert.ok(map.interactives && map.interactives.length >= 4, `${map.id} should have interactive party props`)
  }
  const round = new Round(library, { mode: 'classic', collector: 1, seed: 19, players: 3, drill: true })
  stepUntilHunt(round)
  const debtor = round.actors[0]
  const slip = library.interactives!.find(p => p.kind === 'slip')!
  debtor.x = slip.x; debtor.y = slip.y
  round.step(new Map<string, Submission>([['p0', { intent: { ...idle, x: 1 } }]]))
  assert.equal(debtor.stats.slips, 1)
  assert.ok(project(round, 'p0').own.slipping)

  const boost = library.interactives!.find(p => p.kind === 'boost')!
  debtor.slipUntil = 0; debtor.x = boost.x; debtor.y = boost.y
  round.step(new Map<string, Submission>([['p0', { intent: { ...idle, x: 1 } }]]))
  assert.ok(project(round, 'p0').own.boosted)

  const hide = library.interactives!.find(p => p.kind === 'hide')!
  debtor.x = hide.x; debtor.y = hide.y
  round.step(new Map<string, Submission>([['p0', { intent: idle }]]))
  assert.ok(project(round, 'p0').own.hiding)
})

test('configurable round durations and protocol validation for new actions', () => {
  const shortRound = new Round(library, { mode: 'classic', collector: 0, seed: 1, players: 3, duration: 'short' })
  const longRound = new Round(library, { mode: 'classic', collector: 0, seed: 1, players: 3, duration: 'long' })
  assert.ok(longRound.endsAt > shortRound.endsAt)
  assert.ok(parseCommand({ v: 1, seq: 1, type: 'action', round: 1, actionId: 1, action: { kind: 'dash' } }))
  assert.ok(parseCommand({ v: 1, seq: 2, type: 'action', round: 1, actionId: 2, action: { kind: 'ability' } }))
  assert.ok(parseCommand({ v: 1, seq: 3, type: 'action', round: 1, actionId: 3, action: { kind: 'emote', emote: 'yay' } }))
  assert.equal(parseCommand({ v: 1, seq: 4, type: 'action', round: 1, actionId: 4, action: { kind: 'emote', emote: 'invalid' } }), null)
  assert.ok(parseCommand({ v: 1, seq: 5, type: 'rules', map: 'midnight_library', mode: 'classic', series: 'standard', transfer: true, duration: 'short' }))
})
