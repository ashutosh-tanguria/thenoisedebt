# P00 — Foundation and reproducibility

## Before work
Read AGENTS.md, STATUS.md, relevant specs and config. Verify this phase is authorized and preceding gate met. Inspect current implementation and run targeted baseline tests. Work directly in workspace; no source dumps, unnecessary restarts or external deploy.

## Implementation brief
Read binding decisions, architecture, audit and initial config. Inspect workspace; this pack has no game implementation yet. Scaffold a clean TypeScript workspace with apps/game, apps/server, packages/shared/content and tests. Select supported Node/package manager versions, verify APIs, lock dependencies. Implement validated config and typed map schema, pure simulation clock, seeded PRNG, event queue, movement/collision basics, input types, server skeleton/health endpoint, client boot and development scripts. Set up lint/typecheck/unit tests, dev proxy, minimal local start, .gitignore/.env.example. No cloud account, Docker, AI API, microphone request at boot or public deploy. Create STATUS and evidence docs. Keep rendering and game rules separated from React/DOM. Do not add menus claiming unavailable features.

## Acceptance gate
Clean install and dev/build/typecheck/lint/test scripts work; deterministic simulation and config validation tests pass; health check real; package lock present; workspace tree and run commands documented. Report exact failures/limitations. P00 permits an internal boot screen, not a polished-game claim.

## Deliverables
Actual source edits, focused tests and appropriate full regression, inspected screenshots if visual, updated STATUS/TEST_REPORT/DECISIONS/CHANGELOG/KNOWN_ISSUES/LICENSES as relevant. Record exact commands, test counts, measurements, unimplemented items and next step. Stable local checkpoint if Git available. If blocked, report real limitation, preserve working build, do not mark incomplete scope complete.
