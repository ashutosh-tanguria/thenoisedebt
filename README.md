# NOISE DEBT (v0.4.0)

**Silence is expensive.** A top-down illustrated horror-comedy hide-and-seek game for **2–8 players**. Speak naturally to charge escape machines or sweep the dark with acoustic sonar—and pass your pending Noise Debt bill before it triggers a radar ping that exposes you to the Collector.

## Quick start (Play locally)

Requires Node **22.12+** (or Node 24+).

```sh
npm ci
npm run build
npm run start:rooms
```

Open **[http://127.0.0.1:5174/](http://127.0.0.1:5174/)** in your browser.

For hot-reload development, run `npm run dev:rooms` instead of `build` + `start:rooms`.

## How the game works

1. **Interactive Tutorial (Start here!):** New players see an **Interactive Tutorial** prompt on the title screen (also accessible anytime via **INTERACTIVE TUTORIAL**, **How to play**, or **Settings**). It teaches all core mechanics through hands-on play across 3 short acts:
   - **Act 1 — Debtor Basics:** Move, charge machines using noise, pass a pending bill to a teammate before the 12-second countdown expires, use Whisper, and unlock/escape through the exit.
   - **Act 2 — Ghost Decoys:** Place false sound blips on the Collector’s radar after being tagged.
   - **Act 3 — Collector Hunt:** Hunt in near-darkness, fire Sonar sweeps, read frozen Echoes, and tag close with `Space`.
2. **Classic Escape vs. Pure Hide & Seek:**
   - **Classic Escape:** Debtors follow golden waypoints & the live Objective Tracker to charge all venue machines (2 machines in 2–4p rooms, 3 in 5–8p rooms), power the Exit, and step through to win. The Collector wins by tagging every Debtor or holding them off until closing.
   - **Pure Hide & Seek:** No machines—Debtors outlast the timer while managing noise, Whisper, and delayed bills.
3. **Mission Briefings (`M` key):** Every match begins with a role & mission reveal card, and you can press **`M`** (or click **Mission**) anytime to inspect the current map’s objectives, venue mechanic, tactical tip, and win/loss conditions.

## Private Multiplayer (2–8 players, no account required)

1. Click **PRIVATE ROOMS** on the title screen.
2. Enter your **Player name**, choose your **Debtor Avatar**, and click **Create room** (or enter a friend’s 6-character code and click **Join room**).
3. Share the **6-character room code** (`Copy code`) or direct **invite link** (`Copy invite link`). To test locally with two players, open the invite link in a second browser window or private profile.
4. The Host chooses the **Map**, **Mode**, and **Match length** (1 round, 3 rounds, or full role rotation). Everyone clicks **Ready**, then the Host clicks **Start match**.
5. Roles assign automatically (1 Collector + remaining Debtors) and rotate fairly each round, with live **Match Standings** shown after every round.

## Six Launch Venues & Missions

| Map | Mission | Signature Mechanic & Hazard | Collector |
|---|---|---|---|
| **Midnight Library** | *Overdue After Closing* | **Quiet Zone** (Card Archives) doubles both machine charge speed AND Noise Debt; patrolling **Librarian** shushes loud Debtors. | The Librarian |
| **Hostel Block C, 3 AM** | *Curfew Breaker* | **Co-op Boost** (+50% charge speed when 2+ Debtors charge together); **Lights Out** dims corridors every 60s. | Night Warden |
| **Night Metro** | *Last Train Home* | **Train Window** halves sonar and bill rings for 6s every 35s; **Maintenance Bypass** routes below Platform 02. | Metro Inspector |
| **The Wedding That Never Ended** | *Crash the Reception* | Optional **DJ Console** (hold 3s, 15 ND) dampens radar by 50% for 12s; **Wedding Procession** slows anyone in its path. | Wedding DJ |
| **Orbital Station Quiet** | *Silent Orbit* | **Airlocks** (4s cycle) open the **Vacuum Catwalk** (zero sound, zero sonar, 12s oxygen auto-return). | WARDEN-9 |
| **The Toy Room** | *After Bedtime* | **Squeaker Pads** broadcast frozen sound blips if stepped on; **Nap Time** adds +6 ND/s penalty for loud noise. | Rattlebot |

## Microphone Mode & Strict Privacy

- **Microphone Mode (Hands-Free):** Click **Set up microphone** on the title screen, grant permission, complete the quick room-tone & voice calibration, and click **Use microphone**. During play, simply speak naturally—**no `Q` key and no `Space` Charge key needed**. Debtors charge machines, exits, and the Wedding DJ Console automatically by voice; Collectors trigger Sonar automatically by voice.
- **Button Mode (Accessibility Alternative):** Always available in Settings (`Use button input`). Uses `W A S D` / Arrows (move), `Q` (Noise / Sonar), `Space` (Charge / Tag / Decoy / Cycle Airlock), `Shift` (Whisper), `E` (Pass bill), `M` (Mission Briefing), and full mobile touch controls.
- **Strict Privacy Guarantee:** Only locally computed relative loudness (`0..255`) is measured via AudioWorklet / Web Audio. **Zero speech recognition, zero emotion/sound classification, zero voice ID, zero raw audio recording, zero audio upload, and zero voice chat.**

[Microphone guide](docs/MICROPHONE.md) · [Player guide](docs/PLAYER_GUIDE.md) · [Private rooms](docs/PRIVATE_ROOMS.md) · [Privacy](docs/PRIVACY.md) · [Self-hosting](docs/DEPLOYMENT.md) · [Test report](TEST_REPORT.md) · [Status](STATUS.md)
