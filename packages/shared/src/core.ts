import { tickMs } from './config.ts'

export interface Point { x: number; y: number }
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export function unit(x: number, y: number): Point {
  const length = Math.max(1, Math.hypot(x, y))
  return { x: x / length, y: y / length }
}

export function random(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function advanceClock(remainder: number, deltaMs: number) {
  const available = remainder + Math.max(0, deltaMs)
  const steps = Math.min(4, Math.floor(available / tickMs))
  return { steps, remainder: available % tickMs, droppedMs: available - available % tickMs - steps * tickMs }
}

export class Queue<T> {
  readonly items: T[] = []
  constructor(private readonly capacity: number) {}
  push(item: T) {
    if (this.items.length >= this.capacity) this.items.shift()
    this.items.push(item)
  }
}
