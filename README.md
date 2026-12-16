# NOISE DEBT

**Silence is expensive.** A top-down illustrated horror-comedy hide-and-seek game for two to eight people. Speak naturally to charge an escape route or sweep the dark with acoustic sonar, and pass your Noise Debt bill before it lands.

## Play locally

Use Node 22.12+ on the 22.x line, or Node 24+.

```sh
npm ci
npm run dev:rooms
```

Open [http://127.0.0.1:5174/](http://127.0.0.1:5174/).

- **Private Rooms** lets 2–8 players create or join a room with a 6-character code or invite link—no account required. Open the invite link in a separate browser profile to test two seats locally.
- **Play Solo** and **Field Training** use visibly marked practice bots and run fully offline without a room server (`npm run dev` starts the frontend alone).
- **Production startup:** run `npm run build` followed by `npm run start:rooms`, then open [http://127.0.0.1:5174/](http://127.0.0.1:5174/).

## Input modes & microphone privacy

- **Microphone Mode (Primary):** Click **Set up microphone** on the title screen, grant browser permission once, calibrate room tone and comfortable speaking volume, and click **Use microphone**. During gameplay, simply speak naturally—**no push-to-talk, no `Q` key, and no `Space` Charge key**. Speaking automatically drives Debtor machine/exit/DJ-console charging (when in range), Noise Debt, and Collector acoustic sonar. A live intensity meter sits directly below the radar (`MIC LIVE`, `QUIET ━━●━━ LOUD`, `%`, `dBFS`, signal band, threshold marker, and peak hold).
- **Button Mode (Accessibility Alternative):** Select **Use button input** in Settings at any time. Uses `W A S D` / Arrows (move), `Q` (noise), `Space` (Charge / Tag / Decoy / Cycle), `Shift` (Whisper), `E` (Pass bill), and full mobile touch controls.
- **Privacy:** Relative numeric loudness (`0..255`) is computed locally via AudioWorklet / Web Audio. Zero speech recognition, zero voice classification, zero recording, zero raw audio upload, and zero voice chat.

## Launch venues & cast

Play as **8 distinct Debtors** across **6 illustrated launch venues**, each with its own **themed Collector** and signature rule:

| Map | Signature rule | Collector |
|---|---|---|
| Midnight Library | Quiet zones double debt and charge. A roaming Librarian can shush loud Debtors. | The Librarian |
| Hostel Block C, 3 AM | Group charging and scheduled Lights Out. | Night Warden |
| Night Metro | Train Windows temporarily halve acoustic and bill radii. | Metro Inspector |
| The Wedding That Never Ended | One-use 15 ND DJ console dampens radar; ceremonial procession slows nearby actors. | Wedding DJ |
| Orbital Station Quiet | Timed airlocks open exterior routes with limited oxygen and silenced acoustics. | WARDEN-9 |
| The Toy Room | Squeaker pads emit frozen synthetic contacts; Nap Time adds a loudness premium. | Rattlebot |

All six venues support **Classic Escape** and **Pure Hide & Seek**, plus optional local game-only replays, PNG receipts, vertical WebM clips, and private challenge links.

[Microphone guide](docs/MICROPHONE.md) · [Player guide](docs/PLAYER_GUIDE.md) · [Private rooms](docs/PRIVATE_ROOMS.md) · [Privacy](docs/PRIVACY.md) · [Self-hosting](docs/DEPLOYMENT.md) · [Test report](TEST_REPORT.md) · [Release audit](docs/RELEASE_AUDIT.md) · [Status](STATUS.md)

The original research report is historical context. Binding rules live in `specs/`, production balance in `config/balance.v1.json`, and engineering decisions in [DECISIONS.md](DECISIONS.md).
