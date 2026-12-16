import type { LevelMap } from '../../shared/src/map.ts'
import { library } from './library.ts'
import { hostel, metro, orbital, toy, wedding } from './venues.ts'
export { getMission, missions } from './missions.ts'
export type { MapMission } from './missions.ts'

export const maps = [library, hostel, metro, wedding, orbital, toy] as const
const byId: ReadonlyMap<string, LevelMap> = new Map(maps.map(map => [map.id, map]))
export const findMap = (id: string) => byId.get(id)
export const getMap = (id: string) => findMap(id) ?? library
export const mapNotes: Readonly<Record<string, string>> = {
  midnight_library: 'Quiet zones double noise debt and machine charge. Watch for the Librarian.',
  hostel_block_c: 'Charge together for a boost. Lights Out dims the corridors once a minute.',
  night_metro: 'Train Windows briefly halve radar and bill rings. Use the maintenance bypass.',
  endless_wedding: 'Muffle radar with the DJ console for 15 ND. Keep clear of the procession.',
  orbital_quiet: 'Cycle an airlock to use the quiet exterior catwalk. You have 12 seconds outside.',
  toy_room: 'Squeaker pads send frozen noise blips. Louder input adds debt during Nap Time.',
}
