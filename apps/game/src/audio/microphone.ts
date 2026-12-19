import { balance as b } from '../../../../packages/shared/src/config.ts'
import { autoCalibrate, bandText, calibrate, classifyBand, formatDbfs, Meter, presetFromGain, rmsDb, rmsToDb, sensitivityGain } from './levels.ts'
import type { Calibration, IntensityBand, SensitivityPreset } from './levels.ts'

export type MicStage = 'off' | 'request' | 'quiet' | 'voice' | 'ready' | 'live' | 'error'
const cadence = 20
const deviceStorageKey = 'noise-debt.mic-device.1'
const trackSettings = ['sampleRate', 'channelCount', 'autoGainControl', 'noiseSuppression', 'echoCancellation'] as const

export class Microphone {
  mode: 'button' | 'microphone' = 'button'
  stage: MicStage = 'off'
  message = ''
  level = 0
  sensitivity = sensitivityGain('normal')
  permission = 'unavailable'
  calibrationProgress = 0
  processor: 'audioworklet' | 'analyser' | 'none' = 'none'
  private silentMs = 0
  private quickMode = false
  private request = 0
  private stream?: MediaStream
  private audio?: AudioContext
  private source?: MediaStreamAudioSourceNode
  private analyser?: AnalyserNode
  private worklet?: AudioWorkletNode
  private silent?: GainNode
  private timer = 0
  private sampledAt = -Infinity
  private measuredMs = 0
  private count = 0
  private workletWindows = 0
  private workletDb: number | null = null
  private workletAt = -Infinity
  private db = -100
  private smoothDb = -100
  private meter = new Meter()
  private calibration: Calibration | null = null
  private selectedDeviceId = ''

  constructor(private readonly update: () => void) {
    try { this.selectedDeviceId = localStorage.getItem(deviceStorageKey) ?? '' } catch { /* Storage optional. */ }
  }

  private get track() { return this.stream?.getAudioTracks()[0] }
  get preferredDeviceId() { return this.selectedDeviceId }
  get deviceLabel() { return this.track?.label || 'System default' }
  get captured() { return this.track?.readyState === 'live' }
  get calibrated() { return this.calibration !== null }
  get fresh() {
    return !document.hidden && this.captured && this.track?.enabled && !this.track.muted && this.audio?.state === 'running' &&
      performance.now() - this.sampledAt < b.simulation.staleInputMs
  }
  get inputLevel() { return this.stage === 'live' && this.fresh ? this.level : 0 }
  get meterLevel() { return this.fresh ? this.meter.value : 0 }
  get peakLevel() { return this.fresh ? this.meter.peak : 0 }
  get dbfs() { return this.fresh ? this.smoothDb : -100 }
  get dbfsText() { return this.fresh ? formatDbfs(this.smoothDb) : '-∞ dBFS' }
  get band(): IntensityBand { return this.fresh ? classifyBand(this.meter.value, this.meter.active, this.db) : 'silent' }
  get bandLabel() { return bandText(this.band) }
  get thresholdPosition() { return b.audio.activeThreshold }
  get sensitivityPreset(): SensitivityPreset { return presetFromGain(this.sensitivity) }
  set sensitivityPreset(preset: SensitivityPreset) { this.sensitivity = sensitivityGain(preset); this.update() }
  get problem() {
    if (this.stage !== 'live') return ''
    if (!this.fresh) {
      if (document.hidden) return 'Microphone paused in background'
      if (this.track?.muted || !this.track?.enabled) return 'Microphone muted · check your input device'
      if (this.audio?.state !== 'running') return 'Audio paused · click anywhere or resume in settings'
      return 'Waiting for fresh microphone samples'
    }
    if (this.silentMs >= 4500) return 'No audio detected · check your mic mute switch or pick another input'
    return ''
  }
  get diagnostics() {
    const settings = this.track?.getSettings()
    const rms = (db: number) => (10 ** (db / 20)).toFixed(6)
    return {
      'Input mode': this.mode,
      Permission: this.permission,
      'Secure context': window.isSecureContext,
      'Audio context': this.audio?.state ?? 'closed',
      Processor: this.processor,
      Device: this.deviceLabel,
      'Track state': this.track?.readyState ?? (this.stage === 'error' ? 'unavailable' : 'none'),
      'Track muted': this.track?.muted ?? '—',
      'Track enabled': this.track?.enabled ?? '—',
      'Track settings': trackSettings.map(key => `${key}=${settings?.[key] ?? '—'}`).join('  '),
      'Raw RMS': rms(this.db),
      'Smoothed RMS': rms(this.smoothDb),
      'Smoothed dBFS': this.dbfsText,
      'Noise floor (dBFS)': this.calibration ? (this.calibration.floor + this.meter.floorOffset).toFixed(1) : '—',
      'Comfortable reference (dBFS)': this.calibration?.reference.toFixed(1) ?? '—',
      'Normalized level': this.meterLevel.toFixed(3),
      'Peak hold': this.peakLevel.toFixed(3),
      'Signal band': this.bandLabel,
      'Quantized level': this.fresh ? this.level : 0,
      'Latest sample (ms since navigation)': Number.isFinite(this.sampledAt) ? this.sampledAt.toFixed(1) : '—',
      'Processed windows': this.count,
      'Worklet windows': this.workletWindows,
      'Sample work (ms/window)': (this.measuredMs / Math.max(1, this.count)).toFixed(3),
    }
  }

  async checkPermission() {
    try { this.permission = (await navigator.permissions.query({ name: 'microphone' as PermissionName })).state }
    catch { this.permission = 'unavailable' }
    this.update()
  }

  rememberDevice(deviceId: string) {
    this.selectedDeviceId = deviceId
    try {
      if (deviceId) localStorage.setItem(deviceStorageKey, deviceId)
      else localStorage.removeItem(deviceStorageKey)
    } catch { /* Optional storage. */ }
  }

  useButton() { this.mode = 'button'; this.stop() }

  test(deviceId = this.selectedDeviceId) {
    if (!this.calibration || !this.captured) return this.start(deviceId)
    this.resume()
    this.update()
  }

  async quickStart(deviceId = this.selectedDeviceId) {
    this.quickMode = true
    return this.start(deviceId, true)
  }

  async start(deviceId = this.selectedDeviceId, quick = false) {
    this.mode = 'microphone'
    this.quickMode = quick
    this.rememberDevice(deviceId)
    this.stop()
    this.quickMode = quick
    const request = ++this.request
    this.stage = 'request'
    this.calibrationProgress = 0
    this.message = 'Waiting for microphone permission…'
    this.update()
    try {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
        throw new Error('Microphone unavailable here. Open localhost or trusted HTTPS, or select Button Mode.')
      }
      const supported = navigator.mediaDevices.getSupportedConstraints()
      const audio: MediaTrackConstraints = {}
      if (deviceId && supported.deviceId) audio.deviceId = { exact: deviceId }
      if (supported.channelCount) audio.channelCount = { ideal: 1 }
      // Request clean level measurement without browser AGC squashing speaking dynamics,
      // while inspecting actual browser-applied track settings in diagnostics.
      if (supported.autoGainControl) audio.autoGainControl = { ideal: false }
      if (supported.noiseSuppression) audio.noiseSuppression = { ideal: false }
      if (supported.echoCancellation) audio.echoCancellation = { ideal: false }
      const context = new AudioContext({ latencyHint: 'interactive' })
      this.audio = context
      context.onstatechange = () => {
        if (request === this.request) this.update()
      }
      this.resume()
      let stream: MediaStream
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio, video: false })
      } catch (err) {
        // If a remembered device is no longer connected, cleanly fall back to system default once.
        if (deviceId && err instanceof DOMException && (err.name === 'OverconstrainedError' || err.name === 'NotFoundError')) {
          this.rememberDevice('')
          delete audio.deviceId
          stream = await navigator.mediaDevices.getUserMedia({ audio, video: false })
        } else {
          throw err
        }
      }
      if (request !== this.request) { stream.getTracks().forEach(track => track.stop()); return }
      this.stream = stream
      const track = this.track
      if (!track || track.readyState !== 'live') throw new Error('No active microphone track was available.')
      track.enabled = !document.hidden
      void this.checkPermission()
      track.addEventListener('ended', () => {
        if (request === this.request) this.fail('Microphone disconnected. Reconnect or select another device.')
      }, { once: true })
      for (const state of ['mute', 'unmute']) track.addEventListener(state, () => {
        if (request === this.request) this.clearSample()
      })
      const analyser = context.createAnalyser()
      analyser.fftSize = Math.max(256, Math.min(2048, 2 ** Math.round(Math.log2(context.sampleRate * .024))))
      this.source = context.createMediaStreamSource(stream)
      this.analyser = analyser
      this.silent = context.createGain()
      this.silent.gain.value = 0
      this.source.connect(analyser).connect(this.silent).connect(context.destination)
      this.processor = 'analyser'
      void this.attachWorklet(context, this.source, this.silent, request)
      this.measure(context, analyser)
    } catch (error) {
      if (request !== this.request) return
      void this.checkPermission()
      const hint = error instanceof DOMException ? {
        NotAllowedError: 'Permission was denied. Allow microphone access in site settings and retry, or choose Button Mode.',
        NotFoundError: 'No microphone found. Connect an input device or choose Button Mode.',
        NotReadableError: 'The microphone could not start. Check system Sound settings or close other apps using it.',
        OverconstrainedError: 'The selected microphone is unavailable. Choose another device.',
      }[error.name] : undefined
      this.fail(hint ?? (error instanceof Error ? error.message : 'Microphone could not start. Retry or select Button Mode.'))
    }
  }

  private async attachWorklet(context: AudioContext, source: MediaStreamAudioSourceNode, silent: GainNode, request: number) {
    if (!context.audioWorklet || typeof AudioWorkletNode === 'undefined') return
    try {
      await context.audioWorklet.addModule('/mic-worklet.js')
      if (request !== this.request || this.audio !== context) return
      const node = new AudioWorkletNode(context, 'noise-debt-level', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1 })
      node.port.onmessage = (event: MessageEvent<{ rms?: number }>) => {
        if (request !== this.request) return
        const rms = event.data?.rms
        if (typeof rms === 'number' && Number.isFinite(rms)) {
          this.workletDb = rmsToDb(rms)
          this.workletAt = performance.now()
          this.workletWindows++
          this.processor = 'audioworklet'
        }
      }
      source.connect(node).connect(silent)
      this.worklet = node
    } catch {
      // Seamless fallback: AnalyserNode is already running.
    }
  }

  setForeground(foreground: boolean) {
    if (this.track) this.track.enabled = foreground
    this.clearSample()
    if (foreground) this.resume()
  }

  needNewDevice() {
    this.fail('System default microphone changed. Calibrate again or select a specific device.')
  }

  resume() {
    if (this.audio && this.audio.state !== 'closed' && this.audio.state !== 'running') {
      void this.audio.resume().catch(() => {})
    }
  }

  useForRound() {
    if ((this.stage !== 'ready' && this.stage !== 'live') || !this.fresh) return false
    this.stage = 'live'
    this.message = 'Microphone Mode active · speak naturally, no buttons needed'
    this.update()
    return true
  }

  clearSample() {
    this.sampledAt = -Infinity
    this.workletAt = -Infinity
    this.workletDb = null
    this.level = 0
    this.meter = new Meter()
    this.update()
  }

  stop() {
    this.request++
    window.clearInterval(this.timer)
    this.worklet?.port.close()
    this.worklet?.disconnect()
    this.source?.disconnect()
    this.analyser?.disconnect()
    this.silent?.disconnect()
    this.stream?.getTracks().forEach(track => track.stop())
    if (this.audio && this.audio.state !== 'closed') void this.audio.close().catch(() => {})
    this.audio = this.stream = this.source = this.analyser = this.worklet = this.silent = undefined
    this.processor = 'none'
    this.calibration = null
    this.calibrationProgress = 0
    this.silentMs = 0
    this.quickMode = false
    this.count = this.measuredMs = this.workletWindows = 0
    this.db = this.smoothDb = -100
    this.stage = 'off'
    this.message = ''
    this.clearSample()
  }

  private fail(message: string) {
    this.stop()
    this.stage = 'error'
    this.message = message
    this.update()
  }

  private measure(context: AudioContext, analyser: AnalyserNode) {
    const buffer = new Float32Array(analyser.fftSize)
    const quiet: number[] = []
    const comfortable: number[] = []
    const quietMs = this.quickMode ? 1200 : b.audio.quietCalibrationSec * 1000
    const voiceMs = this.quickMode ? 0 : b.audio.comfortableCalibrationSec * 1000
    let last = performance.now()
    let audioTime = -1
    let calibratedMs = 0
    let stalledAt = last
    this.stage = 'quiet'
    this.calibrationProgress = 0
    this.message = this.quickMode
      ? 'Quick setup · listening to room tone for 1 second…'
      : `Room tone · stay comfortably quiet for ${b.audio.quietCalibrationSec} seconds.`
    this.update()
    this.timer = window.setInterval(() => {
      const now = performance.now()
      if (!this.captured) { this.fail('Microphone disconnected. Reconnect or select another device.'); return }
      const elapsed = Math.min(now - last, cadence * 2)
      last = now
      if (document.hidden) { stalledAt = now; return }
      if (context.state !== 'running' || context.currentTime === audioTime || this.track?.muted || !this.track?.enabled) {
        if (now - stalledAt > 3000 && !this.calibration) {
          this.fail('No microphone samples are arriving. Check device mute and site permission, then retry.')
        } else this.update()
        return
      }
      stalledAt = now
      audioTime = context.currentTime
      const useWorklet = this.workletDb !== null && now - this.workletAt < 120
      let sampleDb: number
      if (useWorklet) {
        sampleDb = this.workletDb!
      } else {
        analyser.getFloatTimeDomainData(buffer)
        sampleDb = rmsDb(buffer)
      }
      if (now - this.sampledAt >= b.simulation.staleInputMs) this.meter = new Meter()
      this.sampledAt = now
      this.db = sampleDb
      this.smoothDb += (this.db - this.smoothDb) * (1 - Math.exp(-elapsed / 70))
      if (this.calibration) {
        this.level = this.meter.sample(this.db, this.calibration, elapsed, this.sensitivity)
        this.silentMs = this.db <= -92 ? this.silentMs + elapsed : 0
      } else {
        calibratedMs += elapsed
        this.meter.value = Math.max(0, Math.min(1, (this.db + 80) / 72))
        this.meter.peak = Math.max(this.meter.value, this.meter.peak - elapsed / 650)
        this.level = Math.round(this.meter.value * 255)
        if (calibratedMs < quietMs) {
          this.calibrationProgress = Math.min(1, calibratedMs / quietMs)
          quiet.push(this.db)
        } else if (voiceMs > 0 && calibratedMs < quietMs + voiceMs) {
          this.stage = 'voice'
          this.calibrationProgress = Math.min(1, (calibratedMs - quietMs) / voiceMs)
          this.message = 'Comfortable sound · speak naturally until calibration finishes.'
          comfortable.push(this.db)
        } else {
          this.calibration = this.quickMode ? autoCalibrate(quiet) : calibrate(quiet, comfortable)
          if (!this.calibration) {
            this.fail('No usable voice range. Try speaking normally during calibration, or use Quick Auto-Calibrate.')
            return
          }
          this.calibrationProgress = 1
          this.meter = new Meter()
          this.level = this.meter.sample(this.db, this.calibration, elapsed, this.sensitivity)
          this.stage = this.quickMode ? 'live' : 'ready'
          this.message = this.quickMode
            ? 'Microphone ready · speak naturally, no buttons needed!'
            : 'Calibrated · speak to verify live signal, then choose Use microphone.'
        }
      }
      this.count++
      this.measuredMs += performance.now() - now
      this.update()
    }, cadence)
  }
}
