// Simulated visitors for capacity testing.
// Usage: node scripts/loadtest.mjs [clients=200] [seconds=30] [url=ws://localhost:8787/ws]
// Each bot says hello, walks a loop sending state at 10 Hz (like the real client),
// greets occasionally, and measures ping round-trip time.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const WebSocket = require('ws');

const N = Number(process.argv[2] ?? 200);
const SECS = Number(process.argv[3] ?? 30);
const URL = process.argv[4] ?? 'ws://localhost:8787/ws';
let open = 0, welcomed = 0, msgsIn = 0, bytesIn = 0, errors = 0;
const rooms = new Map(); const rtts = [];
const bots = [];

for (let i = 0; i < N; i++) {
  setTimeout(() => {
    const ws = new WebSocket(URL);
    const bot = { ws, a: Math.random() * 6.28, r: 5 + Math.random() * 30 };
    bots.push(bot);
    ws.on('open', () => { open++; ws.send(JSON.stringify({ t: 'hello', temple: 'the034', name: `Bot ${i}`, look: { kind: 'visitor', robe: 0x5e7fa6, sash: 0xe9e2d0, skin: 0xf2c9a4, hair: 0x2a1f18 } })); });
    ws.on('message', (d) => {
      msgsIn++; bytesIn += d.length;
      const m = JSON.parse(d);
      if (m.t === 'welcome') { welcomed++; bot.room = m.room; rooms.set(m.room, (rooms.get(m.room) ?? 0) + 1); }
      if (m.t === 'pong') rtts.push(Date.now() - m.c);
    });
    ws.on('error', () => errors++);
  }, i * (2000 / N)); // ramp up over 2 s
}

const tick = setInterval(() => {
  for (const b of bots) {
    if (b.ws.readyState !== 1) continue;
    b.a += 0.04;
    b.ws.send(JSON.stringify({ t: 's', p: [Math.cos(b.a) * b.r, 0, Math.sin(b.a) * b.r], y: b.a, a: 'idle', v: 1.2 }));
    if (Math.random() < 0.002) b.ws.send(JSON.stringify({ t: 'act', k: 'greet', d: 1 + Math.floor(Math.random() * 6) }));
  }
}, 100);
const ping = setInterval(() => { for (const b of bots.slice(0, 20)) if (b.ws.readyState === 1) b.ws.send(JSON.stringify({ t: 'ping', c: Date.now() })); }, 1000);

setTimeout(async () => {
  clearInterval(tick); clearInterval(ping);
  const metrics = await fetch(URL.replace(/^ws/, 'http').replace(/\/ws$/, '/metrics')).then((r) => r.json()).catch(() => null);
  rtts.sort((a, b) => a - b);
  const pct = (p) => rtts[Math.floor(rtts.length * p)] ?? null;
  const out = {
    clients: N, seconds: SECS, open, welcomed, errors,
    rooms: Object.fromEntries([...rooms.entries()].sort((a, b) => Number(a[0]) - Number(b[0]))),
    maxRoom: Math.max(...rooms.values()),
    msgsInPerClientPerSec: +(msgsIn / N / SECS).toFixed(1),
    kbInPerClientPerSec: +(bytesIn / 1024 / N / SECS).toFixed(2),
    rttMs: { p50: pct(0.5), p95: pct(0.95), p99: pct(0.99) },
    serverMemMB: metrics?.memMB,
  };
  console.log(JSON.stringify(out, null, 2));
  for (const b of bots) b.ws.close();
  setTimeout(() => process.exit(0), 500);
}, SECS * 1000);
