# Microphone setup, verification, and troubleshooting guide

NOISE DEBT is designed to be played hands-free in **Microphone Mode**: speak naturally to generate noise, charge machines (as a Debtor), and trigger acoustic sonar (as a Collector). There is **no push-to-talk**, **no `Q` key**, and **no holding `Space` to charge** in Microphone Mode.

> **Privacy guarantee:** NOISE DEBT measures **relative numeric loudness only** (`0..255`) inside your browser. It performs **zero** speech recognition, transcription, voice identification, AI sound classification, audio recording, raw audio upload, or voice chat. Replays, PNG receipts, and vertical clips never contain microphone audio.

---

## 1. First-time setup & calibration

Open [http://127.0.0.1:5174/](http://127.0.0.1:5174/) in Chromium or Firefox (use headphones if speakers feed back into your microphone).

1. On the title screen, click **Set up microphone** (or open **Settings → Microphone setup & noise input**).
2. Click **Calibrate microphone** and allow browser microphone permission when prompted.
3. If you have multiple inputs, pick your hardware under **Microphone** (your choice is remembered for future visits; changing devices starts a fresh calibration).
4. **Step 2 — Room tone (3 s):** Stay comfortably quiet while the game measures your room's ambient noise floor.
5. **Step 3 — Voice level (2 s):** Speak at a normal, comfortable volume (no need to shout!).
6. **Step 4 — Live verification:** Once you see **Calibrated**, speak and watch:
   - The horizontal intensity bar, `%` level, relative `dBFS` reading, peak-hold marker, and signal band (`SILENT` / `QUIET` / `SOUND DETECTED` / `SPEAKING` / `LOUD SIGNAL`).
   - The live **Sonar preview** grid responding with intensity-scaled acoustic sweeps (`2 + 4L`, capped at `6` tiles).
7. Click **Use microphone** to enter **Microphone Mode**.

---

## 2. How Microphone Mode works in a match

The live microphone meter is mounted directly below the **Radar** in the upper-right HUD cluster (`MIC LIVE`, `QUIET ━━●━━ LOUD`, `LEVEL: %`, `dBFS`, and signal band).

### As a Debtor
- **Silence:** No noise generated, no Noise Debt added, charging stops.
- **Speaking naturally:** Generates proportional noise and delayed Noise Debt.
- **Automatic machine charging:** Walk within interaction range and line of sight of a machine (e.g., Returns Scanner, Dhol Station, Water Cooler), powered Exit, or the Wedding DJ Console and **simply speak**. Louder valid voice input charges faster; stopping speech pauses charging immediately. No `Space` or `Q` key is needed.
- **Whisper (`Shift`):** Reduces your effective noise radius and debt rate when you need quieter movement.
- **Airlocks (Orbital Station Quiet):** Press `Space` (`Cycle`) explicitly so stray sounds never accidentally lock you into an airlock cycle.

### As a Collector
- **Automatic sonar:** Wait for `SONAR: READY` (on the upper-right cluster and bottom bar), then **speak above the threshold marker** (`0.2 s` windup).
- The server fires an authoritative acoustic pulse (`2 + 4L` tiles, max `6` tiles), illuminates reachable corridors, and plots **frozen echoes** (`0.8 s`) on both the world and the Radar.
- **Quiet rearm & cooldown:** Holding a continuous sound does not spam sonar. After a scan (`1.5 s` cooldown), briefly return to silence until the HUD shows `READY`, then speak again.
- **Tagging:** Move close with line of sight and press `Space` (or tap **Tag** on touch).

---

## 3. Button Mode (accessibility alternative)

You can switch to **Button Mode** at any time via **Settings → Use button input** (no microphone permission required):
- **Desktop:** `W A S D` / Arrows move · `Q` Noise · `Space` Charge / Tag / Decoy / Cycle · `Shift` Whisper · `E` Pass bill · `Esc` Pause/Settings.
- **Touch / Mobile:** Left virtual joystick · **Noise**, **Charge / Tag / Decoy**, **Whisper**, and **PASS** buttons.

The game never silently switches away from Microphone Mode. If microphone capture fails or is denied, the error is explained and **Use button input** is offered explicitly.

---

## 4. Physical microphone owner walkthrough

Because automated tests use synthetic Web Audio streams, verify physical hardware with these steps:

1. **Calibration & Live Meter:** Complete setup with your real microphone. Verify silence rests near `0%` (`SILENT`/`QUIET`), soft speech moves into `SOUND DETECTED`, normal speech moves into `SPEAKING`, louder speech peaks cleanly, and stopping speech drops back smoothly.
2. **Collector Solo (`Field Training → Collector`):** Keep your hands off `Q`. Speak once when `HUNT IN PROGRESS` starts — verify automatic sonar sweep, radar update, `COOLING 1.5s`, quiet rearm (`QUIET TO REARM` → `READY`), and a second sweep on a new spoken burst.
3. **Debtor Solo (`Field Training → Debtor`):** Stand beside the Returns Scanner with hands off `Q` and `Space`. Speak naturally — verify `Returns scanner · Charging` activates automatically, progress rises, debt accrues, and stopping speech stops charging immediately.
4. **Private Room (2 browsers / 2 players):** Calibrate both players in lobby settings, start a Classic Escape round, and verify Debtor speech creates ambient sound contacts for the nearby Collector, automatic charging works over the network, and tab-switching/reconnection resumes cleanly.

---

## 5. Troubleshooting

| Symptom | What to check |
|---|---|
| Permission denied or blocked | Click the browser address bar lock/site-settings icon, allow **Microphone**, reload if prompted, and click **Calibrate microphone**. |
| Meter stays flat / wrong input selected | Open system Sound Settings (e.g., Ubuntu **Settings → Sound → Input**), verify the mic is unmuted and moving, then select that exact device in **Settings → Microphone**. Bluetooth headsets often override the default input. |
| `MIC PAUSED` or audio suspended | Click or tap anywhere in the game window (auto-resumes `AudioContext`), or click **Resume microphone** in Settings. Ensure the tab is in the foreground. |
| Calibration says "No usable voice range" | Stay quiet during the 3-second Room tone phase and speak steadily during the 2-second Voice phase. Check hardware mute switches or lower background fan/speaker noise. |
| Collector meter moves but sonar does not fire | Confirm the round is in `HUNT IN PROGRESS`, sonar says `READY`, and your level crosses the white threshold line on the meter for at least `0.2 s`. After a pulse, pause briefly in silence to rearm. (Orbital's exterior vacuum blocks sonar.) |
| Debtor meter moves but machine does not charge | Confirm you are playing **Classic Escape** and stand within interaction reach + clear line of sight until the interaction banner shows `Speak to charge`. |
| Works on `127.0.0.1` but not on LAN / phone | Browsers require a **Secure Context** (`https://` or `localhost`) for `getUserMedia`. Serve over trusted HTTPS/WSS when playing from a phone or second computer on LAN. |

Expand **Settings → Microphone diagnostics** to inspect permission state, processor (`audioworklet` or `analyser`), actual browser-applied track constraints (`sampleRate`, `channelCount`, `autoGainControl`, `noiseSuppression`, `echoCancellation`), raw/smoothed RMS, dBFS, noise floor, processed window count, and per-window CPU work.
