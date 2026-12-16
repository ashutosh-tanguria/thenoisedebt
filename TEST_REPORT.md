# Test report · NOISE DEBT v0.1.0

Date 2026-12-07. Ubuntu 26.04.1 LTS, Intel Core i3-1115G4 (4 logical CPUs), Intel integrated graphics, 7.0 GiB installed RAM. Node 22.22.1, npm 9.2.0, TypeScript 5.9.3, Vite 7.3.8, PixiJS 8.23.0 and Playwright 1.65.2. The workspace had no Git metadata. Balance SHA-256 `fcaf63fe45ab5ad30e0e56639c46f7d86b3fd75efb7a45f27013ceea069bd724`.

| Check | Method | Result |
|---|---|---|
| Initial shell and workspaces | `npm install --no-fund`, `npm test`, `npm run lint`, `npm run build` | Initial foundation built and passed 3 tests after switching from native Node strip-types to tsx. The final `npm ci --no-fund` also succeeded, installing 143 active packages and reporting zero audit findings. |
| Local HTTP | `npm run health`, `curl -fsS http://127.0.0.1:3001/api/health`, and the same path through port 5174 | Both returned the real health body. An unrelated path returned HTTP 404. |
| Strict development port | Started a second `npm run dev` while this project already held 5174 | Expected exit 1 with “Port 5174 is already in use”. |
| Production bundle | `npm run lint`, `npm run typecheck`, `npm run build`, `npm start` | Passed. Preview returned HTTP 200 on port 5174. Main client 31.00 kB gzip, CSS 5.38 kB gzip. The lazy Pixi chunk was 276.33 kB gzip. Vite emitted its minified chunk-size warning. |
| Core rules | `npm test` | 19 passed. Includes deterministic projected bot play, 2/3/4/5/6/8-actor fixtures, movement, occlusion, unauthorized projection canaries, pass accounting, cap, Ghosts, Classic solo exit and last-tick ordering, Pure timeout and the Library’s QUIET zone. |
| Library maps | `npm run validate:maps` | 2 map and acoustic tests. Both map variants, spawns to all required machines and two exit approaches, plus shelf occlusion. |
| Offline load | `npm run test:load` | Six sequential eight-actor rounds with projected bot controllers. 7,250 ticks across 1,036 ms, p50 0.066 ms, p95 0.298 ms and p99 1.957 ms. End-process RSS 107 MiB. This is shared-rule and bot processing without rendering or networking. |

## Browser, visuals and remaining verification

`NOISE_DEBT_MEASURE=1 npm run test:e2e` finished with 10 passing scenarios in 1.1 minutes against the built app on port 5174. Browser scenarios use keyboard and mobile-emulated touch at 390×844 and 844×390. The tested journeys include charging, passing a real bill, pause, an active wall-masked Collector sweep and frozen echo, Pure Hide & Seek receipts, PNG signature, rematch, denied permission, canceled late media and successful numeric calibration through Web Audio. The Classic walkthrough drives the regular keyboard controls against the game simulation.

A four-second Collector sample at 1280×720 on Low used the Pixi WebGL path. The final sample observed 239 browser animation frame intervals, p50 16.7 ms and p95 16.8 ms. An earlier sample during heavier memory pressure observed 191 intervals, p50 16.7 ms and p95 33.4 ms. This measures browser scheduling cadence. Low separately caps world painting near 30 Hz. This is a short local sample, without a thermal or cross-device result.

Screenshots from the running game were reviewed for both roles, title, bill transfer, portrait and landscape HUD, microphone settings, the service exit charging, and both mode receipts. [Visual evidence](tests/visual/). Automated microphone tests use synthetic media, so they do not establish real hardware compatibility. The first browser iteration found a training target named incorrectly and a portrait interaction prompt overlapping the debt panel. Both were corrected before the final captures. The first receipt run was interrupted by a development-reload while source was changing. A microphone run also exposed an overly strict sample-gap shutdown threshold. Subsequent runs used stable source and the longer suspend threshold. Additional browser fixes made assertions tolerate legal receipt verdict wording and rematch timing, and the Classic route now gives the Library’s shelves more clearance and steps into the exit trigger before the door powers up. The final full run passed.

Real microphones, wired and Bluetooth headsets, physical Android and iPhone, Firefox/WebKit scenarios, and human balance review remain open. Network timing and disconnection, actual private links, and replay export follow their authorized phases.

# Private multiplayer verification · 2026-12-07

## Build and offline regressions

The continuation started by reproducing the v0.1 checkpoint with 19 unit tests, two map checks, the offline load run, and all 10 Chromium checks across the standard and opt-in cadence runs. The workspace lacks Git metadata. The baseline source archive and checksum are in [STATUS.md](STATUS.md).

The post-change clean install (`npm ci --no-fund`), lint, strict typecheck, production build, 19 unit tests and the two targeted map checks passed. `npm audit` found zero vulnerabilities. `npm run test:load` processed 7,250 offline ticks with p50 0.086 ms, p95 0.465 ms, p99 3.207 ms and end RSS 111 MiB. Gzip sizes were 37.52 kB for client JavaScript, 5.95 kB for CSS and 276.33 kB for lazy Pixi. Vite retained its large minified chunk warning. npm reported deprecation notices for the pre-existing ESLint version and stub Earcut types. The combined development launcher returned the frontend and the room health response over its Vite proxy.

Ubuntu 26.04.1 LTS, Core i3-1115G4 with four logical CPUs, 7.0 GiB RAM and Intel integrated graphics. Node 22.22.1, npm 9.2.0, Playwright 1.65.2, TypeScript 5.9.3, Vite 7.3.8, PixiJS 8.23.0 and ws 8.23.1. Installed versions were checked against the lockfile and upstream release documentation. [Node release support](https://nodejs.org/en/about/previous-releases) · [Vite 7 documentation](https://vite.dev/blog/announcing-vite7) · [PixiJS 8.23.0](https://github.com/pixijs/pixijs/releases/tag/v8.23.0) · [ws 8.23.1](https://github.com/websockets/ws/releases/tag/8.23.1).

## Authoritative gameplay and packet checks

`npm run test:rooms` passed 9 integration scenarios with 2, 3, 4, 6 and 8 clients connected to real servers on ephemeral loopback ports. Synthetic connections exercised production messages. Controlled-clock cases advance the real room loop in the harness, without network commands for changing game time or injecting positions.

- Actual raw WebSocket payloads were inspected for hidden round actor IDs, coordinate canaries and leaked tokens, including host/Collector and Ghost views. Checks cover projected snapshots and deltas, coordinate-free events and no early receipt. Ghosts can place anonymous expiring decoys. Late arrivals only receive their match view after entering the next round.
- Real input messages drove a two-seat Classic escape through both machines and the exit. The Pure Hide & Seek ledgers covered valid, invalid, duplicate and simultaneous pass attempts, bill deadlines and expired contacts. Receipts conserved generated, transferred, billed and settled debt. Core tests also cover same-tick tag/bill and tag/escape precedence.
- Network checks rejected unauthorized origins, forged movement fields, malformed JSON, oversized messages, token reuse, guest host actions and traffic spikes. They exercised lock, capacity, host migration, kicking and revocation, expiry, and empty-room cleanup. The active Collector case tested restored identity, neutral expired input and unscored abort after grace.

## Latency, tick cost and traffic

The two live-clock scenarios ran Classic Escape with four seats and Pure Hide & Seek with six seats concurrently. Traffic was delayed by 50 or 125 ms in each direction. Measured ping includes application scheduling. Samples cover active sonar, debt, machine charging in Classic, expiry of stale input, and synchronized clocks. Rates are decimal kB/s for one sampled client per room across about 3.36–3.51 seconds. TCP rates include WebSocket framing observed by Node and exclude TLS, TCP/IP headers and link costs.

| Mode / seats | Injected RTT | Observed ping RTT | App up / down | TCP socket up / down |
|---|---:|---:|---:|---:|
| Classic / 4 | 100 ms | 104.7 ms | 1.66 / 19.67 | 1.76 / 19.75 |
| Pure / 6 | 100 ms | 103.4 ms | 1.64 / 9.04 | 1.75 / 9.12 |
| Classic / 4 | 250 ms | 251.6 ms | 1.48 / 13.73 | 1.57 / 13.81 |
| Pure / 6 | 250 ms | 251.3 ms | 1.49 / 8.52 | 1.59 / 8.59 |

The 100 ms run observed 67 server ticks across both rooms at p50/p95/p99 of 1.44/3.49/5.57 ms. The 250 ms run observed 71 ticks at 1.58/4.29/5.80 ms. A separate eight-seat controlled-clock sample of 60 ticks measured 1.51/4.76/6.41 ms, including per-seat projection and sending. These windows recorded zero discarded time. A preliminary eight-seat run exceeded the 25 ms p95 target while browser workloads were also running. Short samples vary with workload and player activity.

## Browser, graphics and accessibility

`NOISE_DEBT_PREVIEW=1 NOISE_DEBT_MEASURE=1 npm run test:e2e` passed **12 Chromium scenarios** in 2.9 minutes against the production bundle on port 5174. Ten are solo and foundation checks. A separate Chromium 159.0.8154.6 smoke check reached Hunt in Field Training with port 3001 stopped and observed zero WebSocket connections. The two private-room scenarios covered:

- Two independent desktop contexts joined through a real invitation, reached actual opposing roles, used server-authorized sonar and tagging to complete Pure Hide & Seek, received receipts, and rotated the Collector on rematch.
- An emulated touch device played Classic at 390×844 and 844×390. A Playwright route forwarded both directions to the actual room server with 125 ms delay per direction. The client moved using the touch joystick, canceled movement, used the noise control, and connected a synthetic Web Audio track. The test interrupted the transport for about two seconds, observed the track stop, confirmed token rotation and restored the same actor with button input. It inspected outgoing message fields and integer intensity limits.

Reviewed multiplayer frames include the [desktop lobby](tests/visual/online-lobby.png), [Debtor](tests/visual/online-debtor.png), [Collector sonar](tests/visual/online-collector.png), [receipt](tests/visual/online-receipt.png), [mobile lobby](tests/visual/online-mobile-lobby.png), [portrait](tests/visual/online-mobile-portrait.png) and [landscape](tests/visual/online-mobile-landscape.png). The final landscape layout keeps the role details clear of the objective panel. The first-playable screenshots were preserved as historical evidence.

A four-second two-context Canvas 2D match sample at 1280×720 on Low returned 117 browser animation-frame intervals, p50 33.3 ms and p95 66.6 ms. That sample missed the desktop cadence target. The individual offline Pixi WebGL sample at the same dimensions and Low graphics returned 233 intervals, p50 16.7 ms and p95 16.8 ms. These are browser scheduling samples. Low separately limits world painting to roughly 30 Hz. The two-context test counted 53,228 outbound and 87,790 inbound application bytes for the host, and 52,327 outbound and 165,519 inbound for the guest over the measured flow through rematch. This includes entry and match messages.

An extra Firefox 159.0 headless smoke check against `npm run start:rooms` created a room, joined through its invite in an independent context, readied both tabs and entered distinct roles. WebKit could not launch on this host because its system libraries are missing. Physical iOS, Android, microphone, headset, and trusted LAN/HTTPS checks remain open. Synthetic audio verifies application behavior only.

## Failures and remaining review

Early desktop tests exposed an ambiguous selector for the avatar menu and overly narrow path polling. The labels were made explicit and the test now adjusts keyboard movement based on authoritative positions. Preliminary lifecycle checks used overly strict assertions for the stale-input travel bound and the late-join Collector tie. The final checks use the configured 250 ms bound and verify that the previous Collector steps down while the late joiner receives a real role. Vite logged connection reset or broken pipe messages around deliberate WebSocket interruption and teardown. All 12 tests passed in the final Chromium run.

Independent player balance and exit camping, screen-reader use, physical device performance, broader backpressure and long soak remain open for later verification.

# P04.1 gameplay and radar verification · 2026-12-07

Ubuntu 26.04.1 LTS, Linux 7.0.0-44-generic, Core i3-1115G4, 7 GiB RAM. Node 22.22.1, npm 9.2.0, Vite 7.3.8, PixiJS 8.23.0, ws 8.23.1, Playwright 1.65.2 with Chromium 159.0.8154.6. The dependency lockfile carried forward. Balance SHA-256 `cc06facdd320a125a684965f2a7b052fef94e658545a0457f3c5a3f5e6b9460b`. [PixiJS application and manual rendering documentation](https://pixijs.download/v8.23.0/docs/app.html) · [Playwright Chromium installation and browser documentation](https://playwright.dev/docs/browsers).

## Shared rules, content and packets

- `npm run lint`, `npm run typecheck`, `npm run build` and `npm audit` passed. The audit reported zero vulnerabilities. Gzip sizes were 41.56 kB for the main client, 6.40 kB for CSS and 276.33 kB for lazy Pixi. Vite still warns about the minified Pixi chunk size.
- `npm test` passed 28 shared/unit checks, including the map checks. `npm run validate:maps` independently passed the five map checks. Added coverage covers silence, intensity-dependent radius and cap, identical numeric inputs, sustained input, cooldown and rearming, stale samples, near-field and corner LOS, around-shelf propagation, attenuating portals, boundary detection, frozen and expiring echoes, distinct bills, Ghost decoys, and both rulesets at 2, 3, 4, 6, and 8 players. Existing transfer, cap, accounting, replay determinism, tagging and escape checks still pass.
- `npm run test:rooms` passed 10 WebSocket integration scenarios. Both modes ran at both injected RTTs, with four-seat Classic and six-seat Pure in parallel. Separate scenarios completed Classic and Pure rounds, verified ledger settlement and receipts, and inspected full snapshots, deltas, Host/Collector and Ghost streams, expired contacts, and a resumed full snapshot with an original frozen echo. The resumed snapshot preserved the echo deadline and omitted the moving Debtor's ID and current coordinates.
- The Classic test also verified that active machine progress reaches the Debtor while the distant Collector receives only the static objective and its public completion state. Room identity, host migration, capacity, reconnection, validation and late join continued to use existing flows.
- The audio/browser checks use synthetic oscillator-driven Web Audio streams. An input sequence from quiet to comfortable to saturated produced observed scans of 3.2, 4.5 and 6.0 tiles on the full pipeline. The tests cover a canceled permission prompt, denial, changing selected device, stop/disconnect, positive calibrated RMS, the button path, and the 250 ms mobile-emulated reconnect. Earlier runs exposed ambiguous microphone selection and tests sampling hidden HUD text before startup or stopping the clock before the sweep reached its target. Assertions now wait for the accessible control and authoritative data, and advance the offline clock through the revised windup and expansion.

## Server tick and transport samples

| Scenario | Tick count | Tick p50 / p95 / p99 (ms) | Dropped time |
|---|---:|---:|---:|
| Eight-seat controlled clock, projection and send | 60 | 0.39 / 0.78 / 1.81 | 0 ms |
| 100 ms RTT, both rooms combined | 67 | 0.97 / 1.38 / 1.65 | 0 ms |
| 250 ms RTT, both rooms combined | 70 | 1.00 / 1.38 / 1.62 | 0 ms |

Eight-seat process RSS was 124 MiB at the sample. The pings observed at 100 ms injection were 103.9 ms for Classic and 103.6 ms for Pure. At 250 ms injection they were 252.8 and 252.5 ms. Sample client downstream application rates were 14.9/9.2 kB/s at 100 ms and 13.8/8.6 kB/s at 250 ms, Classic/Pure respectively. These were snapshots of play under the two latencies, including stale input, sonar, and Classic charging. Rates and percentiles vary with activity and host scheduling.

`npm run test:load` advanced 13,675 fixed-step ticks across six eight-actor bot rounds in 1,111 ms. p50/p95/p99 were 0.049/0.190/0.602 ms. End-process RSS was 116 MiB. This measures projected practice rules and bot controllers with no renderer or sockets.

## Browser journeys and inspected visuals

`NOISE_DEBT_PREVIEW=1 NOISE_DEBT_MEASURE=1 npm run test:e2e` passed all 14 Chromium scenarios on the production bundle in 2.8 minutes. Two independent browser contexts completed a Pure private match and rotated the Collector on rematch. Three independent browser contexts captured actual wall cover, a later around-shelf echo that stayed at its original position as the Debtor moved, a nearby ambient contact, a distant global bill with a warning, and a Ghost decoy. The emulated phone exercised Classic touch controls and recovered the same seat at 250 ms RTT. A separate production preview connected to an unused backend port entered Field Training and fired a 4.4-tile sweep with zero WebSocket connections and zero page errors. Both combined launchers, `npm run dev:rooms` and `npm run start:rooms`, returned the frontend and the room health response.

The [screenshot index](docs/P04_1_REVIEW.md#visual-evidence) includes the before/after comparison, low, normal and maximum sweeps, desktop and both mobile orientations, character selection and role reveal, both roles, a bill warning, a frozen echo and a decoy. Visual review checked real game states, scope readability, the near-field boundary, the existing art and animation, and mobile HUD placement. The screenshots are from game frames with automated inputs. The voice-equivalent scans came from local synthetic media. Vite proxy disconnect and broken-pipe messages appeared around the intentional disconnect and browser teardown.

## Rendering samples

Four-second Chromium windows at 1280 × 720. Both pages reported visible in the simultaneous runs. The scheduling interval is measured from browser animation frames. World paint intervals come from the game Canvas render entry. Both are separate from server tick time.

| Clients and preset | Scene renderer | Browser intervals, p95 | World paint intervals, p50 / p95 |
|---|---|---:|---:|
| Single Medium Collector | Canvas fog | 240, 16.7 ms | 16.6 / 17.8 ms |
| Two Medium, Collector | Canvas fog | 231, 16.8 ms | 16.8 / 23.9 ms |
| Two Medium, Debtor | Pixi WebGL terrain and Canvas effects | 226, 16.8 ms | 16.9 / 24.2 ms |
| Single Low, forced Canvas Collector | Canvas fog | 240, 16.7 ms | 33.3 / 35.2 ms |
| Two Low, forced Canvas Collector | Canvas fog | 241, 16.8 ms | 33.3 / 35.8 ms |
| Two Low, forced Canvas Debtor | Canvas terrain and effects | 241, 16.8 ms | 33.3 / 35.1 ms |

The previous 66.6 ms two-context browser interval used `?canvas`, which explicitly selected the fallback. The P04.1 forced-Canvas sample repeated that selection and measured 16.8 ms p95 in this short run. The default WebGL path passed the capability probe. A separate Chromium probe returned ANGLE SwiftShader, a software WebGL implementation in this headless environment. Physical GPU acceleration and sustained device performance remain unverified. Low deliberately uses a ~30 Hz world paint cap. Medium paint intervals show occasional missed display frames, especially with two contexts.

The Collector now skips the underlying full map draw. Cached cell paths clip one source draw to the nearby floor and one to the lit sweep, with static wall edges retained as paths. Far machines and actors are culled, CSS handles the Debtor and Ghost vignettes, the instrument face is cached, and unchanged HUD text avoids repeated DOM writes. There is one game animation loop and Pixi's private ticker stays disabled. The steady Debtor window logged no Canvas underlay redraws, while the Collector's moving window used roughly one map-source draw per Low paint. The active windows showed a small JS heap snapshot of about 10 MiB per page. Forced-Canvas Chromium CPU sampling attributed 5 ms of samples to garbage collection in the single-client window, 2 ms in the concurrent Collector window and 0 ms in that Debtor window. These samples describe short play segments and omit browser-wide, GPU, or thermal memory usage. Remaining visible costs include source texture drawing, actor/effect rasterization and the lazy Pixi bundle.

To repeat the focused instrumentation, run:

```sh
NOISE_DEBT_PREVIEW=1 NOISE_DEBT_MEASURE=1 NOISE_DEBT_BENCH_QUALITY=low \
NOISE_DEBT_FORCE_CANVAS=1 NOISE_DEBT_PROFILE=1 \
NOISE_DEBT_EVIDENCE_DIR=/tmp/noise-debt-p041-forced-canvas \
npm run test:e2e -- -g 'graphics frame cadence|two independent browsers'
```

Firefox 159.0 passed a separate production smoke test using two independent contexts and received opposing role assignments with zero page errors. WebKit launch failed on missing host libraries. Physical device microphones, headsets, Android/iPhone, user-led balance and exit camping remain open for the owner review.

# Six-map preview verification · 2026-12-07

The release preview used Ubuntu 26.04.1, Core i3-1115G4, 7 GiB RAM, Node 22.22.1, npm 9.2.0 and installed Playwright 1.65.2 browser binaries. Counts above this section describe earlier checkpoints.

| Scope | Method | Measured result |
|---|---|---|
| Manifest and gameplay | `npm test` | 36 passed. Six manifests, three layout choices per map, movement and acoustic routing, 2–8 player fixtures in both modes, signature boundaries, debt conservation, and bounded opt-in replay validation. |
| Fixed-clock and real-time networking | `npm run test:rooms` | 12 passed. Real local sockets, both modes on every venue, repeated starts and rematches, hidden packet canaries, rotation and recovery, malformed message rejection, controlled 100/250 ms RTT and variable delivery delays with duplicate pass input. |
| Bot soak | `npm run test:load` | 12 rounds across six maps and both modes, with eight projected bot controllers each. 28,327 ticks in 2.10 seconds. Tick p50 0.045 ms, p95 0.157 ms, p99 0.462 ms. End RSS 126 MiB. Each receipt’s debt reconciled. |
| Server timing | 60 eight-seat controlled-clock ticks | 0.78 ms p95 including per-seat network projection and sending, 128 MiB process RSS. The latest concurrent live rooms recorded 2.01 and 4.37 ms p95 with 100 and 250 ms injected RTT. |
| Launch-era private traffic | 3.37–3.51 second samples over actual WebSocket clients | Sampled application transmit 1.50–1.65 kB/s and receive 3.17–14.93 kB/s. Traffic varies by viewer role and observed activity. Observed ping RTT 102.9–104.0 ms and 256.6–257.5 ms. Application rates omit TLS and TCP/IP headers. |
| Replay export | Chromium production run, then independent WebM container inspection | Downloaded 10.20 second 720×1280 VP8 WebM with one video track and no audio track. Browser decoded the image. Replay download and import passed, as did the simulated unsupported-encoder fallback. |
| Installed dependencies | `npm audit --audit-level=moderate --json` | npm reported zero known dependency vulnerabilities in the audit response. |
| WebKit attempt | `npx playwright test --browser webkit --grep 'title, settings'` | Could not launch. Playwright listed `libevent-2.1-7t64`, `libavif16` and `libmanette-0.2-0` as missing. System packages were left untouched. |

The first integrated Chromium run exposed an exact-label collision on the new streamer setting, a synthetic maximum tone that sometimes quantized below the sonar cap during attack, and the renderer falling back under production CSP. The test selectors now target the name text field explicitly. The maximum test uses a stronger **synthetic** level without changing combat or microphone thresholds. Pixi’s static CSP compatibility module is installed before renderer initialization. [PixiJS migration guide](https://pixijs.com/8.x/guides/migrations/v8)

[Gameplay captures](docs/SCREENSHOTS.md) · [Scope and open items](docs/RELEASE_AUDIT.md)


## Final browser coverage

- Chromium production suite with `NOISE_DEBT_PREVIEW=1 NOISE_DEBT_MEASURE=1 npm run test:e2e`. 25 passed, 0 skipped. Real private contexts completed and rotated a match. A separate touch-emulated client recovered at 250 ms RTT. Three independent browser contexts exercised wall-masked echoes, global billing and an anonymous Ghost decoy.
- Firefox production checks. 4 passed for title and keyboard preferences, replay fallback, Night Metro in both roles and the Train Window sweep cutoff. WebKit remained unavailable on this workstation.
- Corrective browser pass. The 320×568 viewport exposed overlap between the interaction prompt and debt instrument. The prompts and meter now lay out together. Four targeted Chromium checks passed after the change, including portrait and landscape controls, the 250 ms room recovery, permission denial and numeric calibration. The 320×568, 844×390, 768×1024, 1024×640, 1280×720 and 1920×1080 viewport sweep kept measured controls and interaction overlays in bounds. The first room regression retry failed because a test assumed the random host had Debtor visibility and the controlled input helper stepped before verifying message delivery. The corrected test checks another Debtor’s team progress and the Collector’s filtered view. All 12 room tests then passed.
- On a four-second Medium Collector sample at 1280×720, browser animation-frame interval p95 was 16.7 ms and world-paint interval p95 was 17.3 ms. The parallel Collector and Debtor browser sample returned paint interval p95 of 18.7 and 18.5 ms. Collector uses Canvas 2D fog. Debtor used Pixi WebGL in this run. These are time intervals between callbacks, with software/hardware details unverified. They do not measure display cadence or physical thermal behavior.
- The final frame of the WebM decoded at its ending in Chromium and showed the generated receipt card. The sample came from an automated practice round.

## Package checks

`python3 scripts/package-release.py` builds source and compiled runtime ZIPs, containing independent file manifests. The validation extracts each archive into a fresh directory, checks its manifest, installs, starts production and performs a real room handshake. The source path also rebuilds and reruns unit tests. The release directory holds the archive hashes, sample replay and clip, and the smoke-check result.

## P11 verification refresh · 2026-12-14

Ubuntu 26.04.1 LTS, Node 22.22.1, npm 9.2.0. The workspace still has no Git metadata. The production launcher was left running at `http://127.0.0.1:5174/` for the owner review gate. The built title and a live training frame were opened and visually inspected; no physical microphone permission was requested.

| Command | Result |
|---|---|
| `npm run lint` | Passed, including final browser-test edits. |
| `npm run build` | Passed: strict TypeScript, Vite production bundle and compiled Node server. |
| `npm test` | 36 passed, 0 failed. |
| `npm run validate:maps` | 6 passed, 0 failed. |
| `npm run test:rooms` | 12 passed, 0 failed. Actual socket scenarios measured about 101 ms RTT with 100 ms injected and 255 ms RTT with 250 ms injected; no server time was dropped in those samples. |
| `NOISE_DEBT_PREVIEW=1 npm run test:e2e` | Latest full run: 24 passed, 2 failed, 1 skipped (27 total). Failures were a headless Collector-navigation input stall and a mobile Start button that remained disabled while readiness propagated. |
| Focused browser reruns | The corrected microphone/button-mode journey passed with synthetic sweep ranges 3.2, 4.6 and 6 tiles; replay WebM decode passed; the two-browser finish/rematch passed; and mobile Classic seat recovery passed at 250 ms RTT. |

The first full-browser attempt exposed a test expectation that incorrectly expected Button Mode to activate automatically after microphone disconnection. The app intentionally keeps Microphone Mode selected; the test now explicitly selects **Use button input** before asserting a button-driven sweep. The room tests now wait for visible/ready states and perform frame sampling after movement. Those focused paths pass, but the complete browser suite has not passed cleanly in one run. Latest two-browser Canvas software-renderer samples ranged from 16.8 to 50 ms browser-frame p95 and 19.2 to 40.3 ms paint p95; these short headless measurements are not hardware or thermal qualification.

Physical microphone use in both roles and a real private room, owner review of the Wedding comparison and game art, physical mobile controls, cross-device trusted HTTPS, and human balance review remain open. Do not advance past the P11 owner review gate until those checks are recorded.

---

## 0.3.0-preview.1 complete finish verification · 2026-12-16

Host: Ubuntu Linux, Intel Core i3-1115G4 @ 3.00 GHz (4 logical CPUs), 7 GiB RAM. Node `v22.22.1`, npm `9.2.0`, Vite `7.3.8`, TypeScript `5.9.3`, Playwright `1.65.2`. Repository synchronized with `https://github.com/ashutosh-tanguria/thenoisedebt.git` (`main`).

| Suite | Command | Result |
|---|---|---|
| Lint & Typecheck | `npm run lint && npm run typecheck` | Pass (0 errors, 0 warnings). |
| Production build | `npm run build` | Pass. Client bundle `index.js` 76.98 kB gzip, CSS 9.10 kB gzip; server compiled cleanly. |
| Unit tests | `npm test` | **37/37 pass** (2.0 s). Includes new `Meter` peak-hold decay, signal bands, dBFS formatting, and bounded adaptive noise-floor tracking. |
| Map validation | `npm run validate:maps` | **6/6 venues pass**. |
| WebSocket rooms | `npm run test:rooms` | **12/12 pass** (49.9 s). 8-seat tick sample p50 `0.43 ms`, p95 `1.08 ms`, p99 `1.51 ms`, 0 dropped ms, RSS `127 MiB`. Live 100 ms RTT: tick p50/p95/p99 `1.00 / 1.66 / 1.98 ms`; 250 ms RTT: `1.00 / 1.54 / 1.86 ms`. |
| Offline load | `npm run test:load` | **12 sequential 8-player rounds across all 6 venues** (28,327 ticks in 1,691 ms): tick p50 `0.042 ms`, p95 `0.142 ms`, p99 `0.298 ms`, RSS `122 MiB`. |
| Chromium production E2E | `NOISE_DEBT_PREVIEW=1 NOISE_DEBT_MEASURE=1 NOISE_DEBT_EVIDENCE_DIR=docs/evidence/p11/after npx playwright test` | **28/28 pass** (27/28 on initial run; 1 test assertion updated for Field Training objective text, then verified passing alongside refreshed mobile & venue checks). |
| Firefox production E2E | `NOISE_DEBT_PREVIEW=1 NOISE_DEBT_EVIDENCE_DIR=tests/visual/preview-1/firefox npx playwright test --browser firefox ...` | **5/5 pass** (title/settings/keyboard, mic permission denial, hands-free Debtor voice charging, Night Metro, Wedding That Never Ended). |

### Measured browser performance & latency (2026-12-16)

- **Single-browser Collector (1280×720, Medium, Canvas 2D software fallback):** 241 frames / 4,000 ms — browser p50 `16.7 ms`, p95 `16.7 ms` (60.0 FPS); world paint p50 `16.6 ms`, p95 `17.2 ms`; render cost p50 `0.5 ms`, p95 `0.9 ms`; terrain build `43.2 ms`; JS heap `10 MiB`.
- **Two-browser simultaneous match (1280×720, Medium):**
  - Collector: 240 frames — browser p50/p95 `16.7 / 16.7 ms`, paint p50/p95 `16.7 / 17.3 ms`, render cost `0.4 / 0.8 ms`, heap `10 MiB`.
  - Debtor: 240 frames — browser p50/p95 `16.7 / 16.7 ms`, paint p50/p95 `16.7 / 17.4 ms`, render cost `0.4 / 0.7 ms`, heap `10 MiB`.
  - App bytes across full match + rematch: host `51.4 kB` up / `77.9 kB` down; guest `51.5 kB` up / `127.8 kB` down.
- **Synthetic microphone latency & ranges:** Local HUD meter activation `64 ms`; authoritative server sonar sweep visible `315 ms` (includes binding `200 ms` windup). Verified sweep radii: `[3.2, 4.5, 6.0]` tiles across low, normal, and capped levels.
- **Hands-free voice charging verified (Chromium + Firefox, solo + online):** In Microphone Mode, `#desktop-noise` and `#desktop-action` are hidden; speaking within range of the Returns Scanner automatically triggers authoritative machine charging without pressing `Space` or `Q`, and returning to silence immediately stops charging and debt accrual.

### Visual inspection & defects fixed

Actual screenshots in [docs/evidence/p11/after/](docs/evidence/p11/after/) were inspected directly across all 19+ required scenes (title, character selection, Debtor, Collector, live microphone meter, radar with sonar, all 6 venues including Wedding mandap, machine charging, debt transfer, ghost decoy, victory receipt, defeat receipt, mobile portrait, mobile landscape). Visual inspection caught and fixed:
1. Mobile portrait (`390×844`) right-edge clipping of the upper-right mic meter and pause-button overlap with the center clock — fixed with `minmax(0, 1fr)` grid tracks and docked pause button; re-captured and visually verified clean.
2. Mobile landscape (`844×390`) two-line badge wrapping inside `.mic-hud` — fixed width and `white-space: nowrap`; re-captured and verified clean.

### Open physical/manual acceptance gates

Automated microphone checks use synthetic Web Audio streams; **physical microphone hardware verification** (built-in, USB, wired/Bluetooth headsets), **owner visual/balance sign-off**, and **physical mobile device / trusted HTTPS LAN testing** remain explicit manual gates documented in [docs/MICROPHONE.md](docs/MICROPHONE.md) and [KNOWN_ISSUES.md](KNOWN_ISSUES.md).



# 0.4.0 Complete Gameplay Clarity, Interactive Tutorial & Multiplayer Polish · 2026-12-16

| Check | Command | Measured Result |
|---|---|---|
| Lint & Typecheck | `npm run lint && npm run typecheck` | Pass (0 errors, 0 warnings) |
| Production build | `npm run build` | Pass — client `index.js` `90.93 kB` gzip, CSS `11.68 kB` gzip; server compiled cleanly |
| Unit tests | `npm test` | **39/39 pass** (includes 6-map mission completeness & 3-act `TutorialController` simulation tests) |
| Map validation | `npm run validate:maps` | **6/6 venues pass** |
| WebSocket room integration | `npm run test:rooms` | **12/12 pass** (8-seat privacy boundaries, 100 ms & 250 ms RTT, disconnects, atomic debt passes, all 6 maps) |
| 8-player load benchmark | `npm run test:load` | **28,327 ticks** across 12 rounds on all 6 venues — tick p50 `0.038 ms`, p95 `0.132 ms`, p99 `0.321 ms`, RSS `121 MiB` |
| Playwright Chromium E2E | `NOISE_DEBT_EVIDENCE_DIR=tests/visual/final npm run test:e2e` | **30/30 active scenarios pass** (1 env-gated benchmark skipped) — zero page errors, zero console errors; 2-client simultaneous cadence p50 `16.7 ms` (60.0 FPS), render cost p50 `0.4 ms`, heap `10 MiB`, synthetic mic attack latency `66 ms` |

## Key 0.4.0 E2E & Visual Evidence Verified

- First-time title onboarding strip, visual How to Play manual (3-step core loop, color-coded roles, radar signal legend, all 6 venues), and full 3-act playable Interactive Tutorial (`Debtor -> Ghost -> Collector -> Orientation Complete`) verified end-to-end.
- All 6 maps verified for distinct mission briefings (`M` key & button), Role Reveal mission cards, live auto-updating machine/exit objective checklists, and directional world waypoints.
- 3-client independent browser multiplayer test verified private room creation, manual 6-character room code join, direct invite link join, synced map/mission previews, live player/ready counts, role assignment, online HUD ping/player badge, and mid-match Debtor disconnect resilience.
- Screenshots inspected across desktop (`1280×720`) and mobile (`390×844`, `320×568`, `844×390`) in `tests/visual/final/`; visual polish fixes applied for title onboarding clearance, How to Play inline bold typography, online HUD badge spacing, Collector reveal tip, and compact lobby spacing.
- **Not automated (Hardware-only):** Physical microphone hardware (built-in/USB/Bluetooth), physical mobile devices (iOS/Android), and multi-friend LAN/HTTPS playtest remain for the owner's consolidated testing session.
