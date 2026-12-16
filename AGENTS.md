# Repository instructions — NOISE DEBT
## Authority and workflow
Follow the user’s explicit latest directions, then specs/00_DECISIONS.md and the binding specifications, then config/balance.v1.json and phase prompts. The original PDF is historical reference only. If a conflict remains, choose a safe reversible default, document it in STATUS.md/DECISIONS.md and do not silently change core mechanics. Only run authorized phases; stop at manual review gates. Do not confuse this pack with SystemCraft.

Implement real source in the workspace, not just chat code or design prose. Audit existing files before modifying. Keep small stable commits locally if git exists; do not push, publish, purchase, sign up or deploy externally without permission. Do not touch unrelated files or global machine settings. Avoid destructive commands. Maintain a usable build at every gate. No fake UI, mocked success, fake players or fake metrics. Bots must be visibly marked. No untested claim of completion.

## Product non-negotiables
- Real-time top-down illustrated 2D hide-and-seek, not an admin panel, not a 3D engine project, not a reskin of another game. Original rounded characters, rich scenes, premium readable minimal game HUD. A strong radar/sonar visual system is mandatory.
- 2–8 human players, one Collector, remaining Debtors; Ghosts after tagging; practice bots are separate. Link/code join, no account, private rooms, six polished launch maps, two expansion maps. Competitive ranked mode and public matchmaking are gated after v1.
- Mic level only: numeric relative intensity; NO AI/ML, NLP, speech recognition, sound-event classification, laugh/scream/cough detection, voice identification, microphone recording, raw audio upload, or voice chat. No webcam in v1. Synthetic sound effects only. No need to shout. Alternative button input is always available with fair rules. Never label real sounds by type or claim SPL dB measurements.
- Noise is both resource and liability. Implement sound blips, sonar, charging, delayed billing, transferable debt, warnings, ghost decoys and escape. Hidden actors must not be sent to unauthorized clients, not merely hidden by CSS/shaders. Host has no hidden-state privilege. Keep server authoritative.
- No sudden loud sounds, forced camera/mic, gambling, monetization, mandatory paid cloud/API, personal data logging or public chat. Local clips are optional and previewed before sharing. No copyrighted game assets or imitation branding.

## Engineering rules
TypeScript strict; pure deterministic fixed-step shared simulation, dependency-light; Vite + PixiJS + accessible DOM overlay; Node LTS + ws authoritative local/self-hostable server; pnpm workspace or npm workspaces (choose one and lock it). Verify installed versions against official docs, commit lockfile. Use Zod or explicit validated schemas, bounded queues, secure random session tokens, monotonic ticks and viewer-specific projections. Test state transitions, replay, authorization, collision and cleanup. No unrestricted dynamic code. No telemetry by default. Use explicit feature flags for later work, with unavailable features omitted from player menus.

Use lint/typecheck/test/build and targeted Playwright; screenshots of real gameplay at desktop and mobile sizes. Test network latency/disconnect, permissions and both roles. Actual physical device testing is separate from automation. Don't manufacture FPS, match counts, device results, user feedback or release status. Performance budgets are targets. Record environment, commands, outputs, failures and unavailable devices.

## Efficient execution
Read relevant files once; inspect with rg and targeted commands. Avoid repeatedly restating specs, generating whole-file rewrites, parallel agents, heavyweight build chains, large downloads and premature rewrites. Batch related edits, focused tests first, full regressions at gates. Do not reduce critical verification to save usage. Maintain STATUS.md (current phase, last working commit, commands, measured evidence, incomplete tasks, next exact step), CHANGELOG.md, DECISIONS.md, TEST_REPORT.md, LICENSES.md, and KNOWN_ISSUES.md. Use templates. Keep secrets/recordings/cache/node_modules out of commits and release zips.

## Before declaring any phase complete
Acceptance criteria met, real build launches, tests run, results recorded, screenshots reviewed, limitations explicitly named. Report partial progress honestly. At context/usage boundary stop on a stable checkpoint with precise continuation. At owner review gate stop even if additional scope seems tempting.
