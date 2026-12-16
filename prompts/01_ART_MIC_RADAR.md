# P01 — Original visual vertical slice, mic and radar

## Before work
Read AGENTS.md, STATUS.md, relevant specs and config. Verify this phase is authorized and preceding gate met. Inspect current implementation and run targeted baseline tests. Work directly in workspace; no source dumps, unnecessary restarts or external deploy.

## Implementation brief
Read art, maps and radar specs. Build Midnight Library as real authored walkable top-down scene with two loops, collision, props, map preview, original Debtor/Collector sprites, actual movement and camera. Implement title screen, settings, responsive desktop/mobile controls, live mic permission/calibration and button fallback, capture stop lifecycle, numeric meter. Implement acoustic flood, near-field, expanding sonar, frozen contacts, ambient blips and role visibility in offline practice with labeled test bot. Use real rendering masks and actual rules, not decorative sweep. Create visual assets locally with licensed/procedural tools; record sources. Build Low graphics mode and reduced-motion. Test both roles, zero/denied input and keyboard/touch. Do not ask users to shout or classify sounds.

## Acceptance gate
Real scene is visually coherent, player can navigate cover, Collector sees only authorized cells/contacts, radar actually changes with calibrated sound/button, ambient contact works, permission lifecycle verified via test and manual if available; screenshots of title, Debtor, Collector and mobile inspected; map reachability and acoustic tests. P01 can continue to P02 only when playable mechanics work.

## Deliverables
Actual source edits, focused tests and appropriate full regression, inspected screenshots if visual, updated STATUS/TEST_REPORT/DECISIONS/CHANGELOG/KNOWN_ISSUES/LICENSES as relevant. Record exact commands, test counts, measurements, unimplemented items and next step. Stable local checkpoint if Git available. If blocked, report real limitation, preserve working build, do not mark incomplete scope complete.
