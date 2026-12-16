# Asset and dependency licenses

| File or package | Creator / source | License | Changes / evidence |
|---|---|---|---|
| `apps/game/src/render/libraryArt.ts`, `characters.ts`, `world.ts`, `apps/game/public/mark.svg` | Original NOISE DEBT artwork authored in this workspace | Project-owned source and assets. Distribution license awaits owner choice. | Code-drawn original map, costumes, wordmark treatment and effects, seeded surface details. |
| `apps/game/src/audio/synth.ts` | Original NOISE DEBT tones authored in this workspace | Project-owned source and assets. Distribution license awaits owner choice. | Synthesized oscillators and envelopes. |
| Barlow Condensed 5.3.1 package | [The Barlow Project Authors](https://github.com/jpt/barlow) | SIL OFL 1.1 | Self-hosted via Fontsource. Upstream license in the installed package. |
| Space Grotesk 5.3.1 package | [Florian Karsten](https://github.com/floriankarsten/space-grotesk) | SIL OFL 1.1 | Self-hosted via Fontsource. Upstream license in the installed package. |
| ws 8.23.1, @types/ws 8.18.2 | [websockets/ws](https://github.com/websockets/ws/releases/tag/8.23.1) and [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/ws) | MIT | Server WebSocket transport and development types, pinned in the npm lockfile. |
| PixiJS 8.23.0 | [PixiJS](https://github.com/pixijs/pixijs) | MIT | Installed and pinned in `package-lock.json`. |
| Vite 7.3.8, ESLint 9.39.5, typescript-eslint 8.74.0, tsx 4.23.15 | Their respective npm packages | MIT | Development and build tools. |
| TypeScript 5.9.3 and Playwright 1.65.2 | Microsoft and contributors | Apache-2.0 | Compiler and browser testing. |

The original report in `reference/` is retained as design provenance. It is independent of the game’s runtime assets.

## Preview artwork and distribution notices

- `apps/game/public/art/library-title.webp` is original promotional key art generated with built-in ImageGen for this project. It is included with the owner’s source and runtime preview. The workspace does not assign a public distribution license.
- The venue atlas renderer, costume drawings, selection portraits and synthetic audio additions were authored in the workspace. Their source is in `apps/game/src/render/`, `apps/game/src/audio/`, and `packages/content/src/`.
- Runtime license texts for copied resources and library dependencies are collected in [Third-party notices](docs/THIRD_PARTY_NOTICES.txt).

Title artwork brief. A midnight municipal library with dark oak card catalogues, indigo rain-lit windows and amber lamps. A stylized overnight courier in a saffron jacket and teal messenger bag flees a supernatural tax collector in an ink-navy coat and brass radar helmet. Warm and cool material shading, dark negative space for the live game title, no lettering or third-party branding.

## P11 gameplay art

| File | Provenance and use |
|---|---|
| `apps/game/public/art/debtor-front.webp` | ImageGen generated the eight original roster heads as one sheet using the project’s title key art as style reference. Cropped and normalized into 96 × 96 cells for the in-game rig and cast selection. |
| `apps/game/public/art/debtor-profile.webp` | ImageGen used the front sheet as reference to produce the same eight profiles. Extracted the transparent silhouettes and normalized the cells. The render rig mirrors the profile for west and draws the rear-facing angles. |
| `apps/game/public/art/wedding-mandap.webp` | ImageGen generated the original ceremony stage using the title key art as style reference. Cropped and optimized for the existing dais footprint. |
| `apps/game/src/render/castArt.ts`, `headArt.ts`, `venueDecor.ts`, `venueArt.ts`, `libraryArt.ts`, `scope.ts` | Original workspace rig, Collector uniforms, fixture illustrations, materials, radar oscilloscope and lighting. |
| `apps/game/public/mic-worklet.js`, `apps/game/src/audio/microphone.ts`, `levels.ts`, `synth.ts` | Original workspace AudioWorklet RMS level processor, adaptive level meter, and 4-bus procedural Web Audio synthesizer. |

These ship as owner preview assets. Public distribution terms await owner choice.
