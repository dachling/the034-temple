import type * as THREE from 'three';
import type { ActivityRunner } from '../engine/activity';
import type { SoundEngine } from '../engine/audio';
import type { World } from '../engine/world';
import { WonderFx, WONDER_IDS, type WonderId } from '../engine/wonders';
import { t, lang } from '../engine/i18n';
import { parseYmd, solarToLunar, ymdKey, type Ymd } from '../engine/lunar';
import { WONDERS, WONDER_SITES } from '../temples/the034/wonders';

// Phase 6: mythical experiences. Rules decide when each wonder appears; nothing is random:
//   飞天 apsaras        dawn and dusk, and for a while after a practice completed in the Main Buddha Hall
//   祥云佛光 clouds/light 1st and 15th of the lunar month, in daylight, not in rain
//   彩虹 rainbow        for four minutes after rain clears, in daylight
//   月下莲开 lotus       full-moon nights (lunar 15th and 16th), not in rain
//   仙鹤 cranes         sunrise, not in rain or snow
// A wonder counts as witnessed once it has been in view for two seconds: a record on this device (t034.wonders)
// and a seal beside the passport ('wonder:<id>', not counted in the passport's total, like the festival seals).

const KEY = 't034.wonders';
/** fractions of the day (0 = midnight), as World.setTimeOfDay uses them; 0.27 is the Settings "dawn", 0.76 "dusk" */
export const WINDOWS = { dawn: [0.235, 0.31], dusk: [0.72, 0.79], sunrise: [0.24, 0.32], day: [0.28, 0.74] } as const;
export const RAINBOW_S = 240, PRACTICE_S = 90, SEEN_S = 2;

export interface WonderCtx { date: Ymd; frac: number; weather: string; sinceRain: number; sincePractice: number }
/** Which wonders the rules call for (pure: the tests call it through window.__t034.wonders.rules). */
export function dueWonders(c: WonderCtx): WonderId[] {
  const inW = (w: readonly [number, number]) => c.frac >= w[0] && c.frac <= w[1];
  const d = solarToLunar(c.date)?.d ?? 0, wet = c.weather === 'rain';
  const out: WonderId[] = [];
  if (inW(WINDOWS.dawn) || inW(WINDOWS.dusk) || c.sincePractice < PRACTICE_S) out.push('apsaras');
  if ((d === 1 || d === 15) && inW(WINDOWS.day) && !wet) out.push('auspicious');
  if (c.sinceRain < RAINBOW_S && inW(WINDOWS.day) && !wet) out.push('rainbow');
  if ((d === 15 || d === 16) && (c.frac >= 0.8 || c.frac <= 0.2) && !wet) out.push('moonLotus');
  if (inW(WINDOWS.sunrise) && !wet && c.weather !== 'snow') out.push('cranes');
  return out;
}

export interface WonderHost {
  world: World; runner: ActivityRunner; sound: SoundEngine;
  camera: () => THREE.Camera;
  toast: (msg: string, ms?: number) => void; esc: (s: string) => string;
  /** today's date in Malaysia (the festivals' date, which the tests can force) */
  today: () => Ymd;
  zone: () => string | null;
  reduced: () => boolean;
  /** record a wonder seal beside the passport; true when it is new */
  seal: (id: WonderId) => boolean; hasSeal: (id: WonderId) => number | undefined;
}
interface Seen { n: number; first: number; last: string }

/** test hooks are honoured only by automated browsers and local development */
const mayForce = () => (navigator as Navigator & { webdriver?: boolean }).webdriver === true || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

export class Wonders {
  fx: WonderFx;
  rec: Partial<Record<WonderId, Seen>> = {};
  /** false: only forced wonders show (tests) */
  auto = true;
  readonly forced = new Set<WonderId>();
  private clock = 0;
  private rainAt = -1e9;
  private practiceAt = -1e9;
  private lastWeather = '';
  private dueNow: WonderId[] = [];
  private recheck = 0;
  private inView: Partial<Record<WonderId, number>> = {};
  private counted = new Set<WonderId>();
  private shown = new Set<WonderId>();
  private announced = new Set<WonderId>();
  private last = performance.now();

  constructor(private h: WonderHost) {
    this.fx = new WonderFx({ quality: h.world.settings.quality, sites: WONDER_SITES, groundY: (x, z) => h.world.groundY(x, z) });
    h.world.scene.add(this.fx.group);
    this.load();
    this.lastWeather = h.world.weather;
    // a practice completed in the Main Buddha Hall calls the apsaras
    const prev = h.runner.onFinish;
    h.runner.onFinish = (id, completed, count, elapsed) => {
      prev?.(id, completed, count, elapsed);
      if (completed && this.h.zone() === 'mahavira') { this.practiceAt = this.clock; this.recheck = 0; }
    };
  }

  load() {
    this.rec = {};
    try {
      const p = JSON.parse(localStorage.getItem(KEY) ?? '{}');
      for (const id of WONDER_IDS) {
        const r = p?.seen?.[id];
        if (r && Number.isFinite(r.n) && r.n > 0) this.rec[id] = { n: Math.floor(r.n), first: Number(r.first) || Date.now(), last: typeof r.last === 'string' ? r.last : '' };
      }
    } catch { /* a malformed record starts afresh */ }
    return this.rec;
  }
  private save() { try { localStorage.setItem(KEY, JSON.stringify({ seen: this.rec })); } catch { /* storage full or disabled */ } }

  ctx(): WonderCtx {
    const w = this.h.world;
    return { date: this.h.today(), frac: (w as unknown as { frac: number }).frac ?? 0.45, weather: w.weather, sinceRain: this.clock - this.rainAt, sincePractice: this.clock - this.practiceAt };
  }

  update(time: number, dt: number) {
    // rules, fades and sightings follow real time (dt is capped for animation on slow devices)
    const now = performance.now(), rdt = Math.min(1, Math.max(0, (now - this.last) / 1000)); this.last = now;
    this.clock += rdt;
    const w = this.h.world;
    if (this.lastWeather === 'rain' && w.weather !== 'rain') { this.rainAt = this.clock; this.recheck = 0; }
    this.lastWeather = w.weather;
    if ((this.recheck -= rdt) <= 0) { this.recheck = 1; this.dueNow = this.auto ? dueWonders(this.ctx()) : []; }
    const cam = this.h.camera();
    for (const id of WONDER_IDS) {
      const on = this.forced.has(id) || this.dueNow.includes(id);
      this.fx.set(id, on);
      if (on && !this.shown.has(id)) {
        this.shown.add(id);
        if (!this.announced.has(id)) { this.announced.add(id); this.h.toast(`✨ ${t(`wonder.${id}.now`)}`, 6000); }
      }
      if (!on && this.shown.has(id)) { this.shown.delete(id); this.counted.delete(id); this.inView[id] = 0; }
    }
    this.fx.update(time, dt, { night: w.night, camera: cam, calm: this.h.reduced() }, rdt);
    for (const id of this.shown) {
      if (this.counted.has(id) || !this.fx.inView(id, cam)) continue;
      if ((this.inView[id] = (this.inView[id] ?? 0) + rdt) >= SEEN_S) this.witness(id);
    }
  }

  /** one sighting per appearance; the first ever is a seal and a toast */
  private witness(id: WonderId) {
    this.counted.add(id);
    const r = this.rec[id];
    this.rec[id] = { n: (r?.n ?? 0) + 1, first: r?.first ?? Date.now(), last: ymdKey(this.h.today()) };
    this.save();
    if (!r) {
      this.h.sound.bowl();
      this.h.toast(t('wonders.new', { name: t(`wonder.${id}.name`) }), 6500);
      this.h.seal(id);
    }
  }

  // ------------------------------------------------------------------ test hooks (webdriver / localhost only)
  /** show a wonder regardless of the rules (null clears every forced wonder) */
  force(id: WonderId | null, on = true) {
    if (!mayForce()) return null;
    if (id === null) this.forced.clear();
    else if (WONDER_IDS.includes(id)) { if (on) this.forced.add(id); else this.forced.delete(id); }
    this.recheck = 0;
    return [...this.forced];
  }
  /** false: the rules are paused and only forced wonders show */
  setAuto(on: boolean) { if (!mayForce()) return null; this.auto = on; this.recheck = 0; return on; }
  /** for the tests: what the rules say for a date (YYYY-MM-DD), a time of day and weather */
  rules(o: { date: string; frac: number; weather?: string; sinceRain?: number; sincePractice?: number }) {
    const g = parseYmd(o.date); if (!g) return null;
    return dueWonders({ date: g, frac: o.frac, weather: o.weather ?? 'clear', sinceRain: o.sinceRain ?? 1e9, sincePractice: o.sincePractice ?? 1e9 });
  }
  info() {
    return { auto: this.auto, forced: [...this.forced], due: this.dueNow, shown: [...this.shown], counted: [...this.counted], seen: this.rec, fx: this.fx.info(), calm: this.h.reduced(), quality: this.h.world.settings.quality };
  }

  // ------------------------------------------------------------------ the journal and the passport
  private date(ts: number) { try { return new Date(ts).toLocaleDateString(lang(), { year: 'numeric', month: 'short', day: 'numeric' }); } catch { return new Date(ts).toDateString(); } }
  /** the Wonders section of the Explorer's Journal: seen ones with their legend, the rest with a hint */
  journalHtml() {
    const e = this.h.esc, k = WONDERS.filter((w) => this.rec[w.id]).length;
    const items = WONDERS.map((w) => {
      const r = this.rec[w.id], name = t(`wonder.${w.id}.name`);
      return r
        ? `<li class="wonder on" data-wonder="${w.id}"><span class="find-ico" aria-hidden="true">${w.icon}</span><div><b>${e(name)}</b> <span class="tiny muted">${e(r.n > 1 ? t('wonders.seen', { date: this.date(r.first), n: r.n }) : t('wonders.seenOnce', { date: this.date(r.first) }))}</span><p class="small">${e(t(`wonder.${w.id}.legend`))}</p></div></li>`
        : `<li class="wonder" data-wonder="${w.id}"><span class="find-ico" aria-hidden="true">${w.icon}</span><div><b>${e(name)}</b> <span class="tiny muted">${e(t('wonders.notSeen'))}</span><p class="small muted">${e(t('wonders.hint', { hint: t(`wonder.${w.id}.hint`) }))}</p></div></li>`;
    }).join('');
    return `<h3 id="explore-h-wonders">✨ ${e(t('wonders.title'))}</h3><p class="small muted">${e(t('wonders.intro'))}</p>
      <p class="small" id="wonders-n">${e(t('wonders.count', { k, total: WONDERS.length }))}</p>
      <ul class="finds wonders" aria-labelledby="explore-h-wonders">${items}</ul><p class="tiny muted">${e(t('wonders.private'))}</p>`;
  }
  /** the passport's wonder seals */
  sealsHtml() {
    const e = this.h.esc;
    return WONDERS.map((w) => {
      const have = this.h.hasSeal(w.id), name = t(`wonder.${w.id}.name`);
      return `<div class="seal${have ? ' on' : ''}" data-seal="wonder:${w.id}" title="${e(name)}"><i>${have ? '印' : w.icon}</i><span>${e(have ? name : t('wonders.notSeen'))}</span></div>`;
    }).join('');
  }
}
