# the034 Online Temple

An original, multilingual online Buddhist temple for **www.the034.com**, built on a reusable temple engine.

- Walk a 17-area 3D temple on desktop or phone, anonymously.
- Rituals: incense, bows, 108 prostrations, mala beads, wooden fish, bell, candles, lanterns, lotus lamps, scriptures, meditation, chanting, circumambulation.
- Live with other visitors in rooms of 50; AI monks are clearly labelled.
- English, 简体中文, 繁體中文, Bahasa Malaysia, 한국어, 日本語.

## Quick start

```bash
npm ci
npm run build && npm start      # http://localhost:8787
npm test                        # 71 end-to-end checks
```

Development with hot reload: `npm run server` in one terminal and `npm run dev` in another.

## Layout

```
src/engine/            reusable temple engine (world, avatars, controls, audio, net, i18n)
src/temples/the034/    this temple's layout, zones, scriptures, translations
src/app/               app shell and UI
server/                WebSocket presence + community API + static hosting
tests/ scripts/ deploy/
docs/                  plan, parity matrix, architecture, licences, log, tests, issues, deployment, next actions
```

All 3D models, textures and sounds are generated in code. See `docs/ASSET_LICENCES.md`.
