import type * as THREE from 'three';
import type { ActivityRunner, ActivitySpec } from '../engine/activity';
import type { SoundEngine } from '../engine/audio';
import type { World } from '../engine/world';
import { buildFestDecor, type FestDecor } from '../engine/festdecor';
import { t, lang } from '../engine/i18n';
import { addDays, daysBetween, leapMonth, lunarToSolar, monthDays, myDate, parseYmd, solarToLunar, ymdKey, type Ymd } from '../engine/lunar';
import { FESTIVALS, FEST_SPOTS, ZH_MONTHS, ZH_MONTHS_HANT, zhDay, type FestivalDef } from '../temples/the034/festivals';

// ---------------------------------------------------------------------------------------------
// The festival calendar (pure functions: the tests call them through window.__t034.fest)
// ---------------------------------------------------------------------------------------------

/**
 * Wesak Day as Malaysia observes it. The public holiday is gazetted each year by the Prime Minister's
 * Department under the Holidays Act 1951 (s. 8); the date is the full-moon day of the month of Vesakha,
 * which in the Chinese calendar is the 15th day of the fourth lunar month counting a leap month as a month
 * (so 2023, with a leap second month, kept 3/15 = 4 May). GAZETTED lists the years whose date we checked
 * against the published holiday lists; other years are computed and shown as "expected".
 */
export const WESAK_GAZETTED: Record<number, string> = { 2023: '2023-05-04', 2024: '2024-05-22', 2025: '2025-05-12', 2026: '2026-05-31', 2027: '2027-05-20' };
export function wesakDate(y: number): { date: Ymd; expected: boolean } | null {
  const g = WESAK_GAZETTED[y];
  if (g) return { date: parseYmd(g)!, expected: false };
  const lp = leapMonth(y);
  // months in order with any leap month after its namesake; the fourth one holds Wesak
  const seq: [number, boolean][] = [];
  for (let m = 1; m <= 12 && seq.length < 4; m++) { seq.push([m, false]); if (m === lp) seq.push([m, true]); }
  const [m, leap] = seq[3];
  const d = lunarToSolar(y, m, 15, leap);
  return d ? { date: d, expected: true } : null;
}

export type FestStatus = 'lead' | 'day' | 'after';
export interface Occurrence {
  def: FestivalDef; date: Ymd; expected: boolean;
  /** first day of decorations, last celebration day, last day of decorations */
  start: Ymd; dayEnd: Ymd; end: Ymd;
}
/** The festival's date in lunar year ly (Wesak: Gregorian year ly). */
export function occurrence(def: FestivalDef, ly: number): Occurrence | null {
  let date: Ymd | null, expected = false;
  if (def.rule === 'wesak') { const w = wesakDate(ly); date = w?.date ?? null; expected = !!w?.expected; }
  else date = lunarToSolar(ly, def.rule.m, def.rule.d);
  if (!date) return null;
  return { def, date, expected, start: addDays(date, -def.lead), dayEnd: addDays(date, def.days - 1), end: addDays(date, def.days - 1 + def.after) };
}
export function statusOn(o: Occurrence, today: Ymd): FestStatus | null {
  if (daysBetween(o.start, today) < 0 || daysBetween(today, o.end) < 0) return null;
  if (daysBetween(today, o.date) > 0) return 'lead';
  return daysBetween(today, o.dayEnd) >= 0 ? 'day' : 'after';
}
/** Everything the temple needs to know about festivals on a given Malaysian date. */
export function festivalState(today: Ymd) {
  const ly = solarToLunar(today)?.y ?? today.y;
  const all: Occurrence[] = [];
  for (const y of [ly - 1, ly, ly + 1]) for (const def of FESTIVALS) { const o = occurrence(def, y); if (o) all.push(o); }
  const live = all.map((o) => ({ o, s: statusOn(o, today) })).filter((x): x is { o: Occurrence; s: FestStatus } => x.s !== null);
  // the festival of the day wins (the Lantern Festival over the tail of New Year), then the nearest date
  const rank = (x: { o: Occurrence; s: FestStatus }) => (x.s === 'day' ? 0 : 1) * 1000 + Math.abs(daysBetween(today, x.o.date));
  live.sort((a, b) => rank(a) - rank(b));
  const decor = live[0] ?? null;
  // the next occurrence of each festival (today's included), soonest first
  const upcoming = FESTIVALS.map((def) => all.filter((o) => o.def === def && daysBetween(today, o.dayEnd) >= 0).sort((a, b) => daysBetween(b.date, a.date))[0])
    .filter((o): o is Occurrence => !!o).sort((a, b) => daysBetween(b.date, a.date));
  return { today, decor: decor?.o ?? null, status: decor?.s ?? null, active: decor?.s === 'day' ? decor.o : null, upcoming };
}

// ---------------------------------------------------------------------------------------------
// .ics (RFC 5545), made on the device
// ---------------------------------------------------------------------------------------------
const icsText = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
/** fold content lines at 75 octets (UTF-8), never splitting a character */
function fold(line: string) {
  const enc = new TextEncoder(); const out: string[] = []; let cur = '', n = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; }
    cur += ch; n += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}
const compact = (g: Ymd) => ymdKey(g).replace(/-/g, '');
export function makeIcs(o: Occurrence, texts: { summary: string; description: string; calendar: string }, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//the034//Lingshan Temple Online festivals//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsText(texts.calendar)}`,
    'BEGIN:VEVENT',
    `UID:${o.def.id}-${compact(o.date)}@the034.com`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(o.date)}`,
    `DTEND;VALUE=DATE:${compact(addDays(o.dayEnd, 1))}`,
    `SUMMARY:${icsText(texts.summary)}`,
    `DESCRIPTION:${icsText(texts.description)}`,
    'URL:https://www.the034.com/',
    'TRANSP:TRANSPARENT',
    'END:VEVENT', 'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

// ---------------------------------------------------------------------------------------------
// The festivals in the running temple
// ---------------------------------------------------------------------------------------------
export interface FestHost {
  world: World; runner: ActivityRunner; sound: SoundEngine;
  pos: () => THREE.Vector3;
  toast: (msg: string, ms?: number) => void;
  modal: (html: string) => void; closeModal: () => void; esc: (s: string) => string;
  travelTo: (zoneId: string) => void;
  /** record a festival seal; true when it is new */
  seal: (id: string) => boolean; hasSeal: (id: string) => number | undefined;
  refreshActions: () => void;
  bell: () => void;
}
/** practice texts are shared by the three Guanyin days */
const pkey = (id: string) => (id.startsWith('guanyin') ? 'guanyin' : id);
/** a date override is honoured only by automated browsers and local development, so visitors always see the real day */
const mayForce = () => (navigator as Navigator & { webdriver?: boolean }).webdriver === true || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

export class Festivals {
  today: Ymd;
  forced = false;
  state: ReturnType<typeof festivalState>;
  decor: FestDecor | null = null;
  private decorKey = '';
  private clock = 0;
  /** for the tests: the pure calendar functions */
  readonly lunar = { solarToLunar, lunarToSolar, wesakDate, monthDays, festivalState: (s: string) => { const g = parseYmd(s); return g ? festivalState(g) : null; } };

  constructor(private h: FestHost) {
    const q = new URLSearchParams(location.search).get('date');
    const forced = q && mayForce() ? parseYmd(q) : null;
    this.forced = !!forced;
    this.today = forced ?? myDate();
    this.state = festivalState(this.today);
    this.syncDecor();
  }

  /** Test hook (window.__t034.fest.setDate('2027-05-20')); null returns to the real Malaysian date. */
  setDate(s: string | null) {
    const g = s ? parseYmd(s) : myDate();
    if (!g) return null;
    this.today = g; this.forced = !!s;
    this.state = festivalState(g);
    if (this.h.runner.spec?.id.startsWith('fest:')) this.h.runner.stop(true);
    this.syncDecor();
    this.h.refreshActions();
    return this.info();
  }
  /** Called once a minute: a visit that runs past midnight (Malaysia time) moves to the new day. */
  tick() {
    if (this.forced) return;
    const g = myDate();
    if (ymdKey(g) !== ymdKey(this.today)) { this.today = g; this.state = festivalState(g); this.syncDecor(); this.h.refreshActions(); }
  }

  private syncDecor() {
    const o = this.state.decor;
    const key = o ? `${o.def.id}@${ymdKey(o.date)}` : '';
    if (key === this.decorKey) return;
    this.decor?.dispose(); this.decor = null; this.decorKey = key;
    if (!o) return;
    this.decor = buildFestDecor(o.def.decor, { quality: this.h.world.settings.quality, groundY: (x, z) => this.h.world.groundY(x, z) });
    this.h.world.scene.add(this.decor.group);
  }

  update(t: number, dt: number) {
    this.clock = t;
    this.decor?.update(t, dt, this.h.world.night);
  }

  /** state for the tests and the About line */
  info() {
    const s = this.state;
    return {
      today: ymdKey(this.today), forced: this.forced,
      active: s.active?.def.id ?? null, status: s.status, decor: s.decor?.def.id ?? null, decorKind: this.decor?.kind ?? null,
      counts: this.decor?.counts() ?? {},
      upcoming: s.upcoming.map((o) => ({ id: o.def.id, date: ymdKey(o.date), expected: o.expected })),
    };
  }

  name(id: string) { return t(`fest.${id}.name`); }
  /** localised long date, e.g. 20 May 2027 / 2027年5月20日 */
  fmtDate(g: Ymd) {
    try { return new Date(Date.UTC(g.y, g.m - 1, g.d)).toLocaleDateString(lang(), { timeZone: 'UTC', weekday: 'short', year: 'numeric', month: 'long', day: 'numeric' }); } catch { return ymdKey(g); }
  }
  fmtLunar(g: Ymd) {
    const l = solarToLunar(g); if (!l) return '';
    const months = lang() === 'zh-Hant' ? ZH_MONTHS_HANT : ZH_MONTHS;
    return t(l.leap ? 'fest.lunarLeap' : 'fest.lunar', { m: l.m, d: l.d, mn: months[l.m - 1], dn: zhDay(l.d) });
  }
  when(o: Occurrence) {
    const n = daysBetween(this.today, o.date);
    if (n <= 0 && daysBetween(this.today, o.dayEnd) >= 0) return o.def.days > 1 ? t('fest.dayN', { n: 1 - n, total: o.def.days }) : t('fest.today');
    return n === 1 ? t('fest.tomorrow') : t('fest.inDays', { n });
  }

  /** the action-bar button on a festival day */
  actionButton() {
    const o = this.state.active; if (!o) return '';
    return `<button class="act zone fest" data-a="festival" title="${this.h.esc(this.name(o.def.id))}"><span class="ico">${o.def.icon}</span>${this.h.esc(t(`fest.${pkey(o.def.id)}.do`))}</button>`;
  }

  /** A greeting toast on arrival: on the day, and during the lead-up of a big festival. Once each per device. */
  greet() {
    const s = this.state, o = s.decor; if (!o) return false;
    const KEY = 't034.fest.greeted';
    let key = '', msg = '';
    if (s.status === 'day') { key = `${o.def.id}@${ymdKey(o.date)}`; msg = t(`fest.${pkey(o.def.id)}.greet`); }
    else if (s.status === 'lead' && o.def.major) {
      const n = daysBetween(this.today, o.date);
      key = `${o.def.id}@${ymdKey(o.date)}:soon`; msg = t(n === 1 ? 'fest.soon1' : 'fest.soon', { icon: o.def.icon, name: this.name(o.def.id), n });
    }
    if (!key) return false;
    try { if (localStorage.getItem(KEY) === key) return false; localStorage.setItem(KEY, key); } catch { /* storage disabled */ }
    setTimeout(() => this.h.toast(msg, 7000), 2500);
    return true;
  }

  // ------------------------------------------------------------------ the practices
  startPractice(id = this.state.active?.def.id) {
    const o = this.state.active;
    if (!id || !o || o.def.id !== id) { this.h.toast(t('fest.notToday')); return; }
    const z = this.h.world.cfg.zones.find((zz) => zz.id === o.def.zone)!;
    const p = this.h.pos();
    const spec = this.practice(o.def, z.stand, z.face);
    // a long walk would feel like a detour: arrive at the place first, then step to the spot
    const st = spec.stand ?? z.stand ?? z.center;
    if (Math.hypot(p.x - st[0], p.z - st[1]) > 18) this.h.travelTo(z.id);
    this.h.runner.start(spec);
  }

  private practice(def: FestivalDef, stand?: [number, number], face?: [number, number]): ActivitySpec {
    const id = 'fest:' + def.id, k = pkey(def.id), title = t(`fest.${k}.do`), hint = () => t(`fest.${k}.hint`);
    const D = this.decor?.api ?? {};
    const finish = (done: boolean) => {
      if (!done) return;
      this.h.sound.bowl();
      this.h.toast(`${def.icon} ${t(`fest.${k}.done`)}`, 6000);
      this.h.seal(def.id);
    };
    const R = this.h.runner;
    switch (def.decor) {
      case 'newYear': return { id, title, pose: 'bell', interval: 4, target: 3, stand, face, status: hint, onStart: () => R.advance(), onTick: () => this.h.bell(), onEnd: finish };
      case 'lanterns': return { id, title, pose: 'palms', duration: 5, stand, face, status: hint, onEnd: (d) => { if (d) D.offer?.(); finish(d); } };
      case 'guanyin': return { id, title, pose: 'palms', interval: 2.4, target: 7, stand, face, status: hint, poseAt: (f) => (f < 0.7 ? 'palms' : 'bow'), onTick: () => this.h.sound.bead(), onEnd: (d) => { if (d) D.offer?.(); finish(d); } };
      case 'vesak': {
        let off = 0;
        return {
          id, title, pose: 'incense', interval: 3.2, target: 3, stand: FEST_SPOTS.bathingStand, face: FEST_SPOTS.bathing, status: hint,
          poseAt: (f) => (f < 0.55 ? 'incense' : 'palms'),
          onTick: () => { D.pour?.(true); off = this.clock + 1.4; },
          onFrame: () => { if (off && this.clock > off) { D.pour?.(false); off = 0; } },
          onEnd: (d) => { D.pour?.(false); finish(d); },
        };
      }
      case 'river': return { id, title, pose: 'kneel', duration: 5, stand: FEST_SPOTS.pondStand, face: [-62, 30], status: hint, onEnd: (d) => { if (d) D.launch?.(...FEST_SPOTS.pondLaunch); finish(d); } };
      case 'moon': return { id, title, pose: 'tea', duration: 10, stand, face, status: hint, onEnd: finish };
      case 'medicine': return { id, title, pose: 'kneel', interval: 1.5, target: 7, stand, face, status: hint, onTick: (c) => { D.light?.(c); this.h.sound.bead(); }, onEnd: finish };
      case 'amitabha': return { id, title, pose: 'beads', interval: 1.6, target: 10, stand, face, status: hint, onTick: () => this.h.sound.bead(), onEnd: finish };
      case 'laba': return { id, title, pose: 'incense', duration: 5, stand: FEST_SPOTS.porridgeStand, face: FEST_SPOTS.porridge, status: hint, onEnd: (d) => { if (d) D.offer?.(); finish(d); } };
    }
  }

  // ------------------------------------------------------------------ calendar file
  /** the .ics text for a festival's next occurrence (or the one in a given lunar year) */
  ics(id: string, year?: number) {
    const def = FESTIVALS.find((f) => f.id === id); if (!def) return null;
    const o = year !== undefined ? occurrence(def, year) : this.state.upcoming.find((x) => x.def.id === id);
    if (!o) return null;
    const desc = `${t(`fest.${id}.desc`)}\n${this.fmtLunar(o.date)}${o.expected ? ` (${t('fest.expected')})` : ''}\nhttps://www.the034.com/`;
    return { text: makeIcs(o, { summary: `${this.name(id)} · ${t('fest.calendarName')}`, description: desc, calendar: t('fest.calendarName') }), file: `${id}-${ymdKey(o.date)}.ics` };
  }
  downloadIcs(id: string) {
    const r = this.ics(id); if (!r) return;
    const url = URL.createObjectURL(new Blob([r.text], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = r.file; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  // ------------------------------------------------------------------ the panel and the passport section
  openPanel() {
    const e = this.h.esc, s = this.state;
    const rows = s.upcoming.map((o) => {
      const id = o.def.id, isActive = s.active === o, decorated = s.decor === o && s.status !== 'day';
      return `<li class="fest-item${isActive ? ' on' : ''}" data-fest="${e(id)}">
        <span class="fest-ico" aria-hidden="true">${o.def.icon}</span>
        <div><b>${e(this.name(id))}</b> <span class="fest-when">${e(this.when(o))}</span>${decorated ? ` <span class="tiny muted">· ${e(t('fest.decorated'))}</span>` : ''}
        <div class="small fest-date" data-date="${ymdKey(o.date)}">${e(this.fmtDate(o.date))} · ${e(this.fmtLunar(o.date))}${o.expected ? ` <i class="muted">(${e(t('fest.expected'))})</i>` : ''}</div>
        <p class="small">${e(t(`fest.${id}.desc`))}</p>
        <div class="row gap">${isActive ? `<button class="primary" data-join="${e(id)}">${o.def.icon} ${e(t(`fest.${pkey(id)}.do`))}</button>` : ''}<button class="ghost" data-ics="${e(id)}">📅 ${e(t('fest.ics'))}</button></div></div></li>`;
    }).join('');
    this.h.modal(`<div class="festivals"><h2>🏮 ${e(t('fest.title'))}</h2><p class="muted small">${e(t('fest.intro'))}</p>
      <ul class="fest-list">${rows}</ul>
      <p class="tiny muted">${e(t('fest.icsNote'))}</p><p class="tiny muted fest-sources">${e(t('fest.sources'))}</p></div>`);
    const body = document.getElementById('modal-body')!;
    body.querySelectorAll<HTMLButtonElement>('[data-ics]').forEach((b) => (b.onclick = () => this.downloadIcs(b.dataset.ics!)));
    body.querySelectorAll<HTMLButtonElement>('[data-join]').forEach((b) => (b.onclick = () => { this.h.closeModal(); this.startPractice(b.dataset.join!); }));
  }
  /** the passport's festival seals: earned ones show their seal, the rest their next date */
  sealsHtml() {
    const e = this.h.esc;
    return FESTIVALS.map((def) => {
      const have = this.h.hasSeal(def.id);
      const next = this.state.upcoming.find((o) => o.def.id === def.id);
      return `<div class="seal${have ? ' on' : ''}" data-seal="fest:${e(def.id)}" title="${e(this.name(def.id))}"><i>${have ? '印' : def.icon}</i><span>${e(this.name(def.id))}${!have && next ? `<br><small>${e(this.when(next))}</small>` : ''}</span></div>`;
    }).join('');
  }
}
