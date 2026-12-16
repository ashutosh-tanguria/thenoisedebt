# NOISE DEBT status

**P11 · 0.3.0-preview.1 · 2026-12-07**

**Verification refresh · 2026-12-14.** `npm run lint`, `npm run build`, `npm test` (36/36), `npm run validate:maps` (6/6), and `npm run test:rooms` (12/12) pass. The production browser suite is not fully stable in this headless environment: the latest full run passed 24 of 27 cases, skipped the opt-in cadence case, and had two multiplayer timing failures. The microphone journey, replay export/decode, two-browser rematch, and 250 ms mobile recovery each passed in focused runs; see the dated entry in [TEST_REPORT.md](TEST_REPORT.md). Latest two-browser software-renderer samples varied from 16.8 ms to 50 ms browser-frame p95, so this is not device-performance qualification.

The local owner preview includes separate Microphone and Button modes, live intensity and diagnostics, an acoustic test, directional character art, new Collector costumes, refreshed environments and a larger desktop radar. The same room server validates inputs for both modes. The workspace has no Git metadata.

Run `npm ci`, `npm run build` and `npm run start:rooms`. Open [NOISE DEBT](http://127.0.0.1:5174/). For development, run `npm run dev:rooms`.

The pre-P11 source checkpoint is `checkpoints/noise-debt-pre-p11-source.tar.gz`, SHA-256 `5075023a2750ce66f96804ad0b19520b4f684feba47e3b06b4c0ca140d1216d6`. The prior 0.2.0 preview archives are in `releases/`.

See [P11 evidence](docs/evidence/p11/README.md), the [test report](TEST_REPORT.md), and the [physical microphone walkthrough](docs/MICROPHONE.md).

**Owner review gate.** Verify the physical microphone in both roles and a private room. Review the real gameplay art, including the Wedding comparison. Physical mobile controls, cross-device trusted HTTPS and human balance still require review. This is a local preview.

**Next exact step:** use the open local preview at `http://127.0.0.1:5174/`, follow [MICROPHONE.md](docs/MICROPHONE.md) with a real microphone and a second person in a private room, then record owner verdicts for the Wedding/art, mobile controls and balance here before authorizing work past P11.
