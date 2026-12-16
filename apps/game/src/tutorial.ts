import { distance } from '../../../packages/shared/src/core.ts'
import type { Point } from '../../../packages/shared/src/core.ts'
import type { View } from '../../../packages/shared/src/round.ts'

export type TutorialAct = 'debtor' | 'ghost' | 'collector'

export interface TutorialTarget {
  x: number
  y: number
  label: string
  color: string
}

export interface TutorialKeyLabels {
  move: string
  noise: string
  action: string
  whisper: string
  pass: string
}

export interface TutorialStepView {
  index: number
  total: number
  act: TutorialAct
  actLabel: string
  title: string
  instruction: string
  why: string
  target: TutorialTarget | null
  celebration: string | null
  completed: boolean
  canAdvanceAct: boolean
}

interface StepDef {
  id: string
  act: TutorialAct
  title: string
  instruction: (micMode: boolean, keys: TutorialKeyLabels, view: View) => string
  why: string
  celebration: string
  target: (view: View) => TutorialTarget | null
  done: (view: View, state: TutorialController) => boolean
}

const storageKey = 'noise-debt.tutorial-done.1'

const steps: readonly StepDef[] = [
  {
    id: 'move',
    act: 'debtor',
    title: 'Move & Read the Room',
    instruction: (_mic, keys) => `Move with ${keys.move} (or the touch stick) toward the glowing Returns Scanner.`,
    why: 'Debtors see the illustrated venue around them, while the Collector hunts in near-darkness using sound.',
    celebration: 'Movement locked in! Now let’s make some noise.',
    target: view => {
      const scanner = view.goals.find(g => g.id === 'returns') ?? view.goals[0]
      return scanner ? { x: scanner.x, y: scanner.y, label: scanner.name.toUpperCase(), color: '#ffd187' } : null
    },
    done: (view, state) => distance(view.own, state.stepOrigin) >= 0.45,
  },
  {
    id: 'charge',
    act: 'debtor',
    title: 'Use Noise to Charge Machines',
    instruction: (mic, keys) => mic
      ? 'Stand next to the Returns Scanner and speak naturally—no Charge key needed in Microphone Mode.'
      : `Stand next to the Returns Scanner and hold ${keys.noise} (Noise) + ${keys.action} (Charge) together.`,
    why: 'Noise is both your tool and your risk: it powers escape machines, but adds Pending Noise Debt.',
    celebration: 'Machine charging! Watch your Pending Noise Debt meter below.',
    target: view => {
      const scanner = view.goals.find(g => g.progress < 1) ?? view.goals[0]
      return scanner ? { x: scanner.x, y: scanner.y, label: 'CHARGE HERE', color: '#ffd187' } : null
    },
    done: view => view.own.debt > 0 && view.goals.some(g => g.progress > 0.05),
  },
  {
    id: 'pass',
    act: 'debtor',
    title: 'Pass Your Bill Before It Hits',
    instruction: (mic, keys, view) => {
      if (view.own.debt <= 0) {
        return mic
          ? 'Speak briefly to build a little Noise Debt, then move close to Carbon.'
          : `Hold ${keys.noise} briefly to build Noise Debt, then approach Carbon.`
      }
      const target = view.legalTargets[0]
      return target
        ? `Press ${keys.pass} (or tap PASS) and choose ${target.name} to transfer your bill.`
        : 'Walk close to marked bot Carbon (in line of sight) until PASS lights up.'
    },
    why: 'Every noise starts a 12s countdown. When it expires, a loud red BILL ring exposes your area to the Collector—pass it first!',
    celebration: 'Bill passed! Carbon now holds the countdown timer.',
    target: view => {
      const bot = view.actors.find(a => a.role === 'debtor')
      return bot ? { x: bot.x, y: bot.y, label: `PASS TO ${bot.name.toUpperCase()}`, color: '#ff8da3' } : null
    },
    done: view => view.events.some(e => e.kind === 'pass' && Boolean(e.to)),
  },
  {
    id: 'whisper',
    act: 'debtor',
    title: 'Whisper & Navigate by Radar',
    instruction: (_mic, keys) => `Hold ${keys.whisper} (Whisper) while walking west toward the Photocopier. Check the golden objective dot on your radar rim.`,
    why: 'Whispering softens your footsteps and cuts noise reach when sneaking past the Collector.',
    celebration: 'Stealthy! Now finish charging the machines to unlock the exit.',
    target: view => {
      const copy = view.goals.find(g => g.id === 'copy') ?? view.goals.find(g => g.progress < 1)
      return copy ? { x: copy.x, y: copy.y, label: copy.name.toUpperCase(), color: '#ffd187' } : null
    },
    done: (view, state) => {
      if (view.own.whisper && view.own.moving) state.whisperTicks++
      return state.whisperTicks >= 8
    },
  },
  {
    id: 'escape',
    act: 'debtor',
    title: 'Power the Exit & Escape',
    instruction: (mic, keys, view) => {
      if (view.exit?.available) {
        return view.exit.progress >= 1
          ? 'The Service Exit is open! Step right into the doorway to escape.'
          : mic
            ? 'Follow the green beacon to the Service Exit (SE) and speak next to it to power the door open.'
            : `Follow the green beacon to the Service Exit (SE) and hold ${keys.noise} + ${keys.action} to open it.`
      }
      const next = view.goals.find(g => g.progress < 1)
      return next
        ? `Charge ${next.name} (${Math.floor(next.progress * 100)}%) and any remaining machine to unlock the Service Exit.`
        : 'Head to the Service Exit in the southeast hall.'
    },
    why: 'In Classic Escape, Debtors win the moment any Debtor charges all machines, powers the exit, and steps outside.',
    celebration: 'Escaped! Next: see what happens when a Debtor gets tagged.',
    target: view => {
      if (view.exit?.available) return { x: view.exit.point.x, y: view.exit.point.y, label: view.exit.progress >= 1 ? 'ESCAPE NOW' : 'POWER EXIT', color: '#8cf5b8' }
      const next = view.goals.find(g => g.progress < 1)
      return next ? { x: next.x, y: next.y, label: `${next.name.toUpperCase()} · ${Math.floor(next.progress * 100)}%`, color: '#ffd187' } : null
    },
    done: view => view.phase === 'receipt',
  },
  {
    id: 'decoy',
    act: 'ghost',
    title: 'Ghost Support: Drop a Decoy',
    instruction: (_mic, keys) => `You are now a Ghost! Move a step and press ${keys.action} (or tap Decoy) to plant a false noise blip.`,
    why: 'Tagged Debtors become Ghosts. You cannot charge machines, but your Decoys look identical to real sound on the Collector’s radar.',
    celebration: 'Decoy planted! Now step into the Collector’s shoes.',
    target: () => null,
    done: view => view.own.role === 'ghost' && (view.own.decoys < 2 || view.events.some(e => e.kind === 'decoy')),
  },
  {
    id: 'sonar',
    act: 'collector',
    title: 'Collector: Sweep the Dark with Sonar',
    instruction: (mic, keys) => mic
      ? 'As Collector, you only see close around you. Speak naturally to fire a Sonar Sweep through the corridors.'
      : `As Collector, you only see close around you. Press ${keys.noise} to fire a Sonar Sweep through the corridors.`,
    why: 'Louder input scans further (up to 6 tiles) and reveals the floor layout, but triggers a short cooldown.',
    celebration: 'Sonar away! Look closely at what bounced back.',
    target: () => null,
    done: view => view.own.role === 'collector' && (Boolean(view.sweep) || view.events.some(e => e.kind === 'scan')),
  },
  {
    id: 'echo',
    act: 'collector',
    title: 'Track the Frozen Echo',
    instruction: (mic, keys, view) => {
      const echo = view.contacts.find(c => c.kind === 'echo' || c.kind === 'ambient' || c.kind === 'bill')
      if (view.actors.some(a => a.role === 'debtor')) return 'Target spotted in line of sight! Close in on the Debtor.'
      return echo
        ? 'Move south toward the glowing teal ECHO diamond—it marks where a Debtor was when scanned.'
        : mic
          ? 'Speak again once Sonar reads READY to catch a fresh ECHO, then walk toward it.'
          : `Press ${keys.noise} once Sonar reads READY to catch an ECHO, then walk toward it.`
    },
    why: 'Echoes freeze at the spot where the sound wave hit—Debtors can keep moving, so move in quickly to get line of sight.',
    celebration: 'Debtor spotted! Time to make the tag.',
    target: view => {
      const visible = view.actors.find(a => a.role === 'debtor')
      if (visible) return { x: visible.x, y: visible.y, label: 'CLOSE IN', color: '#8efce8' }
      const contact = view.contacts.find(c => c.kind === 'echo' || c.kind === 'ambient' || c.kind === 'bill')
      return contact ? { x: contact.point.x, y: contact.point.y, label: 'ECHO', color: '#7efcf5' } : null
    },
    done: view => view.own.role === 'collector' && view.actors.some(a => a.role === 'debtor'),
  },
  {
    id: 'tag',
    act: 'collector',
    title: 'Tag Close to Win',
    instruction: (_mic, keys) => `Step right next to the Debtor bot and press ${keys.action} (or tap Tag) to tag them!`,
    why: 'Collectors win by tagging every Debtor before anyone escapes—or by holding them off until closing time.',
    celebration: 'Debtor tagged! Tutorial complete—you are ready to play!',
    target: view => {
      const visible = view.actors.find(a => a.role === 'debtor')
      if (visible) return { x: visible.x, y: visible.y, label: 'TAG NOW', color: '#e2aaf5' }
      const contact = view.contacts.find(c => c.kind === 'echo' || c.kind === 'ambient' || c.kind === 'bill')
      return contact ? { x: contact.point.x, y: contact.point.y, label: 'SEARCH HERE', color: '#7efcf5' } : null
    },
    done: view => view.own.role === 'collector' && view.events.some(e => e.kind === 'tag'),
  },
]

const actLabels: Record<TutorialAct, string> = {
  debtor: 'ACT 1 · DEBTOR BASICS',
  ghost: 'ACT 2 · GHOST DECOYS',
  collector: 'ACT 3 · COLLECTOR HUNT',
}

export class TutorialController {
  active = false
  index = 0
  completed = false
  stepOrigin: Point = { x: 0, y: 0 }
  whisperTicks = 0
  private celebratedUntil = 0
  private lastCelebration: string | null = null

  static isFinished(): boolean {
    try { return localStorage.getItem(storageKey) === '1' } catch { return false }
  }

  static markFinished(): void {
    try { localStorage.setItem(storageKey, '1') } catch { /* Storage optional. */ }
  }

  start(origin: Point) {
    this.active = true
    this.index = 0
    this.completed = false
    this.stepOrigin = { ...origin }
    this.whisperTicks = 0
    this.celebratedUntil = 0
    this.lastCelebration = null
  }

  stop() {
    this.active = false
    this.lastCelebration = null
  }

  get currentAct(): TutorialAct {
    return steps[Math.min(this.index, steps.length - 1)].act
  }

  setActOrigin(origin: Point) {
    this.stepOrigin = { ...origin }
    this.whisperTicks = 0
  }

  /** Advance one step manually (Skip step) or automatically; returns new act if act changed, or 'done' when tutorial completes. */
  advance(now: number, origin: Point, celebrate = true): TutorialAct | 'done' | null {
    if (!this.active) return null
    const prev = steps[this.index]
    if (celebrate && prev) {
      this.lastCelebration = prev.celebration
      this.celebratedUntil = now + 3200
    }
    if (this.index + 1 >= steps.length) {
      this.completed = true
      this.active = false
      TutorialController.markFinished()
      return 'done'
    }
    this.index++
    this.stepOrigin = { ...origin }
    this.whisperTicks = 0
    const next = steps[this.index]
    return next.act !== prev.act ? next.act : null
  }

  evaluate(view: View, now: number): TutorialAct | 'done' | null {
    if (!this.active) return null
    if (view.phase === 'reveal') return null
    const def = steps[this.index]
    if (!def) return null
    if (view.phase !== 'hunt' && def.id !== 'move' && def.id !== 'escape') return null
    if (def.done(view, this)) {
      return this.advance(now, view.own, true)
    }
    return null
  }

  describe(view: View, micMode: boolean, keys: TutorialKeyLabels, now: number): TutorialStepView | null {
    if (!this.active) return null
    const def = steps[Math.min(this.index, steps.length - 1)]
    return {
      index: this.index,
      total: steps.length,
      act: def.act,
      actLabel: actLabels[def.act],
      title: def.title,
      instruction: def.instruction(micMode, keys, view),
      why: def.why,
      target: def.target(view),
      celebration: now < this.celebratedUntil ? this.lastCelebration : null,
      completed: this.completed,
      canAdvanceAct: this.index < steps.length - 1,
    }
  }
}
