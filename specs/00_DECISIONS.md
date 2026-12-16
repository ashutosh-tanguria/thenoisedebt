# Binding product decisions
Status: design baseline, not implemented. Source report v1.0 is superseded where inconsistent.

| Area | Locked choice |
|---|---|
| Genre | Light horror-comedy asymmetric hide-and-seek party game |
| Perspective | Top-down 2D with hand-crafted illustrated 2.5D-looking assets, not isometric construction or realistic 3D |
| Players | 2–8; one Collector, others Debtors; 1-person offline practice with labeled bots |
| Sessions | 90–180s hunt; default 150s for 2–4, 180s for 5–8; role reveal, 10s hiding head start, receipts; default 3 rounds, optional full rotation |
| Goal | Classic mode: charge machines, power exit, escape. One escaped player wins team round; others receive individual outcome. Collector wins if none escape by timeout or all tagged. Pure Hide & Seek mode also required for v1: survive timer, no charge/exit, debt and transfer active. |
| Mic | Local loudness only, calibrated normalized intensity; no AI or audio recording/recognition/transmission. Any sound source counts. No physical dB SPL claims. |
| Radar | Collector's bounded acoustic sonar, 1.25-tile near field, static explored outlines, frozen directional contacts and independent global coarse bills. Role-specific projections mandatory. |
| Debt | Noise anywhere produces debt; charge adds premium; periodic bill if debt > 0; transferable one liability ledger with preserved amount/deadline. See 02 for precise rules. |
| Input | Normal speaking/humming or button, not maximum shouting. Both comparable. Mic-free mode is not penalized with double debt. |
| Maps | Six distinct launch maps; two expansion maps. First-playable gate is one map. |
| Recording | Optional game-only local replay + vertical clip, no mic track/webcam/voice chat in v1. Share receipt alternative. |
| Online | Private rooms via secure tokens, no ranked, no public matchmaking, no account, no free text chat, no mandatory analytics. |
| Stack | TypeScript, Vite, PixiJS, DOM/Preact if useful, Node LTS/ws, shared deterministic simulation. Static landing in same app; no Next.js just for share pages. |
| Host | Local self-host initially, HTTPS/WSS reverse proxy for online; Cloudflare Durable Objects only if justified after measurement. |
| Branding | NOISE DEBT is working title, Quietus & Co. fictional, name/trademark checks pre-public launch. Original assets/license register. |
| Art references | Among Us clarity; bold era/city color cues from Vice City; Minecraft's recognizability and atmosphere; no exact assets/characters/UI imitation. |

Decision gates are not optional. Development phases can use placeholders internally, never exposed in a milestone advertised as polished. No paid dependencies, deploy, store submission, social account, recording, or purchases without owner approval. All balance numbers are tunable hypotheses. Legal age, privacy and public moderation rules need actual review before launch; don't advertise legal compliance based on the design.
