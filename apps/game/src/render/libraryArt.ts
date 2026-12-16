import { library } from '../../../../packages/content/src/library.ts'
import { random } from '../../../../packages/shared/src/core.ts'
import { contains } from '../../../../packages/shared/src/map.ts'
import type { Prop } from '../../../../packages/shared/src/map.ts'

export const tile = 42
export type Brush = CanvasRenderingContext2D
export function round(ctx: Brush, x: number, y: number, w: number, h: number, r: number, color: string, border?: string) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2))
  ctx.fillStyle = color
  ctx.fill()
  if (border) { ctx.strokeStyle = border; ctx.stroke() }
}
export function oval(ctx: Brush, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}
export function line(ctx: Brush, color: string, width: number, ...xy: number[]) {
  ctx.beginPath()
  ctx.moveTo(xy[0], xy[1])
  for (let i = 2; i < xy.length; i += 2) ctx.lineTo(xy[i], xy[i + 1])
  ctx.lineCap = 'round'
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}
export function textAt(ctx: Brush, text: string, x: number, y: number, color: string, font: string) {
  ctx.fillStyle = color
  ctx.font = font
  ctx.textAlign = 'center'
  ctx.fillText(text, x, y)
}

const wood = ['#735047', '#6c5049', '#78554a', '#684840', '#6f4e44', '#805b4d']
const slate = ['#524c57', '#4c4652', '#5b5260', '#514752', '#58515c', '#544858']
const jade = ['#505b59', '#495552', '#535a56', '#515f59', '#56615a', '#4a5351']
const rose = ['#674951', '#63454c', '#6b4d55', '#6d4d50', '#62424a', '#6f4d54']
const books = ['#ae614c', '#9f7550', '#57706d', '#71556e', '#b38965', '#5b6383', '#73434d', '#80916b']

function grain(ctx: Brush, x: number, y: number, w: number, h: number, rng: () => number, count: number) {
  for (let n = 0; n < count; n++) {
    const px = x + rng() * w, py = y + rng() * h
    ctx.fillStyle = rng() > .5 ? '#f4c19b14' : '#17162222'
    ctx.fillRect(px, py, 1 + rng() * 6, rng() > .9 ? 2 : 1)
  }
}

function floor(ctx: Brush, rng: () => number) {
  for (let y = 0; y < library.height; y++) for (let x = 0; x < library.width; x++) {
    const room = library.rooms.find(p => contains(p, x, y))
    if (!room) continue
    const px = x * tile, py = y * tile
    const colors = { oak: wood, slate, jade, rose }[room.hue]
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)]
    ctx.fillRect(px, py, tile + .2, tile + .2)
    if (room.hue === 'oak' || room.hue === 'rose') {
      for (const offset of [1, 14, 27]) {
        line(ctx, '#231b2870', 1, px, py + offset, px + tile, py + offset)
        const seam = px + Math.floor(rng() * 38)
        line(ctx, '#29202d68', 1, seam, py + offset, seam, py + offset + 12)
        line(ctx, '#ffd0a117', 1, px + 2, py + offset + 2, px + tile - 1, py + offset + 2)
      }
    } else {
      ctx.strokeStyle = '#292834a0'
      ctx.strokeRect(px, py, tile, tile)
      ctx.strokeStyle = '#ffe0b421'
      ctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4)
      if ((x + y) % 2 === 0) {
        ctx.save()
        ctx.translate(px + 21, py + 21)
        ctx.rotate(Math.PI / 4)
        ctx.strokeStyle = '#dfbe973b'
        ctx.strokeRect(-7, -7, 14, 14)
        ctx.restore()
      }
    }
    grain(ctx, px, py, tile, tile, rng, 20)
    if (!library.rooms.some(p => contains(p, x, y - 1))) {
      ctx.fillStyle = '#302536'
      ctx.fillRect(px, py, tile, 9)
      ctx.fillStyle = '#987264'
      ctx.fillRect(px, py + 8, tile, 2)
    }
    if (!library.rooms.some(p => contains(p, x, y + 1))) {
      ctx.fillStyle = '#1a1826'
      ctx.fillRect(px, py + 35, tile, 7)
      ctx.fillStyle = '#654e58'
      ctx.fillRect(px, py + 33, tile, 2)
    }
  }
}

function rug(ctx: Brush, x: number, y: number, w: number, h: number, color: string, rng: () => number) {
  round(ctx, x - 3, y + 4, w + 6, h, 6, '#19141e91')
  round(ctx, x, y, w, h, 5, color)
  for (const n of [4, 10, 14]) {
    ctx.lineWidth = 1.5
    round(ctx, x + n, y + n, w - n * 2, h - n * 2, 3, '#00000000', n === 10 ? '#e1ac766e' : '#e1ac764d')
  }
  for (let u = 23; u < w - 18; u += 24) {
    ctx.save()
    ctx.translate(x + u, y + h / 2)
    ctx.rotate(Math.PI / 4)
    ctx.strokeStyle = '#d4976c4f'
    ctx.strokeRect(-7, -7, 14, 14)
    ctx.strokeRect(-11, -11, 22, 22)
    ctx.restore()
  }
  grain(ctx, x + 5, y + 5, w - 10, h - 10, rng, Math.ceil(w * h / 105))
}

function windowBay(ctx: Brush, x: number, y: number, w: number) {
  const glass = ctx.createLinearGradient(x, y, x, y + 42)
  glass.addColorStop(0, '#2d3e68')
  glass.addColorStop(1, '#617da4')
  ctx.fillStyle = '#352d3e'
  ctx.fillRect(x - 5, y - 5, w + 10, 44)
  round(ctx, x, y, w, 31, 2, '#111525', '#927b75')
  ctx.fillStyle = glass
  ctx.fillRect(x + 4, y + 3, w - 8, 24)
  for (let i = x + 11; i < x + w - 5; i += 16) {
    line(ctx, '#b7d8f671', 1, i, y + 4, i - 8, y + 25)
    ctx.fillStyle = '#292e4b'
    if ((i - x - 11) % 32 === 0) ctx.fillRect(i, y + 1, 3, 28)
  }
  line(ctx, '#927a78', 2, x - 2, y + 32, x + w + 2, y + 32)
  ctx.beginPath()
  ctx.moveTo(x + 2, y + 30)
  ctx.lineTo(x + w, y + 30)
  ctx.lineTo(x + w + 32, y + 122)
  ctx.lineTo(x + 35, y + 122)
  ctx.closePath()
  const wash = ctx.createLinearGradient(x, y + 30, x, y + 122)
  wash.addColorStop(0, '#91cfff36')
  wash.addColorStop(1, '#91cfff00')
  ctx.fillStyle = wash
  ctx.fill()
}

function architecture(ctx: Brush) {
  for (const wall of library.walls) {
    const x = wall.x * tile, y = wall.y * tile, w = wall.w * tile, h = wall.h * tile
    round(ctx, x + 4, y + 7, w + 4, h + 8, 4, '#211825a8')
    round(ctx, x, y - 6, w, h + 8, 4, '#332a39', '#282030')
    round(ctx, x + 3, y - 6, w - 6, h - 1, 3, '#66545c', '#907064')
    ctx.fillStyle = '#896b6a'
    ctx.fillRect(x + 6, y - 2, w - 12, 3)
    for (let yy = y + 8; yy < y + h - 2; yy += 14) {
      line(ctx, '#413747', 1, x + 6, yy, x + w - 6, yy)
      const xx = x + (yy % 3 === 1 ? .32 : .68) * w
      line(ctx, '#3e3443', 1, xx, yy - 13, xx, yy)
    }
  }
}

function prop(ctx: Brush, p: Prop, rng: () => number) {
  const x = p.x * tile + 2, y = p.y * tile + 2, w = p.w * tile - 4, h = p.h * tile - 4
  const ink = '#251923'
  ctx.lineWidth = 2
  round(ctx, x + 3, y + 9, w + 4, h + 4, 7, '#201723b3')
  const shelf = p.kind === 'shelf' || p.kind === 'cabinet' || p.kind === 'bench'
  if (shelf) {
    ctx.save()
    const vertical = h > w
    ctx.translate(x + (vertical ? w : 0), y)
    if (vertical) ctx.rotate(Math.PI / 2)
    const aw = vertical ? h : w, ah = vertical ? w : h
    const tones = [['#59323a', '#b17b5d'], ['#47323f', '#997563'], ['#563940', '#aa7456']][p.shade ?? 0]
    round(ctx, 0, -2, aw, ah + 3, 4, tones[0], ink)
    round(ctx, 3, 0, aw - 6, ah - 10, 3, tones[1], '#452b34')
    for (const offset of [6, ah - 17]) {
      round(ctx, 6, offset, aw - 12, 9, 1, '#312534', '#784d4c')
      for (let j = 8; j < aw - 11; j += 7) {
        const top = offset + rng() * 4
        round(ctx, j, top, 4 + rng() * 2, 7 - (top - offset), 1, books[Math.floor(rng() * books.length)])
        line(ctx, '#fbd3a950', 1, j + 1, top + 1, j + 3, top + 1)
      }
    }
    const fascia = ctx.createLinearGradient(0, ah - 20, 0, ah)
    fascia.addColorStop(0, '#59414b'); fascia.addColorStop(1, '#271c2d')
    ctx.fillStyle = fascia; ctx.fillRect(4, ah - 7, aw - 8, 9)
    if (p.kind === 'cabinet') {
      round(ctx, 3, 3, aw - 6, ah - 10, 2, '#937256', '#422b31')
      for (let j = 13; j < aw - 7; j += 14) {
        round(ctx, j - 5, 8, 10, 10, 2, '#765348', '#b49062')
        round(ctx, j - 3, 9, 6, 3, 1, '#e3cba1')
        line(ctx, '#d5a26c', 1, j - 3, 15, j + 3, 15)
      }
    }
    line(ctx, '#e0a77a8c', 2, 4, 2, aw - 5, 2)
    line(ctx, '#261b29', 2, 3, ah - 5, aw - 3, ah - 5)
    ctx.restore()
    return
  }
  if (p.kind === 'planter') {
    oval(ctx, x + w / 2, y + h * .64, w * .33, h * .27, '#b07958')
    oval(ctx, x + w / 2, y + h * .56, w * .31, h * .23, '#473135')
    for (let i = 0; i < 8; i++) {
      ctx.save()
      ctx.translate(x + w / 2, y + h / 2)
      ctx.rotate(i * Math.PI / 4)
      oval(ctx, 7, 0, 13, 4.5, ['#5e705d', '#94a36d', '#738961'][i % 3])
      line(ctx, '#bed08a70', .9, 0, 0, 14, 0)
      ctx.restore()
    }
    return
  }
  if (p.kind === 'globe') {
    const cx = x + w / 2, cy = y + h / 2
    oval(ctx, cx, cy + 12, 33, 25, '#563a41')
    oval(ctx, cx, cy + 8, 29, 24, '#aa795e')
    oval(ctx, cx, cy, 24, 24, '#274751')
    oval(ctx, cx - 4, cy - 4, 19, 18, '#426f75')
    ctx.strokeStyle = '#eac68f'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(cx, cy, 27, 15, -.52, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = '#c9c598a0'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.ellipse(cx, cy, 11, 22, -.52, 0, Math.PI * 2)
    ctx.stroke()
    oval(ctx, cx - 8, cy - 6, 7, 4, '#adbc86')
    oval(ctx, cx + 3, cy + 5, 6, 10, '#adbc86')
    return
  }
  if (p.kind === 'ladder') {
    for (const u of [.27, .73]) line(ctx, '#bb865f', 5, x + w * u, y + 1, x + w * u, y + h - 3)
    for (let j = y + 8; j < y + h - 3; j += 12) line(ctx, '#e5af7e', 3, x + w * .24, j, x + w * .76, j)
    return
  }
  if (p.kind === 'pillar') {
    round(ctx, x, y + 1, w, h + 1, 4, '#352941', '#2c2335')
    round(ctx, x + 4, y - 5, w - 8, h - 1, 3, '#8b7480', '#4a3b51')
    round(ctx, x + 8, y - 1, w - 16, h - 10, 2, '#655467', '#b79a89')
    return
  }
  const cart = p.kind === 'cart'
  round(ctx, x, y, w, h, 6, '#563447', ink)
  const grainShade = ctx.createLinearGradient(x, y - 7, x + w * .28, y + h)
  grainShade.addColorStop(0, cart ? '#879f9f' : '#d1a16f')
  grainShade.addColorStop(.52, cart ? '#546a71' : '#a67354')
  grainShade.addColorStop(1, cart ? '#374d5b' : '#684356')
  ctx.beginPath(); ctx.roundRect(x + 2, y - 5, w - 4, h - 1, 4)
  ctx.fillStyle = grainShade; ctx.fill(); ctx.save(); ctx.clip()
  if (!cart) for (let dy = 0; dy < h; dy += 4) {
    const start = rng() * w * .6
    line(ctx, '#f0b88826', .7, x + start, y + dy, x + start + 22 + rng() * w * .28, y + dy - 1)
  }
  ctx.restore()
  line(ctx, cart ? '#8fa19b' : '#d3a475', 2, x + 6, y - 3, x + w - 6, y - 3)
  if (cart) {
    oval(ctx, x + 4, y + h, 3, 4, '#221a25')
    oval(ctx, x + w - 4, y + h, 3, 4, '#221a25')
  }
  for (let i = 8; i < w - 10; i += 25) {
    const j = 5 + rng() * (h - 21)
    round(ctx, x + i, y + j, 15, 11, 1, i % 2 ? '#d7ba97' : books[Math.floor(rng() * books.length)], '#573746')
    line(ctx, '#8f6c66', 1, x + i + 3, y + j + 4, x + i + 11, y + j + 4)
  }
  if (p.kind === 'study') {
    // Reading desk chairs tucked around mahogany study tables
    for (const cx of [x + w * .28, x + w * .74]) {
      round(ctx, cx - 8, y + h + 1, 16, 10, 3, '#543544', '#261a29')
      round(ctx, cx - 6, y + h + 3, 12, 6, 2, '#7d4d58')
    }
    oval(ctx, x + w * .68, y + h * .38, 9, 7, '#4f7a6d')
    oval(ctx, x + w * .68, y + h * .32, 8.5, 4.5, '#a8c76b')
    const lx = x + w * .68, ly = y + h * .31
    const pool = ctx.createRadialGradient(lx, ly, 0, lx, ly, 38)
    pool.addColorStop(0, '#ffe39eb8'); pool.addColorStop(.45, '#b6e6a138'); pool.addColorStop(1, '#ffdd9600')
    ctx.fillStyle = pool; ctx.fillRect(lx - 38, ly - 38, 76, 76)
    oval(ctx, lx, ly - 2, 8, 4, '#548a78')
    line(ctx, '#fff3c4', 1.6, lx - 5, ly, lx + 6, ly)
  }
}

export function paintLibrary(compact: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = library.width * tile
  canvas.height = library.height * tile
  const ctx = canvas.getContext('2d')!
  const rng = random(401244)
  ctx.fillStyle = '#171422'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  floor(ctx, rng)
  rug(ctx, 12.9 * tile, 14 * tile, 12.2 * tile, 6.9 * tile, '#614051', rng)
  rug(ctx, 2.0 * tile, 13.7 * tile, 8.5 * tile, 4.7 * tile, '#70474c', rng)
  rug(ctx, 14.2 * tile, 22.2 * tile, 11.5 * tile, 2.25 * tile, '#565064', rng)
  rug(ctx, 29.5 * tile, 19.65 * tile, 6.1 * tile, 3.15 * tile, '#5f424f', rng)
  rug(ctx, 19.5 * tile, 4.9 * tile, 2.4 * tile, 7.7 * tile, '#584456', rng)
  for (const [x, y, width] of [[2.4, 2, 5.6], [15, 1, 2.8], [20, 1, 3.9], [29.2, 3, 4], [34.1, 3, 3.6]]) {
    windowBay(ctx, x * tile, y * tile, width * tile)
  }
  // Ornate brass-and-amber border plaque for the Midnight Library Quiet Zone
  const quiet = library.quiet
  round(ctx, quiet.x * tile + 2, quiet.y * tile + 3, quiet.w * tile - 6, quiet.h * tile - 6, 8, '#ffc86f0d')
  ctx.setLineDash([6, 5])
  ctx.lineWidth = 1.6
  ctx.strokeStyle = '#ffd27fb8'
  ctx.strokeRect(quiet.x * tile + 4, quiet.y * tile + 5, quiet.w * tile - 10, quiet.h * tile - 10)
  ctx.setLineDash([])
  for (const [label, x, y] of [['NORTH STACKS', 20.5, 6.25], ['ATRIUM', 20, 18.3], ['BOOK RETURNS', 19.8, 27],
      ['QUIET  ·  DOUBLE DEBT', 34, 16.85], ['READING ROOM', 6.6, 16.5], ['SERVICE HALL', 33.8, 21.8]] as const) {
    textAt(ctx, label, x * tile, y * tile, '#e5bb917d', '700 11px monospace')
  }
  for (let n = 0; n < 120; n++) {
    const px = rng() * canvas.width, py = rng() * canvas.height
    if (!library.rooms.some(p => contains(p, px / tile, py / tile))) continue
    if (n % 3 === 0) {
      ctx.save()
      ctx.translate(px, py)
      ctx.rotate(rng() * Math.PI * 2)
      round(ctx, 0, 0, 9, 6, 1, '#d0ae8d78')
      line(ctx, '#765862ad', .8, 2, 2, 6, 2)
      ctx.restore()
    } else oval(ctx, px, py, 1.6, 1.1, '#e8a98044')
  }
  architecture(ctx)
  for (const p of library.props) prop(ctx, p, rng)
  for (const lamp of library.lamps) {
    const x = lamp.x * tile, y = lamp.y * tile
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 105)
    glow.addColorStop(0, '#ffce7c65')
    glow.addColorStop(.32, '#ebb06335')
    glow.addColorStop(1, '#ea8a4500')
    ctx.fillStyle = glow
    ctx.fillRect(x - 105, y - 105, 210, 210)
    oval(ctx, x, y + 5, 7, 3, '#34232b')
    oval(ctx, x, y + 2, 6, 4, '#9a684a')
    oval(ctx, x, y, 5, 4, '#ffd68d')
    oval(ctx, x - 1, y - 1, 2.6, 2, '#fff0bf')
  }
  if (compact) {
    round(ctx, tile + 3, 2 * tile + 5, 6 * tile - 6, 4 * tile - 9, 5, '#231c2c', '#463744')
    textAt(ctx, 'WEST GALLERY CLOSED', 4 * tile, 4 * tile, '#b59483', '700 11px monospace')
  }
  return canvas
}
