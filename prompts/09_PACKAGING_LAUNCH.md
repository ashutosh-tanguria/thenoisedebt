# P09 — Packaging, operations and launch readiness

## Before work
Read AGENTS.md, STATUS.md, relevant specs and config. Verify this phase is authorized and preceding gate met. Inspect current implementation and run targeted baseline tests. Work directly in workspace; no source dumps, unnecessary restarts or external deploy.

## Implementation brief
Build clean reproducible release archive and checksum; exclude node_modules, secrets, recordings and caches. Test clean extraction/install/build/start, document Ubuntu, remote HTTPS/WSS reverse proxy and hosting options with measured cost assumptions; no paid provisioning. Include support/privacy, accessibility, licenses, controls, exact run commands, known issues, version/changelog, real screenshots, optional consented game-only clips, press kit and launch checklist. Brand/domain/trademark and legal age/privacy checks are owner tasks before public release. Create rollback/runbook, caps and operational health. Do not post publicly, submit store, buy domain or deploy without explicit approval.

## Acceptance gate
Verified ZIP contents and clean build smoke test, checksum, version, actual release evidence, all limitations documented. v1.0 only if six-map and quality gates met and owner approves. Otherwise accurate 0.x release. STOP for explicit deployment/launch decision.

## Deliverables
Actual source edits, focused tests and appropriate full regression, inspected screenshots if visual, updated STATUS/TEST_REPORT/DECISIONS/CHANGELOG/KNOWN_ISSUES/LICENSES as relevant. Record exact commands, test counts, measurements, unimplemented items and next step. Stable local checkpoint if Git available. If blocked, report real limitation, preserve working build, do not mark incomplete scope complete.
