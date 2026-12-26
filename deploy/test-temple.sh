#!/usr/bin/env bash
# The private test temple: run by cron every 5 minutes (installed by setup-server.sh).
# Puts the newest commit of the `test` branch on https://test.the034.com. It does not wait for the full test run,
# because finding problems is what the test temple is for. If a build fails, the previous version keeps running.
# It works in its own folder and Docker project and never touches the live temple.
#
# Log: /var/log/the034-test.log      Turn off: remove the "# the034-test" line from `crontab -e`.
main() {
  set -euo pipefail
  local APP=/opt/the034-test BRANCH=test STATE=/var/lib/the034 LIVE=/opt/the034
  mkdir -p "$STATE"
  exec 8>"$STATE/test.lock"; flock -n 8 || exit 0
  # never build while the live temple is being updated
  exec 9>"$STATE/update.lock"; flock -n 9 || exit 0

  local repo sha
  repo=$(git -C "$LIVE" remote get-url origin)
  sha=$(git ls-remote "$repo" "refs/heads/$BRANCH" | cut -f1)
  [ -n "$sha" ] || exit 0                                              # no test branch yet
  [ "$(cat "$STATE/test-sha" 2>/dev/null)" = "$sha" ] && exit 0        # already done (or already failed)
  echo "$(date -Is) test temple: ${sha:0:7}"
  echo "$sha" > "$STATE/test-sha"

  if [ -d "$APP/.git" ]; then git -C "$APP" fetch -q origin "$BRANCH"; else git clone -q -b "$BRANCH" "$repo" "$APP"; fi
  git -C "$APP" checkout -q -B "$BRANCH" "$sha"
  cd "$APP/deploy"
  [ -f .env ] || ( umask 077; echo "ADMIN_TOKEN=$(openssl rand -hex 24)" > .env )
  export BUILD_SHA=${sha:0:7}
  if docker compose -f docker-compose.test.yml up -d --build > "$STATE/test-deploy.log" 2>&1
  then echo "$(date -Is) test temple is running ${sha:0:7}"
  else echo "$(date -Is) test build failed, see $STATE/test-deploy.log; the previous version keeps running"; fi
}
main "$@"
exit
