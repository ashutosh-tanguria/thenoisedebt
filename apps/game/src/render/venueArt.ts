import { random } from '../../../../packages/shared/src/core.ts'
import type { Grid, PropKind, Rect, VenueMap } from '../../../../packages/shared/src/map.ts'
import { line, oval, round, textAt, tile } from './libraryArt.ts'
import type { Brush } from './libraryArt.ts'
import { floralTrim, furnish } from './venueDecor.ts'

export const weddingStage = new Image()
weddingStage.src = `/art/wedding-mandap.webp`

const themes = {
  hostel: { night: '#16282b', floors: ['#66503c', '#495553', '#55505c', '#425d49'], wall: '#647466', dark: '#283c38', light: '#e5f4a2', ink: '#26392e' },
  metro: { night: '#111b2d', floors: ['#555863', '#374a65', '#544957', '#3f6069'], wall: '#5b7790', dark: '#27384d', light: '#ffb95f', ink: '#1c3147' },
  wedding: { night: '#291527', floors: ['#705038', '#4c3048', '#643d55', '#384e43'], wall: '#a36a55', dark: '#4f273e', light: '#ffe08c', ink: '#482837' },
  orbital: { night: '#101625', floors: ['#406170', '#3c526b', '#515773', '#385d68'], wall: '#9caaba', dark: '#324b61', light: '#95ffee', ink: '#263b51' },
  toy: { night: '#1c1e37', floors: ['#725b57', '#51485d', '#66527c', '#416265'], wall: '#ca926e', dark: '#5d4454', light: '#ffcd8c', ink: '#382b48' },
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
  if (map.rule.kind === 'orbital') for (let i = 0; i < 900; i++) {
    oval(ctx, rng() * canvas.width, rng() * canvas.height, .4 + rng() * 1.3, .5, i % 13 === 0 ? '#afdfe4' : '#65849a73')
  }
  for (const room of map.rooms) drawRoom(ctx, room, map.rule.kind, theme, rng)
  if (map.rule.kind === 'wedding') weddingFloor(ctx, rng)
  // Trace the real collision outline, including wings closed for small rooms.
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
    const cell = y * map.width + x
    if (grid.solid[cell] || !grid.solid[cell + map.width]) continue
    const left = x * tile, top = (y + 1) * tile
    ctx.fillStyle = theme.dark
    ctx.fillRect(left, top, tile, 8)
    ctx.fillStyle = theme.wall
    ctx.fillRect(left, top, tile, 2)
  }
  for (const wall of [...map.walls, ...(map.closures?.compact ?? []).filter(r => grid.solid[r.y * map.width + r.x])]) {
    const { x, y, w, h } = pixels(wall)
    block(ctx, x, y, w, h, theme.wall, theme)
  }
  for (const prop of map.props) {
    const { x, y, w, h } = pixels(prop)
    fixture(ctx, prop.kind, x, y, w, h, theme, map.rule.kind)
  }
  for (const lamp of map.lamps) {
    const x = lamp.x * tile, y = lamp.y * tile
    const radius = map.rule.kind === 'wedding' ? 130 : 108
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius)
    glow.addColorStop(0, theme.light + '59')
    glow.addColorStop(.38, theme.light + '24')
    glow.addColorStop(1, theme.light + '00')
    ctx.fillStyle = glow
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    oval(ctx, x, y + 1, 22, 13, `${theme.light}25`)
    if (map.rule.kind === 'wedding') {
      for (let j = -2; j <= 2; j++) oval(ctx, x + j * 5, y + Math.abs(j) * 1.6, 1.8, 1.7, '#ffedb5')
    } else round(ctx, x - 9, y - 3, 18, 5, 2, theme.light, theme.ink)
  }
  if (map.rule.kind === 'toy') for (const pad of map.rule.pads) {
    oval(ctx, pad.x * tile, pad.y * tile, 18, 12, '#e88856')
    oval(ctx, pad.x * tile, pad.y * tile - 2, 12, 6, '#f9b672')
    textAt(ctx, '≈', pad.x * tile, pad.y * tile + 3, '#4b334f', '900 15px sans-serif')
  }
  if (map.rule.kind === 'wedding') {
    const { console, procession } = map.rule
    line(ctx, '#ffd99875', 3, procession[0].x * tile, procession[0].y * tile, procession[1].x * tile, procession[1].y * tile)
    const x = console.x * tile, y = console.y * tile
    furnish(ctx, 'desk', x - 24, y - 25, 48, 32, theme, 'wedding')
    textAt(ctx, 'DJ CONSOLE', console.x * tile, console.y * tile + 18, theme.light, '800 10px monospace')
  }
  if (map.rule.kind === 'orbital') for (const lock of map.rule.airlocks) for (const point of [lock.inside, lock.outside]) {
    const x = point.x * tile, y = point.y * tile
    round(ctx, x - 21, y - 19, 42, 38, 4, '#364866', '#97b6c0')
    oval(ctx, x, y - 2, 11, 10, '#252c44')
    line(ctx, theme.light, 2, x - 8, y - 2, x + 8, y - 2)
    textAt(ctx, 'AIRLOCK', x, y + 15, '#d8ede1', '700 8px monospace')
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
  const ambient = ctx.createLinearGradient(x, y, x + w * .22, y + h)
  ambient.addColorStop(0, theme.dark)
  ambient.addColorStop(.42, tone)
  ambient.addColorStop(.86, tone)
  ambient.addColorStop(1, theme.dark)
  ctx.fillStyle = ambient
  ctx.fillRect(x, y, w, h)
  const gap = venue === 'toy' || venue === 'wedding' ? 84 : 42
  for (let gy = y; gy < y + h; gy += gap) for (let gx = x; gx < x + w; gx += gap) {
    ctx.fillStyle = rng() > .5 ? '#ffffff06' : '#090f2210'
    ctx.fillRect(gx, gy, gap, gap)
    ctx.strokeStyle = '#12142513'
    ctx.lineWidth = 1
    ctx.strokeRect(gx + .5, gy + .5, gap - 1, gap - 1)
    if (venue === 'toy' && room.hue === 'rose') {
      oval(ctx, gx + 42, gy + 42, 18, 16, '#dfa6d03a')
      oval(ctx, gx + 42, gy + 42, 10, 9, '#c879ac45')
    }
    if (venue === 'orbital') {
      line(ctx, '#a8e5ed40', 1, gx + 3, gy + 33, gx + 3, gy + 5, gx + 35, gy + 5)
      oval(ctx, gx + 7, gy + 8, 1.5, 1.5, '#b8eae69c')
    }
    if (venue === 'hostel' && room.hue === 'oak') {
      for (const offset of [5, 13, 22, 31]) line(ctx, '#d2b6922b', 1, gx + rng() * 8, gy + offset, gx + 42, gy + offset)
    }
    if (venue === 'toy' && room.hue === 'rose') {
      ctx.strokeStyle = '#f9d2b238'; ctx.setLineDash([3, 5]); ctx.strokeRect(gx + 4, gy + 4, gap - 8, gap - 8); ctx.setLineDash([])
      for (let petal = 0; petal < 8; petal++) {
        const angle = petal * Math.PI / 4
        oval(ctx, gx + 42 + Math.cos(angle) * 14, gy + 42 + Math.sin(angle) * 10, 4, 3, '#ffe0aa4a')
      }
    }
    if (venue === 'wedding' && room.hue === 'rose') {
      line(ctx, '#ffd09434', 1.7, gx + 12, gy + 42, gx + 42, gy + 12, gx + 72, gy + 42, gx + 42, gy + 72, gx + 12, gy + 42)
      oval(ctx, gx + 42, gy + 42, 5, 5, '#e0a85a62')
    }
  }
  ctx.strokeStyle = '#f8dae04d'
  ctx.lineWidth = venue === 'metro' ? 4 : 2
  ctx.strokeRect(x + 7, y + 7, w - 14, h - 14)
  if (venue === 'metro') {
    const track = y + 18
    line(ctx, theme.light, 5, x + 7, track, x + w - 7, track)
    for (let i = x + 16; i < x + w - 8; i += 17) line(ctx, '#262939', 2, i, track - 4, i + 4, track + 4)
  }
  for (let i = 0; i < w * h / 730; i++) {
    const xx = x + rng() * w, yy = y + rng() * h
    line(ctx, i % 2 ? '#ecceaa19' : '#18122627', .8, xx, yy, xx + 2 + rng() * 8, yy)
  }
  ctx.restore()
  textAt(ctx, room.name, x + w * .53, y + 35, '#e6dfd6bc', '800 13px monospace')
}

function block(ctx: Brush, x: number, y: number, w: number, h: number, fill: string, theme: Theme, soft = 5) {
  round(ctx, x + 3, y + 9, w, h, soft, '#100e2170')
  round(ctx, x + 1, y + 4, w - 2, h - 1, soft, theme.dark, theme.ink)
  round(ctx, x + 1, y - 2, w - 3, h - 4, soft, fill, theme.ink)
  line(ctx, '#1b142a51', 2, x + 7, y + h - 5, x + w - 8, y + h - 5)
  line(ctx, '#fff2d256', 2, x + 7, y + 3, x + w - 8, y + 3)
}

function fixture(ctx: Brush, kind: PropKind, x: number, y: number, w: number, h: number, theme: Theme, venue: VenueMap['rule']['kind']) {
  if (kind === 'dais' && weddingStage.naturalWidth) {
    oval(ctx, x + w / 2, y + h - 5, w * .49, 13, '#20101db8')
    ctx.drawImage(weddingStage, x + 4, y - 53, w - 8, h + 48)
    return
  }
  if (furnish(ctx, kind, x, y, w, h, theme, venue)) return
  const width = w - 8, height = h - 9
  ctx.save()
  ctx.translate(x + 4, y + 4)
  if (kind === 'garden' || kind === 'floral') {
    block(ctx, 0, 0, width, height, kind === 'garden' ? '#4c6254' : '#97545c', theme, 10)
    for (let k = 16; k < width; k += 24) for (let j = 12; j < height; j += 23) {
      oval(ctx, k - 5, j + 1, 11, 5, '#203f41')
      oval(ctx, k + 4, j - 1, 9, 5, '#729c69')
      oval(ctx, k, j - 3, 5, 5, kind === 'garden' ? '#a2b881' : '#ffb36d')
    }
    if (kind === 'floral') floralTrim(ctx, 0, 0, width, height)
  } else if (kind === 'bed' || kind === 'pod' || kind === 'plush') {
    block(ctx, 0, 0, width, height, kind === 'bed' ? '#b67676' : kind === 'pod' ? '#7ea6ad' : '#d598a0', theme, 14)
    round(ctx, 8, 6, width - 17, height * .35, 12, kind === 'pod' ? '#293a58' : '#f0d8b4', theme.dark)
    round(ctx, 8, height * .48, width - 17, height * .41, 8, kind === 'bed' ? '#678680' : '#675c83', theme.dark)
    line(ctx, '#fff1c98c', 2, 12, height * .57, width - 14, height * .57)
  } else if (kind === 'train' || kind === 'toytrain') {
    block(ctx, 0, 0, width, height, kind === 'train' ? '#8299a9' : '#ba594e', theme, 12)
    const vertical = height > width
    for (let i = 14; i < (vertical ? height : width) - 12; i += 27) {
      const a = vertical ? 6 : i, d = vertical ? i : 5
      round(ctx, a, d, vertical ? width - 14 : 20, vertical ? 17 : height - 14, 3, '#273e55', '#bfd5d6')
      line(ctx, '#7bd0de7a', 2, a + 3, d + 3, a + 11, d + 3)
    }
  } else if (kind === 'fabric' || kind === 'dais') {
    block(ctx, 0, 0, width, height, kind === 'dais' ? '#ae8050' : '#9e5374', theme)
    for (let i = 10; i < width - 6; i += 14) {
      line(ctx, '#4f213d85', 4, i, 7, i + 4, height - 6)
      oval(ctx, i + 2, 10, 2.5, 2.5, '#ffd991')
    }
  } else if (kind === 'castle' || kind === 'blocks' || kind === 'rings') {
    for (let i = 0; i < 3; i++) {
      const part = width / 3
      const color = ['#c87b58', '#cd9c60', '#5fa09f'][i]
      block(ctx, i * part, i === 1 ? 8 : 0, part - 2, height - (i === 1 ? 6 : 1), color, theme, kind === 'rings' ? 13 : 3)
      if (kind === 'castle') round(ctx, i * part + part * .33, height / 2, part * .26, height * .28, 8, '#483246')
      else textAt(ctx, ['✦', '△', '●'][i], (i + .5) * part, height * .57, '#f7d9ac', '800 17px monospace')
    }
  } else {
    const color = ['lab', 'solar', 'turnstile', 'kiosk', 'signal', 'tank'].includes(kind) ? '#668896' :
      ['laundry', 'notice', 'locker', 'buffet'].includes(kind) ? '#9b8069' : theme.wall
    block(ctx, 0, 0, width, height, color, theme)
    for (let i = 10; i < width - 8; i += 25) {
      if (['table', 'buffet', 'dhol', 'tank', 'laundry'].includes(kind)) {
        oval(ctx, i + 3, height / 2, 8, Math.min(12, height / 3), kind === 'dhol' ? '#dc9258' : '#d4c9a9')
        oval(ctx, i + 3, height / 2, 4, 4, theme.dark)
      } else {
        round(ctx, i, 7, 15, height - 17, 2, theme.dark, theme.ink)
        line(ctx, '#c7cbaa8a', 1.4, i + 3, 12, i + 11, 12)
        oval(ctx, i + 6, height - 13, 2, 1.7, theme.light)
      }
    }
  }
  ctx.restore()
}

function weddingFloor(ctx: Brush, rng: () => number) {
  for (const [tx, ty, tw, th, hue] of [[19, 27, 11, 11, 0], [42, 28, 9, 11, 1], [31, 24, 8, 19, 0], [20, 39, 10, 3, 1], [39, 39, 12, 3, 1]]) {
    const x = tx * tile, y = ty * tile, w = tw * tile, h = th * tile
    round(ctx, x, y + 5, w, h, 19, '#20152678')
    round(ctx, x, y, w, h, 19, hue ? '#472a51' : '#662d48', '#ac765d')
    ctx.save()
    ctx.strokeStyle = '#d09b6488'; ctx.lineWidth = 1.5
    ctx.strokeRect(x + 7, y + 7, w - 14, h - 14)
    ctx.setLineDash([2, 3]); ctx.strokeRect(x + 12, y + 12, w - 24, h - 24); ctx.setLineDash([])
    for (let q = x + 38; q < x + w - 20; q += 75) for (let v = y + 38; v < y + h - 20; v += 74) {
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4
        const cx = q + Math.cos(a) * 14, cy = v + Math.sin(a) * 11
        oval(ctx, cx, cy, 5, 3, i % 2 ? '#e7977c73' : '#f9c47b78')
        line(ctx, '#c7916868', 1, q, v, cx, cy)
      }
      oval(ctx, q, v, 4, 3, '#f9c990')
    }
    ctx.restore()
    for (let i = 0; i < w * h / 340; i++) oval(ctx, x + 14 + rng() * (w - 28), y + 14 + rng() * (h - 28), 1.55, .65, '#ffdca02b')
  }
}
