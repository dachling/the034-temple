# Development Log

## 2026-12-18: Session 1 (foundation to verified MVP)

**Research**
- Investigated sansatemple.com with a headless browser, using public access only. It is JS-rendered Three.js with GLB models, worker-based path-finding and BVH, and WebSocket presence with elastic rooms and resume. Built the parity matrix (30 features).
- The user's "Temple AI Studio" could not be evaluated because no GitHub account is connected to this session. The project was started as a new standalone repository so no existing work is affected.

**Decisions**
- Procedural assets throughout, for zero licensing risk and a small download (~205 KB gzipped).
- Engine/temple split so the same engine can host more temples.
- A single Node `ws` server and JSON store for launch at minimal cost, with a documented path to Postgres, Redis and multi-node.

**Built**
- 17-area temple, day/night with moonlight, 4 seasons, 5 weather types, 3 quality levels, wildlife and water.
- Procedural avatars with 15 poses; keyboard, mouse, touch and joystick controls; click-to-move; first-person view; camera collision.
- All rituals with start/pause/resume/stop, and 4 sourced scriptures in 6 languages.
- 10-channel synthesised soundscape with spatial bell, wooden fish and waterfall.
- Multiplayer: rooms of 50, resume, greetings across languages, tea/coffee gifts, group meditation, hourly communal chanting, 6 AI monks clearly labelled.
- Community offerings with moderation; private journal kept on the device.
- Docker, Caddy, CI, backups and a load-test tool.

**Defects found and fixed during QA** (run 1: 55/71 → 71/71)
- Black screen at spawn: the camera was inside the outer gate's roof. Added camera collision, moved spawn, added moonlight.
- Dark hall interiors: replaced per-hall point lights with a single interior light that follows the player, and clamped the camera indoors.
- Pond water hidden under the terrain: carved terrain basins.
- Collision failed at a collider's exact centre.
- Action bar not re-translated after a language change.
- Ritual timers drifted on slow frames: the runner now uses real elapsed time.
- Entry button unreachable on short screens; mobile top bar overflowed.

**Verified:** 71/71 e2e on the production bundle; load tests at 1,000 visitors (p99 19 ms) and 3,000 (p99 104 ms).

## 2026-12-18: Temple name

- The owner named the temple **灵山寺**. Localised as Lingshan Temple (en), 靈山寺 (zh-Hant), Kuil Lingshan (ms), 영산사 (ko) and 霊山寺 (ja). The outer gate plaque now reads 灵山寺.

## 2026-12-18: Hosting, deployment kit, smoothness

- Hosting: compared Lightsail, DigitalOcean, Linode, Hetzner and Hostinger. The owner chose and **paid for Hostinger KVM 2** (24 months).
- `deploy/setup-server.sh`: one command sets up a fresh Ubuntu server (Docker, firewall, code, secret, production + staging + HTTPS, daily backups). Staging now has its own container and data. The apex domain redirects to www.
- Defect found by testing in Docker: the data volume was not writable by the container's non-root user, so offerings would have failed to save in production. Fixed and verified.
- Path-finding: grid A* with smoothing; click-to-walk, map travel and ritual walks now route around buildings.
- Interest management: distant visitors are updated at 2 Hz instead of 10 Hz.
- Tests: 72/72 (new path-finding check); load test at 1,000 visitors: p99 6 ms.

## 2026-12-19 to 2026-12-20: v1.3–v1.5, SEO and Phase 1 start

- v1.3: Thousand-Armed Guanyin hall, legend corners, white dragon, animal pairs. v1.4: leaf-card trees, kawaii animals, new dragon, baby-style avatars, the middle pillar removed from hall fronts. The dragon now flies lower.
- CI: v1.4's heavier scene made the software-GPU runner time out. Tests now wait with `until()`, helper visitors render at low quality and screenshots never fail a run (ac951c3, 9241a03, 3f62dc0).
- SEO: real 404s, robots.txt, sitemap, /guide/ and /zh/ landing pages, canonical/OG/JSON-LD tags, share image. Google Search Console verified with a DNS TXT record (owner approved).
- v1.5 (ebb328e): the Thousand-Armed Guanyin was rebuilt as one original figure blending the owner's three photos, refined over 5 screenshot rounds against them. The owner chose the 灵山寺 brand for all titles and share tags.
- Phase 1 (46cbde0): the WebGL start-up failure is handled gracefully (KI-17). Tests: 115/115.
- Owner issued the "Project Lingshan Infinity" brief. FEATURE_INVENTORY.md is its verified baseline; NEXT_ACTIONS.md holds the roadmap and handover.

## 2026-12-21: Phase 1 continued

- CI needed four more runs before the v1.5 and Phase 1 work went live (KI-17 fix). The fixes: release the WebGL probe context (53b0107); lighter halo hands on the Guanyin, cutting 244k to 49k triangles and the scene by 20% (8224a54); sturdier test waits (a8420b7, b0e1edc). Live and verified 02:36 MYT.
- The owner tested the live site on their phone and reported it "very smooth".
- Loading progress bar with named steps (the world is built in slices and shaders are compiled before entry); automatic graphics choice with a slow-visit correction; 3-step first-visit welcome tour. Tests: 119/119 locally.
- EN-04 context-loss test and the first accessibility pass (121/121).
- Three parallel sessions built Phase 2 (大雄宝殿 Main Buddha Hall), Phase 3 (temple cats and puppies) and Phase 4 (weather and seasons) on separate branches. The owner approved merging. All three merged into `main` with no conflicts; the server bundle was rebuilt for the pet messages; gold roofs now take winter snow. Full suite: 146/146 before the fix below.
- Owner screenshot of the 大悲殿 showed a long white vertical line. Traced by hiding scene parts one at a time: the white dragon's mane allotted 232 instanced strands but drew 236 (`i < N * 0.92` let one extra segment through), and the 4 unfilled strands stretched to the hall floor at the world origin. Fixed with one shared limit, plus a new check that no instanced model draws past its capacity. A small drifting grey dash is still untraced (KI-20).
- Draw-call sweep after the merges (every zone, 8 headings): worst 902 (medium) and 921 (high), both looking out of the 大雄宝殿.
- Owner decision: keep and keep improving the 大悲殿 thousand-arm Guanyin hall; never remove it.
- CI failed on f5d4526 (1 check) and 5b8dbdd (4 checks); all passed locally. Causes:
  - **Real bug, reconnect:** the server's resume ticket was issued at join with a 120 s life and never renewed, and the 3 s sweep deleted it. Anyone online for more than 2 minutes who lost connection came back as a new visitor. CI hit it because it runs ~5× slower. Fixed: the ticket is re-issued at disconnect. Proven with a probe that stayed online 130 s, dropped and resumed with the same id.
  - **Real bug, weather:** fades were capped at 1 s per frame, so below 1 fps they ran slow (CI: 60 s gave ~28 s of drying). The cap is now 10 s, so fades follow the clock as designed.
  - **Test timing:** the two candle checks used a fixed 5.5 s wait (now wait for the flames, up to 30 s). The walk-around-the-hall check allowed 150 s; walking is frame-stepped, so at ~2 fps it needs longer (now 300 s). A CPU-throttled local repro (10 fps) arrived in 34 s on the expected route.
- The owner sent 7 reference photos of 三宝佛 statues and asked for the 大雄宝殿 Buddhas to be replaced. Rebuilt in `src/engine/mainhall.ts`. The red-and-gold mandorla version (photo 7) is the main model. Changes:
  - canvas-textured gold openwork and lapis hair curls (seeded, so every visitor sees the same carving);
  - a robe shell with a V opening that widens towards the collar bones (custom lathe with a height-dependent gap);
  - lotus petals bent from a flat outline into cupped, pointed shapes with red-lacquer rims;
  - flame tongues placed along the mandorla outline's outward normal.
- Matching the photos also meant moving the centre Buddha's gesture: the raised blessing hand replaces earth-touching, and it is now on his right (the old model had the gesture hand on his left). The legend was updated in all 6 languages.
- 2026-12-21 (branch `phase2-lions-doors`, merged 2026-12-22): WD-06 extras. Stone guardian lions (石狮) on 须弥座 plinths at the Mountain Gate (replacing the old animal-pair lions, which had the male on the wrong side) and at the foot of the 大雄宝殿 terrace steps, inside the stone lanterns so neither hides the other from the axis. Male with the embroidered ball on the visitor's right (the building's own left), female with the cub opposite; each rests the inner forepaw on ball or cub. Carved 隔扇 lattice doors (canvas texture: red lacquer, gold beading, 菱花 lattice over paper, 绦环板 bands, 裙板 cloud medallion) replace the plain lattice panels on every temple hall front (four leaves per bay; the doorway's leaves stand folded open against the jambs); the 雲水寮 keeps plain lattice. Round 瓦当 tile-end caps at the end of every convex tile row along front and back eaves: lotus on the halls (gold-tinted on the 大雄宝殿), 寿 on the gates and the quarters. All new parts share three materials (M.stonePlain/M.white for lions, new M.doors and M.tileEnd), so the static merge keeps the cost at +3/+4 draw calls per view. Measured with a seeded `Math.random` and pinned cameras (unseeded runs differ by ~11k triangles from tree scatter alone): net scene +20 triangles (860,404 → 860,424: lions 2 × 1,968 + 518 caps × 8 replace the heavier old lion pair); 154/154 e2e locally (7 new checks). Before/after close-ups and sweep JSON in `docs/screenshots/phase2-lions/`. KI-18 is unrelated to this work and left open.
- Phase 3, LW-08 (branch `phase3-108-animals`): the wider living world. 122 animals of 10 species in `src/engine/fauna.ts`, placed by `src/temples/the034/fauna.ts`. Each species is one InstancedMesh; one shared 8-triangle InstancedMesh draws every far animal as a tinted silhouette. Each frame, an animal is skipped if its whole range is beyond its species' culling distance or it is outside the camera's view, so pose maths and matrix writes happen only for animals on screen; visible ones are packed to the front so the GPU draws only those. Wings, fins and tails move in the vertex shader (one time uniform and a per-instance "active" flag). Roof perches are read from the merged roof tiles in one pass (highest gentle tile per 1.5 m cell); tree perches by dropping rays onto the specimen trees' leaf cards. A hard cap keeps full detail under 5,000 triangles a frame at medium. The old 18 loose birds and 14 butterflies (64 separate meshes) are replaced. Cost: at most 5 draw calls and 1,626 triangles in any of 384 swept views; worst view 858 medium / 850 high. 154/154 e2e locally. Lesson: `controls.update(0)` never moves the camera (it eases by dt × 10), so scripted views must step it with a positive dt.
- 2026-12-21: 小莲 Little Lotus guide built on branch `phase4-little-lotus` (Phase 4). New `src/engine/lotus.ts` (model: ~40 primitives merged into one vertex-coloured mesh on `M.roofGold`, 2,376 triangles, castShadow off so no shadow-pass call) and `src/temples/the034/lotus.ts` (6-language tips, zone→etiquette map). Tips are composed from existing data: zone names, `LEGENDS` titles, zone actions, passport seals. Found on the way: the entry-screen logo already used the `.lotus` CSS class (card renamed `.lotus-guide`); at software-render frame rates an eased follow left the sprite out of view after a teleport, so it now snaps when more than 3 m away; the reduced-motion switch now zeroes the bob at once instead of on the next frame. 155/155 e2e locally; sweep worst 894 medium / 894 high (library), guide +1 call max. Local tooling note: the native `tsc` panics on this long scratch path, so the worktree was mapped to a short drive letter (`subst`).

## 2026-12-22: Phase 4 hidden places and Explorer's Journal (branch `phase4-hidden-journal`)

- 7 hidden places built from shared materials and folded into the static merge; only the carved inscription adds a mesh. Each find is a passport seal (`find:<id>`, 46 seals in all) and an entry in the new Explorer's Journal (🧭 button or J; hints for places not yet found). Tests 152/152 locally; worst draw calls 900 medium / 891 high.
- Lessons: (1) a material used in only one corner (the waterfall's rock, bark, straw) becomes a temple-wide merged mesh once used elsewhere, and is then drawn in many more views, so hidden-place parts reuse materials that already span the grounds. (2) The waterfall's cliff rocks and the bamboo are scattered at random on every visit, so the shrine sits at the pool's edge, beyond the furthest a rock can reach. (3) Draw-call sweeps differ by ±20 between loads (random scatter, moving animals); compare structure (merged-mesh count) for small changes.

## 2026-12-22: four branches merged (owner approved)

- Merged `phase2-lions-doors`, `phase3-108-animals`, `phase4-little-lotus` and `phase4-hidden-journal` into `main` with `--no-ff`. Real code overlaps were small: two imports and the per-frame update line in `main.ts` (Little Lotus update kept beside the animals branch's `world.update(…, camera)`), the `StructureType` union, and `style.css`. Each branch carried a stale copy of the 8dbcb41 docs row, removed once.
- Combined build: typecheck clean; 174/174 e2e (the joystick check passed first try, moved 4.74 m); draw-call sweep worst 933 medium / 930 high, under the 1,000 budget.

## 2026-12-22: Phase 7 festivals (branch `phase7-festivals`)

- **Calendar.** `src/engine/lunar.ts` converts between Gregorian and Chinese lunar dates for 1900–2100 from a one-number-per-year table, and gives today's date in Malaysia (UTC+8 all year). The table was generated by `scripts/lunar-table.mjs` from ICU's Chinese calendar. ICU disagreed with the official calendar in 14 years, because a new moon fell within minutes of midnight (Chinese New Year 2027 comes out as 7 Feb instead of 6 Feb, for example) or because the meridian differed before 1929. Each of those years was checked month by month against the Hong Kong Observatory's conversion tables and corrected. `node tests/lunar-check.mjs` checks 232 dates, and e2e repeats the check in the browser.
- **Wesak.** Malaysia gazettes Wesak Day each year. In 2023, a year with a leap second month, it was 4 May, which is lunar 3/15, so the rule is not simply lunar 4/15. It is the 15th day of the fourth lunar month counting a leap month. That rule gives the published dates for 2023–2027; later years are labelled "expected" in the panel. Sources are in ASSET_LICENCES.
- **Festivals.** 11 festivals, defined in `src/temples/the034/festivals.ts` (texts in 6 languages), and run in `src/app/festivals.ts`: decorations, greeting, practice, seal, panel, .ics file. Only the active festival's decorations are built (`src/engine/festdecor.ts`). Each set uses at most about 7 draw calls: one InstancedMesh per repeated item, one merged mesh for the props, a shared glow material whose vertex and instance colour also tints the glow, and no shadow casting. The practices run in the existing ActivityRunner, so pause, stop, poses and the action bar work as for every other ritual. Festival seals (`fest:<id>`) are stored in the passport but kept out of its total, because collecting them takes a year.
- **Test hook.** `?date=YYYY-MM-DD` works only for automated browsers (`navigator.webdriver`) and localhost, so real visitors always see the real Malaysian day. `window.__t034.fest.setDate()` changes the day without reloading.
- **Results.** Full e2e 188/188 (174 before plus 13 festival checks and the festival visitor's JavaScript-error check). lunar-check 232/232. Draw-call sweep of every zone × 8 headings on an ordinary day and 9 forced festival days: worst 911 at medium (baseline 896) and 910 at high (baseline 904). The budget is 1000.
