# NOISE DEBT status

**0.3.0-preview.1 · Release Candidate · 2026-12-16**

- **GitHub repository:** `https://github.com/ashutosh-tanguria/thenoisedebt.git` (branch `main`)
- **Automated verification (2026-12-16):**
  - `npm run lint`: pass (0 errors, 0 warnings)
  - `npm run typecheck`: pass
  - `npm run build`: pass (client `index.js` 76.98 kB gzip, CSS 9.10 kB gzip; server compiled cleanly)
  - `npm test`: **37/37 unit tests pass** (including AudioWorklet/Meter peak hold, signal bands, dBFS formatting, adaptive background floor, all 6 maps, deterministic bots, ledgers, occlusion, and replays)
  - `npm run validate:maps`: **6/6 venues pass**
  - `npm run test:rooms`: **12/12 WebSocket integration tests pass** (including 8-seat privacy boundaries, 100 ms / 250 ms RTT, reconnects, and atomic transfers)
  - `npm run test:load`: **28,327 ticks across 12 full 8-player rounds** on all 6 venues — tick p50 `0.042 ms`, p95 `0.142 ms`, p99 `0.298 ms`, RSS `122 MiB`
  - **Playwright Chromium (production build):** **28/28 scenarios pass** (single-client & two-client simultaneous medium cadence p50/p95 `16.7 / 16.7 ms` [60.0 FPS], render cost p50 `0.4–0.5 ms`, p95 `0.7–0.9 ms`, local mic attack latency `64 ms`)
  - **Playwright Firefox (production build):** **5/5 scenarios pass** (title/settings/keyboard, mic permission denial, hands-free Debtor voice charging, Night Metro, Wedding That Never Ended)

## Highlights in 0.3.0-preview.1

- **Hands-free Microphone Mode:** AudioWorklet audio-thread RMS processor (`apps/game/public/mic-worklet.js`) with seamless `AnalyserNode` fallback, adaptive background noise floor, peak-hold decay, dBFS and signal-band telemetry, remembered input device selection, auto-resume on user gesture, automatic Debtor machine/exit/DJ-console charging by voice (no `Q` or `SPACE` required), and automatic Collector sonar with cooldown & quiet rearm.
- **Tactical Radar & Live Mic HUD Cluster:** Enlarged brass-bezel oscilloscope radar (`166×166 px` desktop, `200×200 px` large mode, responsive mobile) paired directly with a prominent live microphone intensity meter (`MIC LIVE`, `QUIET ━━●━━ LOUD`, `LEVEL: %`, `dBFS`, signal band badge, threshold marker, peak hold, and Collector sonar readiness).
- **Character & Environment Overhaul:** All 8 Debtors rebuilt with custom layered 2.5D outfits matching the title artwork (including Nima's mustard field jacket & teal courier satchel) and back-view hair/hoods; all 6 Collectors redesigned with distinct silhouettes and animated heads/props; all 6 launch venues overhauled with rich architectural props, carpets, wedding fairy lights/guest seating/mandap/DJ console, lighting, and animated feedback; expanded Character Selection showcasing all 8 Debtors and 6 Collectors.
- **4-Bus Audio Mix & Mobile Polish:** Independent Master, Music, Sound Effects, and Ambient sliders (auto-ducked when mic is active), menu ambience, venue soundscapes, and responsive portrait/landscape mobile layouts verified with zero clipping or overlap.

## How to run

```sh
npm ci
npm run build
npm run start:rooms
```

Open [http://127.0.0.1:5174/](http://127.0.0.1:5174/). For hot-reload development, run `npm run dev:rooms`.

## Open manual review gates

- **Physical microphone walkthrough:** Automated microphone verification used synthetic Web Audio streams. Physical laptop/USB/Bluetooth microphones must be tested by the owner following [docs/MICROPHONE.md](docs/MICROPHONE.md).
- **Owner visual & gameplay review:** Review the updated screenshots in [docs/evidence/p11/after/](docs/evidence/p11/after/) (including Wedding, all 6 venues, live mic meter, and mobile layouts) and playtest balance.
- **Physical mobile & trusted HTTPS LAN testing:** Emulated touch viewports passed; physical Android/iOS devices and trusted HTTPS/WSS cross-device rooms remain separate owner checks.

**Next exact step:** Open [http://127.0.0.1:5174/](http://127.0.0.1:5174/) with a real physical microphone, run the walkthrough in [docs/MICROPHONE.md](docs/MICROPHONE.md) in both Debtor and Collector roles (and across a private room), and record owner sign-off before tagging a public release.
