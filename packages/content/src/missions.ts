export interface MapMission {
  id: string
  title: string
  story: string
  debtorObjective: string
  debtorHideObjective: string
  collectorObjective: string
  debtorSteps: readonly string[]
  collectorSteps: readonly string[]
  mechanicTitle: string
  mechanicSummary: string
  tacticalTip: string
  winDebtor: string
  winCollector: string
  stationHints: Readonly<Record<string, string>>
  exitHint: string
}

export const missions: Readonly<Record<string, MapMission>> = {
  midnight_library: {
    id: 'midnight_library',
    title: 'Overdue After Closing',
    story: 'Quietus & Co. locked the stacks at midnight. Power the archive machines with noise to unlock the Service Exit before the Collector audits the floor.',
    debtorObjective: 'Charge the archive machines, power the Service Exit, and step outside.',
    debtorHideObjective: 'Stay hidden among the shelves and outlast the clock until closing.',
    collectorObjective: 'Sweep the dark aisles with sonar, track echoes and bills, and tag every Debtor.',
    debtorSteps: [
      'Move to each glowing archive machine and make noise to charge it to 100%.',
      'Pass pending Noise Debt to a teammate before the bill timer exposes your area.',
      'Once all machines are ready, power the Service Exit in Service Hall (SE) and step through.',
    ],
    collectorSteps: [
      'Speak (or press Q) to send a sonar wave that illuminates corridors and freezes Debtor echoes.',
      'Watch your radar for global red BILL rings when Debtors let their noise debt expire.',
      'Close in for line of sight and press Space (Tag) to turn Debtors into Ghosts.',
    ],
    mechanicTitle: 'Quiet Zone & The Librarian',
    mechanicSummary: 'Card Archives (East) is a Quiet Zone: noise there charges machines 2× faster AND accrues 2× Noise Debt. Avoid making sustained loud noise near the patrolling Librarian or you will be shushed and slowed.',
    tacticalTip: 'Charge fast inside the Quiet Zone, then sprint out and pass your heavier bill before it triggers.',
    winDebtor: 'Any Debtor escapes through the powered Service Exit (or survives the clock in Pure Hide & Seek).',
    winCollector: 'Tag all Debtors before anyone escapes, or hold them off until closing time.',
    stationHints: {
      copy: 'Reading Room (West)',
      returns: 'Book Returns (South Center)',
      catalogue: 'Card Archives · Quiet Zone (East)',
    },
    exitHint: 'Service Hall (Southeast)',
  },
  hostel_block_c: {
    id: 'hostel_block_c',
    title: 'Curfew Breaker',
    story: 'It is 3 AM in Block C and the Warden is patrolling the halls. Team up to power the hostel utilities and break out through the Main Gate.',
    debtorObjective: 'Power the dorm utilities (faster with a partner!), unlock the Main Gate, and escape.',
    debtorHideObjective: 'Slip through the dorms and courtyard until the 3 AM curfew ends.',
    collectorObjective: 'Patrol the narrow corridors, punish co-op noise spikes, and tag every student.',
    debtorSteps: [
      'Charge the Geyser, Water Cooler (and Mess Bell in 5–8 player rooms).',
      'Team up within 2 tiles on a machine to trigger the +50% Co-op Charge Boost.',
      'Power the Main Gate in the southeast courtyard and slip out.',
    ],
    collectorSteps: [
      'Watch the central Common Room and Courtyard crossroads with steady sonar sweeps.',
      'Track overlapping sound blips when two Debtors co-op charge a machine.',
      'Cut off the Main Gate approach and tag every Debtor before curfew lifts.',
    ],
    mechanicTitle: 'Co-op Boost & Lights Out',
    mechanicSummary: 'Two Debtors charging the same machine together earn +50% charge speed. Every 60 seconds, Lights Out dims the corridors for 5 seconds—use the darkness to relocate.',
    tacticalTip: 'Optional Co-op Bonus: Coordinate at the Water Cooler or Geyser for a rapid 1.5× charge burst, then split up before bills arrive.',
    winDebtor: 'Power the Main Gate and escape before closing (or survive in Pure Hide & Seek).',
    winCollector: 'Tag all Debtors or keep the Main Gate sealed until time runs out.',
    stationHints: {
      geyser: 'Bath Wing (Northwest)',
      cooler: 'Common Room (Center)',
      mess: 'Mess Hall (Southwest)',
    },
    exitHint: 'Main Gate (Southeast)',
  },
  night_metro: {
    id: 'night_metro',
    title: 'Last Train Home',
    story: 'One last train is idling at Platform 02. Activate the concourse terminals and board before the Inspector clears the station.',
    debtorObjective: 'Charge the station terminals, power the Last Train doors on Platform 02, and board.',
    debtorHideObjective: 'Evade the Inspector across the platform and underpasses until the station closes.',
    collectorObjective: 'Lock down Platform 02 and the concourses, sweep between trains, and tag all Debtors.',
    debtorSteps: [
      'Charge the Ticket Gate, Vending Machine (and Announcement Terminal in 5–8p rooms).',
      'Time loud charging bursts to passing Train Windows to shrink your radar signature.',
      'Power the Last Train door at East Platform 02 and step aboard.',
    ],
    collectorSteps: [
      'Use the long sightlines along Platform 02, but sweep into Maintenance below to prevent flanks.',
      'Remember that Train Windows halve your sonar reach for 6 seconds—save full sweeps for clear air.',
      'Tag every Debtor before the Last Train departs.',
    ],
    mechanicTitle: 'Train Window & Maintenance Bypass',
    mechanicSummary: 'Every 35 seconds (after a 3s warning), a rushing Train Window halves all sonar and bill ring ranges for 6 seconds. Use the southern Maintenance tunnel to bypass the platform.',
    tacticalTip: 'Wait for the "Train Window in 3s" alert, then charge loudly while the Collector’s radar is halved.',
    winDebtor: 'Power and board the Last Train on Platform 02 (or outlast the timer in Pure Hide & Seek).',
    winCollector: 'Tag all Debtors or prevent boarding until closing.',
    stationHints: {
      tickets: 'West Concourse (West)',
      vending: 'East Concourse (East)',
      dispatch: 'Dispatch Office (Center)',
    },
    exitHint: 'Last Train · Platform 02 (Northeast)',
  },
  endless_wedding: {
    id: 'endless_wedding',
    title: 'Crash the Reception',
    story: 'The reception hall refuses to close and the Bandmaster is sweeping the floor for uninvited guests. Power the stage rigs and slip out the Decorated Gate.',
    debtorObjective: 'Charge the reception rigs, optionally muffle radar at the DJ Console, and escape the Decorated Gate.',
    debtorHideObjective: 'Weave through the Mandap, Garden, and Buffet until the music stops.',
    collectorObjective: 'Sweep the grand hall and gardens, guard the Decorated Gate, and tag every crasher.',
    debtorSteps: [
      'Charge the Dhol Station, Generator (and Chandelier Switch in 5–8p rooms).',
      'Optional: Hold noise at the DJ Console (Mandap) for 3s (15 ND) to halve radar for 12s.',
      'Power the Decorated Gate at the south entrance and make your exit.',
    ],
    collectorSteps: [
      'Sweep around the wide Mandap and Buffet aisles where Debtors hide behind tables.',
      'Stay alert if Debtors trigger the DJ Console—your radar range is halved for 12 seconds.',
      'Avoid the sweeping Wedding Procession and tag every Debtor.',
    ],
    mechanicTitle: 'DJ Console & Wedding Procession',
    mechanicSummary: 'Optional Action: Hold noise at the DJ Console (center Mandap) for 3s to spend 15 ND once per round and dampen all radar by 50% for 12s. Every 60s, a Procession marches south and slows anyone caught in it.',
    tacticalTip: 'Fire the DJ Console right before powering the Decorated Gate so the Collector cannot easily pinpoint your exit rush.',
    winDebtor: 'Power and escape through the Decorated Gate (or survive until closing in Pure Hide & Seek).',
    winCollector: 'Tag all Debtors or hold the hall until closing.',
    stationHints: {
      dhol: 'Dance Floor (Southwest)',
      generator: 'Buffet Hall (Northeast)',
      chandelier: 'East Mandap (Center East)',
    },
    exitHint: 'Decorated Gate (South Center)',
  },
  orbital_quiet: {
    id: 'orbital_quiet',
    title: 'Silent Orbit',
    story: 'Aboard Orbital Station Quiet, every sound echoes through metal decks—except outside in vacuum. Restore station systems and launch the Escape Pod.',
    debtorObjective: 'Charge station life-support systems, power the Escape Pod in Pod Bay, and launch.',
    debtorHideObjective: 'Use airlocks and cabin corridors to outlast the Auditor until lockdown lifts.',
    collectorObjective: 'Control the Wheel Corridor and Pod Bay, track airlock movements, and tag every Debtor.',
    debtorSteps: [
      'Charge the Oxygen Scrubber, Coolant Pump (and Comms Array in 5–8p rooms).',
      'Optional: Cycle a northern Airlock (Space, 4s) to cross the silent vacuum catwalk (12s oxygen).',
      'Power the Escape Pod in the southern Pod Bay and board to launch.',
    ],
    collectorSteps: [
      'Sweep the interior rings—sonar cannot function outside on the vacuum catwalk.',
      'Anticipate Debtors emerging from the West or East Airlocks after their 12s oxygen timer.',
      'Guard Pod Bay and tag every Debtor before launch.',
    ],
    mechanicTitle: 'Airlocks & Silent Vacuum Catwalk',
    mechanicSummary: 'Press Cycle (Space) at either northern Airlock (4s cycle) to step onto the Exterior Catwalk. In vacuum, movement is slower and oxygen lasts 12s, but you create ZERO new noise or blips and sonar cannot reach you (existing pending bills still land on schedule).',
    tacticalTip: 'Duck through an Airlock to cross from Laboratories to Cargo completely undetected—you return safely to cabin automatically if oxygen expires.',
    winDebtor: 'Power and board the Escape Pod (or survive until closing in Pure Hide & Seek).',
    winCollector: 'Tag all Debtors or stop the Escape Pod launch until closing.',
    stationHints: {
      oxygen: 'Hydroponics (West)',
      coolant: 'Cargo Bay (Northeast)',
      comms: 'Command Deck (Center)',
    },
    exitHint: 'Escape Pod · Pod Bay (South)',
  },
  toy_room: {
    id: 'toy_room',
    title: 'After Bedtime',
    story: 'Shrunk to toy scale after bedtime, every squeaker on the carpet can give you away. Charge the playroom toys and dive into the Toy Chest before morning.',
    debtorObjective: 'Charge the playroom stations while dodging Squeaker Pads, then escape into the Toy Chest.',
    debtorHideObjective: 'Hide behind blocks and plushies, avoid Squeaker Pads, and survive until morning.',
    collectorObjective: 'Listen for Squeaker Pad blips across the carpet, punish loud Nap Time mistakes, and tag everyone.',
    debtorSteps: [
      'Charge the Music Box, Toy Train Depot (and Piano Mat in 5–8p rooms).',
      'Steer around floor Squeaker Pads so they do not broadcast a sound blip to the Collector.',
      'Power the Toy Chest in the southwest corner and hop inside.',
    ],
    collectorSteps: [
      'Keep an eye on your radar for sudden Squeaker Pad noise blips on the central carpet.',
      'Push aggressively during Nap Time when loud Debtors rack up heavy extra Noise Debt.',
      'Corner Debtors around Cardboard Keep and tag them all.',
    ],
    mechanicTitle: 'Squeaker Pads & Nap Time',
    mechanicSummary: 'Walking over a Squeaker Pad sends a frozen sound blip to the Collector (10s pad cooldown). Every 50 seconds, Nap Time hits for 5s—making noise above 30% adds +6 ND/sec penalty debt.',
    tacticalTip: 'Hold Whisper (Shift) or pause charging during the 5-second Nap Time window to avoid massive bills.',
    winDebtor: 'Power and escape into the Toy Chest (or survive until closing in Pure Hide & Seek).',
    winCollector: 'Tag all Debtors or keep the Toy Chest shut until closing.',
    stationHints: {
      music: 'Cardboard Keep (West)',
      depot: 'Tiny Railway (East)',
      piano: 'Under the Desk (South)',
    },
    exitHint: 'Toy Chest (Southwest)',
  },
}

export function getMission(id: string): MapMission {
  return missions[id] ?? missions.midnight_library
}
