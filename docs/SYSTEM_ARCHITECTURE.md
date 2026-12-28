# System architecture: one temple, three entrances

ARCHITECTURE.md describes the temple engine itself. This page describes how the website and the apps share it.

```
 Website (browser) ─┐
 iPhone / iPad app ─┼── https + wss ──► one Node server (Hostinger, Docker, Caddy)
 Android app ───────┘                     ├─ store.json      offerings
                                          ├─ family.json     family gardens
                                          └─ profiles/       synced progress, one file per visitor who asked for it
```

## Decision: Capacitor, not a rewrite (2026-12-28)

The world is Three.js on WebGL 2, about 5 MB with everything. Capacitor packs those same files inside a native app and runs them in the phone's own web engine. A Unity or Flutter rewrite would mean a second temple to maintain and would break "one world". No evidence so far calls for one. What would change this: real mid-range phones staying under 30 frames per second on the Battery Saver setting.

The apps are not a browser pointed at the website. The pages, 3D world, pictures and tour are inside the app and open without a connection; only live things come from the server.

## Where each thing is

| Concern | File |
|---|---|
| Is this a browser or an app, and where is the server | `src/platform.ts` |
| The apps' start-up: key, vibration, sharing, reminders, links | `mobile/src/native.ts`, `mobile/src/links.ts` |
| Packing the website into the apps | `mobile/scripts/build-www.mjs` |
| Secure key storage | `VaultPlugin` in `mobile/ios/App/App/CapacitorView.swift` and `mobile/android/.../VaultPlugin.java` |
| Sync rules (pure, tested) | `src/sync/merge.ts` |
| Sync on the device / on the server | `src/sync/sync.ts` / `server/sync.ts` |
| "My devices", restore screen | `src/app/home/devices.ts` |
| Reminders, connection notice, view without buttons | `src/app/home/phone.ts` |
| Remembering the last place, adaptive sharpness | `src/app/handheld.ts` |

## Identity

Each visitor has a random owner key. The server only ever stores one-way hashes of it: one for offerings, one for the public visitor ID, one for families, one for sync. In a browser the key is in `localStorage`; in the apps it is in the Keychain or Keystore. A nickname proves nothing.

Linking a device passes the key through a one-time code: 8 characters, 10 minutes, one use, held in memory only, with guessing limited per address.

## Sync

Off until asked for. Eleven records are allowed (`SYNC_KEYS`), the same list on both sides. The journal, letters, album, settings and blocked visitors are not on it, and the server refuses anything that is not.

Each save names the version it started from. If another device saved in between, the server answers "409", the device merges and tries again. Merging compares three copies (last agreed, mine, theirs), so a day watered on each of two offline phones counts as two days, and doing the merge twice changes nothing.

Known limit: the illustrated 2D tour does not sync by itself. What is done there goes up the next time the 3D temple is opened on that device.

## Rules for later changes

- Never remove or rename something the server accepts while old apps may still send it.
- A new record to sync goes in `SYNC_KEYS` **and** `SYNC_RECORDS`, needs a merge rule, and needs the privacy page changed. A test compares the two lists.
- Payment words can never appear in the apps (`src/temples/the034/support.ts`, tested).
