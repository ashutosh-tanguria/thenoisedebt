import { hz } from '../../../packages/shared/src/config.ts'
import { project } from '../../../packages/shared/src/round.ts'
import type { Round, View } from '../../../packages/shared/src/round.ts'

export function roomView(round: Round, actor: string): View {
  const view = project(round, actor)
  // Position-bearing cues use the contact channel. Event history never carries live actor paths.
  const events = view.events.filter(event => view.tick - event.tick < hz * 2).map(({ id, tick, kind, message }) => ({ id, tick, kind, message }))
  return {
    tick: view.tick, phase: view.phase, huntAt: view.huntAt, endsAt: view.endsAt, mode: view.mode,
    mapId: view.mapId, layout: view.layout, venue: view.venue,
    own: view.own, actors: view.actors, contacts: view.contacts, events, sweep: view.sweep,
    near: view.near, explored: view.explored, goals: view.goals, exit: view.exit, remaining: view.remaining,
    legalTargets: view.legalTargets, transferEnabled: view.transferEnabled, npc: view.npc,
  }
}

export function viewDelta(previous: View, current: View): Partial<View> {
  const result: Record<string, unknown> = {}
  for (const key of Object.keys(current) as (keyof View)[]) {
    if (previous[key] !== current[key] && JSON.stringify(previous[key]) !== JSON.stringify(current[key])) result[key] = current[key]
  }
  return result as Partial<View>
}
