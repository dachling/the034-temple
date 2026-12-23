import type { ActivityRunner } from '../engine/activity';
import type { SoundEngine } from '../engine/audio';
import { COATS, isCompanionId, type CompanionId, type Companions } from '../engine/companions';
import { t } from '../engine/i18n';
import { BOND_LEVELS, COMPANION_NAMES, COMPANION_ORDER } from '../temples/the034/companions';

// Phase 5: the visitor's animal companion. Kept on the device (which animal, its name from a fixed list, the
// Malaysian dates it was patted); only the animal's id is sent, so visitors in the same room see it walk along.
// One pat a day deepens the bond (new friends → good friends → inseparable). It never needs feeding and never leaves.

const KEY = 't034.companion';
type NameKey = (typeof COMPANION_NAMES)[number];
interface CompanionState { cid: CompanionId | null; name: NameKey; days: string[]; since: string | null }
const EMPTY = (): CompanionState => ({ cid: null, name: 'fu', days: [], since: null });

export interface CompanionHost {
  pals: Companions; runner: ActivityRunner; sound: SoundEngine;
  /** the visitor's position and facing (to turn towards the companion when patting) */
  me: () => { x: number; z: number; setYaw: (y: number) => void };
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

  constructor(private h: CompanionHost) {
    this.s = this.load();
    h.pals.set('me', this.s.cid, true);
  }

  private load(): CompanionState {
    try {
      const p = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (!p || typeof p !== 'object' || !isCompanionId(p.cid)) return EMPTY();
      const days = Array.isArray(p.days) ? p.days.filter((d: unknown) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-400) : [];
      return { cid: p.cid, name: COMPANION_NAMES.includes(p.name) ? p.name : 'fu', days, since: typeof p.since === 'string' ? p.since : null };
    } catch { return EMPTY(); }
  }
  private save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* storage full or disabled */ } }

  /** the companion's name in the current language */
  name() { return t('comp.name.' + this.s.name); }
  bondDays() { return new Set(this.s.days).size; }
  /** 0 just met, 1 new friends, 2 good friends, 3 inseparable */
  level(n = this.bondDays()) { return BOND_LEVELS.filter((k) => n >= k).length; }
  pattedToday() { return this.s.days.includes(this.h.today()); }
  /** the id sent in the avatar look */
  lookId() { return this.s.cid ?? ''; }

  info() { return { ...this.s, bond: this.bondDays(), level: this.level(), pattedToday: this.pattedToday(), today: this.h.today(), pals: this.h.pals.info(), tris: this.h.pals.tris() }; }

  adopt(cid: CompanionId, name: NameKey = 'fu') {
    if (!isCompanionId(cid)) return;
    this.s = { cid, name: COMPANION_NAMES.includes(name) ? name : 'fu', days: [], since: this.h.today() };
    this.save();
    this.h.pals.set('me', cid, true);
    this.h.send('companion', cid);
    this.h.sound.bowl();
    this.h.toast('🐾 ' + t('comp.adopted', { name: this.name() }), 6000);
    this.h.changed();
  }

  release() {
    const name = this.name();
    this.s = EMPTY(); this.save();
    this.h.pals.set('me', null);
    this.h.send('companion', '');
    this.h.toast('🐾 ' + t('comp.farewell', { name }), 6000);
    this.h.changed();
  }

  /** Kneel and pat: hearts for everyone nearby; the first pat of the day deepens the bond. */
  pat() {
    if (!this.s.cid) { this.openPanel(); return; }
    const name = this.name(), cat = COATS[this.s.cid].kind === 'cat';
    this.h.runner.start({
      id: 'companionPat', title: t('comp.patTitle', { name }), pose: 'kneel', duration: 3.5,
      status: () => t('comp.patHint'),
      onStart: () => {
        const me = this.h.me(), pal = this.h.pals.info().find((p) => p.owner === 'me');
        if (pal) me.setYaw(Math.atan2(pal.x - me.x, pal.z - me.z));
        this.h.pals.react('me');
        this.h.send('cpat');
        this.h.sound[cat ? 'purr' : 'yip']({ x: pal?.x ?? me.x, y: 0.4, z: pal?.z ?? me.z });
        this.h.toast((cat ? '🐱 ' : '🐶 ') + t(cat ? 'comp.patted.cat' : 'comp.patted.puppy', { name }));
      },
      onEnd: (done) => {
        if (!done || this.pattedToday()) return;
        const before = this.level();
        this.s.days.push(this.h.today()); this.save();
        const after = this.level();
        if (after > before) this.h.toast('💛 ' + t('comp.levelUp', { name, level: t('comp.level' + after) }), 6000);
      },
    });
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
    if (!s.cid) {
      const kinds = COMPANION_ORDER.map((k, i) => `<label class="garden-kind"><input type="radio" name="c-kind" value="${k}"${i === 0 ? ' checked' : ''}>
        <span><b>${COATS[k].kind === 'cat' ? '🐱' : '🐶'} ${e(t('comp.kind.' + k))}</b></span></label>`).join('');
      const names = COMPANION_NAMES.map((n) => `<option value="${n}">${e(t('comp.name.' + n))}</option>`).join('');
      body = `<h3 id="c-choose">${e(t('comp.choose'))}</h3><div class="garden-kinds" role="radiogroup" aria-labelledby="c-choose">${kinds}</div>
        <p><label for="c-name">${e(t('comp.nameLabel'))}</label><br><select id="c-name">${names}</select></p>
        <p><button class="primary" id="c-adopt">🐾 ${e(t('comp.adopt'))}</button></p>`;
    } else {
      const n = this.bondDays(), lv = this.level(n);
      body = `<div class="garden-plot companion-card" data-cid="${e(s.cid)}" data-level="${lv}">
        <p><b>${e(this.name())}</b> · ${e(t('comp.kind.' + s.cid))}</p>
        <p>${'💛'.repeat(lv)}${'🤍'.repeat(3 - lv)} ${e(t('comp.level' + lv))} · <span class="small">${e(t('comp.bond', { n }))}</span></p>
        <p class="small">${e(t('comp.care'))}</p>
        <div class="row">${this.pattedToday() ? `<span class="small" id="c-patted">${e(t('comp.pattedToday'))}</span>` : `<button class="primary" id="c-pat">🐾 ${e(t('action.companionPat', { name: this.name() }))}</button>`}</div>
        <p><button class="ghost" id="c-bye">${e(t('comp.goodbye'))}</button></p></div>`;
    }
    this.h.modal(`<div class="garden companion"><h2>🐾 ${e(t('comp.title'))}</h2>
      <p class="small">${e(t('comp.intro'))}</p>${body}
      <p class="tiny muted">${e(t('comp.private'))}</p></div>`);
    const $ = (id: string) => document.getElementById(id) as HTMLElement | null;
    const ad = $('c-adopt');
    if (ad) ad.onclick = () => {
      const cid = document.querySelector<HTMLInputElement>('input[name="c-kind"]:checked')?.value;
      const name = (($('c-name') as HTMLSelectElement | null)?.value ?? 'fu') as NameKey;
      if (!isCompanionId(cid)) return;
      this.adopt(cid, name); this.h.closeModal();
    };
    const p = $('c-pat'); if (p) p.onclick = () => { this.h.closeModal(); this.pat(); };
    const b = $('c-bye');
    if (b) b.onclick = () => {
      if (!this.sure) { this.sure = true; b.textContent = t('comp.goodbyeSure', { name: this.name() }); return; }
      this.release(); this.openPanel();
    };
  }
}
