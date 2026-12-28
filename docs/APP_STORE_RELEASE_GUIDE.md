# Putting the apps in the stores

Rules and fees checked on 28 December 2026 at the sources listed at the end. Nothing here has been paid, registered or submitted.

## Decide first: whose name will be shown

Both stores show the account holder's **legal name** to the public.

- **Apple:** a personal account shows your personal legal name as the seller. A company account shows the company's. Apple treats a sole proprietorship as a person, and does not accept trade names or branches.
- **Google:** a company account shows the legal name, D-U-N-S number, address, developer email and phone number.

To keep your own name off the stores, enrol as a **registered company (Sdn. Bhd.)** and give it a business address, phone and email you are content to publish.

## Costs

| Item | Cost | How often |
|---|---|---|
| Apple Developer Program | USD 99 | Every year |
| Google Play developer account | USD 25 | Once |
| D-U-N-S number | Free from Dun & Bradstreet. Ignore services that charge for it | Once |
| Server, GitHub, building | No new cost | |

In ringgit the amount depends on the day's rate and your card's charges. If the Apple membership lapses, the app leaves the store.

## Steps

**1. D-U-N-S number** (only for a company). *Why:* both stores use it to check that the company exists. *Where:* developer.apple.com/help/account/membership/D-U-N-S. *Cost:* free. *After:* a nine-digit number; Google says to allow 30 days or more. The name and address must match SSM exactly.

**2. Apple account.** *Why:* without it no iPhone app can be tested by others or published. *Where:* developer.apple.com/programs/enroll → **Start your enrollment** → **Company / Organization**. *Cost:* USD 99 a year. *After:* Apple checks the company and may telephone you.

**3. Google account.** *Where:* play.google.com/console → **Create account** → **Organization**. *Cost:* USD 25 once. *After:* identity checks. With a new **personal** account instead, Google first wants a closed test with at least 12 people for 14 days in a row.

**4. Say yes to the server update.** The pull request is merged; the website, server and backups are checked. Only then can the apps connect.

**5. Test on real devices.** iPhone through TestFlight, Android through "Internal testing". Use the list in MOBILE_QA_REPORT.md.

**6. Links that open the app.** Set two values on the server: `APPLE_TEAM_ID` (Apple → Membership) and `ANDROID_CERT_SHA256` (Play Console → App integrity → App signing). In Xcode add **Associated Domains** `applinks:www.the034.com`. They are not secret.

**7. Fill in the listings** from `mobile/store/LISTING.md`, upload, and press Submit. **This last press is yours.**

## Rules that matter for this app

| Rule | Where we stand |
|---|---|
| More than a repackaged website (Apple 4.2) | The world is packed in the app and works offline; joystick, thumb button, vibration, reminders, sharing, secure key. This is still the likeliest objection; the reviewer notes answer it |
| Visitors' posts: filter, report, block (Apple 1.2, Google UGC) | Word filter, report button, mute and block exist. **Open:** somebody must answer reports promptly, and a contact address must be published |
| Deleting an account and its data, in the app and on the web | My devices → Delete everything, in the apps and on the website. The visitor needs their own device or recovery key |
| Built with iOS 26 SDK or newer; Android target 36 or newer | Target 37 on Android. Xcode version: see the build log |
| Android developer verification | From September 2026 in some countries, elsewhere from 2027. Done as part of the Play account |
| No payments | Payment words cannot appear in the apps, even if payments are switched on for the website |

## Only you can supply

- [ ] The approved golden lotus on purple, square, at least 1024 × 1024, and which purple if there are several
- [ ] The company to publish under
- [ ] A public contact email, and the operator's name for the privacy page (both still say `[ ]`)
- [ ] The two accounts and payments
- [ ] Your approval to merge, and later to submit

## Sources

[Apple enrolment](https://developer.apple.com/help/account/membership/program-enrollment) · [Apple D-U-N-S](https://developer.apple.com/help/account/membership/D-U-N-S/) · [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) · [Apple account deletion](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/) · [Apple SDK minimum](https://developer.apple.com/news/?id=ueeok6yw) · [Google fee](https://support.google.com/android-developer-console/answer/16604405) · [Google account information shown](https://support.google.com/googleplay/android-developer/answer/13628312) · [Google 12 testers](https://support.google.com/googleplay/android-developer/answer/14151465) · [Google target level](https://support.google.com/googleplay/android-developer/answer/11926878) · [Google user content](https://support.google.com/googleplay/android-developer/answer/9876937) · [Google account deletion](https://support.google.com/googleplay/android-developer/answer/13327111) · [Android developer verification](https://developer.android.com/developer-verification/guides)
