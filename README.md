# NOISE DEBT

**Silence is expensive.** A top-down horror-comedy hide-and-seek game for two to eight people. Make noise to charge an escape route, duck the Collector’s sonar and pass the bill before it lands.

## Play locally

Use Node 22.12+ on the 22.x line, or Node 24+.

```sh
npm ci
npm run dev:rooms
```

Open [http://127.0.0.1:5174/](http://127.0.0.1:5174/). **Private Rooms** lets you create or join without an account. Open the invitation in a separate browser profile to test two seats. **Play Solo** and **Field Training** use marked bots and work without a room server. `npm run dev` starts the frontend alone.

To launch the production build, use `npm run build` followed by `npm run start:rooms`.

## Venues

| Map | Signature rule | Collector |
|---|---|---|
| Midnight Library | Quiet zones double debt and charge. A roaming Librarian can shush loud Debtors. | The Librarian |
| Hostel Block C, 3 AM | Group charging and scheduled Lights Out. | Night Warden |
| Night Metro | Train Windows temporarily halve acoustic and bill radii. | Metro Inspector |
| The Wedding That Never Ended | A one-use, 15 ND DJ console dampens radar. A procession periodically slows nearby characters. | Wedding DJ |
| Orbital Station Quiet | Airlocks open timed exterior routes with limited oxygen and quieter movement. | WARDEN-9 |
| The Toy Room | Squeaker pads emit frozen synthetic contacts. Nap Time adds a loudness premium. | Rattlebot |

All six support Classic Escape and Pure Hide & Seek. Optional local replays open from the receipt after a round. Choose **Set up microphone** to play with your voice. Speaking drives sonar, charging and debt. Choose **Use button input** in Settings to play with keyboard or touch.

[Microphone verification](docs/MICROPHONE.md) · [Player guide](docs/PLAYER_GUIDE.md) · [Private rooms](docs/PRIVATE_ROOMS.md) · [Privacy](docs/PRIVACY.md) · [Self-hosting](docs/DEPLOYMENT.md) · [Verification](TEST_REPORT.md) · [Current checkpoint](STATUS.md)

The original research report is historical context. The binding rules live in `specs/`, production balance in `config/balance.v1.json`, and continuation decisions in [DECISIONS.md](DECISIONS.md).
