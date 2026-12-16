import type { PropKind, VenueMap } from '../../../../packages/shared/src/map.ts'
import { line, oval, round, textAt } from './libraryArt.ts'
import type { Brush } from './libraryArt.ts'

type Material = { dark: string; light: string; ink: string }
const tau = Math.PI * 2

function panel(ctx: Brush, x: number, y: number, w: number, h: number, light: string, mid: string, dark: string, radius = 5) {
  round(ctx, x + 3, y + 7, w, h, radius, '#151625a0')
  round(ctx, x, y + 4, w, h, radius, dark, '#201c2d')
  const shade = ctx.createLinearGradient(x, y, x + w * .35, y + h)
  shade.addColorStop(0, light); shade.addColorStop(.35, mid); shade.addColorStop(1, dark)
  ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.fillStyle = shade; ctx.fill()
  line(ctx, '#fff5d257', 1.1, x + 5, y + 2, x + w - 5, y + 2)
}

function shadeBulb(ctx: Brush, x: number, y: number, size: number) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, size * 3.4)
  light.addColorStop(0, '#ffe2a37a'); light.addColorStop(1, '#ffc47800')
  ctx.fillStyle = light; ctx.fillRect(x - size * 4, y - size * 4, size * 8, size * 8)
  oval(ctx, x, y, size, size * .64, '#e5a662')
  oval(ctx, x, y - 1, size * .72, size * .43, '#fff0af')
}

export function furnish(ctx: Brush, kind: PropKind, x: number, y: number, w: number, h: number,
  theme: Material, venue: VenueMap['rule']['kind']) {
  const supported: PropKind[] = ['desk', 'table', 'buffet', 'plush', 'bed', 'crate', 'locker', 'train', 'toytrain', 'bench', 'turnstile', 'kiosk', 'signal', 'lab', 'pod', 'tank', 'dhol', 'notice', 'fabric', 'pillar', 'solar']
  if (!supported.includes(kind)) return false
  ctx.save()
  ctx.translate(x + 4, y + 3)
  w -= 8; h -= 7
  const px = w / 2, py = h / 2
  if (kind === 'fabric') {
    panel(ctx, 0, 2, w, h, '#ad6382', '#8b455f', '#36273c', 8)
    for (let xx = 8; xx < w - 7; xx += 18) {
      ctx.beginPath(); ctx.moveTo(xx, 7); ctx.bezierCurveTo(xx + 5, py, xx + 11, py, xx + 3, h - 4)
      ctx.strokeStyle = '#db8d9f78'; ctx.lineWidth = 4; ctx.stroke()
      oval(ctx, xx + 4, h - 10, 3, 2, '#f9bd7c')
    }
    line(ctx, '#e9ad74', 2, 3, 5, w - 3, 5)
  } else if (kind === 'plush') {
    oval(ctx, px, h - 5, px * .85, Math.min(18, py * .38), '#19162b89')
    for (const dx of [-.55, .55]) {
      oval(ctx, px + dx * px, h * .73, px * .27, h * .15, '#a8617b')
      oval(ctx, px + dx * px, h * .24, px * .26, h * .19, '#c18b9d')
      oval(ctx, px + dx * px, h * .24, px * .15, h * .10, '#f3b6ad')
    }
    panel(ctx, px * .4, py * .94, w * .60, h * .43, '#dfa3a8', '#b9778d', '#69496f', 26)
    panel(ctx, px * .33, py * .36, w * .67, h * .43, '#f3c1b8', '#bf849b', '#805675', 24)
    oval(ctx, px, h * .49, px * .30, py * .21, '#edc2ae')
    for (const dx of [-.29, .29]) oval(ctx, px + dx * px, h * .40, 2.8, 3.3, '#322734')
    oval(ctx, px, h * .47, 3.3, 2.4, '#553448')
    line(ctx, '#f5d0a3', 2.5, px - 12, h * .63, px, h * .67, px + 12, h * .63)
  } else if (kind === 'bed') {
    panel(ctx, 0, 0, w, h, '#b98769', '#775368', '#342e44', 10)
    panel(ctx, 7, 9, w - 14, h - 15, '#e5c9ad', '#cab59e', '#807268', 9)
    panel(ctx, 12, 11, w - 24, h * .24, '#f6dfbc', '#e9cfb4', '#967a77', 9)
    panel(ctx, 8, h * .43, w - 16, h * .51, '#93aa95', '#627f82', '#3d526b', 8)
    for (let xx = 17; xx < w - 12; xx += 9) line(ctx, '#bad0b25e', 1, xx, h * .46, xx, h - 10)
    line(ctx, '#e6b68b8c', 2, 10, h - 8, w - 10, h - 8)
  } else if (kind === 'train' || kind === 'toytrain') {
    const toy = kind === 'toytrain'
    if (h > w) { ctx.translate(w, 0); ctx.rotate(Math.PI / 2); [w, h] = [h, w] }
    panel(ctx, 0, 0, w, h, toy ? '#e8a760' : '#e0e0cb', toy ? '#ac514b' : '#8298a6', toy ? '#584268' : '#374761', 10)
    line(ctx, toy ? '#f7d091' : '#af775d', 3, 8, h - 7, w - 9, h - 7)
    for (let xx = 12; xx < w - 23; xx += toy ? 26 : 40) {
      round(ctx, xx, 7, toy ? 15 : 29, h - 18, 4, '#24364b', '#b7bec0')
      line(ctx, '#8ed6df6f', 2, xx + 4, 11, xx + 11, 11)
      if (!toy && xx % 3 === 1) line(ctx, '#a6b9bb', 1, xx + 14, 8, xx + 14, h - 13)
      if (toy) oval(ctx, xx + 8, h, 7, 5, '#382a48')
    }
  } else if (kind === 'crate' || kind === 'locker' || kind === 'solar') {
    panel(ctx, 0, 0, w, h, '#b5bdba', '#7a8993', '#4a4661', 6)
    for (let xx = 5; xx + 14 < w; xx += 21) {
      round(ctx, xx, 7, 16, h - 13, 2, kind === 'solar' ? '#33637a' : '#516679', '#333b56')
      line(ctx, '#b8d6d5a4', 1, xx + 3, 12, xx + 12, 12)
      if (kind === 'crate') line(ctx, '#a4a6a67c', 2, xx + 2, h - 10, xx + 14, 9)
      else for (let yy = 16; yy < py; yy += 4) line(ctx, '#293b55', 1, xx + 3, yy, xx + 12, yy)
      oval(ctx, xx + 12, h - 10, 1.5, 1.5, theme.light)
    }
  } else if (kind === 'lab' || kind === 'pod' || kind === 'tank' || kind === 'kiosk' || kind === 'signal') {
    panel(ctx, 0, 0, w, h, '#b3c8c7', '#607f91', '#30455c', kind === 'pod' ? 20 : 7)
    round(ctx, 5, 6, w - 10, h * .54, kind === 'pod' ? 13 : 4, '#243a53', '#66a9b3')
    for (let xx = 11; xx < w - 9; xx += 11) {
      const yy = 10 + Math.sin(xx) * 3
      if (kind === 'tank' || kind === 'lab') {
        round(ctx, xx, yy, 6, Math.max(6, py * .57), 3, xx % 3 ? '#5cbdac' : '#eca878', '#253b55')
        line(ctx, '#ddfff2bc', 1, xx + 2, yy + 2, xx + 2, yy + 5)
      } else if (kind !== 'pod') oval(ctx, xx, h * .41, 2.1, 2, xx % 3 ? '#9dedca' : '#f3c77d')
    }
    if (kind === 'pod') {
      oval(ctx, px, h * .34, px * .66, h * .16, '#3c6980')
      line(ctx, '#c1f1e98c', 2, px - 22, 12, px + 11, 12)
      round(ctx, px - 12, h - 12, 24, 6, 2, '#a0e5d3')
    }
  } else if (kind === 'dhol') {
    for (let xx = 14; xx < w - 10; xx += 32) {
      panel(ctx, xx - 13, 6, 26, h - 14, '#e8af67', '#a75457', '#53304e', 6)
      oval(ctx, xx, 8, 12, 6, '#f7d397')
      oval(ctx, xx, 8, 6, 3, '#553850')
      for (const d of [-1, 1]) line(ctx, '#fad298bd', 1.5, xx + 8 * d, 13, xx - 7 * d, h - 9)
    }
  } else if (kind === 'notice' || kind === 'pillar') {
    panel(ctx, 0, 0, w, h, '#e7ba8d', '#9c7180', '#593b58', 4)
    if (kind === 'notice') for (let xx = 7; xx < w - 16; xx += 24) {
      round(ctx, xx, 6 + xx % 7, 15, 17, 1, xx % 2 ? '#e2ba99' : '#d4cbb0')
      line(ctx, '#816771', 1, xx + 3, 13, xx + 11, 13)
      oval(ctx, xx + 7, 8 + xx % 7, 1.5, 1.5, '#87475e')
    }
    else {
      panel(ctx, 6, 4, w - 12, h - 10, '#adbbc5', '#5e738d', '#344255', 4)
      line(ctx, theme.light, 2, 10, h - 14, w - 10, h - 14)
    }
  } else if (kind === 'bench' || kind === 'turnstile') {
    panel(ctx, 0, 1, w, h - 3, '#c5b6a4', '#758892', '#39485c', 5)
    if (kind === 'bench') for (let yy = 7; yy < h - 4; yy += 6) line(ctx, '#29384cba', 2, 7, yy, w - 7, yy)
    else for (let yy = 14; yy < h - 5; yy += 22) {
      oval(ctx, px, yy, 4.5, 3.5, '#283757')
      line(ctx, '#c4d9c9', 2, px, yy, px + 9, yy - 6)
      line(ctx, '#ffc989', 2, 5, yy, 10, yy)
    }
  } else {
    const wedding = venue === 'wedding'
    const metal = venue === 'orbital'
    panel(ctx, 0, 0, w, h, wedding ? '#c28989' : metal ? '#a1c5c3' : '#c7a176', wedding ? '#91536a' : metal ? '#658997' : '#9a6e61', wedding ? '#50324d' : '#4b3f55', 7)
    for (let xx = 15; xx < w - 12; xx += kind === 'desk' ? 30 : 26) {
      if (kind === 'buffet') {
        oval(ctx, xx, py, 10, 8, '#3e394b')
        oval(ctx, xx, py - 2, 9, 6, '#f2c078')
        oval(ctx, xx, py - 5, 2, 1.6, '#fff1b5')
      } else if (kind === 'desk' && wedding) {
        oval(ctx, xx, py - 1, 8, 7, '#2e2944')
        oval(ctx, xx, py - 1, 5, 4, '#455270')
        oval(ctx, xx, py - 1, 1.6, 1.4, '#ffa9bb')
      } else if (kind === 'desk') {
        round(ctx, xx - 7, 6, 18, 10, 2, metal ? '#253a54' : '#e7c6a1', theme.ink)
        line(ctx, metal ? '#8aeae6' : '#856174', 1.1, xx - 3, 10, xx + 7, 10)
      } else {
        oval(ctx, xx, py, 7, 5, '#e0c4a0')
        oval(ctx, xx, py, 4, 2.8, '#8b6a65')
      }
    }
    if (wedding && kind !== 'desk') {
      for (let xx = 11; xx < w - 9; xx += 13) line(ctx, '#eaa29387', 1, xx, h - 9, xx, h + 1)
      if (kind === 'table') for (const xx of [15, w - 15]) {
        panel(ctx, xx - 7, h - 14, 14, 15, '#efd5ac', '#d0a582', '#937079', 4)
        line(ctx, '#b85b72', 2, xx - 6, h - 5, xx + 6, h - 5)
      }
      shadeBulb(ctx, px, py, 4)
    }
    if (kind === 'desk' && venue === 'hostel') shadeBulb(ctx, w - 13, 9, 4)
  }
  if (kind === 'signal') textAt(ctx, '02', px, py + 12, '#ffc477', '700 9px monospace')
  ctx.restore()
  return true
}

export function floralTrim(ctx: Brush, x: number, y: number, w: number, h: number) {
  ctx.save()
  ctx.translate(x, y)
  for (const side of [-1, 1]) {
    const origin = w * (side < 0 ? .20 : .8)
    line(ctx, '#dcb16a', 3, origin, h * .82, origin, 11, w / 2, 5)
    for (let j = 0; j < 9; j++) {
      const a = j * tau / 21
      oval(ctx, origin + Math.sin(a) * (w * .1 + 2), 9 + j * h * .079, 4 + j % 3, 3.6, j % 2 ? '#f5c682' : '#d88063')
    }
    shadeBulb(ctx, origin, h * .78, 4)
  }
  ctx.restore()
}
