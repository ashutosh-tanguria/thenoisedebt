import type { PropKind, VenueMap } from '../../../../packages/shared/src/map.ts'
import { line, oval, round, textAt } from './libraryArt.ts'
import type { Brush } from './libraryArt.ts'

type Material = { dark: string; light: string; ink: string }

function panel(ctx: Brush, x: number, y: number, w: number, h: number, light: string, mid: string, dark: string, radius = 5) {
  round(ctx, x + 3, y + 8, w, h, radius, '#0f0c1ca8')
  round(ctx, x, y + 4, w, h, radius, dark, '#1d1629')
  const shade = ctx.createLinearGradient(x, y, x + w * .35, y + h)
  shade.addColorStop(0, light); shade.addColorStop(.4, mid); shade.addColorStop(1, dark)
  ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.min(radius, w / 2, h / 2)); ctx.fillStyle = shade; ctx.fill()
  ctx.strokeStyle = '#1b1428'; ctx.lineWidth = 1.3; ctx.stroke()
  line(ctx, '#fff5d664', 1.2, x + 5, y + 2, x + w - 5, y + 2)
}

export function shadeBulb(ctx: Brush, x: number, y: number, size: number, color = '#ffe099') {
  const light = ctx.createRadialGradient(x, y, 0, x, y, size * 4.5)
  light.addColorStop(0, `${color}88`); light.addColorStop(.5, `${color}2b`); light.addColorStop(1, `${color}00`)
  ctx.fillStyle = light; ctx.fillRect(x - size * 4.5, y - size * 4.5, size * 9, size * 9)
  oval(ctx, x, y, size, size * .72, color)
  oval(ctx, x, y - .8, size * .55, size * .4, '#fff9e6')
}

export function furnish(ctx: Brush, kind: PropKind, x: number, y: number, w: number, h: number,
  theme: Material, venue: VenueMap['rule']['kind']) {
  const supported: PropKind[] = [
    'desk', 'table', 'buffet', 'plush', 'bed', 'crate', 'locker', 'train', 'toytrain',
    'bench', 'turnstile', 'kiosk', 'signal', 'lab', 'pod', 'tank', 'dhol', 'notice',
    'fabric', 'pillar', 'solar', 'laundry', 'luggage',
  ]
  if (!supported.includes(kind)) return false
  ctx.save()
  ctx.translate(x + 4, y + 3)
  w -= 8; h -= 7
  const px = w / 2, py = h / 2

  if (kind === 'fabric') {
    // Rich draped crimson/plum silk canopy with gold tassels & fairy lights
    panel(ctx, 0, 2, w, h, '#c96b8c', '#8c3758', '#3d1936', 8)
    for (let xx = 10; xx < w - 8; xx += 18) {
      ctx.beginPath(); ctx.moveTo(xx, 6); ctx.bezierCurveTo(xx + 5, py, xx + 12, py, xx + 4, h - 5)
      ctx.strokeStyle = '#f0a6b375'; ctx.lineWidth = 4; ctx.stroke()
      oval(ctx, xx + 4, h - 7, 3.2, 2.2, '#ffd682')
      line(ctx, '#ffbd66', 1.2, xx + 4, h - 5, xx + 4, h + 1)
    }
    line(ctx, '#ffd888', 2.4, 4, 5, w - 4, 5)
    for (let xx = 14; xx < w - 12; xx += 26) shadeBulb(ctx, xx, 6, 2.6, '#ffe5a3')
  } else if (kind === 'plush') {
    // Oversized stitched plush teddy bear with ribbon bow & soft volume
    oval(ctx, px, h - 4, px * .86, Math.min(20, py * .4), '#17122999')
    for (const dx of [-.56, .56]) {
      oval(ctx, px + dx * px, h * .76, px * .28, h * .16, '#9c5a74')
      oval(ctx, px + dx * px, h * .76, px * .16, h * .09, '#f0c4b2')
      oval(ctx, px + dx * px, h * .23, px * .26, h * .19, '#c7859a')
      oval(ctx, px + dx * px, h * .23, px * .15, h * .11, '#f7bfb8')
    }
    panel(ctx, px * .36, py * .92, w * .64, h * .45, '#e8a8ad', '#ba748c', '#69446b', 28)
    oval(ctx, px, h * .69, px * .34, py * .24, '#f5d2be')
    panel(ctx, px * .30, py * .32, w * .70, h * .44, '#f5c5bc', '#c4819a', '#7a4e6f', 26)
    oval(ctx, px, h * .48, px * .31, py * .22, '#f2cab4')
    for (const dx of [-.28, .28]) {
      oval(ctx, px + dx * px, h * .38, 3.2, 3.6, '#261c2e')
      oval(ctx, px + dx * px - 1, h * .37, 1.1, 1.1, '#ffffff')
    }
    oval(ctx, px, h * .45, 3.8, 2.7, '#4d2b40')
    line(ctx, '#4d2b40', 1.4, px, h * .48, px, h * .53)
    // Cute ribbon bow at neck
    oval(ctx, px - 8, h * .61, 7, 4, '#f2bd6b')
    oval(ctx, px + 8, h * .61, 7, 4, '#f2bd6b')
    oval(ctx, px, h * .61, 3.5, 3.5, '#ff8d7d')
  } else if (kind === 'bed') {
    // Recognizable hostel bed: metal frame, pillow, rumpled plaid blanket, bedside slippers
    panel(ctx, 0, 0, w, h, '#8c7a6b', '#574c5c', '#292438', 7)
    // Metal headboard bar
    round(ctx, 4, 2, w - 8, 6, 3, '#b5c2c4', '#262b38')
    // Mattress sheet
    panel(ctx, 6, 9, w - 12, h - 14, '#f0e2cc', '#d6c3ac', '#8f7d73', 7)
    // Fluffy pillow
    panel(ctx, 11, 12, w - 22, Math.max(18, h * .22), '#fff5e4', '#e8d7c5', '#a18b86', 8)
    // Rumpled plaid hostel blanket
    panel(ctx, 7, h * .40, w - 14, h * .53, '#7da89e', '#4d777d', '#2d475e', 7)
    for (let xx = 15; xx < w - 12; xx += 11) line(ctx, '#c7e3d455', 1.2, xx, h * .43, xx, h - 8)
    for (let yy = h * .48; yy < h - 10; yy += 11) line(ctx, '#263a4f58', 1.2, 10, yy, w - 10, yy)
    // Folded sheet edge
    line(ctx, '#fff0d6b0', 2.4, 9, h * .41, w - 9, h * .41)
    // Bedside pair of sneakers/slippers tucked at foot
    oval(ctx, w + 5, h * .76, 4.5, 2.5, '#e89872')
    oval(ctx, w + 5, h * .85, 4.5, 2.5, '#e89872')
  } else if (kind === 'train' || kind === 'toytrain') {
    const toy = kind === 'toytrain'
    ctx.save()
    if (h > w) { ctx.translate(w, 0); ctx.rotate(Math.PI / 2); [w, h] = [h, w] }
    panel(ctx, 0, 0, w, h, toy ? '#f0ac59' : '#dfe6e8', toy ? '#bd4c46' : '#7f98ab', toy ? '#59344f' : '#2e3f59', 10)
    // Roof AC / boiler stripe
    line(ctx, toy ? '#ffe099' : '#ff9f54', 3.5, 8, h - 7, w - 8, h - 7)
    if (!toy) {
      // Metro train roof units & illuminated passenger windows
      for (let xx = 14; xx < w - 26; xx += 44) {
        round(ctx, xx, 6, 32, h - 16, 4, '#1b2d42', '#b8cdd4')
        // Warm interior cabin glow through window
        round(ctx, xx + 3, 9, 26, Math.max(4, h - 22), 2, '#ffd89448')
        line(ctx, '#9cecf588', 2, xx + 5, 10, xx + 16, 10)
        // Sliding door split
        if (xx % 88 === 14) line(ctx, '#d4e6eb', 1.5, xx + 16, 7, xx + 16, h - 12)
      }
      // Headlight glow at train nose
      shadeBulb(ctx, w - 4, h / 2, 4, '#fff0b8')
    } else {
      // Toy wooden locomotive cab, bright boiler & wheels
      for (let xx = 12; xx < w - 20; xx += 26) {
        round(ctx, xx, 7, 16, h - 18, 4, '#2b3e57', '#f5d79a')
        oval(ctx, xx + 8, h + 1, 7, 4.5, '#3b2b4a')
        oval(ctx, xx + 8, h + 1, 3, 2, '#f0c578')
      }
      oval(ctx, 18, h / 2, 7, 7, '#30253b')
      oval(ctx, 18, h / 2, 4, 4, '#f5c573')
    }
    ctx.restore()
  } else if (kind === 'crate' || kind === 'locker' || kind === 'solar' || kind === 'laundry' || kind === 'luggage') {
    const isWood = kind === 'laundry' || kind === 'luggage'
    panel(ctx, 0, 0, w, h,
      kind === 'solar' ? '#7ec3db' : isWood ? '#c49d7a' : '#b2c4c7',
      kind === 'solar' ? '#366b8a' : isWood ? '#8c695b' : '#6f8594',
      '#353b54', 5)
    if (kind === 'solar') {
      // Crisp photovoltaic cells grid
      for (let xx = 6; xx < w - 6; xx += 18) {
        round(ctx, xx, 5, 14, h - 10, 2, '#1e4e6e', '#9debf5')
        line(ctx, '#7ce4f066', 1, xx + 7, 6, xx + 7, h - 6)
      }
    } else if (kind === 'laundry') {
      // Hostel washbasins / steel tubs
      for (let xx = 16; xx < w - 12; xx += 28) {
        oval(ctx, xx, py, 10, Math.min(13, py - 4), '#d8e3e0')
        oval(ctx, xx, py, 7, Math.min(9, py - 7), '#5c8b99')
        oval(ctx, xx, py - 5, 2.2, 2.2, '#b8cfd1')
      }
    } else {
      for (let xx = 5; xx + 14 < w; xx += 21) {
        round(ctx, xx, 6, 16, h - 12, 2, '#475c70', '#29334a')
        line(ctx, '#c8e3e394', 1.2, xx + 3, 11, xx + 12, 11)
        if (kind === 'crate') {
          line(ctx, '#f0c4789c', 2, xx + 2, h - 9, xx + 14, 9)
          line(ctx, '#f0c4789c', 2, xx + 2, 9, xx + 14, h - 9)
        } else {
          for (let yy = 15; yy < Math.min(h - 10, 28); yy += 4) line(ctx, '#202e45', 1.2, xx + 3, yy, xx + 12, yy)
        }
        oval(ctx, xx + 12, h - 9, 1.8, 1.8, theme.light)
      }
    }
  } else if (kind === 'lab' || kind === 'pod' || kind === 'tank' || kind === 'kiosk' || kind === 'signal') {
    panel(ctx, 0, 0, w, h, '#bfd6d9', '#5c7e94', '#263b52', kind === 'pod' ? 20 : 6)
    round(ctx, 5, 5, w - 10, h * .58, kind === 'pod' ? 14 : 4, '#182c42', '#70c4cf')
    if (kind === 'kiosk') {
      // Backlit Metro Vending Machine with colorful rows of cans!
      const colors = ['#ff7888', '#78e6d0', '#ffd278', '#8ab4ff']
      for (let row = 0; row < 2; row++) {
        for (let xx = 10; xx < w - 12; xx += 11) {
          round(ctx, xx, 9 + row * 12, 7, 9, 1.5, colors[(xx + row) % colors.length])
        }
      }
      shadeBulb(ctx, w - 12, h - 12, 3.2, '#96f2e8')
    } else if (kind === 'pod') {
      oval(ctx, px, h * .34, px * .68, h * .18, '#306982')
      line(ctx, '#c9fff6a8', 2.2, px - 22, 11, px + 14, 11)
      round(ctx, px - 14, h - 13, 28, 7, 2.5, '#8ef7dc', '#244552')
      shadeBulb(ctx, px, h - 9, 3, '#8ef7dc')
    } else {
      for (let xx = 11; xx < w - 9; xx += 12) {
        const yy = 10 + Math.sin(xx) * 2.5
        if (kind === 'tank' || kind === 'lab') {
          round(ctx, xx, yy, 7, Math.max(7, py * .58), 3.5, xx % 3 ? '#62d9c2' : '#f5b078', '#1f364d')
          line(ctx, '#e8fff7cc', 1.2, xx + 2, yy + 2, xx + 2, yy + 6)
        } else {
          oval(ctx, xx, h * .40, 2.4, 2.2, xx % 3 ? '#8ef7d2' : '#ffd17a')
        }
      }
      if (kind === 'signal') {
        textAt(ctx, '02', px, py + 11, '#ffc477', '800 10px monospace')
        shadeBulb(ctx, px, 10, 3, '#7ef7f2')
      }
    }
  } else if (kind === 'dhol') {
    // Decorated Wedding Dhol Drums on carved festival stand with tassels
    panel(ctx, 0, 4, w, h - 4, '#8f475a', '#632944', '#33152e', 7)
    for (let xx = 18; xx < w - 10; xx += 34) {
      panel(ctx, xx - 14, 4, 28, h - 10, '#f2b866', '#b55650', '#54263d', 8)
      oval(ctx, xx, 8, 12.5, 6.5, '#fce0a8')
      oval(ctx, xx, 8, 6, 3.2, '#4f2c42')
      for (const d of [-1, 1]) line(ctx, '#ffe0a3cc', 1.6, xx + 9 * d, 13, xx - 8 * d, h - 8)
      oval(ctx, xx, h - 7, 4, 3, '#ffcf73')
    }
  } else if (kind === 'notice' || kind === 'pillar') {
    if (kind === 'notice') {
      panel(ctx, 0, 0, w, h, '#d9a473', '#9c6c56', '#4a323b', 4)
      const flyers = ['#f5e0c1', '#ffd4b8', '#c8e8de', '#f2cad6']
      for (let xx = 8; xx < w - 16; xx += 22) {
        round(ctx, xx, 5 + (xx % 5), 16, Math.min(h - 10, 18), 1, flyers[xx % flyers.length], '#6e5052')
        line(ctx, '#7a5d62', 1, xx + 3, 11 + (xx % 5), xx + 12, 11 + (xx % 5))
        oval(ctx, xx + 8, 7 + (xx % 5), 1.7, 1.7, '#d94c63')
      }
    } else {
      panel(ctx, 0, 0, w, h, '#cfd9de', '#768ca3', '#364559', 4)
      line(ctx, theme.light, 3, 5, py, w - 5, py)
      line(ctx, '#ffffff66', 1.2, 5, 6, w - 5, 6)
    }
  } else if (kind === 'bench' || kind === 'turnstile') {
    panel(ctx, 0, 1, w, h - 3, '#cdd0cc', '#778d99', '#34465c', 5)
    if (kind === 'bench') {
      for (let yy = 7; yy < h - 4; yy += 6) line(ctx, '#25354abd', 2, 7, yy, w - 7, yy)
    } else {
      for (let yy = 14; yy < h - 5; yy += 22) {
        oval(ctx, px, yy, 5, 4, '#24344f')
        line(ctx, '#d4e8e0', 2.2, px, yy, px + 10, yy - 6)
        oval(ctx, 7, yy, 2.5, 2.5, yy % 44 === 14 ? '#7ef7b8' : '#ff7c8e')
      }
    }
  } else {
    // Desk / Table / Buffet (venue-specific richness!)
    const wedding = venue === 'wedding'
    const metal = venue === 'orbital'
    const hostel = venue === 'hostel'
    panel(ctx, 0, 0, w, h,
      wedding ? '#d97a8c' : metal ? '#a8cfd1' : '#cfa678',
      wedding ? '#993d5a' : metal ? '#5e8799' : '#966855',
      wedding ? '#4a1e3b' : '#40344a', 7)
    if (wedding) {
      // Gold embroidered table runner along center
      round(ctx, 6, py - 6, w - 12, 12, 3, '#e0a95866', '#ffd98a88')
    }
    for (let xx = 18; xx < w - 14; xx += kind === 'desk' ? 30 : 28) {
      if (kind === 'buffet') {
        // Gleaming brass chafing dishes with handles & warm lid highlights
        oval(ctx, xx, py + 1, 11.5, 9, '#3d2a3d')
        oval(ctx, xx, py - 1, 10, 7.5, '#f0be6e')
        oval(ctx, xx - 2, py - 3, 5.5, 3.5, '#fff0b8')
        oval(ctx, xx, py - 1, 2.2, 1.8, '#9e5d38')
      } else if (kind === 'desk' && wedding) {
        // Wedding DJ Booth twin turntables, glowing mixer & speakers!
        oval(ctx, xx, py, 9, 8, '#1d1a33')
        oval(ctx, xx, py, 6.2, 5.5, '#3b4b70')
        oval(ctx, xx, py, 2, 1.8, '#ff99bd')
        line(ctx, '#7ef7f2', 1.4, xx + 4, py - 6, xx + 7, py - 1)
      } else if (kind === 'desk') {
        // Study table / command console with open book/laptop
        round(ctx, xx - 8, 6, 18, 11, 2, metal ? '#1b354d' : '#f2dec2', theme.ink)
        line(ctx, metal ? '#7ef7f2' : '#7a596e', 1.3, xx - 4, 11, xx + 6, 11)
        if (hostel) oval(ctx, xx + 12, 11, 2.8, 2.8, '#e39162')
      } else if (hostel) {
        // Hostel mess stainless-steel thali trays & cups
        oval(ctx, xx, py, 8.5, 6.2, '#ccd6db')
        oval(ctx, xx, py, 5.5, 3.8, '#8fa3ad')
        oval(ctx, xx + 9, py - 3, 2.5, 2.5, '#dde8eb')
      } else {
        oval(ctx, xx, py, 7.5, 5.5, '#ecd2b0')
        oval(ctx, xx, py, 4.2, 3, '#966c63')
      }
    }
    if (wedding && kind === 'desk') {
      // Glowing LED equalizer strip across front of DJ console
      for (let i = 0; i < 6; i++) {
        round(ctx, 6 + i * 6.5, h - 6, 4.5, 3.5, 1, i % 2 ? '#ff82b8' : '#7ef7f0')
      }
      shadeBulb(ctx, px, py, 4.5, '#ffd485')
    }
    if (wedding && kind !== 'desk') {
      // Pleated gold tablecloth fringe + floral centerpieces + banquet chairs
      for (let xx = 10; xx < w - 8; xx += 12) line(ctx, '#ffd28a7a', 1.2, xx, h - 6, xx, h + 1)
      if (kind === 'table') for (const xx of [16, w - 16]) {
        panel(ctx, xx - 8, h - 13, 16, 15, '#fae4c3', '#d6ad84', '#8c656c', 4)
        line(ctx, '#c74868', 2.4, xx - 6, h - 5, xx + 6, h - 5)
      }
      shadeBulb(ctx, px, py, 4.2, '#ffe099')
    }
    if (kind === 'desk' && hostel) shadeBulb(ctx, w - 13, 9, 4.2, '#ffe5a3')
  }
  ctx.restore()
  return true
}

export function floralTrim(ctx: Brush, x: number, y: number, w: number, h: number) {
  ctx.save()
  ctx.translate(x, y)
  // Lush marigold & jasmine ceremonial arch draped over fixture
  line(ctx, '#e8b663', 3.5, w * .15, h * .84, w * .15, 12, w * .5, 4, w * .85, 12, w * .85, h * .84)
  for (let i = 0; i <= 12; i++) {
    const u = i / 12
    const cx = w * .15 + u * w * .70
    const cy = 5 + Math.pow((u - .5) * 2, 2) * 14
    oval(ctx, cx, cy, 5.2, 4.6, i % 3 === 0 ? '#fff2c9' : i % 2 ? '#ff9f43' : '#ffd166')
  }
  for (const side of [-1, 1]) {
    const origin = w * (side < 0 ? .16 : .84)
    for (let j = 0; j < 7; j++) {
      oval(ctx, origin + Math.sin(j * 1.1) * 3, 14 + j * (h * .1), 4.8, 4.2, j % 2 ? '#ffaa4c' : '#ffd470')
    }
    shadeBulb(ctx, origin, h * .80, 4.2, '#ffe099')
  }
  ctx.restore()
}
