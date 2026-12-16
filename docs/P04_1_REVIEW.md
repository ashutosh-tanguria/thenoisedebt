# Midnight Library P04.1 owner review

## Launch and try the radar

```sh
npm ci
npm run dev:rooms
```

Open [NOISE DEBT](http://127.0.0.1:5174/). Use `npm run dev` for offline practice. To test the production bundle, run `npm run build` and `npm run start:rooms`.

1. Choose **Field Training**, **Collector**, and **Pure Hide & Seek**. Stand at the Library spawn and watch the small floor patch. Hold **Q** briefly to scan, then release it. The wave opens around connected aisles. After the light fades, follow the dim wall outlines. A diamond marks where the wave met a Debtor, and the radar shows its bearing until it expires.
2. Open **Settings** and select **Test microphone** or **Calibrate microphone**. Choose a device if the browser lists one. Spend three seconds at room tone and two seconds making a comfortable sound, then compare the preview in quiet and while speaking. Pick **Use microphone** to play. Use **Stop microphone** to return to button input. Touch players can tap **Noise** on and off for each scan.
3. Start a [private room](PRIVATE_ROOMS.md) in independent browser profiles. Use **Pure Hide & Seek** for a clean cover test. Put a silent Debtor on the far side of a shelf and compare a sweep at the side of the wall with one aimed from beside its open end. Move after a frozen echo and check its old position. Make noise across the map and wait for the coral bill, then move away from its stamped origin.
4. With three or more seats, tag one Debtor and try a Ghost decoy. Listen and look for the same kind of signal as ordinary noise, then check the Ghost's own radar and charge count. Replay with **Classic Escape** and try both service-exit approaches. Rotate the Collector to compare both roles. Refresh a browser partway through a hunt to test seat recovery and the input mode.
5. Repeat on a physical phone and microphone where available, including portrait and landscape, the Low/Medium/High graphics choices, a permission rejection and a microphone disconnection.

## Balance comparison

| Rule | P04 | P04.1 |
|---|---:|---:|
| Sonar radius | 3 + 9L tiles, up to 12 | 2 + 4L tiles, up to 6 |
| Standard button scan | 8.4 tiles | 4.4 tiles |
| Collector near field | 1.5 tiles | 1.25 tiles |
| Sonar cooldown | 0.9 s, repeated while held | 1.5 s, one scan per sound with quiet rearm |
| Sonar timing | 0.45 s expansion | 0.2 s windup, 0.45 s expansion, 0.35 s floor fade |
| Frozen sonar echo | 1.4 s | 0.8 s |
| Ambient hearing | 14-tile path cap | 4 + 3L tiles, up to 7, subject to path and listener range |
| Ambient contact | 0.8 s | 0.6 s |
| Global delayed bill | 1.4 s, half-tile origin | 1.4 s, one-tile origin |

Midnight Library is 40 × 30 tiles. The compact and full layouts have 803 and 827 reachable walkable cells. A maximum scan at the starting point reaches 49 cells, down from 141. Across all walkable starting cells, the single highest coverage is 77 cells, down from 255. One sweep at the widest point reaches under 10% of either layout's walkable floor. The standard button sweep at spawn reaches 27 cells, down from 78. Sight shows five nearby floor cells at spawn, down from seven. These counts use the actual map grids and propagation costs.

The Collector's shortest walkable path to a Debtor spawn ranges from 22 to 31 tiles. Station paths from that spawn are 26–27 tiles and the service exit is 38. Both map variants retain paths from every spawn to each station and two approaches to the service exit. A shelf shadow can block sight and a short sweep while an open aisle allows a longer one to reach it. The start buffer, cover routes, 4.5/4.0 tiles per second movement, 0.8-tile tagging, and 150/180-second hunt clocks carry forward. The last doorway converges onto a single trigger, so the viability of human exit camping needs owner playtesting. Classic has charging and an exit, while Pure retains survival and broad periodic zone clues.

## Visual evidence

| Scenario | Browser captures |
|---|---|
| Before and after, standard button sweep | [Same Library spawn](../tests/visual/p04.1/radar-before-after.png) |
| Silent Collector and calibrated scans | [Darkness](../tests/visual/p04.1/collector-darkness.png), [low](../tests/visual/p04.1/sonar-low.png), [comfortable](../tests/visual/p04.1/sonar-normal.png), [maximum](../tests/visual/p04.1/sonar-maximum.png), [mic preview](../tests/visual/p04.1/mic-calibration.png) |
| Cover, an aisle turn and an anonymous noise contact | [Occluded Debtor](../tests/visual/p04.1/occluded-debtor.png), [frozen echo after the Debtor moved](../tests/visual/p04.1/frozen-echo.png), [ambient contact](../tests/visual/p04.1/ambient-contact.png) |
| Debt and Ghost support | [Bill warning](../tests/visual/p04.1/bill-warning.png), [distant bill](../tests/visual/p04.1/distant-bill.png), [Ghost decoy](../tests/visual/p04.1/ghost-decoy.png), [offline transfer animation](../tests/visual/p04.1/debt-transfer.png) |
| Original artwork and real rooms | [Title](../tests/visual/p04.1/title.png), [character selection](../tests/visual/p04.1/character-selection.png), [role reveal](../tests/visual/p04.1/role-reveal.png), [Midnight Library](../tests/visual/p04.1/midnight-library.png), [private lobby](../tests/visual/p04.1/online-lobby.png), [completed private match](../tests/visual/p04.1/online-receipt.png) |
| Emulated mobile gameplay | [Portrait](../tests/visual/p04.1/online-mobile-portrait.png), [landscape](../tests/visual/p04.1/online-mobile-landscape.png) |

The artwork review covered the actual illustrated title and map layers, paper-courier faces, Collector visor and stamp, Ghost silhouette, directional character animation, authored shelves and props, lamp pools, objective cues, and typography on both HUD sizes. The new selection and role cards draw from the same character art used in matches. See the [test report](../TEST_REPORT.md) for measurements and remaining device checks.
