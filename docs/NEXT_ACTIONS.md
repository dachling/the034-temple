# Next Actions: execution handover

This file is the handover for the next session (the brief's NEXT_EXECUTION_HANDOVER).
Read it with FEATURE_INVENTORY.md (what exists and how it is proven) and
KNOWN_ISSUES.md.

## State at 2026-12-21 (Malaysia time)

- Live at https://www.the034.com (staging: https://staging.the034.com).
- **To update the site**: push to `main`. CI runs the 147-check e2e suite (~20–37 min on
  GitHub's software-GPU runner). The server deploys the new commit within ~5 minutes of a
  green run (`deploy/auto-update.sh`, log `/var/log/the034-update.log`).
- Brand: always **灵山寺 / Lingshan Temple Online** (owner decision 2026-12-20).
- Governing brief: "Project Lingshan Infinity" (owner, 2026-12-20). Its roadmap is the plan below.
- Google Search Console: domain property verified; sitemap submitted; indexing requested for /, /guide/ and /zh/.
- Bing Webmaster Tools: waiting for the owner to sign in.

## Done in this cycle (Phase 1 start)

| Commit | Change | Verified by |
|---|---|---|
| ebb328e | Thousand-Armed Guanyin rebuilt from the owner's 3 photos; 灵山寺 rebrand | 113/113 e2e; screenshots |
| 46cbde0 | WebGL start-up failure → message, light-graphics retry, no-3D link (6 languages); context-loss reload; translated entry links | 115/115 e2e incl. 2 new checks |
| 53b0107, a8420b7, 8224a54, b0e1edc | CI fixes: release the WebGL probe; lite halo hands (scene −20% triangles); robust test waits | CI #34 green; **live 2026-12-21 02:36 MYT** |
| 36729e9 | Loading progress bar with named steps; temple built in slices; shaders pre-compiled; automatic graphics choice (software GPU / touch / ≤4 cores or ≤4 GB → light), corrected if a visit runs slow; 3-step first-visit welcome tour, re-openable from Help (6 languages) | 119/119 e2e incl. 4 new checks; screenshots; live 2026-12-21 |
| 1161b79, f5d4526 | EN-04 context-loss test; accessibility first pass (PL-07) | 121/121 e2e |
| (merge commit) | Owner approved merging (2026-12-21). Merged `phase2-main-hall`, `phase3-animals`, `phase4-weather` into `main` with no conflicts; gold hall roofs now take winter snow; **fixed the white line in the 大悲殿** (owner screenshot): the dragon's mane drew 236 strands from a 232-slot buffer, and the 4 unfilled strands stretched to the floor at the origin; new check that no instanced model draws past its capacity | 147/147 e2e (146 + the new capacity check); draw-call sweep of every zone × 8 headings: worst 902 (medium) / 921 (high), both in the 大雄宝殿 |
| 6317aca | **Live 2026-12-21 18:00 MYT** (bundle index-DHolrpOZ.js; both halls screenshotted on the live site). CI fixes after 5b8dbdd failed 4 checks: reconnect identity lost after 2 min online (server bug, fixed); weather fades slow below 1 fps (fixed); candle and walking checks wait for the result instead of fixed times | see DEVELOPMENT_LOG 2026-12-21 |
| (this commit) | **大雄宝殿 Buddhas rebuilt from the owner's 7 reference photos** (2026-12-21): bright gilt bodies, lapis curled hair with red ushnisha jewel, gilt robe over both shoulders with red-lined V opening and 卍 on the chest, three-tier red-rimmed lotus thrones with a down-turned petal ring, tall flame mandorlas (red flame border, gold openwork panel, head and body haloes). Shakyamuni now raises his right hand in blessing (施无畏印); Amitabha holds a lotus on a gilt pedestal; the Medicine Buddha holds a lidded lapis bowl crowned by a small stupa. Legend text updated in 6 languages. Also fixed: the old centre Buddha's gesture hand was on his left | 147/147 e2e (hall budget 43,008 of 45,000 triangles); draw-call sweep worst 921 medium / 909 high; local screenshots |
| phase4-hidden-journal (branch, not merged) | **Hidden places and Explorer's Journal** (Phase 4, 2026-12-22): 7 small finds discovered by walking near them (moss-covered stone Buddha past the bamboo, shrine at the waterfall pool, rock carved 南无阿弥陀佛 on the mountain trail, swallows' nest in the bell tower, stone turtle among the willows, a pilgrim's sandals at the summit, the old well behind the quarters). Each find is a passport seal (`find:<id>`; passport total 39 → 46) plus a toast; the 🧭 button or J key opens the Explorer's Journal (found places with date and story, the rest as hints only, places visited). Saved on the device, 6 languages, dialogs now announced by their heading. New files `src/engine/hidden.ts`, `src/temples/the034/hidden.ts` | 152/152 e2e (5 new checks); +2,846 triangles of geometry (≤ ~5.7k rendered with the shadow pass); +1 merged mesh (the inscription texture, ≤ +2 draw calls); sweep of every zone × 8 headings: worst 900 medium / 891 high (main baseline, same method: 909 / 915); screenshots `docs/screenshots/hidden-*.png`, `explorer-journal.png` |

**Owner decision 2026-12-21:** the 大悲殿 Great Compassion Hall (thousand-arm Guanyin, two attendants, altar) is to be improved, never removed or replaced.

## Backlog, in priority order (brief §39: entry reliability and controls first)

**Phase 1: core visitor experience**
1. ~~Loading progress bar plus automatic graphics choice (EN-05, EN-06)~~ done, see above.
2. ~~Real-device pass (PL-03)~~ owner tested the live site on their phone 2026-12-21: "very smooth" (owner report; no frame-rate figure; an iPhone/Android pair is still unchecked).
3. ~~First-60-seconds orientation (EN-08)~~ done, see above.
4. ~~Accessibility audit (PL-07)~~ first pass done: focus rings, named controls, robe choice announced (aria-pressed), dialog focus in/out, 12 px minimum on phones, reduced-motion respected. Still open: a screen-reader walk-through on a real device.
5. ~~Reproduce EN-04 (context loss) in a test~~ done (120/120).

**Phase 2: visual transformation**: ~~大雄宝殿 Main Buddha Hall; hall-specific interiors and lighting (KI-9); roof and dougong detail~~ built, merged into `main` 2026-12-21. Open: carved doors, tile-end patterns, guardian lions at the hall (WD-06); KI-18.

| Branch commit | Change | Verified by |
|---|---|---|
| phase2-main-hall | 大雄宝殿 on the central axis behind the 大悲殿 (reflection courtyard moved between the two halls, lotus pools moved beside the library/memorial path); three Buddhas, dais, caisson ceiling, murals, banners; dougong on all temple halls; ornate roofs; per-hall interior light (KI-9); offering tables merged (fewer draw calls); new zone `mahavira` with candle/legend/prostrations | 129/129 e2e incl. 10 new checks; scene +46.9k triangles (medium); draw calls at spawn 778 (was 792) |

**Phase 3: animal kingdom**: ~~cats and puppies with personalities and petting/feeding~~ built and merged into `main` 2026-12-21 (7 animals, Pet / Feed shared over the network, passport seal, LOD). Next: the wider 108-animal population with LOD and culling (LW-08). Draw-call headroom after all three merges: worst view 921 of the 1000 limit, so new animals need instancing or culling.

**Phase 4 onwards**: ~~weather/season polish~~ (merged into `main` 2026-12-21: weather fades, rain streaks, mist banks and morning mist, wet ground, snow on roofs, summer lotus bloom, autumn leaves, seasonal greeting; 5 new e2e checks), ~~hidden locations~~ and ~~Explorer's Journal~~ (branch `phase4-hidden-journal`, awaiting the owner's approval to merge; more finds can be added in `src/temples/the034/hidden.ts`), 小莲 Little Lotus guide, family rooms, festivals.

## Blockers needing the owner

- Bing Webmaster Tools: owner signs in (Google account) in Chrome.
- Privacy notice contact details (KI-14).
- Native-speaker / expert review of texts (KI-4, KI-15).
- Licensed chanting recordings (KI-3): needs a budget decision.
- A second real device (the other phone platform) if the owner has one.
