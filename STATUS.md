# NOISE DEBT status

**0.5.0 · Party-Game Transformation · 2026-12-19**

- **GitHub repository:** `https://github.com/ashutosh-tanguria/thenoisedebt.git` (branch `main`)
- **Automated verification (2026-12-19):**
  - `npm run lint`: pass (0 errors, 0 warnings)
  - `npm run typecheck`: pass
  - `npm run build`: pass (client `index.js` 96.20 kB gzip, CSS 12.01 kB gzip; server compiled cleanly)
  - `npm test`: **48/48 unit tests pass** (including new `party.test.ts` covering Dash/Lunge, Distraction Toss, Overdrive Sense, LOS-private Emotes, Slip/Bell/Boost/Hide props across all 6 maps, configurable round durations, and `levels.test.ts` Quick Auto-Calibrate + sensitivity presets)
  - `npm run validate:maps`: **6/6 venues pass** (compact, standard, and full layouts)
  - `npm run test:rooms`: **12/12 WebSocket integration tests pass** (including 8-seat privacy boundaries, 100 ms / 250 ms RTT, reconnects, and atomic transfers)
  - `npm run test:load`: **22,339 ticks across 12 full 8-player rounds** on all 6 venues — tick p50 `0.057 ms`, p95 `0.171 ms`, p99 `0.453 ms`, RSS `124 MiB`
  - **Playwright Chromium E2E (`npm run test:e2e`):** Stopped early at owner request (`experience.spec.ts` onboarding/tutorial, 6-map briefings, and keyboard accessibility passed before stop; 3-client lobby E2E test flagged a failure to follow up on next pass).

## Highlights in 0.5.0

- **Party-Game Movement & Abilities:** Snappy acceleration/turning, **Dash / Lunge / Zip (`C`)** with cooldown and afterimage trail, **Debtor Distraction Toss (`F`, 2 charges)**, **Collector Overdrive Sense (`F`, +1.5 tile sight & speed surge)**, and LOS-private **Party Emotes (`T`)** (`SHH!`, `AACK!`, `HAHA!`, `WOO!`).
- **Interactive Party Props on All 6 Maps:** Server-authoritative **Slip** spills, **Bell** noisemakers, **Boost** speed strips, and **Hide** spots placed and validated across Midnight Library, Hostel Block C, Night Metro, Endless Wedding, Orbital Station Quiet, and Toy Room.
- **Microphone Pipeline Overhaul:** Added **Quick Auto-Calibrate (1s)** with click-resistant noise-floor estimation alongside manual calibration, **Low / Normal / High** sensitivity presets (`0.72 / 1.15 / 1.65`), zero-signal mute diagnostics, and adaptive steady-fan rejection — 100% local numeric intensity only.
- **2.5D Visual Juice & Synthetic Audio:** Pooled particle bursts (footstep dust, dash puffs, slip splashes, confetti on task/exit/escape, tag sparks), controlled screen shake (respecting Reduced Motion), chase-tension vignette pulse, and new procedural SFX cues.
- **Streamlined UI/UX & Configurable Round Length:** Cleaner party-game Title screen, HUD ability pills with live cooldowns, and **Quick (90s) / Standard (2.5m) / Long (3.5m)** round length selector in Solo and Private Rooms.

## How to run

```sh
npm ci
npm run build
npm run start:rooms
```

Open [http://127.0.0.1:5174/](http://127.0.0.1:5174/).

## Pending checks

- Full Playwright E2E pass (investigate the 3-client lobby E2E failure observed before early stop).
- Physical microphone walkthrough (laptop/USB/Bluetooth hardware).
- Physical mobile & multi-friend LAN/HTTPS playtest.
