# Audit before the apps (28 December 2026)

Baseline: commit `5f27d4607f16cbfb3a1b714427485dfaabdbdfd1`, the version live on that day. "Changed" means on the branch `feature/unified-mobile-apps`.

| Feature | Source code | What it does | On a phone before | Where it is stored | Changed |
|---|---|---|---|---|---|
| 3D temple, 34 places | `src/engine`, `src/temples/the034` | WebGL 2 world | Worked | None | Nothing in the world itself |
| Joystick, camera, pinch | `src/app/main.ts`, `src/engine/controls.ts` | Walking and looking | Worked | None | Round thumb button added |
| Top bar | `src/ui/style.css` | Room, language, tools | Two halves overlapped by about 120 px on an iPhone-size screen | None | Fixed |
| Arrival screen | `src/app/home/arrival.ts` | Four ways in | "Find Some Peace" and "Change name" were invisible to returning phone visitors | Name on the device | Fixed. Restore and Continue added |
| Garden | `src/app/garden.ts`, `home/garden.ts` | Plant and spiritual garden | Worked, one device only | Device | Can sync |
| Companion | `src/app/companion.ts` | Animal friend | Worked, one device only | Device | Can sync |
| Passport, 64 seals | `src/app/main.ts` | Seals and verses | Worked, one device only | Device | Can sync |
| Journey, wisdom, pilgrimage, wonders | `src/app/home`, `src/app/wonders.ts` | Days, sayings, finds | Worked, one device only | Device | Can sync |
| Journal, letters, album | `src/app/home` | Private writing and pictures | Worked | Device | **Never synced, on purpose** |
| Other visitors, rooms | `src/engine/net.ts`, `server/index.ts` | Live presence | A dead connection could go unnoticed | Server memory | Notices, says so, reconnects. Lets the apps in |
| Offerings | `src/app/community.ts` | Public wishes | Worked | Server `store.json` | Follow a linked visitor |
| Family gardens | `src/app/home/family.ts`, `server/family.ts` | Private family place | Worked | Server `family.json` | Follow a linked visitor. Rules unchanged |
| Report, mute, block | `src/app/rooms.ts` | Safety | Worked | Report on server, rest on device | Unchanged |
| Graphics settings | `src/engine/quality.ts` | Three levels | Worked | Device | Automatic, Ultra, High, Balanced, Battery Saver |
| Illustrated 2D tour | `src/tour` | Without 3D | Worked | Shares the passport | Packed into the apps |
| Support button | `src/temples/the034/support.ts` | Free thank-you scenes, payments off | Worked | None | Payments still off, and impossible inside the apps |
| Six languages | `src/temples/the034` | | Worked | Device | Every new text in all six |
