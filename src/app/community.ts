// Community offerings (lanterns, wishing-tree plaques, lotus lamps, gratitude
// and memorial messages). Talks to the server API; if no server is reachable
// (static preview), falls back to this browser's storage so the feature still works.

export type Kind = 'lantern' | 'plaque' | 'lotus' | 'gratitude' | 'memorial';
export interface Item { id: string; kind: Kind; text: string; name: string; color: number; createdAt: number; author: string; mine?: boolean; reports?: number }

const OWNER_KEY = 't034.owner';
const BLOCK_KEY = 't034.blocked';
const LOCAL_KEY = 't034.localCommunity';

export function ownerToken() {
  let t = localStorage.getItem(OWNER_KEY);
  if (!t) { t = crypto.randomUUID(); localStorage.setItem(OWNER_KEY, t); }
  return t;
}

export function blocked(): string[] { try { return JSON.parse(localStorage.getItem(BLOCK_KEY) ?? '[]'); } catch { return []; } }
export function block(author: string) { const b = new Set(blocked()); b.add(author); localStorage.setItem(BLOCK_KEY, JSON.stringify([...b])); }
export function unblock(author: string) { localStorage.setItem(BLOCK_KEY, JSON.stringify(blocked().filter((a) => a !== author))); }

const OFFLINE = import.meta.env.VITE_OFFLINE === '1';

export class Community {
  online = !OFFLINE;
  constructor(private temple: string) {}

  private headers() { return { 'content-type': 'application/json', 'x-owner': ownerToken() }; }

  private local(): Item[] { try { return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '[]'); } catch { return []; } }
  private saveLocal(items: Item[]) { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(items.slice(-300))); } catch { /* storage unavailable */ } }

  async list(kind?: Kind): Promise<Item[]> {
    try {
      if (OFFLINE) throw new Error('offline');
      const r = await fetch(`/api/community?temple=${this.temple}${kind ? `&kind=${kind}` : ''}`, { headers: this.headers() });
      if (!r.ok) throw new Error(String(r.status));
      this.online = true;
      const items = (await r.json()) as Item[];
      const b = new Set(blocked());
      return items.filter((i) => !b.has(i.author));
    } catch {
      this.online = false;
      return this.local().filter((i) => !kind || i.kind === kind).map((i) => ({ ...i, mine: true }));
    }
  }

  async create(kind: Kind, text: string, name: string, color: number): Promise<Item> {
    if (this.online) {
      const r = await fetch('/api/community', { method: 'POST', headers: this.headers(), body: JSON.stringify({ temple: this.temple, kind, text, name, color }) }).catch(() => null);
      if (r && r.ok) return r.json();
      if (r && r.status !== 404) {
        const e = await r.json().catch(() => ({ error: 'error' }));
        throw new Error(e.error ?? 'error');
      }
      this.online = false;
    }
    const item: Item = { id: crypto.randomUUID(), kind, text: text.slice(0, 200), name: name.slice(0, 24), color, createdAt: Date.now(), author: 'me', mine: true };
    this.saveLocal([...this.local(), item]);
    return item;
  }

  async update(id: string, text: string) {
    if (this.online) {
      const r = await fetch(`/api/community/${id}`, { method: 'PUT', headers: this.headers(), body: JSON.stringify({ text }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? 'error');
      return;
    }
    this.saveLocal(this.local().map((i) => (i.id === id ? { ...i, text } : i)));
  }

  async remove(id: string) {
    if (this.online) { await fetch(`/api/community/${id}`, { method: 'DELETE', headers: this.headers() }); return; }
    this.saveLocal(this.local().filter((i) => i.id !== id));
  }

  async report(id: string, reason: string) {
    if (!this.online) return;
    await fetch(`/api/community/${id}/report`, { method: 'POST', headers: this.headers(), body: JSON.stringify({ reason }) });
  }

  async stats(): Promise<{ incense: number; bells: number; bows: number; visitorsToday: number } | null> {
    if (OFFLINE) return null;
    try { const r = await fetch(`/api/stats?temple=${this.temple}`); return r.ok ? r.json() : null; } catch { return null; }
  }
}

// Private reflection journal: never leaves the device.
export interface JournalEntry { id: string; text: string; at: number }
const J_KEY = 't034.journal';
export const Journal = {
  all(): JournalEntry[] { try { return JSON.parse(localStorage.getItem(J_KEY) ?? '[]'); } catch { return []; } },
  save(list: JournalEntry[]) { localStorage.setItem(J_KEY, JSON.stringify(list)); },
  add(text: string) { const l = Journal.all(); l.unshift({ id: crypto.randomUUID(), text, at: Date.now() }); Journal.save(l); },
  edit(id: string, text: string) { Journal.save(Journal.all().map((e) => (e.id === id ? { ...e, text } : e))); },
  remove(id: string) { Journal.save(Journal.all().filter((e) => e.id !== id)); },
};
