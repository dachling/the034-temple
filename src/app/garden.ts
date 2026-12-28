import type { ActivityRunner } from '../engine/activity';
import type { SoundEngine } from '../engine/audio';
import type { World } from '../engine/world';
import { MAX_STAGE, PLANT_KINDS, type PlantKind } from '../engine/garden';
import { t } from '../engine/i18n';
import { DEDICATIONS, GARDEN, GARDEN_DAYS, PLANT_ORDER } from '../temples/the034/garden';

// Phase 5: the visitor's own plot in the Field of Merit garden. Kept on the device only (no account, nothing sent):
// what was planted, the Malaysian dates it was watered, whom its merit is dedicated to and how often it was offered.
// One watering a day moves it one stage on; after GARDEN_DAYS days it flourishes and can be offered to the Buddha.
// Plants never wither: a visitor who comes back after weeks finds the plant just as they left it.

const KEY = 't034.garden';
type Dedication = (typeof DEDICATIONS)[number];
interface GardenState { kind: PlantKind | null; ded: Dedication; days: string[]; offered: number; lastOffer: string | null; planted: string | null }
const EMPTY = (): GardenState => ({ kind: null, ded: 'all', days: [], offered: 0, lastOffer: null, planted: null });

export interface GardenHost {
  world: World; runner: ActivityRunner; sound: SoundEngine;
  toast: (msg: string, ms?: number) => void;
  modal: (html: string) => void; closeModal: () => void; esc: (s: string) => string;
  /** today's date in Malaysia (YYYY-MM-DD), the same day the festivals use (tests can force it) */
  today: () => string;
  /** the way into the visitor's own garden behind the moon gate, once it is there: [label, go] */
  mine?: () => [string, () => void] | null;
}

export class Garden {
  s: GardenState;
  private sure = false;

  constructor(private h: GardenHost) {
    this.s = this.load();
    this.sync();
  }

  private load(): GardenState {
    try {
      const p = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (!p || typeof p !== 'object') return EMPTY();
      const kind = PLANT_KINDS.includes(p.kind) ? (p.kind as PlantKind) : null;
      const days = Array.isArray(p.days) ? p.days.filter((d: unknown) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-60) : [];
      return {
        kind, ded: DEDICATIONS.includes(p.ded) ? p.ded : 'all', days: kind ? days : [],
        offered: Number.isFinite(p.offered) ? Math.max(0, Math.floor(p.offered)) : 0,
        lastOffer: typeof p.lastOffer === 'string' ? p.lastOffer : null, planted: kind && typeof p.planted === 'string' ? p.planted : null,
      };
    } catch { return EMPTY(); }
  }
  /** another device's care has arrived (src/sync) */
  reload() { this.s = this.load(); this.sync(); }
  private save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* storage full or disabled */ } }

  /** 0..MAX_STAGE by days of care, or -1 when nothing is planted */
  stage() { return this.s.kind ? Math.min(MAX_STAGE, new Set(this.s.days).size) : -1; }
  wateredToday() { return this.s.days.includes(this.h.today()); }
  /** the visitor watered their own garden next door: one record, so the plot counts it as today's care too */
  tendToday() { if (!this.s.kind || this.wateredToday()) return; this.s.days.push(this.h.today()); this.save(); this.sync(); }
  offeredToday() { return this.s.lastOffer === this.h.today(); }
  /** put the right plant in the visitor's plot */
  sync() { this.h.world.apis.gardenPlot?.show(this.s.kind, Math.max(0, this.stage())); }
  plantName(k = this.s.kind) { return k ? t('garden.kind.' + k) : ''; }

  /** state for the tests */
  info() {
    return { ...this.s, stage: this.stage(), wateredToday: this.wateredToday(), today: this.h.today(), shown: this.h.world.apis.gardenPlot?.state() ?? null, tris: this.h.world.apis.gardenPlot?.tris() ?? 0 };
  }

  plant(kind: PlantKind, ded: Dedication = 'all') {
    if (!PLANT_KINDS.includes(kind)) return;
    this.s = { ...EMPTY(), kind, ded: DEDICATIONS.includes(ded) ? ded : 'all', offered: this.s.offered, planted: this.h.today() };
    this.save(); this.sync();
  }
  clear() { this.s = { ...EMPTY(), offered: this.s.offered }; this.save(); this.sync(); }

  // ------------------------------------------------------------------ the two practices
  water() {
    if (!this.s.kind) { this.openPanel(); return; }
    if (this.wateredToday()) { this.h.toast(t('garden.watered')); return; }
    const api = this.h.world.apis.gardenPlot;
    let next = 0.6;
    this.h.runner.start({
      id: 'garden', title: t('garden.waterTitle'), pose: 'incense', duration: 5, stand: GARDEN.stand, face: GARDEN.face,
      status: () => t('garden.waterHint'),
      onStart: () => api?.pour(4.6),
      onFrame: (_dt, el) => { if (el > next && el < 4.6) { next += 0.9; this.h.sound.plop(); } },
      onEnd: (done) => {
        if (!done) return;
        const today = this.h.today();
        if (!this.s.days.includes(today)) this.s.days.push(today);
        this.save(); this.sync();
        const st = this.stage();
        if (st >= MAX_STAGE && this.s.days.length === GARDEN_DAYS) { this.h.sound.bowl(); this.h.toast('🌸 ' + t('garden.bloom', { plant: this.plantName() }), 6000); }
        else this.h.toast('🌱 ' + t('garden.grew', { plant: this.plantName(), stage: t('garden.stage' + st) }), 5000);
      },
    });
  }

  offer() {
    if (this.stage() < MAX_STAGE) return;
    if (this.offeredToday()) { this.h.toast(t('garden.offeredToday')); return; }
    this.h.runner.start({
      id: 'gardenOffer', title: t('garden.offerTitle'), pose: 'palms', interval: 3, target: 2, stand: GARDEN.stand, face: GARDEN.face,
      poseAt: (f) => (f > 0.55 && f < 0.9 ? 'bow' : 'palms'),
      status: () => t('garden.offerHint'),
      onEnd: (done) => {
        if (!done) return;
        this.s.offered++; this.s.lastOffer = this.h.today(); this.save();
        this.h.sound.bowl();
        this.h.toast('🙏 ' + t('garden.doneOffer', { plant: this.plantName(), who: t('garden.ded.' + this.s.ded) }), 6500);
      },
    });
  }

  // ------------------------------------------------------------------ the panel
  openPanel() {
    const e = this.h.esc, s = this.s, st = this.stage();
    this.sure = false;
    let body: string;
    if (!s.kind) {
      const kinds = PLANT_ORDER.map((k, i) => `<label class="garden-kind"><input type="radio" name="g-kind" value="${k}"${i === 0 ? ' checked' : ''}>
        <span><b>${e(t('garden.kind.' + k))}</b><br><span class="small muted">${e(t('garden.mean.' + k))}</span></span></label>`).join('');
      const deds = DEDICATIONS.map((d) => `<option value="${d}">${e(t('garden.ded.' + d))}</option>`).join('');
      body = `<h3 id="g-choose">${e(t('garden.choose'))}</h3><div class="garden-kinds" role="radiogroup" aria-labelledby="g-choose">${kinds}</div>
        <p><label for="g-ded">${e(t('garden.dedicate'))}</label><br><select id="g-ded">${deds}</select></p>
        <p><button class="primary" id="g-plant">🌱 ${e(t('garden.plant'))}</button></p>`;
    } else {
      const n = new Set(s.days).size;
      const watered = this.wateredToday();
      body = `<div class="garden-plot" data-kind="${e(s.kind)}" data-stage="${st}">
        <p><b>${e(this.plantName())}</b> · ${e(t('garden.stage' + st))}</p>
        <p class="small muted">${e(t('garden.mean.' + s.kind))}</p>
        <div class="passport-count"><span class="small" id="g-progress">${e(t('garden.progress', { n: Math.min(n, GARDEN_DAYS), total: GARDEN_DAYS }))}</span><div class="bar"><i style="width:${Math.round((Math.min(n, GARDEN_DAYS) / GARDEN_DAYS) * 100)}%"></i></div></div>
        <p class="small">${e(t('garden.dedication', { who: t('garden.ded.' + s.ded) }))}</p>
        <div class="row gap">
          ${watered ? `<span class="small" id="g-watered">${e(t('garden.watered'))}</span>` : `<button class="primary" id="g-water">💧 ${e(t('garden.water'))}</button>`}
          ${st >= MAX_STAGE ? (this.offeredToday() ? `<span class="small">${e(t('garden.offeredToday'))}</span>` : `<button class="primary" id="g-offer">🙏 ${e(t('garden.offer'))}</button>`) : ''}
        </div>
        <p><button class="ghost" id="g-replant">${e(t('garden.replant'))}</button></p></div>`;
    }
    const mine = this.h.mine?.();
    this.h.modal(`<div class="garden"><h2>🌱 ${e(t('garden.title'))}</h2>
      <p class="small">${e(t('garden.intro', { n: GARDEN_DAYS }))}</p>${body}
      ${s.offered ? `<p class="small">${e(t('garden.offered', { n: s.offered }))}</p>` : ''}
      ${mine ? `<p><button class="ghost" id="g-mine">🪴 ${e(mine[0])}</button></p>` : ''}
      <p class="tiny muted">${e(t('garden.private'))}</p></div>`);
    const $ = (id: string) => document.getElementById(id) as HTMLElement | null;
    const plantBtn = $('g-plant');
    if (plantBtn) plantBtn.onclick = () => {
      const kind = (document.querySelector<HTMLInputElement>('input[name="g-kind"]:checked')?.value ?? 'lotus') as PlantKind;
      const ded = (($('g-ded') as HTMLSelectElement | null)?.value ?? 'all') as Dedication;
      this.plant(kind, ded);
      this.h.closeModal();
      this.water(); // the first watering goes with the planting
    };
    const m = $('g-mine'); if (m && mine) m.onclick = () => { this.h.closeModal(); mine[1](); };
    const w = $('g-water'); if (w) w.onclick = () => { this.h.closeModal(); this.water(); };
    const o = $('g-offer'); if (o) o.onclick = () => { this.h.closeModal(); this.offer(); };
    const r = $('g-replant');
    if (r) r.onclick = () => {
      if (!this.sure) { this.sure = true; r.textContent = t('garden.replantSure'); return; }
      this.clear(); this.openPanel();
    };
  }
}
