# P03 — Real authoritative rooms

## Before work
Read AGENTS.md, STATUS.md, relevant specs and config. Verify this phase is authorized and preceding gate met. Inspect current implementation and run targeted baseline tests. Work directly in workspace; no source dumps, unnecessary restarts or external deploy.

## Implementation brief
Use existing shared sim. Implement Node/ws room manager, secure token handshake, private join links/code, lobby avatar/name/ready/map/mode controls, host election/kick/lock, role rotation, server tick, input sequence/action dedupe, per-socket role projection, state interpolation and prediction for own movement, clock sync, server authoritative collision, tags/debt/objectives. Keep raw audio off network. Reject unauthenticated, oversize, invalid, stale or forged actions. Reconnect and room cleanup as specified. No global broadcast of full state; test actual raw packets including event streams. Practice remains independent. Use same-origin API proxy/production notes. No public matchmaking.

## Acceptance gate
Two independent browser contexts join and complete actual match (both roles), 8-player synthetic-room integration, reconnect within grace, host leave, locked/full/expired room, rate limits and no hidden actor leaks. Include exact test counts and raw packet security evidence; cannot count local fake UI as multiplayer. Preserve offline practice.

## Deliverables
Actual source edits, focused tests and appropriate full regression, inspected screenshots if visual, updated STATUS/TEST_REPORT/DECISIONS/CHANGELOG/KNOWN_ISSUES/LICENSES as relevant. Record exact commands, test counts, measurements, unimplemented items and next step. Stable local checkpoint if Git available. If blocked, report real limitation, preserve working build, do not mark incomplete scope complete.
