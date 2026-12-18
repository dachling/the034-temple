#!/bin/sh
# Daily backup of the offerings store (add to cron: 17 3 * * * /opt/the034/deploy/backup.sh)
set -eu
DEST=/opt/the034/backups; mkdir -p "$DEST"
docker compose -f /opt/the034/deploy/docker-compose.yml cp temple:/data/store.json "$DEST/store-$(date +%F).json"
find "$DEST" -name 'store-*.json' -mtime +30 -delete
