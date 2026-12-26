import type { ActivityRunner } from '../engine/activity';
import type { SoundEngine } from '../engine/audio';
import type { CoopMsg, CoopState, LampDay, Net, PeerState } from '../engine/net';
import type { ZoneDef } from '../engine/types';
import type { World } from '../engine/world';
import { t } from '../engine/i18n';
import { COOP, COOP_ZONE } from '../temples/the034/coop';

// Phase 6: cooperative practice in the visitor's room (server-relayed, see server/coop.ts).
//  · 共燃心灯: light lamps on the shared stand in the Main Buddha Hall; the room's count is kept for the day.
//  · 绕塔: clockwise laps round the pagoda (walked or with the 🔄 action) add to the room's shared count.
//  · Bowing together: bows at the same altar within a few seconds of another visitor's bring a soft bowl.
// Mute, block and quiet rooms (MP-06) are respected: a muted or blocked visitor is never named, a blocked one is
// not counted, and in a quiet room nothing from others makes a sound.

export interface CoopHost {
  net: Net; world: World; runner: ActivityRunner; sound: SoundEngine;
  toast: (msg: string, ms?: number) => void;
  stamp: (key: string) => boolean;
  zone: () => ZoneDef | null;
  pos: () => { x: number; z: number };
  /** a visitor in this room, and whether they are muted / blocked on this device */
  peer: (id: string) => { state: PeerState; muted: boolean; blocked: boolean } | undefined;
  /** true in a quiet room */
  quiet: () => boolean;
}

/** Counts clockwise turns round the pagoda (seen from above: north, east, south, west). Leaving the ring resets it. */
export class LapTracker {
  private last: number | null = null;
  acc = 0;
  /** feed a position; true when a full clockwise lap has just been completed */
  step(x: number, z: number): boolean {
    const [cx, cz] = COOP.pagoda, d = Math.hypot(x - cx, z - cz);
    if (d < COOP.ringMin || d > COOP.ringMax) { this.last = null; this.acc = 0; return false; }
    const a = Math.atan2(x - cx, -(z - cz)); // grows clockwise, the same angle the 🔄 walk uses
    if (this.last !== null) {
      let da = a - this.last; da = Math.atan2(Math.sin(da), Math.cos(da));
      this.acc = Math.max(-Math.PI * 2, this.acc + da); // walking the other way never counts
    }
    this.last = a;
    if (this.acc >= Math.PI * 2) { this.acc -= Math.PI * 2; return true; }
    return false;
  }
}

export class Coop {
  s: CoopState | null = null;
  day: LampDay | null = null;
  laps = new LapTracker();
  private bar: HTMLDivElement;
  private verse: HTMLDivElement;
  private glowTimer = 0;
  private bowSpec: unknown = null;
  private bowSent = 0;
  private bowSeen = '';
  private bowSeenAt = 0;
  /** what happened lately, for the tests */
  log: string[] = [];

  constructor(private h: CoopHost) {
    this.bar = document.createElement('div');
    this.bar.id = 'coop-bar'; this.bar.className = 'coop-bar'; this.bar.hidden = true;
    this.bar.setAttribute('role', 'status');
    this.verse = document.createElement('div');
    this.verse.id = 'coop-verse'; this.verse.className = 'coop-verse'; this.verse.hidden = true;
    this.verse.setAttribute('role', 'status');
    document.body.append(this.bar, this.verse);
    h.net.on((m) => { if (m.t === 'coop') this.onMsg(m); });
    setInterval(() => this.tick(), 200);
  }

  private flames() { return this.h.world.apis.lampFlames as undefined | { set: (n: number, glow?: boolean) => void; state: () => { lit: number; glow: boolean; shown: number; halo: boolean } }; }
  private setState(s: CoopState) {
    this.s = { ...s };
    clearTimeout(this.glowTimer);
    if (s.glow > 0) {
      this.flames()?.set(s.lampTarget, true);
      this.glowTimer = window.setTimeout(() => { if (this.s) { this.s.lamps = 0; this.s.glow = 0; } this.flames()?.set(0, false); this.render(); }, s.glow);
    } else this.flames()?.set(s.lamps, false);
    this.render();
  }

  /** lamps lit today in the whole temple, or null while the server cannot be asked. A new Malaysian day starts at 0. */
  today(): number | null {
    if (this.h.net.status !== 'online' || !this.day) return null;
    return this.day.d === new Date(this.h.net.serverNow() + 8 * 3600e3).toISOString().slice(0, 10) ? this.day.n : 0;
  }

  onMsg(m: CoopMsg) {
    const day = m.day ?? m.s?.day;
    if (day) this.day = day;
    if (m.s) this.setState(m.s);
    const s = this.s, me = this.h.net.id;
    if (m.rej) {
      this.log.push('rej:' + m.k + ':' + m.rej);
      if (m.k === 'lamp') this.h.toast(t('coop.' + m.rej, { n: s?.perMin ?? COOP.lampsPerMinute }));
      return;
    }
    if (m.ev === 'lamp' && s) {
      const vars = { n: s.lamps, total: s.lampTarget };
      if (m.by === me) { this.log.push('lamp:me'); if (!m.done) this.h.toast('🪔 ' + t('coop.lit', vars)); }
      else {
        this.log.push('lamp:peer');
        const p = m.by ? this.h.peer(m.by) : undefined;
        const near = this.h.zone()?.id === COOP_ZONE.id || this.h.zone()?.id === 'mahavira';
        // named only when the visitor is neither muted nor blocked here; a quiet room carries no sound from others
        if (p && !p.blocked && !p.muted && !m.done) this.h.toast('🪔 ' + t('coop.peerLit', { ...vars, name: p.state.name }));
        else if (near && !p?.blocked && !m.done) this.h.toast('🪔 ' + t('coop.someoneLit', vars));
        if (near && !p?.blocked && !p?.muted && !this.h.quiet()) this.h.sound.bead();
      }
    }
    if (m.ev === 'lap' && s && !m.done) {
      this.log.push('lap:' + (m.by === me ? 'me' : 'peer'));
      if (m.by === me || this.h.zone()?.id === 'pagoda') this.h.toast('🔄 ' + t('coop.lap', { n: s.laps, total: s.lapTarget }));
    }
    if (m.done && s) this.complete(m.done, m.by === me);
    if (m.ev === 'bowed' && Array.isArray(m.with)) {
      const others = m.with.map((id) => this.h.peer(id)).filter((p) => p && !p.blocked);
      if (!others.length) return;
      const key = m.with.slice().sort().join(',');
      const now = performance.now();
      if (key === this.bowSeen && now - this.bowSeenAt < 60e3) return; // the same companions: once a minute is enough
      this.bowSeen = key; this.bowSeenAt = now;
      this.log.push('bowed:' + others.length);
      this.h.toast('🙏 ' + (others.length === 1 ? t('coop.bowed1') : t('coop.bowedN', { n: others.length })), 5000);
      if (!this.h.quiet() && others.some((p) => !p!.muted)) this.h.sound.bowl();
    }
  }

  /** the room reached its target: a verse and a passport seal for everyone present */
  private complete(what: 'lamps' | 'laps', mine: boolean) {
    const s = this.s!;
    this.log.push('done:' + what);
    this.h.stamp(what === 'lamps' ? 'do:lampsTogether' : 'do:pagodaTogether');
    if (mine || !this.h.quiet()) this.h.sound.bowl();
    const total = what === 'lamps' ? s.lampTarget : s.lapTarget;
    this.verse.innerHTML = '';
    const p1 = document.createElement('p'); p1.className = 'coop-done'; p1.textContent = t(what === 'lamps' ? 'coop.lampsDone' : 'coop.lapsDone', { total });
    const p2 = document.createElement('p'); p2.className = 'coop-text'; p2.textContent = t(what === 'lamps' ? 'coop.lampsVerse' : 'coop.lapsVerse');
    const p3 = document.createElement('p'); p3.className = 'coop-src'; p3.textContent = '— ' + t(what === 'lamps' ? 'coop.lampsSource' : 'coop.lapsSource');
    this.verse.append(p1, p2, p3);
    this.verse.hidden = false; this.verse.classList.remove('fade');
    clearTimeout((this.verse as any)._t);
    (this.verse as any)._t = setTimeout(() => { this.verse.classList.add('fade'); (this.verse as any)._t = setTimeout(() => (this.verse.hidden = true), 1200); }, 9000);
  }

  // ------------------------------------------------------------------ the practices
  /** 🪔 light a lamp on the stand: kneel, light it, and the server adds it to the room's count */
  lightLamp(more: { duration?: number; hint?: string; onFrame?: (dt: number, el: number) => void; onEnd?: (done: boolean) => void } = {}) {
    if (this.h.net.status !== 'online') { this.h.toast(t('coop.offline')); return false; }
    if (this.s?.glow) { this.h.toast(t('coop.rest')); return false; }
    this.h.runner.start({
      id: 'lamps', title: t('coop.lampTitle'), pose: 'kneel', duration: more.duration ?? 3, stand: COOP_ZONE.stand, face: COOP_ZONE.face,
      status: () => more.hint ?? t('coop.lampHint'), onFrame: more.onFrame,
      onEnd: (done) => { more.onEnd?.(done); if (done) { this.h.sound.sticks(); this.h.net.send({ t: 'coop', k: 'lamp' }); } },
    });
    return true;
  }
  /** a lap round the pagoda (sent by the lap tracker; the server checks where the visitor is and how fast) */
  lap() { this.h.net.send({ t: 'coop', k: 'lap' }); }

  private tick() {
    const p = this.h.pos();
    if (this.h.net.status === 'online' && this.laps.step(p.x, p.z)) this.lap();
    // bows and prostrations at an altar: tell the room, so bows together can be noticed
    const r = this.h.runner, spec = r.spec, z = this.h.zone();
    if (spec && (spec.id === 'bow' || spec.id === 'prostrate') && r.state === 'running' && z && z.actions.some((a) => a === 'candle' || a === 'kneel' || a === 'prostrate108')) {
      const now = performance.now();
      if (spec !== this.bowSpec || now - this.bowSent > 5000) { this.bowSpec = spec; this.bowSent = now; this.h.net.send({ t: 'coop', k: 'bow', d: z.id }); }
    } else if (!spec) this.bowSpec = null;
    this.render();
  }

  private render() {
    const z = this.h.zone()?.id, s = this.s;
    let text = '';
    if (s && this.h.net.status === 'online') {
      if (z === COOP_ZONE.id) text = s.glow ? '🪔 ' + t('coop.glowBar', { total: s.lampTarget }) : '🪔 ' + t('lamps.bar', { day: this.today() ?? 0, n: s.lamps, total: s.lampTarget });
      else if (z === 'pagoda') text = '🔄 ' + t('coop.lapBar', { n: s.laps, total: s.lapTarget });
    }
    if (this.bar.textContent !== text) this.bar.textContent = text;
    this.bar.hidden = !text;
    if (z === COOP_ZONE.id && text) this.bar.title = t('coop.solo'); else this.bar.removeAttribute('title');
  }

  /** a fresh tracker fed a walk round the pagoda: how many laps it counts (the tests check the direction rule) */
  simulateLaps(clockwise: boolean, turns = 1.2, r = 9) {
    const tr = new LapTracker(); let n = 0;
    const [cx, cz] = COOP.pagoda, steps = Math.round(turns * 48);
    for (let i = 0; i <= steps; i++) { const a = ((clockwise ? 1 : -1) * i * Math.PI * 2) / 48; if (tr.step(cx + Math.sin(a) * r, cz - Math.cos(a) * r)) n++; }
    return n;
  }
  info() { return { today: this.today(), s: this.s, flames: this.flames()?.state() ?? null, bar: this.bar.hidden ? '' : this.bar.textContent, verse: this.verse.hidden ? '' : this.verse.textContent, log: [...this.log] }; }
}
