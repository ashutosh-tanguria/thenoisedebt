# NOISE DEBT status

**0.4.0 · Final Playable Release Candidate · 2026-12-16**

- **GitHub repository:** `https://github.com/ashutosh-tanguria/thenoisedebt.git` (branch `main`)
- **Automated verification (2026-12-16):**
  - `npm run lint`: pass (0 errors, 0 warnings)
  - `npm run typecheck`: pass
  - `npm run build`: pass (client `index.js` 90.93 kB gzip, CSS 11.68 kB gzip; server compiled cleanly)
  - `npm test`: **39/39 unit tests pass** (including all 6 map missions, 3-act TutorialController progression, AudioWorklet/Meter calibration & peak hold, deterministic bots, ledgers, occlusion, and replays)
  - `npm run validate:maps`: **6/6 venues pass**
  - `npm run test:rooms`: **12/12 WebSocket integration tests pass** (including 8-seat privacy boundaries, 100 ms / 250 ms RTT, reconnects, and atomic transfers)
  - `npm run test:load`: **28,327 ticks across 12 full 8-player rounds** on all 6 venues — tick p50 `0.038 ms`, p95 `0.132 ms`, p99 `0.321 ms`, RSS `121 MiB`
  - **Playwright Chromium E2E (`npm run test:e2e`):** **30/30 active scenarios pass** (1 env-gated benchmark skipped) — including first-time onboarding, full 3-act Interactive Tutorial, visual How to Play guide, all 6 map mission briefings & live objective checklists, 3-client multiplayer lobby + match + disconnect resilience, 2-client simultaneous 60.0 FPS cadence (p50 `16.7 ms`, render cost `0.4 ms`, heap `10 MiB`), mobile portrait/compact/landscape layouts, hands-free mic charging/sonar (`66 ms` attack latency), and zero console/page errors.

## Highlights in 0.4.0

- **Playable 3-Act Interactive Tutorial:** Hands-on 9-step playable tutorial using the real simulation engine across **Act 1 (Debtor Basics)**, **Act 2 (Ghost Decoys)**, and **Act 3 (Collector Hunt)** with live progress, world target highlight rings, contextual coaching adapted to Microphone vs Button Mode, celebration feedback, Skip Step / Skip Tutorial, and replayability from Title, How to Play, or Settings.
- **Distinct Missions & Briefings for All 6 Venues:** Added structured mission manifests (`packages/content/src/missions.ts`) with mission titles, context, step-by-step Debtor & Collector tasks, signature venue mechanics, tactical tips, and win conditions surfaced in Solo Selection, Room Lobby, Role Reveal, the live auto-updating HUD Objective Tracker, and the in-match Mission Briefing dialog (`M` key).
- **World Waypoints & Interactive Visual Feedback:** Added viewport-clamped directional objective waypoint arrows (`DHOL STATION · 7m`, `SERVICE EXIT OPEN`), pulsing proximity rings on nearby stations/exits, tag-lock rings when a visible Debtor is in tag range, bill-pass rings on eligible teammates, and in-world labels for Quiet Zone, Wedding DJ Console, Orbital Airlocks, and Toy Room Squeaker Pads—strictly preserving hidden-actor privacy.
- **Complete Multiplayer Flow Polish:** Redesigned Private Rooms entry into clear Profile + Host vs Join cards with live character preview; upgraded Room Lobby with 4-step checklist (`Invite → Configure → Ready → Start`), `Copy code` + `Copy invite link`, live player/ready count badge, ping readout, rich mission previews, role rotation guidance, late-joiner intermission continuation fix, online HUD latency badge, and post-round **Match Standings** scoreboard with intermission countdown.
- **Expanded Visual How to Play Manual & First-Time Onboarding:** Non-blocking first-time tutorial banner on Title screen + comprehensive Field Manual covering the core noise/debt/bill loop, color-coded roles, Radar & Signal Legend, Microphone privacy guarantee, and all 6 venues.

## How to run

```sh
npm ci
npm run build
npm run start:rooms
```

Open [http://127.0.0.1:5174/](http://127.0.0.1:5174/). For hot-reload development, run `npm run dev:rooms`.

## Open manual review gates (Hardware-only)

- **Physical microphone walkthrough:** Automated tests verified the real Web Audio / AudioWorklet pipeline with synthetic streams; real laptop/USB/Bluetooth microphones require owner testing on physical hardware.
- **Physical mobile & multi-friend LAN/HTTPS playtest:** Emulated mobile touch viewports and multi-browser desktop/mobile clients passed; testing on physical phones and across friends' machines remains for the owner's consolidated testing session.
