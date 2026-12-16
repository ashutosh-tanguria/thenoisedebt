# NOISE DEBT 0.3.0-preview.1 Release Audit

**Date:** 2026-12-16  
**Target Version:** `0.3.0-preview.1`  
**Verdict:** **Ready for owner physical-microphone & visual release review.** All automated functional, multiplayer, security, privacy, performance, and cross-browser gates pass cleanly; physical microphone hardware, physical mobile phones, and owner visual/balance sign-off remain explicit manual acceptance gates.

| Area | Evidence | Status |
|---|---|---|
| Hands-free Microphone Mode (Debtor & Collector) | `apps/game/public/mic-worklet.js`, `microphone.ts`, `levels.ts`, `main.ts`, 37 unit tests, solo & online Chromium + Firefox E2E | **Automated pass** (synthetic Web Audio). Physical mic walkthrough pending owner test ([docs/MICROPHONE.md](MICROPHONE.md)). |
| Privacy & no raw audio | AudioWorklet posts scalar RMS only; WebSocket input schema sends integer `loud` (`0..255`) only; replays/exports contain zero mic audio | **Verified** in unit, socket, and E2E wire-inspection tests. |
| Tactical Radar & Live Mic HUD Cluster | `apps/game/src/render/scope.ts`, `ui.ts`, `style.css`, visually inspected desktop & mobile screenshots | **Verified** (no unauthorized Collector coordinates exposed to Debtors; responsive desktop, portrait, compact, and landscape). |
| 8 Debtors, 6 Collectors & Cast Selection | `castArt.ts`, `headArt.ts`, `characters.ts`, `character-selection.png`, `online-mic-charge.png`, `online-mic-collector.png` | **Implemented & inspected.** Owner visual sign-off pending. |
| All 6 Venue Environments & Lighting | `venueArt.ts`, `venueDecor.ts`, `libraryArt.ts`, `world.ts`, all 6 venue screenshots + Wedding mandap walkthrough | **Implemented & inspected.** Owner visual sign-off pending. |
| Classic Escape, Pure Hide & Seek, Solo & Private Rooms | 37 unit tests, 12 WebSocket integration tests, 28 Chromium E2E, 5 Firefox E2E | **All pass.** |
| Audio Mix & Game Feel | 4-bus Web Audio mixer (`synth.ts`) with Master/Music/SFX/Ambient sliders & mic ducking | **Implemented & built.** |
| Performance (7 GB RAM / integrated graphics target) | Single & two-browser Medium: `16.7 ms` p50/p95 (60 FPS), `0.4–0.9 ms` render cost, `10 MiB` heap; load benchmark `0.042 ms` p50 / `0.298 ms` p99 tick | **Measured & within budget** on host workstation; external physical GPU/thermal tests remain open. |
| Packaging & clean runtime extraction | `scripts/package-release.py` source & runtime ZIPs, `MANIFEST.sha256`, `SHA256SUMS`, clean extraction startup check | **Verified** locally. |
| GitHub repository sync | `https://github.com/ashutosh-tanguria/thenoisedebt.git` (`main`) | **Verified** synchronized. |
