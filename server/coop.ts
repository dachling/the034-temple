import fs from 'node:fs';
import path from 'node:path';
import { COOP } from '../src/temples/the034/coop';

// Phase 6: cooperative practice, held by the server for each room (see src/temples/the034/coop.ts).
// Every message is checked: where the visitor stands, how often they light lamps or finish laps.
// The counts are kept per room for the Malaysian day (in a small JSON file, so a deploy does not lose them),
// never who contributed. A public room that empties is deleted after two minutes, so the counts are keyed
// by room id rather than kept on the room itself.

export interface CoopClient { id: string; p: [number, number, number] }
export interface CoopRoom { id: string; temple: string; clients: Map<string, CoopClient> }
interface Count { day: string; lamps: number; glowUntil: number; laps: number }
interface Pace { lamps: number[]; lastLap: number }

const LAMP_TARGET = Math.max(1, Math.min(COOP.lamps, Number(process.env.COOP_LAMP_TARGET) || COOP.lampTarget));
const LAP_TARGET = COOP.lapTarget;
const malaysiaDay = (t = Date.now()) => new Date(t + 8 * 3600e3).toISOString().slice(0, 10);
const flat = (c: CoopClient, [x, z]: readonly [number, number]) => Math.hypot(c.p[0] - x, c.p[2] - z);

/** `everyone` tells every room of the temple; `allow` is a last limit on how often one address may add to the temple's count */
export function createCoop(o: { dataFile: string; send: (c: CoopClient, m: unknown) => void; everyone?: (temple: string, m: unknown) => void; allow?: (c: CoopClient) => boolean }) {
  const file = path.join(path.dirname(o.dataFile), 'coop.json');
  let counts: Record<string, Count> = {};
  try { counts = JSON.parse(fs.readFileSync(file, 'utf8')) ?? {}; } catch { /* first run */ }
  let timer: NodeJS.Timeout | null = null;
  const flush = () => {
    if (timer) { clearTimeout(timer); timer = null; }
    const today = malaysiaDay();
    for (const k of Object.keys(counts)) if (counts[k].day !== today) delete counts[k]; // yesterday's rooms are gone
    try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file + '.tmp', JSON.stringify(counts)); fs.renameSync(file + '.tmp', file); } catch { /* disk full: counts stay in memory */ }
  };
  const save = () => { if (!timer) timer = setTimeout(flush, 2000); };
  const pace = new WeakMap<CoopClient, Pace>();
  const paceOf = (c: CoopClient) => { let p = pace.get(c); if (!p) pace.set(c, (p = { lamps: [], lastLap: 0 })); return p; };
  /** recent bows per room and altar: [client id, time] */
  const bows = new Map<string, Map<string, [string, number][]>>();

  function count(r: CoopRoom): Count {
    const key = r.temple + '|' + r.id, today = malaysiaDay();
    let c = counts[key];
    if (!c || c.day !== today) {
      if (Object.keys(counts).length > 5000) flush(); // drop other days first
      if (Object.keys(counts).length > 5000) return { day: today, lamps: 0, glowUntil: 0, laps: 0 }; // full: this room counts nothing today
      c = counts[key] = { day: today, lamps: 0, glowUntil: 0, laps: 0 };
    }
    // the full stand shines for a while, then a new round begins
    if (c.glowUntil && Date.now() >= c.glowUntil) { c.glowUntil = 0; c.lamps = 0; save(); }
    return c;
  }
  /** Lamps lit today in the whole temple, in every room (Task 14). Only the number is kept, never who lit one or for whom. */
  function today(temple: string): Count {
    const key = 'temple:' + temple, day = malaysiaDay();
    if (counts[key]?.day !== day) counts[key] = { day, lamps: 0, glowUntil: 0, laps: 0 };
    return counts[key];
  }
  const dayOf = (temple: string) => { const c = today(temple); return { d: c.day, n: c.lamps }; };
  const state = (r: CoopRoom) => {
    const c = count(r);
    return { day: dayOf(r.temple), lamps: c.lamps, lampTarget: LAMP_TARGET, glow: c.glowUntil ? Math.max(0, c.glowUntil - Date.now()) : 0, laps: c.laps, lapTarget: LAP_TARGET, perMin: COOP.lampsPerMinute };
  };
  const toAll = (r: CoopRoom, m: unknown) => { for (const c of r.clients.values()) o.send(c, m); };

  function onMessage(c: CoopClient, r: CoopRoom, m: { k?: unknown; d?: unknown }) {
    const now = Date.now();
    switch (m.k) {
      case 'get': o.send(c, { t: 'coop', s: state(r) }); return;
      case 'lamp': {
        const n = count(r);
        if (n.glowUntil) { o.send(c, { t: 'coop', k: 'lamp', rej: 'rest', s: state(r) }); return; }
        if (flat(c, COOP.lampStand) > COOP.lampReach) { o.send(c, { t: 'coop', k: 'lamp', rej: 'far', s: state(r) }); return; }
        const p = paceOf(c);
        p.lamps = p.lamps.filter((t) => now - t < 60e3);
        if (p.lamps.length >= COOP.lampsPerMinute) { o.send(c, { t: 'coop', k: 'lamp', rej: 'slow', s: state(r) }); return; }
        if (o.allow && !o.allow(c)) { o.send(c, { t: 'coop', k: 'lamp', rej: 'slow', s: state(r) }); return; }
        p.lamps.push(now);
        today(r.temple).lamps++;
        n.lamps = Math.min(LAMP_TARGET, n.lamps + 1);
        const done = n.lamps >= LAMP_TARGET;
        if (done) n.glowUntil = now + COOP.glowSeconds * 1000;
        save();
        toAll(r, { t: 'coop', ev: 'lamp', by: c.id, s: state(r), ...(done ? { done: 'lamps', n: r.clients.size } : {}) });
        o.everyone?.(r.temple, { t: 'coop', day: dayOf(r.temple) });
        return;
      }
      case 'lap': {
        // a clockwise lap of the pagoda, finished on the ring round it
        const d = flat(c, COOP.pagoda);
        if (d < COOP.ringMin || d > COOP.ringMax) { o.send(c, { t: 'coop', k: 'lap', rej: 'far', s: state(r) }); return; }
        const p = paceOf(c);
        if (now - p.lastLap < COOP.minLapSeconds * 1000) { o.send(c, { t: 'coop', k: 'lap', rej: 'slow', s: state(r) }); return; }
        p.lastLap = now;
        const n = count(r);
        n.laps++;
        const done = n.laps >= LAP_TARGET;
        if (done) n.laps = 0;
        save();
        toAll(r, { t: 'coop', ev: 'lap', by: c.id, s: { ...state(r), laps: done ? LAP_TARGET : n.laps }, ...(done ? { done: 'laps', n: r.clients.size } : {}) });
        return;
      }
      case 'bow': {
        // bowing at an altar (the zone's id): everyone who bowed there in the last few seconds, close by, bowed together
        const altar = typeof m.d === 'string' && /^[A-Za-z]{1,20}$/.test(m.d) ? m.d : '';
        if (!altar) return;
        const key = r.temple + '|' + r.id;
        let room = bows.get(key); if (!room) bows.set(key, (room = new Map()));
        const recent = (room.get(altar) ?? []).filter(([id, t]) => id !== c.id && now - t < COOP.bowWindow * 1000 && r.clients.has(id));
        const near = recent.filter(([id]) => { const x = r.clients.get(id)!; return Math.hypot(x.p[0] - c.p[0], x.p[2] - c.p[2]) <= COOP.bowReach; });
        room.set(altar, [...recent, [c.id, now] as [string, number]].slice(-30));
        if (!near.length) return;
        const ids = [c.id, ...near.map(([id]) => id)];
        for (const id of ids) { const x = r.clients.get(id); if (x) o.send(x, { t: 'coop', ev: 'bowed', with: ids.filter((y) => y !== id) }); }
        return;
      }
    }
  }
  /** forget the bow records of rooms that have gone quiet */
  setInterval(() => { const now = Date.now(); for (const [k, room] of bows) { for (const [a, l] of room) if (!l.some(([, t]) => now - t < 60e3)) room.delete(a); if (!room.size) bows.delete(k); } }, 60e3).unref();
  /** the 2D temple has no room or place: its lamps join the day's count only */
  const lightOne = (temple: string) => { today(temple).lamps++; save(); o.everyone?.(temple, { t: 'coop', day: dayOf(temple) }); return dayOf(temple).n; };
  return { state, onMessage, flush, lightOne, today: (temple: string) => dayOf(temple).n };
}
