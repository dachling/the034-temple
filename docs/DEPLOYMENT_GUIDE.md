# Deployment Guide

## Environments

| Env | URL | How |
|---|---|---|
| Development | http://localhost:5173 | `npm run server` + `npm run dev` (Vite proxies `/api` and `/ws`) |
| Preview (solo, no server) | Static artifact | `npm run build:preview` → `preview/` |
| Test temple | https://test.the034.com | Private. Newest commit of the `test` branch, own code copy, image and data; opened with a private link |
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

Rationale: the measured server footprint is ~105 MB RAM at 1,000 simulated visitors, so 2 GB is ample for launch. Lightsail's $12 plan is the cheapest 2-vCPU option in Singapore and can be resized to the $24 plan from a snapshot.

## Production server (one VPS)

Chosen: **Hostinger KVM 2** (2 vCPU, 8 GB, 100 GB NVMe, 8 TB), 24-month term, **Ubuntu 24.04**, Malaysia location (Singapore if not offered).

### Go-live (private repo `dachling/the034-temple`, read-only deploy key)

In hPanel → VPS → **Browser terminal** (logged in as root):

**Step 1: create the server's read-only key and show it**

```bash
apt-get update -q && apt-get install -y -q git openssh-client && mkdir -p /root/.ssh && ssh-keygen -t ed25519 -N "" -f /root/.ssh/the034_deploy -C the034-server && printf 'Host github.com\n  IdentityFile /root/.ssh/the034_deploy\n  StrictHostKeyChecking accept-new\n' >> /root/.ssh/config && cat /root/.ssh/the034_deploy.pub
```

**Step 2:** copy the line it prints (starts with `ssh-ed25519`). In GitHub, open the repo → **Settings → Deploy keys → Add deploy key**, title `the034 server`, paste it, leave "Allow write access" **unticked**, then **Add key**.

**Step 3: install and start everything**

```bash
git clone git@github.com:dachling/the034-temple.git /opt/the034 && bash /opt/the034/deploy/setup-server.sh git@github.com:dachling/the034-temple.git main
```

To update later, run `bash /opt/the034/deploy/setup-server.sh git@github.com:dachling/the034-temple.git main` again.

`deploy/setup-server.sh` is safe to re-run: re-running it is also how updates are deployed. It:
1. installs Docker, git and ufw;
2. opens only SSH, 80 and 443 in the firewall;
3. clones or updates the code in `/opt/the034`;
4. creates `deploy/.env` with a random `ADMIN_TOKEN` (readable by root only);
5. builds and starts **production** (`www`), **staging** (`staging`) and Caddy (HTTPS);
6. installs the daily 03:17 backup;
7. prints the server's IPv4 address for the GoDaddy records.

Caddy obtains Let's Encrypt certificates automatically as soon as DNS points at the server. Until then, HTTPS errors are expected.

Verified on 2026-12-18 in Docker: the image builds, the production and staging containers are healthy, the full e2e suite passes against the container (71/71), the data volume is writable, the backup script works and the Caddy config validates.

### DNS (preserve existing records)

Add or change **only**:

| Type | Name | Value |
|---|---|---|
| A | `@` | server IPv4 |
| A | `www` | server IPv4 |
| A | `staging` | server IPv4 |
| AAAA | same three | server IPv6 (if available) |

Do **not** touch MX, SPF/TXT, DKIM, DMARC or any other existing records. Export the zone before making changes.

### Server (Hostinger KVM 2)

| Item | Value |
|---|---|
| Location | Malaysia (confirmed by owner, 2026-12-18) |
| IPv4 / IPv6 | see hPanel → VPS → Overview (not kept in this public repo) |

Records at GoDaddy: A `@` and A `staging` → the server IPv4; AAAA `@` and AAAA `staging` → the server IPv6; CNAME `www` → `@`. TTL 600.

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

Optional, later: Cloudflare (free) as CDN and DDoS shield. It requires moving the domain's nameservers from GoDaddy to Cloudflare, so every existing record (especially email) must be checked after import. Because of that risk to email, it is not part of launch. If adopted: SSL mode "Full (strict)", leave `/.well-known/acme-challenge/` reachable over HTTP or switch Caddy to the DNS challenge.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | 8787 | HTTP/WS port |
| `ROOM_CAP` | 50 | Visitors per room |
| `PRIVATE_ROOM_CAP` | 12 | Visitors per private / family / quiet room |
| `ROOM_MAKE_PER_CONN` | 3 | Private rooms one connection may create |
| `ROOM_MAKE_PER_IP` | 10 | Private rooms one IP may create per 10 minutes |
| `MAX_PRIVATE_ROOMS` | 2000 | Private rooms held at once per temple |
| `ADMIN_TOKEN` | — | Bearer token for `/api/admin/*` (moderation) |
| `ALLOWED_ORIGINS` | — | Comma list; WebSocket origin allow-list |
| `TRUST_PROXY` | — | `1` behind Caddy or Cloudflare (use X-Forwarded-For) |
| `DATA_FILE` | `./data/store.json` | Offerings store |
| `DIST_DIR` | `./dist` | Static files |

## Backups

`deploy/backup.sh` (cron, daily at 03:17, installed by the setup script): copies production and staging `store.json` to `/opt/the034-backups` with a date stamp and keeps 30 days. Hostinger's free weekly VPS backups cover the whole server as a second layer. Recommended additions: an off-site copy (e.g. object storage, small cost) and a monthly restore drill.

## Monitoring

- `GET /healthz`: liveness (Docker healthcheck uses it).
- `GET /metrics`: visitors, rooms, memory, uptime (JSON).
- A free uptime monitor (e.g. UptimeRobot) on `/healthz`.

## Release and rollback

1. CI runs build plus e2e on each push (`.github/workflows/ci.yml`).
2. Tag the release: `git tag vX.Y.Z && git push --tags`.
3. **Automatic deploy (default):** `setup-server.sh` installs a cron job (`# the034-auto`) that runs `deploy/auto-update.sh` every 5 minutes. When `origin/main` has a new commit, it asks the public GitHub API for that commit's CI `test` check run: *success* → pull and re-run setup (rebuild + restart, data kept); *failure* → skip that commit; *pending* → check again next time. The server holds no GitHub credentials and GitHub holds none for the server. Log: `/var/log/the034-update.log`; last build output: `/var/lib/the034/last-deploy.log`. To pause it, delete the `# the034-auto` line with `crontab -e`.
   Manual deploy: re-run `deploy/setup-server.sh` with the release branch or tag. Staging and production run the same image with separate data, so smoke-test on staging.the034.com straight after.
4. **Rollback:** preferred: `git revert` the bad commit and push; auto-deploy ships the revert once CI passes. Emergency: first pause auto-deploy (`crontab -e`, delete the `# the034-auto` line, or it will redeploy `main`), then `git checkout <previous tag> && docker compose up -d --build`. Data is in the `/data` volume and is unaffected. Restore `store.json` from backup if needed.

## Moderation (admin)

```bash
curl -H "Authorization: Bearer $ADMIN_TOKEN" https://www.the034.com/api/admin/reports
curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" https://www.the034.com/api/admin/<id>/hide
curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" https://www.the034.com/api/admin/<id>/restore
curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" https://www.the034.com/api/admin/<id>/delete
```

## The test temple (test.the034.com)

Two temples run side by side: the live one follows `main` and updates only after every test has passed; the test one follows the `test` branch and updates within about 10 minutes of a push.

- Set up by `deploy/setup-server.sh`; updated by `deploy/test-temple.sh` (cron). Its data is separate: nothing done there reaches the live temple.
- Private: `bash /opt/the034/deploy/test-link.sh` prints the link that lets a browser in (`--new` replaces it). Never commit the link.
- DNS: an A record `test` (and AAAA if used) to the server. `staging` redirects to it.
- Moving work to the live temple: the owner approves, `test` is merged into `main`, the tests pass, and the server deploys it.
- Which version is running: https://test.the034.com/healthz.
