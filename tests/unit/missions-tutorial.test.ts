import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getMission, maps } from '../../packages/content/src/catalog.ts'
import { library } from '../../packages/content/src/library.ts'
import { ticks } from '../../packages/shared/src/config.ts'
import { project, Round } from '../../packages/shared/src/round.ts'
import { TutorialController } from '../../apps/game/src/tutorial.ts'

test('all six launch maps have complete, distinct missions covering every station', () => {
  const titles = new Set<string>()
  for (const map of maps) {
    const mission = getMission(map.id)
    assert.equal(mission.id, map.id)
    assert.ok(mission.title.length >= 4)
    assert.ok(!titles.has(mission.title), `Duplicate mission title: ${mission.title}`)
    titles.add(mission.title)
    assert.ok(mission.story.length >= 20)
    assert.ok(mission.debtorObjective.length >= 15)
    assert.ok(mission.debtorHideObjective.length >= 15)
    assert.ok(mission.collectorObjective.length >= 15)
    assert.ok(mission.debtorSteps.length >= 3)
    assert.ok(mission.collectorSteps.length >= 3)
    assert.ok(mission.mechanicTitle.length >= 4)
    assert.ok(mission.mechanicSummary.length >= 20)
    assert.ok(mission.tacticalTip.length >= 15)
    assert.ok(mission.winDebtor.length >= 15)
    assert.ok(mission.winCollector.length >= 15)
    for (const station of map.stations) {
      assert.ok(mission.stationHints[station.id], `Missing station hint for ${map.id}.${station.id}`)
    }
  }
  assert.equal(titles.size, 6)
})

test('TutorialController progresses through Debtor, Ghost, and Collector acts on real Round state', () => {
  const tutorial = new TutorialController()
  const round = new Round(library, { mode: 'classic', collector: 1, drill: true, seed: 42 })
  let view = project(round, 'p0')
  tutorial.start(view.own)
  assert.equal(tutorial.active, true)
  assert.equal(tutorial.currentAct, 'debtor')

  // Advance into hunt phase
  for (let i = 0; i < ticks(2.5); i++) round.step()
  view = project(round, 'p0')

  // Step 1: Move > 0.45 tiles
  for (let i = 0; i < 8; i++) {
    round.step(new Map([['p0', { intent: { x: 1, y: 0, loud: 0, charge: false, whisper: false } }]]))
  }
  view = project(round, 'p0')
  assert.equal(tutorial.evaluate(view, 1000), null)
  assert.equal(tutorial.index, 1)

  // Step 2: Charge machine with noise
  for (let i = 0; i < 20; i++) {
    round.step(new Map([['p0', { intent: { x: 0, y: 0, loud: 180, charge: true, whisper: false } }]]))
  }
  view = project(round, 'p0')
  assert.equal(tutorial.evaluate(view, 2000), null)
  assert.equal(tutorial.index, 2)

  // Step 3: Pass bill to nearby Debtor
  const target = view.legalTargets[0]
  assert.ok(target, 'Expected marked bot in legal pass range during drill')
  round.step(new Map([['p0', { intent: { x: 0, y: 0, loud: 0, charge: false, whisper: false }, action: { kind: 'pass', id: 1, target: target.id } }]]))
  view = project(round, 'p0')
  assert.equal(tutorial.evaluate(view, 3000), null)
  assert.equal(tutorial.index, 3)

  // Step 4: Whisper while moving
  for (let i = 0; i < 10; i++) {
    round.step(new Map([['p0', { intent: { x: -1, y: 0, loud: 0, charge: false, whisper: true } }]]))
    view = project(round, 'p0')
    tutorial.evaluate(view, 3500 + i * 50)
  }
  assert.equal(tutorial.index, 4)

  // Skip step 5 (escape) -> transitions cleanly into Ghost act
  assert.equal(tutorial.advance(4000, view.own, true), 'ghost')
  assert.equal(tutorial.currentAct, 'ghost')

  // Act 2: Ghost places real decoy
  const ghostRound = new Round(library, { mode: 'classic', collector: 1, drill: true, seed: 99 })
  ghostRound.forfeitDebtor('p0')
  for (let i = 0; i < ticks(2.5); i++) ghostRound.step()
  let ghostView = project(ghostRound, 'p0')
  ghostRound.step(new Map([['p0', {
    intent: { x: 0, y: 0, loud: 0, charge: false, whisper: false },
    action: { kind: 'decoy', id: 1, x: ghostView.own.x, y: ghostView.own.y },
  }]]))
  ghostView = project(ghostRound, 'p0')
  assert.equal(tutorial.evaluate(ghostView, 5000), 'collector')
  assert.equal(tutorial.currentAct, 'collector')

  // Act 3: Collector sonar -> echo -> tag -> done
  const hunterRound = new Round(library, { mode: 'hide', collector: 0, drill: true, seed: 77 })
  for (let i = 0; i < ticks(2.5); i++) hunterRound.step()
  for (let i = 0; i < 6; i++) {
    hunterRound.step(new Map([['p0', { intent: { x: 0, y: 0, loud: 160, charge: false, whisper: false } }]]))
  }
  const hunterView = project(hunterRound, 'p0')
  assert.equal(tutorial.evaluate(hunterView, 6000), null)
  assert.equal(tutorial.index, 7)

  // Advance remaining steps to completion
  assert.equal(tutorial.advance(7000, hunterView.own, true), null)
  assert.equal(tutorial.advance(8000, hunterView.own, true), 'done')
  assert.equal(tutorial.active, false)
  assert.equal(tutorial.completed, true)
})
