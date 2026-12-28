# Building the apps

## The easy way: GitHub does it

Every push to `feature/unified-mobile-apps` builds both apps and tests them on simulated devices. To start one by hand: GitHub → the project → **Actions** → **Mobile apps** → **Run workflow**. (The button shows once the workflow is on the main branch.)

When it is finished, open the run and scroll to **Artifacts**:

- `android-apps`: `lingshan-android-test.apk` (can be installed on a phone to try), the store files (`.aab`, not signed yet) and their checksums
- `android-selftest`, `ios-selftest`: pictures and results from the simulated devices

An iPhone app cannot be handed out as a file. It needs the Apple account first (APP_STORE_RELEASE_GUIDE.md).

## Try it on your Android phone

1. On the phone, open the run's page in the browser, signed in to GitHub, and download `android-apps`.
2. Open the zip, tap `lingshan-android-test.apk`, and allow installing from this source when asked.
3. Before the server is updated, this app shows the full temple but says it is not connected. That is expected.

## On the Mac mini

Needs: Xcode from the App Store (26 or newer), Node 24 from nodejs.org, and for Android also Android Studio.

```bash
git clone https://github.com/dachling/the034-temple.git && cd the034-temple
git checkout feature/unified-mobile-apps
npm ci && cd mobile && npm ci
npm run sync                  # packs the website into both apps
npx cap open ios              # opens Xcode: choose your iPhone, press ▶
npx cap open android          # opens Android Studio: choose your phone, press ▶
```

In Xcode, the first time: select **App** on the left → **Signing & Capabilities** → choose your **Team**. A free Apple ID is enough to try the app on your own iPhone for a few days.

On Windows, `npm run sync` works for Android only; Apple's part ends with a "symlink" error, which is harmless.

## Settings

| Setting | Meaning |
|---|---|
| `LINGSHAN_SERVER` | Which server the app talks to. Default: the live temple. Must be https |
| `LINGSHAN_SELFTEST` | Test builds only. Never for a store |
| `BUILD_NUMBER` | Must go up with every upload to a store |
| `ANDROID_KEYSTORE`, `…_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` | The Android upload key. Kept in a password manager and in GitHub's encrypted secrets, **never in the project** |

**Icons:** `node scripts/icons.mjs path/to/logo.png` (in `mobile`) draws every size from one square picture of at least 1024 × 1024.

**App identity:** `com.the034.temple` on both platforms. It can never be changed after the first upload to a store.
