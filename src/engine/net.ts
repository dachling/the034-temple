import type { AvatarLook, PoseId } from './types';

// Wire protocol (JSON). Kept tiny: positions are rounded to 2 decimals.
export type ClientMsg =
  | { t: 'hello'; temple: string; name: string; look: AvatarLook; token?: string; room?: string; owner?: string }
  | { t: 's'; p: [number, number, number]; y: number; a: PoseId; v: number }
  | { t: 'act'; k: string; d?: unknown }
  | { t: 'room'; room: string }
  | { t: 'mkroom'; kind: Exclude<RoomKind, 'public'> }
  | { t: 'ping'; c: number }
  // Phase 6: cooperative practice (lamps together, laps round the pagoda, bowing together)
  // Task 10: the family sanctuary (server/family.ts)
  | { t: 'fam'; k: string; d?: unknown }
  | { t: 'coop'; k: 'get' | 'lamp' | 'lap' | 'bow'; d?: string };

export interface PeerState { id: string; name: string; /** public pseudonym (same as the board's author id) */ au?: string; look: AvatarLook; p: [number, number, number]; y: number; a: PoseId; v: number }

export type ServerMsg =
  | { t: 'welcome'; id: string; token: string; room: string; peers: PeerState[]; rooms: RoomInfo[]; total: number; here?: RoomHere; session?: GroupSession | null; serverTime: number }
  | { t: 'join'; peer: PeerState }
  | { t: 'leave'; id: string }
  | { t: 'snap'; s: [string, number, number, number, number, PoseId, number][] }
  | { t: 'act'; id: string; k: string; d?: unknown }
  | { t: 'counts'; rooms: RoomInfo[]; total: number; here?: RoomHere }
  | { t: 'session'; session: GroupSession | null }
  | { t: 'community'; item: unknown }
  | { t: 'pong'; c: number; s: number }
  | { t: 'error'; msg: string }
  | CoopMsg
  | FamMsg;

/** Phase 6: the room's shared counts, and what just happened (server/coop.ts) */
/** lamps lit today in the whole temple: the Malaysian day and the number */
export interface LampDay { d: string; n: number }
export interface CoopState { day?: LampDay; lamps: number; lampTarget: number; glow: number; laps: number; lapTarget: number; perMin: number }
export interface CoopMsg { t: 'coop'; s?: CoopState; day?: LampDay; k?: 'lamp' | 'lap'; ev?: 'lamp' | 'lap' | 'bowed'; by?: string; done?: 'lamps' | 'laps'; n?: number; rej?: 'slow' | 'far' | 'rest'; with?: string[] }

/** Task 10: what a family garden looks like to this visitor, and what just happened there (server/family.ts) */
export interface FamState {
  id: string; name: string; role: 'owner' | 'member' | 'visitor'; you: string; at: number; tree: { at: number; by: string } | null;
  flowers: { id: string; spot: number; kind: string; at: number; by: string; mine: boolean }[];
  lanterns: { id: string; name: string; color: number; at: number; by: string; mine: boolean }[];
  members: { id: string; name: string; owner: boolean; here: boolean }[]; count: number;
  invites?: Partial<Record<'member' | 'visitor', { code: string; until: number }>>; reported?: number;
}
export interface FamMemory { id: string; text: string; by: string; at: number; mine: boolean; private: boolean; hidden: boolean; reported: boolean }
export interface FamInvite { code: string; role: 'member' | 'visitor'; until: number; name: string; owner: string; n: number }
export type FamMsg = { t: 'fam' } & (
  | { ev: 'state'; s: FamState; did?: string; by?: string; invite?: 'member' | 'visitor'; mem?: boolean }
  | { ev: 'mine'; list: { id: string; name: string; role: 'owner' | 'member' | 'gone'; n: number }[] }
  | { ev: 'mem'; id: string; list: FamMemory[] } | { ev: 'invited'; i: FamInvite } | { ev: 'made'; id: string }
  | { ev: 'gather'; what: 'sit' | 'meditate' | 'photo'; by: string; name: string }
  | { ev: 'deleted' | 'left' | 'removed'; name: string; by?: boolean } | { ev: 'err'; k: string; msg: string });

export interface RoomInfo { id: string; n: number; cap: number }
/** Private rooms (MP-06) are unlisted; their id is the invite code. A quiet room mutes others for meditation. */
export type RoomKind = 'public' | 'private' | 'family' | 'quiet';
export interface RoomHere { id: string; n: number; cap: number; kind: RoomKind; quiet: boolean; /** the family's name, in a family sanctuary */ fam?: string }
export interface GroupSession { kind: 'meditate' | 'chant'; startedAt: number; duration: number; host: string }

type Handler = (m: ServerMsg) => void;

export class Net {
  ws?: WebSocket;
  id = '';
  room = '';
  status: 'offline' | 'connecting' | 'online' = 'offline';
  private retry = 0;
  private hello?: Extract<ClientMsg, { t: 'hello' }>;
  private handlers: Handler[] = [];
  private lastSent = '';
  private lastSentAt = 0;
  private heardAt = 0;
  private timer = 0;
  serverOffset = 0;   // serverTime - Date.now()
  onStatus?: (s: Net['status']) => void;

  constructor(private url: string) {}

  on(h: Handler) { this.handlers.push(h); }

  connect(hello: Extract<ClientMsg, { t: 'hello' }>) {
    this.hello = hello;
    this.open();
  }

  /** The page is looked at again, or the visitor asked: connect now instead of waiting, and notice a line that died unseen. */
  wake() {
    if (!this.hello) return;
    if (this.status === 'offline') { this.retry = 0; this.open(); return; }
    const ws = this.ws, asked = performance.now(); if (this.status !== 'online' || !ws) return;
    this.send({ t: 'ping', c: Date.now() });
    setTimeout(() => { if (this.ws === ws && this.heardAt < asked) { this.ws = undefined; ws.close(); this.setStatus('offline'); this.retry = 0; this.open(); } }, 8000);
  }

  private open() {
    if (!this.hello) return;
    clearTimeout(this.timer);
    this.setStatus('connecting');
    let ws: WebSocket;
    try { ws = new WebSocket(this.url); } catch { this.scheduleRetry(); return; }
    this.ws = ws;
    setTimeout(() => { if (this.ws === ws && this.status === 'connecting') { this.ws = undefined; ws.close(); this.setStatus('offline'); this.scheduleRetry(); } }, 20000); // never answered
    ws.onopen = () => {
      this.retry = 0;
      const token = sessionStorage.getItem('t034.session') ?? undefined;
      ws.send(JSON.stringify({ ...this.hello, token, room: this.room || this.hello!.room }));
    };
    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      this.heardAt = performance.now();
      let m: ServerMsg;
      try { m = JSON.parse(ev.data); } catch { return; }
      if (m.t === 'welcome') {
        this.id = m.id; this.room = m.room;
        sessionStorage.setItem('t034.session', m.token);
        this.serverOffset = m.serverTime - Date.now();
        this.setStatus('online');
      }
      if (m.t === 'pong') this.serverOffset = m.s - (Date.now() + m.c) / 2;
      for (const h of this.handlers) h(m);
    };
    ws.onclose = () => { if (this.ws === ws) { this.setStatus('offline'); this.scheduleRetry(); } };
    ws.onerror = () => ws.close();
  }

  private scheduleRetry() {
    const delay = Math.min(15000, 800 * Math.pow(1.7, this.retry++)) * (0.8 + Math.random() * 0.4);
    clearTimeout(this.timer); this.timer = window.setTimeout(() => this.open(), delay);
  }

  private setStatus(s: Net['status']) { this.status = s; this.onStatus?.(s); }

  send(m: ClientMsg) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }

  /** Rate-limited state push (max 10 Hz, only when changed, keep-alive every 2 s). */
  sendState(p: [number, number, number], y: number, a: PoseId, v: number) {
    const now = performance.now();
    if (now - this.lastSentAt < 100) return;
    const r = (n: number) => Math.round(n * 100) / 100;
    const msg = { t: 's' as const, p: [r(p[0]), r(p[1]), r(p[2])] as [number, number, number], y: r(y), a, v: r(v) };
    const key = JSON.stringify(msg);
    if (key === this.lastSent && now - this.lastSentAt < 2000) return;
    this.lastSent = key; this.lastSentAt = now;
    this.send(msg);
  }

  switchRoom(room: string) { this.room = room; this.send({ t: 'room', room }); }

  serverNow() { return Date.now() + this.serverOffset; }
}
