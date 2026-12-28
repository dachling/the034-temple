# Handover: iPhone, iPad and Android apps

For the next session or person. Read OWNER_MANUAL.md for the plain view and SYSTEM_ARCHITECTURE.md for how it works.

**State on 28 December 2026.** Branch `feature/unified-mobile-apps`. Nothing merged, nothing deployed, nothing submitted, nothing paid. Live site unchanged at `5f27d46`.

## Decisions

| Decision | Why |
|---|---|
| Capacitor around the same code, in `mobile/` | One world, one repository. The site stays on Node 22; the app tools need Node 24 |
| Syncing is off until asked for | Existing promise: things stay on the device |
| Link by one-time code and recovery key, no accounts | Guests stay guests; no emails or passwords held |
| Visible name is Lingshan Temple 灵山寺, not THE034 | Owner's decision of 2026-12-20. The app brief also mentions THE034 branding: **owner to confirm** |
| App identity `com.the034.temple` | Cannot be changed after the first store upload |
| Deleting the app on an iPhone ends that identity on that phone | Matches what people expect; the recovery key brings it back |

## Next, in this order

1. Owner approves; merge the pull request. **This deploys to the live site.** Watch it, then check next morning that backups include `profiles-…` once somebody syncs.
2. Try the Android test app on a real phone; run the iPhone app from the Mac mini. Work through the list in MOBILE_QA_REPORT.md.
3. Owner supplies the lotus logo: `node mobile/scripts/icons.mjs logo.png`.
4. Owner opens the store accounts (APP_STORE_RELEASE_GUIDE.md).
5. Signing, TestFlight, internal testing, then submission on the owner's word.

## Known limits

- The 2D tour does not sync by itself; it goes up when the 3D temple is next opened.
- Reminders come from the phone. There are no pushed messages ("somebody lit a lamp for you"): that needs Apple and Google services and a new privacy decision.
- Backups are on the same server as the data.
- Privacy page: contact email and operator name are still blank, and it is marked as a draft for the owner's review.
- The family group-meditation test failed once in a full run on a PC and passed on GitHub (MOBILE_QA_REPORT.md).
- Earlier commits in this public repository carry the owner's email address as author. Commits on this branch do not.
