#!/bin/sh
# Daily backup of production and staging offerings and family gardens (installed in cron by setup-server.sh).
set -eu
DIR=$(cd "$(dirname "$0")" && pwd)
DEST=/opt/the034-backups; mkdir -p "$DEST"
umask 077 # family gardens hold private memories: only root may read the copies
cd "$DIR"
docker compose cp temple:/data/store.json "$DEST/store-$(date +%F).json" 2>/dev/null || true
docker compose cp temple-staging:/data/store.json "$DEST/staging-$(date +%F).json" 2>/dev/null || true
# family.json is not there until the first family garden is made
docker compose cp temple:/data/family.json "$DEST/family-$(date +%F).json" 2>/dev/null || true
docker compose cp temple-staging:/data/family.json "$DEST/staging-family-$(date +%F).json" 2>/dev/null || true
# the visitors' synced progress: one small file each, not there until the first visitor turns it on
for s in temple:profiles temple-staging:staging-profiles; do
  if docker compose cp "${s%%:*}:/data/profiles" "$DEST/.profiles" 2>/dev/null; then tar -czf "$DEST/${s##*:}-$(date +%F).tar.gz" -C "$DEST/.profiles" . ; fi
  rm -rf "$DEST/.profiles"
done
chmod 600 "$DEST"/*family-*.json 2>/dev/null || true
find "$DEST" \( -name '*.json' -o -name '*profiles-*.tar.gz' \) -mtime +30 -delete
