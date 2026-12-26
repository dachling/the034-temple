#!/usr/bin/env bash
# Prints the private link of the test temple. Open it once in each browser you use, and do not post it publicly.
#   bash test-link.sh          show the link
#   bash test-link.sh --new    make a new link (the old one stops working everywhere)
set -euo pipefail
cd "$(dirname "$0")"
if [ "${1:-}" = --new ]; then
  sed -i "s/^TEST_KEY=.*/TEST_KEY=$(openssl rand -hex 16)/" .env
  docker compose up -d caddy >/dev/null 2>&1
fi
echo "https://test.the034.com/?key=$(sed -n 's/^TEST_KEY=//p' .env)"
