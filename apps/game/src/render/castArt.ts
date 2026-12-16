import { line, oval, round } from './libraryArt.ts'
import type { Brush } from './libraryArt.ts'
import { paintHead } from './headArt.ts'

export type Pose = 'charge' | 'pass' | 'warn' | 'caught' | 'escape' | 'win' | 'lose' | 'scan' | 'tag' | 'decoy' | undefined

const ink = '#1c1528'

interface OutfitSpec {
  lit: string; mid: string; shadow: string
  shirt: string; pants: string; boots: string; trim: string
  hair: string; hairHi: string; skin: string; cheek: string
  width: number
}

const outfits: readonly OutfitSpec[] = [
  // 0: Nima (Overnight Courier — exact title-screen mustard jacket + teal satchel)
  { lit: '#f2bd57', mid: '#d1872e', shadow: '#854c1a', shirt: '#f4e6d0', pants: '#2c3147', boots: '#3d2a33', trim: '#297a76', hair: '#272038', hairHi: '#5a4a73', skin: '#e6b286', cheek: '#995e54', width: 17 },
  // 1: Tavi (Sleepy Student — oversized sage-mint hoodie + backpack)
  { lit: '#96cfc2', mid: '#629c91', shadow: '#386363', shirt: '#e6f0e6', pants: '#34364a', boots: '#48485c', trim: '#dcebe2', hair: '#242133', hairHi: '#4a4763', skin: '#d8a278', cheek: '#784654', width: 18 },
  // 2: Zoya (Reckless Rebel — crimson-berry varsity/biker jacket)
  { lit: '#e0667d', mid: '#ad3752', shadow: '#611c34', shirt: '#332b3d', pants: '#2f3245', boots: '#2d2330', trim: '#f2c179', hair: '#6e2e47', hairHi: '#a64e6a', skin: '#c98e65', cheek: '#714054', width: 16 },
  // 3: Ira (Silent Archivist — tailored lavender knit cardigan + ivory blouse)
  { lit: '#ad9ad6', mid: '#7965a8', shadow: '#45356b', shirt: '#f5ece0', pants: '#2b2842', boots: '#382a38', trim: '#e6c17e', hair: '#2e2952', hairHi: '#5c528f', skin: '#c99374', cheek: '#703f49', width: 16 },
  // 4: Pip (Headphone Kid — lime-olive street windbreaker + headphones)
  { lit: '#c2db6b', mid: '#88a33e', shadow: '#4f6624', shirt: '#f2ead3', pants: '#2f3845', boots: '#3f4738', trim: '#d7f274', hair: '#54352d', hairHi: '#8c5c43', skin: '#eab68c', cheek: '#9e5f5a', width: 17 },
  // 5: Dev (Midnight Technician — terracotta work vest + tool belt)
  { lit: '#eb965c', mid: '#bf6036', shadow: '#703320', shirt: '#4c5c6b', pants: '#2f3542', boots: '#3b2b27', trim: '#f0c471', hair: '#24202e', hairHi: '#4f455e', skin: '#a86952', cheek: '#633544', width: 18 },
  // 6: Meera (Anxious Intern — sky-slate blazer + crisp collar + clipboard)
  { lit: '#8cc0e3', mid: '#5685b0', shadow: '#2f4e73', shirt: '#f5f0e8', pants: '#2d3247', boots: '#362e3d', trim: '#e8d7b7', hair: '#2c233b', hairHi: '#5e4c73', skin: '#d8a37a', cheek: '#8c525a', width: 16 },
  // 7: Rook (Midnight Wanderer — embroidered terracotta-coral traveler cloak)
  { lit: '#db786b', mid: '#a84746', shadow: '#612633', shirt: '#382738', pants: '#292436', boots: '#3d2830', trim: '#f2c87e', hair: '#45283d', hairHi: '#784863', skin: '#e4b896', cheek: '#9c6168', width: 20 },
]

function volume(ctx: Brush, x0: number, top: number, x1: number, height: number, lit: string, mid: string, shadow: string) {
  const shade = ctx.createLinearGradient(x0, top, x1, top + height)
  shade.addColorStop(0, lit)
  shade.addColorStop(.45, mid)
  shade.addColorStop(1, shadow)
  return shade
}

function fillShape(ctx: Brush, gradient: CanvasGradient | string, x: number, y: number, w: number, h: number, radius: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, Math.min(radius, w / 2, h / 2))
  ctx.fillStyle = gradient
  ctx.fill()
  ctx.strokeStyle = ink
  ctx.lineWidth = 1.4
  ctx.stroke()
}

function drawSpeechWaves(ctx: Brush, x: number, y: number, loud: number, t: number, color: string) {
  if (loud <= .18) return
  ctx.save()
  for (let i = 0; i < 3; i++) {
    const phase = (t * 4.2 + i * .33) % 1
    const r = 6 + phase * (10 + loud * 12)
    ctx.beginPath()
    ctx.arc(x, y, r, -.65, .65)
    ctx.strokeStyle = color
    ctx.globalAlpha = (1 - phase) * Math.min(.85, loud * .9)
    ctx.lineWidth = 1.6
    ctx.stroke()
  }
  ctx.restore()
}

function drawBackHead(ctx: Brush, slot: number, spec: OutfitSpec, ghost: boolean) {
  const hairLit = ghost ? '#dffef3' : spec.hairHi
  const hairMid = ghost ? '#7cbdb5' : spec.hair
  const hairDark = ghost ? '#3e6d78' : ink
  if (slot === 1) {
    // Tavi: draped mint hoodie hood
    fillShape(ctx, volume(ctx, -15, -24, 15, 28, spec.lit, spec.mid, spec.shadow), -15, -23, 30, 27, 13)
    line(ctx, '#ffffff45', 1.3, -9, -19, 0, -21, 9, -18)
    line(ctx, spec.shadow, 1.3, -12, -2, 0, 2, 12, -2)
    return
  }
  if (slot === 7) {
    // Rook: embroidered traveler hood with gold border
    fillShape(ctx, volume(ctx, -16, -24, 16, 28, spec.lit, spec.mid, spec.shadow), -16, -23, 32, 28, 13)
    line(ctx, spec.trim, 1.8, -13, 2, 0, 5, 13, 2)
    line(ctx, '#ffffff35', 1.2, -9, -18, 0, -20, 9, -18)
    return
  }
  if (slot === 5) {
    // Dev: dark curls + burnt-orange flat cap
    fillShape(ctx, volume(ctx, -13, -18, 13, 20, hairLit, hairMid, hairDark), -13, -16, 26, 20, 10)
    fillShape(ctx, volume(ctx, -15, -24, 15, 14, '#f0a665', '#c96f3a', '#783c24'), -15, -23, 30, 13, 6)
    line(ctx, '#f7d29488', 1.3, -10, -20, 8, -20)
    return
  }
  // Base back hair volume
  fillShape(ctx, volume(ctx, -14, -24, 14, 27, hairLit, hairMid, hairDark), -14, -22, 28, 25, 12)
  // Layered hair tufts & rim shine
  line(ctx, '#ffffff36', 1.4, -9, -17, -2, -20, 6, -18, 10, -14)
  for (const dx of [-8, -2, 5, 10]) line(ctx, '#19122466', 1.1, dx, -11, dx + (dx < 0 ? -1.5 : 1.5), 1)
  if (slot === 2) {
    // Zoya: coral headband & trailing ribbon
    line(ctx, '#ee747c', 3.4, -13, -12, 0, -15, 13, -12)
    line(ctx, '#ee747c', 2.4, 8, -11, 14, -3, 12, 3)
  } else if (slot === 3) {
    // Ira: side bun
    oval(ctx, 11, -18, 6.5, 6, hairMid)
    oval(ctx, 10, -19.5, 3.5, 2.5, hairLit)
    line(ctx, spec.trim, 1.5, 7, -14, 13, -14)
  } else if (slot === 4) {
    // Pip: lime headphones around back of neck
    line(ctx, '#b8db60', 2.6, -12, 0, -6, 3, 6, 3, 12, 0)
    oval(ctx, -11, 0, 3.5, 4.5, '#9ec246')
    oval(ctx, 11, 0, 3.5, 4.5, '#9ec246')
  } else if (slot === 6) {
    // Meera: blue hairclip
    round(ctx, 5, -10, 6, 2.5, 1, '#68b0e3', ink)
  }
}

export function debtorArt(ctx: Brush, slot: number, _colors: string[], face: number, back: boolean,
  t: number, step: number, lift: number, loud: number, ghost: boolean, side: boolean, pose: Pose) {
  const spec = outfits[slot] ?? outfits[0]
  const breathe = Math.sin(t * 2.8 + slot) * .55
  const recoil = pose === 'warn' || pose === 'caught' || pose === 'lose' ? 2.5 : 0
  const torsoY = -27 + breathe + recoil
  const torsoW = spec.width * (side ? 1.12 : 1.38)
  const torsoH = 20
  const stride = side ? 7.5 : 3.8
  const reach = pose === 'charge' || pose === 'pass' || pose === 'decoy' ? -8 : pose === 'win' || pose === 'escape' ? -14 : 0

  if (ghost) {
    // Ethereal wispy ectoplasm tail
    for (let i = 0; i < 5; i++) {
      const drift = Math.sin(t * 4.5 + i * .9) * 3.5
      oval(ctx, drift - step * (i + 2) * 3.2, -3 + i * 3.2, 13 - i * 2.1, 5.2 - i * .5, `rgba(136,245,222,${.24 - i * .042})`)
    }
    ctx.globalAlpha = .86
  } else {
    // Articulated trousers + cuffed boots
    for (const dir of [-1, 1]) {
      const hipX = dir * (side ? 3.5 : 5.2)
      const travel = dir * step
      const footX = hipX + (side ? travel * stride : travel * 1.8)
      const footY = -1.5 + (side ? 0 : travel * stride * .85) - Math.max(0, lift * dir) * 3.4
      const kneeX = hipX + travel * stride * .45
      const kneeY = -9.5 - Math.max(0, lift * dir) * 1.5
      line(ctx, ink, 8.6, hipX, torsoY + 16, kneeX, kneeY, footX, footY - 1.5)
      line(ctx, dir === -1 ? '#232538' : spec.pants, 5.8, hipX, torsoY + 15.5, kneeX, kneeY, footX, footY - 2)
      // Boot with sole & top highlight
      fillShape(ctx, spec.boots, footX - 4.2, footY - 3.5, side ? 9.5 : 8.2, 5.4, 2.2)
      line(ctx, '#ffffff38', 1, footX - 2, footY - 2.2, footX + 2.5, footY - 2.2)
    }
  }

  // Back-layered accessories (satchel / backpack / cape)
  if (slot === 0) {
    // Nima's iconic teal courier satchel (behind hip when front, prominent on side!)
    const sx = (side ? -16 : -17) + step * 1.6
    const sy = torsoY + 8
    fillShape(ctx, volume(ctx, sx, sy, sx + 12, 13, '#46a39a', '#297570', '#184748'), sx, sy, 12, 13, 3)
    // Sticking-out paper receipt slip
    round(ctx, sx + 2, sy - 3, 5, 5, 1, '#f7ebd2', '#6b5059')
    // Flap & brass buckle
    line(ctx, '#7fd1c5', 1.1, sx + 1.5, sy + 5, sx + 10.5, sy + 4.5)
    round(ctx, sx + 4.5, sy + 4.5, 3, 3.6, .8, '#f5cc73', ink)
  } else if (slot === 1) {
    // Tavi's cozy backpack
    fillShape(ctx, volume(ctx, -16, torsoY + 2, -6, 15, '#5b7a8c', '#3d5669', '#253647'), -15.5, torsoY + 2, 11, 15, 4)
  } else if (slot === 7) {
    // Rook's billowing embroidered poncho cape
    const sway = step * 3.5 + Math.sin(t * 3.2) * 1.2
    ctx.beginPath()
    ctx.moveTo(-torsoW * .52, torsoY + 1)
    ctx.quadraticCurveTo(-torsoW * .78, torsoY + 10, -torsoW * .74 - sway, torsoY + 21)
    ctx.quadraticCurveTo(0, torsoY + 18, torsoW * .74 + sway * .7, torsoY + 20)
    ctx.lineTo(torsoW * .52, torsoY + 1)
    ctx.closePath()
    ctx.fillStyle = volume(ctx, -18, torsoY, 18, 22, ghost ? '#dffef3' : spec.lit, ghost ? '#7cbdb5' : spec.mid, ghost ? '#3e6d78' : spec.shadow)
    ctx.fill()
    ctx.lineWidth = 1.4; ctx.strokeStyle = ink; ctx.stroke()
    line(ctx, spec.trim, 1.4, -torsoW * .66 - sway * .85, torsoY + 18.5, 0, torsoY + 16.5, torsoW * .66 + sway * .6, torsoY + 18)
  }

  // Far arm (behind torso when in side view)
  const drawArm = (dir: -1 | 1) => {
    const shX = dir * (torsoW * .44)
    const swing = step * dir * 3.6
    const raise = dir === 1 ? reach : (pose === 'win' || pose === 'escape' ? -13 : 0)
    const handX = shX + (raise && dir === 1 ? 6.5 : swing * (side ? 1.15 : .35))
    const handY = torsoY + 14.5 - swing * .75 + raise
    const elbowX = shX + dir * 1.4 + swing * .4
    const elbowY = torsoY + 9 + raise * .45
    line(ctx, ink, 7.8, shX, torsoY + 4, elbowX, elbowY, handX, handY)
    line(ctx, ghost ? '#7cbdb5' : (dir === -1 ? spec.shadow : spec.mid), 5.2, shX, torsoY + 4, elbowX, elbowY, handX, handY)
    // Sleeve cuff accent
    line(ctx, spec.trim, 1.3, handX - dir * 1.5, handY - 1.5, handX + dir * 1, handY - 1)
    // Hand / fingerless glove for Nima & Zoya
    oval(ctx, handX, handY + 1.2, 2.7, 2.5, ghost ? '#dcfff2' : (slot === 0 || slot === 2 ? '#2e2738' : spec.skin))
  }

  drawArm(-1)

  // Torso jacket / hoodie / cardigan with 3D directional shading
  const coatGrad = volume(ctx, -torsoW / 2, torsoY, torsoW / 2, torsoH,
    ghost ? '#e8fff7' : spec.lit, ghost ? '#82bfb8' : spec.mid, ghost ? '#476d7d' : spec.shadow)
  fillShape(ctx, coatGrad, -torsoW / 2, torsoY, torsoW, torsoH, 5.5)

  // Outfit-specific layered tailoring (front details)
  if (!back) {
    // Inner shirt / V-neck lapel
    if (slot === 0 || slot === 2 || slot === 3 || slot === 6) {
      ctx.beginPath()
      ctx.moveTo(-4.2, torsoY + .5)
      ctx.lineTo(4.2, torsoY + .5)
      ctx.lineTo(2.4, torsoY + 11.5)
      ctx.lineTo(-2.4, torsoY + 11.5)
      ctx.closePath()
      ctx.fillStyle = ghost ? '#d8fff4' : spec.shirt
      ctx.fill()
      // Crisp jacket lapels
      line(ctx, spec.lit, 1.6, -5.5, torsoY + 2, -2.5, torsoY + 9.5)
      line(ctx, spec.lit, 1.6, 5.5, torsoY + 2, 2.5, torsoY + 9.5)
    }
    // Belt / hem detail
    line(ctx, '#1b152680', 1.6, -torsoW * .44, torsoY + torsoH - 3.5, torsoW * .44, torsoY + torsoH - 3.5)
    if (slot === 0) {
      // Nima's diagonal teal courier satchel strap across jacket!
      line(ctx, '#2b7d78', 2.8, 6.5, torsoY + 1, -7.5, torsoY + 16)
      line(ctx, '#7dd1c4', .9, 5.8, torsoY + 1.5, -7, torsoY + 15)
    } else if (slot === 1) {
      // Tavi's hoodie drawstrings & front pocket
      line(ctx, spec.trim, 1.2, -3, torsoY + 2, -3.5, torsoY + 8)
      line(ctx, spec.trim, 1.2, 3, torsoY + 2, 3.5, torsoY + 8)
      round(ctx, -6, torsoY + 11, 12, 6, 2, spec.shadow, ink)
    } else if (slot === 3) {
      // Ira's archive ribbon & brass key
      oval(ctx, 0, torsoY + 4, 2.4, 1.4, '#6b3e6e')
      oval(ctx, 4.5, torsoY + 13, 1.6, 1.6, spec.trim)
    } else if (slot === 4) {
      // Pip's colorblock chest stripe
      line(ctx, spec.shirt, 2.4, -torsoW * .44, torsoY + 7.5, torsoW * .44, torsoY + 7.5)
    } else if (slot === 5) {
      // Dev's utility belt with brass buckle & pouch
      round(ctx, -3, torsoY + 14.5, 6, 3.5, 1, spec.trim, ink)
      round(ctx, 5, torsoY + 12.5, 4.5, 5.5, 1, '#5e3c31', ink)
    } else if (slot === 6) {
      // Meera's lanyard & ID badge
      line(ctx, '#3b5c82', 1.2, -3, torsoY + 1, 2, torsoY + 10)
      round(ctx, 1, torsoY + 9.5, 4.8, 5.8, 1, '#f4ebd8', '#3b5c82')
    }
    // Soft cloth specular & shadow folds
    line(ctx, '#fff2cf52', 1, -torsoW * .34, torsoY + 4, -torsoW * .3, torsoY + 13)
  } else {
    // Back seam & collar
    line(ctx, '#1b142666', 1.1, 0, torsoY + 2, 0, torsoY + torsoH - 3)
    if (slot === 0) line(ctx, '#2b7d78', 2.4, 6, torsoY + 1, -7, torsoY + 15)
  }

  // Near arm
  drawArm(1)

  // Pose-specific held prop (bill envelope / charging energy)
  if (pose === 'pass' && !ghost) {
    round(ctx, torsoW * .5 + 3, torsoY + 2, 9, 11, 1.5, '#faecd0', '#9e4756')
    line(ctx, '#b85060', 1, torsoW * .5 + 5, torsoY + 6, torsoW * .5 + 10, torsoY + 6)
    line(ctx, '#b85060', .8, torsoW * .5 + 5, torsoY + 9, torsoW * .5 + 9, torsoY + 9)
  } else if (pose === 'charge' && !ghost) {
    oval(ctx, torsoW * .56 + 4, torsoY + 5, 5, 5, '#ffd87844')
    oval(ctx, torsoW * .56 + 4, torsoY + 5, 2.4, 2.4, '#fff2ba')
  }

  // Neck bridge
  if (!back && !ghost) round(ctx, face * .3 - 2.6, torsoY - 5, 5.2, 7, 2, spec.skin, spec.cheek)

  // Head pivot
  ctx.save()
  ctx.translate(face * .32, torsoY - 8)
  if (back) {
    drawBackHead(ctx, slot, spec, ghost)
  } else if (ghost || !paintHead(ctx, slot, side, t, loud)) {
    // Ethereal Ghost head (preserves character silhouette & hair!)
    oval(ctx, 0, -9, 13, 12, ghost ? '#7cbdb5' : spec.hair)
    fillShape(ctx, volume(ctx, -11, -16, 11, 20, '#e8fff7', '#b5e6dd', '#5d9aa6'), -11, -15, 22, 20, 9)
    const blink = (t + slot * .7) % 5.1 > 4.95
    for (const s of [-1, 1]) {
      oval(ctx, face * .28 + s * 4.2, -5, 2, blink ? .4 : 2.3, '#1d3642')
      if (!blink) oval(ctx, face * .28 + s * 4.2 - .5, -5.8, .6, .6, '#e8fffb')
    }
    oval(ctx, face * .36, .5, 1.6 + loud * 1.4, .65 + loud * 2.2, '#3d6b75')
  }
  if (!ghost && loud > .18) {
    drawSpeechWaves(ctx, side ? 16 : 15, -6, loud, t, '#ffde8a')
  }
  ctx.restore()
}

const uniforms = {
  midnight_library: { coat: '#332b5e', light: '#6c5fa3', dark: '#1a1533', accent: '#f5c470', glow: '#6cf7eb', shape: 'librarian' },
  hostel_block_c: { coat: '#3b5759', light: '#7b9c92', dark: '#1d2d30', accent: '#f0cf7d', glow: '#78f2dc', shape: 'warden' },
  night_metro: { coat: '#32486e', light: '#7697bd', dark: '#1a253b', accent: '#ff9b54', glow: '#7ef7ff', shape: 'inspector' },
  endless_wedding: { coat: '#6e2b61', light: '#c46aa3', dark: '#361438', accent: '#ffd47a', glow: '#ffde82', shape: 'dj' },
  orbital_quiet: { coat: '#4c7585', light: '#a9d6db', dark: '#213747', accent: '#6efce4', glow: '#6efce4', shape: 'eva' },
  toy_room: { coat: '#b04d46', light: '#e89b66', dark: '#54232d', accent: '#f2e088', glow: '#8cf7a6', shape: 'clockwork' },
} as const
type UniformKey = keyof typeof uniforms

export function uniformCollector(ctx: Brush, key: string, t: number, step: number, lift: number, pose: Pose, back: boolean, side: boolean, loud = 0) {
  const u = uniforms[key as UniformKey] ?? uniforms.midnight_library
  const robot = u.shape === 'eva' || u.shape === 'clockwork'
  const longCoat = u.shape === 'librarian' || u.shape === 'dj' || u.shape === 'inspector' || u.shape === 'warden'
  const breathe = Math.sin(t * 2.6) * .7
  const width = u.shape === 'clockwork' ? 21 : robot ? 18 : side ? 14 : 17
  const raised = pose === 'scan' || pose === 'tag' || pose === 'win'

  // Subtle supernatural Collector aura on ground
  if (raised) {
    oval(ctx, 0, -2, 26 + Math.sin(t * 14) * 3, 10, `${u.glow}26`)
  }

  // Articulated legs + heavy boots
  for (const dir of [-1, 1]) {
    const hip = dir * (side ? 5.5 : 8.2)
    const footX = hip + (side ? step * dir * 8.5 : step * dir * 2.2)
    const footY = -1 + (side ? 0 : step * dir * 4.2) - Math.max(0, lift * dir) * 3.5
    line(ctx, ink, 11.5, hip, -18, hip + step * dir * 2.5, -9.5, footX, footY - 3)
    line(ctx, u.dark, 7.6, hip, -17.5, hip + step * dir * 2.5, -9.5, footX, footY - 3)
    fillShape(ctx, volume(ctx, footX - 5, footY - 6, footX + 5, 7, u.light, u.coat, '#171326'), footX - 4.5, footY - 5.5, 10.5, 6.4, 2.5)
  }

  // Sweeping coattails / sherwani / greatcoat skirt
  if (longCoat) {
    const billow = step * 3.8 + Math.sin(t * 3.1) * 1.4
    ctx.beginPath()
    ctx.moveTo(-width, -33 + breathe)
    ctx.quadraticCurveTo(-width - 7, -18, -width - 5 - billow, -2)
    ctx.quadraticCurveTo(-6, 1, 0, -5)
    ctx.quadraticCurveTo(8, 1, width + 5 + billow * .7, -3)
    ctx.lineTo(width, -33 + breathe)
    ctx.closePath()
    ctx.fillStyle = volume(ctx, -width - 5, -34, width + 5, 34, u.light, u.coat, u.dark)
    ctx.fill()
    ctx.lineWidth = 1.5; ctx.strokeStyle = ink; ctx.stroke()
    // Gold / hi-vis coat trim
    line(ctx, u.accent, 1.4, -width - 4 - billow * .85, -4, -6, -2.5)
    line(ctx, u.accent, 1.4, width + 4 + billow * .6, -5, 7, -3)
  }

  // Far arm
  const drawCollectorArm = (dir: -1 | 1) => {
    const shX = dir * (width - 1)
    const isRight = dir === 1
    const handY = raised && isRight ? -46 + breathe : -17 - step * dir * 4.5 + breathe
    const handX = shX + dir * (raised && isRight ? 6 : 4.5)
    line(ctx, ink, 11.5, shX, -32 + breathe, shX + dir * 3, (handY - 32) / 2, handX, handY)
    line(ctx, dir === -1 ? u.coat : u.light, 7.6, shX, -32 + breathe, shX + dir * 3, (handY - 32) / 2, handX, handY)
    // Cuff trim
    line(ctx, u.accent, 1.6, handX - dir * 2.5, handY - 1, handX + dir * 2.5, handY + 1)
    // Gloved hand
    oval(ctx, handX, handY + (raised && isRight ? -2.5 : 2.5), 3.8, 3.3, u.shape === 'librarian' ? '#f5efe6' : robot ? u.accent : '#ecd2b3')

    // Signature Collector handheld item in right hand!
    if (isRight) {
      if (u.shape === 'librarian') {
        // Iconic wooden & brass Quietus Noise Stamp from the title screen!
        ctx.save()
        ctx.translate(handX + 2, handY - (raised ? 6 : -1))
        ctx.rotate(raised ? -.28 : .25)
        fillShape(ctx, volume(ctx, -5, -8, 5, 8, '#c9885b', '#874c34', '#4a2420'), -3, -9, 6, 7, 2)
        fillShape(ctx, volume(ctx, -7, -2, 7, 7, '#e6b273', '#9e623d', '#542c24'), -7, -2, 14, 6.5, 1.5)
        line(ctx, '#ff6f8b', 1.8, -6, 5, 6, 5)
        ctx.restore()
      } else if (u.shape === 'warden') {
        // Night Warden patrol flashlight
        ctx.save()
        ctx.translate(handX + 2, handY)
        fillShape(ctx, '#36444d', -2.5, -7, 5, 12, 1.5)
        oval(ctx, 0, -8, 3.8, 2.2, '#ffe9a8')
        ctx.restore()
      } else if (u.shape === 'dj') {
        // Glowing golden DJ baton/wand
        line(ctx, '#ffd47a', 2.4, handX, handY + 2, handX + 6, handY - 9)
        oval(ctx, handX + 6.5, handY - 10, 3.2, 3.2, '#ff8cb8')
      }
    }
  }

  drawCollectorArm(-1)

  // Torso armor / coat chest
  fillShape(ctx, volume(ctx, -width, -38 + breathe, width, 26, u.light, u.coat, u.dark), -width, -36 + breathe, width * 2, 24, robot ? 8 : 5)

  // Dramatic flared shoulders / pauldrons
  if (u.shape === 'librarian' || u.shape === 'dj') {
    ctx.beginPath()
    ctx.moveTo(-width - 4, -35 + breathe)
    ctx.lineTo(-width + 4, -40 + breathe)
    ctx.lineTo(width - 4, -40 + breathe)
    ctx.lineTo(width + 4, -35 + breathe)
    ctx.lineTo(width, -28 + breathe)
    ctx.lineTo(-width, -28 + breathe)
    ctx.closePath()
    ctx.fillStyle = volume(ctx, -width, -40, width, 12, u.light, u.coat, u.dark)
    ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = ink; ctx.stroke()
  } else if (u.shape === 'eva') {
    // Pressurized EVA oxygen tanks & pauldrons
    fillShape(ctx, '#5c7c8c', -width - 4, -39 + breathe, 10, 18, 4)
    fillShape(ctx, '#82adb8', width - 6, -39 + breathe, 10, 18, 4)
    line(ctx, u.glow, 1.6, -width + 1, -34 + breathe, -width + 1, -24 + breathe)
  }

  // Chest tailoring & insignia
  if (back) {
    line(ctx, u.light, 1.2, 0, -34 + breathe, 0, -16 + breathe)
    if (u.shape === 'eva') {
      round(ctx, -7, -33 + breathe, 14, 12, 3, '#2d4557', u.glow)
      line(ctx, u.glow, 1.5, -4, -27 + breathe, 4, -27 + breathe)
    } else if (u.shape === 'clockwork') {
      // Giant spinning brass wind-up key on back!
      const spin = Math.cos(t * 5) * 6
      line(ctx, '#e8be74', 3.4, 0, -28 + breathe, 0, -18 + breathe)
      oval(ctx, 0, -29 + breathe, Math.max(2, Math.abs(spin)), 6, '#e8be74')
    }
  } else if (u.shape === 'librarian') {
    // Title-screen white cravat, gold brooch, double-breasted lapels & waistcoat buttons
    line(ctx, u.accent, 1.5, -13, -34 + breathe, -5, -24 + breathe, -10, -17 + breathe)
    line(ctx, u.accent, 1.5, 13, -34 + breathe, 5, -24 + breathe, 10, -17 + breathe)
    ctx.beginPath()
    ctx.moveTo(-4, -35 + breathe); ctx.lineTo(4, -35 + breathe)
    ctx.lineTo(5.5, -25 + breathe); ctx.lineTo(0, -22 + breathe); ctx.lineTo(-5.5, -25 + breathe)
    ctx.closePath(); ctx.fillStyle = '#f5ede0'; ctx.fill()
    oval(ctx, 0, -32 + breathe, 2.2, 2.2, u.accent)
    for (const dy of [-20, -16]) {
      oval(ctx, -3, dy + breathe, 1.3, 1.3, u.accent)
      oval(ctx, 3, dy + breathe, 1.3, 1.3, u.accent)
    }
  } else if (u.shape === 'warden') {
    // Khaki lapels, brass whistle lanyard & belt keyring
    line(ctx, u.accent, 1.4, -10, -34 + breathe, -3, -24 + breathe)
    line(ctx, u.accent, 1.4, 10, -34 + breathe, 3, -24 + breathe)
    line(ctx, '#e8cb83', 1.3, -6, -34 + breathe, 4, -23 + breathe)
    oval(ctx, 9, -15 + breathe, 2.8, 2.8, '#f0cf7d')
  } else if (u.shape === 'inspector') {
    // Diagonal orange hi-vis conductor sash
    line(ctx, u.accent, 3.8, -12, -33 + breathe, 11, -15 + breathe)
    line(ctx, '#fff3cf', 1, -11, -32.5 + breathe, 10, -15.5 + breathe)
  } else if (u.shape === 'dj') {
    // Royal sherwani gold embroidery + silk sash
    line(ctx, u.accent, 1.8, 0, -34 + breathe, 0, -14 + breathe)
    for (const dy of [-30, -25, -20]) line(ctx, u.accent, 1.3, -5, dy + breathe, 5, dy + breathe)
    line(ctx, '#ff87b2', 3.2, -13, -34 + breathe, 12, -16 + breathe)
  } else if (u.shape === 'eva') {
    round(ctx, -10, -31 + breathe, 20, 10, 3, '#1a2f40', u.glow)
    for (const [i, dx] of [-6, 0, 6].entries()) oval(ctx, dx, -26 + breathe, 1.7, 1.7, i === 1 ? '#ffd87a' : u.glow)
  } else if (u.shape === 'clockwork') {
    // Visible spinning clockwork gear window in chest!
    round(ctx, -10, -31 + breathe, 20, 12, 3, '#261f33', u.accent)
    const ga = t * 4
    oval(ctx, -4, -25 + breathe, 4, 4, '#d9a452')
    oval(ctx, 4.5, -25 + breathe, 3.2, 3.2, '#f0cf7d')
    line(ctx, '#54232d', 1.2, -4 + Math.cos(ga) * 3, -25 + breathe + Math.sin(ga) * 3, -4 - Math.cos(ga) * 3, -25 + breathe - Math.sin(ga) * 3)
  }

  // Near arm
  drawCollectorArm(1)

  // Signature Collector Head!
  const cx = side ? 4 : 0
  const cy = -49 + breathe
  if (u.shape === 'librarian') {
    // Iconic Brass Radar-Monitor Head from title art!
    fillShape(ctx, volume(ctx, cx - 16, cy - 15, cx + 16, 28, '#ffd98e', '#bd8148', '#5c383d'), cx - 15.5, cy - 13.5, 31, 27, 7)
    // Side brass speaker housing
    fillShape(ctx, volume(ctx, cx - 20, cy - 8, cx - 14, 15, '#e8b673', '#9e663d', '#4f2f34'), cx - 19, cy - 7, 5, 14, 2)
    // Twin copper antennas with glowing bulbs
    line(ctx, '#f0be7a', 1.7, cx - 6, cy - 13.5, cx - 10, cy - 23)
    oval(ctx, cx - 10, cy - 23.5, 2.2, 2.2, '#ffe89c')
    line(ctx, '#f0be7a', 1.4, cx + 9, cy - 13.5, cx + 13, cy - 21)
    oval(ctx, cx + 13, cy - 21.5, 1.8, 1.8, u.glow)
  } else if (u.shape === 'warden') {
    fillShape(ctx, volume(ctx, cx - 14, cy - 12, cx + 14, 24, u.light, u.coat, u.dark), cx - 14, cy - 11, 28, 23, 6)
    // Peaked officer cap
    fillShape(ctx, volume(ctx, cx - 17, cy - 17, cx + 17, 10, '#6e8c87', '#395254', '#1d2d30'), cx - 17, cy - 16, 34, 9, 4)
    round(ctx, cx - 17, cy - 9, 34, 3.6, 1.5, u.accent, ink)
    oval(ctx, cx, cy - 12.5, 3, 2.5, u.accent)
  } else if (u.shape === 'inspector') {
    fillShape(ctx, volume(ctx, cx - 15, cy - 12, cx + 15, 24, u.light, u.coat, u.dark), cx - 15, cy - 11, 30, 23, 5)
    // Conductor cap with illuminated route badge
    fillShape(ctx, '#243554', cx - 16, cy - 16, 32, 7.5, 3)
    round(ctx, cx - 6, cy - 14.5, 12, 4, 1.5, u.accent, ink)
  } else if (u.shape === 'dj') {
    fillShape(ctx, volume(ctx, cx - 15, cy - 12, cx + 15, 24, '#f0a6ba', u.coat, u.dark), cx - 15, cy - 11, 30, 23, 8)
    // Giant gold DJ headphones arc & ear cups
    ctx.beginPath()
    ctx.arc(cx, cy - 4, 17, Math.PI, 0)
    ctx.strokeStyle = '#ffd47a'; ctx.lineWidth = 3.2; ctx.stroke()
    for (const d of [-1, 1]) {
      fillShape(ctx, volume(ctx, cx + d * 16 - 4, cy - 8, cx + d * 16 + 4, 16, '#ffe099', '#ba7e52', '#593440'), cx + d * 16 - 4, cy - 7, 8, 16, 3.5)
    }
  } else if (u.shape === 'eva') {
    fillShape(ctx, volume(ctx, cx - 16, cy - 14, cx + 16, 26, '#d1edf0', '#6d99a8', '#2a4154'), cx - 16, cy - 13, 32, 25, 11)
    round(ctx, cx - 7, cy - 18, 14, 6, 2.5, '#89b3bd', ink)
    line(ctx, u.glow, 1.8, cx - 4, cy - 15.5, cx + 4, cy - 15.5)
  } else {
    // Rattlebot: tin-toy head with spinning key on top!
    fillShape(ctx, volume(ctx, cx - 17, cy - 13, cx + 17, 25, u.light, u.coat, u.dark), cx - 17, cy - 12, 34, 24, 9)
    // Spinning wind-up key protruding from side/top
    const kw = Math.max(2.5, Math.abs(Math.cos(t * 5.5)) * 7)
    line(ctx, '#f0c878', 3, cx + 16, cy - 2, cx + 23, cy - 2)
    oval(ctx, cx + 25, cy - 2, 4.5, kw, '#f0c878')
    oval(ctx, cx + 25, cy - 2, 2.2, kw * .5, '#4a2433')
  }

  // Back of head vents
  if (back) {
    for (const yy of [cy - 5, cy, cy + 5]) line(ctx, '#1b1d30d0', 2, cx - 7, yy, cx + 7, yy)
    return
  }

  // Glowing Radar / Oscilloscope Face (distinct per Collector!)
  if (u.shape === 'inspector') {
    round(ctx, cx - 12, cy - 6, 24, 12, 3, '#102436', u.glow)
    const sweepX = cx - 9 + ((t * 18) % 18)
    line(ctx, u.glow, 2, sweepX, cy - 4, sweepX, cy + 4)
    line(ctx, '#7ef7ff40', 1, cx - 10, cy, cx + 10, cy)
  } else if (u.shape === 'dj') {
    round(ctx, cx - 11, cy - 6, 22, 13, 4, '#18142b', u.accent)
    for (let i = -3; i <= 3; i++) {
      const h = 3 + Math.abs(Math.sin(t * (raised ? 14 : 6) + i * 1.1)) * (raised ? 7 : 5)
      line(ctx, i % 2 ? '#ff8cb8' : '#ffe082', 2, cx + i * 2.8, cy + 4, cx + i * 2.8, cy + 4 - h)
    }
  } else if (u.shape === 'clockwork') {
    round(ctx, cx - 12, cy - 6, 24, 13, 4, '#1a2b2b', u.accent)
    for (const d of [-5.5, 5.5]) {
      oval(ctx, cx + d, cy, 4.2, 4.2, '#133d35')
      oval(ctx, cx + d, cy, 3, 3, u.glow)
      oval(ctx, cx + d, cy, 1.2, 1.2, '#eafff0')
    }
  } else {
    // Classic Circular Glowing Radar Screen (Librarian / Warden / WARDEN-9)
    oval(ctx, cx, cy + .5, 10.2, 9.6, '#0d1f2d')
    oval(ctx, cx, cy + .5, 8.8, 8.3, '#194a57')
    oval(ctx, cx, cy + .5, 5.8, 5.4, '#123340')
    line(ctx, '#7af5eb88', .75, cx - 8.5, cy + .5, cx + 8.5, cy + .5)
    line(ctx, '#7af5eb88', .75, cx, cy - 7.5, cx, cy + 8.5)
    const sweepAngle = t * (raised ? 10 : 3.4)
    ctx.beginPath()
    ctx.moveTo(cx, cy + .5)
    ctx.arc(cx, cy + .5, 8.4, sweepAngle - .8, sweepAngle)
    ctx.closePath()
    ctx.fillStyle = `${u.glow}66`
    ctx.fill()
    line(ctx, '#d8fffb', raised ? 2 : 1.3, cx, cy + .5, cx + Math.cos(sweepAngle) * 8.4, cy + .5 + Math.sin(sweepAngle) * 8.4)
    oval(ctx, cx, cy + .5, 1.6, 1.6, '#e8fffb')
  }

  if (raised || loud > .18) {
    drawSpeechWaves(ctx, cx + 16, cy, Math.max(loud, raised ? .75 : 0), t, u.glow)
  }
}
