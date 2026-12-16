# P02 — One-map complete game and practice

## Before work
Read AGENTS.md, STATUS.md, relevant specs and config. Verify this phase is authorized and preceding gate met. Inspect current implementation and run targeted baseline tests. Work directly in workspace; no source dumps, unnecessary restarts or external deploy.

## Implementation brief
Implement full offline Classic and Pure Hide & Seek rounds using shared simulation, labeled bots with restricted knowledge, role assignment, head start, charge/exit, ambient debt and delayed bills, atomic transfer, whisper, tag/ghost, scoring, receipts/rematch. Add clear first-time interactive practice (both roles, pass with bot), one complete Library map signature, keyboard/touch, settings. Use config not magic constants. Test edge cases and ensure no debt erase at cap, no extra noise penalty for button, no AI classifier. Make receipt actual ND ledger. Implement static share receipt locally if easy; clip engine later. Review game feel, animation and audio. Do not pretend a bot session is multiplayer.

## Acceptance gate
Full real solo practice from start to end in both roles and modes; machine, bill, transfer, tag, ghost, win/timeout, rematch, receipts and map signature tested. Unit/property tests and browser walkthroughs. Real screenshots and measured hardware evidence. Deliver runnable v0.1 first playable, source checkpoint and clear instructions. STOP: owner plays and approves before P03.

## Deliverables
Actual source edits, focused tests and appropriate full regression, inspected screenshots if visual, updated STATUS/TEST_REPORT/DECISIONS/CHANGELOG/KNOWN_ISSUES/LICENSES as relevant. Record exact commands, test counts, measurements, unimplemented items and next step. Stable local checkpoint if Git available. If blocked, report real limitation, preserve working build, do not mark incomplete scope complete.
