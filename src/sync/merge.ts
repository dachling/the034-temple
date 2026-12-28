// How one visitor's progress from two devices becomes one record. No page, no network: plain data in, plain data out.
//
// Every rule compares three copies: `base` (what both sides last agreed on), `l` (this device) and `r` (the server).
// Whatever only one side changed is taken from that side. Whatever both changed is combined, so a flower watered on
// the phone and a seal earned on the website both survive. Merging the same thing twice changes nothing.
// Without a base (the first time a device joins) nothing is counted twice and nothing is treated as deleted.

export type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
type Obj = Record<string, any>;
type Rule = (b: any, l: any, r: any) => any;

export const same = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false;
  const x = Object.keys(a).filter((k) => (a as Obj)[k] !== undefined), y = Object.keys(b).filter((k) => (b as Obj)[k] !== undefined);
  return x.length === y.length && x.every((k) => same((a as Obj)[k], (b as Obj)[k]));
};
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const least = (a: any, b: any) => (a === undefined || a === null || a === '' ? b : b === undefined || b === null || b === '' ? a : a < b ? a : b);
const most = (a: any, b: any) => (a === undefined || a === null || a === '' ? b : b === undefined || b === null || b === '' ? a : a > b ? a : b);

/** one value: the side that changed it wins; when both did, `both` decides (this device by default) */
const pick = (b: any, l: any, r: any, both: (l: any, r: any) => any = (x) => x) => (same(l, r) ? l : b !== undefined && same(l, b) ? r : b !== undefined && same(r, b) ? l : both(l, r));
/** a list without order: everything either side added, less what either side removed */
export function set3(b: unknown, l: unknown, r: unknown) {
  const id = (x: any) => JSON.stringify(x), L = new Set(list(l).map(id)), R = new Set(list(r).map(id)), B = new Set(list(b).map(id));
  return [...new Set([...R, ...L])].filter((x) => (L.has(x) && R.has(x)) || !B.has(x)).map((x) => JSON.parse(x));
}
/** a table: keys as in set3, and `each` for a key both sides have */
function map3(b: unknown, l: unknown, r: unknown, each: Rule) {
  const B = obj(b), L = obj(l), R = obj(r), out: Obj = {};
  for (const k of set3(Object.keys(B), Object.keys(L), Object.keys(R)) as string[]) out[k] = k in L && k in R ? each(B[k], L[k], R[k]) : k in L ? L[k] : R[k];
  return out;
}
/** a tally: both sides' additions; without a base the larger one, so that joining twice never doubles it */
const tally = (b: any, l: any, r: any) => (b === undefined ? Math.max(num(l), num(r)) : Math.max(0, num(l) + num(r) - num(b)));
const days = (b: any, l: any, r: any) => (set3(b, l, r) as string[]).sort();

/** One plant in the plot, one companion, one garden: a device that joins takes the synced one, unless there is none. */
const RULES: Record<string, Rule> = {
  passport: (b, l, r) => ({ ...obj(r), ...obj(l), seals: map3(b?.seals, l.seals, r.seals, (_, x, y) => least(x, y)), verses: set3(b?.verses, l.verses, r.verses) }),
  wonders: (b, l, r) => ({ seen: map3(b?.seen, l.seen, r.seen, (p, x, y) => ({ n: tally(p?.n, x.n, y.n), first: least(x.first, y.first), last: most(x.last, y.last) })) }),
  garden: (b, l, r) => {
    const sameplant = l.kind && l.kind === r.kind && l.planted === r.planted;
    const offered = tally(b ? num(b.offered) : undefined, l.offered, r.offered), lastOffer = most(l.lastOffer, r.lastOffer) ?? null;
    if (sameplant) return { ...r, ded: pick(b?.ded, l.ded, r.ded, (_, y) => y), days: days(b && b.kind === l.kind && b.planted === l.planted ? b.days : undefined, l.days, r.days), offered, lastOffer };
    const one = !r.kind ? l : !l.kind || !b ? r : (l.planted ?? '') > (r.planted ?? '') ? l : r;
    return { ...one, offered, lastOffer };
  },
  companion: (b, l, r) => {
    if (l.cid && l.cid === r.cid && l.since === r.since) {
      const name = pick(b && { name: b.name, free: b.free }, { name: l.name, free: l.free }, { name: r.name, free: r.free }, (_, y) => y), { free: _f, ...rest } = r;
      return { ...rest, name: name.name, ...(name.free ? { free: true } : {}), days: days(b && b.cid === l.cid && b.since === l.since ? b.days : undefined, l.days, r.days) };
    }
    return !r.cid ? l : !l.cid || !b ? r : (l.since ?? '') > (r.since ?? '') ? l : r;
  },
  sanctuary: (b, l, r) => {
    if (!b) return list(r.items).length ? r : l;
    const w = most(l.w, r.w), out: Obj = { ...r, items: set3(b.items, l.items, r.items).slice(0, 48) };
    if (w) out.w = w; if (l.hello || r.hello) out.hello = true;
    return out;
  },
  journey: (b, l, r) => ({
    days: map3(b?.days, l.days, r.days, (p, x, y) => set3(p, x, y)), stories: set3(b?.stories, l.stories, r.stories),
    med: tally(b ? num(b.med) : undefined, l.med, r.med), given: map3(b?.given, l.given, r.given, (_, x, y) => least(x, y)), lantern: !!l.lantern || !!r.lantern,
  }),
  wisdom: (b, l, r) => ({ start: least(l.start, r.start) ?? '', fav: (set3(b?.fav, l.fav, r.fav) as number[]).sort((x, y) => x - y) }),
  pilgrim: (b, l, r) => {
    const read = (set3(b?.read, l.read, r.read) as number[]).sort((x, y) => x - y), at = b ? pick({ at: b.at, pos: b.pos }, { at: l.at, pos: l.pos }, { at: r.at, pos: r.pos }) : num(l.at) > num(r.at) ? l : r;
    return { read, at: at.at ?? 0, pos: at.pos ?? 0 };
  },
  // a device that joins takes the name, robe, language and time zone already in use
  profile: (b, l, r) => ({ name: pick(b?.name, l.name, r.name, b ? undefined : (x, y) => y || x), look: pick(b?.look, l.look, r.look, b ? undefined : (x, y) => y ?? x) }),
  lang: (b, l, r) => (b ? l : r || l),
  tz: (b, l, r) => (b ? l : r || l),
};
/** The only records that are ever synced. The server keeps the same list and refuses anything else. */
export const SYNC_KEYS = Object.keys(RULES);
export type Doc = Record<string, Json>;

export function merge(base: Doc | null, local: Doc, remote: Doc): Doc {
  const out: Doc = {};
  for (const k of SYNC_KEYS) {
    const b = base?.[k], l = local[k], r = remote[k];
    // a record missing on one side was never made there: records are emptied, never taken away
    if (l === undefined || l === null) { if (r !== undefined && r !== null) out[k] = r; continue; }
    if (r === undefined || r === null) { out[k] = l; continue; }
    out[k] = same(l, r) ? r : b !== undefined && same(l, b) ? r : b !== undefined && same(r, b) ? l : RULES[k](b, l, r);
  }
  return out;
}
