import { random } from '../../../../packages/shared/src/core.ts'
import type { Grid, PropKind, Rect, VenueMap } from '../../../../packages/shared/src/map.ts'
import { line, oval, round, textAt, tile } from './libraryArt.ts'
import type { Brush } from './libraryArt.ts'
import { floralTrim, furnish, shadeBulb } from './venueDecor.ts'

export const weddingStage = new Image()
weddingStage.src = `/art/wedding-mandap.webp`

const themes = {
  hostel: { night: '#132226', floors: ['#6b523d', '#495857', '#585061', '#3f5c49'], wall: '#6b7d6e', dark: '#263835', light: '#e8f5a6', ink: '#1e2e28' },
  metro: { night: '#0f1726', floors: ['#505663', '#364a66', '#544959', '#3b5c66'], wall: '#5f7b96', dark: '#233347', light: '#ffc066', ink: '#17273b' },
  wedding: { night: '#241122', floors: ['#6e4a35', '#4b2a47', '#663450', '#334d3e'], wall: '#b07259', dark: '#4a2138', light: '#ffe18f', ink: '#3b1c2e' },
  orbital: { night: '#0a101d', floors: ['#3c5d6e', '#364d66', '#4a526e', '#335966'], wall: '#9eb0c2', dark: '#294057', light: '#8efce8', ink: '#1d3045' },
  toy: { night: '#191a30', floors: ['#785c52', '#4c445c', '#684e7d', '#3e6163'], wall: '#cf966e', dark: '#543c4f', light: '#ffd08a', ink: '#2e223d' },
}
const hues = ['oak', 'slate', 'rose', 'jade']
type Theme = typeof themes[keyof typeof themes]

export function paintVenue(map: VenueMap, grid: Grid) {
  const canvas = document.createElement('canvas')
  canvas.width = map.width * tile
  canvas.height = map.height * tile
  const ctx = canvas.getContext('2d')!
  const rng = random(43291 + canvas.width)
  const theme = themes[map.rule.kind]
  ctx.fillStyle = theme.night
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Deep Space nebula & stars for Orbital Station Quiet
  if (map.rule.kind === 'orbital') {
    const neb = ctx.createRadialGradient(canvas.width * .28, tile * 3, 20, canvas.width * .28, tile * 3, 520)
    neb.addColorStop(0, '#2e5e8048'); neb.addColorStop(.55, '#47316628'); neb.addColorStop(1, '#0a101d00')
    ctx.fillStyle = neb; ctx.fillRect(0, 0, canvas.width, canvas.height)
    const horizon = ctx.createLinearGradient(0, 0, 0, tile * 6)
    horizon.addColorStop(0, '#59b8e630'); horizon.addColorStop(1, '#59b8e600')
    ctx.fillStyle = horizon; ctx.fillRect(0, 0, canvas.width, tile * 6)
    for (let i = 0; i < 950; i++) {
      const r = .4 + rng() * 1.4
      oval(ctx, rng() * canvas.width, rng() * canvas.height, r, r, i % 11 === 0 ? '#a8f2ff' : i % 17 === 0 ? '#ffe4b8' : '#7395b07a')
    }
  }

  for (const room of map.rooms) drawRoom(ctx, room, map.rule.kind, theme, rng)

  // Venue-specific floor landmarks, carpets, tracks, seating & details (strictly non-blocking!)
  if (map.rule.kind === 'wedding') weddingFloorDetails(ctx, rng)
  if (map.rule.kind === 'metro') metroFloorDetails(ctx)
  if (map.rule.kind === 'hostel') hostelFloorDetails(ctx)
  if (map.rule.kind === 'toy') toyFloorDetails(ctx, rng)
  if (map.rule.kind === 'orbital') orbitalFloorDetails(ctx)

  // Trace the real collision outline, including wings closed for small rooms.
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
    const cell = y * map.width + x
    if (grid.solid[cell] || !grid.solid[cell + map.width]) continue
    const left = x * tile, top = (y + 1) * tile
    ctx.fillStyle = theme.dark
    ctx.fillRect(left, top, tile, 9)
    ctx.fillStyle = theme.wall
    ctx.fillRect(left, top, tile, 2.5)
  }
  for (const wall of [...map.walls, ...(map.closures?.compact ?? []).filter(r => grid.solid[r.y * map.width + r.x])]) {
    const { x, y, w, h } = pixels(wall)
    wallBlock(ctx, x, y, w, h, theme.wall, theme, map.rule.kind)
  }
  for (const prop of map.props) {
    const { x, y, w, h } = pixels(prop)
    fixture(ctx, prop.kind, x, y, w, h, theme, map.rule.kind)
  }

  // Venue lamps, chandeliers, fairy-light garlands & glowing light pools
  for (const lamp of map.lamps) {
    const x = lamp.x * tile, y = lamp.y * tile
    const radius = map.rule.kind === 'wedding' ? 148 : map.rule.kind === 'toy' ? 124 : 114
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius)
    glow.addColorStop(0, theme.light + '62')
    glow.addColorStop(.38, theme.light + '26')
    glow.addColorStop(1, theme.light + '00')
    ctx.fillStyle = glow
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    oval(ctx, x, y + 1, 24, 14, `${theme.light}2a`)
    if (map.rule.kind === 'wedding') {
      // Glowing miniature brass chandelier / marigold fairy-light cluster
      for (let j = -3; j <= 3; j++) {
        oval(ctx, x + j * 4.5, y + Math.abs(j) * 1.4, 2.2, 2.1, j % 2 ? '#fff2be' : '#ffcf73')
      }
      oval(ctx, x, y - 3, 5, 3, '#f0b860')
    } else if (map.rule.kind === 'toy') {
      // Star-projector nightlight casting twinkling stars
      oval(ctx, x, y, 7, 5, '#ffe099')
      for (let k = 0; k < 6; k++) {
        const a = k * Math.PI / 3
        oval(ctx, x + Math.cos(a) * 28, y + Math.sin(a) * 20, 2.2, 2.2, '#fff0ba88')
      }
    } else {
      round(ctx, x - 11, y - 3, 22, 5.5, 2.5, theme.light, theme.ink)
    }
  }

  // Overhead fairy-light catenary garlands in Wedding (between lamp posts!)
  if (map.rule.kind === 'wedding') {
    const pairs: [number, number][] = [[3, 4], [4, 5], [9, 11], [11, 10], [6, 7], [0, 1], [1, 2], [13, 12]]
    for (const [a, b] of pairs) {
      const p1 = map.lamps[a], p2 = map.lamps[b]
      if (!p1 || !p2) continue
      const x1 = p1.x * tile, y1 = p1.y * tile, x2 = p2.x * tile, y2 = p2.y * tile
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + 18
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my, x2, y2)
      ctx.strokeStyle = '#ffda9455'; ctx.lineWidth = 1.4; ctx.stroke()
      for (let s = 1; s < 10; s++) {
        const u = s / 10
        const bx = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * mx + u * u * x2
        const by = (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * my + u * u * y2
        oval(ctx, bx, by, 4.5, 4.5, '#ffda8828')
        oval(ctx, bx, by, 2, 2, s % 2 ? '#fff4cc' : '#ffbd69')
      }
    }
  }

  if (map.rule.kind === 'toy') for (const pad of map.rule.pads) {
    // Bright squishy rubber squeaker toy pad
    oval(ctx, pad.x * tile, pad.y * tile + 3, 20, 13, '#1e162e88')
    oval(ctx, pad.x * tile, pad.y * tile, 19, 13, '#eb7f54')
    oval(ctx, pad.x * tile, pad.y * tile - 2, 13, 7.5, '#ffc278')
    oval(ctx, pad.x * tile - 3, pad.y * tile - 4, 4, 2.2, '#fff4d499')
    textAt(ctx, '≈', pad.x * tile, pad.y * tile + 3, '#4b2a47', '900 15px sans-serif')
  }

  if (map.rule.kind === 'wedding') {
    const { console, procession } = map.rule
    // Procession ceremonial carpet runner & floral border
    const px = procession[0].x * tile, y0 = procession[0].y * tile, y1 = procession[1].y * tile
    round(ctx, px - 24, y0, 48, y1 - y0, 8, '#7a254658', '#f0b86c70')
    line(ctx, '#ffe09990', 2.5, px, y0, px, y1)
    // Full Wedding DJ Console with flanking speaker towers & neon floor wash!
    const x = console.x * tile, y = console.y * tile
    const spot = ctx.createRadialGradient(x, y + 6, 4, x, y + 6, 76)
    spot.addColorStop(0, '#ff88c244'); spot.addColorStop(.5, '#7ef7f022'); spot.addColorStop(1, '#7ef7f000')
    ctx.fillStyle = spot; ctx.fillRect(x - 76, y - 70, 152, 152)
    // Left & right PA speaker boxes
    for (const sx of [-42, 28]) {
      round(ctx, x + sx, y - 22, 14, 24, 3, '#2b243d', '#ffd182')
      oval(ctx, x + sx + 7, y - 15, 4, 4, '#596b8c')
      oval(ctx, x + sx + 7, y - 5, 4.5, 4.5, '#596b8c')
    }
    furnish(ctx, 'desk', x - 28, y - 26, 56, 34, theme, 'wedding')
    round(ctx, x - 36, y + 11, 72, 14, 3, '#241428e8', '#ffd18288')
    textAt(ctx, 'DJ CONSOLE', x, y + 21, '#ffe49e', '800 9.5px monospace')
  }

  if (map.rule.kind === 'orbital') for (const lock of map.rule.airlocks) for (const point of [lock.inside, lock.outside]) {
    const x = point.x * tile, y = point.y * tile
    round(ctx, x - 23, y - 21, 46, 42, 6, '#2b3e59', '#95dce0')
    oval(ctx, x, y - 2, 13, 12, '#1a273d')
    oval(ctx, x, y - 2, 9, 8.2, '#2d4a63')
    line(ctx, theme.light, 2.2, x - 9, y - 2, x + 9, y - 2)
    line(ctx, theme.light, 2.2, x, y - 10, x, y + 6)
    round(ctx, x - 22, y + 10, 44, 11, 2, '#142236e0')
    textAt(ctx, 'AIRLOCK', x, y + 18, '#a8fff2', '800 8px monospace')
  }
  return canvas
}

const pixels = (r: Rect) => ({ x: r.x * tile, y: r.y * tile, w: r.w * tile, h: r.h * tile })

function drawRoom(ctx: Brush, room: VenueMap['rooms'][number], venue: VenueMap['rule']['kind'], theme: Theme, rng: () => number) {
  const { x, y, w, h } = pixels(room)
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  const tone = theme.floors[hues.indexOf(room.hue)]
  const ambient = ctx.createLinearGradient(x, y, x + w * .25, y + h)
  ambient.addColorStop(0, theme.dark)
  ambient.addColorStop(.38, tone)
  ambient.addColorStop(.82, tone)
  ambient.addColorStop(1, theme.dark)
  ctx.fillStyle = ambient
  ctx.fillRect(x, y, w, h)

  const gap = venue === 'toy' || venue === 'wedding' ? 84 : 42
  for (let gy = y; gy < y + h; gy += gap) for (let gx = x; gx < x + w; gx += gap) {
    ctx.fillStyle = rng() > .5 ? '#ffffff07' : '#090f2212'
    ctx.fillRect(gx, gy, gap, gap)
    ctx.strokeStyle = '#12142518'
    ctx.lineWidth = 1
    ctx.strokeRect(gx + .5, gy + .5, gap - 1, gap - 1)
    if (venue === 'orbital') {
      line(ctx, '#a8e5ed44', 1, gx + 3, gy + 35, gx + 3, gy + 4, gx + 36, gy + 4)
      for (const [rx, ry] of [[6, 7], [36, 7], [6, 35], [36, 35]]) oval(ctx, gx + rx, gy + ry, 1.3, 1.3, '#b8eae680')
    }
    if ((venue === 'hostel' || venue === 'toy') && room.hue === 'oak') {
      for (const offset of [6, 16, 26, 36]) {
        line(ctx, '#261a2433', 1, gx, gy + offset, gx + gap, gy + offset)
        line(ctx, '#f2cfa61c', 1, gx + rng() * 10, gy + offset + 2, gx + gap - 4, gy + offset + 2)
      }
    }
    if (venue === 'hostel' && room.hue !== 'oak') {
      // Terrazzo floor speckles
      for (let s = 0; s < 5; s++) {
        oval(ctx, gx + 5 + rng() * 32, gy + 5 + rng() * 32, 1.5, 1.2, s % 2 ? '#e0ebd828' : '#1b292e36')
      }
    }
    if (venue === 'toy' && room.hue === 'rose') {
      // Patchwork quilt stitching & pastel blocks
      ctx.fillStyle = (Math.floor(gx / gap) + Math.floor(gy / gap)) % 2 ? '#9163a826' : '#d68ba824'
      ctx.fillRect(gx + 3, gy + 3, gap - 6, gap - 6)
      ctx.strokeStyle = '#fce0c054'; ctx.setLineDash([4, 5]); ctx.strokeRect(gx + 5, gy + 5, gap - 10, gap - 10); ctx.setLineDash([])
      oval(ctx, gx + 42, gy + 42, 7, 7, '#ffdc9e32')
      oval(ctx, gx + 40, gy + 41, 1.2, 1.2, '#473052')
      oval(ctx, gx + 44, gy + 43, 1.2, 1.2, '#473052')
    }
    if (venue === 'wedding' && room.hue === 'rose') {
      // Rich sandstone & gold lotus palace inlay (subtle, elegant, not loud repeating grid)
      line(ctx, '#f0be7a28', 1.3, gx + 14, gy + 42, gx + 42, gy + 14, gx + 70, gy + 42, gx + 42, gy + 70, gx + 14, gy + 42)
      oval(ctx, gx + 42, gy + 42, 3.5, 3.5, '#e8b36648')
    }
    if (venue === 'wedding' && room.hue === 'jade') {
      // Marigold Garden flagstones & scattered petals
      round(ctx, gx + 12, gy + 14, 24, 18, 5, '#4c665448')
      round(ctx, gx + 46, gy + 46, 26, 20, 5, '#4c665448')
      oval(ctx, gx + rng() * gap, gy + rng() * gap, 2.2, 1.6, '#ffb64d55')
    }
  }

  // Architectural wall molding & room border
  ctx.strokeStyle = venue === 'wedding' ? '#ffd28a52' : venue === 'orbital' ? '#84e8f042' : '#f8dae044'
  ctx.lineWidth = venue === 'metro' ? 4 : 2
  ctx.strokeRect(x + 6, y + 6, w - 12, h - 12)

  if (venue === 'metro' && room.name === 'PLATFORM 02') {
    // Tactile yellow safety edge + hazard stripes along Platform 02
    const track = y + 20
    line(ctx, '#ffc857', 6, x + 7, track, x + w - 7, track)
    for (let i = x + 14; i < x + w - 8; i += 16) line(ctx, '#202436', 2.2, i, track - 4, i + 4, track + 4)
  }

  for (let i = 0; i < w * h / 760; i++) {
    const xx = x + rng() * w, yy = y + rng() * h
    line(ctx, i % 2 ? '#f0d2b018' : '#18122624', .8, xx, yy, xx + 2 + rng() * 8, yy)
  }
  ctx.restore()

  // Crisp subtle venue room plaque
  textAt(ctx, room.name, x + w * .52, y + 32, venue === 'wedding' ? '#ffe0a8b8' : '#e6dfd6b5', '800 12.5px monospace')
}

function wallBlock(ctx: Brush, x: number, y: number, w: number, h: number, fill: string, theme: Theme, venue: VenueMap['rule']['kind']) {
  round(ctx, x + 4, y + 10, w, h, 5, '#0e0b1c88')
  round(ctx, x + 1, y + 4, w - 2, h, 5, theme.dark, theme.ink)
  const grad = ctx.createLinearGradient(x, y - 3, x + w * .3, y + h)
  grad.addColorStop(0, fill)
  grad.addColorStop(1, theme.dark)
  ctx.beginPath(); ctx.roundRect(x + 1, y - 3, w - 3, h - 3, 5)
  ctx.fillStyle = grad; ctx.fill()
  ctx.strokeStyle = theme.ink; ctx.lineWidth = 1.4; ctx.stroke()
  line(ctx, '#fff3d45c', 1.8, x + 7, y + 1, x + w - 8, y + 1)
  if (venue === 'wedding') {
    // Carved sandstone arch molding & gold finials along wedding walls
    line(ctx, '#ffd88a68', 1.4, x + 8, y + h - 7, x + w - 8, y + h - 7)
    for (let px = x + 18; px < x + w - 12; px += 42) oval(ctx, px, y + h / 2 - 2, 4, 4, '#ffd48566')
  } else if (venue === 'orbital') {
    // Bulkhead hazard stripes on sci-fi walls
    for (let px = x + 12; px < x + w - 10; px += 22) line(ctx, '#8efce844', 2, px, y + 4, px, y + h - 6)
  } else if (venue === 'metro') {
    // Tiled station wall stripe
    line(ctx, '#ff9f5485', 2.5, x + 6, y + h / 2 - 2, x + w - 6, y + h / 2 - 2)
  }
}

function fixture(ctx: Brush, kind: PropKind, x: number, y: number, w: number, h: number, theme: Theme, venue: VenueMap['rule']['kind']) {
  if (kind === 'dais' && weddingStage.naturalWidth) {
    // Grounded warm golden floor reflection + flanking brass diyas + petals!
    const stageGlow = ctx.createRadialGradient(x + w / 2, y + h, 10, x + w / 2, y + h, w * .62)
    stageGlow.addColorStop(0, '#ffd47a52'); stageGlow.addColorStop(.55, '#d97a5422'); stageGlow.addColorStop(1, '#d97a5400')
    ctx.fillStyle = stageGlow; ctx.fillRect(x - 60, y - 30, w + 120, h + 120)
    oval(ctx, x + w / 2, y + h - 3, w * .48, 14, '#1f0d1ca0')
    ctx.drawImage(weddingStage, x + 2, y - 56, w - 4, h + 52)
    // Flanking ornate floral brass urns & glowing oil lamps
    for (const dx of [x - 10, x + w + 10]) {
      oval(ctx, dx, y + h - 4, 12, 8, '#381a2c')
      oval(ctx, dx, y + h - 7, 10, 6.5, '#e6ae5c')
      oval(ctx, dx, y + h - 9, 6, 4, '#ff9f43')
      shadeBulb(ctx, dx, y + h - 10, 3.8, '#ffe299')
    }
    return
  }
  if (furnish(ctx, kind, x, y, w, h, theme, venue)) return
  const width = w - 8, height = h - 9
  ctx.save()
  ctx.translate(x + 4, y + 4)
  if (kind === 'garden' || kind === 'floral') {
    wallBlock(ctx, 0, 0, width, height, kind === 'garden' ? '#3d634e' : '#8f3d56', theme, venue)
    for (let k = 16; k < width; k += 22) for (let j = 12; j < height; j += 21) {
      oval(ctx, k - 5, j + 2, 11, 6, '#1b3d3b')
      oval(ctx, k + 3, j - 1, 9.5, 5.5, '#689e64')
      oval(ctx, k, j - 3, 5.5, 5, kind === 'garden' ? '#9fd483' : (k + j) % 2 ? '#ffa640' : '#ffdb73')
    }
    if (kind === 'floral') floralTrim(ctx, 0, 0, width, height)
  } else if (kind === 'castle' || kind === 'blocks' || kind === 'rings') {
    // Vibrant oversized wooden alphabet blocks & cardboard castle
    const letters = ['A', 'B', 'C']
    const colors = ['#d97457', '#e0a958', '#5aa8a6']
    for (let i = 0; i < 3; i++) {
      const part = width / 3
      const bx = i * part, by = i === 1 ? 7 : 0, bw = part - 3, bh = height - (i === 1 ? 6 : 1)
      wallBlock(ctx, bx, by, bw, bh, kind === 'castle' ? '#b88b67' : colors[i], theme, venue)
      if (kind === 'castle') {
        round(ctx, bx + bw * .28, by + bh * .45, bw * .44, bh * .42, 8, '#38243b', '#f2cf9e')
        // Masking tape & crayon battlements
        round(ctx, bx + 4, by + 3, bw - 8, 5, 1, '#f0dfc288')
      } else {
        round(ctx, bx + 6, by + 6, bw - 12, bh - 14, 3, '#00000018', '#fff0cf75')
        textAt(ctx, kind === 'rings' ? ['✦', '△', '●'][i] : letters[i], bx + bw / 2, by + bh * .62, '#fff0d1', '900 18px monospace')
      }
    }
  } else {
    wallBlock(ctx, 0, 0, width, height, theme.wall, theme, venue)
  }
  ctx.restore()
}

function weddingFloorDetails(ctx: Brush, rng: () => number) {
  // Royal crimson & plum wedding carpets with double gold borders & intricate lotus mandalas
  const carpets: [number, number, number, number, number][] = [
    [19.5, 25.5, 11.5, 12, 0], [40.5, 26, 9.5, 12, 1], [31.5, 22.5, 7.5, 18.5, 0],
    [19.5, 39, 10.5, 3.2, 1], [39.5, 39, 11.5, 3.2, 1], [23, 12, 24, 9, 0],
  ]
  for (const [tx, ty, tw, th, hue] of carpets) {
    const x = tx * tile, y = ty * tile, w = tw * tile, h = th * tile
    round(ctx, x, y + 5, w, h, 14, '#1b0c1c80')
    round(ctx, x, y, w, h, 14, hue ? '#4d224f' : '#6e2340', '#d9a05b')
    ctx.save()
    ctx.strokeStyle = '#f2c17299'; ctx.lineWidth = 1.6
    ctx.strokeRect(x + 7, y + 7, w - 14, h - 14)
    ctx.setLineDash([3, 3]); ctx.strokeRect(x + 12, y + 12, w - 24, h - 24); ctx.setLineDash([])
    // Gold carpet fringe along horizontal edges
    for (let fx = x + 14; fx < x + w - 14; fx += 8) {
      line(ctx, '#f0c47870', 1, fx, y - 3, fx, y + 1)
      line(ctx, '#f0c47870', 1, fx, y + h - 1, fx, y + h + 3)
    }
    // Lotus medallion centers (spaced generously so it reads as luxurious carpet, not noisy grid)
    for (let q = x + 64; q < x + w - 40; q += 112) for (let v = y + 56; v < y + h - 36; v += 108) {
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4
        const cx = q + Math.cos(a) * 16, cy = v + Math.sin(a) * 13
        oval(ctx, cx, cy, 5.5, 3.2, i % 2 ? '#f09c7f66' : '#ffd27a70')
      }
      oval(ctx, q, v, 5, 4, '#ffd98a')
    }
    ctx.restore()
  }

  // Ceremonial draped wedding guest chairs with gold sashes flanking the Mandap & Dance Floor!
  const chairClusters: [number, number, number, number][] = [
    [20.2, 16.5, 4, 2], [44.2, 16.5, 4, 2], [18.5, 31.5, 3, 2], [46.5, 31.5, 3, 2],
  ]
  for (const [cx, cy, cols, rows] of chairClusters) {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const px = (cx + c * .95) * tile, py = (cy + r * 1.1) * tile
      oval(ctx, px, py + 4, 11, 7, '#1a0c1c68')
      round(ctx, px - 10, py - 9, 20, 18, 4, '#f5e6d0', '#b88363')
      round(ctx, px - 10, py - 9, 20, 6, 3, '#e8cfa9', '#b88363')
      // Crimson-and-gold chair sash bow
      line(ctx, '#b83254', 3.2, px - 9, py - 6, px + 9, py - 6)
      oval(ctx, px, py - 6, 3.2, 2.2, '#ffd47a')
    }
  }

  // Decorative sandstone pillars with marigold garlands at hall corners
  for (const [px, py] of [[19.5, 11.5], [50.2, 11.5], [19.5, 25.5], [50.2, 25.5], [29.5, 37.5], [40.5, 37.5]]) {
    const x = px * tile, y = py * tile
    oval(ctx, x, y + 4, 14, 9, '#1c0e1c78')
    oval(ctx, x, y, 12, 10, '#c78c68')
    oval(ctx, x, y - 2, 9, 7.5, '#f0be88')
    oval(ctx, x, y - 2, 4, 3, '#ff9f43')
  }

  // Scattered celebratory rose & marigold petals along the grand aisle
  for (let i = 0; i < 160; i++) {
    const px = (20 + rng() * 32) * tile
    const py = (15 + rng() * 30) * tile
    oval(ctx, px, py, 2.4, 1.4, i % 3 === 0 ? '#ff6f8b52' : i % 2 ? '#ffaa4458' : '#ffe08252')
  }
}

function metroFloorDetails(ctx: Brush) {
  // Dark recessed railway trackbed + twin steel rails & concrete sleepers along north edge of Platform 02
  const y = 3.0 * tile
  ctx.fillStyle = '#0d1320'
  ctx.fillRect(2 * tile, y, 56 * tile, tile * 1.15)
  for (let sx = 2.4 * tile; sx < 57.5 * tile; sx += 18) {
    ctx.fillStyle = '#263042'; ctx.fillRect(sx, y + 6, 7, tile * .85)
  }
  line(ctx, '#7e97ad', 2.4, 2 * tile, y + 14, 58 * tile, y + 14)
  line(ctx, '#7e97ad', 2.4, 2 * tile, y + 32, 58 * tile, y + 32)
  // Painted floor route lines guiding between concourses and platform
  line(ctx, '#68d4e066', 4, 8 * tile, 11 * tile, 8 * tile, 19 * tile, 52 * tile, 19 * tile, 52 * tile, 11 * tile)
  line(ctx, '#ffab5e66', 4, 22 * tile, 10 * tile, 22 * tile, 18 * tile)
  // Maintenance service bay utility grate & safety stencil
  const mx = 17.5 * tile, my = 18.2 * tile
  round(ctx, mx - 32, my - 18, 64, 36, 4, '#243142', '#708ea388')
  for (let gx = mx - 24; gx <= mx + 24; gx += 8) line(ctx, '#111926', 2, gx, my - 14, gx, my + 14)
  textAt(ctx, 'BAY 04', mx, my + 28, '#ffbe6688', '700 8.5px monospace')
}

function hostelFloorDetails(ctx: Brush) {
  // Dorm room door mats & room number plaques along north corridor & rooms
  for (const [label, tx, ty] of [['301', 15, 4.4], ['302', 20, 4.4], ['303', 25, 4.4], ['304', 31, 4.4], ['305', 37, 4.4]] as const) {
    const x = tx * tile, y = ty * tile
    round(ctx, x - 16, y - 4, 32, 10, 2, '#3d2f2b', '#c49b72')
    textAt(ctx, label, x, y + 4, '#f2d9b6', '700 8px monospace')
  }
  // Common room woven durrie rug & carrom board lounge detail
  const cx = 21.5 * tile, cy = 22.8 * tile
  round(ctx, cx - 54, cy - 34, 108, 68, 6, '#3b5752', '#c9a67788')
  for (let ry = cy - 26; ry <= cy + 26; ry += 13) line(ctx, '#e8c48e33', 2, cx - 48, ry, cx + 48, ry)
  const bx = 24 * tile, by = 14 * tile
  round(ctx, bx - 34, by - 28, 68, 56, 6, '#3b5954', '#c9a677')
  round(ctx, bx - 22, by - 22, 44, 44, 3, '#ebd4ad', '#593c34')
  oval(ctx, bx, by, 8, 8, '#c95e6b88')
  for (const [ox, oy] of [[-17, -17], [17, -17], [-17, 17], [17, 17]]) oval(ctx, bx + ox, by + oy, 3, 3, '#261e29')
}

function toyFloorDetails(ctx: Brush, rng: () => number) {
  // Curving wooden toy train track loop in Tiny Railway!
  const tx = 31.5 * tile, ty = 15.5 * tile
  ctx.save()
  ctx.strokeStyle = '#c99768'; ctx.lineWidth = 12
  ctx.beginPath(); ctx.ellipse(tx, ty, 3.6 * tile, 6.2 * tile, 0, 0, Math.PI * 2); ctx.stroke()
  ctx.strokeStyle = '#784e3d'; ctx.lineWidth = 12; ctx.setLineDash([4, 10])
  ctx.beginPath(); ctx.ellipse(tx, ty, 3.6 * tile, 6.2 * tile, 0, 0, Math.PI * 2); ctx.stroke()
  ctx.setLineDash([])
  ctx.strokeStyle = '#f2cca0'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.ellipse(tx, ty, 3.6 * tile - 4, 6.2 * tile - 4, 0, 0, Math.PI * 2); ctx.stroke()
  ctx.beginPath(); ctx.ellipse(tx, ty, 3.6 * tile + 4, 6.2 * tile + 4, 0, 0, Math.PI * 2); ctx.stroke()
  ctx.restore()
  // Giant Floor Piano Mat keys near the Piano Mat station!
  const px = 20.5 * tile, py = 30.2 * tile
  round(ctx, px, py - 14, 180, 44, 5, '#2b243b', '#f2cf9e')
  for (let k = 0; k < 10; k++) {
    round(ctx, px + 4 + k * 17.2, py - 11, 15.5, 38, 2, '#f7f0e2', '#473c57')
  }
  for (const bIdx of [0, 1, 3, 4, 5, 7, 8]) {
    round(ctx, px + 14 + bIdx * 17.2, py - 11, 10, 23, 2, '#282238')
  }
  // Scattered colorful crayons & toy marbles on carpet
  const crayonColors = ['#ff7878', '#ffd166', '#66d9b8', '#78a8ff']
  for (let i = 0; i < 24; i++) {
    const cx = (12 + rng() * 18) * tile, cy = (15 + rng() * 15) * tile
    line(ctx, crayonColors[i % crayonColors.length], 3, cx, cy, cx + 12, cy + (rng() - .5) * 10)
  }
}

function orbitalFloorDetails(ctx: Brush) {
  // Glowing cyan navigation deck strips connecting Command, Cargo, Hydroponics & Pod Bay
  line(ctx, '#6efce450', 3, 9 * tile, 11 * tile, 22 * tile, 11 * tile, 22 * tile, 38 * tile)
  line(ctx, '#6efce450', 3, 22 * tile, 11 * tile, 35 * tile, 11 * tile)
  line(ctx, '#ffd17a55', 3, 19 * tile, 34 * tile, 19 * tile, 39 * tile)
  // Warning chevron strip across Pod Bay entrance
  for (let xx = 15 * tile; xx < 23 * tile; xx += 16) {
    line(ctx, '#ffc85780', 3.5, xx, 34.4 * tile, xx + 7, 34.9 * tile)
  }
}
