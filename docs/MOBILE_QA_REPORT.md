# Test report: apps and shared progress

28 December 2026, Malaysia time. **No real iPhone, iPad or Android phone has been used yet.** Everything below ran by itself, on this project's PC or on GitHub's machines.

## Results

| Test | Where | Kind | Result |
|---|---|---|---|
| Existing suite, live version unchanged | Windows PC, Chromium | Automated | 445 of 446 |
| Existing suite, new version | Same | Automated | 444 of 446, see below |
| Existing suite and three-device test, new version (commit `612acc3`) | GitHub, Linux, Chromium | Automated | **All passed** |
| Merging and server permissions (`test:sync`) | Same | Automated | 19 of 19 |
| App links, packing, secrets, no payments (`test:mobile`) | Same | Automated | 6 of 6 |
| One visitor on three devices (`test:devices`) | Same; three separate browsers, two with phone screens | Automated, **imitated** phones | 37 of 37 |
| The real app on iPhone | Apple simulator | **Simulator** | 24 of 24 |
| The real app on iPad | Apple simulator | **Simulator** | 24 of 24 on one run; on the next it went silent after 13 passes, see below |
| The real app on Android 16 | Google emulator | **Emulator** | 24 of 24 (22 of 24 on the first run: the test asked for the key before it had loaded) |
| Real phones and tablets | | Physical | **Not done** |

**The failures.** Live version: "Little sprites" (passed on GitHub for the same commit). New version: (1) the hidden thumb button had no name for screen readers, my fault, now fixed; (2) two family members meditating together, one was chanting instead. The second passed twice when run alone and passed on GitHub. It is treated as intermittent, and its cause has not been found.

**The iPad run that went silent.** The build machine's own message suggests that the simulated iPad had shut down. That is likely but not proven. The test now records whether the app or the simulator stopped.

## Your acceptance tests

| Test | Result | How |
|---|---|---|
| Garden: planted on the web, watered on iPhone, then Android, then seen on the web | Passed | Same plant, three days of care |
| Companion: same friend everywhere, no second adoption | Passed | |
| Passport: 5 from the web + 2 from the iPhone = 7, none twice | Passed | A repeated practice gave no second seal |
| A change made without a connection | Passed | Shown as not yet saved, went up once later |
| Private journal stays on the device | Passed | Watched what was sent, and the server refuses it |
| Family garden with three visitors and permissions | Passed in browsers | Existing family tests. **Not yet with three real apps** |

## What the self-test does inside the app

Starts, checks the secure key, opens the full 3D temple, connects, walks with the joystick and checks that letting go stops at once, turns the camera, uses the thumb button to ring the bell, saves the garden, visits three places and checks the picture is not black, is closed and opened again as the same visitor, survives losing its graphics memory, opens the 2D tour.

Speed on a simulator says nothing about a phone.

## Still to test on real devices

- [ ] Speed and warmth: 10 minutes on a flagship (goal about 60) and a mid-range phone (at least 30)
- [ ] Sound, with the silent switch on and off, and after a phone call
- [ ] Vibration, share sheet, saving a photo, both reminders
- [ ] Joystick and swipe-from-edge gestures; the notch; portrait and sideways
- [ ] Pinch zoom with two real fingers
- [ ] Aeroplane mode in the middle of a visit; Wi-Fi to mobile data
- [ ] Three family members on three kinds of device
- [ ] Updating over an older version keeps everything
- [ ] A native speaker reads the new texts in each language
