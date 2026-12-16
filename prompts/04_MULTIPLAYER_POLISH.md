# P04 — Fairness, radar secrecy and mobile polish

## Before work
Read AGENTS.md, STATUS.md, relevant specs and config. Verify this phase is authorized and preceding gate met. Inspect current implementation and run targeted baseline tests. Work directly in workspace; no source dumps, unnecessary restarts or external deploy.

## Implementation brief
Audit the actual network protocol and all role-specific projections, including minimap, Ghost, event/replay, host APIs. Fix corner cases under 100/250ms RTT, background tabs, reconnect, stale input and simultaneous bills/transfer. Test 2/3/4/6/8 players, both modes, small map scaling, no camping or impossible exit. Improve HUD, feedback, controls and audio based on real playtest if available. Verify real microphone capture on available hardware, input parity, no raw media, accessibility. Document unavailable phones/OS. Do not fake feedback; request manual testing at gate. No cloud migration or extra abilities yet.

## Acceptance gate
Real private multiplayer stable with two independent clients and synthetic 8-player room; ledger/property and hidden-state tests pass, both modes function, desktop/mobile emulated layouts checked, latency measurements recorded. Report physical device and HTTPS tests separately. STOP for owner multiplayer review before P05.

## Deliverables
Actual source edits, focused tests and appropriate full regression, inspected screenshots if visual, updated STATUS/TEST_REPORT/DECISIONS/CHANGELOG/KNOWN_ISSUES/LICENSES as relevant. Record exact commands, test counts, measurements, unimplemented items and next step. Stable local checkpoint if Git available. If blocked, report real limitation, preserve working build, do not mark incomplete scope complete.
