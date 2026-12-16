import { line, oval, round } from './libraryArt.ts'
import type { Brush } from './libraryArt.ts'
import { paintHead } from './headArt.ts'

export type Pose = 'charge' | 'pass' | 'warn' | 'caught' | 'escape' | 'win' | 'lose' | 'scan' | 'tag' | 'decoy' | undefined

const ink = '#231c32'
const skins = [
  ['#eebe90', '#955e55', '#292137'], ['#d9a47a', '#744654', '#2b273a'],
  ['#c98e65', '#714054', '#73365c'], ['#c48f71', '#703f49', '#312f4a'],
  ['#efba91', '#a0625d', '#4c374d'], ['#a96a54', '#683748', '#292635'],
  ['#d6a178', '#90535b', '#3a2a42'], ['#e8bd9b', '#9c6168', '#43283f'],
]
const bodies = [
  { width: 16, y: -18, collar: '#185a5e' },
  { width: 18, y: -16, collar: '#528f83' },
  { width: 15, y: -17, collar: '#773f62' },
  { width: 15, y: -19, collar: '#aaa0c2' },
  { width: 17, y: -15, collar: '#50623c' },
  { width: 19, y: -17, collar: '#753f3d' },
  { width: 15, y: -18, collar: '#304e72' },
  { width: 21, y: -20, collar: '#a44c55' },
]

function volume(ctx: Brush, top: number, height: number, lit: string, mid: string, shadow: string) {
  const shade = ctx.createLinearGradient(-14, top, 14, top + height)
  shade.addColorStop(0, lit)
  shade.addColorStop(.42, mid)
  shade.addColorStop(1, shadow)
  return shade
}

function fillShade(ctx: Brush, gradient: CanvasGradient, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, radius)
  ctx.fillStyle = gradient
  ctx.fill()
  ctx.strokeStyle = ink
  ctx.lineWidth = 1.4
  ctx.stroke()
}

export function debtorArt(ctx: Brush, slot: number, colors: string[], face: number, back: boolean,
  t: number, step: number, lift: number, loud: number, ghost: boolean, side: boolean, pose: Pose) {
  const [light, shadow, mid] = colors
  const [skin, cheek, hair] = skins[slot]
  const { width, y: rest, collar } = bodies[slot]
  const y = rest - 8 + (pose === 'warn' || pose === 'caught' || pose === 'lose' ? 2 : 0)
  const stride = side ? 7 : 3.6
  const reach = pose === 'charge' || pose === 'pass' || pose === 'decoy' ? -8 : pose === 'win' || pose === 'escape' ? -14 : 0
  if (ghost) {
    for (let i = 0; i < 4; i++) oval(ctx, -step * (i + 3) * 4, -4 + i * 3, 13 - i * 2, 6, `rgba(144,245,219,${.18 - i * .04})`)
    ctx.globalAlpha = .83
  } else {
    for (const dir of [-1, 1]) {
      const hip = dir * (side ? 4 : 6), travel = dir * step
      const foot = hip + (side ? travel * stride : travel * 2)
      const footY = -2 + (side ? 0 : travel * stride) - Math.max(0, lift * dir) * 3
      line(ctx, ink, 9, hip, y + 13, hip + travel * stride * .42, -9, foot, footY)
      line(ctx, dir === -1 ? '#5b4b60' : '#6d5b70', 6.5, hip, y + 12, hip + travel * stride * .42, -9, foot, footY - 1)
      round(ctx, foot - 4, footY - 3, side ? 10 : 8, 6, 2, '#423447', ink)
      line(ctx, '#b9988594', 1, foot - 1, footY - 1, foot + 3, footY - 1)
    }
  }
  if (slot === 0) {
    round(ctx, -22 + step, y + 10, 13, 13, 3, '#327d75', ink)
    line(ctx, '#8ab2a1', 1, -21 + step, y + 15, -12 + step, y + 14)
    round(ctx, -19 + step, y + 15, 3, 4, 1, '#f3cb77', ink)
  }
  if (slot === 1) round(ctx, -20, y + 3, 13, 15, 6, '#4b687a', ink)
  if (slot === 5) round(ctx, 10, y + 8, 12, 9, 2, '#e6a45b', ink)
  if (slot === 7) {
    ctx.beginPath()
    ctx.moveTo(-13, y - 2)
    ctx.quadraticCurveTo(-21, y + 5, -23 - step * 3, y + 18)
    ctx.quadraticCurveTo(0, y + 13, 22 + step * 2, y + 17)
    ctx.lineTo(13, y - 4)
    ctx.closePath()
    ctx.fillStyle = '#6f3a5d'; ctx.fill()
    ctx.lineWidth = 1.4; ctx.strokeStyle = ink; ctx.stroke()
  }
  fillShade(ctx, volume(ctx, y, 16, ghost ? '#e7fff6' : light, ghost ? '#83b8b0' : mid, ghost ? '#4e7182' : shadow),
    -width * (side ? .6 : .72), y, width * (side ? 1.2 : 1.44), 19, 6)
  for (const dir of [-1, 1]) {
    const shoulder = dir * width * (side ? .48 : .65)
    const swing = step * dir * 3
    const handX = shoulder + (reach && dir === 1 ? 6 : swing * (side ? 1 : .3))
    const handY = y + 15 - swing + (dir === 1 ? reach : 0)
    line(ctx, ink, 8, shoulder, y + 4, shoulder + dir, handY - 3, handX, handY)
    line(ctx, ghost ? '#83b8b0' : (dir === -1 ? shadow : mid), 5.7, shoulder, y + 4, shoulder + dir, handY - 3, handX, handY)
    oval(ctx, handX, handY + 1, 2.8, 2.8, ghost ? '#dafff0' : skin)
  }
  if (!back) {
    line(ctx, '#ffe2af72', .9, -7, y + 7, -5, y + 15, -9, y + 16)
    line(ctx, '#2f1e386e', 1, 6, y + 8, 7, y + 16, 10, y + 15)
  }
  if (pose === 'pass' && !ghost) {
    round(ctx, width * .65 + 2, y + 3, 8, 10, 1, '#f7dbb0', '#a3636b')
    line(ctx, '#9b5961', .7, width * .65 + 4, y + 7, width * .65 + 8, y + 7)
  }
  if (slot === 0 || slot === 4) line(ctx, collar, 2.4, -8, y + 3, 7, y + 13)
  else line(ctx, collar, 2.5, -6, y + 2, 0, y + 9, 6, y + 2)
  if (slot === 6 || slot === 3) round(ctx, 4, y + 7, 5, 6, 1, '#ede2c7', collar)
  if (!back && !ghost) round(ctx, face * .36 - 3, y - 6, 6, 8, 2, skin, cheek)
  ctx.translate(face * .36, y - 9)
  if (!back && !ghost && paintHead(ctx, slot, side, t, loud)) return
  const radius = slot === 1 ? 14 : 12
  if (slot === 0 || slot === 3 || slot === 6) {
    oval(ctx, -8, 2, 8, 14, hair)
    oval(ctx, 8, 2, 7, 13, hair)
  }
  if (slot === 7 || slot === 1) fillShade(ctx, volume(ctx, -12, 24, light, mid, shadow), -17, -13, 34, 30, 13)
  else oval(ctx, 0, -2, radius + 2, 13, hair)
  if (back && !ghost) {
    fillShade(ctx, volume(ctx, -11, 24, '#63556d', hair, ink), -radius, -10, radius * 2, 24, 10)
    line(ctx, '#af838166', 1.4, -8, -6, -3, -10, 5, -8, 8, -4)
    for (const xx of [-6, 1, 7]) line(ctx, '#9b698468', .8, xx, -5, xx + 1, 4, xx - 1, 9)
  } else {
    oval(ctx, -radius, 5, 3, 3.8, cheek)
    oval(ctx, radius, 5, 3, 3.8, cheek)
    fillShade(ctx, volume(ctx, -8, 22, ghost ? '#e7fded' : '#f1c9a8', ghost ? '#bdded4' : skin, ghost ? '#6197a3' : cheek),
      -radius, -8, radius * 2, 23, 9)
    const blink = t % 5.1 > 4.93
    for (const side of [-1, 1]) {
      const x = face * .33 + side * 4.6
      const eyeY = slot === 1 ? 4 : slot === 2 ? 3 : 3.5
      oval(ctx, x, eyeY, 2.1, blink ? .45 : slot === 1 ? 1.45 : 2.65, ink)
      if (!blink && slot !== 1) oval(ctx, x - .5, eyeY - .85, .55, .65, '#fff0d9')
      line(ctx, hair, 1.05, x - 2, eyeY - 4 + side * (slot === 2 ? 1 : 0), x + 2, eyeY - 4)
    }
    oval(ctx, face * .43, 9.5, 1.6 + loud * 1.6, .65 + loud * 2.7, '#783b51')
    if (slot === 3 || slot === 6) {
      round(ctx, -10 + face * .3, -.2, 8, 7, 2, '#c5fbf02a', '#44394c')
      round(ctx, 2 + face * .3, -.2, 8, 7, 2, '#c5fbf02a', '#44394c')
      line(ctx, '#44394c', 1, -2 + face * .3, 3, 2 + face * .3, 3)
    }
    if (slot !== 7 && slot !== 1) {
      ctx.beginPath()
      ctx.moveTo(-radius - 1, 2)
      ctx.quadraticCurveTo(-15, -15, 1, -14)
      ctx.quadraticCurveTo(15, -12, radius + 1, 1)
      ctx.quadraticCurveTo(10, -3, 6, -5)
      ctx.quadraticCurveTo(-2, 1, -6, -3)
      ctx.lineTo(-radius - 1, 2)
      ctx.fillStyle = hair; ctx.fill()
      line(ctx, '#9976898b', 1, -10, -5, -8, -9, 0, -11)
    }
  }
  if (slot === 2) {
    line(ctx, '#ee8c96', 3.5, -10, -12, 1, -15, 10, -10)
    oval(ctx, -11, 7, 2.2, 2.2, '#f0ca72')
  }
  if (slot === 3) { oval(ctx, -10, -13, 6, 5, hair); oval(ctx, -11, -14, 4, 2.5, '#574b64') }
  if (slot === 4) {
    line(ctx, '#c1d68d', 2.5, -13, 1, -12, -9, -6, -14, 6, -14, 13, -8, 14, 1)
    for (const side of [-1, 1]) round(ctx, side * 13 - 2, -1, 5, 9, 2, '#829a5d', ink)
  }
  if (slot === 5) {
    round(ctx, -14, -13, 28, 10, 4, '#d78653', ink)
    round(ctx, -7, -10, 13, 5, 2, '#eeb878')
    line(ctx, '#9e594f', 2, -15, -4, 16, -4)
  }
  if (slot === 1) oval(ctx, 4, -15, 5, 3, '#86c9aa')
  if (slot === 7) line(ctx, '#d79b8a', 1.4, -14, -4, -11, -10, 0, -13, 11, -9, 15, -3)
}

const uniforms = {
  midnight_library: { armor: '#2d2d55', light: '#7776a2', accent: '#f7c57d', shape: 'librarian' },
  hostel_block_c: { armor: '#395963', light: '#94aa9b', accent: '#e8cb83', shape: 'cap' },
  night_metro: { armor: '#364568', light: '#94aec1', accent: '#ffa469', shape: 'visor' },
  endless_wedding: { armor: '#672f60', light: '#bd78a3', accent: '#ffd590', shape: 'headset' },
  orbital_quiet: { armor: '#4a7081', light: '#a1ced1', accent: '#70fce3', shape: 'engine' },
  toy_room: { armor: '#af655c', light: '#e3aa71', accent: '#dce9a1', shape: 'windup' },
}
type UniformKey = keyof typeof uniforms

export function uniformCollector(ctx: Brush, key: string, t: number, step: number, lift: number, pose: Pose, back: boolean, side: boolean) {
  const { shape, armor, light, accent } = uniforms[key as UniformKey] ?? uniforms.midnight_library
  const robot = shape === 'engine' || shape === 'windup'
  const coat = shape === 'librarian' || shape === 'headset'
  const width = shape === 'windup' ? 23 : robot ? 18 : side ? 13 : 16
  const raised = pose === 'scan' || pose === 'tag' || pose === 'win'
  for (const dir of [-1, 1]) {
    const hip = dir * (side ? 6 : 9)
    const footX = hip + (side ? step * dir * 8 : step * dir * 2)
    const footY = (side ? 0 : step * dir * 4) - Math.max(0, lift * dir) * 3
    line(ctx, ink, 12, hip, -16, hip + step * dir * 2, -9, footX, footY - 3)
    line(ctx, armor, 8, hip, -15, hip + step * dir * 2, -9, footX, footY - 3)
    fillShade(ctx, volume(ctx, footY - 6, 8, light, armor, '#231d36'), footX - 4, footY - 6, 10, 7, 2)
  }
  if (coat) {
    ctx.beginPath()
    ctx.moveTo(-width, -31); ctx.quadraticCurveTo(-23, -20, -20 - step * 3, -2)
    ctx.quadraticCurveTo(-7, 0, 1, -5); ctx.quadraticCurveTo(12, 1, 21 + step * 2, -4)
    ctx.lineTo(width, -31); ctx.closePath()
    ctx.fillStyle = volume(ctx, -30, 29, light, armor, '#211c37'); ctx.fill()
    ctx.lineWidth = 1.5; ctx.strokeStyle = ink; ctx.stroke()
    line(ctx, accent, 1.2, -width, -29, -19 - step * 3, -5, -12, -4)
    line(ctx, accent, 1.1, width, -28, 19 + step * 2, -7)
  }
  fillShade(ctx, volume(ctx, -35, 28, light, armor, '#24243c'), -width, -34, width * 2, 23, robot ? 10 : 5)
  if (back) {
    line(ctx, light, 1.1, 0, -31, 1, -16)
    round(ctx, -6, -29, 12, 8, 2, '#394354', accent)
  } else if (coat || !robot) {
    line(ctx, accent, 1.2, -11, -31, -5, -23, -9, -18)
    line(ctx, accent, 1.2, 11, -31, 5, -23, 9, -18)
    round(ctx, -3, -30, 6, 10, 1, '#f6dec9', armor)
    for (const dy of [-21, -17]) oval(ctx, 1, dy, 1.2, 1.2, accent)
  } else {
    round(ctx, -9, -26, 18, 8, 2, '#203044', light)
    for (const dx of [-5, 0, 5]) oval(ctx, dx, -22, 1.3, 1.4, accent)
  }
  if (shape === 'visor') line(ctx, accent, 2, -9, -24, 5, -15)
  if (shape === 'engine') {
    round(ctx, -width - 4, -36, 13, 20, 5, '#55637c', '#252634')
    round(ctx, width - 7, -36, 12, 18, 5, '#7891a1', '#252634')
  }
  for (const dir of [-1, 1]) {
    const x = dir * width
    const y = raised && dir === 1 ? -41 : -17 - step * dir * 4
    line(ctx, ink, 12, x, -30, x + dir * 4, y)
    line(ctx, dir === -1 ? armor : light, 8, x, -30, x + dir * 4, y)
    line(ctx, accent, 1.2, x + dir * 2, y - 1, x + dir * 6, y + 1)
    oval(ctx, x + dir * 4, y + (raised && dir === 1 ? -3 : 3), 3.7, 3.2, robot ? accent : '#eed4b5')
  }
  const cx = side ? 5 : 0, cy = -45
  if (shape === 'librarian') {
    fillShade(ctx, volume(ctx, -59, 27, '#ffdfa2', '#b5804d', '#593a45'), cx - 15, cy - 13, 30, 26, 8)
    oval(ctx, cx, cy, 11.2, 10.5, '#41313d')
    round(ctx, cx - 17, cy - 6, 5, 11, 2, '#b77c50', ink)
    line(ctx, '#eec084', 1.6, cx - 7, cy - 12, cx - 11, cy - 20, cx - 16, cy - 23)
    oval(ctx, cx - 16, cy - 23, 2, 2, '#ffda8b')
  } else if (shape === 'headset') {
    fillShade(ctx, volume(ctx, -58, 24, '#f4baac', armor, '#372440'), cx - 15, cy - 11, 30, 22, 8)
    for (const dir of [-1, 1]) {
      fillShade(ctx, volume(ctx, -55, 14, '#f3d3a4', '#ae7a84', '#633f5d'), cx + dir * 15 - 4, cy - 6, 8, 15, 3)
      line(ctx, '#ffd19d', 1.4, cx + dir * 18, cy - 8, cx + dir * 12, cy - 16, cx, cy - 17)
    }
  } else if (shape === 'engine' || shape === 'windup') {
    const w = shape === 'engine' ? 17 : 19
    fillShade(ctx, volume(ctx, -58, 24, light, armor, '#2d2c43'), cx - w, cy - 12, w * 2, 24, 10)
    round(ctx, cx - w + 4, cy - 7, (w - 4) * 2, 14, 4, '#283345', accent)
    if (shape === 'engine') {
      round(ctx, cx - 7, cy - 17, 14, 7, 2, '#829cac', ink)
      line(ctx, accent, 1.6, cx - 3, cy - 15, cx + 3, cy - 15)
    } else {
      line(ctx, '#dcb98e', 3, cx + 17, cy + 8, cx + 23, cy + 7, cx + 25, cy - 1)
      oval(ctx, cx + 25, cy - 3, 6, 4, '#ae794f'); oval(ctx, cx + 25, cy - 3, 3.5, 1.6, '#423349')
    }
  } else {
    fillShade(ctx, volume(ctx, -58, 24, light, armor, '#252942'), cx - 14, cy - 11, 28, 23, shape === 'cap' ? 7 : 4)
    if (shape === 'cap') {
      round(ctx, cx - 16, cy - 15, 31, 8, 4, '#6c8b90', ink)
      round(ctx, cx - 16, cy - 9, 31, 4, 2, accent, ink)
    } else {
      round(ctx, cx - 14, cy - 14, 28, 4, 2, '#dabab1', ink)
      round(ctx, cx - 12, cy - 6, 24, 11, 3, '#273751', accent)
    }
  }
  if (back) {
    for (const yy of [cy - 4, cy, cy + 4]) line(ctx, '#24283cdb', 1.8, cx - 6, yy, cx + 6, yy)
    return
  }
  oval(ctx, cx, cy + 1, 8.5, 8, '#142737')
  oval(ctx, cx, cy + 1, 7.4, 7.1, '#3d7580')
  oval(ctx, cx, cy + 1, 5.1, 4.8, '#254454')
  line(ctx, '#6fa8ac92', .65, cx - 7, cy + 1, cx + 7, cy + 1)
  line(ctx, '#6fa8ac92', .65, cx, cy - 6, cx, cy + 7)
  const angle = t * (raised ? 9 : 3.1)
  line(ctx, '#aef9e5', raised ? 1.7 : 1.1, cx, cy + 1, cx + Math.cos(angle) * 7, cy + 1 + Math.sin(angle) * 7)
  oval(ctx, cx, cy + 1, 1.4, 1.4, '#deffdc')
}
