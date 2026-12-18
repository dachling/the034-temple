# Known Issues & Limitations

| ID | Severity | Issue | Plan |
|---|---|---|---|
| KI-1 | High (launch) | Not deployed. Hosting is bought (Hostinger KVM 2); still needs GitHub connected, the server IPv4, and the GoDaddy records | See NEXT_ACTIONS.md |
| KI-2 | — | ~~No path-finding~~: **fixed 2026-12-18** (grid A* with path smoothing, 5–32 ms per route) | — |
| KI-3 | Medium | Chanting is a synthesised evocation, not real human chanting | License CC BY/CC0 recordings or commission them |
| KI-4 | Medium | Scripture renderings (EN/BM), the loving-kindness text and UI translations have not yet had expert or native review | Engage reviewers before public launch |
| KI-5 | Medium | One server node only. Verified 1,000 concurrent (p99 19 ms). 3,000 works but p99 is 104 ms. 10k/100k need the sharded design | Build Redis room directory plus multi-node |
| KI-6 | Low | Offerings store is a JSON file (fine for tens of thousands of items) | Migrate to PostgreSQL |
| KI-7 | Low | No admin web UI; moderation is via API with curl | Simple admin page |
| KI-8 | Low | Statues are stylised procedural models, less detailed than the reference's scanned statues | Commission or licence glTF models |
| KI-9 | Low | Hall interiors are lit by one moving light; it is dimmer at the far corners | Baked lightmaps |
| KI-10 | Low | No shareable image card for tea/coffee gifts; no "show location" for an offering | Phase 5 |
| KI-11 | Low | Audio stops when the tab is in the background (browser policy); no background-playback option | Media Session API |
| KI-12 | Info | The offline preview build has no multiplayer and saves offerings to the browser only | By design |
| KI-13 | Info | Load tests ran with the generator on the same 4-core machine, so real capacity is likely higher | Re-test from a separate machine after deployment |
| KI-14 | Info | No formal privacy policy or terms page | Draft for owner review |
