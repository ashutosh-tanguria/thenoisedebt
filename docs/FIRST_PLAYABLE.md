# Run the NOISE DEBT first playable

Use Node 22.12+ on the 22.x line or Node 24 LTS, and npm. From the project directory:

```bash
npm ci
npm run dev
```

Open [the local game](http://127.0.0.1:5174/). Choose **Play Solo** for a complete round, or **Field Training** for a short, interactive drill. Each option lets you select Classic Escape or Pure Hide & Seek and choose your starting role. Computer-controlled opponents are visibly labeled **BOT**. Full solo rematches rotate the Collector. Field Training repeats your selected role.

**Debtor.** Move around the shelves. In Classic, stand next to a machine and hold Charge while producing controlled noise. Once both stations are charged, power the Service Exit with eight effective seconds of noise, then step through the door. In Pure Hide & Seek, survive until closing. Debt starts its countdown on the first credited sound and bills at your position when the clock reaches zero. Choose a nearby Debtor using **Pass** to transfer the whole pending bill. Whisper reduces exposure. The Archives’ QUIET zone doubles debt and charge throughput, and the roaming Librarian can briefly slow you at high intensity.

**Collector.** Hold Noise or use a calibrated microphone to sweep through reachable aisles. Pale diamonds are frozen echoes, and dashed coral rings are issued bills. Get within arm’s reach and press Tag. As a Ghost you can place two decoys using the primary action.

| Action | Keyboard | Touch |
|---|---|---|
| Move | WASD or arrow keys | Left stick |
| Make noise | Hold Q | Tap Noise to toggle |
| Charge, tag or place decoy | Space | Primary button |
| Pass a bill | E, then choose the marked Debtor | Pass, then tap a target |
| Whisper | Hold Shift | Tap Whisper to toggle |
| Pause / input and accessibility | Esc | Pause icon |

Button input is available immediately. For microphone input, open **Settings**, calibrate for three seconds of room tone and two seconds of comfortable sound, then choose **Use microphone**. Leaving the game, changing input, stopping capture, or leaving the tab releases the track. The only gameplay signal is relative numeric intensity. Settings also provide control rebinding, volume, captions, Low graphics, high-contrast HUD, large radar and reduced motion.

## Development checks

```bash
npm run lint
npm run typecheck
npm test
npm run validate:maps
npm run build
npm run test:load
npm run test:e2e
```

For a machine without the Playwright browser cache, install Chromium with `npx playwright install chromium` before running its tests. To serve the production build locally, stop your development server and use `npm start`. Both modes bind to loopback port 5174 and fail when the port is already occupied.

The Phase 00 HTTP health endpoint is optional for practice. Run `npm run health` in its own terminal and check `curl -fsS http://127.0.0.1:3001/api/health`. The development proxy maps `/api` there. It also reserves same-origin `/ws` for the Phase 03 service on port 3001. Multiplayer rooms and WebSocket handling are awaiting owner approval.

## Source layout

| Path | Responsibility |
|---|---|
| `packages/shared/src/` | Deterministic fixed-step rules, movement, acoustic flood, per-view projection, accounting, and limited-knowledge bot controls |
| `packages/content/src/library.ts` | Library geometry, original prop placements, objectives and signature rule parameters |
| `apps/game/src/` | Browser orchestration, DOM HUD, illustrated rendering, controls and audio |
| `apps/server/src/health.ts` | Loopback HTTP health endpoint |
| `tests/` | Unit/property checks, local load test, browser scenarios and captured game frames |

The implementation follows the versioned Vite 7 server settings, PixiJS 8 renderer guidance and the standard browser microphone permission API. [Vite](https://v7.vite.dev/config/server-options) · [PixiJS](https://pixijs.com/8.x/guides/components/renderers) · [MDN](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)
