# P06 — Game feel, art and complete UX

## Before work
Read AGENTS.md, STATUS.md, relevant specs and config. Verify this phase is authorized and preceding gate met. Inspect current implementation and run targeted baseline tests. Work directly in workspace; no source dumps, unnecessary restarts or external deploy.

## Implementation brief
Refine title/lobby/map voting/role reveal/radar/HUD/receipt/settings/reconnect, original art and animations, sounds and caption cues, joystick/multi-touch, pause behavior, key rebinding, reduce motion and color-safe signals. Review each screen per art spec at real sizes. Improve rule explanations and tutorial; ensure 2-player no-transfer UX. Implement only approved map modifiers and locally authorized replay event buffer (game-only, off by default); do not add v2 abilities, webcam or voice chat. Tune numbers after documented playtests, not imagined reaction. Preserve no-AI sound rule. Audit asset provenance, no copyrighted game assets.

## Acceptance gate
Actual screenshots reviewed for all screens and 6 maps; no placeholder icons, blank rooms, broken layout, illegible radar or fake controls. Accessibility and input matrix passed where tested. Game-only authorized replay buffer tests, no capture when disabled. STOP for owner content/art review before P07.

## Deliverables
Actual source edits, focused tests and appropriate full regression, inspected screenshots if visual, updated STATUS/TEST_REPORT/DECISIONS/CHANGELOG/KNOWN_ISSUES/LICENSES as relevant. Record exact commands, test counts, measurements, unimplemented items and next step. Stable local checkpoint if Git available. If blocked, report real limitation, preserve working build, do not mark incomplete scope complete.
