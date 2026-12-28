import { api, native, ownerToken, setOwnerToken } from '../platform';
import { merge, same, type Doc } from './merge';

// One visitor on several devices. Off until the visitor asks for it. When on, the records named in RECORDS below are
// kept on the temple's server under a one-way hash of the owner key, and every device that holds the key shares them.
// Never sent: the private journal, letters to oneself, the photo album, settings, and who is muted or blocked.

/** record → the browser record it lives in ('raw' ones are plain text, not JSON) */
const RECORDS: Record<string, [key: string, raw?: true]> = {
  passport: ['t034.passport'], garden: ['t034.garden'], sanctuary: ['t034.sanctuary'], companion: ['t034.companion'], journey: ['t034.journey'],
  wisdom: ['t034.wisdom'], pilgrim: ['t034.pilgrim'], wonders: ['t034.wonders'], lang: ['t034.lang', true], tz: ['t034.tz', true],
};
const PREFS = 't034.prefs', STATE = 't034.sync', KEPT = 't034.syncKept';
export type SyncStatus = 'off' | 'saved' | 'pending' | 'saving' | 'offline' | 'failed';
interface State { on: true; rev: number; base: Doc | null; at: number }

const parse = (s: string | null) => { try { return s === null ? undefined : JSON.parse(s); } catch { return undefined; } };
const state = (): State | null => { const s = parse(localStorage.getItem(STATE)); return s?.on === true ? s : null; };
const keep = (s: State) => localStorage.setItem(STATE, JSON.stringify(s));

/** everything on this device that may be synced */
export function snapshot(): Doc {
  const d: Doc = {};
  for (const [k, [key, raw]] of Object.entries(RECORDS)) { const s = localStorage.getItem(key), v = raw ? s : parse(s); if (v !== null && v !== undefined) d[k] = v; }
  const p = parse(localStorage.getItem(PREFS)); if (p?.name) d.profile = { name: String(p.name), look: Number(p.look) || 0 };
  return d;
}
/** write what changed, and tell the running temple which records to read again */
function apply(d: Doc) {
  const now = snapshot(), changed = Object.keys(d).filter((k) => !same(d[k], now[k]));
  for (const k of changed) {
    if (k === 'profile') { const p = d.profile as { name: string; look: number }; localStorage.setItem(PREFS, JSON.stringify({ ...(parse(localStorage.getItem(PREFS)) ?? {}), name: p.name, look: p.look })); }
    else if (RECORDS[k]) localStorage.setItem(RECORDS[k][0], RECORDS[k][1] ? String(d[k]) : JSON.stringify(d[k]));
  }
  if (changed.length) dispatchEvent(new CustomEvent('lingshan-sync', { detail: changed }));
}

let status: SyncStatus = 'off', running: Promise<boolean> | null = null;
const watchers = new Set<(s: SyncStatus) => void>();
const say = (s: SyncStatus) => { if (s === status) return; status = s; for (const f of watchers) f(s); };
export const syncStatus = () => (state() ? (status === 'off' ? 'pending' : status) : 'off');
export const syncedAt = () => state()?.at ?? 0;
export function onSync(f: (s: SyncStatus) => void) { watchers.add(f); return () => { watchers.delete(f); }; }

const call = (path: string, method = 'GET', body?: unknown, owner = ownerToken()) =>
  fetch(api(path), { method, headers: { 'x-owner': owner, ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout?.(15000) });

/** One round: take what the server has, merge, send what it lacks. Safe to repeat at any moment. */
async function round(): Promise<boolean> {
  for (let tries = 0; tries < 5; tries++) {
    const st = state(); if (!st) return false;
    const r = await call(`/api/sync?rev=${st.rev}`);
    if (!state()) return false;                                    // switched off while waiting
    if (r.status === 404 && st.rev > 0) { stopHere(); return false; } // deleted from another device: keep what is here
    if (!r.ok && r.status !== 404) throw new Error(String(r.status));
    const got = r.status === 404 ? { rev: 0, data: {} } : await r.json() as { rev: number; data?: Doc };
    let base = st.base ?? {}, rev = st.rev;
    if (got.data) {
      // from here to keep() nothing waits, so nothing the visitor does can fall in between
      const merged = merge(st.base, snapshot(), got.data);
      apply(merged); base = got.data; rev = got.rev; keep({ ...st, rev, base });
    }
    const mine = snapshot();
    if (same(mine, base)) { keep({ on: true, rev, base, at: Date.now() }); return true; }
    const w = await call('/api/sync', 'PUT', { rev, data: mine });
    if (w.status === 409) continue;                                 // another device was quicker: merge with it and try again
    if (!w.ok) throw new Error(String(w.status));
    if (!state()) return false;
    keep({ on: true, rev: ((await w.json()) as { rev: number }).rev, base: mine, at: Date.now() });
    if (same(snapshot(), mine)) return true;
  }
  return false;
}
export function syncNow(): Promise<boolean> {
  if (!state()) return Promise.resolve(false);
  return (running ??= (async () => {
    say('saving');
    try { const ok = await round(); say(state() ? (ok ? 'saved' : 'pending') : 'off'); return ok; } catch (e) {
      say(navigator.onLine === false || e instanceof TypeError || (e as Error).name === 'TimeoutError' ? 'offline' : 'failed'); return false;
    } finally { running = null; }
  })());
}
function stopHere() { localStorage.removeItem(STATE); say('off'); }

// ------------------------------------------------------------------ what the visitor can ask for
/** begin syncing this device's progress */
export async function turnOn() { if (!state()) keep({ on: true, rev: 0, base: null, at: 0 }); const ok = await syncNow(); if (!ok && syncedAt() === 0) stopHere(); return ok; }
/** stop on this device only; everything stays here and on the server */
export function turnOff() { stopHere(); }
/** delete the server's copy; every device keeps what it has and stops syncing */
export async function deleteCopy() { const r = await call('/api/sync', 'DELETE'); if (!r.ok && r.status !== 404) return false; stopHere(); return true; }
/** delete everything the server knows about this visitor: progress, offerings, family names and memories */
export async function forgetMe() { const r = await call('/api/me', 'DELETE'); if (!r.ok) return false; stopHere(); return true; }

/** a code to type on another device: works once, for ten minutes */
export async function makeCode(): Promise<{ code: string; until: number } | null> { const r = await call('/api/link', 'POST', {}).catch(() => null); if (!r?.ok) return null; const m = (await r.json()) as { code: string; seconds: number }; return { code: m.code, until: Date.now() + m.seconds * 1000 }; }

const hex = (s: string) => s.replace(/[^0-9a-f]/gi, '').toLowerCase();
/** the owner key written for people, in groups of four */
export const recoveryKey = () => hex(ownerToken()).match(/.{1,4}/g)!.join('-').toUpperCase();

export interface Found { owner: string; name: string; seals: number; companion: boolean; garden: boolean; favourites: number }
const peek = async (owner: string): Promise<Found | null> => {
  const r = await call('/api/sync', 'GET', undefined, owner); if (r.status === 404) return null; if (!r.ok) throw new Error(String(r.status));
  const d = ((await r.json()) as { data: Record<string, any> }).data;
  return { owner, name: String(d.profile?.name ?? ''), seals: Object.keys(d.passport?.seals ?? {}).length, companion: !!d.companion?.cid, garden: !!d.garden?.kind || !!d.sanctuary?.items?.length, favourites: d.wisdom?.fav?.length ?? 0 };
};
/** look up a code from another device, or a recovery key. Nothing changes until join(). null: not found. Throws when offline. */
export async function find(text: string): Promise<Found | null> {
  const h = hex(text);
  if (h.length === 32 && /^[0-9a-f\s-]+$/i.test(text.trim())) return (await peek(`${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`)) ?? peek(h);
  const code = text.toUpperCase().replace(/[^0-9A-Z]/g, ''); if (code.length !== 8) return null;
  const r = await call('/api/link/claim', 'POST', { code }); if (r.status === 404 || r.status === 429) return null; if (!r.ok) throw new Error(String(r.status));
  return peek(((await r.json()) as { owner: string }).owner);
}
/** this device becomes one more of that visitor's devices; what was here before is merged in, and a copy is kept */
export async function join(f: Found) {
  const before = ownerToken(); if (before === f.owner) return turnOn();
  // offerings and family places made here come along; without this the old key would be the only way to reach them
  const r = await call('/api/me/join', 'POST', { from: before }, f.owner); if (!r.ok) throw new Error(String(r.status));
  localStorage.setItem(KEPT, JSON.stringify({ at: Date.now(), data: snapshot() }));
  await setOwnerToken(f.owner); keep({ on: true, rev: 0, base: null, at: 0 });
  return syncNow();
}
/** a month to change one's mind: this device had its own plant, garden or companion, and the synced one took its place */
export function kept(): Doc | null {
  const k = parse(localStorage.getItem(KEPT)); if (!k?.data || Date.now() - k.at > 30 * 864e5) return null;
  const now = snapshot(), d: Doc = {}; for (const x of ['garden', 'sanctuary', 'companion']) { const v = k.data[x]; if (v && (v.kind || v.cid || v.items?.length) && !same(v, now[x])) d[x] = v; }
  return Object.keys(d).length ? d : null;
}
export function bringBack() { const d = kept(); if (!d) return; localStorage.removeItem(KEPT); apply(d); void syncNow(); }
/** what this device already had, for the visitor to see before syncing (only what is really here) */
export function here() {
  const d = snapshot() as Record<string, any>;
  return { garden: !!d.garden?.kind || !!d.sanctuary?.items?.length, companion: !!d.companion?.cid, seals: Object.keys(d.passport?.seals ?? {}).length, favourites: d.wisdom?.fav?.length ?? 0 };
}

// ------------------------------------------------------------------ keeping up
const DIRTY_EVERY = 4000, LOOK_EVERY = 45000;
let started = false;
/** start watching: changes here go up within seconds, changes elsewhere come down when the page is looked at */
export function startSync() {
  if (started) return; started = true;
  let looked = 0, wait = 0;
  const go = async () => { looked = Date.now(); const ok = await syncNow(); wait = ok ? 0 : Math.min(120000, Math.max(8000, wait * 2)); };
  const tick = () => {
    const st = state(); if (!st || document.hidden || running || Date.now() - looked < wait) return;
    if (!same(snapshot(), st.base)) { say('pending'); void go(); } else if (Date.now() - looked > LOOK_EVERY) void go();
  };
  setInterval(tick, DIRTY_EVERY);
  addEventListener('online', () => { wait = 0; void go(); });
  document.addEventListener('visibilitychange', () => { const st = state(); if (!st) return; if (!document.hidden) { wait = 0; void go(); } else if (!same(snapshot(), st.base)) void go(); });
  void go();
}
export const isApp = !!native;
