# P08 — Release candidate QA and performance

## Before work
Read AGENTS.md, STATUS.md, relevant specs and config. Verify this phase is authorized and preceding gate met. Inspect current implementation and run targeted baseline tests. Work directly in workspace; no source dumps, unnecessary restarts or external deploy.

## Implementation brief
Run complete test matrix, property tests, security packet canary tests, maps, audio permission/stale/stop, load tests and soak within hardware limits; test real devices/network where available, clearly list not tested. Fix blockers, measure tick/frame p95, compressed assets, bandwidth/memory, join/leave cleanup. Inspect screenshots, real clips and actual gameplay. Dependency/license review, CSP/origin/room auth, abuse handling and privacy text. Verify no classification, raw media or telemetry by default. Document exact results and scope limits. Don't optimize by weakening server visibility or tests.

## Acceptance gate
All P0/P1 release blockers fixed or explicit owner-scoped limitation; six maps and both modes verified, security/ledger tests pass, actual measured evidence, known issues and device matrix. If real phone/remote HTTPS unavailable, label release candidate local/private only until manual verification. No public deploy.

## Deliverables
Actual source edits, focused tests and appropriate full regression, inspected screenshots if visual, updated STATUS/TEST_REPORT/DECISIONS/CHANGELOG/KNOWN_ISSUES/LICENSES as relevant. Record exact commands, test counts, measurements, unimplemented items and next step. Stable local checkpoint if Git available. If blocked, report real limitation, preserve working build, do not mark incomplete scope complete.
