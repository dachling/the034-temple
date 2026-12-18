# Project Master Plan: the034.com Online Temple

## Vision

A calm, beautiful, original online Buddhist temple at **www.the034.com**. Anyone, on any device, can enter anonymously, walk a living temple, practise respectful rituals with other visitors in real time, and leave offerings, all in six languages. It is built on a reusable engine so further temples can be added.

## Principles

1. Original and licensed only: no copied code, assets, branding or data.
2. Respectful and non-sectarian: no promises of supernatural, medical or financial outcomes.
3. Runs on mid-range phones over 4G (first load ~205 KB gzipped, low-quality mode by default on touch devices).
4. Low running cost: one small server until traffic justifies more.
5. "Done" means verified in the running app (see TEST_RESULTS.md).

## Phases

| Phase | Scope | Status |
|---|---|---|
| 0. Research | Reference investigation, parity matrix, architecture | ✅ Complete |
| 1. Core world | 17 areas, environment, avatars, controls, audio, 6 languages | ✅ Complete (verified) |
| 2. Rituals & community | All rituals, offerings, journal, moderation | ✅ Complete (verified) |
| 3. Multiplayer | Rooms of 50, resume, group sessions, AI residents | ✅ Single node verified to 1,000 visitors (3,000 tested) |
| 4. Deployment | Docker, Caddy HTTPS, CI, backups, staging/production | 🟡 Packaged; **blocked on owner** (hosting approval, DNS, GitHub) |
| 5. Parity gaps | Path-finding, shareable coffee card, offering locations, background audio, licensed chanting | ⬜ Next |
| 6. Scale | Postgres, Redis room directory, multi-node, multi-region, interest management | ⬜ Designed |
| 7. Advanced | AI guide, family rooms, festivals, reminders, pilgrimages, live events, multi-temple admin | ⬜ Later |

## Overall completion estimate

| Area | Weight | Done |
|---|---|---|
| 3D world & environment | 20% | 90% |
| Avatars & controls | 10% | 85% |
| Rituals & scriptures | 15% | 90% |
| Audio | 5% | 75% (synthesised; no licensed recordings yet) |
| Multiplayer | 15% | 70% (single node; 10k/100k not built) |
| Community & moderation | 10% | 85% (no admin web UI) |
| Languages | 5% | 90% (native review pending) |
| Deployment & ops | 10% | 35% (packaged, not live) |
| Parity gaps & advanced | 10% | 10% |
| **Weighted total** | | **≈ 76%** of the full brief |

Against **reference-site parity only**: about 23 of 30 features are matched or exceeded. See FEATURE_PARITY_MATRIX.md.

## Owner decisions needed

1. **Hosting spend**: AWS Lightsail Singapore $12/month (about RM 49–55 including possible service tax). The earlier RM 20–45 estimate was too low for Singapore.
2. **DNS**: the034.com is at GoDaddy. After hosting is approved, the owner (or a delegate) edits `@` and adds `staging` per DEPLOYMENT_GUIDE.md. Email records stay as they are.
3. **GitHub**: connect a GitHub account or name a repository so the code can be pushed and CI can run.
4. ~~Branding~~: confirmed as **灵山寺 Lingshan Temple** (2026-12-18).
5. **Donations**: whether to accept them (payment provider, legal entity, receipts). Not started.
