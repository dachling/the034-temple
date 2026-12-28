import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// One visitor on several devices: the synced copy of their progress (src/sync/sync.ts), only for visitors who ask for it.
// Kept: one small file per visitor, named by a one-way hash of their owner key. The key itself is never written down.
// A device that holds the key may read, replace or delete that copy; there is no list, no search and no other way in.
// Link codes live in memory only: ten minutes, one use.

/** the same list as src/sync/merge.ts SYNC_KEYS (tests/sync.test.ts compares them): nothing else is ever accepted */
export const SYNC_RECORDS = ['passport', 'wonders', 'garden', 'companion', 'sanctuary', 'journey', 'wisdom', 'pilgrim', 'profile', 'lang', 'tz'];
export const SYNC = { bytes: 256 * 1024, profiles: 50000, unusedDays: 800, codeMinutes: 10, codes: 5000 };
const LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0 O 1 I
interface Profile { rev: number; at: number; used: string; data: Record<string, unknown> }
type Answer = [status: number, body: unknown];

export function createSync(o: { dir: string; rate: (key: string, max: number, windowMs: number) => boolean }) {
  const hash = (owner: string) => crypto.createHash('sha256').update('sync:' + owner).digest('hex');
  const file = (id: string) => path.join(o.dir, id + '.json');
  const today = () => new Date().toISOString().slice(0, 10);
  const codes = new Map<string, { owner: string; until: number }>();
  let count = 0; try { count = fs.readdirSync(o.dir).filter((f) => f.endsWith('.json')).length; } catch { /* none yet */ }

  const read = (id: string): Profile | null => {
    let s: string; try { s = fs.readFileSync(file(id), 'utf8'); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw new Error('storage'); }
    try { const p = JSON.parse(s) as Profile; if (Number.isInteger(p.rev) && p.data && typeof p.data === 'object') return p; } catch { /* below */ }
    // a damaged file is put aside, never overwritten; the visitor's devices still hold the record and will send it again
    fs.renameSync(file(id), `${file(id)}.unreadable-${Date.now()}`); count--; return null;
  };
  const write = (id: string, p: Profile) => {
    fs.mkdirSync(o.dir, { recursive: true, mode: 0o700 });
    fs.writeFileSync(file(id) + '.tmp', JSON.stringify(p), { mode: 0o600 }); fs.renameSync(file(id) + '.tmp', file(id));
  };
  const valid = (d: unknown): d is Record<string, unknown> => {
    if (!d || typeof d !== 'object' || Array.isArray(d)) return false;
    const plain = (v: unknown, deep: number): boolean => v === null || typeof v !== 'object' || (deep > 0 && Object.entries(v).every(([k, x]) => k !== '__proto__' && plain(x, deep - 1)));
    return Object.entries(d).every(([k, v]) => SYNC_RECORDS.includes(k) && (k === 'lang' || k === 'tz' ? typeof v === 'string' && v.length <= 64 : !!v && typeof v === 'object' && !Array.isArray(v) && plain(v, 5)));
  };
  const prune = () => {
    const now = Date.now(); for (const [k, c] of codes) if (c.until < now) codes.delete(k);
  };
  const pruneFiles = () => {
    const old = new Date(Date.now() - SYNC.unusedDays * 864e5).toISOString().slice(0, 10);
    try { for (const f of fs.readdirSync(o.dir)) if (/^[0-9a-f]{64}\.json$/.test(f)) try { const p = JSON.parse(fs.readFileSync(path.join(o.dir, f), 'utf8')) as Profile; if (p.used < old) { fs.unlinkSync(path.join(o.dir, f)); count--; } } catch { /* a damaged file does not stop the others */ } } catch { /* no folder yet */ }
  };
  setInterval(prune, 60e3).unref(); setInterval(pruneFiles, 24 * 3600e3).unref();

  return {
    count: () => count,
    get(owner: string, rev: number): Answer {
      const id = hash(owner), p = read(id); if (!p) return [404, { error: 'none' }];
      if (p.used !== today()) { p.used = today(); write(id, p); }
      return [200, p.rev === rev ? { rev: p.rev } : { rev: p.rev, at: p.at, data: p.data }];
    },
    /** `rev` names the copy this device last saw; if another device has written since, it must merge first (409) */
    put(owner: string, ip: string, b: { rev?: unknown; data?: unknown }): Answer {
      if (!valid(b.data) || !Number.isInteger(b.rev)) return [400, { error: 'bad record' }];
      const id = hash(owner), p = read(id);
      if ((p?.rev ?? 0) !== b.rev) return p ? [409, { rev: p.rev }] : [404, { error: 'none' }];
      if (!p && (count >= SYNC.profiles || !o.rate('mksync:' + ip, 20, 3600e3))) return [429, { error: 'slow' }];
      if (!o.rate('sync:' + id, 200, 600e3)) return [429, { error: 'slow' }];
      const next = { rev: (p?.rev ?? 0) + 1, at: Date.now(), used: today(), data: b.data };
      write(id, next); if (!p) count++;
      return [200, { rev: next.rev }];
    },
    remove(owner: string): boolean { try { fs.unlinkSync(file(hash(owner))); count--; return true; } catch { return false; } finally { for (const [k, c] of codes) if (c.owner === owner) codes.delete(k); } },
    code(owner: string, ip: string): Answer {
      if (!read(hash(owner))) return [404, { error: 'none' }];
      prune(); if (codes.size >= SYNC.codes || !o.rate('mkcode:' + ip, 10, 600e3)) return [429, { error: 'slow' }];
      for (const [k, c] of codes) if (c.owner === owner) codes.delete(k); // a new code replaces the last one
      let code: string; do code = Array.from(crypto.randomBytes(8), (x) => LETTERS[x & 31]).join(''); while (codes.has(code));
      const until = Date.now() + SYNC.codeMinutes * 60e3; codes.set(code, { owner, until });
      return [200, { code, seconds: SYNC.codeMinutes * 60 }]; // not a time of day: the device's own clock may be wrong
    },
    /** ten tries in ten minutes for one address, and 300 wrong ones from everywhere together, against 32^8 codes */
    claim(code: string, ip: string): Answer {
      if (!o.rate('claim:' + ip, 10, 600e3)) return [429, { error: 'slow' }];
      const c = codes.get(code);
      if (!c || c.until < Date.now()) return o.rate('claim:wrong', 300, 600e3) ? [404, { error: 'none' }] : [429, { error: 'slow' }];
      codes.delete(code); return [200, { owner: c.owner }];
    },
  };
}
