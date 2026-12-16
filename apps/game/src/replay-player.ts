import { getMap } from '../../../packages/content/src/catalog.ts'
import { hz } from '../../../packages/shared/src/config.ts'
import { byId } from './ui.ts'
import { World } from './render/world.ts'
import { openReplay } from './replay-data.ts'
import type { ReplayFile } from './replay-data.ts'

const formats = [
  { type: 'video/webm;codecs=vp8', extension: 'webm' },
  { type: 'video/webm;codecs=vp9', extension: 'webm' },
  { type: 'video/mp4', extension: 'mp4' },
] as const

export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 2500)
}

export class ReplayPlayer {
  readonly dialog = byId<HTMLDialogElement>('replay')
  private readonly timeline = byId<HTMLInputElement>('replay-timeline')
  private readonly speed = byId<HTMLSelectElement>('replay-speed')
  private readonly highlight = byId<HTMLSelectElement>('replay-highlight')
  private readonly play = byId<HTMLButtonElement>('replay-play')
  private readonly encode = byId<HTMLButtonElement>('replay-encode')
  private readonly player = byId<HTMLVideoElement>('clip-preview')
  private readonly status = byId('replay-status')
  private world?: World
  private file: ReplayFile | null = null
  private frame = 0
  private running = false
  private position = 0
  private updated = 0
  private duration = 0
  private cancel?: AbortController
  private url = ''
  private clip: File | null = null

  constructor() {
    this.play.onclick = () => { if (this.running) this.pause(); else this.resume() }
    byId('replay-restart').onclick = () => this.seek(0)
    this.timeline.oninput = () => this.seek(Number(this.timeline.value))
    this.highlight.onchange = () => {
      if (this.file && this.highlight.value) this.seek((Number(this.highlight.value) - this.file.frames[0].tick) / hz)
    }
    this.encode.onclick = () => { if (this.cancel) this.cancel.abort(); else void this.exportVideo() }
    byId('replay-save').onclick = () => {
      if (this.file) saveFile(new Blob([JSON.stringify(this.file)], { type: 'application/json' }), 'noise-debt-replay.ndreplay')
    }
    byId('clip-save').onclick = () => { if (this.clip) saveFile(this.clip, this.clip.name) }
    byId('clip-share').onclick = async () => {
      if (this.clip && navigator.canShare?.({ files: [this.clip] })) {
        try { await navigator.share({ files: [this.clip] }) } catch { this.status.textContent = 'Use Download clip to keep a local copy.' }
      }
    }
    const picker = byId<HTMLInputElement>('replay-file')
    picker.onchange = async () => {
      const file = picker.files?.[0]
      if (!file) return
      picker.value = ''
      try {
        if (file.size > 4 * 1024 * 1024 + 4096) throw new Error()
        const data = openReplay(await file.text())
        if (!data) throw new Error()
        this.open(data)
      } catch {
        byId('replay-import-status').textContent = 'This file is invalid or uses an unsupported replay format.'
      }
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.cancel?.abort()
    })
    this.dialog.onclose = () => {
      this.cancel?.abort()
      this.pause()
      this.clearVideo()
      this.file = null
      this.world?.dispose()
      this.world = undefined
    }
  }

  open(file: ReplayFile) {
    this.cancel?.abort()
    this.pause()
    this.clearVideo()
    this.file = file
    this.duration = (file.frames.at(-1)!.tick - file.frames[0].tick) / hz
    this.timeline.max = String(this.duration)
    this.highlight.replaceChildren(new Option('Full retained view', ''))
    for (const mark of file.highlights) this.highlight.add(new Option(mark.title, String(mark.tick)))
    this.encode.disabled = !this.format()
    this.status.textContent = this.encode.disabled ? 'Video export is unavailable here. Save the replay file or the round receipt.' : ''
    byId('replay-import-status').textContent = ''
    byId('replay-title').textContent = getMap(file.frames[0].mapId).name
    if (!this.dialog.open) this.dialog.showModal()
    this.world ??= new World(byId('replay-stage'), false)
    this.world.reduced = true
    this.seek(0)
  }

  private format() {
    return typeof MediaRecorder === 'function' && typeof HTMLCanvasElement.prototype.captureStream === 'function'
      ? formats.find(format => MediaRecorder.isTypeSupported(format.type)) : undefined
  }

  private seek(seconds: number) {
    this.position = Math.min(this.duration, Math.max(0, seconds))
    this.updated = performance.now()
    this.world?.resetCamera()
    this.paint()
  }

  private paint() {
    const file = this.file
    if (!file || !this.world) return
    const first = file.frames[0].tick
    const tick = first + this.position * hz
    const sample = file.frames.findLast(frame => frame.tick <= tick) ?? file.frames[0]
    this.world.render(sample, 1000 * this.position, 50, tick)
    this.timeline.value = String(this.position)
    byId('replay-caption').textContent = sample.events.at(-1)?.message ??
      `${sample.own.role.toUpperCase()} · ${(sample.own.debt / 1000).toFixed(1)} ND`
  }

  private resume() {
    if (this.position >= this.duration) this.seek(0)
    this.running = true
    this.updated = performance.now()
    this.play.textContent = 'Pause'
    this.frame = requestAnimationFrame(this.advance)
  }

  private readonly advance = (now: number) => {
    if (!this.running) return
    if (now - this.updated >= 41) {
      this.position = Math.min(this.duration, this.position + (now - this.updated) / 1000 * Number(this.speed.value))
      this.updated = now
      this.paint()
    }
    if (this.position >= this.duration) this.pause()
    else this.frame = requestAnimationFrame(this.advance)
  }

  private pause() {
    this.running = false
    cancelAnimationFrame(this.frame)
    this.play.textContent = 'Play'
  }

  private clearVideo() {
    this.player.pause()
    this.player.removeAttribute('src')
    this.player.load()
    this.player.hidden = true
    if (this.url) URL.revokeObjectURL(this.url)
    this.url = ''
    this.clip = null
    byId('clip-actions').hidden = true
  }

  private async exportVideo() {
    const file = this.file, world = this.world, format = this.format()
    if (!file || !world || !format) return
    this.pause()
    this.clearVideo()
    const controller = new AbortController()
    this.cancel = controller
    this.encode.textContent = 'Cancel export'
    const canvas = document.createElement('canvas')
    canvas.width = 720
    canvas.height = 1280
    const ctx = canvas.getContext('2d', { alpha: false })!
    let stream: MediaStream | undefined
    let recorder: MediaRecorder | undefined
    let animation = 0
    const mark = this.highlight.value ? (Number(this.highlight.value) - file.frames[0].tick) / hz : null
    const from = mark === null ? 0 : Math.max(0, mark - 6)
    const to = mark === null ? Math.min(this.duration, 9) : Math.min(this.duration, mark + 3)
    try {
      this.drawClip(ctx, world, file, from, false)
      stream = canvas.captureStream(24)
      recorder = new MediaRecorder(stream, { mimeType: format.type, videoBitsPerSecond: 2_000_000 })
      const chunks: Blob[] = []
      recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data) }
      const active = recorder
      const data = await new Promise<Blob>((resolve, reject) => {
        const start = performance.now()
        controller.signal.addEventListener('abort', () => {
          if (active.state === 'recording') active.stop()
          reject(new Error('Canceled'))
        }, { once: true })
        active.onerror = () => reject(new Error('Encoder failed'))
        active.onstop = () => resolve(new Blob(chunks, { type: active.mimeType }))
        active.start()
        let painted = -Infinity
        const render = (now: number) => {
          if (controller.signal.aborted || active.state !== 'recording') return
          if (now - painted >= 1000 / 24) {
            const seconds = (now - start) / 1000
            this.drawClip(ctx, world, file, Math.min(to, from + seconds), from + seconds >= to)
            this.status.textContent = `Preparing clip · ${Math.round(100 * Math.min(1, seconds / (to - from + 1.25)))}%`
            painted = now
            if (seconds >= to - from + 1.25) { active.stop(); return }
          }
          animation = requestAnimationFrame(render)
        }
        animation = requestAnimationFrame(render)
      })
      if (controller.signal.aborted || !data.size) throw new Error('Clip unavailable')
      this.clip = new File([data], `noise-debt-clip.${format.extension}`, { type: data.type })
      this.url = URL.createObjectURL(this.clip)
      this.player.src = this.url
      this.player.hidden = false
      byId('clip-actions').hidden = false
      byId('clip-share').hidden = !navigator.canShare?.({ files: [this.clip] })
      this.status.textContent = 'Clip ready. Preview it before downloading or sharing.'
    } catch {
      if (this.dialog.open && this.cancel === controller) this.status.textContent = controller.signal.aborted ? 'Export canceled.' : 'Video export failed. You can save the replay or receipt.'
    } finally {
      cancelAnimationFrame(animation)
      if (recorder?.state === 'recording') recorder.stop()
      stream?.getTracks().forEach(track => track.stop())
      if (this.cancel === controller) {
        this.cancel = undefined
        this.encode.textContent = 'Create vertical clip'
      }
    }
  }

  private drawClip(ctx: CanvasRenderingContext2D, world: World, file: ReplayFile, position: number, ending: boolean) {
    ctx.fillStyle = '#181321'
    ctx.fillRect(0, 0, 720, 1280)
    const tick = file.frames[0].tick + position * hz
    const view = file.frames.findLast(frame => frame.tick <= tick) ?? file.frames[0]
    if (!ending) {
      world.render(view, position * 1000, 50, tick)
      world.copyFrame(ctx, 720, 1280)
      if (view.events.length) {
        ctx.fillStyle = '#21172de8'
        ctx.fillRect(40, 1050, 640, 70)
        ctx.fillStyle = '#f8e6c9'
        ctx.font = '700 27px sans-serif'
        ctx.fillText(view.events.at(-1)!.message, 63, 1095, 594)
      }
    } else {
      ctx.fillStyle = '#f4e4c7'
      ctx.fillRect(56, 345, 608, 540)
      ctx.fillStyle = '#35213a'
      ctx.font = '900 56px sans-serif'
      ctx.fillText(file.receipt.winner === 'collector' ? 'Collector wins' : 'Debtors win', 100, 493, 520)
      ctx.font = '700 29px monospace'
      ctx.fillText(`Billed     ${(file.receipt.billed / 1000).toFixed(1)} ND`, 100, 630)
      ctx.fillText(`Passed     ${(file.receipt.sent / 1000).toFixed(1)} ND`, 100, 685)
      ctx.fillText(`Score      ${file.receipt.score}`, 100, 740)
    }
    ctx.fillStyle = '#1c1426eb'
    ctx.fillRect(0, 0, 720, 154)
    ctx.fillStyle = '#ffe5bb'
    ctx.font = '900 54px sans-serif'
    ctx.fillText('NOISE DEBT.', 40, 78)
    ctx.font = '700 25px monospace'
    ctx.fillText(getMap(view.mapId).name, 42, 117, 635)
  }
}
