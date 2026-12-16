import { debtorArt, uniformCollector } from './castArt.ts'
import type { Pose } from './castArt.ts'
import { oval, line, round, textAt } from './libraryArt.ts'
import type { Brush } from './libraryArt.ts'

export const palettes = [
  ['#ffd67c','#c77b4f','#f5aa64'], ['#95ddd0','#4c8f8c','#81c8b0'], ['#f6a8ac','#ad657e','#df819e'],
  ['#aaaef5','#6467a1','#9399da'], ['#c9dc8c','#839456','#adbb70'], ['#f5b191','#a8685a','#df8262'],
  ['#9ecdF4','#537b9e','#79aed6'], ['#f99b85','#a35254','#ed7a70'],
]
export type Silhouette = 'debtor' | 'collector' | 'ghost' | 'librarian'
export function character(ctx: Brush, x: number, y: number, role: Silhouette, palette: number, angle: number, t: number, moving: boolean, loud = 0, size = 1, mapId = 'midnight_library', pose?: Pose) {
  const pace = moving ? Math.sin(t * 13) : 0
  const lift = moving ? Math.cos(t * 13) : 0
  const hover = Math.sin(t * (role === 'ghost' ? 4 : 3) + palette) * (role === 'ghost' ? 2.6 : .6)
  const offset = hover - Math.abs(pace) * .9 - (role === 'ghost' ? 8 : 0)
  const direction = Math.abs(Math.cos(angle)) > .26 && Math.cos(angle) < 0 ? -1 : 1
  const side = Math.abs(Math.sin(angle)) <= .55
  const face = Math.abs(Math.cos(angle)) * 4
  const back = Math.sin(angle) < -.55
  const collector = role === 'collector'
  const ghost = role === 'ghost'
  const slot = palette % palettes.length
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size, size)
  if (!ghost) {
    oval(ctx, 4, 2, collector ? 22 : 18, collector ? 8.5 : 7, '#120d1d75')
    oval(ctx, 0, 1.5, collector ? 15 : 12.5, 4.5, '#0f0a19c4')
  }
  ctx.translate(0, offset)
  ctx.scale(direction, 1)
  ctx.lineWidth = 2.2
  if (collector) {
    uniformCollector(ctx, mapId, t, pace, lift, pose, back, side, loud)
  } else if (role === 'librarian') {
    round(ctx, -9, -20, 18, 19, 7, '#79757f', '#252338')
    round(ctx, -9, -30, 18, 17, 8, '#c7b6a9', '#353044')
    oval(ctx, -5, -24, 4, 3, '#45415a')
    oval(ctx, 5, -24, 4, 3, '#45415a')
    line(ctx, '#45415a', 1, -2, -25, 2, -25)
    round(ctx, -3, -15, 7, 12, 1, '#e6c188', '#634655')
  } else {
    debtorArt(ctx, slot, palettes[slot], face, back, t, pace, lift, loud, ghost, side, pose)
  }
  ctx.restore()
}

const equipment: Readonly<Record<string, { housing: string; trim: string; feature: 'tank' | 'panel' | 'drum' | 'keys' | 'arch' }>> = {
  geyser: { housing: '#596d75', trim: '#bad3ca', feature: 'tank' },
  cooler: { housing: '#548996', trim: '#9fe5db', feature: 'tank' },
  mess: { housing: '#7c5949', trim: '#e8ba72', feature: 'drum' },
  tickets: { housing: '#3d586a', trim: '#fdad62', feature: 'arch' },
  vending: { housing: '#4f6583', trim: '#e6918e', feature: 'panel' },
  dispatch: { housing: '#55637a', trim: '#acd5d8', feature: 'panel' },
  dhol: { housing: '#9f5662', trim: '#ffcf87', feature: 'drum' },
  generator: { housing: '#67556b', trim: '#d9b870', feature: 'tank' },
  chandelier: { housing: '#915a78', trim: '#ffc17c', feature: 'arch' },
  oxygen: { housing: '#608893', trim: '#9defd4', feature: 'tank' },
  coolant: { housing: '#4b6c99', trim: '#9ce1f3', feature: 'tank' },
  comms: { housing: '#5e7691', trim: '#c1ded4', feature: 'arch' },
  music: { housing: '#8f5180', trim: '#edbd85', feature: 'drum' },
  depot: { housing: '#b16865', trim: '#eac68d', feature: 'arch' },
  piano: { housing: '#675184', trim: '#f4dac1', feature: 'keys' },
}

function venueMachine(ctx: Brush, item: typeof equipment[string], color: string) {
  const { housing, trim, feature } = item
  round(ctx, -17, -23, 34, 27, 5, housing, '#201b33')
  line(ctx, trim, 1.3, -13, -20, 12, -20)
  if (feature === 'tank') {
    for (const x of [-10, 4]) {
      round(ctx, x, -29, 8, 25, 4, trim, housing)
      line(ctx, '#fff2d9a8', 1.3, x + 2, -25, x + 2, -9)
    }
  } else if (feature === 'drum') {
    oval(ctx, 0, -21, 16, 8, '#352e46')
    oval(ctx, 0, -23, 14, 6, trim)
    line(ctx, trim, 1.1, -12, -14, -7, -3, 0, -13, 7, -3, 12, -14)
  } else if (feature === 'arch') {
    round(ctx, -13, -30, 26, 22, 3, trim, housing)
    round(ctx, -8, -25, 16, 15, 2, '#292943')
    line(ctx, color, 1.5, -6, -15, -2, -21, 2, -17, 6, -23)
  } else {
    round(ctx, -14, -18, 28, 14, 2, '#27263e')
    for (let i = 0; i < 5; i++) round(ctx, i * 5.2 - 12, feature === 'keys' ? -17 : -15, 4, feature === 'keys' ? 12 : 8, 1, i % 2 ? trim : '#ece4ce')
  }
  round(ctx, -11, 0, 22, 3, 1, color)
}

export function machine(ctx: Brush, x: number, y: number, style: string, progress: number, active: boolean, t: number, label?: string, reduceMotion = false) {
  ctx.save()
  ctx.translate(x, y)
  const complete = progress >= 1
  const color = complete ? '#91e4af' : active ? '#ffd382' : '#dcb187'
  const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, 40)
  aura.addColorStop(0, complete ? '#a9f7ac7a' : '#eeb27175')
  aura.addColorStop(1, '#dc925700')
  ctx.fillStyle = aura
  ctx.fillRect(-40, -40, 80, 80)
  ctx.lineWidth = 2
  oval(ctx, 0, 2, 15, 5, '#211824')
  if (equipment[style]) venueMachine(ctx, equipment[style], color)
  else {
    round(ctx, -14, -20, 28, 21, 4, style === 'returns' ? '#637877' : '#8c6870', '#292137')
    round(ctx, -15, -24, 30, 13, 4, style === 'catalogue' ? '#ba8868' : '#dbb38b', '#33273a')
    round(ctx, style === 'copy' ? -9 : -5, -21, 13, 6, 2, '#423c50')
    round(ctx, style === 'copy' ? -6 : -2, -20, 8, 3, 1, color)
    round(ctx, -10, -8, 20, 4, 1, '#363042')
  }
  if (active && !reduceMotion) {
    for (let i = 0; i < 5; i++) {
      const u = (t * 1.5 + i / 5) % 1
      oval(ctx, Math.sin(i * 7 + u * 4) * (7 + u * 14), -26 - u * 23, 1.3 * (1 - u / 2), 1.3, color)
    }
  }
  if (label) {
    round(ctx, -26, 12, 52, 5, 2, '#211b31')
    if (progress > 0) round(ctx, -25, 13, progress * 50, 3, 1, color)
    const labelW = Math.max(63, label.length * 5.8)
    round(ctx, -labelW / 2, 24, labelW, 13, 2, '#221a2ae8')
    textAt(ctx, label, 0, 33, color, '700 8.5px monospace')
  }
  ctx.restore()
}

export function exitDoor(ctx: Brush, x: number, y: number, progress: number, label: boolean | string = true) {
  ctx.save()
  ctx.translate(x, y)
  const open = progress >= 1
  const color = open ? '#92efb8' : '#e2a583'
  round(ctx, -22, 2, 44, 10, 2, '#2a263b')
  round(ctx, -18, -30, 36, 33, 4, '#543a4b', '#252031')
  round(ctx, -14, -27, 28, 25, 2, open ? '#365e5a' : '#826171', color)
  if (open) {
    const gradient = ctx.createLinearGradient(0, -20, 0, 38)
    gradient.addColorStop(0, '#baf5b0ae')
    gradient.addColorStop(1, '#baf5b000')
    ctx.beginPath()
    ctx.moveTo(-10, -19)
    ctx.lineTo(10, -19)
    ctx.lineTo(34, 36)
    ctx.lineTo(-35, 36)
    ctx.closePath()
    ctx.fillStyle = gradient
    ctx.fill()
  } else {
    line(ctx, '#b18b87', 1, 0, -24, 0, -5)
    oval(ctx, -4, -12, 1.3, 1.3, color)
    oval(ctx, 4, -12, 1.3, 1.3, color)
  }
  if (label) {
    round(ctx, -30, -44, 60, 11, 2, '#281d2c')
    textAt(ctx, open ? 'EXIT OPEN' : typeof label === 'string' ? label.toUpperCase() : 'SERVICE EXIT', 0, -36, color, '700 8px monospace')
    if (progress > 0 && !open) round(ctx, -19, 10, progress * 38, 3, 1, '#ffd382')
  }
  ctx.restore()
}
