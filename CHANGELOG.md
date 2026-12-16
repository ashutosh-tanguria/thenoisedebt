# Change log

## 0.4.0 · Complete Gameplay Clarity, Interactive Tutorial & Multiplayer Polish · 2026-12-16

- **Playable 3-Act Interactive Tutorial (`apps/game/src/tutorial.ts`):** Built a 9-step interactive tutorial running on the real `Round` simulation across Debtor Basics (move, noise charge, bill transfer, Whisper & radar, exit escape), Ghost Decoys, and Collector Hunt (darkness, sonar sweep, echo tracking, close tag). Includes live step bar, pulsing world beacons, dynamic Microphone/Button Mode instructions, Skip Step / Skip Tutorial, first-time onboarding strip, and Orientation Complete summary.
- **Distinct Missions & Briefings for All 6 Venues (`packages/content/src/missions.ts`):** Authored unique missions (*Overdue After Closing*, *Curfew Breaker*, *Last Train Home*, *Crash the Reception*, *Silent Orbit*, *After Bedtime*) with story context, role-specific step-by-step tasks, map mechanics/hazards, tactical tips, and win/loss conditions surfaced in map previews, Role Reveal, the live HUD Objective Checklist, and the in-match Mission Briefing dialog (`M` key).
- **World Waypoints & Contextual Feedback (`apps/game/src/render/world.ts`):** Added directional off-screen objective waypoints for Debtors (never revealing hidden players), proximity rings on nearby stations/exits, Collector tag-lock rings on visible Debtors in tag range, bill-pass target rings, Hide Start guidance, and tasteful floor labels for Quiet Zone, Wedding DJ Console, Orbital Airlocks, and Toy Room Squeaker Pads.
- **Multiplayer End-to-End Polish (`apps/game/src/room-ui.ts`, `apps/server/src/rooms.ts`, `packages/shared/src/protocol.ts`):** Split Private Rooms entry into Profile (with live avatar preview) + Host vs Join cards; added 4-step lobby checklist, `Copy code` + `Copy invite link`, live player/ready count and ping readout, role rotation note, live Match Standings scoreboard and intermission countdown inside the round receipt, HUD online latency pill, and fixed late-joiner continuation during intermission.
- **Visual Field Manual & QA (`apps/game/src/ui.ts`, `tests/e2e/experience.spec.ts`, `tests/unit/missions-tutorial.test.ts`):** Expanded How to Play with the 3-step Noise Debt loop, color-coded role cards, Radar & Signal Legend, and all 6 venue cards. Verified with 39/39 unit tests, 12/12 WebSocket integration tests, 8-player load test, and 30/30 active Playwright E2E tests with screenshot review across desktop and mobile.

## 0.3.0-preview.1 · Complete Finish Pass · 2026-12-16

- **Real hands-free Microphone Mode:** Added audio-thread `AudioWorklet` RMS processor (`apps/game/public/mic-worklet.js`) with seamless `AnalyserNode` fallback, adaptive bounded noise-floor tracking, peak-hold decay, dBFS and signal-band telemetry, remembered input device selection, and gesture auto-resume. Removed the `Space` Charge requirement in Microphone Mode so Debtors charge machines, exits, and the Wedding DJ Console automatically by speaking within valid range/LOS, while hiding `Q Noise` and `SPACE Charge` prompts in Microphone Mode.
- **Tactical Radar & Live Mic HUD Cluster:** Rebuilt `RadarScope` at 360×360 HiDPI with brass bezel, range rings, sonar readiness bezel arc, distinct echo/ambient/decoy/bill/exit glyphs, and live Debtor acoustic emission feedback (with zero unauthorized enemy visibility). Mounted a prominent live microphone intensity meter directly below the radar (`MIC LIVE`, `QUIET ━━●━━ LOUD`, `LEVEL: %`, `dBFS`, signal band, threshold marker, peak hold, and Collector sonar status).
- **Character & Cast Selection Overhaul:** Rebuilt all 8 Debtors with layered 2.5D outfits matching the title artwork (including Nima's mustard field jacket & teal satchel) and custom back-view hair/hoods; rebuilt all 6 themed Collectors (including The Librarian's Quietus Noise Stamp & brass radar head, Wedding DJ's equalizer visor & sherwani, WARDEN-9's EVA dome, and Rattlebot's spinning wind-up key); replaced the vertical floor ring with a perspective floor ellipse; expanded Character Selection to showcase all 8 Debtors and all 6 Collectors simultaneously.
- **Complete 6-Venue Environment & Lighting Overhaul:** Enriched Wedding (fairy-light catenaries, draped wedding guest chairs with sashes, royal lotus carpets with fringe, brass mandap urns/glow, twin-speaker glowing DJ booth, marigold arches), Midnight Library (banker's lamps, reading chairs, brass Quiet Zone inlay), Hostel Block C (plaid beds, sneakers, mess thalis, carrom lounge, durrie rugs, room plaques), Night Metro (recessed railway tracks, illuminated train cabins, backlit vending machines, route lines, service bay), Orbital Station Quiet (deep-space nebula/horizon, glowing floor guide strips, photovoltaic solar arrays), and Toy Room (curving wooden train tracks, giant floor piano mat, patchwork button quilt, crayons, plush bear, star nightlights).
- **Audio Mix, Menu & Mobile Polish:** Added independent Master, Music, Sound Effects, and Ambient volume controls with automatic ducking when the microphone is live, menu ambient pad, paper-rustle and stamp SFX, charging harmonic feedback, subtle title parallax, and verified overlap-free mobile portrait (`390×844`), compact (`320×568`), and landscape (`844×390`) layouts.
- **Verification & GitHub Sync:** All 37 unit tests, 12 WebSocket integration tests, 28 Chromium E2E checks (60.0 FPS single & two-client frame cadence), and 5 Firefox checks pass against the production build; linked and pushed to `https://github.com/ashutosh-tanguria/thenoisedebt.git`.

## 0.3.0-preview.1 · P11 · 2026-12-07

- Separated Microphone Mode and Button Mode. Calibrated audio feeds automatic Collector sonar and authoritative Debtor debt and charging. Added an acoustic preview, local diagnostics and a live gameplay meter.
- Added illustrated directional heads, rigged movement and event poses, six distinct Collector uniforms, a painted mandap and more detailed furniture and lighting across all six venues.
- Enlarged the desktop radar, clarified sonar cooldown and quiet rearm, and surfaced machine progress. Added a direct microphone setup entry from the title.

## 0.2.0-preview.1 · 2026-12-07

- Added all six launch venues to offline practice and private rooms, with signature rules, population layouts, previews and map-specific objectives.
- Added eight Debtors, six themed Collectors, Ghost styling, animated lobby portraits and original Midnight Library title key art.
- Added opt-in replay history with highlights, local replay import and export, silent vertical clips, and private challenge links. The round receipt remains downloadable as PNG.
- Added a compiled Node production launcher with same-origin room endpoints and an explicit static asset allowlist.


## P04.1 radar and gameplay quality · 2026-12-07

- Reduced maximum sonar to six tiles and ambient hearing to seven. Added brief windup, rearming during silence, expiring frozen echoes, static explored geometry, and reached-cell illumination. Delayed debt bills retain their independent global coarse reveal.
- Tightened actor, interaction and objective projections, including per-view event IDs and reconnect snapshots. Kept private-room flows and both solo rulesets on the same 20 Hz simulation.
- Added microphone testing, device choice, a radius preview, and capture freshness checks. Added role artwork to selection/reveal, a circular directional scope, and Low, Medium and High graphics options.

## Private multiplayer checkpoint · 2026-12-07

- Phase 03 added authenticated 2–8-player private rooms, code and link invitations, ready and host controls, Collector rotation, server-owned rounds and receipts, rematches, host migration, and recovery within the disconnect grace. Online rounds use the existing simulation and Midnight Library in both modes.
- Phase 04 verified the live packet boundary, the networked ledger, both modes with injected latency, and touch input and seat recovery. It tightened anonymous radar/event projection, reconnect and stale input behavior, role-specific touch controls, online captions, and the landscape HUD.

## v0.1.0 · first playable · 2026-12-07

- Phase 00 established the npm workspace, checked-in dependency lock, strict TypeScript, validated balance and map grid, seeded fixed-step utilities, lint, test and build. Development and preview use loopback port 5174. The optional health process uses port 3001.
- Phase 01 added the illustrated Midnight Library, Collector and Debtor animation, keyboard and touch, optional local microphone calibration, sound blips and acoustic sonar, role-specific projections, and reduced-motion and Low graphics settings.
- Phase 02 added short field training and full solo Classic Escape and Pure Hide & Seek, local bots, persistent machine charge, delayed bills, atomic transfer, Whisper, tag, Ghost decoys, the QUIET zone and Librarian, scorekeeping, receipts, PNG saves and rematch.
