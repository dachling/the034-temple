# Next Actions

## Status (2026-12-19)

- Live at https://www.the034.com (staging: https://staging.the034.com). Hosting, DNS and GitHub are done.
- v1.1 added fortune sticks, temple passport, feeding the koi together and Ask a monk.
- **Updating the site**: push to `main`. CI tests it; the server deploys it within ~5 minutes of CI passing (`deploy/auto-update.sh`, log `/var/log/the034-update.log`).

## Engineering, in priority order

1. Re-run load tests from a machine outside the server (KI-13).
2. ~~Path-finding~~: done.
3. Licensed real chanting recordings (KI-3) and expert review of texts (KI-4).
4. Shareable tea/coffee gratitude card, "show location" for offerings, background audio (KI-10, KI-11).
5. PostgreSQL store and admin moderation page (KI-6, KI-7).
6. Multi-node scaling with Redis and interest management, then a 10k load test (KI-5).
7. Privacy policy and terms (KI-14).
8. Phase 7: AI guide, family rooms, festivals, reminders.
