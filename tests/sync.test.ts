// The rules by which one visitor's devices share one record (src/sync/merge.ts) and the server's side of it (server/sync.ts).
// Usage: npm run test:sync   (no browser, a second or two)
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { WebSocket } from 'ws';
import { SYNC_RECORDS } from '../server/sync';
import { SYNC_KEYS, merge, set3, type Doc } from '../src/sync/merge';

const plot = (days: string[], o = {}) => ({ kind: 'lotus', ded: 'all', days, offered: 0, lastOffer: null, planted: '2026-12-28', ...o });

test('the device and the server allow exactly the same records, and no private ones', () => {
  assert.deepEqual([...SYNC_KEYS].sort(), [...SYNC_RECORDS].sort());
  for (const k of ['journal', 'letters', 'album', 'muted', 'blocked', 'owner']) assert.ok(!SYNC_KEYS.includes(k));
});
test('watering on two devices while apart keeps both days', () => {
  const base = { garden: plot(['2026-12-28']) }, m = merge(base, { garden: plot(['2026-12-28', '2026-12-29']) }, { garden: plot(['2026-12-28', '2026-12-30']) }) as any;
  assert.deepEqual(m.garden.days, ['2026-12-28', '2026-12-29', '2026-12-30']);
});
test('seals from both devices are kept once, with the earlier date', () => {
  const m = merge(null, { passport: { seals: { a: 5, b: 9 }, verses: [1] } }, { passport: { seals: { b: 7, c: 8 }, verses: [1, 2] } }) as any;
  assert.deepEqual(m.passport.seals, { b: 7, c: 8, a: 5 }); assert.deepEqual([...m.passport.verses].sort(), [1, 2]);
});
test('something removed on one device stays removed; something added stays added', () => {
  assert.deepEqual(set3([1, 2, 3], [1, 3], [1, 2, 3, 4]).sort(), [1, 3, 4]);
});
test('merging again changes nothing, in either order of arrival', () => {
  const l: Doc = { garden: plot(['2026-12-28'], { offered: 2 }), journey: { days: { '2026-12-28': ['garden'] }, stories: ['x'], med: 3, given: {}, lantern: false }, wisdom: { start: '2026-12-01', fav: [3, 1] } };
  const r: Doc = { garden: plot(['2026-12-28', '2026-12-29'], { offered: 1 }), journey: { days: { '2026-12-28': ['meditate'] }, stories: [], med: 5, given: { 7: '2026-12-29' }, lantern: true }, wisdom: { start: '2026-12-20', fav: [2] } };
  const once = merge(null, l, r); assert.deepEqual(merge(once, once, once), once); assert.deepEqual(merge(null, once, once), once); assert.deepEqual(merge(r, once, r), once);
  assert.equal((once.journey as any).med, 5); assert.equal((once.garden as any).offered, 2); // the first joining never adds tallies together
});
test('after joining, tallies from both devices add up', () => {
  const j = (med: number) => ({ journey: { days: {}, stories: [], med, given: {}, lantern: false } });
  assert.equal((merge(j(5), j(6), j(8)) as any).journey.med, 9);
});
test('a new device takes the synced plant and companion instead of making a second one', () => {
  const mine = { cid: 'dog1', name: 'fu', days: [], since: '2026-12-30' }, there = { cid: 'cat2', name: 'Mochi', free: true, days: ['2026-12-28'], since: '2026-12-28' };
  assert.deepEqual(merge(null, { companion: mine }, { companion: there }).companion, there);
  assert.deepEqual(merge(null, { companion: { cid: null, name: 'fu', days: [], since: null } }, { companion: there }).companion, there);
  assert.deepEqual(merge(null, { companion: mine }, {}).companion, mine);
});
test('a renamed companion keeps its new name while the other device pats it', () => {
  const c = (name: string, days: string[]) => ({ companion: { cid: 'cat2', name, free: true, days, since: '2026-12-28' } });
  assert.deepEqual(merge(c('A', []), c('B', []), c('A', ['2026-12-29'])).companion, c('B', ['2026-12-29']).companion);
});
test('a language chosen on this device is not undone by an older one', () => {
  assert.equal(merge({ lang: 'en' }, { lang: 'ms' }, { lang: 'en' }).lang, 'ms'); assert.equal(merge(null, { lang: 'en' }, { lang: 'ko' }).lang, 'ko');
});

// ------------------------------------------------------------------ the running server
const PORT = 8911, B = `http://localhost:${PORT}`, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lingshan-sync-'));
let proc: ReturnType<typeof spawn>;
const start = async () => {
  proc = spawn(process.execPath, ['dist-server/index.js'], { env: { ...process.env, PORT: String(PORT), DATA_FILE: path.join(dir, 'store.json'), ALLOWED_ORIGINS: 'https://www.the034.com', TRUST_PROXY: '1', APPLE_TEAM_ID: 'TEAM123456', ANDROID_CERT_SHA256: 'AA:BB' }, stdio: 'inherit' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(B + '/healthz')).ok) return; } catch { /* not yet */ } await new Promise((r) => setTimeout(r, 100)); } throw new Error('server did not start');
};
const stop = () => new Promise<void>((ok) => { proc.once('exit', () => ok()); proc.kill('SIGTERM'); });
let ip = 1;
const call = async (p: string, method = 'GET', owner = '', body?: unknown, extra: Record<string, string> = {}) => {
  const r = await fetch(B + p, { method, headers: { 'x-forwarded-for': `10.0.0.${ip}`, ...(owner ? { 'x-owner': owner } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...extra }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
  return { status: r.status, body: (await r.json().catch(() => null)) as any, headers: r.headers };
};
before(start); after(async () => { await stop(); fs.rmSync(dir, { recursive: true, force: true }); });
const me = 'aaaaaaaa-1111-4222-8333-444444444444', other = 'bbbbbbbb-1111-4222-8333-444444444444';

test('a record is found only with its own key', async () => {
  assert.equal((await call('/api/sync', 'GET', me)).status, 404);
  assert.equal((await call('/api/sync', 'PUT', me, { rev: 0, data: { lang: 'ms', profile: { name: '慧明'.repeat(3000), look: 1 } } })).body.rev, 1);
  const got = await call('/api/sync', 'GET', me); assert.equal(got.body.data.profile.name, '慧明'.repeat(3000)); // long Chinese text arrives whole
  assert.equal((await call('/api/sync', 'GET', other)).status, 404); assert.equal((await call('/api/sync', 'GET')).status, 400);
  assert.equal((await call('/api/sync?rev=1', 'GET', me)).body.data, undefined);
});
test('the key itself is never written to disk', async () => {
  const files = fs.readdirSync(path.join(dir, 'profiles')); assert.equal(files.length, 1); assert.match(files[0], /^[0-9a-f]{64}\.json$/);
  assert.ok(!fs.readFileSync(path.join(dir, 'profiles', files[0]), 'utf8').includes(me));
});
test('a device that missed a change is told to merge first', async () => {
  assert.equal((await call('/api/sync', 'PUT', me, { rev: 0, data: { lang: 'en' } })).status, 409);
  assert.equal((await call('/api/sync', 'PUT', me, { rev: 1, data: { lang: 'en' } })).body.rev, 2);
});
test('private or malformed records are refused', async () => {
  for (const data of [{ journal: [{ text: 'secret' }] }, { letters: [] }, { lang: { a: 1 } }, { passport: [] }, [], null, 'x']) assert.equal((await call('/api/sync', 'PUT', me, { rev: 2, data })).status, 400);
  assert.equal((await call('/api/sync', 'PUT', me, '{"rev":2,"data":{"passport":{"__proto__":{"x":1}}}}')).status, 400);
  const big = await call('/api/sync', 'PUT', me, { rev: 2, data: { passport: { seals: { a: 'x'.repeat(300000) } } } }).catch(() => ({ status: 0 })); assert.notEqual(big.status, 200);
  assert.equal((await call('/api/sync', 'GET', me)).body.rev, 2);
});
test('a link code works once, and guessing is stopped', async () => {
  assert.equal((await call('/api/link', 'POST', other, {})).status, 404); // nothing to link to yet
  const { code } = (await call('/api/link', 'POST', me, {})).body; assert.match(code, /^[2-9A-HJ-NP-Z]{8}$/);
  assert.equal((await call('/api/link/claim', 'POST', '', { code })).body.owner, me);
  assert.equal((await call('/api/link/claim', 'POST', '', { code })).status, 404);
  ip = 2; const seen = []; for (let i = 0; i < 12; i++) seen.push((await call('/api/link/claim', 'POST', '', { code: 'ZZZZZZZZ' })).status);
  assert.deepEqual(seen, [...Array(10).fill(404), 429, 429]); ip = 3;
});
test('offerings made on a second device come along when it joins', async () => {
  const it = (await call('/api/community', 'POST', other, { temple: 'the034', kind: 'gratitude', text: 'Thank you', name: 'A', color: 1 })).body;
  assert.equal((await call('/api/community/' + it.id, 'PUT', me, { text: 'mine?' })).status, 403);
  assert.equal((await call('/api/me/join', 'POST', me, { from: other })).status, 200);
  assert.equal((await call('/api/community/' + it.id, 'PUT', me, { text: 'mine' })).status, 200);
});
test('the apps are let in; other websites are not', async () => {
  for (const o of ['capacitor://localhost', 'https://localhost']) {
    const r = await call('/api/sync', 'OPTIONS', '', undefined, { origin: o, 'access-control-request-method': 'PUT' }); assert.equal(r.status, 204); assert.equal(r.headers.get('access-control-allow-origin'), o);
  }
  assert.equal((await call('/api/stats?temple=the034', 'GET', '', undefined, { origin: 'https://evil.example' })).headers.get('access-control-allow-origin'), null);
  const joins = (origin: string) => new Promise<boolean>((ok) => { const w = new WebSocket(`ws://localhost:${PORT}/ws`, { origin }); w.on('open', () => w.send(JSON.stringify({ t: 'hello', temple: 'the034', name: 'x', look: {} }))); w.on('message', () => { ok(true); w.close(); }); w.on('close', () => ok(false)); w.on('error', () => ok(false)); });
  assert.deepEqual([await joins('https://www.the034.com'), await joins('capacitor://localhost'), await joins('https://localhost'), await joins('https://evil.example')], [true, true, true, false]);
});
test('links open the app once the store accounts are known', async () => {
  const a = (await call('/.well-known/apple-app-site-association')).body; assert.deepEqual(a.applinks.details[0].appIDs, ['TEAM123456.com.the034.temple']);
  assert.equal((await call('/.well-known/assetlinks.json')).body[0].target.package_name, 'com.the034.temple');
});
test('everything survives a restart of the server', async () => { await stop(); await start(); assert.equal((await call('/api/sync', 'GET', me)).body.data.lang, 'en'); });
test('"delete everything about me" does', async () => {
  assert.equal((await call('/api/me', 'DELETE', me)).status, 200); assert.equal((await call('/api/sync', 'GET', me)).status, 404);
  assert.equal((await call('/api/community?temple=the034')).body.length, 0); assert.equal(fs.readdirSync(path.join(dir, 'profiles')).length, 0);
});
