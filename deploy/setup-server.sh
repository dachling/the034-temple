#!/usr/bin/env bash
# One-time (and re-runnable) setup for a fresh Ubuntu 24.04 VPS, run as root.
#   bash setup-server.sh <git-repo-url> [branch]
# Re-running it updates the code and restarts the services (data is kept).
set -euo pipefail
REPO=${1:?usage: setup-server.sh <git-repo-url> [branch]}
BRANCH=${2:-main}
APP=/opt/the034

echo "== Packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q ca-certificates curl git ufw openssl
if ! command -v docker >/dev/null; then curl -fsSL https://get.docker.com | sh; fi
systemctl enable --now docker

echo "== Firewall (SSH, HTTP, HTTPS only)"
ufw allow OpenSSH >/dev/null
ufw allow 80/tcp >/dev/null
ufw allow 443/tcp >/dev/null
ufw allow 443/udp >/dev/null
ufw --force enable >/dev/null

echo "== Code"
if [ -d "$APP/.git" ]; then
  git -C "$APP" fetch -q origin "$BRANCH" && git -C "$APP" checkout -q "$BRANCH" && git -C "$APP" reset -q --hard "origin/$BRANCH"
else
  git clone -q -b "$BRANCH" "$REPO" "$APP"
fi

echo "== Secrets"
cd "$APP/deploy"
if [ ! -f .env ]; then
  umask 077; echo "ADMIN_TOKEN=$(openssl rand -hex 24)" > .env
fi

echo "== Build and start"
docker compose up -d --build
docker image prune -f >/dev/null

echo "== Daily backup at 03:17, auto-update check every 5 minutes"
chmod +x "$APP/deploy/backup.sh" "$APP/deploy/auto-update.sh"
( crontab -l 2>/dev/null | grep -v the034 || true
  echo "17 3 * * * bash $APP/deploy/backup.sh # the034"
  echo "*/5 * * * * bash $APP/deploy/auto-update.sh $BRANCH >> /var/log/the034-update.log 2>&1 # the034-auto"
) | crontab -

sleep 5
docker compose ps
IP4=$(hostname -I | awk "{print \$1}")
echo
echo "Done. Server IPv4: $IP4"
echo "Point GoDaddy A records @, www and staging to $IP4 (see docs/DEPLOYMENT_GUIDE.md)."
echo "Admin token is stored in $APP/deploy/.env (keep it private)."
