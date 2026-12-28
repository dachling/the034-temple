import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// Task 10 · the family sanctuary: a family room that stays. Kept in its own small JSON file beside the temple's store,
// with the same debounced atomic writes. Every permission is checked here, never only on the visitor's device.
//  · Owner: the device that made it. Invites, revokes, removes members, hides a reported memory, deletes everything.
//  · Member: accepted an invitation; known afterwards by a one-way hash of the device's owner token.
//  · Visitor: came with a visitors' link; sees the garden, changes nothing, sees no memories, is not remembered.
// Kept: the family's name, members' chosen names, the tree, flowers, lanterns, memories and the two current links.
// Never kept: addresses, owner tokens, who visited, or when anyone was here (only the day the garden was last used).

export type FamRole = 'owner' | 'member' | 'visitor';
export type InviteRole = 'member' | 'visitor';
export interface FamClient { id: string; ip: string; temple: string; okey: string; pass: string; room?: { fam?: string; kind: string; maker?: string; clients: Map<string, FamClient> } }
interface Member { k: string; id: string; name: string; at: number; gone?: boolean }
interface Memory { id: string; text: string; by: string; at: number; private?: boolean; reports?: string[]; hidden?: boolean }
interface Family {
  id: string; temple: string; name: string; at: number; used: string; owner: string; members: Member[];
  invites: Partial<Record<InviteRole, { code: string; until: number }>>;
  tree: { at: number; by: string } | null;
  flowers: { id: string; spot: number; kind: string; at: number; by: string }[];
  lanterns: { id: string; name: string; color: number; at: number; by: string }[];
  memories: Memory[];
}

export const FAM = {
  families: 5000, owned: 3, joined: 12, members: 24, lanterns: 24, lanternsEach: 3, spots: 12, flowersEach: 4,
  memories: 240, memoriesEach: 40, text: 300, name: 24, family: 30, inviteDays: 30, unusedDays: 400, colors: 5,
};
const FLOWERS = new Set(['chrysanthemum', 'orchid', 'plum', 'peony', 'lotus']);
const GATHER = new Set(['sit', 'meditate', 'photo']);
const DAY = 86400e3;
const today = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const newId = () => crypto.randomBytes(6).toString('base64url');
export const newCode = () => crypto.randomBytes(9).toString('base64url');

export interface FamilyHooks {
  file: string;
  send: (c: FamClient, m: unknown) => void;
  clean: (s: unknown, max: number) => string;
  blocked: (s: string) => boolean;
  rate: (key: string, max: number, windowMs: number) => boolean;
  /** false once an address has tried too many wrong codes; `bad` counts one more */
  mayTry: (ip: string) => boolean; bad: (ip: string) => void;
  /** move a client into the family's room (false when it is full), or back to a public room */
  enter: (c: FamClient, fam: string) => boolean; out: (c: FamClient) => void;
  /** everyone in the family's room now, and forget that room */
  inside: (temple: string, fam: string) => FamClient[]; close: (temple: string, fam: string) => void;
}

export function createFamilies(o: FamilyHooks) {
  let all: Record<string, Family> = {};
  let timer: NodeJS.Timeout | null = null, broken = false;
  try { all = JSON.parse(fs.readFileSync(o.file, 'utf8'))?.families ?? {}; } catch (e) {
    // a file that exists but cannot be read must never be overwritten with an empty one
    if (fs.existsSync(o.file)) { broken = true; try { fs.copyFileSync(o.file, `${o.file}.unreadable-${Date.now()}`); broken = false; } catch { /* keep it untouched */ } console.error('[family] could not read the family file', (e as Error).message); }
  }
  const flush = () => {
    if (timer) { clearTimeout(timer); timer = null; }
    if (broken) return;
    try { fs.mkdirSync(path.dirname(o.file), { recursive: true }); fs.writeFileSync(o.file + '.tmp', JSON.stringify({ v: 1, families: all }), { mode: 0o600 }); fs.renameSync(o.file + '.tmp', o.file); } catch (e) { console.error('[family] could not save', (e as Error).message); }
  };
  const save = () => { if (!timer) timer = setTimeout(flush, 1500); };
  const prune = () => {
    const old = new Date(Date.now() - FAM.unusedDays * DAY).toISOString().slice(0, 10), now = Date.now(); let n = 0;
    for (const f of Object.values(all)) {
      if (f.used < old && !o.inside(f.temple, f.id).length) { delete all[f.id]; n++; continue; }
      for (const r of ['member', 'visitor'] as const) if (f.invites[r] && f.invites[r]!.until < now) { delete f.invites[r]; n++; }
    }
    if (n) save();
  };
  setTimeout(prune, 5000).unref(); setInterval(prune, 6 * 3600e3).unref();

  const memberOf = (f: Family, c: { okey: string }) => (c.okey ? f.members.find((m) => m.k === c.okey) : undefined);
  const active = (f: Family, c: { okey: string }) => { const m = memberOf(f, c); return m && !m.gone ? m : undefined; };
  const roleIn = (f: Family, c: { okey: string }): FamRole => { const m = active(f, c); return !m ? 'visitor' : f.owner === m.id ? 'owner' : 'member'; };
  const byInvite = (temple: string, code: string) => {
    for (const f of Object.values(all)) if (f.temple === temple) for (const r of ['member', 'visitor'] as const) { const i = f.invites[r]; if (i && i.code === code && i.until > Date.now()) return { f, role: r as InviteRole, until: i.until }; }
    return null;
  };
  const here = (c: FamClient) => (c.room?.fam ? all[c.room.fam] : undefined);
  const nameOf = (f: Family, id: string) => f.members.find((m) => m.id === id)?.name ?? '';

  /** what the garden looks like to this person: no keys, no memories, and the links only to the owner */
  function state(f: Family, c: FamClient) {
    const role = roleIn(f, c), me = active(f, c), inside = o.inside(f.temple, f.id);
    return {
      id: f.id, name: f.name, role, you: me?.id ?? '', at: f.at, tree: f.tree ? { at: f.tree.at, by: nameOf(f, f.tree.by) } : null,
      flowers: f.flowers.map((x) => ({ id: x.id, spot: x.spot, kind: x.kind, at: x.at, by: nameOf(f, x.by), mine: !!me && x.by === me.id })),
      lanterns: f.lanterns.map((x) => ({ id: x.id, name: x.name, color: x.color, at: x.at, by: nameOf(f, x.by), mine: !!me && x.by === me.id })),
      members: role === 'visitor' ? [] : f.members.filter((m) => !m.gone).map((m) => ({ id: m.id, name: m.name, owner: m.id === f.owner, here: inside.some((x) => x.okey === m.k) })),
      count: f.members.filter((m) => !m.gone).length,
      ...(role === 'owner' ? { invites: f.invites, reported: f.memories.filter((m) => m.reports?.length && !m.hidden && !m.private).length } : {}),
    };
  }
  const tell = (f: Family, what?: Record<string, unknown>) => { for (const x of o.inside(f.temple, f.id)) o.send(x, { t: 'fam', ev: 'state', s: state(f, x), ...what }); };
  const list = (f: Family, c: FamClient) => {
    const me = active(f, c); if (!me) return [];
    const boss = f.owner === me.id;
    return f.memories.filter((m) => m.by === me.id || (!m.private && (!m.hidden || boss)))
      .map((m) => ({ id: m.id, text: m.text, by: nameOf(f, m.by), at: m.at, mine: m.by === me.id, private: !!m.private, hidden: !!m.hidden, reported: boss ? !!m.reports?.length : !!m.reports?.includes(me.id) }));
  };
  /** newest first; sent only to the person who asks for it, never to the whole room */
  const sendMemories = (f: Family, c: FamClient) => o.send(c, { t: 'fam', ev: 'mem', id: f.id, list: list(f, c).reverse() });
  const mine = (c: FamClient) => (c.okey ? Object.values(all).filter((f) => f.temple === c.temple && memberOf(f, c)) : [])
    .map((f) => ({ id: f.id, name: f.name, role: memberOf(f, c)!.gone ? 'gone' : roleIn(f, c), n: f.members.filter((m) => !m.gone).length }));

  /** a code in a link or a reconnect: straight in (a member, or a visitor whose link still works), an invitation to read first, or nothing */
  function find(temple: string, code: string, c: { okey: string; pass: string }): { in: string } | { invited: ReturnType<typeof preview> } | null {
    const f = Object.hasOwn(all, code) ? all[code] : undefined;
    if (f && f.temple === temple) {
      if (active(f, c)) return { in: f.id };
      return c.pass && byInvite(temple, c.pass)?.f === f ? { in: f.id } : null;
    }
    const i = byInvite(temple, code); if (!i) return null;
    return active(i.f, c) ? { in: i.f.id } : { invited: preview(i.f, i.role, code, i.until) };
  }
  const preview = (f: Family, role: InviteRole, code: string, until: number) => ({ code, role, until, name: f.name, owner: nameOf(f, f.owner), n: f.members.filter((m) => !m.gone).length });

  function used(id: string) { const f = all[id]; if (f && f.used !== today()) { f.used = today(); save(); } }
  function joined(c: FamClient) { const f = here(c); if (!f) return; if (active(f, c)) used(f.id); tell(f); }
  function left(temple: string, id: string) { const f = all[id]; if (f && f.temple === temple) tell(f); }

  function onMessage(c: FamClient, m: { k?: unknown; d?: any }) {
    const k = String(m.k ?? ''), d = m.d;
    const err = (msg: string) => { o.send(c, { t: 'fam', ev: 'err', k, msg }); };
    if (k === 'mine') { o.send(c, { t: 'fam', ev: 'mine', list: mine(c) }); return; }
    // without a device key nobody can be remembered, so nothing below would hold
    if (!c.okey && k !== 'accept' && k !== 'get') return err('key');
    const words = (v: unknown, max: number): string | null => { const s = o.clean(v, max); if (!s) { err('empty'); return null; } if (o.blocked(s)) { err('words'); return null; } return s; };

    switch (k) {
      case 'make': {
        const name = words(d?.name, FAM.family); if (name === null) return;
        const who = words(d?.who, FAM.name); if (who === null) return;
        if (Object.values(all).filter((f) => f.temple === c.temple && roleIn(f, c) === 'owner').length >= FAM.owned) return err('owned');
        if (Object.keys(all).length >= FAM.families) return err('full');
        if (!o.rate('mkfam:' + c.ip, 5, 3600e3)) return err('slow');
        const me: Member = { k: c.okey, id: newId(), name: who, at: Date.now() };
        const f: Family = { id: newCode(), temple: c.temple, name, at: Date.now(), used: today(), owner: me.id, members: [me], invites: {}, tree: null, flowers: [], lanterns: [], memories: [] };
        all[f.id] = f;
        // made from a temporary family room by the person who opened it: the others there receive the invitation
        const from = c.room, others = from?.kind === 'family' && !from.fam && from.maker === c.id ? [...from.clients.values()].filter((x) => x.id !== c.id) : [];
        if (others.length) f.invites.member = { code: newCode(), until: Date.now() + FAM.inviteDays * DAY };
        flush(); // this one is worth writing at once
        o.enter(c, f.id);
        o.send(c, { t: 'fam', ev: 'made', id: f.id });
        for (const x of others) o.send(x, { t: 'fam', ev: 'invited', i: preview(f, 'member', f.invites.member!.code, f.invites.member!.until) });
        return;
      }
      case 'enter': {
        const f = typeof d === 'string' && Object.hasOwn(all, d) ? all[d] : undefined;
        if (!f || f.temple !== c.temple || !active(f, c)) return err('gone');
        if (c.room?.fam === f.id) { o.send(c, { t: 'fam', ev: 'state', s: state(f, c) }); return; }
        if (!o.enter(c, f.id)) return err('room-full');
        return;
      }
      case 'accept': {
        const code = o.clean(d?.code, 12);
        if (!o.mayTry(c.ip)) return err('invite');
        const i = byInvite(c.temple, code);
        if (!i) { o.bad(c.ip); return err('invite'); }
        const as: InviteRole = i.role === 'member' && d?.as !== 'visitor' ? 'member' : 'visitor';
        if (as === 'member' && !active(i.f, c)) {
          if (!c.okey) return err('key');
          const name = words(d?.name, FAM.name); if (name === null) return;
          const old = memberOf(i.f, c);
          if (i.f.members.filter((x) => !x.gone).length >= FAM.members) return err('members');
          if (mine(c).length >= FAM.joined + FAM.owned) return err('joined');
          if (old) { delete old.gone; old.name = name; } else i.f.members.push({ k: c.okey, id: newId(), name, at: Date.now() });
          save();
        }
        c.pass = as === 'visitor' ? code : '';
        if (!o.enter(c, i.f.id)) { c.pass = ''; return err('room-full'); }
        return;
      }
      case 'leave': case 'delete': {
        const f = typeof d === 'string' && Object.hasOwn(all, d) ? all[d] : undefined, me = f && memberOf(f, c);
        if (!f || !me) return err('gone');
        const boss = f.owner === me.id;
        if (k === 'delete') {
          if (!boss) return err('no');
          const inside = o.inside(f.temple, f.id);
          delete all[f.id]; flush();
          for (const x of inside) { o.send(x, { t: 'fam', ev: 'deleted', name: f.name, by: x === c }); o.out(x); }
          o.close(f.temple, f.id);
        } else {
          if (boss) return err('no');
          // leaving takes one's name, lanterns and every memory along; flowers stay, unsigned
          takeOut(f, me); flush();
          if (c.room?.fam === f.id) o.out(c);
          tell(f, { mem: true });
          o.send(c, { t: 'fam', ev: 'left', name: f.name });
        }
        o.send(c, { t: 'fam', ev: 'mine', list: mine(c) });
        return;
      }
    }

    // ---- from here on: the family whose garden the visitor is standing in
    const f = here(c); if (!f) return err('gone');
    if (k === 'get') { o.send(c, { t: 'fam', ev: 'state', s: state(f, c) }); return; }
    const me = active(f, c); if (!me) return err('view');
    const boss = f.owner === me.id;
    if (k === 'mem') { sendMemories(f, c); return; }
    if (['name', 'invite', 'revoke', 'remove', 'hide'].includes(k) && !boss) return err('no');
    if (!o.rate('fam:' + c.okey, 60, 600e3)) return err('slow');
    const own = <T extends { id: string; by: string }>(l: T[]): T | undefined => l.find((x) => x.id === d);
    switch (k) {
      case 'name': { const n = words(d, FAM.family); if (n === null) return; f.name = n; break; }
      case 'invite': {
        const role: InviteRole = d?.role === 'visitor' ? 'visitor' : 'member';
        // a new link always replaces the old one, which stops working at once
        if (d?.renew === true || !f.invites[role] || f.invites[role]!.until < Date.now()) f.invites[role] = { code: newCode(), until: Date.now() + FAM.inviteDays * DAY };
        flush(); o.send(c, { t: 'fam', ev: 'state', s: state(f, c), invite: role }); return;
      }
      case 'revoke': { if (d !== 'member' && d !== 'visitor') return; delete f.invites[d as InviteRole]; flush(); o.send(c, { t: 'fam', ev: 'state', s: state(f, c), invite: d }); return; }
      case 'remove': {
        const who = f.members.find((x) => x.id === d && !x.gone); if (!who || who === me) return err('gone');
        // their memories are theirs: they stay, and only their author can still delete them ("leave" from outside)
        who.gone = true; save();
        for (const x of o.inside(f.temple, f.id)) if (x.okey === who.k) { o.send(x, { t: 'fam', ev: 'removed', name: f.name }); o.out(x); }
        break;
      }
      case 'tree': if (f.tree) return err('taken'); f.tree = { at: Date.now(), by: me.id }; break;
      case 'flower': {
        const spot = d?.spot; if (!Number.isInteger(spot) || spot < 0 || spot >= FAM.spots || !FLOWERS.has(d?.kind)) return err('empty');
        if (f.flowers.some((x) => x.spot === spot)) return err('taken');
        if (f.flowers.filter((x) => x.by === me.id).length >= FAM.flowersEach) return err('each');
        f.flowers.push({ id: newId(), spot, kind: d.kind, at: Date.now(), by: me.id }); break;
      }
      case 'unflower': { const x = own(f.flowers); if (!x) return err('gone'); if (x.by !== me.id && !boss) return err('no'); f.flowers = f.flowers.filter((y) => y !== x); break; }
      case 'lantern': {
        const n = words(d?.name, FAM.name); if (n === null) return;
        if (f.lanterns.length >= FAM.lanterns) return err('full');
        if (f.lanterns.filter((x) => x.by === me.id).length >= FAM.lanternsEach) return err('each');
        const color = Number.isInteger(d?.color) && d.color >= 0 && d.color < FAM.colors ? d.color : 0;
        f.lanterns.push({ id: newId(), name: n, color, at: Date.now(), by: me.id }); break;
      }
      case 'unlantern': { const x = own(f.lanterns); if (!x) return err('gone'); if (x.by !== me.id && !boss) return err('no'); f.lanterns = f.lanterns.filter((y) => y !== x); break; }
      case 'addmem': {
        const text = words(d?.text, FAM.text); if (text === null) return;
        if (f.memories.length >= FAM.memories) return err('full');
        if (f.memories.filter((x) => x.by === me.id).length >= FAM.memoriesEach) return err('each');
        f.memories.push({ id: newId(), text, by: me.id, at: Date.now(), ...(d?.private === true ? { private: true } : {}) });
        save(); sendMemories(f, c); if (d?.private !== true) tell(f, { mem: true }); return;
      }
      case 'delmem': {
        // only the author, whoever asks: not another member and not the owner. A private one is not even admitted to exist.
        const x = own(f.memories); if (!x || (x.private && x.by !== me.id)) return err('gone');
        if (x.by !== me.id) return err('no');
        f.memories = f.memories.filter((y) => y !== x); flush(); sendMemories(f, c); if (!x.private) tell(f, { mem: true }); return;
      }
      case 'report': {
        const x = own(f.memories); if (!x || x.private || x.hidden) return err('gone');
        x.reports ??= []; if (!x.reports.includes(me.id)) x.reports.push(me.id);
        save(); sendMemories(f, c); tell(f, { mem: true }); return;
      }
      case 'hide': {
        const x = f.memories.find((y) => y.id === d?.id && !y.private); if (!x) return err('gone');
        if (d?.on === false) { delete x.hidden; delete x.reports; } else { if (!x.reports?.length) return err('report'); x.hidden = true; }
        save(); sendMemories(f, c); tell(f, { mem: true }); return;
      }
      case 'gather': {
        if (!GATHER.has(d)) return;
        if (!o.rate('gather:' + f.id, 4, 60e3)) return err('slow');
        for (const x of o.inside(f.temple, f.id)) o.send(x, { t: 'fam', ev: 'gather', what: d, by: c.id, name: me.name });
        return;
      }
      default: return;
    }
    save(); tell(f, { did: k, by: c.id });
  }
  /** out of a family: one's name, lanterns and every memory go too; flowers stay, unsigned */
  const takeOut = (f: Family, me: Member) => {
    f.members = f.members.filter((x) => x !== me); f.memories = f.memories.filter((x) => x.by !== me.id); f.lanterns = f.lanterns.filter((x) => x.by !== me.id);
    for (const x of f.memories) if (x.reports) x.reports = x.reports.filter((r) => r !== me.id);
  };
  /** a visitor's second device joins the first: its places in families are theirs on both */
  function rekey(from: string, to: string) {
    if (!from || !to || from === to) return;
    for (const f of Object.values(all)) {
      const a = f.members.find((m) => m.k === from), b = f.members.find((m) => m.k === to); if (!a) continue;
      if (!b) { a.k = to; continue; }
      // already there as someone removed by the owner: joining from another device must not undo that
      if (b.gone || a.gone) { if (!a.gone && f.owner === a.id) { a.k = to; b.k = ''; } continue; }
      // both devices are members: one person, so everything goes to one name (the owner's, if one of them is)
      const stay = f.owner === a.id ? a : b, go = stay === a ? b : a;
      for (const x of [...f.flowers, ...f.lanterns, ...f.memories]) if (x.by === go.id) x.by = stay.id;
      if (f.tree?.by === go.id) f.tree.by = stay.id;
      f.members = f.members.filter((m) => m !== go); stay.k = to;
    }
    flush();
  }
  /** everything about one visitor, in every family. A garden they own passes to its longest member, or goes when there is none. */
  function forget(okey: string) {
    for (const f of Object.values(all)) {
      const me = f.members.find((m) => m.k === okey); if (!me) continue;
      const next = f.members.filter((m) => m !== me && !m.gone).sort((x, y) => x.at - y.at)[0];
      if (f.owner === me.id && !next) { const inside = o.inside(f.temple, f.id); delete all[f.id]; for (const x of inside) { o.send(x, { t: 'fam', ev: 'deleted', name: f.name }); o.out(x); } o.close(f.temple, f.id); continue; }
      if (f.owner === me.id) f.owner = next.id;
      takeOut(f, me); for (const x of o.inside(f.temple, f.id)) if (x.okey === okey) o.out(x);
      tell(f, { mem: true });
    }
    flush();
  }
  return { onMessage, find, joined, left, flush, rekey, forget, name: (id: string) => all[id]?.name ?? '', has: (id: string) => Object.hasOwn(all, id), count: () => Object.keys(all).length };
}
