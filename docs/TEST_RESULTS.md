# Test Results

## Latest run: 2026-12-18, 72/72 after adding path-finding and interest management

The suite now has 72 checks (new: "walking routes around the main hall"). It also passed 71/71 inside the production Docker container (`deploy/docker-compose.yml`).

## Earlier run: 2026-12-18, production bundle (`node dist-server/index.js`)

**71 / 71 checks passed.** Suite: `tests/e2e.mjs` (Playwright Chromium, desktop 1280×720, plus an iPhone 13 emulation). Two independent visitors are used for the multiplayer checks. Screenshots are written to `tests/screenshots/`.

Re-run after the rename to 灵山寺 (same day, production bundle): 71/71.

Earlier runs: run 1 got 55/71. The 16 failures were fixed (dark interiors, collision at a collider's centre, the action bar not refreshing after a language switch, ritual timing on slow frames, plus test-side corrections). Run 2 on the dev server got 71/71.

| Check | Result |
|---|---|
| Boot: enters temple and spawns at gate  | PASS |
| Boot: connected to multiplayer server | PASS |
| Render: scene is not black at spawn (day)  | PASS |
| Render: draw calls under 1000  | PASS |
| Environment: lanterns reachable & visible  | PASS |
| Environment: incense reachable & visible  | PASS |
| Environment: bell reachable & visible  | PASS |
| Environment: pagoda reachable & visible  | PASS |
| Environment: mainHall reachable & visible  | PASS |
| Environment: guanyin reachable & visible  | PASS |
| Environment: meditation reachable & visible  | PASS |
| Environment: library reachable & visible  | PASS |
| Environment: memorial reachable & visible  | PASS |
| Environment: reflection reachable & visible  | PASS |
| Environment: quarters reachable & visible  | PASS |
| Environment: pond reachable & visible  | PASS |
| Environment: tea reachable & visible  | PASS |
| Environment: bamboo reachable & visible  | PASS |
| Environment: waterfall reachable & visible  | PASS |
| Environment: summit reachable & visible  | PASS |
| Controls: S key walks the avatar backwards  | PASS |
| Collision: cannot stand inside incense burner  | PASS |
| Controls: click-to-move walks toward clicked point  | PASS |
| Camera: V toggles first person | PASS |
| Ritual: incense offering starts with incense pose  | PASS |
| Ritual: incense completes | PASS |
| Ritual: bell ringing counts strokes  | PASS |
| Ritual: 108 prayer beads advance by tap and show bead ring  | PASS |
| Ritual: pause holds the count  | PASS |
| Ritual: resume continues | PASS |
| Ritual: stop ends activity | PASS |
| Ritual: 108 prostrations cycle stand→kneel→prostrate | PASS |
| Ritual: wooden fish keeps rhythm  | PASS |
| Ritual: candle lighting lights the altar  | PASS |
| Ritual: circumambulation walks around the pagoda  | PASS |
| Ritual: meditation timer with breathing guide  | PASS |
| Scripture: Heart Sutra reader opens with source  | PASS |
| Scripture: switch to Three Refuges | PASS |
| Ritual: drinking tea at the pavilion | PASS |
| Audio: Web Audio running with 10 independent channels  | PASS |
| Audio: chanting toggles on | PASS |
| Community: lantern offering saved and listed | PASS |
| Moderation: links/spam rejected by server  | PASS |
| Community: owner can edit own offering | PASS |
| Multiplayer: visitors see each other  | PASS |
| Multiplayer: auto-allocated to the same room | PASS |
| Multiplayer: movement is synchronised  | PASS |
| Multiplayer: others see you meditating  | PASS |
| Multiplayer: greeting bubble appears for others  | PASS |
| Multiplayer: tea gift received | PASS |
| Multiplayer: live visitor count shown  | PASS |
| Multiplayer: group meditation session broadcast | PASS |
| AI monks present and labelled separately | PASS |
| Network: reconnects and resumes the same session  | PASS |
| Moderation: report endpoint accepts reports | PASS |
| Security: cannot delete someone else’s offering | PASS |
| Community: owner can delete own offering | PASS |
| Language: zh-Hans switches UI  | PASS |
| Language: zh-Hant switches UI  | PASS |
| Language: ms switches UI  | PASS |
| Language: ko switches UI  | PASS |
| Language: ja switches UI  | PASS |
| Language: en switches UI  | PASS |
| Journal: private entry saved locally only | PASS |
| Weather & time: night rain renders | PASS |
| No JavaScript errors in visitor A | PASS |
| No JavaScript errors in visitor B | PASS |
| Mobile: touch joystick shown | PASS |
| Mobile: online and rendering | PASS |
| Mobile: joystick moves avatar  | PASS |
| No JavaScript errors on mobile | PASS |

## Load tests (`scripts/loadtest.mjs`, bots move at 10 Hz, greet and ping)

Server and load generator ran on the **same** 4-core container, so these figures are conservative.

| Bots | Rooms | RTT p50 | RTT p95 | RTT p99 | Server RSS | Downstream / client |
|---|---|---|---|---|---|---|
| 120 | 50/50/20 | ~1 ms | — | ~1 ms | 72 MB | — |
| 1,000 | 20 × 50 | 1 ms | — | 19 ms | ~105 MB | 18 KB/s (all bots moving constantly) |
| 3,000 | 60 × 50 | 1 ms | 70 ms | 104 ms | 124 MB | ~18 KB/s |
| 1,000 (after interest management) | 20 × 50 | 1 ms | 2 ms | 6 ms | 115 MB | 15 KB/s |

Interpretation: a single small node comfortably serves about 1,000 to 2,000 concurrent visitors. 10,000 and 100,000 need the multi-node design in ARCHITECTURE.md, which has **not been built or tested**.

## Performance (desktop Chromium, spawn view)

- First download: ~205 KB gzipped (three.js 143 KB + app ~61 KB). No model or texture downloads.
- About 775 draw calls and 260k triangles at spawn on high quality. Low quality reduces shadows, pixel ratio and vegetation density.

## Security checks (automated)

- In the e2e suite: links and spam rejected (422); reports accepted; deleting someone else's offering refused (403).
- Checked manually with curl against the production bundle: `/healthz` OK; CSP, HSTS, nosniff and frame-ancestors headers present.
- Not yet automated: path-traversal and oversized-frame tests (the code guards exist; tests to be added).

## Preview build

Offline solo preview (`npm run build:preview`) smoke-tested in Chromium on 2026-12-18: enters the temple, renders, no console errors. The community API is skipped in this build and offerings are saved in the browser only. Selected screenshots are in `docs/screenshots/`.
