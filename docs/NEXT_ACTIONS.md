# Next Actions: execution handover

**Four camera views, live since 2026-12-29.** First person, third person, wide (the default) and bird's-eye, one shared source for the website and the apps. Before, every screen used a fixed 55° angle after entry (about 27° from side to side on an upright phone), the joystick thumb counted as half of a pinch, and only halls stopped the camera.
- `src/engine/view.ts`: modes, distances, angles per screen shape (tested without a browser in `tests/view.test.ts`). `src/engine/controls.ts`: the camera arm, gliding, ritual shots. `src/engine/solids.ts`: a map of everything solid, built in the background after entry. `src/engine/cutaway.ts`: leaves between the camera and the visitor thin out on that visitor's screen only. `src/app/home/camera.ts`: button, panel, which ritual gets which angle. `src/app/view-prefs.ts`: saved choices (`t034.view`, this device only).
- Decisions: inside a hall the camera stays in the hall (backing out of the door put the name board in front of everything), so in small rooms the wide view opens its angle by up to 12° instead; in bird's-eye outdoors, gates and pavilions do not push the camera down; coming in under a roof from bird's-eye is a cut with a soft fade; slim one-line bars on phones held sideways.
- Checks: `tests/camera.e2e.mjs` (25). Follow-up approved by the owner on 2026-12-30: animals keep their detail and hearts when zoomed out or after a stall (detail now goes by the nearer of camera and visitor), the welcome tips step aside for the panel, and the golden lotus is the app icon (`mobile/assets/lotus.png`).

> **iPhone, iPad and Android apps (2026-12-28):** the shared code and progress sync are live; the apps await real-device tests and store accounts. Start with PROJECT_HANDOVER.md.

This file is the handover for the next session (the brief's NEXT_EXECUTION_HANDOVER).
Read it with FEATURE_INVENTORY.md (what exists and how it is proven) and
KNOWN_ISSUES.md.

## Owner decisions and working rules (read first, on any device)

Standing decisions by the owner. A new session on another computer must follow them.

| Date | Decision |
|---|---|
| 2026-12-20 | Always brand the site **灵山寺 / Lingshan Temple Online**. Never "the034" in visible branding. |
| 2026-12-21 | The **大悲殿 Thousand-Armed Guanyin hall** stays. Improve it, never remove it. |
| 2026-12-22 | **No AI guide for now.** 小莲, Ask a monk and every guide stay rule-based; no paid AI service. |
| 2026-12-20 | No real chanting recordings until licensing is settled (KI-3). ~~No donations or payments on the site~~ (changed by the owner 2026-12-27, see below). |
| 2026-12-26 | **Keep the night crickets and the owl** in the ambience. |
| 2026-12-26 | **Visitors look like little novice monks** (from the owner's photo: grey crossed robe, black open vest, long wooden beads, shaven head, one with round sunglasses). Outfit and style only; the faces are original. |
| 2026-12-26 | **Keep the AI Venerables** and add legendary guests beside them: the 八仙 on clouds, 嫦娥 on a cloud with the jade rabbit, 麻姑 on a deer, 寿星 on a crane, 财神 on a black tiger. They are visiting guests of 灵山寺, not Buddhist figures of worship. |
| 2026-12-26 | **Guardian ward scene**: a dark spirit strikes an invisible golden dome and is driven off; keep it gentle for children (slow swells of light, no flashing). |
| 2026-12-26 | **Ten dark spirits** in different forms from every side; once they back off the golden dome turns **rainbow for 10 seconds** and fades. |
| 2026-12-26 | **24 more legendary guests** (36 in all) on sacred animals or clouds, each with its own mind, a spell unique to its power, blessings and positive thoughts. Rule-based, no paid AI. |
| 2026-12-26 | **Eight giant guardians** outside the walls in the eight directions: 四大天王 (the owner's six pictures) and 四大金刚. |
| 2026-12-26 | **Festive Corner**: Santa Claus at Christmas, 财神 at Chinese New Year (嫦娥 at Mid-Autumn and a lantern tree in between were added to fill the year). |
| 2026-12-26 | **No clouds round the eight giants**: they blocked the view. |
| 2026-12-26 | **Flying sacred animals** besides the dragon: phoenix, Garuda, qilin, pixiu, a pair of cranes. |
| 2026-12-26 | **Breathing guide through the whole meditation** (in, hold, out), so visitors can keep their eyes closed. |
| 2026-12-26 | **No spoken words in the breathing guide** ("breathe in / hold / breathe out"): use a soft breathing sound effect instead. The on-screen text still names each phase. |
| 2026-12-26 | **Statues remade from the owner's pictures**: the 18 arhats; 地藏王菩萨 on 谛听; white-robed Guanyin on a sea dragon in 觀音殿 (the 大悲殿 is separate and stays); lapis 药师佛 in the Meditation Hall. |
| 2026-12-26 | **扫地僧** in the Scripture Library: sweeps and shows at least 20 kung fu forms (27 built). |
| 2026-12-26 | **New hall 關帝殿** for 關聖帝君 with 周倉, 關平 and his horse 赤兔. |
| 2026-12-26 | **Animals take human form**: from time to time every living animal turns into a figure of light, then a small human with its own ears, horns, tail or wings, then back. Built in `child.ts`, `spirits.ts` and `temples/the034/spirits.ts`; stone lions and the animals of hall statues do not change. |
| 2026-12-27 | **Two duelling chefs** in the vegetarian dining hall (owner's pictures): friendly, no knives, vegetarian food, original faces. |
| 2026-12-27 | **Bamboo forest sword scenes**: original scenes in the spirit of two films the owner linked; no film footage, names or likenesses. |
| 2026-12-27 | **神農 and many butterflies** in the Field of Merit garden, all year round. His story says plainly that he comes from Chinese tradition, not Buddhist scripture. |
| 2026-12-27 | **Lotus Pond remade from the owner's seven pictures**: painted koi, pink and white lotus with reflections, coloured pads, and a golden-roofed pavilion reached over a white bridge. |
| 2026-12-27 | Owner on these four: "keep doing until all test passed and launch". |
| 2026-12-22/23 | Standing authority ("Approve all", "Proceed to do whatever necessary until full completion", "Keep going, expedite"): build, merge into `main`, push and let it deploy **once the full e2e and the draw-call sweeps pass locally**. No need to ask before each merge. |
| 2026-12-27 | Ten groups of little sprites (精灵), a tenth of a person's height. Original designs only: four of the reference pictures show film characters. `src/engine/sprites.ts`. |
| 2026-12-27 | A visible "Support the website" button, stands beside six scenes, and a scene that cleanses the temple and strengthens the dome. **Payments on standby: contributing is a free click, nothing about money is shown.** Only when the owner says to activate: fill in `SUPPORT` (DuitNow QR chosen) and set `payments: true` in `src/temples/the034/support.ts`. Look at it on localhost with `?support=preview`. Words must never sell merit, blessings or protection. The privacy page needs the operator's name and contact before money is taken. |

Always ask the owner first, even with that authority:
- DNS changes. Show a summary before saving each change. `www` stays a CNAME. Leave MX, TXT (including the Google verification record), NS, SRV and every other record unchanged.
- Payments, external messages or emails, publishing outside this site, and anything that cannot be undone.

Security:
- The owner types their own passwords into the browser. Never ask for passwords in chat.
- Never print or paste the server's `/opt/the034/deploy/.env`.
- This repository is **public**: never commit secrets, server addresses, personal details or the owner's contact information.

How the owner likes to work:
- Plain explanations ("explain like I'm 12") for server and deployment steps.
- Answer first, then the reasons. Malaysia time (MYT).
- Use parallel sessions or subagents in git worktrees to go faster.
- When asked to "continue", resume from this file.

Engineering rules learned the hard way:
- **Draw-call budget:** every view must stay under 1,000 calls on ordinary *and* festival days. Run both sweeps before merging.
- **CI runs in software (SwiftShader) and is about 5× slower.** In tests, wait with `until()` on state or events, never on fixed times or frame counts. Prefer in-page clicks to Playwright pointer clicks. Never build a second 3D temple in one test. Load tour pages with `waitUntil: 'domcontentloaded'`.
- The server deploys **only the newest commit on `main`, and only after its "test" check passes**. Pushing anything (even docs) while a run is in progress delays the release by a full CI cycle (about 45–70 min).
- CI sets `COOP_LAMP_TARGET: 6` in `.github/workflows/ci.yml`. Production uses 108 lamps.

## State at 2026-12-24 (Malaysia time)

- Live at https://www.the034.com (staging: https://staging.the034.com).
- **To update the site**: push to `main`. CI runs the 279-check e2e suite (~45–75 min on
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

**Draw calls (2026-12-22)**: festival-day sweep found views up to 1,016 (bamboo grove, Mid-Autumn). Lantern strings now instance their lanterns per colour and merge poles and cords (about 34 → 9 calls each). Sweep after the fix: ordinary days worst 905 medium / 903 high; all 9 festival decoration days worst 921 medium / 917 high. CI #47 failed only on a 30 s tour page load; tour pages now wait for DOMContentLoaded with 90 s. **Live 2026-12-22 19:22 MYT at a7bd0d6 (CI #48 green, bundle index-DBgRqDrM.js).** The merged worktrees (wt-p5-halls, wt-p5-rooms, wt-p7-festivals, wt-p1-no3d) can be removed.

**Phase 5 personal garden (2026-12-23)**: ~~personal gardens~~ built: 福田园 Field of Merit Garden (zone `garden`, east meadow) with the visitor's own plot, six plants, dedication of merit, daily watering, offering, 2 new passport seals (`do:garden`, `do:gardenOffer`; passport total now 59). 8 new e2e checks. **Live 2026-12-23 01:02 MYT at 203d16f** (CI #50 green, bundle index-BDfxEHw8.js; live screenshots of the gate, the plot panel and watering, no errors). **Owner decision 2026-12-22: no AI guide for now.** Next in the roadmap: animal companions, cooperative experiences, Phase 2 polish (materials, water, audio), mythical experiences.

**Live 2026-12-23 18:36 MYT at d15a2dc (CI #53 green, bundle index-C6lx6umm.js): animal companions, Phase 6 cooperative practice and Phase 6 wonders**, with live screenshots of a companion, the 108-lamp stand (production target 108) and the cranes. CI #52 on 4adc94c failed only on two companion checks timed to frames; they now wait for events. Passport total 63 (wonder seals sit outside it). Next in the roadmap: Phase 2 polish (materials, water, audio). The coop and mythic worktrees are merged and can be removed.

**Phase 5 animal companions (2026-12-23)**: ~~animal companions~~ built: adopt one of 3 kittens or 3 puppies with a name from a fixed list (no typed names); it follows at your shoulder, sits when you stop, lies down beside you when you meditate or pray; one pat a day builds the bond (new friends 1 day, good friends 3, inseparable 7); never hungry, never leaves; two-tap goodbye. Others in the room see the animal (never its name) and the hearts; the server accepts only the 6 ids. New passport seal `do:companionPat` (total 60). 6 new e2e checks (248 in all). Peer LOD: own companion +15–19 draw calls, at most ~+31 for seven.
**Phase 6 cooperative experiences (2026-12-23, merged into main after the animal companions)**: ~~cooperative experiences~~ built: 共燃心灯 lamps together (108-lamp stand in the 大雄宝殿, new zone `lamps`; room count kept by the server for the Malaysian day; 3 lamps a minute per visitor; verse, seal `do:lampsTogether` and a minute of full glow at the target), 绕塔 round the pagoda together (clockwise laps add up; 3 shared laps; seal `do:pagodaTogether`), bowing together (2+ visitors at the same altar within 6 s). Passport total 59 → 62. **CI needs `COOP_LAMP_TARGET: 6`** (set in `.github/workflows/ci.yml` on the branch) so the e2e can finish a round; pushing a workflow change needs a token with the `workflow` scope. Full e2e **255/255** locally (242 + 13 new). Draw calls: the stand merges into existing batches (static meshes 142 on both `main` and the branch); flames + halo add at most **+2** in any view (same-instant on/off check over every zone × 8 headings). Sweep (zones × 8 headings, medium + high, ordinary + 9 decoration days): branch worst 846 medium / 886 high; `main` same method 846 / 836 (moving actors make single views vary by ±30).
**Phase 6 mythical experiences (2026-12-23, merged into main with companions and cooperative practice)**: ~~mythical experiences~~ built: five rule-based wonders (飞天 apsaras, 祥云佛光, rainbow after rain, 月下莲开, cranes at sunrise), a ✨ Wonders section in the Explorer's Journal, seals beside the passport (`wonder:<id>`, not in its total), test hooks `__t034.wonders.force/setAuto/rules`. 13 new e2e checks. Full e2e 255/255 locally; worst view 857 draw calls with all five forced (medium), wonders' own calls ≤ 19. Waiting for the coordinator to merge (touches `main.ts`, `style.css`, `build-tour.mjs`, `e2e.mjs` with small appended blocks only).

**Phase 2 polish (2026-12-23, merged into main 2026-12-24)**: ~~materials, water, audio~~ built: procedural roof tiles, lacquer, gilt, stone, wood and plaster detail on the shared materials (`src/engine/polish.ts`); rippling, sky-reflecting water with food / koi / waterfall rings (`src/engine/water.ts`); procedural ambience: pond trickle, gusting bamboo, hall room tone, creatures by time of day (`src/engine/ambience.ts`). Full e2e **279/279** locally (5 new checks). Draw calls unchanged by design: worst 845 / 861 (medium / high) on ordinary days and 864 / 865 on festival days, against main 848 / 846 and 867 / 867. The owner should listen on a real device (levels are a first guess) for volume. Night crickets and owl stay (owner decision 2026-12-26).

**Live 2026-12-24 09:57 MYT at 5524bc6 (CI #63 green, bundle index-C4R7e0oS.js): Phase 2 polish**, with live screenshots of the Lotus Pond, Main Buddha Hall, Great Compassion Hall and Waterfall; 0 JS errors, water running (ripples and koi rises), 453 draw calls at the Main Buddha Hall. Suite now **279 checks**. CI #54–#62 failed only on test timing on GitHub's software renderer, never on a site fault. Fixes, now house rules for tests: click with in-page `tapIn` (not Playwright pointer clicks) after loads and heavy steps; wait with `until()` on state, never fixed sample counts; tour pages that are clicked after a reload wait for the full `load` (pictures settled) with 120 s; text checks must not depend on room state (e.g. case-free match); wonder seals stay outside the regular passport count. **All roadmap phases of the Lingshan Infinity brief are now built and live**; what remains is owner-only (below) and optional polish (colour grading, softer ruyi clouds, KI-18).

**Live 2026-12-26 10:02 MYT at 202565c (CI #68 green, bundle index-CVirUm3l.js): novice-monk visitors, legendary guests, guardian ward, Festive Corner**, with live screenshots of each and 0 JS errors. Suite now **283 checks**; worst view 939 draw calls. CI #67 stopped on a 30 s form-field limit on a slow runner (64% slower than #66 at the same check); page limits are now 90 s and `until()` waits double on CI.

**Live 2026-12-26 18:47 MYT at 0bdb8b1 (CI #71 green): ten dark spirits, rainbow dome, eight giants, 36 guests with minds and spells.** Suite 287 checks.

**Live since 2026-12-27, 15:11** (GitHub test run 78, commit 5f024e9): the 18-task work, animals taking human form, chefs, bamboo duel, 神農 and butterflies, and the new lotus pond. **Live since 2026-12-27, 22:01** (GitHub test run 81, commit a5dee23): the ten groups of little sprites and the free contribution scenes; payments stay on standby until the owner says to activate them. Next version (tested 446/446, owner approved 2026-12-28): unasked cards wait while a scene plays; the close look at the sprites picks a side with a clear view (`src/engine/clearview.ts`); a family member whose session news comes late still joins the group meditation. The rest of this paragraph is the state before that.

**Live since 2026-12-27** (GitHub test run 73, commit 654ad61): the statues, halls, flying animals and sweeping monk, with a breathing sound in place of the voice. **On branch `lingshan-home`, not published**: the 18-task work (17 built; the privacy page waits for the operator name and contact email) and the animals that take human form; 429 checks pass on the build PC. It needs the owner's yes before it goes to `main`. More than one session pushes to `main`: fetch and merge first.

**Next engineering work**: keep under 1,000 calls; next cuts if scenery grows: pond (about 109 calls), waterfall (50), pet/NPC groups (about 12 each). Profile with world group names (`drawprofile.mjs`). KI-20 (low).

## Blockers needing the owner

- Bing Webmaster Tools: owner signs in (Google account) in Chrome.
- Privacy notice contact details (KI-14).
- Native-speaker / expert review of texts (KI-4, KI-15).
- Licensed chanting recordings (KI-3): needs a budget decision.
- A second real device (the other phone platform) if the owner has one.
- Listen to the new ambience on a real device: are the volumes right? (Night crickets and owl stay: decided 2026-12-26.)
- Google Search Console recheck around 2026-12-27.
