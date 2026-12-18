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

## Hosting cost comparison (checked 2026-12-18, official pricing pages)

Exchange rate assumed: USD 1 ≈ RM 4.05–4.25 (live sources disagreed). Foreign digital services may add Malaysian service tax (8%).

| Provider (Singapore) | Plan | vCPU / RAM / disk / transfer | USD/mo | ≈ RM/mo |
|---|---|---|---|---|
| **AWS Lightsail** (best pay-monthly option) | $12 bundle, IPv4 included | 2 / 2 GB / 60 GB / 3 TB | 12 | 49–51 |
| AWS Lightsail | $24 bundle | 2 / 4 GB / 80 GB / 4 TB | 24 | 97–102 |
| DigitalOcean | Basic Regular | 1 / 2 GB / 50 GB / 2 TB | 12 | 49–51 |
| DigitalOcean | Basic Regular | 2 / 2 GB / 60 GB / 3 TB | 18 | 73–77 |
| DigitalOcean | Basic Regular | 2 / 4 GB / 80 GB / 4 TB | 24 | 97–102 |
| Akamai (Linode) | Shared 4 GB | 2 / 4 GB / 80 GB / 4 TB | 24 | 97–102 (Singapore price not confirmed) |
| Hetzner | CPX22 (Singapore) | 2 / 4 GB / 80 GB / 1 TB | €26.99 excl. VAT | highest; marked "currently unavailable" |
| Vultr | — | — | — | pricing page refused automated access; not compared |
| **Hostinger** (recommended if prepaying) | KVM 2 | 2 / 8 GB / 100 GB / 8 TB | — | **RM 39.99** (24-month prepay RM 959.76; renews RM 59.99) |
| Hostinger | KVM 1 | 1 / 4 GB / 50 GB / 4 TB | — | RM 29.99 (24-month prepay RM 719.76; renews RM 49.99) |

Hostinger notes (hostinger.com/my, checked 2026-12-18): free weekly backups, 30-day money-back guarantee, and no monthly-billing option was found. Not verified from the page text: the data-centre list (a Malaysia location appears only in a summary of the page), whether a dedicated IPv4 is included, and whether SST is added. Confirm all three in the cart before paying.


Choice: Hostinger KVM 2 gives 4× the memory and more transfer for less per month (RM 960 for 24 months against roughly RM 1,170–1,320 for Lightsail $12), but it needs that amount upfront. Lightsail suits paying month by month with no commitment.

Rationale: the measured server footprint is ~105 MB RAM at 1,000 simulated visitors, so 2 GB is ample for launch. Lightsail's $12 plan is the cheapest 2-vCPU option in Singapore and can be resized to the $24 plan from a snapshot. Put Cloudflare (free) in front so static files are served from its cache and do not count against the transfer allowance.

## Production server (one VPS)

Recommended: AWS Lightsail $12 bundle (2 vCPU, 2 GB) in Singapore, Ubuntu 24.04. Must be approved by the owner before purchase.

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

### GoDaddy steps (the034.com DNS is at GoDaddy)

Do this only after the server exists, because you need its IP address. It takes about two minutes. GoDaddy's menu labels change from time to time, so the wording may differ slightly.

1. Sign in to GoDaddy → **My Products** → **Domains** → `the034.com` → **DNS** (or "Manage DNS").
2. **Back up first:** screenshot the full record list, or use the zone export option if your account offers one.
3. Find the **A** record with name `@`. It usually points to "Parked" or an old IP. **Edit** it to the server's IPv4 and set TTL to 600 seconds (or the lowest offered).
4. `www`: GoDaddy usually has a **CNAME** `www` → `@`. Leave it; it then follows step 3. If `www` is instead an A record, edit it to the same IP.
5. **Add** a new A record: name `staging`, value the same IPv4, TTL 600.
6. If the server has IPv6, add **AAAA** records for `@`, `www` and `staging`. Skip this if it has none.
7. Under **Forwarding**, make sure domain forwarding for the034.com is **off**, otherwise it overrides the A record.
8. **Do not edit or delete** MX, TXT (SPF, DMARC, verification), CNAMEs such as `email`, `autodiscover` or `_domainconnect`, SRV, or NS records.
9. Check with `dig +short www.the034.com` (or https://dnschecker.org). It normally updates within minutes, and can take up to 48 hours. Caddy issues HTTPS certificates automatically once the name resolves.

Rollback: set the `@` A record back to its previous value, as shown in your backup.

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
