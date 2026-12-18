# Next Actions

## Waiting on the owner (blocking launch)

1. **Approve hosting**: one small VPS (2 vCPU / 2–4 GB, Singapore). Estimated RM 20–45/month; live prices to be checked before purchase.
2. **DNS access** for the034.com: tell us the registrar or DNS host. Only `@`, `www` and `staging` A/AAAA records change; email records are preserved.
3. **GitHub**: connect GitHub to Claude, or name a repository (a new private repo is recommended), so the code can be pushed and CI enabled.
4. **Name**: confirm "Cloud Lotus Temple 云莲寺" or give the preferred name.

## Engineering, in priority order

1. Deploy staging, then production, once items 1–3 are done; re-run e2e and load tests from outside.
2. Path-finding for click-to-move (KI-2).
3. Licensed real chanting recordings (KI-3) and expert review of texts (KI-4).
4. Shareable tea/coffee gratitude card, "show location" for offerings, background audio (KI-10, KI-11).
5. PostgreSQL store and admin moderation page (KI-6, KI-7).
6. Multi-node scaling with Redis and interest management, then a 10k load test (KI-5).
7. Privacy policy and terms (KI-14).
8. Phase 7: AI guide, family rooms, festivals, reminders.
