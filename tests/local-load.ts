import { performance } from 'node:perf_hooks'
import { cpus, totalmem } from 'node:os'
import assert from 'node:assert/strict'
import { maps } from '../packages/content/src/catalog.ts'
import { PracticeBot } from '../packages/shared/src/bots.ts'
import { project, receipt, Round } from '../packages/shared/src/round.ts'

const samples: number[] = []
const start = performance.now()
const venues = []
for (const [index, map] of maps.entries()) {
  const venueStart = samples.length
  for (const mode of ['classic', 'hide'] as const) {
    const seed = 4118 + index
    const round = new Round(map, { mode, players: 8, collector: index, seed })
    const bots = round.actors.map((_, slot) => new PracticeBot(round.grid, slot, seed, false, map))
    while (!round.result) {
      const then = performance.now()
      const inputs = new Map(round.actors.map((actor, slot) => [actor.id, bots[slot].play(project(round, actor.id))]))
      round.step(inputs)
      samples.push(performance.now() - then)
    }
    for (const actor of round.actors) {
      const report = receipt(round, actor.id)!
      assert.equal(report.generated + report.received, report.billed + report.sent + report.settled + report.outstanding)
    }
  }
  venues.push({ map: map.id, ticks: samples.length - venueStart })
}
samples.sort((a, b) => a - b)
const percentile = (p: number) => Number(samples[Math.ceil(samples.length * p) - 1].toFixed(3))
console.log(JSON.stringify({
  scenario: '12 sequential offline rounds, both modes on every venue, 8 projected bot controllers',
  venues,
  cpu: cpus()[0].model, ramGiB: Number((totalmem() / 1024 ** 3).toFixed(1)), platform: process.platform,
  ticks: samples.length, durationMs: Math.round(performance.now() - start), tickMs: { p50: percentile(.5), p95: percentile(.95), p99: percentile(.99) },
  processRssMiB: Math.round(process.memoryUsage.rss() / 1024 ** 2),
}, null, 2))
