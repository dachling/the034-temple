#!/bin/sh
# Daily backup of production and staging offerings (installed in cron by setup-server.sh).
set -eu
DIR=$(cd "$(dirname "$0")" && pwd)
DEST=/opt/the034-backups; mkdir -p "$DEST"
cd "$DIR"
docker compose cp temple:/data/store.json "$DEST/store-$(date +%F).json" 2>/dev/null || true
docker compose cp temple-staging:/data/store.json "$DEST/staging-$(date +%F).json" 2>/dev/null || true
find "$DEST" -name '*.json' -mtime +30 -delete
