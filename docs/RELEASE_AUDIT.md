# Local preview audit

**Verdict: conditional preview.** The local build is suitable for the owner’s private review. The project retains a versioned preview label while the device and human qualification matrix is open.

| Requirement | Source and verification | Status |
|---|---|---|
| Six venue layouts, both modes and private rematch | `packages/content/src/venues.ts`, `packages/shared/src/map.ts`, `tests/unit/map.test.ts`, six-map WebSocket test and real map captures | Implemented and verified in simulation, sockets and browser. |
| Venue rules | `packages/shared/src/venue.ts` and `round.ts`, `tests/unit/venues.test.ts`, Metro browser window | Automated boundaries and ledger checks passed. Human route choice and camping remain open. Orbital pressure transit uses a sealed acoustic gap and safe endpoint movement. |
| Debtors, Collectors, Ghosts and UI | `apps/game/src/render/castArt.ts`, `characters.ts`, `world.ts`, [captures](SCREENSHOTS.md) | Functional 2D illustrated presentation. Owner visual acceptance and independent play feel remain open. |
| Corrected radar and secrecy | `packages/shared/src/radar.ts`, `apps/server/src/projection.ts`, raw-packet and reconnect tests | Verified in the covered views. Pulse coordinates are explicitly copied as a two-field point as defense in depth. |
| Local microphone data and button alternative | `apps/game/src/audio`, `packages/shared/src/protocol.ts`, synthetic Web Audio and touch checks | Automated. Physical headsets, browsers on phones and trusted LAN HTTPS remain pending. |
| Optional replay, PNG and clip sharing | `replay-data.ts`, `replay-player.ts`, replay tests, actual local VP8 sample and container inspection | Chromium WebM verified. Safari encoding, native file sharing and additional supported containers remain open. |
| Room controls and abusive messages | `apps/server/src/server.ts`, `rooms.ts`, origin, capacity, malformed action, duplicate action and reconnect checks | Verified in covered cases. Valid loudness can still be synthesized by modified clients. |
| Performance and compatibility | [Test report](../TEST_REPORT.md), bounded bot soak, Chromium short-window cadence and Firefox checks | Automated on this laptop. Thermal behavior, hardware GPU performance and WebKit remain open. |
| Local release | `scripts/package-release.py`, compiled Node server and Vite frontend, [deployment preparation](DEPLOYMENT.md) | Preview packages only. External hosting and publication remain owner decisions. |

## Phase disposition

- **P05** Six launch venues and both modes verified locally. The additional map rules are exercised in deterministic tests and the venues start over actual room transport.
- **P06** Original illustrated cast and environments, UI, input, radar and audio are in the preview. Owner visual judgment and human onboarding remain open.
- **P07** Local replay, a Chromium WebM export, PNG receipt and challenge links are verified on the paths described in the test report.
- **P08** The broad local automated suite passed and package-facing corrections were targeted again. Cross-device and physical release qualification remains open.
- **P09** Source and production runtime preview artifacts are versioned. External deployment remains outside the local preview.
- **P10** The corrective audit gives a conditional preview verdict. Stable or 1.0 release-candidate acceptance remains open.

## Findings and corrective work

- **P1 resolved** Production CSP previously forced Canvas fallback even where WebGL passed the probe. Pixi uses its static compatibility module while the production script policy stays restrictive.
- **P2 resolved** The shortest portrait layout overlapped the context prompt and debt meter. The shared layout now keeps them separate. Six viewport checks and the affected touch and audio tests passed.
- **P2 resolved** Nearby goal activities mask on stale snapshots and active machine animation requires local authorized sight. Debtors continue to receive shared team objective progress.
- **P2 resolved** The old sonar routine accepted a point typed parameter that could carry extra fields. The pulse now explicitly copies only `x` and `y`, and tests assert that shape.
- **P2 pending** The full screenshot matrix of every objective and event in each role, native mobile share, broader cross-map jitter characterization, physical Apple and Android tests, longer GPU/thermal runs and independent human balance observations remain open.

The audit reviewed the workspace and captured production behavior. It used local automated and synthetic evidence. No external audit or owner playtest was performed.
