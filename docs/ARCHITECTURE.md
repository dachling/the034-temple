# Architecture

## Overview

```
Browser (any device)                         Server (Node 22, one process per node)
┌────────────────────────────────────┐       ┌──────────────────────────────────────┐
│ src/app      shell: HUD, rituals,  │ HTTPS │ server/index.ts                      │
│              community, settings   │──────▶│  • static files (gz, immutable cache)│
│ src/engine   reusable temple engine│       │  • REST /api/community, /api/stats   │
│   world, architecture, terrain,    │  WSS  │  • WebSocket /ws presence            │
│   avatar, controls, audio, net,    │◀─────▶│      rooms of 50, 10 Hz snapshots    │
│   activity, i18n                   │       │      resume tokens, group sessions   │
│ src/temples/the034  config only    │       │ server/store.ts  JSON file → Postgres│
└────────────────────────────────────┘       └──────────────────────────────────────┘
```

## Technology choices

| Concern | Choice | Why |
|---|---|---|
| Rendering | Three.js r187, WebGL2 | Mature, small, best mobile reach. WebGPU later via `three/webgpu` when Safari support is broad |
| Language | TypeScript (strict) | Safety for a long-lived codebase handed between agents |
| Build | Vite | Fast builds, code splitting (three.js in its own long-cached chunk) |
| UI | Plain DOM + CSS | The HUD is small; a framework would add ~40 KB with no benefit yet. React can be introduced for admin tools |
| 3D assets | **Procedural** (geometry built in code) | Zero licensing risk, ~205 KB total download, instant load on 4G. GLB/glTF loading can be added per temple |
| Audio | Web Audio synthesis | Ten channels, spatial panning, no recordings to licence |
| Realtime | `ws` WebSocket server | Lowest overhead; JSON protocol kept tiny |
| Storage | JSON file store behind a narrow interface | Zero running cost for launch; swap to PostgreSQL when traffic warrants |
| Hosting | Docker + Caddy (auto HTTPS) on a small VPS, Cloudflare in front | Cheapest reliable option; see DEPLOYMENT_GUIDE.md |
| Tests | Playwright e2e + WebSocket load generator | Verifies the running app, not just code |

## Engine / temple separation (shared temple engine)

`src/engine/**` never imports from `src/temples/**`. A temple is a `TempleConfig` (see `src/engine/types.ts`):

- `structures[]`: typed building blocks (`hall`, `gate`, `pagoda`, `bellTower`, `pond`, `waterfall`, `bamboo`, `lanternString`, `wishTree`, `buddha`, `guanyin`, `altar`, `zenGarden`, `wall`, `path`, `trees`, `mountainPath`, …) with position, rotation, scale and params (sizes, plaque text, interior type)
- `zones[]`: named areas with localised names, the rituals offered there, and where to stand and face
- `scriptures[]`: texts with per-language versions, source and licence
- `npcs[]`: AI residents with routes or fixed poses
- `name`, `tagline`, `spawn`, `worldRadius`

A second temple is a new folder under `src/temples/` plus a server `TEMPLES` entry. Planned next steps: load config JSON at runtime by hostname/path, allow GLB models per structure, and an admin editor.

## Client modules

| Module | Responsibility |
|---|---|
| `engine/world.ts` | Scene, sky, sun/moon, day-night, seasons, weather, wildlife, static mesh batching (merges ~2,000 meshes into ~100 draw groups), colliders, floors, camera occluders, interior light |
| `engine/architecture.ts` | Building builders (curved hip roofs with up-turned eaves, polygonal roofs, statues, water, flora) |
| `engine/terrain.ts` | Height field: flat plateau, hills, mountain ring, pond basins |
| `engine/avatar.ts` | Procedural avatar with joint hierarchy, 15 blended poses, name and speech labels |
| `engine/controls.ts` | Keyboard, mouse, touch, joystick, click-to-move, orbit and first-person camera, camera collision |
| `engine/activity.ts` | Ritual runner: approach → run → pause/resume → stop, counters, timers on real time |
| `engine/audio.ts` | Ten-channel synthesiser: wind, birds, water, rain, waterfall, bell, wooden fish, beads, chanting, music |
| `engine/net.ts` | WebSocket client, reconnection with back-off, resume token, 10 Hz rate-limited state, server clock offset |
| `engine/i18n.ts` | Dictionary registry, interpolation, fallbacks, browser language detection |
| `app/main.ts` | Wires everything: HUD, rituals, multiplayer events, community, map, settings |
| `app/community.ts` | Offerings API client with offline fallback; private journal (localStorage only) |

## Realtime protocol (JSON over WebSocket)

Client → server: `hello{temple,name,look,token?,room?}` · `s{p,y,a,v}` (≤10 Hz, only when changed, 2 s keep-alive) · `act{k,d}` · `room{room}` · `ping{c}`

Server → client: `welcome{id,token,room,peers,rooms,total,session,serverTime}` · `join` · `leave` · `snap{s:[[id,x,y,z,yaw,pose,speed]…]}` (10 Hz, changed visitors only) · `act` · `counts` (3 s) · `session` · `pong`

Acts are allow-listed and validated server-side (`greet` 1–6, `woodfish`, `bell`, `incense`, `candle` (known altar IDs), `offering` (re-read from the store, never trusted from the client), `gift` (tea/coffee to someone in the same room), `session`, `rename`). Per-socket budgets: 40 messages/s, 4 acts/s, 4 KB max frame.

AI monks are **not** networked: their positions are a pure function of the server clock, so every visitor sees them in the same place at no bandwidth cost.

## Scaling plan

| Stage | Concurrent | Topology | Status |
|---|---|---|---|
| 1 | 50/room | One Node process | ✅ verified |
| 2 | 1,000–3,000 | One process per small VPS | ✅ load-tested (1,000: p99 19 ms; 3,000: p99 104 ms, generator on same box) |
| 3 | 10,000 | 4–8 nodes behind a router. Rooms are independent, so shard by room: a tiny directory (Redis) maps `temple:room → node`; the router sends `hello` to the node owning the target room. Cross-room events (incense count, new offerings) go through Redis pub/sub | Designed, not built |
| 4 | 100,000 | Same as 3 across regions (APAC/EU/US) with geo-DNS; visitors join the nearest region's rooms; offerings replicated through Postgres | Designed, not built |

Bandwidth per visitor in a full room of 50 that is constantly moving: about 18 KB/s down. Typical real visitors (standing, meditating) send nothing between keep-alives, so real traffic is much lower. Interest management (2026-12-18): peers within 40 m are sent at 10 Hz, farther peers are coalesced and sent at 2 Hz, and a visitor never receives their own state. At 1,000 bots clustered near the centre this cut traffic from 18 to 15 KB/s per client and p99 latency from 19 to 6 ms; spread-out real visitors save more. Next: binary encoding.

## Storage

`server/store.ts` keeps offerings and counters in one JSON file with debounced atomic writes (write temp, then rename). The interface is `list/get/add/update/remove/report/moderate/bump/stats`. PostgreSQL migration: implement the same interface with tables `items(id uuid pk, temple, kind, text, name, color, created_at, updated_at, owner_hash, author, ip_hash, hidden bool)`, `reports(item_id, reason, by_hash, at)`, `stats(temple, key, value)`.

## Security & privacy

- No accounts. Owner token (random UUID in localStorage) proves ownership; only its SHA-256 is stored. Public author ID is a separate hash so blocking works without exposing the token.
- IP addresses are only stored as truncated hashes for rate limiting and abuse review.
- Text sanitised (control chars, `<>` stripped), 200-char limit, link/contact/profanity filter, per-IP and per-owner rate limits, 3 reports → hidden pending review, admin API behind bearer token.
- Strict CSP, HSTS, nosniff, frame-ancestors, permissions policy. No third-party scripts or analytics.
- WebSocket origin allow-list in production (`ALLOWED_ORIGINS`).
- Journal never leaves the device.
- Private rooms (MP-06): the room id is a server-made code (9 random bytes, base64url, 72 bits), never listed in room lists, `counts` or `/metrics` (which shows only a count). Joining needs the exact code; failed look-ups are counted per IP (20 per 10 min, then every look-up fails). Creation: 3 per connection, 10 per IP per 10 min, 2,000 per temple; cap 12; an empty private room is dropped after 24 h. All in memory, nothing on disk.
- Quiet rooms: the server does not relay greetings, gifts, bell, wooden fish, koi or pet actions to others; clients also draw others faintly.
- Mute / block are client-only (`localStorage` `t034.muted` / `t034.blocked`); the server never learns who muted or blocked whom. The block key is the public author id (`sha256('pub:' + owner)[0:12]`), now also sent as `au` in presence, so one block hides a visitor's avatar, greetings and offerings. The owner token is hashed on arrival and never kept or relayed.
