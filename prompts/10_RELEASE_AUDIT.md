# P10 — Independent adversarial review

## Before work
Read AGENTS.md, STATUS.md, relevant specs and config. Verify this phase is authorized and preceding gate met. Inspect current implementation and run targeted baseline tests. Work directly in workspace; no source dumps, unnecessary restarts or external deploy.

## Implementation brief
Act as independent QA/security/gameplay reviewer; inspect repo and evidence without trusting STATUS claims. Read core specs/config and run tests. Reproduce a real match between independent clients, inspect actual wire payloads from Collector/Debtor/Ghost/host, check hidden player canaries, debt conservation/expiry/transfer, permission lifecycle and no raw media/classifier, both modes, six maps, clip fallback and actual decoding, responsive UI, keyboard/touch, reconnect, packaging and licensing. Try malicious client inputs, invalid room/token, spoofed actions, cap abuse, secret exposure and resource exhaustion within safe local environment. Check actual performance methodology and unverified devices. Fix confirmed defects with targeted changes and regression tests; no scope creep. Report severity P0/P1/P2, evidence, fixes and remaining risks.

## Acceptance gate
Return audit verdict PASS/FAIL/CONDITIONAL with proof and explicit untested paths. No public launch recommendation if P0 or major privacy/security/fairness issues remain. No false claim of novelty/virality. Preserve stable release and updated checksums if changes made.

## Deliverables
Actual source edits, focused tests and appropriate full regression, inspected screenshots if visual, updated STATUS/TEST_REPORT/DECISIONS/CHANGELOG/KNOWN_ISSUES/LICENSES as relevant. Record exact commands, test counts, measurements, unimplemented items and next step. Stable local checkpoint if Git available. If blocked, report real limitation, preserve working build, do not mark incomplete scope complete.
