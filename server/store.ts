import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// Persistence layer. Default: a single JSON file with debounced atomic writes —
// enough for one small server and zero running cost. The interface is kept
// narrow so it can be swapped for PostgreSQL (see ARCHITECTURE.md) without
// touching the HTTP or WebSocket code.

export interface Item {
  id: string; temple: string; kind: string; text: string; name: string; color: number; createdAt: number; updatedAt?: number;
  ownerHash: string; author: string; ipHash: string; reports: { reason: string; by: string; at: number }[]; hidden?: boolean;
}
interface Data { items: Item[]; stats: Record<string, Record<string, number>>; days: Record<string, string> }

const REPORTS_TO_HIDE = 3;

export class Store {
  private d: Data = { items: [], stats: {}, days: {} };
  private timer: NodeJS.Timeout | null = null;
  constructor(private file: string) {
    try { this.d = { ...this.d, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch { /* first run */ }
  }
  private save() {
    if (this.timer) return;
    this.timer = setTimeout(() => this.flush(), 1500);
  }
  flush() {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.d));
    fs.renameSync(tmp, this.file);
  }
  count() { return this.d.items.length; }
  list(temple: string, kind?: string) {
    return this.d.items.filter((i) => i.temple === temple && !i.hidden && (!kind || i.kind === kind)).slice(-300);
  }
  get(id: string) { return this.d.items.find((i) => i.id === id); }
  add(x: Omit<Item, 'id' | 'createdAt' | 'reports'>) {
    const it: Item = { ...x, id: crypto.randomUUID(), createdAt: Date.now(), reports: [] };
    this.d.items.push(it);
    if (this.d.items.length > 50000) this.d.items.splice(0, this.d.items.length - 50000);
    this.save(); return it;
  }
  update(id: string, text: string) { const it = this.get(id); if (it) { it.text = text; it.updatedAt = Date.now(); this.save(); } }
  remove(id: string) { this.d.items = this.d.items.filter((i) => i.id !== id); this.save(); }
  /** a visitor's second device joins the first: what it offered is theirs on both (the public pseudonym on it stays) */
  rekey(from: string, to: string) { let n = 0; for (const i of this.d.items) if (i.ownerHash === from) { i.ownerHash = to; n++; } if (n) this.save(); return n; }
  removeAll(ownerHash: string) { const n = this.d.items.length; this.d.items = this.d.items.filter((i) => i.ownerHash !== ownerHash); if (n !== this.d.items.length) this.save(); return n - this.d.items.length; }
  report(id: string, reason: string, by: string) {
    const it = this.get(id); if (!it || it.reports.some((r) => r.by === by)) return;
    it.reports.push({ reason, by, at: Date.now() });
    if (it.reports.length >= REPORTS_TO_HIDE) it.hidden = true; // held for review
    this.save();
  }
  reported() { return this.d.items.filter((i) => i.reports.length || i.hidden); }
  moderate(id: string, action: 'hide' | 'restore' | 'delete') {
    if (action === 'delete') return this.remove(id);
    const it = this.get(id); if (!it) return;
    it.hidden = action === 'hide'; if (action === 'restore') it.reports = [];
    this.save();
  }
  bump(temple: string, key: string) { const s = (this.d.stats[temple] ??= {}); s[key] = (s[key] ?? 0) + 1; this.save(); }
  stats(temple: string) { const s = this.d.stats[temple] ?? {}; return { incense: s.incense ?? 0, bells: s.bells ?? 0, bows: s.bows ?? 0, koi: s.koi ?? 0, visitorsToday: s.visitorsToday ?? 0 }; }
}
