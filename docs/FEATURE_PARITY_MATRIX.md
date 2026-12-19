# Feature Parity Matrix

Reference: https://sansatemple.com/ ("산사 · 넓어진 마을"), investigated 2026-12-18 with a headless Chromium session (public access only: page load, visible UI, network request names). No source code, assets or user data were copied.

**Evidence method:** the reference UI is fully JavaScript-rendered. Feature evidence comes from the button and label inventory exposed in the DOM, request names (e.g. `monk-walk-*.glb`, `presence-worker-*.js`, `wss://…/presence/village?…room=auto…resume=1…region=apac`) and screenshots taken during the visit.

**Status key:** ✅ done and verified in the running app (see TEST_RESULTS.md) · 🟡 partial · ⬜ not started · ➖ intentionally different

## 1. Reference features → our implementation

| # | Reference feature (evidence) | Our implementation | Status | Verified by | Improvement over reference |
|---|---|---|---|---|---|
| 1 | Walkable 3D temple village, Three.js + GLB models (`*.glb`, `scene-bvh-worker`) | Procedural Three.js temple engine, 17 areas, no downloaded models | ✅ | e2e "Environment: …" ×16 | Loads ~205 KB gzipped total vs multi-MB GLB/texture payload |
| 2 | Click to walk · drag to look · scroll to zoom (on-screen hint) | Same + WASD/arrows, Q/E turn, pinch zoom, touch joystick, first-person (V) | ✅ | e2e Controls ×3, Mobile joystick | Keyboard + first-person + joystick |
| 3 | Path-finding route worker (`village-route-worker`) | Grid A* route-finding with path smoothing for click-to-move, map travel and ritual approach walks | ✅ | e2e "walking routes around the main hall" | Plans in 5–32 ms on the main thread |
| 4 | Greet button | Greet with 6 preset phrases, auto-shown in each viewer's language | ✅ | e2e greeting bubble | Cross-language greetings |
| 5 | Bow button | Bow ×1/3/9/108 with joined palms | ✅ | e2e (bow via prostration cycle) | Repetition counts |
| 6 | Wooden drum / moktak (CC BY recording) | Wooden fish (木鱼) with synthesised knock, rhythm, spatial audio for others | ✅ | e2e wooden fish | Others hear you nearby |
| 7 | Prayer beads (also "try while waiting") | 108-bead mala with visual bead ring, tap/Space or auto, pause/resume | ✅ | e2e beads, pause, resume, stop | Visual 108-bead progress |
| 8 | Offer incense | Walk-to burner, raise/place/bow sequence, stick appears for everyone, global counter | ✅ | e2e incense | Shared across all rooms |
| 9 | Ring the temple bell | Bell tower: 3 strokes, swinging log + bell, inharmonic bell synthesis, heard by room | ✅ | e2e bell | Spatial 3D audio |
| 10 | Walk around the pagoda | Clockwise circumambulation, 3 laps, auto-walk, lap counter | ✅ | e2e circumambulation | Correct clockwise (stupa on the right) |
| 11 | Sit and rest / keep resting here | Sit anywhere; seated poses for tea, meditation, reading | ✅ | e2e tea, meditation | — |
| 12 | Listen to chanting (CC BY 4.0 recordings, Gongu Madang) | Synthesised chanting drone + wooden fish; communal chanting session every hour | 🟡 | e2e chanting toggle | **Gap:** no real human chanting recordings yet (licensing step, see ASSET_LICENCES.md) |
| 13 | Listen together | Scheduled communal chanting + user-started group meditation, synced by server clock | ✅ | e2e group session broadcast | Group meditation timer |
| 14 | Lantern hanging, 5 colours, lantern path | Write a wish, 7 colours, lantern hangs in Lantern Garden for everyone | ✅ | e2e lantern saved & listed | Real-time broadcast |
| 15 | Roof-tile (giwa) offering with message, tile courtyard | Wishing-tree plaque offering (equivalent message offering) | ➖ | e2e community | Different, culturally pan-Asian form |
| 16 | Brew coffee for others / for me / for someone you care about | Offer tea or coffee to a specific visitor; they see a toast + cup animation | ✅ | e2e tea gift, keepsake card | v1.2: keepsake image card (gift, fortune verse, passport) made on-device, save or share |
| 17 | Records list, my record, remove my record, report or block, blocked authors | Offerings board (5 kinds), edit/delete own, report, block author, server moderation | ✅ | e2e edit/delete/report/403 | Owner edit, auto-hide after 3 reports, admin API |
| 18 | Record "show location" | 📍 Show location on every offering takes you to where it hangs/floats | ✅ | e2e show location | — |
| 19 | Server 1 / Server 2, choose server, visitor list, refresh | Rooms of 50, auto-allocation, room picker, visitor list with distances | ✅ | e2e same room, counts; load test 50/room | Elastic rooms, AI/human distinction in list |
| 20 | Presence over WebSocket with resume (`resume=1`), elastic rooms, region | WebSocket presence, session resume token (same identity after reconnect), elastic rooms | ✅ | e2e reconnect same id; load test 1,000 | Region routing not yet (single region) |
| 21 | Map with named locations | Map with 17 locations, click to travel | ✅ | manual + e2e teleport | — |
| 22 | Sound on/off, settings | Master + 10 independent channel sliders, mute | ✅ | e2e audio channels | Per-channel mixing |
| 23 | Background playback setting | Setting routes the mix through a media element + Media Session so sound continues with the screen off | ✅ | e2e background on/off | Lock-screen play/pause |
| 24 | Buddha statues from public-domain museum scans | Procedural seated Buddha, standing Guanyin, small Buddha | 🟡 | screenshots | **Gap:** sculptural detail lower than 3D scans |
| 25 | Seasonal scenery (autumn forest, persimmons) | Auto seasons (spring blossom, summer, autumn, winter snow) + weather + day/night | ✅ | screenshots night-rain, winter | Full cycle, real local time |
| 26 | Offering box / Kakao Pay support | — | ⬜ | — | **Needs owner decision** (payments, legal) |
| 27 | Dance, headphones, read stories | Not planned (dance) / Scripture reader with 4 texts in 6 languages | ➖ | e2e scripture | Sourced scriptures |
| 28 | Sponsored café partnership (CAFE25), bookshop | — | ➖ | — | Commercial decision for owner |
| 29 | Privacy notices (Cloudflare, Supabase), privacy policy | In-app privacy note; no analytics, no third-party scripts | ✅ | CSP header check, e2e privacy page | /privacy.html in EN/BM/中文 (**draft: owner to fill contact details and review**) |
| 30 | Korean UI | 6 languages: EN, 简体, 繁體, BM, 한국어, 日本語 | ✅ | e2e language ×6 | 6 vs 1 |

### v1.1 interactive features (2026-12-19)

| # | Feature | Implementation | Status | Verified by |
|---|---|---|---|---|
| 31 | Fortune sticks 求签 at Guanyin Hall | Kneel, shake the bamboo cup (synth rattle), a numbered stick falls; 12 original verses (`fortunes.ts`) with meanings in 6 languages; framed as reflection, never prediction; no "bad" lots | ✅ | e2e Fortune ×5 |
| 32 | Temple passport | 17 place seals + 13 practice seals, saved verses; awarded on entering a zone or finishing a practice; stored in `localStorage` only | ✅ | e2e Passport ×2 |
| 33 | Feed the koi together | Food floats on the pond and the koi swirl to it; shared via server act `koi` (position must be within 15 m of the sender); more feeders → bigger swirl and a "feeding together" message | ✅ | e2e Koi ×5 + security |
| 34 | Ask a monk | Nearest resident monk answers 8 prepared questions plus "where next?" (suggests an unvisited place and can take you there); no AI service, labelled as a guide not a teacher | ✅ | e2e Ask ×5 |
| 36 | Invite a friend | Invite link (?room=N) puts a friend in your room; Web Share on phones | ✅ | e2e invite |
| 35 | Automatic deploy | Server cron checks GitHub every 5 min; deploys a new `main` commit only after its CI `test` job passed (`deploy/auto-update.sh`); no deploy keys or secrets | ✅ | Live run, see DEPLOYMENT_GUIDE |

## 2. Brief requirements beyond the reference

| Requirement | Status | Notes |
|---|---|---|
| Entrance, Grand Buddha hall, Guanyin hall, meditation hall, scripture library, incense courtyard, bell tower, pagoda, bamboo forest, lotus pond, mountain path, waterfall, tea pavilion, lantern garden, reflection courtyard, memorial hall, monastery quarters | ✅ | All 17 present and reachable (e2e) |
| Moving trees, clouds, birds, fish, butterflies, falling leaves, flowing water | ✅ | Shader wind sway, koi, flocks, falling petals/leaves/snow, scrolling waterfall |
| Day/night, seasons, weather | ✅ | Local time / fast cycle / fixed; auto season; clear/cloudy/rain/snow/mist |
| Graphics quality levels | ✅ | Low/Medium/High; phones default to Low; slow-device prompt |
| Poses: walk, stand, sit, kneel, bow, prostrate, palms, meditate, incense, beads, tea, bell, wooden fish | ✅ | 15 poses with blending |
| 108 prostrations, beads, start/pause/resume/stop | ✅ | e2e |
| Candle lighting, lotus lamps, scripture reading, silent meditation | ✅ | e2e |
| Wishing tree, plaques, lanterns, lotus garden, gratitude, memorial messages, private journal | ✅ | Journal stays on device |
| Moderation: report, block, spam prevention, edit/delete own | ✅ | Link/profanity filter, rate limits, owner tokens |
| Anonymous entry | ✅ | No account |
| AI characters clearly distinguished | ✅ | "AI ·" label + separate list section |
| 50 per room → 1,000 → 10,000 → 100,000 | 🟡 | 1,000 and 3,000 load-tested on one node; multi-node sharding designed, not built |
| Shared reusable temple engine | 🟡 | Engine/temple split done (`src/engine` vs `src/temples/the034`); multi-temple admin tooling not built |
| Deployment to www.the034.com | ⬜ | Blocked on owner: hosting approval + DNS access |
| AI cultural guide, family rooms, pilgrimages, festivals, reminders, live broadcasts | ⬜ | Phase 3 |
