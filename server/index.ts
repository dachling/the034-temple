import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { WebSocketServer, type WebSocket } from 'ws';
import { Store, type Item } from './store';
import { createCoop } from './coop';
import { createFamilies, type FamClient } from './family';
import { createSync, SYNC } from './sync';

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------
const PORT = Number(process.env.PORT ?? 8787);
const ROOM_CAP = Number(process.env.ROOM_CAP ?? 50);
const DIST = path.resolve(process.env.DIST_DIR ?? 'dist');
const ADMIN_TOKEN = process.env.ADMIN_TOKEN ?? '';
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ?? '').split(',').filter(Boolean);
// The iPhone, iPad and Android apps show pages packaged on the phone, so their origin is not the site's (mobile/capacitor.config.ts).
// No website can have these origins, and nothing here relies on cookies, so allowing them opens nothing to other sites.
const APP_ORIGINS = ['capacitor://localhost', 'https://localhost'];
// Links that open the installed app: set once the store accounts exist (docs/APP_STORE_RELEASE_GUIDE.md); until then the addresses answer 404
const APP_ID = 'com.the034.temple', APPLE_TEAM_ID = process.env.APPLE_TEAM_ID ?? '', ANDROID_CERTS = (process.env.ANDROID_CERT_SHA256 ?? '').split(',').filter(Boolean);
const TEMPLES = new Set((process.env.TEMPLES ?? 'the034').split(','));
const store = new Store(process.env.DATA_FILE ?? 'data/store.json');
// Private rooms (family / private / quiet, MP-06): unlisted, joined only with a server-made code.
const PRIVATE_CAP = Number(process.env.PRIVATE_ROOM_CAP ?? 12);
const ROOM_MAKE_PER_CONN = Number(process.env.ROOM_MAKE_PER_CONN ?? 3);   // per connection
const ROOM_MAKE_PER_IP = Number(process.env.ROOM_MAKE_PER_IP ?? 10);      // per IP per 10 minutes
const MAX_PRIVATE_ROOMS = Number(process.env.MAX_PRIVATE_ROOMS ?? 2000); // per temple
const PRIVATE_ROOM_TTL = 24 * 3600e3;                                    // an empty private room is kept a day
const BAD_CODES_PER_IP = 20;                                             // failed code look-ups per IP per 10 minutes
const CODE_RE = /^[A-Za-z0-9_-]{12}$/;                                   // 9 random bytes, base64url: 72 bits
// Phase 6: lamps lit and pagoda laps walked together, counted per room for the Malaysian day (server/coop.ts)
const coop = createCoop({ dataFile: process.env.DATA_FILE ?? 'data/store.json', send: (c, m) => send(c as Client, m),
  // the temple's lamp count for the day is told to every room; one address adds at most 60 lamps in 10 minutes to it
  everyone: (temple, m) => { for (const r of roomsOf(temple).values()) broadcast(r, m); },
  allow: (c) => rateOk('lamp:' + (c as Client).ip, 60, 600e3),
});
// Task 10: family sanctuaries, family rooms that stay (server/family.ts), in family.json beside the store
const families = createFamilies({
  file: path.join(path.dirname(process.env.DATA_FILE ?? 'data/store.json'), 'family.json'),
  send: (c, m) => send(c as Client, m), clean: (s, max) => clean(s, max), blocked: (s) => BLOCKED_WORDS.test(s),
  rate: (k, max, ms) => rateOk(k, max, ms), mayTry: (ip) => hits('badroom:' + ip, 600e3) < BAD_CODES_PER_IP, bad: (ip) => { rateOk('badroom:' + ip, Infinity, 600e3); },
  enter: (c, id) => { const r = familyRoom(c.temple, id); if (r.clients.size >= r.cap) return false; join(c as Client, r); return true; },
  out: (c) => join(c as Client, allocate(c.temple)),
  inside: (temple, id) => [...(temples.get(temple)?.get(id)?.clients.values() ?? [])] as FamClient[],
  close: (temple, id) => { temples.get(temple)?.delete(id); },
});

// one visitor on several devices: the synced copy of their progress, one file each beside the store (server/sync.ts)
const sync = createSync({ dir: path.join(path.dirname(process.env.DATA_FILE ?? 'data/store.json'), 'profiles'), rate: (k, max, ms) => rateOk(k, max, ms) });

// ---------------------------------------------------------------------------
// Presence
// ---------------------------------------------------------------------------
type Pose = string;
interface Look { robe: number; sash: number; skin: number; hair: number; kind: string; shades: boolean; pet: string }
/** animal companions a visitor may walk with (src/engine/companions.ts COMPANION_IDS) */
const COMPANION = /^(cat[0-3]|dog[0-3]|rabbit0)$/;
const petOf = (v: unknown) => (typeof v === 'string' && COMPANION.test(v) ? v : '');
interface Client {
  ws: WebSocket; id: string; token: string; name: string; look: Look; temple: string; room?: Room;
  p: [number, number, number]; y: number; a: Pose; v: number; dirty: boolean;
  msgs: number; acts: number; ip: string;
  /** public pseudonym, the same as the board's author id (a hash of the device's owner token), so one block covers both */
  au: string; made: number;
  /** Task 10: a hash of the owner token that family members are known by ('' without one), and the visitors' link they came with */
  okey: string; pass: string;
}
interface Session { kind: 'meditate' | 'chant'; startedAt: number; duration: number; host: string }
type RoomKind = 'public' | 'private' | 'family' | 'quiet';
interface Room { id: string; temple: string; clients: Map<string, Client>; session: Session | null; lastSessionKey: string; emptySince: number; kind: RoomKind; cap: number;
  /** a family sanctuary's id (the same as the room's), or who opened a temporary room */
  fam?: string; maker?: string }
const newRoom = (id: string, temple: string, kind: RoomKind = 'public'): Room => ({ id, temple, clients: new Map(), session: null, lastSessionKey: '', emptySince: 0, kind, cap: kind === 'public' ? ROOM_CAP : PRIVATE_CAP });
/** quiet rooms do not relay these to others: greetings, gifts and ritual sounds */
const QUIET_MUTED = new Set(['greet', 'gift', 'woodfish', 'bell', 'drum', 'koi', 'pet']);

const temples = new Map<string, Map<string, Room>>();
const resume = new Map<string, { id: string; room: string; expires: number; pass?: string }>();
let totalConnections = 0;

function roomsOf(temple: string) {
  if (!temples.has(temple)) temples.set(temple, new Map());
  return temples.get(temple)!;
}

/** Fill the busiest room that still has space, so visitors meet each other. */
function allocate(temple: string, preferred?: string): Room {
  const rooms = roomsOf(temple);
  const pref = preferred ? rooms.get(preferred) : undefined;
  if (pref && pref.kind === 'public' && pref.clients.size < pref.cap) return pref;
  let best: Room | undefined;
  // private rooms are never filled with strangers
  for (const r of rooms.values()) if (r.kind === 'public' && r.clients.size < r.cap && (!best || r.clients.size > best.clients.size)) best = r;
  if (best) return best;
  let n = 1; while (rooms.has(String(n))) n++;
  const r = newRoom(String(n), temple);
  rooms.set(r.id, r);
  return r;
}

/** Public rooms are numbers (made on demand); a private room exists only if the server made its code. */
function getRoom(temple: string, id: string) {
  const rooms = roomsOf(temple);
  if (!rooms.has(id) && /^[0-9]{1,3}$/.test(id)) rooms.set(id, newRoom(id, temple));
  const r = rooms.get(id);
  return r?.kind === 'public' ? r : undefined;
}

/** Look up a private room code. Failed look-ups are counted per IP; past the limit every look-up fails for a while. */
function privateRoom(temple: string, code: string, ip: string): Room | undefined {
  if (!CODE_RE.test(code) || hits('badroom:' + ip, 600e3) >= BAD_CODES_PER_IP) return undefined;
  const r = roomsOf(temple).get(code);
  if (r && r.kind !== 'public' && !r.fam) return r; // a family's own room opens only to its people: see enterable()
  rateOk('badroom:' + ip, Infinity, 600e3);
  return undefined;
}

/** The room of a family sanctuary: made again whenever someone comes back, because the garden itself is on disk. */
function familyRoom(temple: string, id: string): Room {
  const rooms = roomsOf(temple); let r = rooms.get(id);
  if (!r) { r = newRoom(id, temple, 'family'); r.fam = id; rooms.set(id, r); }
  return r;
}
/** A 12-character code: a family's own room for its people, an invitation to read first, or a temporary private room. */
function enterable(temple: string, code: string, c: { ip: string; okey: string; pass: string }): { room?: Room; invited?: unknown } {
  const f = CODE_RE.test(code) ? families.find(temple, code, c) : null;
  if (f && 'in' in f) return { room: familyRoom(temple, f.in) };
  if (f && hits('badroom:' + c.ip, 600e3) < BAD_CODES_PER_IP) return { invited: f.invited };
  return { room: privateRoom(temple, code, c.ip) };
}

/** What a visitor is told about the room they are in (a private room's code is only ever sent to its own members). */
const here = (r: Room) => ({ id: r.id, n: r.clients.size, cap: r.cap, kind: r.kind, quiet: r.kind === 'quiet', ...(r.fam ? { fam: families.name(r.fam) } : {}) });

function roomInfo(temple: string) {
  const rooms = [...roomsOf(temple).values()].filter((r) => r.kind === 'public').map((r) => ({ id: r.id, n: r.clients.size, cap: r.cap })).sort((a, b) => Number(a.id) - Number(b.id));
  if (!rooms.length) rooms.push({ id: '1', n: 0, cap: ROOM_CAP });
  return { rooms, total: rooms.reduce((s, r) => s + r.n, 0) };
}

/** Manual group session, or the temple's scheduled communal chanting (first 10 min of every hour). */
function currentSession(r: Room): Session | null {
  const now = Date.now();
  if (r.session && now < r.session.startedAt + r.session.duration * 1000) return r.session;
  r.session = null;
  const hourStart = now - (now % 3600e3);
  if (now - hourStart < 600e3) return { kind: 'chant', startedAt: hourStart, duration: 600, host: 'temple' };
  return null;
}

const peerState = (c: Client) => ({ id: c.id, name: c.name, au: c.au, look: c.look, p: c.p, y: c.y, a: c.a, v: c.v });
const send = (c: Client, m: unknown) => { if (c.ws.readyState === 1) c.ws.send(typeof m === 'string' ? m : JSON.stringify(m)); };
const broadcast = (r: Room, m: unknown, except?: string) => { const s = JSON.stringify(m); for (const c of r.clients.values()) if (c.id !== except) send(c, s); };

function join(c: Client, r: Room) {
  if (c.room) leave(c);
  if (!r.fam) c.pass = '';
  c.room = r; r.clients.set(c.id, c); r.emptySince = 0;
  resume.set(c.token, { id: c.id, room: r.id, expires: Date.now() + 120e3, pass: c.pass });
  const { rooms, total } = roomInfo(c.temple);
  send(c, { t: 'welcome', id: c.id, token: c.token, room: r.id, peers: [...r.clients.values()].filter((x) => x.id !== c.id).map(peerState), rooms, total, here: here(r), session: currentSession(r), serverTime: Date.now() });
  broadcast(r, { t: 'join', peer: peerState(c) }, c.id);
  send(c, { t: 'coop', s: coop.state(r) });
  if (r.fam) families.joined(c);
}

function leave(c: Client) {
  const r = c.room; if (!r) return;
  r.clients.delete(c.id); c.room = undefined;
  if (!r.clients.size) r.emptySince = Date.now();
  broadcast(r, { t: 'leave', id: c.id });
  // (re)issue the resume ticket at disconnect: the one from join() may have been swept after 120 s online,
  // which made every visitor who had stayed over two minutes come back as a stranger after a network blip
  resume.set(c.token, { id: c.id, room: r.id, expires: Date.now() + 60e3, pass: c.pass });
  if (r.fam) families.left(r.temple, r.fam);
}

const clean = (s: unknown, max: number) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, max);
const num = (n: unknown, lim = 1000) => { const x = Number(n); return Number.isFinite(x) ? Math.max(-lim, Math.min(lim, x)) : 0; };
const POSES = new Set(['idle', 'walk', 'sit', 'kneel', 'bow', 'prostrate', 'palms', 'meditate', 'incense', 'beads', 'tea', 'bell', 'woodfish', 'greet', 'read']);
const ALTARS = new Set(['mainAltar', 'guanyinAltar', 'memorialAltar', 'ksitigarbhaAltar', 'medicineAltar', 'guandiAltar']);

function onMessage(c: Client, raw: string) {
  if (++c.msgs > 40) return; // per-second budget, reset by interval
  let m: any; try { m = JSON.parse(raw); } catch { return; }
  const r = c.room;
  switch (m.t) {
    case 's':
      if (!Array.isArray(m.p)) return;
      c.p = [num(m.p[0], 400), num(m.p[1], 200), num(m.p[2], 400)]; c.y = num(m.y, 10); c.a = POSES.has(m.a) ? m.a : 'idle'; c.v = num(m.v, 20); c.dirty = true;
      return;
    case 'ping': send(c, { t: 'pong', c: num(m.c, 1e15), s: Date.now() }); return;
    case 'room': {
      const want = clean(m.room, 12);
      const found = CODE_RE.test(want) ? enterable(c.temple, want, c) : { room: getRoom(c.temple, want) };
      if ('invited' in found && found.invited) { send(c, { t: 'fam', ev: 'invited', i: found.invited }); return; }
      const target = found.room;
      if (!target) { send(c, { t: 'error', msg: 'room-invalid' }); return; }
      if (target === r) return;
      if (target.clients.size >= target.cap) { send(c, { t: 'error', msg: 'room-full' }); return; }
      join(c, target);
      return;
    }
    case 'mkroom': {
      const kind: RoomKind = m.kind === 'family' || m.kind === 'quiet' ? m.kind : 'private';
      const rooms = roomsOf(c.temple);
      let privateCount = 0; for (const x of rooms.values()) if (x.kind !== 'public') privateCount++;
      if (c.made >= ROOM_MAKE_PER_CONN || privateCount >= MAX_PRIVATE_ROOMS || !rateOk('mkroom:' + c.ip, ROOM_MAKE_PER_IP, 600e3)) { send(c, { t: 'error', msg: 'room-rate' }); return; }
      c.made++;
      let code: string; do code = crypto.randomBytes(9).toString('base64url'); while (rooms.has(code));
      const nr = newRoom(code, c.temple, kind); nr.maker = c.id;
      rooms.set(code, nr);
      join(c, nr);
      return;
    }
    case 'fam': if (++c.acts <= 6) families.onMessage(c, m); return;
    case 'coop': if (r && ++c.acts <= 4) coop.onMessage(c, r, m); return;
    case 'act': {
      if (!r || ++c.acts > 4) return;
      const k = clean(m.k, 16); const d = m.d;
      // in a quiet room greetings, gifts and ritual sounds stay with the one who made them
      const relay = (msg: unknown) => { if (r.kind !== 'quiet' || !QUIET_MUTED.has(k)) broadcast(r, msg, c.id); };
      switch (k) {
        case 'greet': if (Number.isInteger(d) && d >= 1 && d <= 6) relay({ t: 'act', id: c.id, k, d }); break;
        case 'woodfish': case 'drum': relay({ t: 'act', id: c.id, k }); break;
        case 'bell': store.bump(c.temple, 'bells'); relay({ t: 'act', id: c.id, k }); break;
        case 'incense': store.bump(c.temple, 'incense'); for (const room of roomsOf(c.temple).values()) broadcast(room, { t: 'act', id: c.id, k }, c.id); break;
        case 'candle': if (ALTARS.has(d)) relay({ t: 'act', id: c.id, k, d }); break;
        case 'koi': {
          // fish food tossed into the pond: [x, z] in world metres, near the visitor and the pond
          if (!Array.isArray(d) || d.length !== 2) break;
          const x = num(d[0], 400), z = num(d[1], 400);
          if (Math.hypot(x - c.p[0], z - c.p[2]) > 15) break;
          store.bump(c.temple, 'koi');
          relay({ t: 'act', id: c.id, k, d: [Math.round(x * 100) / 100, Math.round(z * 100) / 100] });
          break;
        }
        case 'pet': {
          // petting (0) or feeding (1) temple cat/puppy number i at [x, z]: the animal must be beside the visitor
          if (!Array.isArray(d) || d.length !== 4) break;
          const i = d[0], mode = d[1];
          if (!Number.isInteger(i) || i < 0 || i >= 64 || (mode !== 0 && mode !== 1)) break;
          if (Math.hypot(num(d[2], 400) - c.p[0], num(d[3], 400) - c.p[2]) > 6) break;
          if (mode === 1) store.bump(c.temple, 'pets');
          relay({ t: 'act', id: c.id, k, d: [i, mode] });
          break;
        }
        case 'offering': {
          const it = store.get(clean(d?.id, 40));
          if (it && !it.hidden) for (const room of roomsOf(c.temple).values()) broadcast(room, { t: 'act', id: c.id, k, d: publicItem(it) }, c.id);
          break;
        }
        case 'gift': if (r.clients.has(clean(d?.to, 20)) && (d.item === 'tea' || d.item === 'coffee')) relay({ t: 'act', id: c.id, k, d: { to: d.to, item: d.item } }); break;
        case 'session': {
          if (r.session && Date.now() < r.session.startedAt + r.session.duration * 1000) break;
          const duration = Math.max(60, Math.min(1800, Math.round(num(d?.duration, 1800))));
          r.session = { kind: 'meditate', startedAt: Date.now(), duration, host: c.id };
          broadcast(r, { t: 'session', session: r.session });
          break;
        }
        // an animal companion joins (an id from the list) or leaves (''); a pat shows hearts to the room
        case 'companion': { if (d === '' || petOf(d)) { c.look.pet = d; relay({ t: 'act', id: c.id, k, d }); } break; }
        case 'cpat': if (c.look.pet) relay({ t: 'act', id: c.id, k }); break;
        case 'rename': { const n = clean(d, 20); if (n) { c.name = n; broadcast(r, { t: 'leave', id: c.id }, c.id); broadcast(r, { t: 'join', peer: peerState(c) }, c.id); } break; }
      }
      return;
    }
  }
}

// ---------------------------------------------------------------------------
// HTTP: API + static
// ---------------------------------------------------------------------------
const postLimiter = new Map<string, number[]>();
function hits(key: string, windowMs: number) { const now = Date.now(); return (postLimiter.get(key) ?? []).filter((t) => now - t < windowMs).length; }
function rateOk(key: string, max: number, windowMs: number) {
  const now = Date.now(); const arr = (postLimiter.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { postLimiter.set(key, arr); return false; }
  arr.push(now); postLimiter.set(key, arr); return true;
}

const BLOCKED_WORDS = /(https?:\/\/|www\.|\.(com|net|org|io|xyz|ru|cn|my)\b|\bfuck|\bshit|\bbitch|\bcunt|\bnigg|telegram|whatsapp|t\.me\/|\b\d{9,}\b)/i;
const hash = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
const publicItem = (i: Item, owner?: string) => ({ id: i.id, kind: i.kind, text: i.text, name: i.name, color: i.color, createdAt: i.createdAt, author: i.author, mine: owner ? i.ownerHash === hash(owner) : false });

function clientIp(req: http.IncomingMessage) {
  if (TRUST_PROXY) { const f = req.headers['x-forwarded-for']; if (typeof f === 'string') return f.split(',')[0].trim(); }
  return req.socket.remoteAddress ?? '?';
}

async function body(req: http.IncomingMessage, max = 4096): Promise<any> {
  return new Promise((res, rej) => {
    let s = '';
    req.setEncoding('utf8'); // a long text arrives in pieces, and a piece may end in the middle of a Chinese character
    req.on('data', (d) => { s += d; if (s.length > max) { rej(new Error('too large')); req.destroy(); } });
    req.on('end', () => { try { res(s ? JSON.parse(s) : {}); } catch { rej(new Error('bad json')); } });
  });
}

function json(res: http.ServerResponse, code: number, data: unknown) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(data));
}

const SEC_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'x-frame-options': 'SAMEORIGIN',
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
  'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' ws: wss:; media-src 'self' blob:; font-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'",
};
const MIME: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json' };

function serveStatic(req: http.IncomingMessage, res: http.ServerResponse, urlPath: string) {
  let p = path.normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '');
  let file = path.join(DIST, p);
  if (!file.startsWith(DIST)) { res.writeHead(403); return res.end(); }
  let status = 200;
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    // folders with their own page (e.g. /zh/) are served as clean URLs; /zh redirects to /zh/
    if (fs.existsSync(path.join(file, 'index.html'))) {
      if (!p.endsWith('/') && !p.endsWith('\\')) { res.writeHead(301, { location: '/' + p.replace(/\\/g, '/').replace(/^\/+/, '') + '/' }); return res.end(); }
      file = path.join(file, 'index.html');
    }
  }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    // Only the home page is the app. Unknown paths get a real 404 (not a soft 404 copy of the home page),
    // so search engines do not index endless duplicates of it.
    const isHome = urlPath === '/' || urlPath === '/index.html';
    file = path.join(DIST, isHome ? 'index.html' : '404.html');
    if (!isHome) status = 404;
    if (!fs.existsSync(file)) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end(isHome ? 'Build the client first: npm run build' : 'Not found'); }
  }
  const ext = path.extname(file);
  const immutable = p.startsWith('/assets/');
  const headers: Record<string, string> = { ...SEC_HEADERS, 'content-type': MIME[ext] ?? 'application/octet-stream', 'cache-control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache' };
  const gz = file + '.gz';
  if (/\bgzip\b/.test(String(req.headers['accept-encoding'])) && fs.existsSync(gz)) { headers['content-encoding'] = 'gzip'; headers.vary = 'accept-encoding'; file = gz; }
  if (status !== 200) headers['cache-control'] = 'no-store';
  res.writeHead(status, headers);
  fs.createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  const p = url.pathname;
  try {
    if (p.startsWith('/api/') && APP_ORIGINS.includes(String(req.headers.origin))) {
      res.setHeader('access-control-allow-origin', String(req.headers.origin)); res.setHeader('vary', 'origin');
      if (req.method === 'OPTIONS') { res.writeHead(204, { 'access-control-allow-methods': 'GET, POST, PUT, DELETE', 'access-control-allow-headers': 'content-type, x-owner', 'access-control-max-age': '7200' }); return res.end(); }
    }
    if (p === '/.well-known/apple-app-site-association' && APPLE_TEAM_ID) return json(res, 200, { applinks: { details: [{ appIDs: [`${APPLE_TEAM_ID}.${APP_ID}`], components: [{ '/': '/' }] }] } });
    if (p === '/.well-known/assetlinks.json' && ANDROID_CERTS.length) return json(res, 200, [{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: APP_ID, sha256_cert_fingerprints: ANDROID_CERTS } }]);
    // one visitor on several devices. The owner key is the only proof asked for, and the only thing that finds a record.
    if (p === '/api/sync' || p === '/api/me' || p === '/api/me/join' || p === '/api/link' || p === '/api/link/claim') {
      const owner = String(req.headers['x-owner'] ?? ''), ip = clientIp(req), m = req.method;
      if (!rateOk('syncip:' + ip, 600, 600e3)) return json(res, 429, { error: 'slow' });
      if (m !== 'GET' && m !== 'DELETE' && !/^application\/json/.test(String(req.headers['content-type'] ?? ''))) return json(res, 415, { error: 'json only' });
      if (p === '/api/link/claim' && m === 'POST') return json(res, ...sync.claim(clean((await body(req)).code, 16), ip));
      if (owner.length < 16 || owner.length > 64) return json(res, 400, { error: 'missing owner token' });
      if (p === '/api/sync' && m === 'GET') return json(res, ...sync.get(owner, Number(url.searchParams.get('rev') ?? -1)));
      if (p === '/api/sync' && m === 'PUT') return json(res, ...sync.put(owner, ip, await body(req, SYNC.bytes)));
      if (p === '/api/sync' && m === 'DELETE') return sync.remove(owner) ? json(res, 200, { ok: true }) : json(res, 404, { error: 'none' });
      if (p === '/api/link' && m === 'POST') return json(res, ...sync.code(owner, ip));
      if (p === '/api/me/join' && m === 'POST') {
        // the caller holds both keys: what the old one offered and joined now belongs to the new one
        const from = String((await body(req)).from ?? ''); if (from.length < 16 || from.length > 64) return json(res, 400, { error: 'missing owner token' });
        store.rekey(hash(from), hash(owner)); families.rekey(hash('family:' + from), hash('family:' + owner));
        return json(res, 200, { ok: true });
      }
      if (p === '/api/me' && m === 'DELETE') { sync.remove(owner); store.removeAll(hash(owner)); families.forget(hash('family:' + owner)); return json(res, 200, { ok: true }); }
      return json(res, 405, { error: 'method' });
    }
    if (p === '/healthz') return json(res, 200, { ok: true, uptime: process.uptime() });
    if (p === '/metrics') {
      const per = [...temples.entries()].map(([t, rs]) => ({ temple: t, ...roomInfo(t) }));
      // private rooms are counted, never listed: their ids are the invite codes
      let privateRooms = 0; for (const rs of temples.values()) for (const r of rs.values()) if (r.kind !== 'public') privateRooms++;
      return json(res, 200, { connections: totalConnections, temples: per, privateRooms, families: families.count(), synced: sync.count(), memMB: Math.round(process.memoryUsage().rss / 1048576), items: store.count() });
    }
    if (p === '/api/stats') return json(res, 200, store.stats(clean(url.searchParams.get('temple'), 32)));
    // Task 14 in the 2D temple: only the number is asked for or raised; who lit a lamp, and for whom, is never sent
    if (p === '/api/lamps' && (req.method === 'GET' || req.method === 'POST')) {
      const post = req.method === 'POST', temple = post ? (await body(req)).temple : url.searchParams.get('temple');
      if (!TEMPLES.has(temple)) return json(res, 400, { error: 'unknown temple' });
      if (!post) return json(res, 200, { today: coop.today(temple) });
      // a JSON content type cannot be sent from another website without its asking first
      if (!/^application\/json/.test(String(req.headers['content-type'] ?? ''))) return json(res, 415, { error: 'json only' });
      const ip = clientIp(req);
      if (!rateOk('lamp2d:' + ip, 6, 60e3) || !rateOk('lamp:' + ip, 60, 600e3)) return json(res, 429, { error: 'Please light lamps unhurriedly.' });
      return json(res, 200, { today: coop.lightOne(temple) });
    }
    if (p === '/api/community' && req.method === 'GET') {
      const temple = clean(url.searchParams.get('temple'), 32); const kind = url.searchParams.get('kind') ?? undefined;
      const owner = String(req.headers['x-owner'] ?? '');
      return json(res, 200, store.list(temple, kind).map((i) => publicItem(i, owner)));
    }
    if (p === '/api/community' && req.method === 'POST') {
      const b = await body(req); const owner = clean(req.headers['x-owner'], 64);
      const ip = clientIp(req);
      if (!owner || owner.length < 16) return json(res, 400, { error: 'missing owner token' });
      if (!TEMPLES.has(b.temple)) return json(res, 400, { error: 'unknown temple' });
      if (!['lantern', 'plaque', 'lotus', 'gratitude', 'memorial'].includes(b.kind)) return json(res, 400, { error: 'bad kind' });
      const text = clean(b.text, 200), name = clean(b.name, 24) || 'Visitor';
      if (!text && b.kind !== 'lotus') return json(res, 400, { error: 'empty' });
      if (BLOCKED_WORDS.test(text) || BLOCKED_WORDS.test(name)) return json(res, 422, { error: 'Links, contact details and offensive words are not allowed.' });
      if (!rateOk('ip:' + ip, 8, 600e3) || !rateOk('o:' + owner, 6, 600e3)) return json(res, 429, { error: 'Please wait a little before offering again.' });
      const it = store.add({ temple: b.temple, kind: b.kind, text, name, color: Math.max(0, Math.min(0xffffff, Math.round(num(b.color, 0xffffff)))), ownerHash: hash(owner), author: hash('pub:' + owner).slice(0, 12), ipHash: hash(ip).slice(0, 16) });
      return json(res, 201, publicItem(it, owner));
    }
    const m = p.match(/^\/api\/community\/([\w-]{8,40})(\/report)?$/);
    if (m) {
      const it = store.get(m[1]); if (!it) return json(res, 404, { error: 'not found' });
      const owner = String(req.headers['x-owner'] ?? '');
      if (m[2] && req.method === 'POST') {
        const b = await body(req).catch(() => ({}));
        if (!rateOk('rep:' + clientIp(req), 20, 3600e3)) return json(res, 429, { error: 'slow down' });
        store.report(it.id, clean(b.reason, 200), hash(clientIp(req)).slice(0, 16));
        return json(res, 200, { ok: true });
      }
      if (it.ownerHash !== hash(owner)) return json(res, 403, { error: 'not yours' });
      if (req.method === 'DELETE') { store.remove(it.id); return json(res, 200, { ok: true }); }
      if (req.method === 'PUT') {
        const b = await body(req); const text = clean(b.text, 200);
        if (BLOCKED_WORDS.test(text)) return json(res, 422, { error: 'Links, contact details and offensive words are not allowed.' });
        store.update(it.id, text); return json(res, 200, publicItem(store.get(it.id)!, owner));
      }
    }
    if (p.startsWith('/api/admin/')) {
      if (!ADMIN_TOKEN || req.headers.authorization !== `Bearer ${ADMIN_TOKEN}`) return json(res, 401, { error: 'unauthorised' });
      if (p === '/api/admin/reports') return json(res, 200, store.reported());
      const a = p.match(/^\/api\/admin\/([\w-]+)\/(hide|restore|delete)$/);
      if (a && req.method === 'POST') { store.moderate(a[1], a[2] as 'hide' | 'restore' | 'delete'); return json(res, 200, { ok: true }); }
      return json(res, 404, { error: 'not found' });
    }
    if (p.startsWith('/api/')) return json(res, 404, { error: 'not found' });
    serveStatic(req, res, p);
  } catch (e) {
    json(res, 400, { error: (e as Error).message });
  }
});

// ---------------------------------------------------------------------------
// WebSocket
// ---------------------------------------------------------------------------
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });
let nextId = 1;
wss.on('connection', (ws, req) => {
  if (ALLOWED_ORIGINS.length && !ALLOWED_ORIGINS.includes(String(req.headers.origin)) && !APP_ORIGINS.includes(String(req.headers.origin))) { ws.close(1008, 'origin'); return; }
  totalConnections++;
  let c: Client | null = null;
  const ip = clientIp(req);
  ws.on('message', (data) => {
    const raw = data.toString();
    if (!c) {
      let m: any; try { m = JSON.parse(raw); } catch { return ws.close(); }
      if (m.t !== 'hello' || !TEMPLES.has(m.temple)) return ws.close(1008, 'hello');
      const prev = typeof m.token === 'string' ? resume.get(m.token) : undefined;
      const valid = prev && prev.expires > Date.now();
      const token = valid ? m.token : crypto.randomBytes(18).toString('base64url');
      // the device's board owner token is only hashed (never kept); without one the pseudonym lasts this connection
      const owner = typeof m.owner === 'string' && m.owner.length >= 16 && m.owner.length <= 64 ? m.owner : '';
      const au = owner ? hash('pub:' + owner).slice(0, 12) : 'x' + crypto.randomBytes(6).toString('hex').slice(0, 11);
      const id = valid ? prev!.id : (nextId++).toString(36) + crypto.randomBytes(2).toString('hex');
      // a resumed session replaces any stale socket with the same id
      for (const r of roomsOf(m.temple).values()) { const old = r.clients.get(id); if (old) { leave(old); old.ws.terminate(); } }
      const look = m.look ?? {};
      c = {
        ws, id, token, ip, temple: m.temple, name: clean(m.name, 20) || 'Visitor',
        look: { robe: num(look.robe, 0xffffff), sash: num(look.sash, 0xffffff), skin: num(look.skin, 0xffffff), hair: num(look.hair, 0xffffff), kind: look.kind === 'monk' ? 'monk' : 'visitor', shades: look.shades === true, pet: petOf(look.pet) },
        p: [0, 0, 97], y: Math.PI, a: 'idle', v: 0, dirty: true, msgs: 0, acts: 0, au, made: 0,
        okey: owner ? hash('family:' + owner) : '', pass: (valid && prev!.pass) || '',
      };
      // the room asked for (an invite on first load, the current room on reconnects) wins over the resume ticket's
      const want = clean(m.room, 12) || (valid ? prev!.room : '');
      // an invite code must name a private room that exists and has space; otherwise the visitor is told and placed as usual
      const found = CODE_RE.test(want) ? enterable(m.temple, want, c) : {};
      const priv = found.room;
      const target = priv && priv.clients.size < priv.cap ? priv : allocate(m.temple, CODE_RE.test(want) ? undefined : want || undefined);
      join(c, target);
      if (found.invited) send(c, { t: 'fam', ev: 'invited', i: found.invited });
      else if (CODE_RE.test(want) && target !== priv) send(c, { t: 'error', msg: priv ? 'room-full' : 'room-invalid' });
      return;
    }
    onMessage(c, raw);
  });
  ws.on('close', () => { totalConnections--; if (c) leave(c); });
  ws.on('error', () => ws.close());
});

// Snapshots of changed visitors per room. Interest management: visitors within
// NEAR metres of the receiver are sent at 10 Hz; those further away are coalesced
// and sent at 2 Hz (invisible at that distance, and it cuts traffic in busy rooms).
// A visitor never receives their own state back.
const NEAR = 40, FAR_EVERY = 5;
let snapTick = 0;
const farPending = new WeakMap<Client, Map<string, string>>();
setInterval(() => {
  const flushFar = ++snapTick % FAR_EVERY === 0;
  // 10 cm / 0.01 rad precision is invisible after client smoothing and trims ~25% of bandwidth
  const r1 = (n: number) => Math.round(n * 10) / 10;
  for (const rooms of temples.values()) for (const r of rooms.values()) {
    const changed: { c: Client; j: string }[] = [];
    for (const c of r.clients.values()) if (c.dirty) {
      c.dirty = false;
      changed.push({ c, j: JSON.stringify([c.id, r1(c.p[0]), r1(c.p[1]), r1(c.p[2]), Math.round(c.y * 100) / 100, c.a, r1(c.v)]) });
    }
    if (!changed.length && !flushFar) continue;
    for (const rc of r.clients.values()) {
      let far = farPending.get(rc);
      const out: string[] = [];
      for (const { c, j } of changed) {
        if (c === rc) continue;
        const dx = c.p[0] - rc.p[0], dz = c.p[2] - rc.p[2];
        if (dx * dx + dz * dz <= NEAR * NEAR) { out.push(j); far?.delete(c.id); }
        else { if (!far) farPending.set(rc, (far = new Map())); far.set(c.id, j); }
      }
      if (flushFar && far?.size) {
        for (const [id, j] of far) if (r.clients.has(id)) out.push(j);
        far.clear();
      }
      if (out.length) send(rc, '{"t":"snap","s":[' + out.join(',') + ']}');
    }
  }
}, 100);

// counters, session changes, cleanup
setInterval(() => {
  for (const rooms of temples.values()) for (const r of rooms.values()) for (const c of r.clients.values()) { c.msgs = 0; c.acts = 0; }
}, 1000);
setInterval(() => {
  const now = Date.now();
  for (const [temple, rooms] of temples) {
    const info = roomInfo(temple);
    for (const r of rooms.values()) {
      broadcast(r, { t: 'counts', ...info, here: here(r) });
      const s = currentSession(r); const key = s ? `${s.kind}${s.startedAt}` : '';
      if (key !== r.lastSessionKey) { r.lastSessionKey = key; broadcast(r, { t: 'session', session: s }); }
      if (!r.clients.size && r.emptySince && now - r.emptySince > (r.kind === 'public' ? 120e3 : PRIVATE_ROOM_TTL) && r.id !== '1') rooms.delete(r.id);
    }
  }
  for (const [k, v] of resume) if (v.expires < now) resume.delete(k);
  for (const [k, v] of postLimiter) if (!v.some((t) => now - t < 3600e3)) postLimiter.delete(k);
}, 3000);

// heartbeats: drop dead sockets
setInterval(() => wss.clients.forEach((ws: any) => { if (ws.isAlive === false) return ws.terminate(); ws.isAlive = false; ws.ping(); }), 30000);
wss.on('connection', (ws: any) => { ws.isAlive = true; ws.on('pong', () => (ws.isAlive = true)); });

server.listen(PORT, () => console.log(`[temple] listening on :${PORT} (dist=${DIST}, room cap=${ROOM_CAP})`));
const shutdown = () => { store.flush(); coop.flush(); families.flush(); process.exit(0); };
process.on('SIGTERM', shutdown); process.on('SIGINT', shutdown);
