# Owner's manual

Plain words, for the owner. No coding needed. Last updated 28 December 2026 (Malaysia time).

## What you have

One temple, one world, three entrances: the website, the iPhone and iPad app, and the Android app. All three show the same 3D temple and use the same server. A person on an iPhone and a person on the website stand in the same courtyard and see each other.

| Part | Where it lives | Who pays / how much |
|---|---|---|
| Website and server | Your Hostinger server | Your existing Hostinger plan. The apps add no second server |
| All the code | GitHub, `the034-temple` | Free |
| The apps | Inside the same GitHub project, folder `mobile` | Free to build. Store accounts cost money, see APP_STORE_RELEASE_GUIDE.md |

Nothing here needs Claude to be running. The website, the server and the installed apps work by themselves.

## What visitors can now do

- Choose how they see the temple with the 🎥 button: first person, third person, wide view or bird's-eye view, with sliders for distance, field of view and sensitivity. The choice is remembered on that device. "Clean view" hides the buttons; ☰ brings them back. (Not live until the camera branch is approved.)

- **Link their devices.** In the temple: ⋯ More → 🔗 My devices → Save and Sync My Progress. The garden, companion, passport, practice days and saved wisdom then follow them to every device they link.
- **Move to another device.** On the new device, press *Restore My Existing Temple* on the first screen and type the 8-character code shown on the old one.
- **Stay private.** Without that choice nothing is uploaded, exactly as before. The journal, letters to oneself and photo album are never uploaded, even with syncing on.
- **Delete everything.** My devices → Stop or delete.

There are no passwords. Each visitor holds a secret key on their device. **If someone loses every device and never wrote down the recovery key, nobody can recover their garden, including you.** Please never promise otherwise.

## What to do when…

| Situation | Do this |
|---|---|
| Someone posts something bad | It can be reported from inside the temple. Moderation is described in DEPLOYMENT_GUIDE.md |
| A visitor asks you to delete their data | Tell them: ⋯ More → My devices → Stop or delete → Delete everything on the server. Only their own device can prove who they are |
| The website is down | TROUBLESHOOTING.md |
| You want to undo a release | DATA_BACKUP_AND_RESTORE.md, "Go back to an earlier version" |
| You want the apps in the stores | APP_STORE_RELEASE_GUIDE.md, step by step |

## Things to know before you approve the release

1. The live website does **not** have any of this yet. It is on a separate branch, `feature/unified-mobile-apps`, waiting for your word.
2. The website must be updated **before** the apps are given to anybody: today's live server does not yet let the apps in.
3. The apps carry temporary icons that say TEST until the approved golden lotus picture is supplied.
4. Old apps stay on people's phones for years. After release, changes to the server must keep working with them.
