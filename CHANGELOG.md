# Change log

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
