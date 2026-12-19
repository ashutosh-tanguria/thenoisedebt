import { balance as b } from '../../../../packages/shared/src/config.ts'
import { clamp } from '../../../../packages/shared/src/core.ts'

export type IntensityBand = 'silent' | 'quiet' | 'low' | 'medium' | 'high' | 'clip'
export type SensitivityPreset = 'low' | 'normal' | 'high'

export const sensitivityPresets: Readonly<Record<SensitivityPreset, { label: string; gain: number; hint: string }>> = {
  low: { label: 'Low', gain: 0.72, hint: 'Best for noisy rooms or close headsets' },
  normal: { label: 'Normal', gain: 1.15, hint: 'Natural conversation without shouting' },
  high: { label: 'High', gain: 1.65, hint: 'Quiet rooms or soft-spoken play' },
}

export function sensitivityGain(preset: SensitivityPreset): number {
  return sensitivityPresets[preset]?.gain ?? sensitivityPresets.normal.gain
}

export function presetFromGain(gain: number): SensitivityPreset {
  if (gain <= 0.9) return 'low'
  if (gain >= 1.4) return 'high'
  return 'normal'
}

export function rmsToDb(rms: number) {
  return clamp(20 * Math.log10(Math.max(1e-8, rms)), -100, 0)
}

export function rmsDb(samples: Float32Array) {
  let squares = 0
  for (const sample of samples) squares += sample * sample
  return rmsToDb(Math.sqrt(squares / Math.max(1, samples.length)))
}

function percentile(samples: number[], ratio: number) {
  const sorted = [...samples].sort((a, b) => a - b)
  return sorted[Math.max(0, Math.min(sorted.length - 1, Math.ceil(sorted.length * ratio) - 1))]
}

export interface Calibration { floor: number; range: number; reference: number }

export function calibrate(quiet: number[], comfortable: number[]): Calibration | null {
  if (!quiet.length || !comfortable.length) return null
  const floor = percentile(quiet, .9)
  const peak = percentile(comfortable, .9)
  if (peak - floor < b.audio.minDynamicRangeDb || !Number.isFinite(peak - floor) || peak >= -1 || floor > -12) return null
  return { floor, reference: peak, range: clamp(peak - floor, ...b.audio.rangeClampDb as [number, number]) }
}

export function autoCalibrate(quiet: number[]): Calibration {
  const valid = quiet.filter(db => Number.isFinite(db) && db > -98 && db < -10)
  const floor = valid.length ? clamp(percentile(valid, .65), -74, -22) : -54
  const range = clamp(Math.min(20, -10 - floor), ...b.audio.rangeClampDb as [number, number])
  return { floor, reference: Math.min(-8, floor + range), range }
}

export function classifyBand(value: number, active: boolean, db = -100): IntensityBand {
  if (db >= -1.5) return 'clip'
  if (value < 0.04 && !active) return 'silent'
  if (!active || value < b.audio.activeThreshold) return 'quiet'
  if (value < 0.45) return 'low'
  if (value < 0.78) return 'medium'
  return 'high'
}

export function bandText(band: IntensityBand): string {
  switch (band) {
    case 'silent': return 'SILENT'
    case 'quiet': return 'QUIET'
    case 'low': return 'SOUND DETECTED'
    case 'medium': return 'SPEAKING'
    case 'high': return 'LOUD SIGNAL'
    case 'clip': return 'MAX SIGNAL'
  }
}

export function formatDbfs(db: number): string {
  if (!Number.isFinite(db) || db <= -85) return '-∞ dBFS'
  return `${Math.round(db)} dBFS`
}

export class Meter {
  value = 0
  peak = 0
  active = false
  floorOffset = 0
  private peakHoldMs = 0

  sample(db: number, calibration: Calibration, ms: number, sensitivity = 1) {
    const { noiseMarginDb, comfortableLevel, attackMs, releaseMs, activeThreshold, inactiveThreshold } = b.audio
    const effectiveFloor = calibration.floor + this.floorOffset
    const target = clamp((db - effectiveFloor - noiseMarginDb) * sensitivity * comfortableLevel / Math.max(1, calibration.range - noiseMarginDb), 0, 1)
    const smoothing = target > this.value ? attackMs : releaseMs
    this.value += (target - this.value) * (1 - Math.exp(-ms / smoothing))
    // At saturation, settle once the attack has nearly reached full scale.
    if (target === 1 && this.value >= .93) this.value = 1
    this.active = this.active ? this.value >= inactiveThreshold : this.value >= activeThreshold

    // Peak hold with smooth decay for the live intensity bar.
    if (this.value >= this.peak) {
      this.peak = this.value
      this.peakHoldMs = 450
    } else if (this.peakHoldMs > 0) {
      this.peakHoldMs = Math.max(0, this.peakHoldMs - ms)
    } else {
      this.peak = Math.max(this.value, this.peak - ms / 650)
    }

    // Gentle bounded adaptive noise floor tracking during sustained quiet intervals (rejects steady fan hum).
    if (!this.active && db > -95 && db < calibration.reference - 6) {
      const desiredOffset = clamp(db - calibration.floor, -3, 2.5)
      this.floorOffset += (desiredOffset - this.floorOffset) * (1 - Math.exp(-ms / 5000))
    }

    return this.active ? Math.round(this.value * 255) : 0
  }
}
