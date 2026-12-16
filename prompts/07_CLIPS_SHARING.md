# P07 — Real replay, clip and invitations

## Before work
Read AGENTS.md, STATUS.md, relevant specs and config. Verify this phase is authorized and preceding gate met. Inspect current implementation and run targeted baseline tests. Work directly in workspace; no source dumps, unnecessary restarts or external deploy.

## Implementation brief
Implement optional game-only highlights from bounded authorized view/events; receipt ND reconciliation and export PNG, 9:16 replay composition, feature-detected MediaRecorder full recording after round, supported MIME, actual decode/playback. No raw mic/camera/voice tracks, no automatic uploads, no sound categories or invented reactions. Add explicit preview/download/share, clipboard fallback, challenge presets and private join links, streamer alias/hide code. Keep gameplay performance unaffected by encoding, cancel/cleanup. Implement receipt-only fallback when video unsupported. Review generated file and mute readability.

## Acceptance gate
Export actual playable WebM/MP4 as supported, correct extension/duration/aspect, no mic/webcam, playable on tested browsers, fallback works; no hidden actor data in replay; receipt matches actual events; invite/challenge valid with no session secret. Evidence paths and unsupported browsers recorded.

## Deliverables
Actual source edits, focused tests and appropriate full regression, inspected screenshots if visual, updated STATUS/TEST_REPORT/DECISIONS/CHANGELOG/KNOWN_ISSUES/LICENSES as relevant. Record exact commands, test counts, measurements, unimplemented items and next step. Stable local checkpoint if Git available. If blocked, report real limitation, preserve working build, do not mark incomplete scope complete.
