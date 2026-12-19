import type { BaseMap, InteractiveKind, InteractiveProp, Prop, PropKind, Rect, VenueMap } from '../../shared/src/map.ts'

const room = (name: string, hue: BaseMap['rooms'][number]['hue'], x: number, y: number, w: number, h: number) => ({ name, hue, x, y, w, h })
const wall = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
const prop = (kind: PropKind, x: number, y: number, w: number, h: number): Prop => ({ kind, x, y, w, h })
const point = (x: number, y: number) => ({ x: x + .5, y: y + .5 })
const station = (id: string, name: string, x: number, y: number) => ({ id, name, style: id, ...point(x, y) })
const interactive = (id: string, kind: InteractiveKind, label: string, x: number, y: number): InteractiveProp => ({ id, kind, label, ...point(x, y) })
const points = (...coordinates: [number, number][]) => coordinates.map(([x, y]) => point(x, y))
const wings = (standard: Rect, compact: Rect) => ({ standard: [standard], compact: [standard, compact] })

export const hostel: VenueMap = {
  id: 'hostel_block_c', version: 'hostel-01', name: 'Hostel Block C, 3 AM', width: 50, height: 40,
  rooms: [
    room('BATH WING', 'jade', 2, 3, 13, 11), room('NORTH CORRIDOR', 'slate', 13, 4, 27, 6),
    room('ROOMS 301–308', 'oak', 36, 3, 12, 17), room('WEST DORM', 'rose', 2, 12, 13, 19),
    room('COMMON ROOM', 'jade', 13, 8, 25, 20), room('COURTYARD', 'slate', 24, 18, 23, 16),
    room('MESS HALL', 'oak', 4, 27, 25, 11), room('MAIN GATE', 'rose', 25, 32, 21, 6),
  ],
  walls: [wall(13, 10, 1, 7), wall(13, 20, 1, 5), wall(35, 8, 1, 5), wall(35, 16, 1, 6),
    wall(7, 13, 6, 1), wall(2, 22, 6, 1), wall(41, 12, 7, 1), wall(19, 27, 1, 6), wall(31, 29, 7, 1)],
  props: [prop('laundry', 7, 5, 5, 2), prop('locker', 3, 9, 2, 3), prop('bed', 5, 16, 3, 4),
    prop('desk', 8, 24, 3, 2), prop('bed', 4, 25, 2, 4), prop('notice', 17, 9, 5, 1),
    prop('table', 19, 16, 5, 2), prop('desk', 29, 15, 2, 4), prop('bed', 42, 6, 3, 4),
    prop('laundry', 40, 16, 5, 1), prop('garden', 38, 24, 5, 3), prop('table', 9, 31, 5, 2),
    prop('table', 22, 29, 4, 2), prop('locker', 29, 34, 3, 1)],
  lamps: points([6, 9], [15, 6], [27, 6], [40, 8], [9, 18], [17, 14], [23, 22], [31, 23], [43, 21], [11, 29], [26, 33], [38, 33]),
  stations: [station('geyser', 'Geyser', 10, 9), station('cooler', 'Water Cooler', 26, 20), station('mess', 'Mess Bell', 12, 35)],
  collector: point(26, 6), debtors: points([21, 24], [28, 24], [42, 29], [9, 27], [37, 33], [6, 34], [43, 18]),
  exit: point(41, 35), exitName: 'Main Gate', rule: { kind: 'hostel' },
  interactives: [
    interactive('hos_slip', 'slip', 'Soapy Puddle', 11, 11),
    interactive('hos_bell', 'bell', 'Bucket Stack', 24, 14),
    interactive('hos_boost', 'boost', 'Corridor Dash', 20, 7),
    interactive('hos_hide_1', 'hide', 'Laundry Curtain', 10, 19),
    interactive('hos_hide_2', 'hide', 'Bunk Nook', 38, 19),
  ],
  closures: wings(wall(2, 23, 2, 3), wall(45, 3, 3, 7)),
}

export const metro: VenueMap = {
  id: 'night_metro', version: 'metro-01', name: 'Night Metro', width: 60, height: 25,
  rooms: [
    room('PLATFORM 02', 'slate', 2, 3, 56, 8), room('WEST CONCOURSE', 'jade', 2, 9, 12, 12),
    room('EAST CONCOURSE', 'jade', 48, 9, 10, 12), room('MAINTENANCE', 'oak', 5, 17, 50, 6),
    room('WEST UNDERPASS', 'slate', 19, 9, 6, 11), room('DISPATCH', 'rose', 28, 9, 12, 10),
  ],
  walls: [wall(15, 3, 11, 1), wall(30, 3, 19, 1), wall(11, 11, 1, 6), wall(24, 11, 1, 4),
    wall(34, 11, 1, 4), wall(49, 11, 1, 5), wall(9, 21, 9, 1), wall(38, 21, 9, 1)],
  props: [prop('train', 5, 3, 9, 2), prop('train', 35, 4, 12, 1), prop('bench', 8, 7, 5, 1),
    prop('signal', 17, 6, 2, 1), prop('bench', 26, 6, 4, 1), prop('kiosk', 39, 7, 4, 2),
    prop('pillar', 47, 7, 1, 2), prop('luggage', 53, 6, 2, 1), prop('turnstile', 6, 12, 1, 4),
    prop('signal', 19, 12, 1, 3), prop('desk', 30, 12, 3, 2), prop('crate', 20, 20, 3, 1),
    prop('locker', 36, 18, 3, 1), prop('turnstile', 52, 12, 1, 4)],
  lamps: points([4, 8], [15, 8], [23, 8], [32, 7], [43, 6], [54, 8], [8, 13], [22, 14], [31, 16], [55, 15], [17, 19], [34, 21], [50, 20]),
  stations: [station('tickets', 'Ticket Gate', 8, 11), station('vending', 'Vending Machine', 55, 15), station('dispatch', 'Announcement Terminal', 32, 15)],
  collector: point(30, 6), debtors: points([18, 18], [27, 20], [42, 19], [7, 18], [54, 18], [12, 6], [54, 10]),
  exit: point(52, 5), exitName: 'Last Train', rule: { kind: 'metro' },
  interactives: [
    interactive('met_slip', 'slip', 'Wet Platform', 22, 8),
    interactive('met_bell', 'bell', 'Loose Turnstile', 46, 9),
    interactive('met_boost', 'boost', 'Moving Walkway', 36, 9),
    interactive('met_hide_1', 'hide', 'Ticket Booth', 15, 18),
    interactive('met_hide_2', 'hide', 'Locker Alcove', 43, 18),
  ],
  closures: wings(wall(5, 22, 7, 1), wall(2, 13, 2, 7)),
}

export const wedding: VenueMap = {
  id: 'endless_wedding', version: 'wedding-01', name: 'The Wedding That Never Ended', width: 70, height: 50,
  rooms: [
    room('BACKSTAGE', 'slate', 13, 3, 44, 11), room('MARIGOLD GARDEN', 'jade', 3, 8, 18, 31),
    room('MANDAP', 'rose', 19, 11, 32, 15), room('DANCE FLOOR', 'rose', 17, 24, 37, 17),
    room('BUFFET', 'oak', 50, 9, 16, 31), room('DECORATED GATE', 'oak', 11, 37, 49, 10),
  ],
  walls: [wall(15, 11, 1, 10), wall(50, 13, 1, 12), wall(21, 21, 8, 1), wall(40, 21, 8, 1),
    wall(11, 30, 8, 1), wall(51, 30, 7, 1), wall(19, 42, 10, 1), wall(41, 42, 11, 1)],
  props: [prop('fabric', 20, 5, 9, 2), prop('fabric', 41, 4, 10, 2), prop('dais', 28, 13, 14, 4),
    prop('floral', 6, 13, 4, 4), prop('garden', 5, 23, 5, 4), prop('floral', 15, 33, 3, 3),
    prop('dhol', 24, 26, 3, 2), prop('floral', 44, 26, 3, 2), prop('buffet', 55, 12, 8, 2),
    prop('buffet', 58, 19, 6, 2), prop('buffet', 57, 24, 5, 2), prop('table', 56, 33, 3, 2),
    prop('fabric', 30, 37, 3, 2), prop('floral', 37, 43, 3, 2)],
  lamps: points([11, 14], [10, 26], [15, 36], [24, 15], [35, 19], [46, 16], [53, 18], [61, 17],
    [52, 33], [22, 34], [42, 32], [35, 40], [48, 45], [24, 45]),
  stations: [station('dhol', 'Dhol Station', 24, 29), station('generator', 'Generator', 56, 16), station('chandelier', 'Chandelier Switch', 44, 18)],
  collector: point(35, 8), debtors: points([23, 36], [44, 36], [56, 37], [10, 33], [14, 13], [60, 28], [45, 25]),
  exit: point(35, 45), exitName: 'Decorated Gate',
  interactives: [
    interactive('wed_slip', 'slip', 'Spilled Punch', 53, 22),
    interactive('wed_bell', 'bell', 'Brass Thali Stack', 39, 31),
    interactive('wed_boost', 'boost', 'Dance Spin Pad', 30, 31),
    interactive('wed_hide_1', 'hide', 'Marigold Tent', 12, 20),
    interactive('wed_hide_2', 'hide', 'Silk Drape', 48, 39),
  ],
  rule: { kind: 'wedding', console: point(32, 20), procession: [point(35, 23), point(35, 41)] },
  closures: wings(wall(3, 8, 5, 7), wall(62, 26, 4, 4)),
}

export const orbital: VenueMap = {
  id: 'orbital_quiet', version: 'orbital-01', name: 'Orbital Station Quiet', width: 45, height: 45,
  rooms: [
    room('EXTERIOR CATWALK', 'slate', 6, 2, 33, 4), room('LABORATORIES', 'jade', 3, 9, 20, 13),
    room('CARGO', 'slate', 24, 9, 17, 15), room('COMMAND', 'oak', 14, 18, 18, 15),
    room('HYDROPONICS', 'jade', 4, 21, 13, 17), room('CREW QUARTERS', 'rose', 23, 28, 17, 13),
    room('POD BAY', 'slate', 9, 34, 17, 8), room('WHEEL CORRIDOR', 'slate', 19, 10, 8, 12),
  ],
  walls: [wall(11, 12, 1, 5), wall(21, 13, 1, 6), wall(31, 13, 1, 5), wall(37, 20, 1, 4),
    wall(16, 23, 1, 7), wall(26, 25, 1, 4), wall(24, 33, 1, 5), wall(14, 36, 1, 4)],
  props: [prop('solar', 18, 2, 9, 1), prop('lab', 5, 11, 4, 2), prop('tank', 14, 11, 3, 2),
    prop('lab', 15, 16, 4, 2), prop('crate', 27, 12, 3, 3), prop('crate', 34, 16, 4, 2),
    prop('desk', 20, 22, 4, 2), prop('lab', 28, 20, 4, 2), prop('garden', 7, 23, 4, 4),
    prop('garden', 10, 29, 3, 4), prop('pod', 29, 30, 4, 2), prop('pod', 34, 35, 4, 2),
    prop('tank', 26, 38, 3, 2), prop('locker', 10, 38, 2, 2)],
  lamps: points([10, 4], [35, 4], [8, 15], [17, 14], [23, 12], [34, 11], [34, 21],
    [22, 20], [21, 28], [12, 24], [7, 32], [28, 35], [36, 33], [21, 40]),
  stations: [station('oxygen', 'Oxygen Scrubber', 12, 27), station('coolant', 'Coolant Pump', 36, 14), station('comms', 'Communications Array', 21, 26)],
  collector: point(23, 13), debtors: points([20, 31], [28, 32], [34, 38], [8, 31], [16, 34], [30, 27], [6, 17]),
  exit: point(19, 39), exitName: 'Escape Pod',
  interactives: [
    interactive('orb_slip', 'slip', 'Coolant Leak', 30, 17),
    interactive('orb_bell', 'bell', 'Wrench Rack', 23, 19),
    interactive('orb_boost', 'boost', 'Grav Strip', 18, 28),
    interactive('orb_hide_1', 'hide', 'Cryo Alcove', 13, 21),
    interactive('orb_hide_2', 'hide', 'Cargo Bay Nook', 33, 29),
  ],
  rule: { kind: 'orbital', vacuum: wall(6, 2, 33, 4),
    airlocks: [{ inside: point(9, 10), outside: point(9, 4) }, { inside: point(35, 10), outside: point(35, 4) }] },
  closures: wings(wall(38, 36, 2, 5), wall(3, 9, 3, 2)),
}

export const toy: VenueMap = {
  id: 'toy_room', version: 'toy-01', name: 'The Toy Room', width: 40, height: 40,
  rooms: [
    room('CARDBOARD KEEP', 'rose', 2, 7, 13, 20), room('BLOCK DISTRICT', 'oak', 9, 3, 22, 13),
    room('TINY RAILWAY', 'jade', 27, 5, 11, 23), room('PATCHWORK CARPET', 'rose', 12, 14, 18, 19),
    room('UNDER THE DESK', 'slate', 14, 29, 23, 9), room('TOY CHEST', 'oak', 3, 24, 16, 11),
  ],
  walls: [wall(13, 9, 1, 5), wall(25, 8, 1, 5), wall(12, 18, 1, 4), wall(26, 19, 1, 5),
    wall(7, 25, 5, 1), wall(19, 27, 5, 1), wall(28, 33, 1, 5)],
  props: [prop('castle', 4, 10, 5, 5), prop('blocks', 18, 5, 4, 3), prop('blocks', 17, 10, 3, 2),
    prop('rings', 27, 7, 3, 2), prop('toytrain', 32, 10, 4, 2), prop('toytrain', 35, 14, 2, 5),
    prop('plush', 6, 18, 3, 3), prop('blocks', 17, 17, 4, 2), prop('rings', 23, 23, 2, 2),
    prop('plush', 30, 22, 3, 3), prop('desk', 31, 29, 5, 3), prop('blocks', 21, 33, 3, 2),
    prop('castle', 6, 29, 3, 3)],
  lamps: points([6, 8], [12, 16], [19, 9], [30, 10], [33, 17], [17, 22], [22, 20], [30, 26], [12, 28], [16, 32], [32, 35]),
  stations: [station('music', 'Music Box', 10, 16), station('depot', 'Toy Train Depot', 32, 15), station('piano', 'Piano Mat', 23, 30)],
  collector: point(23, 7), debtors: points([15, 25], [27, 26], [34, 27], [6, 23], [20, 31], [15, 35], [34, 21]),
  exit: point(10, 30), exitName: 'Toy Chest',
  interactives: [
    interactive('toy_slip', 'slip', 'Marble Spill', 18, 21),
    interactive('toy_bell', 'bell', 'Giant Rubber Duck', 26, 16),
    interactive('toy_boost', 'boost', 'Race Track Strip', 21, 13),
    interactive('toy_hide_1', 'hide', 'Plushie Pile', 10, 12),
    interactive('toy_hide_2', 'hide', 'Cardboard Fort', 28, 27),
  ],
  rule: { kind: 'toy', pads: points([11, 22], [21, 15], [30, 19], [24, 28], [13, 29]) },
  closures: wings(wall(2, 7, 2, 7), wall(35, 32, 2, 6)),
}
