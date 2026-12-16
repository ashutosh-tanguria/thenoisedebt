import { balance as b, hz } from '../../../../packages/shared/src/config.ts'
import { clamp } from '../../../../packages/shared/src/core.ts'
import type { Contact, ContactKind } from '../../../../packages/shared/src/radar.ts'
import type { View } from '../../../../packages/shared/src/round.ts'
import { line, oval, textAt } from './libraryArt.ts'
import type { Brush } from './libraryArt.ts'

const size = 360
const center = size / 2
const rim = 162
const range = b.radar.ambientMaxReachTiles
const scale = 144 / range
const turn = 2 * Math.PI

export const signalStyle: Record<ContactKind, { color: string; label: string }> = {
  echo: { color: '#7efcf5', label: 'ECHO' },
  scanOrigin: { color: '#78e7f5', label: 'SWEEP' },
  ambient: { color: '#ffd88a', label: 'SOUND' },
  decoy: { color: '#dda8ff', label: 'DECOY' },
  bill: { color: '#ff6f8b', label: 'BILL' },
  exit: { color: '#9ef5b8', label: 'EXIT' },
}

export function circle(ctx: Brush, x: number, y: number, radius: number, color: string, width: number, dash: number[] = []) {
  ctx.beginPath()
  ctx.arc(x, y, Math.max(0, radius), 0, turn)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.setLineDash(dash)
  ctx.stroke()
  ctx.setLineDash([])
}

export function drawSignal(ctx: Brush, kind: ContactKind, x: number, y: number, r: number) {
  const { color } = signalStyle[kind]
  if (kind === 'echo' || kind === 'decoy') {
    ctx.beginPath()
    ctx.moveTo(x - r, y)
    ctx.lineTo(x, y - r)
    ctx.lineTo(x + r, y)
    ctx.lineTo(x, y + r)
    ctx.closePath()
    ctx.fillStyle = kind === 'echo' ? `${color}38` : `${color}28`
    ctx.fill()
    ctx.strokeStyle = color
    ctx.lineWidth = 2.2
    ctx.stroke()
    if (kind === 'decoy') {
      line(ctx, color, 1.5, x - r * .55, y, x + r * .55, y)
      circle(ctx, x, y, r * 1.35, `${color}78`, 1.2, [3, 3])
    } else {
      oval(ctx, x, y, r * .28, r * .28, '#e8ffff')
    }
  } else if (kind === 'bill' || kind === 'exit') {
    circle(ctx, x, y, r * 1.1, color, 2.2, kind === 'bill' ? [5, 3] : [])
    oval(ctx, x, y, r * .36, r * .36, color)
  } else if (kind === 'scanOrigin') {
    line(ctx, color, 2.2, x - r, y - 2, x, y - r, x + r, y - 2)
    line(ctx, color, 1.8, x - r, y + r, x, y + 2, x + r, y + r)
  } else {
    oval(ctx, x, y, r * .52, r * .52, color)
    circle(ctx, x, y, r * 1.15, `${color}bb`, 1.4, [2, 3])
  }
}

export function contactAge(contact: Contact, tick: number) {
  return Math.max(0, (tick - contact.start) / (contact.end - contact.start))
}

export class RadarScope {
  readonly canvas = document.createElement('canvas')
  private readonly dial = document.createElement('canvas')
  private readonly ctx = this.canvas.getContext('2d')!
  private lastPaint = -Infinity

  constructor() {
    this.canvas.className = 'radar-plot'
    this.canvas.width = this.canvas.height = this.dial.width = this.dial.height = size
    this.canvas.setAttribute('aria-hidden', 'true')
    const ctx = this.dial.getContext('2d')!

    // Outer brass/slate bezel ring
    const bezel = ctx.createLinearGradient(0, 0, size, size)
    bezel.addColorStop(0, '#c89b6e')
    bezel.addColorStop(.5, '#594246')
    bezel.addColorStop(1, '#2a2232')
    oval(ctx, center, center, rim + 10, rim + 10, '#0a0e18e8')
    circle(ctx, center, center, rim + 6, '#394654', 5)
    ctx.beginPath()
    ctx.arc(center, center, rim + 3, 0, turn)
    ctx.strokeStyle = bezel
    ctx.lineWidth = 3
    ctx.stroke()

    // Deep phosphor scope interior
    const scopeBg = ctx.createRadialGradient(center, center, 10, center, center, rim)
    scopeBg.addColorStop(0, '#102937')
    scopeBg.addColorStop(.68, '#0b1b26')
    scopeBg.addColorStop(1, '#07111a')
    oval(ctx, center, center, rim, rim, '#07111a')
    ctx.fillStyle = scopeBg
    ctx.beginPath()
    ctx.arc(center, center, rim, 0, turn)
    ctx.fill()

    // Subtle range rings corresponding to 2t, 4t, 6t (max sonar) and outer rim
    for (const tiles of [2, 4, 6]) {
      const r = tiles * scale
      circle(ctx, center, center, r, tiles === 6 ? '#3a7a8599' : '#1e4a56b0', tiles === 6 ? 1.8 : 1.2, tiles === 6 ? [6, 4] : [])
    }
    circle(ctx, center, center, rim, '#6ab3be', 2.4)

    // Crosshair lines & subtle diagonal axes
    line(ctx, '#1e4b57b0', 1.2, center - rim + 10, center, center + rim - 10, center)
    line(ctx, '#1e4b57b0', 1.2, center, center - rim + 10, center, center + rim - 10)
    const diag = (rim - 18) * Math.SQRT1_2
    line(ctx, '#183b4570', 1, center - diag, center - diag, center + diag, center + diag)
    line(ctx, '#183b4570', 1, center + diag, center - diag, center - diag, center + diag)

    // Degree ticks around bezel
    for (let i = 0; i < 36; i++) {
      const angle = i / 36 * turn
      const cos = Math.cos(angle), sin = Math.sin(angle)
      const major = i % 9 === 0
      const mid = i % 3 === 0
      const inner = major ? rim - 13 : mid ? rim - 9 : rim - 5
      line(ctx, major ? '#b8ece5' : '#659ea596', major ? 2 : 1.1,
        center + inner * cos, center + inner * sin, center + (rim - 1) * cos, center + (rim - 1) * sin)
    }

    // Cardinal bearings
    textAt(ctx, 'N', center, center - rim + 27, '#d6f5ee', '800 18px monospace')
    textAt(ctx, 'S', center, center + rim - 15, '#78a8af', '700 14px monospace')
    textAt(ctx, 'E', center + rim - 20, center + 5, '#78a8af', '700 14px monospace')
    textAt(ctx, 'W', center - rim + 20, center + 5, '#78a8af', '700 14px monospace')
  }

  draw(view: View, tick: number, time: number, reduced: boolean, width: number, liveLevel = 0) {
    if (time - this.lastPaint < 28) return
    this.lastPaint = time
    const ctx = this.ctx
    ctx.clearRect(0, 0, size, size)
    ctx.drawImage(this.dial, 0, 0)

    const isCollector = view.own.role === 'collector'

    // Outer readiness / acoustic ring on the bezel
    if (isCollector) {
      const cooldown = Math.max(0, view.own.nextSonar - tick) / hz
      const frac = clamp(1 - cooldown / b.radar.cooldownSec, 0, 1)
      ctx.beginPath()
      ctx.arc(center, center, rim + 6, -Math.PI / 2, -Math.PI / 2 + turn * frac)
      ctx.strokeStyle = cooldown > 0 ? '#5ec2d1' : view.own.sonarArmed ? '#8efce8' : '#ffb86b'
      ctx.lineWidth = 4.5
      ctx.lineCap = 'round'
      ctx.stroke()
    } else if (view.own.role === 'debtor') {
      // Acoustic noise emission feedback ring for Debtor (never reveals hidden Collector!)
      const emission = Math.max(view.own.loud, liveLevel)
      if (emission > 0.04) {
        const reach = (b.radar.ambientMinReachTiles + (b.radar.ambientMaxReachTiles - b.radar.ambientMinReachTiles) * emission) * scale
        const pulse = reduced ? 1 : .92 + Math.sin(time / 140) * .08
        const r = Math.min(rim - 8, reach * pulse)
        const fill = ctx.createRadialGradient(center, center, 4, center, center, r)
        fill.addColorStop(0, emission > .65 ? '#ff937838' : '#ffd5882c')
        fill.addColorStop(1, '#ffd58800')
        ctx.fillStyle = fill
        ctx.beginPath()
        ctx.arc(center, center, r, 0, turn)
        ctx.fill()
        circle(ctx, center, center, r, emission > .65 ? '#ff8b78b8' : '#ffd588a8', 2, [6, 4])
      }
      // Subtle objective direction pip on rim for Classic Escape
      if (view.mode === 'classic') {
        const target = view.exit?.available ? view.exit.point :
          view.goals.filter(g => g.progress < 1).sort((a, d) =>
            Math.hypot(a.x - view.own.x, a.y - view.own.y) - Math.hypot(d.x - view.own.x, d.y - view.own.y))[0]
        if (target) {
          const ang = Math.atan2(target.y - view.own.y, target.x - view.own.x)
          const ox = center + Math.cos(ang) * (rim - 4)
          const oy = center + Math.sin(ang) * (rim - 4)
          oval(ctx, ox, oy, 6, 6, view.exit?.available ? '#91f5b8' : '#ffd187')
        }
      }
    }

    // Ambient idle sweep line for Collector (subtle) + active sonar sweep cone
    if (isCollector && !reduced) {
      const idleAngle = (time / 2200) % turn
      ctx.beginPath()
      ctx.moveTo(center, center)
      ctx.arc(center, center, rim - 6, idleAngle - .45, idleAngle)
      ctx.closePath()
      ctx.fillStyle = '#53c8cc16'
      ctx.fill()
      line(ctx, '#73dbe048', 1.4, center, center, center + Math.cos(idleAngle) * (rim - 6), center + Math.sin(idleAngle) * (rim - 6))
    }

    if (view.sweep) {
      const sweepR = Math.min(rim - 6, view.sweep.radius * scale)
      const rimR = Math.min(rim - 6, view.sweep.rim * scale)
      circle(ctx, center, center, sweepR, '#74f5f05c', 1.5, [4, 4])
      circle(ctx, center, center, rimR, '#9efff8d6', 2.8)
      if (!reduced) {
        const angle = (tick - view.sweep.start) * .72
        ctx.beginPath()
        ctx.moveTo(center, center)
        ctx.arc(center, center, sweepR, angle - .82, angle)
        ctx.closePath()
        ctx.fillStyle = '#58f2eb38'
        ctx.fill()
        line(ctx, '#b8fffacc', 2.2, center, center, center + Math.cos(angle) * sweepR, center + Math.sin(angle) * sweepR)
      }
      ctx.fillStyle = '#6cf7ff4d'
      for (const cell of view.sweep.cells) {
        const dx = cell % width + .5 - view.own.x
        const dy = Math.floor(cell / width) + .5 - view.own.y
        if (Math.hypot(dx, dy) <= range) ctx.fillRect(center + dx * scale - 3, center + dy * scale - 3, 6, 6)
      }
    }

    // Player heading cone & center marker
    const heading = view.own.angle
    ctx.beginPath()
    ctx.moveTo(center, center)
    ctx.arc(center, center, 28, heading - .38, heading + .38)
    ctx.closePath()
    ctx.fillStyle = isCollector ? '#8cf7ee30' : '#ffdb9e2a'
    ctx.fill()
    oval(ctx, center, center, 6, 6, isCollector ? '#9cfdf5' : '#ffe3ad')
    oval(ctx, center, center, 3, 3, '#10212b')
    line(ctx, isCollector ? '#b5fff8d8' : '#ffe4b5d8', 2.4,
      center + Math.cos(heading) * 6, center + Math.sin(heading) * 6,
      center + Math.cos(heading) * 20, center + Math.sin(heading) * 20)

    // Authorized contacts (echoes, ambient sounds, ghost decoys, delayed bills, exits)
    for (const contact of view.contacts) {
      const age = contactAge(contact, tick)
      if (age >= 1) continue
      const dx = contact.point.x - view.own.x, dy = contact.point.y - view.own.y
      const dist = Math.hypot(dx, dy)
      if (dist > range && contact.kind !== 'bill' && contact.kind !== 'exit') continue
      const factor = Math.min(scale, (rim - 22) / Math.max(dist, .001))
      const x = center + dx * factor, y = center + dy * factor
      const alpha = 1 - age * .72
      ctx.globalAlpha = alpha
      if (contact.kind === 'echo' && !reduced) {
        circle(ctx, x, y, 13 + age * 14, signalStyle.echo.color, 1.6)
      } else if (contact.kind === 'bill' && !reduced) {
        circle(ctx, x, y, 16 + age * 18, signalStyle.bill.color, 2, [4, 3])
      }
      drawSignal(ctx, contact.kind, x, y, contact.kind === 'ambient' ? 9 : 12)
      if (dist > range) {
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(Math.atan2(dy, dx))
        line(ctx, signalStyle[contact.kind].color, 2.4, 14, -7, 23, 0, 14, 7)
        ctx.restore()
      }
      ctx.globalAlpha = 1
    }

    // Subtle glass specular highlight across top half
    const gloss = ctx.createLinearGradient(center, center - rim, center, center)
    gloss.addColorStop(0, '#d8fffb14')
    gloss.addColorStop(1, '#d8fffb00')
    ctx.fillStyle = gloss
    ctx.beginPath()
    ctx.arc(center, center, rim - 2, Math.PI, turn)
    ctx.fill()
  }

  reset() { this.lastPaint = -Infinity }
}
