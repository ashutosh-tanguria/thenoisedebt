import type { EventKind } from '../../../../packages/shared/src/round.ts'

const cues: Partial<Record<EventKind, [number, number, number, OscillatorType, number][]>> = {
  scan: [[440, 620, .26, 'sine', .85], [880, 660, .28, 'sine', .45]],
  ambient: [[272, 214, .16, 'sine', .6]],
  warn: [[348, 312, .16, 'triangle', .7], [348, 294, .18, 'triangle', .6]],
  bill: [[180, 82, .26, 'triangle', .95], [118, 64, .22, 'sine', .8]],
  pass: [[420, 660, .20, 'sine', .75], [660, 820, .18, 'triangle', .45]],
  tag: [[190, 74, .28, 'sawtooth', .42], [140, 58, .32, 'sine', .9]],
  decoy: [[540, 318, .22, 'triangle', .7], [380, 260, .24, 'sine', .5]],
  ready: [[392, 523, .22, 'sine', .7], [587, 784, .28, 'sine', .8], [784, 1046, .34, 'triangle', .45]],
  power: [[330, 440, .24, 'triangle', .75], [523, 659, .28, 'sine', .8], [659, 880, .36, 'sine', .6]],
  escape: [[523, 659, .28, 'sine', .8], [659, 784, .32, 'sine', .8], [784, 1046, .42, 'triangle', .65]],
  shush: [[240, 140, .18, 'sine', .55]],
  venue: [[246, 293, .26, 'sine', .65], [329, 392, .28, 'triangle', .35]],
  resolve: [[329, 246, .35, 'sine', .7], [246, 196, .42, 'triangle', .5]],
  dash: [[260, 540, .14, 'triangle', .65], [420, 680, .12, 'sine', .4]],
  distract: [[520, 740, .12, 'sine', .6], [740, 480, .16, 'triangle', .55]],
  sense: [[330, 660, .24, 'sine', .7], [495, 990, .26, 'triangle', .45]],
  slip: [[620, 260, .18, 'sine', .65], [280, 560, .16, 'triangle', .55]],
  bell: [[880, 875, .28, 'sine', .72], [1320, 1310, .22, 'triangle', .45]],
  boost: [[392, 587, .16, 'triangle', .68], [587, 880, .20, 'sine', .55]],
}

export class Synth {
  private context?: AudioContext
  private noiseBuffer?: AudioBuffer
  mute = false
  volume = .55
  musicVolume = .45
  sfxVolume = .75
  ambientVolume = .55
  speakerSafe = false
  private lastChargeTick = 0
  private lastMenuPad = 0

  unlock() {
    if (!window.AudioContext) return
    this.context ??= new AudioContext()
    void this.context.resume().catch(() => {})
  }

  private getNoiseBuffer(context: AudioContext) {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === context.sampleRate) return this.noiseBuffer
    const length = Math.floor(context.sampleRate * .25)
    const buffer = context.createBuffer(1, length, context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
    this.noiseBuffer = buffer
    return buffer
  }

  private gainFor(bus: 'music' | 'sfx' | 'ambient', base: number) {
    if (this.mute || this.volume <= 0) return 0
    const busVol = bus === 'music' ? this.musicVolume : bus === 'ambient' ? this.ambientVolume : this.sfxVolume
    const duck = this.speakerSafe ? (bus === 'sfx' ? .35 : .14) : 1
    return Math.min(.18, base * this.volume * busVol * duck)
  }

  menuAmbience(now: number) {
    const context = this.context
    if (!context || context.state !== 'running' || now - this.lastMenuPad < 9000) return
    const peak = this.gainFor('music', .022)
    if (peak <= .0002) return
    this.lastMenuPad = now
    const t = context.currentTime
    for (const [freq, detune] of [[146.83, -4], [220, 3], [293.66, -2]]) {
      const osc = context.createOscillator()
      const filter = context.createBiquadFilter()
      const env = context.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      osc.detune.value = detune
      filter.type = 'lowpass'
      filter.frequency.value = 520
      env.gain.setValueAtTime(.0001, t)
      env.gain.exponentialRampToValueAtTime(peak, t + 1.8)
      env.gain.exponentialRampToValueAtTime(.0001, t + 5.8)
      osc.connect(filter).connect(env).connect(context.destination)
      osc.onended = () => { osc.disconnect(); filter.disconnect(); env.disconnect() }
      osc.start(t)
      osc.stop(t + 5.9)
    }
  }

  atmosphere(map: string) {
    const context = this.context
    if (!context || context.state !== 'running') return
    const peak = this.gainFor('ambient', .022)
    if (peak <= .0002) return
    const tunings: Readonly<Record<string, [number, number, OscillatorType]>> = {
      midnight_library: [146.8, 220, 'sine'],
      hostel_block_c: [164.8, 246.9, 'sine'],
      night_metro: [98, 146.8, 'triangle'],
      endless_wedding: [196, 293.7, 'sine'],
      orbital_quiet: [123.5, 185, 'sine'],
      toy_room: [311.1, 466.2, 'sine'],
    }
    const [root, fifth, shape] = tunings[map] ?? tunings.midnight_library
    const time = context.currentTime
    for (const [idx, freq] of [root, fifth].entries()) {
      const oscillator = context.createOscillator()
      const filter = context.createBiquadFilter()
      const envelope = context.createGain()
      oscillator.frequency.value = freq
      oscillator.type = shape
      filter.type = 'lowpass'
      filter.frequency.value = map === 'toy_room' ? 920 : 420
      envelope.gain.setValueAtTime(.0001, time)
      envelope.gain.exponentialRampToValueAtTime(peak * (idx === 0 ? 1 : .45), time + .9)
      envelope.gain.exponentialRampToValueAtTime(.0001, time + 3.1)
      oscillator.connect(filter).connect(envelope).connect(context.destination)
      oscillator.onended = () => { oscillator.disconnect(); filter.disconnect(); envelope.disconnect() }
      oscillator.start(time)
      oscillator.stop(time + 3.2)
    }
  }

  chargeHum(progress: number, now: number) {
    const context = this.context
    if (!context || context.state !== 'running' || now - this.lastChargeTick < 260) return
    const peak = this.gainFor('sfx', .032)
    if (peak <= .0002) return
    this.lastChargeTick = now
    const t = context.currentTime
    const osc = context.createOscillator()
    const env = context.createGain()
    osc.type = 'triangle'
    const base = 220 + Math.min(1, Math.max(0, progress)) * 280
    osc.frequency.setValueAtTime(base, t)
    osc.frequency.exponentialRampToValueAtTime(base * 1.12, t + .18)
    env.gain.setValueAtTime(.0001, t)
    env.gain.exponentialRampToValueAtTime(peak, t + .04)
    env.gain.exponentialRampToValueAtTime(.0001, t + .2)
    osc.connect(env).connect(context.destination)
    osc.onended = () => { osc.disconnect(); env.disconnect() }
    osc.start(t)
    osc.stop(t + .22)
  }

  private playNoiseBurst(duration: number, freq: number, q: number, peak: number) {
    const context = this.context
    if (!context || context.state !== 'running' || peak <= .0002) return
    const t = context.currentTime
    const src = context.createBufferSource()
    src.buffer = this.getNoiseBuffer(context)
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = freq
    filter.Q.value = q
    const env = context.createGain()
    env.gain.setValueAtTime(.0001, t)
    env.gain.exponentialRampToValueAtTime(peak, t + .018)
    env.gain.exponentialRampToValueAtTime(.0001, t + duration)
    src.connect(filter).connect(env).connect(context.destination)
    src.onended = () => { src.disconnect(); filter.disconnect(); env.disconnect() }
    src.start(t)
    src.stop(t + duration + .02)
  }

  play(kind: EventKind | 'step' | 'click' | 'win' | 'lose') {
    const context = this.context
    if (!context || context.state !== 'running' || (this.speakerSafe && kind === 'step')) return
    const peakBase = this.gainFor('sfx', kind === 'step' ? .024 : kind === 'click' ? .035 : .085)
    if (peakBase <= .0002) return

    if (kind === 'pass') {
      // Crisp paper rustle accent alongside chime
      this.playNoiseBurst(.14, 1850, 1.8, peakBase * .42)
    } else if (kind === 'bill' || kind === 'tag') {
      // Tactile rubber-stamp thump
      this.playNoiseBurst(.09, 320, 1.2, peakBase * .55)
    } else if (kind === 'decoy') {
      this.playNoiseBurst(.18, 980, 2.2, peakBase * .32)
    } else if (kind === 'step') {
      const pitch = 82 + Math.random() * 24
      const t = context.currentTime
      const osc = context.createOscillator()
      const env = context.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(pitch, t)
      osc.frequency.exponentialRampToValueAtTime(pitch * .62, t + .07)
      env.gain.setValueAtTime(.0001, t)
      env.gain.exponentialRampToValueAtTime(peakBase, t + .015)
      env.gain.exponentialRampToValueAtTime(.0001, t + .075)
      osc.connect(env).connect(context.destination)
      osc.onended = () => { osc.disconnect(); env.disconnect() }
      osc.start(t)
      osc.stop(t + .085)
      return
    }

    const voice: readonly [number, number, number, OscillatorType, number][] | undefined =
      kind === 'click' ? [[290, 244, .065, 'sine', .75]] :
      kind === 'win' ? [[392, 392, .22, 'sine', .7], [493.9, 523.3, .28, 'sine', .75], [587.3, 784, .42, 'triangle', .65]] :
      kind === 'lose' ? [[293.7, 261.6, .26, 'triangle', .7], [246.9, 196, .36, 'sine', .75], [174.6, 146.8, .44, 'sine', .65]] :
      cues[kind]

    voice?.forEach(([from, to, duration, shape, weight], index) => {
      const start = context.currentTime + index * .085
      const oscillator = context.createOscillator()
      const envelope = context.createGain()
      oscillator.type = shape
      oscillator.frequency.setValueAtTime(from, start)
      oscillator.frequency.exponentialRampToValueAtTime(to, start + duration)
      envelope.gain.setValueAtTime(.0001, start)
      envelope.gain.exponentialRampToValueAtTime(Math.max(.0002, peakBase * weight), start + .028)
      envelope.gain.exponentialRampToValueAtTime(.0001, start + duration)
      oscillator.connect(envelope).connect(context.destination)
      oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect() }
      oscillator.start(start)
      oscillator.stop(start + duration + .02)
    })
  }
}
