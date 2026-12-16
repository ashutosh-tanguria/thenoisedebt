import type { Brush } from './libraryArt.ts'
import { line, oval } from './libraryArt.ts'

function atlas(name: string) {
  const image = new Image()
  image.src = `/art/${name}.webp`
  return image
}
const front = atlas('debtor-front')
const profile = atlas('debtor-profile')
export const frontHeads = front

// Pixel positions in the normalized 96 x 96 front cells.
const expression = [
  { eyes: [36, 64, 66], mouth: [53, 83] }, { eyes: [37, 64, 65], mouth: [51, 82] },
  { eyes: [37, 61, 66], mouth: [52, 84] }, { eyes: [35, 62, 70], mouth: [52, 84] },
  { eyes: [38, 64, 65], mouth: [52, 82] }, { eyes: [36, 66, 64], mouth: [51, 83] },
  { eyes: [36, 65, 68], mouth: [49, 84] }, { eyes: [37, 64, 67], mouth: [53, 82] },
]

export function paintHead(ctx: Brush, slot: number, side: boolean, time: number, loud: number) {
  const image = side ? profile : front
  if (!image.naturalWidth) return false
  const size = 35
  const x = -size / 2, y = -size * .72
  ctx.drawImage(image, slot % 4 * 96, Math.floor(slot / 4) * 96, 96, 96, x, y, size, size)
  if (!side) {
    const { eyes: [left, right, brow], mouth: [mx, my] } = expression[slot]
    const posX = (value: number) => x + value * size / 96
    const posY = (value: number) => y + value * size / 96
    if ((time + slot * .72) % 5.15 > 5.01) for (const eye of [left, right]) {
      line(ctx, '#332233b8', 1.25, posX(eye - 4), posY(brow), posX(eye + 3), posY(brow + .5))
    }
    if (loud > .26) oval(ctx, posX(mx), posY(my), 1.1 + loud * .55, .75 + loud * 1.25, '#422936')
  }
  return true
}
