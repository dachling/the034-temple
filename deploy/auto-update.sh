#!/usr/bin/env bash
# Pull-based automatic deploy, run by cron every 5 minutes (installed by setup-server.sh).
#
# When a new commit lands on the deployed branch AND its GitHub Actions "test" job
# has passed, update the code and rebuild. If the tests failed, that commit is skipped.
# Nothing on GitHub needs a key to this server: the server only reads the public repo
# and the public CI result, so there are no deploy secrets to leak.
#
# Logs: /var/log/the034-update.log      Turn off: remove the "# the034-auto" line from `crontab -e`.

main() {
  set -euo pipefail
  local APP=/opt/the034 BRANCH=${1:-main} STATE=/var/lib/the034
  mkdir -p "$STATE"
  exec 9>"$STATE/update.lock"
  flock -n 9 || exit 0   # a previous run is still going

  cd "$APP"
  git fetch -q origin "$BRANCH"
  local local_sha remote_sha
  local_sha=$(git rev-parse HEAD)
  remote_sha=$(git rev-parse "origin/$BRANCH")
  [ "$local_sha" = "$remote_sha" ] && exit 0
  # a commit whose tests failed is not retried until a newer commit arrives
  [ "$(cat "$STATE/failed-sha" 2>/dev/null)" = "$remote_sha" ] && exit 0

  local slug
  slug=$(git remote get-url origin | sed -E 's#(git@github.com:|https://github.com/)##; s#\.git$##')
  local result
  result=$(curl -fsS -H 'Accept: application/vnd.github+json' \
    "https://api.github.com/repos/$slug/commits/$remote_sha/check-runs?check_name=test" |
    python3 -c 'import json,sys
runs = json.load(sys.stdin).get("check_runs", [])
if not runs: print("pending")
elif any(r["status"] != "completed" for r in runs): print("pending")
elif all(r["conclusion"] == "success" for r in runs): print("success")
else: print("failure")') || result=pending

  case "$result" in
    pending) exit 0 ;;
    failure) echo "$(date -Is) tests failed for ${remote_sha:0:7}; not deploying"; echo "$remote_sha" > "$STATE/failed-sha"; exit 0 ;;
  esac

  echo "$(date -Is) deploying ${local_sha:0:7} -> ${remote_sha:0:7} (tests passed)"
  git reset -q --hard "origin/$BRANCH"
  # run a copy, so the script on disk can change under us without confusing bash
  cp "$APP/deploy/setup-server.sh" "$STATE/setup-server.sh"
  bash "$STATE/setup-server.sh" "$(git remote get-url origin)" "$BRANCH" > "$STATE/last-deploy.log" 2>&1 || { echo "$(date -Is) setup failed, see $STATE/last-deploy.log"; exit 1; }
  local code
  code=$(curl -s -o /dev/null -w '%{http_code}' --resolve www.the034.com:443:127.0.0.1 https://www.the034.com/healthz || true)
  echo "$(date -Is) deployed ${remote_sha:0:7}; healthz=$code"
}
main "$@"
exit
