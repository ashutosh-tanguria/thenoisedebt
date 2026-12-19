import { getMap } from '../../../../packages/content/src/catalog.ts'
import { library } from '../../../../packages/content/src/library.ts'
import { balance as b, hz, ticks } from '../../../../packages/shared/src/config.ts'
import { clamp, distance } from '../../../../packages/shared/src/core.ts'
import type { Point } from '../../../../packages/shared/src/core.ts'
import type { Contact } from '../../../../packages/shared/src/radar.ts'
import type { View } from '../../../../packages/shared/src/round.ts'
import { makeGrid } from '../../../../packages/shared/src/map.ts'
import type { TutorialTarget } from '../tutorial.ts'
import { character, exitDoor, machine } from './characters.ts'
import type { Pose } from './castArt.ts'
import { line, oval, paintLibrary, round, textAt, tile } from './libraryArt.ts'
import type { Brush } from './libraryArt.ts'
import { paintVenue, weddingStage } from './venueArt.ts'
import { circle, contactAge, drawSignal, RadarScope, signalStyle } from './scope.ts'

type Underlay = {
  canvas: HTMLCanvasElement
  setMap: (map: HTMLCanvasElement) => void; draw: (x: number, y: number, scale: number) => void; resize: (w: number, h: number, dpr: number) => void
}
const tau = Math.PI * 2

export type Quality = 'low' | 'medium' | 'high'
function traceCells(cells: readonly number[], width: number, solid?: Uint8Array) {
  const path = new Path2D()
  for (const cell of cells) {
    const column = cell % width
    const x = column * tile, y = Math.floor(cell / width) * tile
    if (!solid) { path.rect(x, y, tile, tile); continue }
    if (column === 0 || solid[cell - 1]) { path.moveTo(x, y); path.lineTo(x, y + tile) }
    if (column === width - 1 || solid[cell + 1]) { path.moveTo(x + tile, y); path.lineTo(x + tile, y + tile) }
    if (cell < width || solid[cell - width]) { path.moveTo(x, y); path.lineTo(x + tile, y) }
    if (cell + width >= solid.length || solid[cell + width]) {
      path.moveTo(x, y + tile); path.lineTo(x + tile, y + tile)
    }
  }
  return path
}

export class World {
  private readonly base = document.createElement('canvas')
  private readonly overlay = document.createElement('canvas')
  private readonly vignette = document.createElement('div')
  private readonly ctx = this.overlay.getContext('2d')!
  private readonly scope = new RadarScope()
  private readonly baseContext = this.base.getContext('2d', { alpha: false })!
  private readonly layers = [this.base, this.overlay]
  private sizeDirty = true
  private readonly observer: ResizeObserver
  private baseRenderer = 'canvas2d'
  private reason = 'initializing'
  private terrainVisible = true
  private grid = makeGrid(library)
  private mapKey = 'midnight_library:full'
  private readonly profile = new URLSearchParams(location.search).has('profile')
  private paintSamples = 0
  readonly paintMs = new Float32Array(512)
  roundPose?: Pose
  private map = getMap('midnight_library')
  private memoryCells?: readonly number[]
  private memoryPath = new Path2D()
  private memoryBorder = new Path2D()
  private nearKey = ''
  private nearPath = new Path2D()
  private nearBorder = new Path2D()
  private pulseCells?: readonly number[]
  private pulsePath = new Path2D()
  private pulseBorder = new Path2D()
  private readonly wide = paintLibrary(false)
  private current = this.wide
  private gpu?: Underlay
  private x = 0
  private y = 0
  private scale = 1
  private width = 0
  private height = 0
  private dpr = 1
  private followed: Point | null = null
  private lookingAt = ''
  private shakeAmp = 0
  private lastEventId = 0
  private readonly particles: { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; r: number }[] = []
  readonly radar = this.scope.canvas
  quality: Quality = 'medium'
  get low() { return this.quality === 'low' }
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  constructor(private readonly host: HTMLElement, accelerate = true) {
    host.dataset.renderer = 'canvas2d'
    this.base.className = 'world-base'
    this.overlay.className = 'world-effects'
    this.vignette.className = 'world-vignette'
    this.base.setAttribute('aria-hidden', 'true')
    this.overlay.setAttribute('aria-hidden', 'true')
    host.replaceChildren(this.base, this.vignette, this.overlay)
    this.observer = new ResizeObserver(() => { this.sizeDirty = true })
    this.observer.observe(host)
    if (accelerate) void this.initialize()
  }

  dispose() {
    this.observer.disconnect()
    for (const canvas of this.layers) canvas.width = canvas.height = 1
    this.host.replaceChildren()
  }

  copyFrame(ctx: CanvasRenderingContext2D, w: number, h: number) {
    if (this.terrainVisible) ctx.drawImage(this.base, 0, 0, w, h)
    ctx.drawImage(this.overlay, 0, 0, w, h)
  }

  private async initialize() {
    if (new URLSearchParams(location.search).has('canvas')) {
      this.reason = 'forced-canvas'
      this.syncTerrain()
      return
    }
    const probe = document.createElement('canvas')
    const gl = probe.getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    if (!gl) {
      this.reason = 'accelerated-webgl2-unavailable'
      this.syncTerrain()
      return
    }
    const identity = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = identity ? String(gl.getParameter(identity.UNMASKED_RENDERER_WEBGL)) : ''
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    if (/swiftshader|llvmpipe|software rasterizer/i.test(renderer)) {
      this.reason = 'software-webgl-uses-canvas'
      this.syncTerrain()
      return
    }
    try {
      const { Application, Sprite, Texture } = await import('./pixi.ts')
      const app = new Application()
      const canvas = document.createElement('canvas')
      canvas.className = 'world-base'
      canvas.setAttribute('aria-hidden', 'true')
      await app.init({ canvas, preference: 'webgl', antialias: false, autoStart: false, sharedTicker: false, background: '#161321',
        width: this.width || 1, height: this.height || 1, powerPreference: 'low-power', eventMode: 'none' })
      const sprite = new Sprite(Texture.from(this.current))
      app.stage.addChild(sprite)
      this.base.before(canvas)
      this.baseRenderer = 'pixi-webgl'
      this.reason = 'webgl2-probe-passed'
      this.gpu = {
        canvas,
        setMap: map => {
          const previous = sprite.texture
          sprite.texture = Texture.from(map)
          previous.destroy(true)
        },
        draw: (x, y, scale) => { sprite.position.set(x, y); sprite.scale.set(scale); app.render() },
        resize: (w, h, dpr) => { app.renderer.resize(w, h, dpr) },
      }
      canvas.addEventListener('webglcontextlost', () => {
        canvas.remove()
        app.destroy(true, { children: true, texture: true, textureSource: true })
        this.gpu = undefined
        this.baseRenderer = 'canvas2d'
        this.reason = 'webgl-context-lost'
        this.syncTerrain()
        this.lookingAt = ''
      }, { once: true })
      this.syncTerrain()
      this.gpu.resize(this.width, this.height, this.dpr)
      this.lookingAt = ''
    } catch {
      this.reason = 'pixi-initialization-failed'
      this.syncTerrain()
    }
  }

  private syncTerrain() {
    this.base.hidden = !this.terrainVisible || !!this.gpu
    if (this.gpu) this.gpu.canvas.hidden = !this.terrainVisible
    this.host.dataset.renderer = this.terrainVisible ? this.baseRenderer : 'canvas2d-fog'
    this.host.dataset.terrainRenderer = this.baseRenderer
    this.host.dataset.rendererReason = this.reason
  }

  private resize() {
    const width = this.sizeDirty ? this.host.clientWidth : this.width
    const height = this.sizeDirty ? this.host.clientHeight : this.height
    this.sizeDirty = false
    const cap = this.quality === 'high' ? 2 : this.low ? 1 : 1.25
    const dpr = Math.min(devicePixelRatio || 1, cap)
    if (width === this.width && height === this.height && dpr === this.dpr) return false
    this.width = width; this.height = height; this.dpr = dpr
    for (const element of this.layers) {
      element.width = Math.max(1, Math.round(width * dpr))
      element.height = Math.max(1, Math.round(height * dpr))
    }
    this.gpu?.resize(width, height, dpr)
    return true
  }

  resetCamera() {
    this.roundPose = undefined
    this.followed = null
    this.nearKey = ''
    this.shakeAmp = 0
    this.lastEventId = 0
    this.particles.length = 0
    this.scope.reset()
  }

  private burst(x: number, y: number, color: string, count = 10, speed = 75) {
    if (this.reduced || this.low) return
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= 96) this.particles.shift()
      const a = (i / count) * tau + Math.random() * .5
      const s = speed * (.45 + Math.random() * .75)
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 12, life: .55 + Math.random() * .35, max: .9, color, r: 2 + Math.random() * 2 })
    }
  }

  private prepare(view: View | null, dt: number) {
    const changed = this.resize()
    const { width: w, height: h, dpr } = this
    const role = view?.own.role ?? 'title'
    if (this.vignette.dataset.role !== role) this.vignette.dataset.role = role
    const terrainVisible = role !== 'collector'
    if (this.terrainVisible !== terrainVisible) {
      this.terrainVisible = terrainVisible
      this.lookingAt = ''
      this.syncTerrain()
    }
    if (view) {
      this.scale = clamp(Math.min(w / 750, h / 535) * 1.37, .98, 1.43)
      this.followed ??= { x: view.own.x, y: view.own.y }
      const k = this.reduced ? 1 : 1 - Math.exp(-dt / 50)
      this.followed.x += (view.own.x - this.followed.x) * k
      this.followed.y += (view.own.y - this.followed.y) * k
      if (!this.reduced && this.shakeAmp > .05) {
        this.shakeAmp *= Math.exp(-dt / 90)
      } else this.shakeAmp = 0
      const shakeX = this.shakeAmp ? (Math.random() - .5) * this.shakeAmp * 2 : 0
      const shakeY = this.shakeAmp ? (Math.random() - .5) * this.shakeAmp * 2 : 0
      this.x = w / 2 - this.followed.x * tile * this.scale + shakeX
      this.y = h * (w < 660 ? .47 : .52) - this.followed.y * tile * this.scale + shakeY
      // Chase tension vignette pulse when Debtor sees the Collector close by
      const hunterNear = view.own.role === 'debtor' && view.actors.some(a => a.role === 'collector' && distance(view.own, a) <= 5.5)
      this.vignette.dataset.chase = hunterNear ? '1' : '0'
    } else {
      this.vignette.dataset.chase = '0'
      this.scale = Math.max(w / 1400, h / 950) * (w < 660 ? 1.02 : 1.26)
      this.x = w * (w < 660 ? .72 : .70) - 20.0 * tile * this.scale
      this.y = h * (w < 660 ? .50 : .54) - 16.1 * tile * this.scale
    }
    this.x = Math.round(this.x * dpr) / dpr
    this.y = Math.round(this.y * dpr) / dpr
    const level = getMap(view?.mapId ?? library.id)
    const layout = view?.layout ?? 'full'
    const key = `${level.id}:${layout}${level.rule?.kind === 'wedding' && weddingStage.naturalWidth ? ':mandap' : ''}`
    if (key !== this.mapKey) {
      this.mapKey = key
      this.map = level
      this.grid = makeGrid(level, layout)
      const loadStart = this.profile ? performance.now() : 0
      this.current = level.rule ? paintVenue(level, this.grid) : layout === 'compact' ? paintLibrary(true) : this.wide
      this.memoryCells = this.pulseCells = undefined
      this.nearKey = ''
      this.gpu?.setMap(this.current)
      this.lookingAt = ''
      if (this.profile) this.host.dataset.terrainBuildMs = (performance.now() - loadStart).toFixed(2)
    }
    const map = this.current
    const state = `${this.x}|${this.y}|${this.scale}`
    if (terrainVisible && (changed || state !== this.lookingAt)) {
      this.lookingAt = state
      if (this.gpu) this.gpu.draw(this.x, this.y, this.scale)
      else {
        const ctx = this.baseContext
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.fillStyle = '#161321'
        ctx.fillRect(0, 0, w, h)
        ctx.drawImage(map, this.x, this.y, map.width * this.scale, map.height * this.scale)
      }
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (terrainVisible) this.ctx.clearRect(0, 0, w, h)
  }

  render(view: View | null, time: number, dt: number, visualTick = view?.tick ?? 0, liveLevel = 0, waypoint: TutorialTarget | null = null) {
    const start = this.profile ? performance.now() : 0
    this.prepare(view, dt)
    const ctx = this.ctx
    if (view?.own.role === 'collector') {
      ctx.fillStyle = '#080d15'
      ctx.fillRect(0, 0, this.width, this.height)
    }
    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.scale(this.scale, this.scale)
    const t = this.reduced ? 1 : time / 1000
    if (view) {
      this.consumeEffects(view, dt)
      const shown = this.play(ctx, view, t, visualTick, waypoint)
      this.drawParticles(ctx, dt)
      this.scope.draw(shown, visualTick, time, this.reduced, this.grid.width, liveLevel)
    } else this.title(ctx, t)
    ctx.restore()
    if (view && view.phase !== 'receipt') {
      this.drawWaypointArrow(ctx, view, waypoint, t)
    }
    if (this.profile && view) {
      this.paintMs[this.paintSamples++ % this.paintMs.length] = performance.now() - start
      if (this.paintSamples % 60 === 0) {
        const samples = this.paintMs.slice(0, Math.min(this.paintSamples, this.paintMs.length)).sort()
        this.host.dataset.paintCost = JSON.stringify([samples.length, +samples[Math.floor(samples.length * .5)].toFixed(2), +samples[Math.floor(samples.length * .95)].toFixed(2)])
      }
    }
  }

  private title(ctx: Brush, t: number) {
    for (const goal of library.stations) machine(ctx, goal.x * tile, goal.y * tile, goal.style, 0, false, t)
    exitDoor(ctx, library.exit.x * tile, library.exit.y * tile, 0, false)
    const cx = 20.0 * tile, cy = 16.5 * tile
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, 285)
    halo.addColorStop(0, '#f9c58738')
    halo.addColorStop(1, '#e1ad7700')
    ctx.fillStyle = halo
    ctx.fillRect(cx - 285, cy - 285, 570, 570)
    const radarX = 23.25 * tile, radarY = 12.25 * tile
    for (const n of [40, 77, 115, 155, 200]) circle(ctx, radarX, radarY, n, n === 115 ? '#a1e9e26e' : '#8bd0d03d', n === 115 ? 1.8 : 1, n % 2 === 0 ? [2, 6] : [])
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * tau
      line(ctx, '#b9eae477', 1, radarX + Math.cos(a) * 192, radarY + Math.sin(a) * 192,
        radarX + Math.cos(a) * 200, radarY + Math.sin(a) * 200)
    }
    const a = t * .55 - 1
    ctx.beginPath()
    ctx.moveTo(radarX, radarY)
    ctx.arc(radarX, radarY, 196, a, a + .74)
    ctx.closePath()
    ctx.fillStyle = '#7fe0de19'
    ctx.fill()
    line(ctx, '#b5f4df82', 1, radarX, radarY, radarX + Math.cos(a + .74) * 197, radarY + Math.sin(a + .74) * 197)
    character(ctx, radarX, radarY, 'collector', 3, .8, t, false, 0, 1.48)
    character(ctx, 18.85 * tile, 17.75 * tile, 'debtor', 0, 1, t, false, .15, 1.92)
    character(ctx, 22.3 * tile, 19.05 * tile, 'debtor', 1, 2.2, t + 1, false, 0, 1.58)
    character(ctx, 25.4 * tile, 16.7 * tile, 'debtor', 2, 2, t + 2, false, .1, 1.38)
    if (this.quality === 'high' && !this.reduced) {
      for (let n = 0; n < 33; n++) {
        const u = (n / 33 + t * .03) % 1
        oval(ctx, cx - 225 + (n * 887 % 477) + Math.sin(t + n) * 14, cy + 250 - u * 470,
          n % 3 === 0 ? 1.4 : .8, n % 3 === 0 ? 1.4 : .8, '#ffdb9e6b')
      }
    }
  }

  private litFloor(ctx: Brush, path: Path2D, opacity: number, tint: string, nearOrigin?: Point) {
    const x = Math.max(0, -this.x / this.scale)
    const y = Math.max(0, -this.y / this.scale)
    const w = Math.min(this.current.width - x, this.width / this.scale)
    const h = Math.min(this.current.height - y, this.height / this.scale)
    if (w <= 0 || h <= 0) return
    ctx.save()
    ctx.clip(path)
    ctx.globalAlpha = opacity
    ctx.drawImage(this.current, x, y, w, h, x, y, w, h)
    ctx.globalAlpha = 1
    ctx.fillStyle = tint
    ctx.fillRect(x, y, w, h)
    if (nearOrigin && !this.low) {
      const ox = nearOrigin.x * tile, oy = nearOrigin.y * tile
      const falloff = ctx.createRadialGradient(ox, oy, tile * .6, ox, oy, tile * (b.movement.nearFieldTiles + .55))
      falloff.addColorStop(0, '#080d1500')
      falloff.addColorStop(1, '#080d15b8')
      ctx.fillStyle = falloff
      ctx.fillRect(x, y, w, h)
    }
    ctx.restore()
  }

  private hunterFog(ctx: Brush, view: View, visualTick: number) {
    const { solid, width } = this.grid
    if (this.memoryCells !== view.explored) {
      this.memoryCells = view.explored
      this.memoryPath = traceCells(view.explored, width)
      this.memoryBorder = traceCells(view.explored, width, solid)
    }
    ctx.fillStyle = '#0e1923'
    ctx.fill(this.memoryPath)
    ctx.strokeStyle = '#304652'
    ctx.lineWidth = 1.6
    ctx.stroke(this.memoryBorder)

    const key = view.near.join(',')
    if (this.nearKey !== key) {
      this.nearKey = key
      this.nearPath = traceCells(view.near, width)
      this.nearBorder = traceCells(view.near, width, solid)
    }
    this.litFloor(ctx, this.nearPath, .76, '#4096a332', view.own)
    ctx.strokeStyle = '#7298a7'
    ctx.lineWidth = 2.3
    ctx.stroke(this.nearBorder)

    const { sweep } = view
    if (!sweep) return
    const fade = clamp((visualTick - sweep.start - ticks(b.radar.expandSec)) / ticks(b.radar.geometryHoldSec), 0, 1)
    if (fade >= 1) return
    if (this.pulseCells !== sweep.cells) {
      this.pulseCells = sweep.cells
      this.pulsePath = traceCells(sweep.cells, width)
      const reached = new Uint8Array(solid.length).fill(1)
      for (const cell of sweep.cells) reached[cell] = 0
      this.pulseBorder = traceCells(sweep.cells, width, reached)
    }
    this.litFloor(ctx, this.pulsePath, .8 * (1 - fade), `rgba(52,210,230,${.22 * (1 - fade)})`)
    ctx.globalAlpha = 1 - fade
    ctx.strokeStyle = '#5cf2ff4c'
    ctx.lineWidth = 5
    ctx.stroke(this.pulseBorder)
    ctx.strokeStyle = '#a3f5ff'
    ctx.lineWidth = 1.4
    ctx.stroke(this.pulseBorder)
    circle(ctx, sweep.point.x * tile, sweep.point.y * tile, 13, '#b6fcf7a0', 1.4)
    ctx.globalAlpha = 1
  }

  private onScreen(x: number, y: number, margin: number) {
    const sx = x * this.scale + this.x, sy = y * this.scale + this.y
    return sx >= -margin && sy >= -margin && sx <= this.width + margin && sy <= this.height + margin
  }

  private play(ctx: Brush, view: View, t: number, visualTick: number, waypoint: TutorialTarget | null) {
    const { own, goals, exit, tick } = view
    const sweep = view.sweep && visualTick - view.sweep.start < ticks(b.radar.expandSec + b.radar.geometryHoldSec) ? view.sweep : null
    if (own.role === 'collector') {
      this.hunterFog(ctx, view, visualTick)
    } else {
      this.drawVenueCues(ctx, view, t)
    }
    this.drawInteractives(ctx, view, t)
    const pulseRing = this.reduced ? 0.5 : (Math.sin(t * 4.2) + 1) / 2
    for (const goal of goals) {
      if (!this.onScreen(goal.x * tile, goal.y * tile, 72)) continue
      if (own.role === 'collector') {
        ctx.globalAlpha = goal.active ? .7 : .34
        circle(ctx, goal.x * tile, goal.y * tile, 9, '#f5bc77', 1, [3, 5])
        ctx.globalAlpha = 1
      } else {
        if (goal.progress < 1 && own.role === 'debtor' && distance(own, goal) <= b.objectives.interactionRadiusTiles) {
          circle(ctx, goal.x * tile, goal.y * tile, 28 + pulseRing * 7, goal.active ? '#8efce8cc' : '#ffd48acc', 2, [6, 4])
        }
        machine(ctx, goal.x * tile, goal.y * tile, goal.style, goal.progress, goal.active, t, goal.name.toUpperCase(), this.reduced || this.low)
      }
    }
    if (exit && this.onScreen(exit.point.x * tile, exit.point.y * tile, 65)) {
      if (own.role !== 'collector') {
        if (exit.available) {
          circle(ctx, exit.point.x * tile, exit.point.y * tile, 30 + pulseRing * 8, exit.progress >= 1 ? '#7ff7b4e0' : '#ffd88ab8', 2.2, [7, 5])
        }
        exitDoor(ctx, exit.point.x * tile, exit.point.y * tile, exit.progress, this.map.exitName ?? true)
      }
      else circle(ctx, exit.point.x * tile, exit.point.y * tile, 9, exit.available ? '#67e1af90' : '#e5b08258', 1.1, [2, 4])
    }
    if (waypoint && this.onScreen(waypoint.x * tile, waypoint.y * tile, 70)) {
      const wx = waypoint.x * tile, wy = waypoint.y * tile
      circle(ctx, wx, wy, 26 + pulseRing * 12, waypoint.color, 2.2, [5, 4])
    }
    const event = view.venue.scheduled
    if (own.role === 'debtor' && event && !event.warning && this.map.rule?.kind === 'hostel') {
      ctx.fillStyle = '#0b192672'
      ctx.fillRect(-this.x / this.scale, -this.y / this.scale, this.width / this.scale, this.height / this.scale)
    }
    if (own.role === 'debtor' && event && !event.warning && this.map.rule?.kind === 'metro' &&
        this.onScreen(29 * tile, 5 * tile, 850)) {
      ctx.save()
      ctx.globalAlpha = .45
      ctx.setLineDash([30, 12, 8, 12])
      ctx.lineDashOffset = this.reduced ? 0 : -t * 60
      line(ctx, '#ffe1a9', 2.1, tile * 3, tile * 5, tile * 57, tile * 5)
      ctx.restore()
    }
    const parade = view.venue.procession
    if (parade && (own.role !== 'collector' || Math.hypot(own.x - parade.x, own.y - parade.y) < 1.25)) {
      const x = parade.x * tile, y = parade.y * tile
      circle(ctx, x, y, tile * 1.65, '#ffda8e94', 2, [9, 7])
      for (const offset of [-33, 0, 33]) {
        oval(ctx, x + offset, y + 8, 16, 8, '#24122bba')
        round(ctx, x + offset - 13, y - 22, 26, 26, 7, '#aa577c', '#ebad7c')
        oval(ctx, x + offset, y - 20, 11, 7, '#f6bf7a')
      }
    }
    for (const contact of view.contacts) this.contact(ctx, contact, visualTick)
    if (view.npc && this.onScreen(view.npc.x * tile, view.npc.y * tile, 65)) {
      character(ctx, view.npc.x * tile, view.npc.y * tile, 'librarian', 3, 0, t, true)
      textAt(ctx, 'LIBRARIAN', view.npc.x * tile, view.npc.y * tile - 36, '#ebd2a8', '700 8px monospace')
    }
    for (const actor of [...view.actors, own].sort((a, b) => a.y - b.y)) {
      const self = actor.id === own.id
      const x = (self ? this.followed!.x : actor.x) * tile
      const y = (self ? this.followed!.y : actor.y) * tile
      if (!self && !this.onScreen(x, y, 65)) continue
      if (self) {
        // Grounded perspective floor ring beneath the character's feet (never cuts across knees!)
        const color = own.role === 'collector' ? (own.senseUntil > tick ? '#56f5ff' : '#8efceec8') : own.boosted ? '#91f7b4' : own.warned ? '#ff6f8fe8' : '#ffd994b8'
        ctx.save()
        ctx.translate(x, y + 2)
        ctx.scale(1, .42)
        circle(ctx, 0, 0, own.senseUntil > tick ? 26 : 20, color, own.senseUntil > tick ? 3 : 2.2, own.warned ? [5, 5] : [])
        ctx.restore()
        // Subtle live voice emission halo around character when speaking
        if (own.loud > .18 && !this.reduced) {
          ctx.save()
          ctx.translate(x, y + 2)
          ctx.scale(1, .42)
          const pulse = (t * 2.4) % 1
          ctx.globalAlpha = (1 - pulse) * Math.min(.75, own.loud)
          circle(ctx, 0, 0, 22 + pulse * (26 + own.loud * 28), own.role === 'collector' ? '#7efcf2' : '#ffcf7d', 2)
          ctx.restore()
        }
        if (own.warned) textAt(ctx, `${Math.max(0, (own.due - tick) / hz).toFixed(1)}s`, x, y + 24, '#ffd3d4', '800 12px monospace')
      } else if (own.role === 'collector' && actor.role === 'debtor' && distance(own, actor) <= b.movement.tagRadiusTiles) {
        ctx.save()
        ctx.translate(x, y + 2)
        ctx.scale(1, .42)
        circle(ctx, 0, 0, 24, '#e2aaf5f0', 2.6, [5, 3])
        ctx.restore()
      } else if (own.role === 'debtor' && actor.role === 'debtor' && view.legalTargets.some(t => t.id === actor.id)) {
        ctx.save()
        ctx.translate(x, y + 2)
        ctx.scale(1, .42)
        circle(ctx, 0, 0, 23, '#ff8da3e0', 2.2, [4, 4])
        ctx.restore()
      }
      const event = self && view.events.findLast(event => tick - event.tick < hz * .6 &&
        (event.kind === 'tag' || event.kind === 'pass' || event.kind === 'warn' || event.kind === 'decoy'))
      const charge = self && own.charging && own.role === 'debtor' && (goals.some(goal => goal.active &&
        Math.hypot(goal.x - own.x, goal.y - own.y) <= b.objectives.interactionRadiusTiles) ||
        exit?.available && own.loud > 0 && Math.hypot(exit.point.x - own.x, exit.point.y - own.y) <= b.objectives.interactionRadiusTiles)
      const pose: Pose = !self || this.reduced ? undefined :
        view.phase === 'receipt' ? this.roundPose : own.role === 'collector' && sweep ? 'scan' :
          event && event.kind === 'tag' ? own.role === 'ghost' ? 'caught' : 'tag' :
            event && event.kind === 'pass' ? event.message.startsWith('Incoming') ? 'warn' : 'pass' :
              event && event.kind === 'warn' ? 'warn' : event && event.kind === 'decoy' ? 'decoy' : charge ? 'charge' : undefined
      const size = own.role !== 'collector' && this.map.rule?.kind === 'toy' ? 1.05 : 1.17
      // Dash afterimage trail
      if (actor.dashing && !this.reduced) {
        const dx = Math.cos(actor.angle) * 14, dy = Math.sin(actor.angle) * 14
        ctx.save()
        ctx.globalAlpha = .28
        character(ctx, x - dx, y - dy, actor.role, actor.palette, actor.angle, t - .08, true, 0, size * .96, view.mapId, pose)
        ctx.globalAlpha = .14
        character(ctx, x - dx * 2, y - dy * 2, actor.role, actor.palette, actor.angle, t - .15, true, 0, size * .92, view.mapId, pose)
        ctx.restore()
      }
      ctx.save()
      if (actor.hiding) ctx.globalAlpha = .62
      if (actor.slipping && !this.reduced) {
        ctx.translate(x, y)
        ctx.rotate(Math.sin(t * 24) * .26)
        ctx.translate(-x, -y)
      }
      character(ctx, x, y, actor.role, actor.palette, actor.angle, t, actor.moving && !this.reduced, self ? own.loud : 0,
        size, view.mapId, pose)
      ctx.restore()
      if (self && own.hiding) {
        round(ctx, x - 26, y - 78, 52, 13, 4, '#1b2b34e6', '#8debd8')
        textAt(ctx, 'HIDDEN', x, y - 68.5, '#9ff7e4', '700 8px monospace')
      }
      if (actor.emote) {
        const glyph = actor.emote === 'shh' ? 'SHH!' : actor.emote === 'panic' ? 'AACK!' : actor.emote === 'taunt' ? 'HAHA!' : 'WOO!'
        const bg = actor.emote === 'panic' ? '#ff6f8f' : actor.emote === 'taunt' ? '#ffd37c' : actor.emote === 'yay' ? '#86f2b3' : '#8ce4f5'
        const bob = this.reduced ? 0 : Math.sin(t * 10) * 2.5
        round(ctx, x - 22, y - 96 + bob, 44, 18, 9, bg, '#1c1528')
        textAt(ctx, glyph, x, y - 84 + bob, '#1a1224', '800 9px monospace')
      }
      if (actor.bot || !self) {
        const tag = actor.bot ? `${actor.name.toUpperCase()} · BOT` : actor.name.slice(0, 18)
        const tagWidth = tag.length * 5.8 + 6
        round(ctx, x - tagWidth / 2, y - 82, tagWidth, 13, 2, '#251f30dc')
        textAt(ctx, tag, x, y - 72.5, '#f3d9be', '700 8.8px monospace')
      }
      if (charge && own.loud > .2 && !this.reduced && !this.low) {
        // Acoustic energy stream flowing from speaking Debtor toward active charging machine/exit!
        const activeTarget = goals.find(g => g.active && Math.hypot(g.x - own.x, g.y - own.y) <= b.objectives.interactionRadiusTiles) ??
          (exit?.available && Math.hypot(exit.point.x - own.x, exit.point.y - own.y) <= b.objectives.interactionRadiusTiles ? exit.point : null)
        for (let i = 0; i < 5; i++) {
          const rise = (t * 2.2 + i / 5) % 1
          if (activeTarget) {
            const tx = activeTarget.x * tile, ty = activeTarget.y * tile - 14
            const px = x + (tx - x) * rise + Math.sin(rise * Math.PI * 2 + i) * 7
            const py = (y - 22) + (ty - (y - 22)) * rise - Math.sin(rise * Math.PI) * 14
            oval(ctx, px, py, 2.4 * (1 - rise * .35), 2.4 * (1 - rise * .35), i % 2 ? '#ffe694' : '#96f7e8')
          } else {
            oval(ctx, x + 22 * Math.sin(i * 5 + rise * 2.4), y - rise * 45, 1.8, 1.8, '#ffce77')
          }
        }
      }
    }
    // Lightweight ambient floating dust motes / wedding fairy sparkles on Medium/High for Debtor (never reveals hidden actors!)
    if (own.role !== 'collector' && !this.reduced && !this.low) {
      const count = this.quality === 'high' ? 18 : 10
      const moteColor = this.map.rule?.kind === 'orbital' ? '#9cfcf255' : this.map.rule?.kind === 'wedding' ? '#ffe09970' : '#ffd9a055'
      const cx = this.followed!.x * tile, cy = this.followed!.y * tile
      for (let i = 0; i < count; i++) {
        const u = (t * .08 + i / count) % 1
        const mx = cx - 280 + ((i * 197) % 560) + Math.sin(t * 1.1 + i) * 18
        const my = cy + 200 - u * 400
        oval(ctx, mx, my, i % 3 === 0 ? 1.8 : 1.1, i % 3 === 0 ? 1.8 : 1.1, moteColor)
      }
    }
    for (const event of view.events) {
      const age = (tick - event.tick) / hz
      if (age > .95 || !event.at) continue
      const { x, y } = event.at
      if (!this.onScreen(x * tile, y * tile, 70)) continue
      if (event.kind === 'pass' && event.to) {
        const step = this.reduced ? 1 : Math.min(1, age * 2)
        const xx = (x + (event.to.x - x) * step) * tile
        const yy = (y + (event.to.y - y) * step) * tile - Math.sin(step * Math.PI) * 38 - 18
        line(ctx, '#ff8f9ba0', 1.7, x * tile, y * tile - 12, xx, yy)
        round(ctx, xx - 9, yy - 12, 18, 24, 2, '#ffded0', '#89394d')
        textAt(ctx, 'ND', xx, yy + 2, '#853c54', '800 9px monospace')
      }
      if (event.kind === 'tag' || event.kind === 'escape') {
        const color = event.kind === 'tag' ? '#e2aaf5' : '#a6ffce'
        ctx.globalAlpha = 1 - age
        for (let i = 0; i < (this.low ? 6 : 11); i++) {
          const angle = i * tau / 11
          oval(ctx, x * tile + Math.cos(angle) * (7 + age * 58), y * tile - 13 + Math.sin(angle) * (7 + age * 58), 3, 2, color)
        }
        ctx.globalAlpha = 1
      }
    }
    return sweep === view.sweep ? view : { ...view, sweep }
  }

  private contact(ctx: Brush, contact: Contact, tick: number) {
    const age = contactAge(contact, tick)
    if (age >= 1) return
    const { point, kind, radius } = contact
    const x = point.x * tile, y = point.y * tile
    if (!this.onScreen(x, y, (kind === 'bill' || kind === 'exit' ? radius * tile : 28) * this.scale)) return
    const { color, label } = signalStyle[kind]
    ctx.globalAlpha = 1 - age * .8
    if (kind === 'bill' || kind === 'exit') {
      const expanded = this.reduced ? 1 : .22 + .78 * Math.min(1, age * 1.9)
      circle(ctx, x, y, radius * tile * expanded, color, kind === 'bill' ? 2.2 : 1.4, [8, 7])
    } else if (kind === 'echo') {
      circle(ctx, x, y, 14 + (this.reduced ? 0 : age * 8), color, 1, [1, 4])
    }
    drawSignal(ctx, kind, x, y, kind === 'ambient' ? 4 : 7)
    textAt(ctx, label, x, y - 18, color, '800 9px monospace')
    ctx.globalAlpha = 1
  }

  private drawVenueCues(ctx: Brush, view: View, t: number) {
    const pulse = this.reduced ? 0.5 : (Math.sin(t * 3) + 1) / 2
    if (!this.map.rule) {
      // Midnight Library Quiet Zone cue
      const q = this.map.quiet
      const qx = (q.x + q.w / 2) * tile, qy = (q.y + 0.65) * tile
      if (this.onScreen(qx, qy, 140)) {
        round(ctx, qx - 86, qy - 9, 172, 16, 3, '#21182bc8', '#e6a87488')
        textAt(ctx, 'QUIET ZONE · 2× CHARGE & DEBT', qx, qy + 2, '#ffdcb0', '700 8.5px monospace')
      }
      return
    }
    const rule = this.map.rule
    if (rule.kind === 'wedding' && !view.venue.djUntil) {
      const dx = rule.console.x * tile, dy = rule.console.y * tile
      if (this.onScreen(dx, dy, 80)) {
        circle(ctx, dx, dy, 22 + pulse * 6, '#90f2e4a8', 1.8, [4, 4])
        round(ctx, dx - 54, dy - 33, 108, 15, 3, '#182534d9', '#7ef2e288')
        textAt(ctx, 'DJ CONSOLE · 15 ND', dx, dy - 22.5, '#b6fcf4', '700 8.5px monospace')
      }
    } else if (rule.kind === 'orbital') {
      for (const lock of rule.airlocks) {
        const entry = view.venue.exterior ? lock.outside : lock.inside
        const lx = entry.x * tile, ly = entry.y * tile
        if (this.onScreen(lx, ly, 75)) {
          circle(ctx, lx, ly, 18 + pulse * 5, '#86f0e8a0', 1.6, [4, 4])
          round(ctx, lx - 32, ly - 28, 64, 14, 3, '#132230d8', '#7be3dc88')
          textAt(ctx, 'AIRLOCK', lx, ly - 18, '#aef8f2', '700 8.5px monospace')
        }
      }
    } else if (rule.kind === 'toy') {
      for (const pad of rule.pads) {
        const px = pad.x * tile, py = pad.y * tile
        if (this.onScreen(px, py, 50)) {
          circle(ctx, px, py, 14, '#ffb58080', 1.4, [3, 4])
          textAt(ctx, 'SQUEAK', px, py + 20, '#ffcb9aa0', '700 7.5px monospace')
        }
      }
    }
  }

  private drawWaypointArrow(ctx: Brush, view: View, tutorialTarget: TutorialTarget | null, t: number) {
    let target: TutorialTarget | null = tutorialTarget
    if (!target && view.own.role === 'debtor' && view.mode === 'classic') {
      if (view.exit?.available) {
        const name = (this.map.exitName ?? 'SERVICE EXIT').toUpperCase()
        target = {
          x: view.exit.point.x,
          y: view.exit.point.y,
          label: view.exit.progress >= 1 ? `${name} OPEN` : `POWER ${name}`,
          color: '#8cf5b8',
        }
      } else {
        const next = view.goals.filter(g => g.progress < 1)
          .sort((a, d) => distance(view.own, a) - distance(view.own, d))[0]
        if (next) {
          target = { x: next.x, y: next.y, label: next.name.toUpperCase(), color: '#ffd187' }
        }
      }
    }
    if (!target) return
    const sx = target.x * tile * this.scale + this.x
    const sy = target.y * tile * this.scale + this.y
    const padX = this.width < 600 ? 58 : 88
    const padTop = this.width < 600 ? 132 : 112
    const padBottom = this.width < 600 ? 158 : 116
    if (sx >= padX && sx <= this.width - padX && sy >= padTop && sy <= this.height - padBottom) return
    const cx = this.width / 2, cy = this.height * (this.width < 660 ? .47 : .52)
    const ang = Math.atan2(sy - cy, sx - cx)
    const cos = Math.cos(ang), sin = Math.sin(ang)
    const halfW = Math.max(40, this.width / 2 - padX)
    const halfH = Math.max(40, Math.min(cy - padTop, this.height - padBottom - cy))
    const tx = Math.abs(cos) > 1e-4 ? halfW / Math.abs(cos) : Infinity
    const ty = Math.abs(sin) > 1e-4 ? halfH / Math.abs(sin) : Infinity
    const edge = Math.min(tx, ty)
    const bounce = this.reduced ? 0 : Math.sin(t * 5) * 3
    const ax = clamp(cx + cos * (edge - bounce), padX, this.width - padX)
    const ay = clamp(cy + sin * (edge - bounce), padTop, this.height - padBottom)
    const tilesAway = Math.max(1, Math.round(distance(view.own, target)))
    const caption = `${target.label} · ${tilesAway}m`
    const boxW = Math.min(185, caption.length * 6.3 + 22)

    ctx.save()
    ctx.translate(ax, ay)
    // Directional chevron
    ctx.save()
    ctx.rotate(ang)
    ctx.beginPath()
    ctx.moveTo(15, 0)
    ctx.lineTo(4, -7)
    ctx.lineTo(7, 0)
    ctx.lineTo(4, 7)
    ctx.closePath()
    ctx.fillStyle = target.color
    ctx.fill()
    ctx.restore()
    // Label pill offset slightly inward from arrow
    const lx = clamp(-cos * (boxW / 2 + 12), -boxW / 2 - 14, boxW / 2 + 14)
    const ly = clamp(-sin * 20, -18, 18)
    round(ctx, lx - boxW / 2, ly - 10, boxW, 20, 4, '#1b1626eb', target.color)
    textAt(ctx, caption, lx, ly + 3.5, target.color, '700 9.5px monospace')
    ctx.restore()
  }

  private consumeEffects(view: View, dt: number) {
    if (!view.events.length) { this.lastEventId = 0; return }
    const newest = view.events[view.events.length - 1].id
    if (newest < this.lastEventId) this.lastEventId = 0
    for (const ev of view.events) {
      if (ev.id <= this.lastEventId) continue
      const at = ev.at ?? view.own
      const px = at.x * tile, py = at.y * tile
      if (ev.kind === 'dash') {
        this.burst(px, py, view.own.role === 'collector' ? '#7ff2ff' : '#ffd88a', 7, 55)
      } else if (ev.kind === 'slip') {
        this.burst(px, py, '#88e3ff', 12, 85)
        if (!this.reduced) this.shakeAmp = Math.max(this.shakeAmp, 3.2)
      } else if (ev.kind === 'boost') {
        this.burst(px, py, '#93f7b8', 10, 80)
      } else if (ev.kind === 'bell') {
        this.burst(px, py, '#ffcf76', 12, 95)
        if (!this.reduced) this.shakeAmp = Math.max(this.shakeAmp, 2.8)
      } else if (ev.kind === 'distract') {
        const dest = ev.to ?? at
        this.burst(dest.x * tile, dest.y * tile, '#ffb37b', 10, 75)
      } else if (ev.kind === 'sense') {
        this.burst(px, py, '#6df4ff', 14, 105)
      } else if (ev.kind === 'ready' || ev.kind === 'power' || ev.kind === 'escape') {
        this.burst(px, py, '#91f5b4', 18, 115)
        this.burst(px, py, '#ffd984', 10, 90)
        if (!this.reduced) this.shakeAmp = Math.max(this.shakeAmp, 3.5)
      } else if (ev.kind === 'tag') {
        this.burst(px, py, '#ff7d9e', 16, 110)
        if (!this.reduced) this.shakeAmp = Math.max(this.shakeAmp, 4.2)
      }
    }
    this.lastEventId = newest
    // Light footstep puff while running
    if (!this.reduced && !this.low && view.own.moving && Math.random() < dt / 180) {
      if (this.particles.length < 96) {
        this.particles.push({
          x: view.own.x * tile + (Math.random() - .5) * 8,
          y: view.own.y * tile + 4,
          vx: (Math.random() - .5) * 14,
          vy: -8 - Math.random() * 12,
          life: .34, max: .34,
          color: view.own.boosted ? '#9cf7c2' : '#e8d5c0a0', r: 2.2,
        })
      }
    }
  }

  private drawParticles(ctx: Brush, dt: number) {
    if (!this.particles.length) return
    const sec = Math.min(dt / 1000, .05)
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]
      p.life -= sec
      if (p.life <= 0) { this.particles.splice(i, 1); continue }
      p.x += p.vx * sec
      p.y += p.vy * sec
      p.vx *= .94
      p.vy *= .94
      ctx.save()
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1)
      oval(ctx, p.x, p.y, p.r, p.r, p.color)
      ctx.restore()
    }
  }

  private drawInteractives(ctx: Brush, view: View, t: number) {
    const props = this.map.interactives
    if (!props?.length) return
    const hunter = view.own.role === 'collector'
    for (const prop of props) {
      const x = prop.x * tile, y = prop.y * tile
      if (!this.onScreen(x, y, 56)) continue
      if (hunter && distance(view.own, prop) > b.movement.nearFieldTiles + 1.6) continue
      const near = distance(view.own, prop) <= 2.4
      if (prop.kind === 'slip') {
        oval(ctx, x, y, 22, 13, '#72d4f552')
        oval(ctx, x - 5, y - 2, 11, 5, '#b6f0ff66')
        oval(ctx, x + 7, y + 3, 6, 3, '#d6f8ff58')
        if (near) textAt(ctx, 'SLIP', x, y - 16, '#9beeff', '700 8px monospace')
      } else if (prop.kind === 'boost') {
        const shift = this.reduced ? 0 : (t * 28) % 14
        round(ctx, x - 20, y - 12, 40, 24, 6, '#264d4499', '#7ef7b8a8')
        for (const ox of [-10, 0, 10]) {
          const cx = x + ((ox + shift + 15) % 30) - 15
          line(ctx, '#9effc8', 2, cx - 3, y - 5, cx + 3, y, cx - 3, y + 5)
        }
        if (near) textAt(ctx, 'BOOST', x, y - 18, '#9effc8', '700 8px monospace')
      } else if (prop.kind === 'bell') {
        oval(ctx, x, y + 4, 15, 7, '#1b142480')
        round(ctx, x - 11, y - 11, 22, 18, 9, '#f0b95d', '#2b1e33')
        oval(ctx, x, y - 12, 4, 3, '#ffe5a3')
        circle(ctx, x, y - 2, 16 + (this.reduced ? 0 : Math.sin(t * 4) * 2), '#ffcf7655', 1.4, [4, 4])
        if (near) textAt(ctx, prop.label.toUpperCase(), x, y - 20, '#ffd88a', '700 8px monospace')
      } else if (prop.kind === 'hide') {
        round(ctx, x - 21, y - 16, 42, 32, 8, '#1e2c3880', '#84d8d4a0')
        circle(ctx, x, y, 16, '#92eee270', 1.5, [5, 4])
        if (near && !hunter) textAt(ctx, 'HIDE SPOT', x, y - 21, '#9cf5ea', '700 8px monospace')
      }
    }
  }
}
