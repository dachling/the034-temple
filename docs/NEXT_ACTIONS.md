# Next Actions: execution handover

This file is the handover for the next session (the brief's NEXT_EXECUTION_HANDOVER).
Read it with FEATURE_INVENTORY.md (what exists and how it is proven) and
KNOWN_ISSUES.md.

## State at 2026-12-22 (Malaysia time)

- Live at https://www.the034.com (staging: https://staging.the034.com).
- **To update the site**: push to `main`. CI runs the 235-check e2e suite (~20–37 min on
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
| 8dbcb41, 56f0054 | **Live 2026-12-21 22:56 MYT** (bundle index-BAXXvD78.js; live screenshot of the hall). 56f0054: the phone-joystick check retries the drag (CI #40 moved 0.00 m; drag never reached the joystick) | CI green; live check |
| 8dbcb41 | **大雄宝殿 Buddhas rebuilt from the owner's 7 reference photos** (2026-12-21): bright gilt bodies, lapis curled hair with red ushnisha jewel, gilt robe over both shoulders with red-lined V opening and 卍 on the chest, three-tier red-rimmed lotus thrones with a down-turned petal ring, tall flame mandorlas (red flame border, gold openwork panel, head and body haloes). Shakyamuni now raises his right hand in blessing (施无畏印); Amitabha holds a lotus on a gilt pedestal; the Medicine Buddha holds a lidded lapis bowl crowned by a small stupa. Legend text updated in 6 languages. Also fixed: the old centre Buddha's gesture hand was on his left | 147/147 e2e (hall budget 43,008 of 45,000 triangles); draw-call sweep worst 921 medium / 909 high; local screenshots |
| d198f8e (merged 2026-12-22) | **Wider living world, LW-08** (2026-12-21): 122 animals of 10 species (sparrows, doves, swallows, egrets, tortoises, dragonflies, koi, butterflies, squirrels, deer) on roofs, in trees, in courtyards, at the Lotus Pond, in the lotus pools and in the east meadow. One instanced model per species plus one shared far silhouette; distance and view culling per animal; shader-driven wings and fins; 5,000-triangle cap per frame. The old loose birds and butterflies (64 meshes) are replaced. Cats and puppies unchanged | 154/154 e2e locally (147 + 7 new "Living world" checks). Sweep of 24 zones × 8 headings: worst 858 medium / 850 high (same sweep on `main`: 873 / 889); animals add at most 5 draw calls and 1,626 triangles in any view. Screenshots `docs/screenshots/fauna-*.png` |
| d50e953 (merged 2026-12-22) | **小莲 Little Lotus guide** (Phase 4): a small lotus sprite (original design, one merged vertex-coloured mesh on the shared `M.roofGold` material, no shadow) floats at the visitor’s right shoulder. A card (top-left; above the joystick on phones) gives rule-based tips, no AI: where you are (zone + its legend), what you can do (zone actions), gentle etiquette per zone (bow before the Buddha, walk clockwise round the pagoda, incense, bell, quiet halls…), and the nearest place without a passport seal, with distance, direction and a “Take me there” button. On by default, × sends it home and is remembered on the device (`t034.lotus`); summon from the action bar (🌸) or Help. Tips in an `aria-live=polite` region; keyboard operable; reduced motion stops bobbing. 6 languages (`src/temples/the034/lotus.ts`) | 155/155 e2e (8 new checks); draw-call sweep, 24 zones × 8 headings, medium and high: guide adds at most **+1 draw call, +2,376 triangles**; worst view 894 (library), both qualities |
| 03d3bfe (merged 2026-12-22) | **Hidden places and Explorer's Journal** (Phase 4, 2026-12-22): 7 small finds discovered by walking near them (moss-covered stone Buddha past the bamboo, shrine at the waterfall pool, rock carved 南无阿弥陀佛 on the mountain trail, swallows' nest in the bell tower, stone turtle among the willows, a pilgrim's sandals at the summit, the old well behind the quarters). Each find is a passport seal (`find:<id>`; passport total 39 → 46) plus a toast; the 🧭 button or J key opens the Explorer's Journal (found places with date and story, the rest as hints only, places visited). Saved on the device, 6 languages, dialogs now announced by their heading. New files `src/engine/hidden.ts`, `src/temples/the034/hidden.ts` | 152/152 e2e (5 new checks); +2,846 triangles of geometry (≤ ~5.7k rendered with the shadow pass); +1 merged mesh (the inscription texture, ≤ +2 draw calls); sweep of every zone × 8 headings: worst 900 medium / 891 high (main baseline, same method: 909 / 915); screenshots `docs/screenshots/hidden-*.png`, `explorer-journal.png` |
| (merge commits) | Owner approved merging all four (2026-12-22). Merged `phase2-lions-doors`, `phase3-108-animals`, `phase4-little-lotus`, `phase4-hidden-journal` into `main`. Code conflicts only in `main.ts` (imports; Little Lotus update next to the new `world.update(…, camera)` signature), the `StructureType` union (`guardianLions` + `hiddenPlaces`) and `style.css` (both blocks kept); the rest were docs. Old gate `animalPair` lions stay removed; only the journal uses the J key | 174/174 e2e on the combined build (147 + 7 lions/doors + 7 animals + 8 Little Lotus + 5 journal); draw-call sweep of every zone × 8 headings: worst 933 medium (monks' quarters) / 930 high (willow); max 1.26 M triangles (high) |
| 171220c | **Live 2026-12-22 10:06 MYT** (CI #43 green; bundle index-MdVjN-ZA.js; live screenshots of the gate lions, 大雄宝殿 lions and doors, 小莲 and the Explorer's Journal). CI #42 on 205e096 failed only because the Little Lotus test's click hung after a reload on the slow runner; 171220c clicks in the page with a 60 s limit and waits for the reduced-motion change before sampling | 174/174 local; CI green; live check |
| aa169e9, c8876a9, 9bf2171, ebe5925 | Animals react to visitors (birds take off, squirrels and deer move away, koi come closer) and follow the shared server clock; **phone fix**: messages no longer cover or block the joystick (owner-visible bug: 2 of 8 drags lost). Test robustness for CI's slow renderer (no heavy reloads; wait for the temple to build) | 177/177 local; CI #44–#46 failed only on test timing, fixed in 2201f41 |
| 1f31288, ccac08c, 0ec703f, 068683c, 2201f41 | **Four parallel branches merged** (2026-12-22, under the owner's "proceed … until full completion"): `phase5-halls` (WD-05: 地藏殿, 药师殿, 罗汉堂, 鼓楼, 茶室, 素食堂, 客堂), `phase5-rooms` (MP-06: private, family and quiet rooms; mute and block), `phase1-no3d-a11y` (EN-07 `/tour/`, PL-07 pass 2, KI-21), `phase7-festivals` (11 festival days on a Malaysia-time lunar calendar). Integration fixes: the drum is silent in quiet rooms and from muted visitors; the tour gets the 7 new halls' pictures and stories and counts their passport seals; the tour's offerings list shows the newest 12 | 235/235 e2e on the combined build; draw-call sweep of every zone × 8 headings: worst **991** medium (bamboo) / 981 high (大雄宝殿), under the 1,000 budget with little headroom |

**Owner decision 2026-12-21:** the 大悲殿 Great Compassion Hall (thousand-arm Guanyin, two attendants, altar) is to be improved, never removed or replaced.

## Backlog, in priority order (brief §39: entry reliability and controls first)

**Phase 1: core visitor experience**
1. ~~Loading progress bar plus automatic graphics choice (EN-05, EN-06)~~ done, see above.
2. ~~Real-device pass (PL-03)~~ owner tested the live site on their phone 2026-12-21: "very smooth" (owner report; no frame-rate figure; an iPhone/Android pair is still unchecked).
3. ~~First-60-seconds orientation (EN-08)~~ done, see above.
4. ~~Accessibility audit (PL-07)~~ pass 1 (2026-12-21) and pass 2 (2026-12-22, branch `phase1-no3d-a11y`) done: chant captions, axe-core audit in e2e (no serious/critical), Settings labels, contrast, skip link and landmarks. Still open for the owner: a screen-reader walk-through on a real device (VoiceOver/TalkBack) of the entry screen, the HUD and `/tour/`.
4a. ~~No-3D experience (EN-07)~~ `/tour/` in 6 languages, merged 2026-12-22 with the 7 new halls included. When a hall is added: run `node scripts/tour-shots.mjs <base> <zoneId…>` for its picture; its zone joins the tour in config order (add it to `ORDER` in `scripts/build-tour.mjs` to place it elsewhere), and its stories/stamps must be loaded in `build-tour.mjs` the same way `main.ts` loads them.
5. ~~Reproduce EN-04 (context loss) in a test~~ done (120/120).

**Phase 2: visual transformation**: ~~大雄宝殿 Main Buddha Hall; hall-specific interiors and lighting (KI-9); roof and dougong detail~~ built, merged into `main` 2026-12-21. ~~Carved doors, tile-end patterns, guardian lions (WD-06)~~ built on branch `phase2-lions-doors`, merged into `main` 2026-12-22. Open: KI-18 (大悲殿 height, only if the Guanyin is enlarged).

| Branch commit | Change | Verified by |
|---|---|---|
| phase2-main-hall | 大雄宝殿 on the central axis behind the 大悲殿 (reflection courtyard moved between the two halls, lotus pools moved beside the library/memorial path); three Buddhas, dais, caisson ceiling, murals, banners; dougong on all temple halls; ornate roofs; per-hall interior light (KI-9); offering tables merged (fewer draw calls); new zone `mahavira` with candle/legend/prostrations | 129/129 e2e incl. 10 new checks; scene +46.9k triangles (medium); draw calls at spawn 778 (was 792) |
| phase2-lions-doors | WD-06 extras: stone guardian lions (石狮) on plinths at the Mountain Gate and at the foot of the 大雄宝殿 steps (male with ball on the visitor's right, female with cub opposite; replaces the old gate lion pair); carved 隔扇 lattice doors (red lacquer, gold, 菱花 lattice, 裙板 medallion) on every temple hall front, doorway leaves folded open; round 瓦当 tile-end caps along front and back eaves (lotus on halls, gold on the 大雄宝殿, 寿 on gates and the quarters) | 154/154 e2e incl. 7 new checks (local); seeded, camera-pinned sweep of 36 views: static world +3/+4 draw calls per view, net scene triangles 860,404 → 860,424 (+20; lions 2 × 1,968, 518 caps × 8 tris, replacing the heavier old lion pair); worst full view stays in front of the gate at 842–869 (moving actors vary it). Evidence: `docs/screenshots/phase2-lions/` (before/after close-ups + sweep JSON) |

**Phase 3: animal kingdom**: ~~cats and puppies with personalities and petting/feeding~~ built and merged into `main` 2026-12-21 (7 animals, Pet / Feed shared over the network, passport seal, LOD). ~~The wider 108-animal population with LOD and culling (LW-08)~~ built on branch `phase3-108-animals` (122 animals, ≤5 draw calls), merged and live 2026-12-22. ~~Animals react to visitors and follow the shared clock~~ (2026-12-22, aa169e9: birds take off, squirrels and deer move away, koi come closer; paths run on the server clock).

**Phase 4 onwards**: ~~weather/season polish~~ (merged into `main` 2026-12-21: weather fades, rain streaks, mist banks and morning mist, wet ground, snow on roofs, summer lotus bloom, autumn leaves, seasonal greeting; 5 new e2e checks), ~~hidden locations~~ and ~~Explorer's Journal~~ (merged 2026-12-22; more finds can be added in `src/temples/the034/hidden.ts`), ~~小莲 Little Lotus guide~~ (merged 2026-12-22), ~~seven more halls (WD-05)~~, ~~family / private / quiet rooms with mute and block (MP-06)~~, ~~festival calendar~~ (all merged 2026-12-22).

**Draw calls (2026-12-22)**: festival-day sweep found views up to 1,016 (bamboo grove, Mid-Autumn). Lantern strings now instance their lanterns per colour and merge poles and cords (about 34 → 9 calls each). Sweep after the fix: ordinary days worst 905 medium / 903 high; all 9 festival decoration days worst 921 medium / 917 high. CI #47 failed only on a 30 s tour page load; tour pages now wait for DOMContentLoaded with 90 s.

**Next engineering work**: keep under 1,000 calls; next cuts if scenery grows: pond (about 109 calls), waterfall (50), pet/NPC groups (about 12 each). Profile with world group names (`drawprofile.mjs`). KI-20 (low).

## Blockers needing the owner

- Bing Webmaster Tools: owner signs in (Google account) in Chrome.
- Privacy notice contact details (KI-14).
- Native-speaker / expert review of texts (KI-4, KI-15).
- Licensed chanting recordings (KI-3): needs a budget decision.
- A second real device (the other phone platform) if the owner has one.
