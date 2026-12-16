import { getMap, mapNotes, maps } from '../../../packages/content/src/catalog.ts'
import { makeGrid } from '../../../packages/shared/src/map.ts'
import { paintLibrary } from './render/libraryArt.ts'
import { paintVenue } from './render/venueArt.ts'
import { byId } from './ui.ts'

export function setupMapPicker(prefix: 'solo' | 'room') {
  const select = byId<HTMLSelectElement>(`${prefix}-map`)
  const preview = byId<HTMLCanvasElement>(`${prefix}-preview`)
  const description = byId(`${prefix}-map-note`)
  for (const map of maps) select.add(new Option(map.name, map.id))
  return (id = select.value) => {
    if (preview.dataset.map === id) return
    const map = getMap(id)
    preview.dataset.map = map.id
    preview.setAttribute('aria-label', `${map.name} illustrated floor plan`)
    description.textContent = mapNotes[map.id]
    const ctx = preview.getContext('2d')!
    const art = map.rule ? paintVenue(map, makeGrid(map, 'full')) : paintLibrary(false)
    const scale = Math.min(preview.width / art.width, preview.height / art.height)
    ctx.fillStyle = '#181626'
    ctx.fillRect(0, 0, preview.width, preview.height)
    ctx.drawImage(art, (preview.width - art.width * scale) / 2, (preview.height - art.height * scale) / 2,
      art.width * scale, art.height * scale)
    art.width = art.height = 1
  }
}
