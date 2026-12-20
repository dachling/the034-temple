# Next Actions: execution handover

This file is the handover for the next session (the brief's NEXT_EXECUTION_HANDOVER).
Read it with FEATURE_INVENTORY.md (what exists and how it is proven) and
KNOWN_ISSUES.md.

## State at 2026-12-20 (Malaysia time)

- Live at https://www.the034.com (staging: https://staging.the034.com).
- **To update the site**: push to `main`. CI runs the 115-check e2e suite (~20–27 min on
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

## Backlog, in priority order (brief §39: entry reliability and controls first)

**Phase 1: core visitor experience**
1. Loading progress bar plus an automatic graphics choice from a quick capability probe (EN-05, EN-06).
2. A real-device pass on an ordinary Android phone and an iPhone: controls, readability, frame rate (PL-03).
3. First-60-seconds orientation: an optional 3-step "how to walk / where to go / what to tap" card (EN-08).
4. Accessibility audit of the entry card and HUD: font size, contrast, keyboard, reduced motion (PL-07).
5. Reproduce EN-04 (context loss) in a test.

**Phase 2: visual transformation**: 大雄宝殿 Main Buddha Hall; hall-specific interiors and lighting (KI-9); roof and dougong detail.

**Phase 3: animal kingdom**: cats and puppies with personalities and petting/feeding, then the wider 108-animal population with LOD and culling.

**Phase 4 onwards**: weather/season polish, hidden locations, 小莲 Little Lotus guide, Explorer's Journal, family rooms, festivals.

## Blockers needing the owner

- Bing Webmaster Tools: owner signs in (Google account) in Chrome.
- Privacy notice contact details (KI-14).
- Native-speaker / expert review of texts (KI-4, KI-15).
- Licensed chanting recordings (KI-3): needs a budget decision.
- Real-device testing needs the owner's phone, or a paid device cloud.
