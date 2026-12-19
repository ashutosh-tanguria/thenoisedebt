import { clamp } from './core.ts'

export type EmoteKind = 'shh' | 'panic' | 'taunt' | 'yay'
export interface Intent { x: number; y: number; loud: number; charge: boolean; whisper: boolean }
export type Action =
  | { id: number; kind: 'tag' }
  | { id: number; kind: 'pass'; target: string }
  | { id: number; kind: 'decoy'; x: number; y: number }
  | { id: number; kind: 'dash' }
  | { id: number; kind: 'ability' }
  | { id: number; kind: 'emote'; emote: EmoteKind }

export const idle: Intent = { x: 0, y: 0, loud: 0, charge: false, whisper: false }
const finite = (value: number) => Number.isFinite(value) ? value : 0

export function sanitize(input: Intent): Intent {
  return {
    x: clamp(finite(input.x), -1, 1),
    y: clamp(finite(input.y), -1, 1),
    loud: clamp(Math.round(finite(input.loud)), 0, 255),
    charge: input.charge === true,
    whisper: input.whisper === true,
  }
}
