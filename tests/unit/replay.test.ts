import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ReplayHistory, openReplay } from '../../apps/game/src/replay-data.ts'
import { library } from '../../packages/content/src/library.ts'
import { balance, hz } from '../../packages/shared/src/config.ts'
import { project, receipt, Round } from '../../packages/shared/src/round.ts'

test('replay is disabled by default, captures only bounded anonymous projected frames and resets', () => {
  const round = new Round(library, { mode: 'hide', seed: 3, collector: 0, participants: [
    { id: 'owner-credential-canary', name: 'Private Alias', palette: 0 },
    { id: 'hidden-player-canary', name: 'Unseen Opponent', palette: 1 },
  ] })
  const history = new ReplayHistory()
  round.tick = round.huntAt
  round.step()
  history.sample(project(round, 'owner-credential-canary'))
  history.enable(true)
  for (let i = 0; i < 20 * hz; i++) {
    round.step()
    history.sample(project(round, 'owner-credential-canary'))
    if (i === 10 * hz) history.mark(round.tick)
  }
  round.tick = round.endsAt - 1
  round.step()
  const result = receipt(round, 'owner-credential-canary')!
  const file = history.finish(result)
  assert.ok(file)
  assert.equal(file.frames.length, balance.limits.replayHistorySec * 10)
  assert.ok(file.frames.at(-1)!.tick - file.frames[0].tick < balance.limits.replayHistorySec * hz)
  assert.equal(file.highlights[0].title, 'Manual bookmark')
  assert.equal(file.frames[0].own.name, 'You')
  const json = JSON.stringify(file)
  assert.ok(!json.includes('canary') && !json.includes('Private Alias') && !json.includes('Unseen Opponent'))
  assert.deepEqual(openReplay(json), file)
  assert.equal(openReplay(json.replace('"version":1', '"version":9')), null)
  assert.equal(openReplay(json.replace('"mapId":"midnight_library"', '"mapId":"unknown"')), null)
  assert.equal(openReplay('malformed'), null)
  history.clear()
  assert.equal(history.finish(result), null)
  history.enable(false)
  history.sample(project(round, 'owner-credential-canary'))
  assert.equal(history.finish(result), null)
})
