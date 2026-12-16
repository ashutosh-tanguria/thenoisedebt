# P05 — Six distinct maps, not reskins

## Before work
Read AGENTS.md, STATUS.md, relevant specs and config. Verify this phase is authorized and preceding gate met. Inspect current implementation and run targeted baseline tests. Work directly in workspace; no source dumps, unnecessary restarts or external deploy.

## Implementation brief
Implement Hostel Block C, Night Metro, Wedding, Orbital, Toy Room from map bible, one at a time; Library retained. Use versioned map manifests, authored level layouts, original assets, custom machines, signature rules, Collector cosmetics, low/normal/full population variants, real previews, lazy loading and practice selection. Create typed map validator and reachability tests for each dynamic state and both modes. Avoid new systems that cannot be verified. Maintain comparable interaction hitboxes and original audio. Test each map in both roles, on both modes and 2–8 players. Do not expose Dream Maze/Fair as playable until expansion approved. Do not mark map complete after recoloring.

## Acceptance gate
Six actual playable maps, each with original scene, topology, machines, exit, hazards/rules, preview, both mode adaptations, reachable layouts and tests. Inspect real screenshots for each map. Manifest validated; no unreachable required objectives, no hidden leaks, no unimplemented visible cards. Record measured asset/performance costs.

## Deliverables
Actual source edits, focused tests and appropriate full regression, inspected screenshots if visual, updated STATUS/TEST_REPORT/DECISIONS/CHANGELOG/KNOWN_ISSUES/LICENSES as relevant. Record exact commands, test counts, measurements, unimplemented items and next step. Stable local checkpoint if Git available. If blocked, report real limitation, preserve working build, do not mark incomplete scope complete.
