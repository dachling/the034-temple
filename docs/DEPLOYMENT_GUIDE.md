# Deployment Guide

## Environments

| Env | URL | How |
|---|---|---|
| Development | http://localhost:5173 | `npm run server` + `npm run dev` (Vite proxies `/api` and `/ws`) |
| Preview (solo, no server) | Static artifact | `npm run build:preview` → `preview/` |
| Staging | https://staging.the034.com | Same Docker image, separate `DATA_FILE`, deployed first |
| Production | https://www.the034.com (apex redirects to www) | Docker Compose with Caddy |

## Local

```bash
npm ci
npm run build
PORT=8787 npm start          # serves dist/ + API + WebSocket
npm test                     # Playwright e2e against http://localhost:8787
node scripts/loadtest.mjs 1000 30 ws://localhost:8787/ws
```

## Production server (one VPS)

Recommended minimum: 2 vCPU, 2–4 GB RAM, Ubuntu 24.04, in Singapore for the best Malaysian latency. Must be approved by the owner before purchase.

1. Install Docker and the Compose plugin.
2. `git clone <repo> /opt/the034 && cd /opt/the034/deploy`
3. Create `.env` containing `ADMIN_TOKEN=<long random string>` (never commit it).
4. `docker compose up -d --build`
5. Caddy obtains Let's Encrypt certificates automatically once DNS points at the server.

### DNS (preserve existing records)

Add or change **only**:

| Type | Name | Value |
|---|---|---|
| A | `@` | server IPv4 |
| A | `www` | server IPv4 |
| A | `staging` | server IPv4 |
| AAAA | same three | server IPv6 (if available) |

Do **not** touch MX, SPF/TXT, DKIM, DMARC or any other existing records. Export the zone before making changes.

Optional: put Cloudflare (free plan) in front for CDN and DDoS protection. WebSockets work on the free plan. Set SSL mode to "Full (strict)" and set `TRUST_PROXY=1`.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | 8787 | HTTP/WS port |
| `ROOM_CAP` | 50 | Visitors per room |
| `ADMIN_TOKEN` | — | Bearer token for `/api/admin/*` (moderation) |
| `ALLOWED_ORIGINS` | — | Comma list; WebSocket origin allow-list |
| `TRUST_PROXY` | — | `1` behind Caddy or Cloudflare (use X-Forwarded-For) |
| `DATA_FILE` | `./data/store.json` | Offerings store |
| `DIST_DIR` | `./dist` | Static files |

## Backups

`deploy/backup.sh` (cron, daily): copies `store.json` with a timestamp and keeps 30 days. Recommended additions: an off-site copy (e.g. object storage, small cost) and a monthly restore drill.

## Monitoring

- `GET /healthz`: liveness (Docker healthcheck uses it).
- `GET /metrics`: visitors, rooms, memory, uptime (JSON).
- A free uptime monitor (e.g. UptimeRobot) on `/healthz`.

## Release and rollback

1. CI runs build plus e2e on each push (`.github/workflows/ci.yml`).
2. Tag the release: `git tag vX.Y.Z && git push --tags`.
3. Deploy to staging, smoke test, then production: `git checkout vX.Y.Z && docker compose up -d --build`.
4. **Rollback:** `git checkout <previous tag> && docker compose up -d --build`. Data is in the `/data` volume and is unaffected. Restore `store.json` from backup if needed.

## Moderation (admin)

```bash
curl -H "Authorization: Bearer $ADMIN_TOKEN" https://www.the034.com/api/admin/reports
curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" https://www.the034.com/api/admin/<id>/hide
curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" https://www.the034.com/api/admin/<id>/restore
curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" https://www.the034.com/api/admin/<id>/delete
```
