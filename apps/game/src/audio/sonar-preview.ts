import { balance as b, tickMs, ticks } from '../../../../packages/shared/src/config.ts'
import { beginPulse, sweepDistance, triggerSonar } from '../../../../packages/shared/src/radar.ts'
import type { Pulse } from '../../../../packages/shared/src/radar.ts'

const width = 15, height = 13
const grid = { width, height, solid: new Uint8Array(width * height) }
const origin = { x: 7.5, y: 6.5 }
for (let y = 1; y < 11; y++) if (y !== 3 && y !== 9) grid.solid[y * width + 10] = 1

export class SonarPreview {
  private state = { sonarArmed: true, sonarWindupAt: 0, nextSonar: 0 }
  private tick = 0
  private pulse: Pulse | null = null
  private readonly ctx: CanvasRenderingContext2D
  lastActivation = 0
  lastRadius = 0

  constructor(canvas: HTMLCanvasElement) { this.ctx = canvas.getContext('2d')! }

  reset() {
    if (!this.tick) return
    this.pulse = null
    this.state = { sonarArmed: true, sonarWindupAt: 0, nextSonar: 0 }
    this.tick = this.lastActivation = this.lastRadius = 0
  }

  update(now: number, level: number) {
    const tick = Math.floor(now / tickMs) + 1
    if (tick === this.tick) return this.status(level)
    this.tick = tick
    if (triggerSonar(this.state, level, tick)) {
      this.pulse = beginPulse(grid, origin, tick, level)
      this.lastActivation = now
      this.lastRadius = this.pulse.radius
    }
    if (this.pulse && tick - this.pulse.start >= ticks(b.radar.expandSec + b.radar.geometryHoldSec)) this.pulse = null
    const c = this.ctx, unit = c.canvas.width / width
    c.clearRect(0, 0, c.canvas.width, c.canvas.height)
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      c.fillStyle = grid.solid[y * width + x] ? '#a37264' : '#20364c'
      c.fillRect(x * unit, y * unit, unit - 1, unit - 1)
    }
    if (this.pulse) {
      const rim = sweepDistance(this.pulse, tick)
      for (const { cell, cost } of this.pulse.arrivals) {
        if (cost > rim) break
        c.fillStyle = rim - cost < 1 ? '#80f0e5' : '#397a89'
        c.fillRect((cell % width) * unit, Math.floor(cell / width) * unit, unit - 1, unit - 1)
      }
    }
    c.fillStyle = '#fff2cf'
    c.fillRect(origin.x * unit - 2, origin.y * unit - 2, 4, 4)
    return this.status(level)
  }

  private status(level: number) {
    const cooldown = Math.max(0, this.state.nextSonar - this.tick) * tickMs
    return this.pulse ? `${this.pulse.radius.toFixed(1)} tiles · acoustic sweep` :
      `${level < b.audio.activeThreshold ? 'quiet · ' : ''}${cooldown ? `${(cooldown / 1000).toFixed(1)}s cooldown` :
        this.state.sonarArmed ? 'ready' : 'waiting for silence'}`
  }
}
