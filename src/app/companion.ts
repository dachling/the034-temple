import type { ActivityRunner } from '../engine/activity';
import type { SoundEngine } from '../engine/audio';
import { COATS, isCompanionId, type CompanionId, type Companions } from '../engine/companions';
import { t } from '../engine/i18n';
import type { PalGarden } from '../engine/pal-brain';
import { BOND_LEVELS, COMPANION_NAMES, COMPANION_ORDER } from '../temples/the034/companions';

// Phase 5: the visitor's animal companion. Kept on the device: which animal, the name its person gave it, and the dates
// it was patted. Only the animal's id is sent, so visitors in the same room see it walk along but never read its name.
// One pat a day deepens the bond (new friends → good friends → inseparable). It never needs feeding and never leaves.

const KEY = 't034.companion';
const FACE = { cat: '🐱', puppy: '🐶', rabbit: '🐰' } as const;
export const NAME_MAX = 20;
/** A name as typed, tidied: no control or direction-changing characters, single spaces, at most 20 letters. */
export const tidyName = (s: unknown) => (typeof s !== 'string' ? '' : [...s.normalize('NFC').replace(/[\p{Cc}\p{Zl}\p{Zp}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim());

/** name: the visitor's own words when `free`; otherwise (companions named before v1.9) a key of COMPANION_NAMES */
interface CompanionState { cid: CompanionId | null; name: string; free?: boolean; days: string[]; since: string | null }
const EMPTY = (): CompanionState => ({ cid: null, name: 'fu', days: [], since: null });
/** where the camera normally looks: the visitor's shoulders */
const UPRIGHT = { x: 0, y: 1.3, z: 0 };
const isKey = (n: unknown): n is string => (COMPANION_NAMES as readonly unknown[]).includes(n);

export interface CompanionHost {
  pals: Companions; runner: ActivityRunner; sound: SoundEngine;
  /** the visitor's position and facing (to turn towards the companion), and their right hand */
  me: () => { x: number; z: number; setYaw: (y: number) => void; reach: (r: '' | 'pet' | 'throw') => void; moving: () => boolean };
  /** the camera behind the visitor, so that both of them can be seen while they are together */
  view: { yaw: number; pitch: number; dist: number; readonly first: boolean; readonly focus: { x: number; y: number; z: number } }; reduced: () => boolean;
  toast: (msg: string, ms?: number) => void;
  modal: (html: string) => void; closeModal: () => void; esc: (s: string) => string;
  today: () => string;
  /** tell the room (the animal's id, or '' when it leaves; 'pat' for a pat) */
  send: (k: 'companion' | 'cpat', d?: string) => void;
  /** the action bar changed (the Pat button appears or goes) */
  changed: () => void;
}

export class Companion {
  s: CompanionState;
  private sure = false;
  /** after playing or feeding (a pat is reported by the activity runner); taking a photograph together */
  onCare?: () => void; onPhoto?: () => void; canPhoto?: () => boolean;

  constructor(private h: CompanionHost) {
    this.s = this.load();
    h.pals.set('me', this.s.cid, true); this.wire();
  }
  private wire() {
    const m = this.h.pals.mine; if (!m) return;
    m.onThrow = () => { this.h.me().reach('throw'); setTimeout(() => this.h.me().reach(''), 450); this.h.sound.rustle(); };
    m.onToy = () => this.h.sound.rustle();
  }

  private load(): CompanionState {
    try {
      const p = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (!p || typeof p !== 'object' || !isCompanionId(p.cid)) return EMPTY();
      const days = Array.isArray(p.days) ? p.days.filter((d: unknown) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-400) : [];
      const own = p.free === true ? tidyName(p.name) : '';
      return { cid: p.cid, ...(own ? { name: own, free: true } : { name: isKey(p.name) ? p.name : 'fu' }), days, since: typeof p.since === 'string' ? p.since : null };
    } catch { return EMPTY(); }
  }
  /** what another device changed has arrived (src/sync): the same animal stays where it is, a different one comes instead */
  reload() {
    const was = this.s.cid; this.s = this.load();
    if (this.s.cid !== was) { this.h.pals.set('me', null); this.h.pals.set('me', this.s.cid, true); this.wire(); this.h.send('companion', this.s.cid ?? ''); }
    this.h.changed();
  }
  private save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* storage full or disabled */ } }

  /** the companion's name: as its person wrote it, or one of the six suggested names in the current language */
  name() { return this.s.free ? this.s.name : t('comp.name.' + this.s.name); }
  kind() { return this.s.cid ? COATS[this.s.cid].kind : 'cat'; }
  face() { return FACE[this.kind()]; }
  toyIcon() { return { cat: '🧶', puppy: '🎾', rabbit: '🥕' }[this.kind()]; }
  bondDays() { return new Set(this.s.days).size; }
  /** 0 just met, 1 new friends, 2 good friends, 3 inseparable */
  level(n = this.bondDays()) { return BOND_LEVELS.filter((k) => n >= k).length; }
  pattedToday() { return this.s.days.includes(this.h.today()); }
  /** the id sent in the avatar look */
  lookId() { return this.s.cid ?? ''; }
  /** where it is now (null: none, or not drawn yet) */
  where() { const p = this.h.pals.info().find((x) => x.owner === 'me'); return p?.visible ? { x: p.x, z: p.z } : null; }
  staying() { return this.h.pals.mine?.staying ?? false; }

  info() { return { ...this.s, shown: this.name(), staying: this.staying(), bond: this.bondDays(), level: this.level(), pattedToday: this.pattedToday(), today: this.h.today(), pals: this.h.pals.info(), tris: this.h.pals.tris() }; }

  /** `name`: free text; a key of the suggested names (as `key`) follows the site's language */
  adopt(cid: CompanionId, name = '', key?: string) {
    if (!isCompanionId(cid)) return;
    const own = tidyName(name);
    this.s = { cid, ...(own ? { name: own, free: true } : { name: isKey(key) ? key : 'fu' }), days: [], since: this.h.today() };
    this.save();
    this.h.pals.set('me', null); this.h.pals.set('me', cid, true); this.wire();
    this.h.send('companion', cid);
    this.h.sound.bowl();
    this.h.toast('🐾 ' + t('comp.adopted', { name: this.name() }), 6000);
    this.h.changed();
    // it comes to say hello as soon as it is in the temple
    let n = 0; const hello = () => { if (this.where()) this.greet(true); else if (n++ < 60) setTimeout(hello, 100); }; hello();
  }
  rename(name: string) {
    const own = tidyName(name); if (!own || !this.s.cid) return false;
    this.s.name = own; this.s.free = true; this.save(); this.h.toast('🐾 ' + t('pal.renamed', { name: own })); this.h.changed(); return true;
  }

  release() {
    const name = this.name();
    this.s = EMPTY(); this.save();
    this.h.pals.set('me', null);
    this.h.send('companion', '');
    this.h.toast('🐾 ' + t('comp.farewell', { name }), 6000);
    this.h.changed();
  }

  // ------------------------------------------------------------------ together
  greet(front = false) { this.h.pals.mine?.greet(front); }
  garden(g: PalGarden | null) { this.h.pals.mine?.setGarden(g); }
  follow() { const m = this.h.pals.mine; if (!m) return; m.call(); this.h.toast(this.face() + ' ' + t('pal.coming', { name: this.name() })); }
  stay() { const m = this.h.pals.mine; if (!m) return; m.stay(); this.h.toast(this.face() + ' ' + t('pal.staying', { name: this.name() })); }
  /** a place d metres from the animal, on the visitor's side of it */
  spotBy(pal: { x: number; z: number }, d: number): [number, number] {
    const me = this.h.me(), k = Math.hypot(me.x - pal.x, me.z - pal.z) || 1;
    return [pal.x + ((me.x - pal.x) / k) * d, pal.z + ((me.z - pal.z) / k) * d];
  }
  /** turn the camera gently; the visitor can take it back at any time by dragging */
  private look(yaw: number | null, pitch: number, dist: number, at: { x: number; y: number; z: number }) {
    const v = this.h.view, from = { yaw: v.yaw, pitch: v.pitch, dist: v.dist }, f0 = { x: v.focus.x, y: v.focus.y, z: v.focus.z }, n = ++this.turning; let t0 = 0;
    const set = (k: number) => { if (yaw !== null) v.yaw = from.yaw + Math.atan2(Math.sin(yaw - from.yaw), Math.cos(yaw - from.yaw)) * k; v.pitch = from.pitch + (pitch - from.pitch) * k; v.dist = from.dist + (dist - from.dist) * k; for (const c of ['x', 'y', 'z'] as const) v.focus[c] = f0[c] + (at[c] - f0[c]) * k; };
    if (this.h.reduced()) { set(1); return; }
    const step = (now: number) => { if (n !== this.turning) return; t0 ||= now; const k = Math.min(1, (now - t0) / 900); set(k * k * (3 - 2 * k)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  private turning = 0;
  /** the visitor's own camera, to give back afterwards */
  private back: { pitch: number; dist: number } | null = null;
  private turnTo() { const me = this.h.me(), p = this.where(); if (p) me.setYaw(Math.atan2(p.x - me.x, p.z - me.z)); return p; }
  /** the animal stops, the visitor walks up to it, then `spec` begins */
  private together(id: string, title: string, pose: 'kneel' | 'idle', duration: number, status: () => string, start: () => void, frame: (el: number) => void, end: (done: boolean) => void) {
    const pal = this.where(), me = this.h.me();
    const go = !!pal && Math.hypot(pal.x - me.x, pal.z - me.z) > 1.35;
    this.h.pals.mine?.hold();
    const back = this.back ??= { pitch: this.h.view.pitch, dist: this.h.view.dist };
    this.h.runner.start({
      id, title, pose, duration, status, ...(go ? { stand: this.spotBy(pal!, 0.62) } : {}),
      
      onStart: () => {
        start();
        // from the side, a little in front: the visitor and the animal face each other across the picture
        const p = this.where(), m = this.h.me(); if (!p) return;
        const to = Math.atan2(p.x - m.x, p.z - m.z), a = to + 1.5, b = to - 1.5, near = (y: number) => Math.abs(Math.atan2(Math.sin(y - this.h.view.yaw), Math.cos(y - this.h.view.yaw)));
        if (this.h.view.first) { this.look(to + Math.PI, 0.6, back.dist, UPRIGHT); return; }
        // a tall phone screen is narrow: stand further back, and look at the space between the two
        const tall = window.innerHeight > window.innerWidth ? 1.35 : 1, play = id === 'companionPlay';
        this.look(near(a) < near(b) ? a : b, 0.36, (play ? 4.8 : 3.3) * tall, { x: (p.x - m.x) * 0.45, y: 0.05, z: (p.z - m.z) * 0.45 });
      },
      onFrame: (_dt, el) => frame(el), onEnd: (done) => { this.h.me().reach(''); this.back = null; this.look(null, back.pitch, back.dist, UPRIGHT); end(done); },
    });
  }

  /** Walk up, kneel and stroke it: hearts for everyone nearby; the first pat of the day deepens the bond. */
  pat() {
    if (!this.s.cid) { this.openPanel(); return; }
    const name = this.name(), kind = this.kind();
    this.together('companionPat', t('comp.patTitle', { name }), 'kneel', 4.4, () => t('comp.patHint'), () => {
      const pal = this.turnTo(), me = this.h.me();
      me.reach('pet');
      this.h.pals.react('me');
      this.h.send('cpat');
      this.h.sound[kind === 'puppy' ? 'yip' : 'purr']({ x: pal?.x ?? me.x, y: 0.4, z: pal?.z ?? me.z });
      this.h.toast(this.face() + ' ' + t('comp.patted.' + kind, { name }));
    }, () => { this.turnTo(); }, (done) => {
      if (!done || this.pattedToday()) return;
      const before = this.level();
      this.s.days.push(this.h.today()); this.save();
      const after = this.level();
      if (after > before) this.h.toast('💛 ' + t('comp.levelUp', { name, level: t('comp.level' + after) }), 6000);
    });
  }

  play() {
    if (!this.s.cid) { this.openPanel(); return; }
    const name = this.name(), m = this.h.pals.mine; if (!m) return;
    this.together('companionPlay', t('pal.playTitle', { name }), 'idle', 32, () => t('pal.play.' + this.kind()), () => { this.turnTo(); m.play(); if (this.kind() === 'puppy') this.h.sound.yip({ ...this.where()!, y: 0.4 }); },
      (el) => { this.turnTo(); if (el > 1 && !m.playing()) this.h.runner.stop(false); },
      (done) => { if (!done) return; this.h.toast(this.face() + ' ' + t('pal.played', { name })); this.onCare?.(); });
  }

  feed() {
    if (!this.s.cid) { this.openPanel(); return; }
    const name = this.name(), m = this.h.pals.mine; if (!m) return;
    this.together('companionFeed', t('pal.feedTitle', { name }), 'kneel', 10.4, () => t('pal.feedHint'), () => { this.turnTo(); m.fed(); this.h.sound.plop({ ...this.where()!, y: 0.1 }); }, () => undefined,
      (done) => { if (!done) return; this.h.toast(this.face() + ' ' + t('pal.fed', { name })); this.onCare?.(); });
  }

  /** the Pat button for the action bar, when the visitor has a companion */
  actionButton() {
    if (!this.s.cid) return '';
    return `<button class="act zone" data-a="companionPat"><span class="ico">🐾</span>${this.h.esc(t('action.companionPat', { name: this.name() }))}</button><span class="act-sep"></span>`;
  }

  openPanel() {
    const e = this.h.esc, s = this.s;
    this.sure = false;
    let body: string;
    const field = (value: string) => `<label for="c-name">${e(t('comp.nameLabel'))}</label><br>
      <input id="c-name" class="pal-name" type="text" maxlength="${NAME_MAX}" autocomplete="off" spellcheck="false" enterkeyhint="done" value="${e(value)}" placeholder="${e(t('pal.nameHint'))}">`;
    if (!s.cid) {
      const kinds = COMPANION_ORDER.map((k, i) => `<label class="pal-card"><input type="radio" name="c-kind" value="${k}"${i === 0 ? ' checked' : ''}>
        <img src="/companions/${k}.webp" alt="" width="124" height="124" loading="lazy"><b>${e(t('comp.kind.' + k))}</b></label>`).join('');
      const names = COMPANION_NAMES.map((n) => `<button type="button" class="ghost" data-idea="${n}">${e(t('comp.name.' + n))}</button>`).join('');
      body = `<div class="pal-pick" role="radiogroup" aria-labelledby="c-choose">${kinds}</div>
        <div>${field('')}<div class="pal-ideas" role="group" aria-label="${e(t('pal.ideas'))}">${names}</div></div>
        <p><button class="primary" id="c-adopt">🐾 ${e(t('pal.adopt'))}</button></p>`;
    } else {
      const n = this.bondDays(), lv = this.level(n);
      body = `<div class="garden-plot companion-card" data-cid="${e(s.cid)}" data-level="${lv}">
        <p><b>${e(this.name())}</b> · ${e(t('comp.kind.' + s.cid))}</p>
        <p>${'💛'.repeat(lv)}${'🤍'.repeat(3 - lv)} ${e(t('comp.level' + lv))} · <span class="small">${e(t('comp.bond', { n }))}</span></p>
        <p class="small">${e(t('comp.care'))}</p>
        <div class="row gap wrap">${this.pattedToday() ? `<span class="small" id="c-patted">${e(t('comp.pattedToday'))}</span>` : `<button class="primary" id="c-pat">🐾 ${e(t('action.companionPat', { name: this.name() }))}</button>`}
          <button class="ghost" id="c-play">${this.toyIcon()} ${e(t('pal.play'))}</button><button class="ghost" id="c-feed">🥣 ${e(t('pal.feed'))}</button>
          ${this.canPhoto?.() ? `<button class="ghost" id="c-photo">📷 ${e(t('pal.photo'))}</button>` : ''}</div>
        <details><summary>${e(t('pal.rename'))}</summary><p>${field(this.name())} <button class="ghost" id="c-rename">${e(t('pal.save'))}</button></p></details>
        <p><button class="ghost" id="c-bye">${e(t('comp.goodbye'))}</button></p></div>`;
    }
    this.h.modal(`<div class="garden companion"><h2 id="c-choose">🐾 ${e(t(s.cid ? 'comp.title' : 'pal.chooseTitle'))}</h2>
      <p class="small">${e(t('comp.intro'))}</p>${body}
      <p class="tiny muted">${e(t('comp.private'))}</p></div>`);
    const $ = (id: string) => document.getElementById(id) as HTMLElement | null;
    const input = $('c-name') as HTMLInputElement | null;
    let idea = ''; // a suggested name that was pressed and not changed: it stays translated in every language
    document.querySelectorAll<HTMLButtonElement>('[data-idea]').forEach((b) => (b.onclick = () => { idea = b.dataset.idea!; input!.value = t('comp.name.' + idea); }));
    if (input) input.oninput = () => { idea = ''; };
    const ad = $('c-adopt');
    if (ad) ad.onclick = () => {
      const cid = document.querySelector<HTMLInputElement>('input[name="c-kind"]:checked')?.value;
      if (!isCompanionId(cid)) return;
      const key = idea && input?.value === t('comp.name.' + idea) ? idea : undefined;
      this.h.closeModal(); this.adopt(cid, key ? '' : input?.value, key);
    };
    if (input && ad) input.onkeydown = (ev) => { if (ev.key === 'Enter' && !ev.isComposing) ad.click(); };
    const on = (id: string, fn: () => void) => { const b = $(id); if (b) b.onclick = () => { this.h.closeModal(); fn(); }; };
    on('c-pat', () => this.pat()); on('c-play', () => this.play()); on('c-feed', () => this.feed()); on('c-photo', () => this.onPhoto?.());
    const rn = $('c-rename'); if (rn) rn.onclick = () => { if (this.rename(input!.value)) this.openPanel(); };
    const b = $('c-bye');
    if (b) b.onclick = () => {
      if (!this.sure) { this.sure = true; b.textContent = t('comp.goodbyeSure', { name: this.name() }); return; }
      this.release(); this.openPanel();
    };
  }
}
