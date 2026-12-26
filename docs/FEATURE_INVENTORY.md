# Feature Inventory: verified baseline

Baseline taken 2026-12-20 (Malaysia time) at commit `46cbde0`, against the
115-check end-to-end suite (`tests/e2e.mjs`) and screenshots of the live site.

**Status key** (from the Project Lingshan Infinity brief §4):
**F** fully functional · **I** functional, needs improvement · **P** partially functional ·
**B** broken · **M** missing · **U** unverified · **Prop** proposed future feature.

"Evidence" names the automated check that proves the status. Anything without a
check is marked U, even if it appears to work. This file never upgrades a status
on aspiration alone.

## 1. Entry, loading and compatibility

| ID | Feature | Status | Evidence / note |
|---|---|---|---|
| EN-01 | Guest entry, no sign-up; name, robe and language on one card | F | "Boot: enters temple and spawns at gate" |
| EN-02 | Language auto-detection (browser, ?lang=, saved choice) | F | 6 "Language: … switches UI" checks |
| EN-03 | WebGL start-up failure never traps the visitor: message, light-graphics retry, no-3D link | F | 2 "3D start-up failure" checks (new 2026-12-20) |
| EN-04 | Lost graphics context mid-visit shows a reload button | F | e2e: "Graphics lost mid-visit" forces a context loss and checks the reload button |
| EN-05 | Real loading progress bar | I | Bar with named steps; world built in slices; shaders pre-compiled. e2e: "Loading: progress bar rises step by step to 100%" |
| EN-06 | Automatic graphics-quality choice | I | Software GPU, touch, ≤4 cores or ≤4 GB memory → light; a slow visit switches auto visitors to light next time; a visitor's own choice is kept. e2e: two "Quality:" checks |
| EN-07 | Full no-3D alternative experience | F | 2026-12-22 (branch `phase1-no3d-a11y`): `/tour/` in 6 languages (`/tour/zh-hans/`, `/zh-hant/`, `/ms/`, `/ko/`, `/ja/`), built at build time by `scripts/build-tour.mjs` from the same zones, legends, fortunes, scriptures and dictionaries as the 3D temple. Every place in walking order with a picture of the 3D scene (`scripts/tour-shots.mjs`), etiquette note, activities and story; practices without 3D: candle, incense, bell, fortune sticks (keep verse), scriptures, timed meditation with a bell, offerings on the shared board (same API, moderation, rate limits, report button). Passport seals use the same `t034.passport` record as the 3D temple, both ways. Linked from the entry screen ("Visit without 3D"), the 3D failure screen and both guides; in sitemap.xml with hreflang. ~18 KB gzipped before pictures (lazy, 24 × ~16 KB WebP). e2e: "Tour" checks (7) |
| EN-08 | First-60-seconds orientation | I | 3-step welcome tour once per device, highlights joystick/actions/map+passport, re-openable from Help; 6 languages. e2e: "Welcome tour" |

## 2. World and architecture

| ID | Feature | Status | Evidence / note |
|---|---|---|---|
| WD-01 | 18 reachable areas (halls, courtyards, pond, tea, bamboo, waterfall, summit) | F | 17 "Environment: … reachable & visible" checks |
| WD-02 | Great Compassion Hall 大悲殿 with the Thousand-Armed Guanyin (rebuilt v1.5) | F | Draw calls under 1000; screenshots 2026-12-20 |
| WD-03 | Six Guanyin legend corners with stories | F | 6 "Legends: corner …" checks |
| WD-04 | Leaf-card trees, 8+ species | F | "Trees: crowns are built from leaf cards" |
| WD-05 | Seven more halls: 地藏殿 Ksitigarbha, 药师殿 Medicine Buddha, 罗汉堂 Arhat Hall (18 arhats), 鼓楼 Drum Tower, 茶室 tea house, 素食堂 vegetarian dining hall, 客堂 guest hall | F | Branch `phase5-halls` (2026-12-22). Each hall is a zone named in 6 languages, with a legend, a passport seal, a practice and Little Lotus etiquette tips. Practices: drum (3 strikes, heard by others), visit the 18 arhats (walks to each and bows), the five contemplations at a meal, candles on the two new altars, tea and asking at the guest hall. Sweep worst 952 medium / 935 high. e2e: "Halls (WD-05):" checks (names, reachability, figures, budgets, pathfinding, drum, arhats, meal, candles, stories) |
| WD-06 | Architectural detail (dougong, carved doors, tile patterns, guardian lions) | I | Phase 2: dougong bracket rings under every temple hall's eaves (two tiers on the 大雄宝殿), hip ridges with guardian beasts, curled ridge-end ornaments, golden tiles and a flaming pearl on the Main Hall, white-stone balustrade. Branch `phase2-lions-doors`: stone guardian lions on plinths at the Mountain Gate and the 大雄宝殿 (traditional sides), carved 隔扇 lattice doors on every temple hall front, lotus / 寿 tile-end caps (瓦当) along the eaves. e2e: "Architecture: dougong brackets …", "Guardian lions: …", "Carved doors: …", "Tile ends: …" |
| WD-07 | Interior lighting | I | Phase 2: each hall has its own light colour, strength and reach; the light leans towards the shrine and an even indoor fill lights the corners (KI-9). No baked lightmaps. e2e: two "Halls:" checks |
| WD-08 | 大雄宝殿 Main Buddha Hall: three Buddhas (Amitabha, Shakyamuni, Medicine Buddha) on a lotus dais with mandorlas; coffered ceiling and caisson, murals, banners, offering table, kneeling cushions; candle, prostrations, chant, kneel and a 6-language story | F | 6 "Main Buddha Hall:" checks (Buddhas, triangle budget, walk-in route, draw calls inside, candle, story) plus "Environment: mahavira" |
| WD-09 | Phase 2 polish: procedural surface detail on the shared materials (tile rolls and laps on roofs, streaked glossy red lacquer, worn gilt, mossy mottled stone, wood grain, stained plaster; bump at medium/high), living water on the Lotus Pond, waterfall pool and lotus pools (swells, sky reflection with Fresnel, rings where food lands, koi rise and the fall churns; gentler with reduced motion), and deeper Web Audio ambience (pond trickle and droplets, gusting leaves and bamboo knocks, hall room tone with outdoor beds ducked, dawn chorus / doves / crickets / owl by time of day; quiet rooms softer, nothing scheduled while muted) | I | Branch `phase2-polish` (2026-12-23): e2e "Polish: …", "Water: …", three "Ambience: …" checks. No new meshes or draw calls (lotus pools now share one material). `src/engine/polish.ts`, `water.ts`, `ambience.ts`. Not yet heard or seen by the owner on a real device |

## 3. Living world

| ID | Feature | Status | Evidence / note |
|---|---|---|---|
| LW-01 | Day / night with moonlight; night stays visible | F | "Night: the grounds stay bright enough" |
| LW-02 | Weather (5 types, fading in/out over ~5 s; rain streaks, mist banks, morning mist, wet ground, settling snow) and 4 seasons (spring petals, summer lotus bloom, red/gold autumn leaves, snow on roofs), seasonal greeting in 6 languages | F | "Weather: rain fades in…", "Weather: rain fades out to mist…", "Weather: morning mist at dawn…", "Seasons: all four build…", "Seasons: seasonal greeting…" (Phase 4, branch `phase4-weather`) |
| LW-03 | White dragon flying a low route around the grounds | F | 2 "Legends: dragon / moving" checks, mane check |
| LW-04 | Animal pairs (incl. foxes, red pandas) that blink | F | "Animals: every pair blinks" |
| LW-05 | Koi that gather at food, shared over the network | F | 5 "Koi: …" checks |
| LW-06 | Temple cats (4) and puppies (3): named in 6 languages, 4 personalities (sleepy, curious, shy, playful), short routes on the shared server clock, Pet / Feed with purr, wag, hearts and sound, shared with other visitors, feeding seal in the passport; distance LOD (full / ~110-triangle silhouette / hidden) | I | 9 "Animals: …" checks + 1 "Security: … petting" check (new 2026-12-21). 3.0–3.4k triangles per animal, 22k for all 7; +12–17 draw calls when on screen |
| LW-08 | Wider living world: 122 animals of 10 species placed where they belong: sparrows and doves on the temple roofs (perches read from the roof tiles), in the specimen trees' crowns and pecking in the courtyards; swallows overhead; egrets wading and tortoises on the bank of the Lotus Pond; dragonflies over the water; koi in the two lotus pools; butterflies in 4 gardens; squirrels under the trees; a small herd of deer outside the east wall. One InstancedMesh per species plus one shared 8-triangle silhouette mesh for far LOD; per-animal distance and view culling before any pose maths; wings, fins and tails move in the vertex shader; no shadows; hard cap of 5,000 full-detail triangles per frame (medium). Replaces the old 18 loose birds and 14 butterflies (64 separate meshes). Butterflies/dragonflies hide in winter, rain and at night; swallows at night and in rain. `src/engine/fauna.ts`, placements in `src/temples/the034/fauna.ts` | I | 9 "Living world: …" checks (7 from 2026-12-21; 2026-12-22 added the shared server clock and reactions to visitors: birds take off, squirrels and deer move away, koi come closer). At most 5 draw calls and 1,626 triangles for the animals in any of 384 swept views |

## 4. Spiritual and cultural activities

| ID | Feature | Status | Evidence / note |
|---|---|---|---|
| SP-01 | Incense, bell, 108 beads, 108 prostrations, wooden fish, candle, circumambulation, meditation | F | 12 "Ritual: …" checks |
| SP-02 | Pause / resume / stop for activities | F | 3 "Ritual: pause/resume/stop" checks |
| SP-03 | Scripture reader with sources (Heart Sutra, Three Refuges, …) | F | 2 "Scripture: …" checks |
| SP-04 | Fortune sticks framed as reflection, not prediction | F | 5 "Fortune: …" checks |
| SP-05 | Tea at the pavilion | F | "Ritual: drinking tea" |
| SP-06 | Real human chanting recordings | M | Synthesised only (KI-3) |
| SP-07 | Expert / native review of texts and translations | M | KI-4, KI-15 |
| SP-08 | Festival days (Phase 7): 11 festivals on a Malaysia-time calendar computed on the device (Chinese New Year, Lantern Festival, Guanyin's three days, Wesak by Malaysia's public-holiday rule, Ullambana, Mid-Autumn, Medicine Buddha, Amitabha, Laba). On the day: decorations for that festival only (lanterns and couplets, lotus lanterns and bunting, river lanterns, mooncake table, seven lamps, porridge pot), a greeting, a practice in the activity runner (ring in the New Year, light a lantern, offer flowers to Guanyin, bathe the infant Buddha, float a lantern for ancestors, tea under the full moon, light seven lamps, recite Amitabha's name, offer Laba porridge) and a festival seal (`fest:<id>`, listed apart from the passport total). Big festivals decorate 3 days ahead; New Year lanterns stay until the Lantern Festival. Festivals panel (Help, Passport, More) with Gregorian and lunar dates in 6 languages and an "Add to my calendar" .ics made on the device. Test hook `?date=` (automated browsers and localhost only) or `__t034.fest.setDate()` | F | 12 "Festivals: …" checks + no-errors check (branch `phase7-festivals`); `node tests/lunar-check.mjs` (232 dates) |

## 5. Social and multiplayer

| ID | Feature | Status | Evidence / note |
|---|---|---|---|
| MP-01 | Rooms, see each other, synced movement, poses, greetings, tea gifts, group meditation | F | 8 "Multiplayer: …" checks |
| MP-02 | Reconnect and resume the same session | F | "Network: reconnects and resumes" |
| MP-03 | Invite links (?room=) | F | 2 "Invite: …" checks |
| MP-04 | Community offerings with moderation, edit and delete of own items | F | 5 "Community / Moderation / Security" checks |
| MP-05 | AI monks, clearly labelled; Ask a monk (scripted answers) | F | 6 "AI monks / Ask a monk" checks |
| MP-06 | Family / private / quiet rooms (unlisted, server-made 12-character codes, cap 12, rate-limited), mute / block kept on the device | F | 15 "Private rooms / Mute / Block / Quiet room" checks (`tests/rooms.e2e.mjs`) |
| MP-07 | Cooperative practice in your room (server-relayed, `server/coop.ts`): 共燃心灯 lamps together on a 108-lamp stand in the 大雄宝殿 (zone `lamps`; the room's count is kept for the Malaysian day so a solo visitor can finish over time; 3 lamps a minute per visitor; at the target everyone present gets the Platform Sutra verse, seal `do:lampsTogether`, and the stand shines for a minute before a new round); 绕塔 round the pagoda together (clockwise laps, walked or with 🔄, add to a shared count; 3 laps; Lotus Sutra dedication verse; seal `do:pagodaTogether`); bowing together at the same altar within 6 s (soft bowl, "bowed together with N others"). Mute/block: muted visitors are not named, blocked ones not counted; quiet rooms: no sounds from others. 6 languages; Little Lotus note; in the 2D tour. No personal data kept | F | 13 "Lamps together / Round the pagoda / Bowing together / Cooperative practice" checks (2026-12-23) |

## 6. Personal

| ID | Feature | Status | Evidence / note |
|---|---|---|---|
| PE-01 | Temple passport with seals and saved verse | F | 2 "Passport: …" checks |
| PE-02 | Private journal kept on the device | F | "Journal: private entry saved locally only" |
| PE-03 | Keepsake card image made on the device | F | "Keepsake card" check |
| PE-04 | Background sound setting | F | 2 "Settings: background sound" checks |
| PE-05 | Explorer's Journal (🧭 button or J key): 7 hidden places found by walking near them (moss-covered stone Buddha past the bamboo, shrine beside the waterfall, rock carved 南无阿弥陀佛 on the mountain trail, swallows' nest in the bell tower, stone turtle among the willows, a pilgrim's sandals at the summit, the old well behind the quarters). Each find is a passport seal (`find:<id>`, passport now 46 seals) and a journal entry with the date; undiscovered places show only a hint. Saved on the device; 6 languages; keyboard and screen-reader accessible. Personal sanctuary and companions still missing | I | 5 checks: "Hidden places: …" ×2, "Explorer's Journal: …" ×3 (Phase 4, branch `phase4-hidden-journal`) |
| PE-07 | 福田园 Field of Merit Garden: your own plot; six plants with their meanings; dedication of merit from a fixed list; water once a day (4 days to flourish, never withers); offer the flourishing plant to the Buddha; 2 passport seals; saved on the device only; 6 languages; in the 2D tour | F | 8 "Garden: …" checks (2026-12-23) |
| PE-08 | Animal companions: adopt one of 3 kittens / 3 puppies with a name from a fixed list; follows, sits, lies beside you when you meditate; daily pat builds a bond (3 levels); seen by the room with hearts (name never sent); two-tap goodbye; passport seal; saved on the device only; 6 languages | F | 6 "Companions: …" checks (2026-12-23) |
| PE-09 | 祥瑞 Wonders (Phase 6): 5 rule-based mythical sights (飞天 apsaras over the 大雄宝殿 at dawn/dusk or after a practice there; 祥云佛光 over the pagoda on lunar 1st/15th; rainbow after rain; 月下莲开 on full-moon nights; cranes over the summit at sunrise); witnessed after 2 s in view; seals beside the passport (`wonder:<id>`, not in its total); ✨ Wonders section in the Explorer's Journal with legends and hints; saved on the device; 6 languages; reduced motion and light graphics respected | F | 13 "Wonders: …" e2e checks (rules, journal hints, each wonder forced, hidden cost 0, record and seals, practice and rain triggers, reduced motion, 6 languages, light graphics) |
| PE-06 | 小莲 Little Lotus guide: floating lotus sprite with rule-based, zone-aware tips (place, actions, etiquette, next unvisited place); dismiss remembered; 6 languages; not AI | F | 7 “Little Lotus: …” checks + no-errors check (branch `phase4-little-lotus`) |
| PE-10 | Novice-monk visitor looks with portraits on the entry screen | F | "Visitor: novice-monk looks…" check |
| PE-11 | Thirty-six legendary guests (八仙 and 28 more) on clouds or sacred animals, each with its own spell, blessings and kind thoughts (rule-based, no AI) | F | three "Legendary guests: …" checks |
| PE-12 | Guardian ward scene: ten dark spirits of different forms from every side, golden dome, then a rainbow dome for 10 s; every 20 min or on request | F | two "Guardian ward: …" checks |
| PE-14 | Eight giant guardians outside the walls: 四大天王 at the four directions, four 金刚 at the corners | F | "Giant guardians: …" check |
| PE-13 | Festive Corner: Santa, 财神, 嫦娥 or lantern tree by date, any on request | F | "Festive Corner: …" check |
| PE-14 | Eight giants without clouds; phoenix, Garuda, qilin, pixiu and cranes in the sky | F | "Giant guardians", "Sky: …" checks |
| PE-19 | Every living animal turns into a figure of light and a small child from time to time, by the shared clock; "Call the animal spirits" button and setting | F | "Animal spirits: …" checks |
| PE-15 | Breathing-sound guide through the whole meditation (synthesised in-breath, still hold, longer out-breath; no spoken words, owner 2026-12-26), 3D and 2D, with a switch | F | Meditation checks: 42 breaths in the right order and timing, no speech calls; owner to judge the sound on a real device |
| PE-16 | 18 named arhats; 地藏 on 谛听; Guanyin on the dragon; lapis 药师佛 | F | "Statues: …" and "Halls: …" checks, pictures compared by eye |
| PE-17 | 扫地僧: sweeping and 27 kung fu forms | F | "Library: the sweeping monk …" check |
| PE-18 | 關帝殿 with 周倉, 關平 and 赤兔 | F | "Halls: guandi …" check |

## 7. Platform

| ID | Feature | Status | Evidence / note |
|---|---|---|---|
| PL-01 | Desktop controls: WASD/arrows, click-to-walk with path-finding, first person | F | 5 "Controls / Camera" checks |
| PL-02 | Mobile: touch joystick, rendering, no JS errors | F | 4 "Mobile: …" checks (emulated iPhone 13) |
| PL-03 | Real-device mobile testing | P | Owner's phone on the live site 2026-12-21: "very smooth" (owner report, no measurements); the other phone platform not yet tried |
| PL-04 | SEO: robots, sitemap, real 404s, EN/ZH landing pages, Search Console verified | F | "SEO: …" check; GSC verified 2026-12-20 |
| PL-05 | Privacy notice | P | Page served; contact details still placeholders (KI-14) |
| PL-06 | Auto-deploy from `main` after green CI | F | Verified live 2026-12-20 13:01 MYT |
| PL-07 | Accessibility (WCAG 2.2 AA audit, font size, reduced motion, captions) | I | Pass 1 2026-12-21: focus rings, named controls, aria-pressed robes, dialog focus, 12 px minimum, reduced motion. Pass 2 2026-12-22 (branch `phase1-no3d-a11y`): chant captions (CC button; the phrase 南无阿弥陀佛 with the sung syllable highlighted in step with the synthesised chant, script + reading + meaning in 6 languages; choice remembered); axe-core audit in e2e (entry, HUD, 6 dialogs, tour in 6 languages: no serious/critical); fixed 20 unlabelled Settings controls (critical), CC name/label mismatch, room label contrast 3.7 → 4.5+:1; skip link and `<main>` landmark. e2e: "Captions", "Accessibility (axe-core)", "skip link". Still open: screen-reader walk-through on a real device (owner); `maximum-scale=1` blocks pinch-zoom (moderate, kept to protect 3D touch controls) |
| PL-08 | Performance budgets on reference devices | U | Only draw calls (~500 of 1000) and CI timings measured |
