import { ticks } from './config.ts'
import { clamp } from './core.ts'
import type { Point } from './core.ts'
import type { VenueRule } from './map.ts'

export const venueTiming = {
  warning: 3,
  hostel: { every: 60, duration: 5, title: 'Lights Out' },
  metro: { every: 35, duration: 6, title: 'Train Window' },
  wedding: { every: 60, duration: 8, title: 'Procession' },
  toy: { every: 50, duration: 5, title: 'Nap Time' },
} as const
export const dj = { hold: 3, duration: 12, cost: 15, intensity: .35 } as const
export const orbitalRules = { cycle: 4, oxygen: 12, movement: .65 } as const
export const toyRules = { cooldown: 10, intensity: .3, premium: 6 } as const

export function scheduledEvent(rule: VenueRule | undefined, elapsed: number) {
  if (!rule || rule.kind === 'orbital' || elapsed < 0) return null
  const { every, duration, title } = venueTiming[rule.kind]
  if (elapsed < ticks(every - venueTiming.warning)) return null
  const offset = elapsed % ticks(every)
  const warning = offset >= ticks(every - venueTiming.warning)
  if (!warning && offset >= ticks(duration)) return null
  return { title, warning, offset, remaining: warning ? ticks(every) - offset : ticks(duration) - offset }
}

export function processionPoint(rule: Extract<VenueRule, { kind: 'wedding' }>, elapsed: number): Point | null {
  const event = scheduledEvent(rule, elapsed)
  if (!event || event.warning) return null
  const [start, end] = rule.procession
  const t = clamp(event.offset / Math.max(1, ticks(venueTiming.wedding.duration) - 1), 0, 1)
  return { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t }
}
