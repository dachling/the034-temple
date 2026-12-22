# Known Issues & Limitations

| ID | Severity | Issue | Plan |
|---|---|---|---|
| KI-1 | — | ~~Not deployed~~: **live 2026-12-19** at https://www.the034.com and https://staging.the034.com (Hostinger KVM 2, 187.52.115.127; GoDaddy A/AAAA records). Auto-deploys from `main` after CI passes | — |
| KI-15 | Info | Fortune verses, monk answers and passport labels (v1.1) need native-speaker review like KI-4 | Include in the KI-4 review |
| KI-16 | Info | Vite's native bundler (rolldown) is blocked by Windows Application Control on the owner's PC, so local builds there need a workaround; CI and the server build normally | Build in CI / on the server |
| KI-2 | — | ~~No path-finding~~: **fixed 2026-12-18** (grid A* with path smoothing, 5–32 ms per route) | — |
| KI-3 | Medium | Chanting is a synthesised evocation, not real human chanting | License CC BY/CC0 recordings or commission them |
| KI-4 | Medium | Scripture renderings (EN/BM), the loving-kindness text and UI translations have not yet had expert or native review | Engage reviewers before public launch |
| KI-5 | Medium | One server node only. Verified 1,000 concurrent (p99 19 ms). 3,000 works but p99 is 104 ms. 10k/100k need the sharded design | Build Redis room directory plus multi-node |
| KI-6 | Low | Offerings store is a JSON file (fine for tens of thousands of items) | Migrate to PostgreSQL |
| KI-7 | Low | No admin web UI; moderation is via API with curl | Simple admin page |
| KI-8 | Low | Statues are stylised procedural models, less detailed than the reference's scanned statues | Commission or licence glTF models |
| KI-9 | Low | ~~Hall interiors are lit by one moving light; dimmer at the far corners~~: **improved 2026-12-21 (Phase 2)**: each hall has its own light colour/strength/reach, the light leans towards the shrine, and an even indoor fill lights the corners. Still one point light and no baked lighting | Baked lightmaps if ever needed |
| KI-10 | — | ~~No shareable card / show location~~: **fixed in v1.2** (keepsake cards, 📍 show location) | — |
| KI-11 | Low | Background sound is now an opt-in setting (v1.2). iOS Safari may still pause it when the phone locks; untested on a real iPhone | Test on devices |
| KI-12 | Info | The offline preview build has no multiplayer and saves offerings to the browser only | By design |
| KI-13 | Info | Load tests ran with the generator on the same 4-core machine, so real capacity is likely higher | Re-test from a separate machine after deployment |
| KI-17 | — | ~~Visitor stuck on "Preparing the temple grounds…" when WebGL fails~~: **fixed 2026-12-20** (46cbde0). Cause: `new App()` had no error handling. Now a translated message, light-graphics retry, no-3D link and no auto-enter loop | — |
| KI-18 | Low | The Great Compassion Hall ceiling is 6.35 m, so the Guanyin statue is capped at that height (scale 0.9). A grander statue needs a taller hall interior, and a taller roof means re-checking the dragon's flight clearance. Phase 2 left this hall's height unchanged; the new 大雄宝殿 behind it is the tall hall (ceiling 7.2 m), and the dragon's waypoint behind it was raised to 20.5 m (min. clearance 3.4 m over its roof) | Raise the hall only if the Guanyin is enlarged; re-run the clearance check |
| KI-19 | — | ~~No loading progress bar, and graphics quality is not picked from a device probe~~: **fixed 2026-12-21** (36729e9, live) | — |
| KI-20 | Low | Inside the 大悲殿, a small light-grey horizontal dash (~25 px) drifts sideways at the same screen height, upper part of the view (seen in the owner's screenshot and locally, 2026-12-21). Not yet traced: hiding scene parts one at a time and raycasting both failed to isolate it from the halo detail. The long white vertical line seen alongside it was a separate bug and is fixed (dragon mane instance overflow) . 2026-12-22: clouds ruled out (frame-to-frame changes in the hall view were the same with clouds hidden); a ray test of every animal path was inconclusive (perched and tree-sheltered animals also count as "under cover") | Trace with a frame-by-frame capture from the owner's exact viewpoint; next suspects: a flying animal's far silhouette inside the hall volume, the dragon's whiskers |
| KI-14 | Info | Privacy notice drafted (/privacy.html, v1.2) but contact details are placeholders [ ]; no terms page | Owner to complete and review |
| KI-21 | — | ~~The 南无阿弥陀佛 inscription on the hidden carved rock was drawn with the visitor's own Chinese font (canvas text), so a device without one showed empty boxes~~: **fixed 2026-12-22 (branch `phase1-no3d-a11y`)**. The six characters are baked once into `public/tex/namo-amituofo.png` (96×384 px, 13 KB, drawn in Noto Serif SC, SIL OFL 1.1) and loaded as the texture; until it loads the face shows plain stone. e2e: "KI-21" check | — |
