# Backup, restore and going back

## What is backed up

`deploy/backup.sh` runs daily on the server and keeps 30 days in `/opt/the034-backups`:

| Copy | What it is |
|---|---|
| `store-DATE.json` | Offerings |
| `family-DATE.json` | Family gardens and memories |
| `profiles-DATE.tar.gz` | Synced progress (new; starts once this branch is live) |
| `staging-…` | The same three for the test site |

**Still open:** these copies are on the *same* server as the originals. Hostinger's own weekly backup is the only copy elsewhere. If that worries you, ask for a second copy on another machine.

**To confirm:** the new backup lines have been checked for correct writing but have not run on the server. After the release, look in the backup folder the next day for `profiles-…` (it appears only after the first visitor turns syncing on).

## Restore (somebody who can sign in to the server)

1. Stop the temple: `docker compose stop temple`
2. Put the copy back, for example: `docker compose cp /opt/the034-backups/store-DATE.json temple:/data/store.json`
   For synced progress: unpack `profiles-DATE.tar.gz` into an empty folder, then `docker compose cp FOLDER/. temple:/data/profiles`
3. Start it: `docker compose start temple`, then open the website and check the offerings board.

Visitors' devices keep their own records. After an older copy is restored, each device merges its newer progress back in by itself.

## Go back to an earlier version

The website before any app work is commit **`5f27d4607f16cbfb3a1b714427485dfaabdbdfd1`** (27 December 2026).

To undo the release: on GitHub, open the merged pull request and press **Revert**, then merge the new pull request it makes. The server picks it up within minutes, after the tests pass. Offerings and family gardens are untouched, because this work did not change their format. Synced copies stay on the disk unused, and every device still has its own progress. Apps already installed would lose the live connection until the server is updated again, and would keep working alone.
