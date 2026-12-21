# Next Actions: execution handover

This file is the handover for the next session (the brief's NEXT_EXECUTION_HANDOVER).
Read it with FEATURE_INVENTORY.md (what exists and how it is proven) and
KNOWN_ISSUES.md.

## State at 2026-12-21 (Malaysia time)

- Live at https://www.the034.com (staging: https://staging.the034.com).
- **To update the site**: push to `main`. CI runs the 119-check e2e suite (~20–37 min on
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
| (this commit) | Loading progress bar with named steps; temple built in slices; shaders pre-compiled; automatic graphics choice (software GPU / touch / ≤4 cores or ≤4 GB → light), corrected if a visit runs slow; 3-step first-visit welcome tour, re-openable from Help (6 languages) | 119/119 e2e incl. 4 new checks; screenshots |

## Backlog, in priority order (brief §39: entry reliability and controls first)

**Phase 1: core visitor experience**
1. ~~Loading progress bar plus automatic graphics choice (EN-05, EN-06)~~ done, see above.
2. ~~Real-device pass (PL-03)~~ owner tested the live site on their phone 2026-12-21: "very smooth" (owner report; no frame-rate figure; an iPhone/Android pair is still unchecked).
3. ~~First-60-seconds orientation (EN-08)~~ done, see above.
4. ~~Accessibility audit (PL-07)~~ first pass done: focus rings, named controls, robe choice announced (aria-pressed), dialog focus in/out, 12 px minimum on phones, reduced-motion respected. Still open: a screen-reader walk-through on a real device.
5. ~~Reproduce EN-04 (context loss) in a test~~ done (120/120).

**Phase 2: visual transformation**: ~~大雄宝殿 Main Buddha Hall; hall-specific interiors and lighting (KI-9); roof and dougong detail~~ built on branch `phase2-main-hall` (see below). Open: carved doors, tile-end patterns, guardian lions at the hall (WD-06); KI-18.

| Branch commit | Change | Verified by |
|---|---|---|
| phase2-main-hall | 大雄宝殿 on the central axis behind the 大悲殿 (reflection courtyard moved between the two halls, lotus pools moved beside the library/memorial path); three Buddhas, dais, caisson ceiling, murals, banners; dougong on all temple halls; ornate roofs; per-hall interior light (KI-9); offering tables merged (fewer draw calls); new zone `mahavira` with candle/legend/prostrations | 129/129 e2e incl. 10 new checks; scene +46.9k triangles (medium); draw calls at spawn 778 (was 792) |

**Phase 3: animal kingdom**: ~~cats and puppies with personalities and petting/feeding~~ built on branch `phase3-animals` (2026-12-21: 7 animals, Pet / Feed shared over the network, passport seal, LOD; 129/129 e2e locally, not yet merged or run in CI). Next: the wider 108-animal population with LOD and culling (LW-08). Watch draw calls: the Mountain Gate view is already ~855 of the 1000 limit before the animals.

**Phase 4 onwards**: ~~weather/season polish~~ (done on branch `phase4-weather`: weather fades, rain streaks, mist banks and morning mist, wet ground, snow on roofs, summer lotus bloom, autumn leaves, seasonal greeting; 5 new e2e checks), hidden locations, 小莲 Little Lotus guide, Explorer's Journal, family rooms, festivals.

## Blockers needing the owner

- Bing Webmaster Tools: owner signs in (Google account) in Chrome.
- Privacy notice contact details (KI-14).
- Native-speaker / expert review of texts (KI-4, KI-15).
- Licensed chanting recordings (KI-3): needs a budget decision.
- A second real device (the other phone platform) if the owner has one.
