import * as THREE from 'three';
import { World, dayFraction } from '../engine/world';
import { Controls } from '../engine/controls';
import { Avatar, ROBES } from '../engine/avatar';
import { Immortal } from '../engine/immortals';
import { Giants } from '../engine/giants';
import { SkyBeasts } from '../engine/skybeasts';
import { Spirits } from '../engine/spirits';
import { SPIRIT_UI, spiritSouls, spiritWords } from '../temples/the034/spirits';
import { GoldenWave, SupportStands } from '../engine/supportstands';
import { SUPPORT, SUPPORT_UI, THANKS, supportMoney, supportReady, type ThanksId } from '../temples/the034/support';
import { LittleSprites, type SpriteId } from '../engine/sprites';
import { ClearView } from '../engine/clearview';
import { SPRITE_HOMES, SPRITE_NAMES, SPRITE_NOTES, SPRITE_UI } from '../temples/the034/sprites';
import { BreathGuide, breathAt, breathWord } from '../engine/breath';
import { ACT, hash, mind } from '../engine/minds';
import { Spells, type Cast } from '../engine/spells';
import { BLESSINGS, SPELL_WORDS, THOUGHTS, say as inWords } from '../temples/the034/guestwords';
import { CORNER_THEMES, FestiveCorner, cornerTheme, type CornerTheme } from '../engine/festive';
import { RISE, Ward, WARD_BOW, WARD_HITS, WARD_LAST, WARD_LENGTH, WARD_OFFSET, WARD_PERIOD } from '../engine/ward';
import { SoundEngine, CHANNELS, DEFAULT_AUDIO, type AudioPrefs, type Channel } from '../engine/audio';
import { Net, type GroupSession, type PeerState, type RoomInfo, type RoomHere, type RoomKind } from '../engine/net';
import { ActivityRunner, type ActivitySpec } from '../engine/activity';
import { gpuName, pickQuality, type QualityReason } from '../engine/quality';
import { follow, t, L, setLang, lang, detectLang, translateDom, registerLanguage, onLangChange } from '../engine/i18n';
import { LANGS, type ActionId, type AvatarLook, type Lang, type PoseId, type Quality, type Season, type TimeMode, type Weather, type ZoneDef } from '../engine/types';
import { Community, Journal, block, blocked, unblock, ownerToken, type Item, type Kind } from './community';
import { ROOMS_DICTS, inviteFromUrl, isBlocked, isMuted, isPrivate, peerKey, setFaint, toggleMute } from './rooms';
import { THE034 } from '../temples/the034/config';
import { DICTS, LANG_NAMES } from '../temples/the034/i18n';
import { FEATURE_DICTS, MONK_QUESTIONS, RITUAL_STAMPS } from '../temples/the034/features';
import { LOTS, type Lot } from '../temples/the034/fortunes';
import { LEGENDS, LEGEND_DICTS } from '../temples/the034/legends';
import { Pets } from '../engine/pets';
import { PET_DEFS, PET_DICTS } from '../temples/the034/pets';
import { FAUNA_GROUPS } from '../temples/the034/fauna';
import { LittleLotus } from '../engine/lotus';
import { LOTUS_DICTS, LOTUS_ETIQUETTE } from '../temples/the034/lotus';
for (const [l, d] of Object.entries(LOTUS_DICTS)) registerLanguage(l as Lang, d);
for (const [l, d] of Object.entries(PET_DICTS)) registerLanguage(l as Lang, d);
import { HIDDEN, HIDDEN_DICTS } from '../temples/the034/hidden';
import { HALL_DICTS, HALL_ETIQUETTE, HALL_LEGENDS, HALL_STAMPS } from '../temples/the034/halls';
import { SHENNONG_NAME } from '../temples/the034/shennong';
for (const [l, d] of Object.entries(HIDDEN_DICTS)) registerLanguage(l as Lang, d);
import { ACCESS_DICTS, TOUR_PATH } from '../temples/the034/access';
for (const [l, d] of Object.entries(ACCESS_DICTS)) registerLanguage(l as Lang, d);
import { ChantCaptions } from './captions';
import { Festivals } from './festivals';
import { FEST_DICTS } from '../temples/the034/festivals';
for (const [l, d] of Object.entries(FEST_DICTS)) registerLanguage(l as Lang, d);

const CFG = THE034;
for (const [l, d] of Object.entries(DICTS)) registerLanguage(l as Lang, d);
for (const [l, d] of Object.entries(FEATURE_DICTS)) registerLanguage(l as Lang, d);
for (const [l, d] of Object.entries(LEGEND_DICTS)) registerLanguage(l as Lang, d);
// WD-05 halls: their strings, stories, Little Lotus notes and passport stamps (before SEAL_KEYS is built below)
for (const [l, d] of Object.entries(HALL_DICTS)) registerLanguage(l as Lang, d);
Object.assign(LEGENDS, HALL_LEGENDS); Object.assign(LOTUS_ETIQUETTE, HALL_ETIQUETTE);
RITUAL_STAMPS.push(...HALL_STAMPS);
for (const [l, d] of Object.entries(ROOMS_DICTS)) registerLanguage(l as Lang, d);
// Phase 5: the Field of Merit garden (the visitor's own plot)
import { Garden } from './garden';
import { GARDEN_DICTS, GARDEN_ETIQUETTE, GARDEN_STAMPS } from '../temples/the034/garden';
import { ymdKey } from '../engine/lunar';
for (const [l, d] of Object.entries(GARDEN_DICTS)) registerLanguage(l as Lang, d);
Object.assign(LOTUS_ETIQUETTE, GARDEN_ETIQUETTE);
RITUAL_STAMPS.push(...GARDEN_STAMPS);
// Phase 5: animal companions (a kitten or puppy that walks with the visitor)
import { Companions, type Owner } from '../engine/companions';
import { Companion, type CompanionHost } from './companion';
import { COMPANION_DICTS, COMPANION_STAMPS } from '../temples/the034/companions';
for (const [l, d] of Object.entries(COMPANION_DICTS)) registerLanguage(l as Lang, d);
RITUAL_STAMPS.push(...COMPANION_STAMPS);
// Phase 6: cooperative practice (lamps together, laps round the pagoda, bowing together)
import { Coop } from './coop';
import { COOP_DICTS, COOP_ETIQUETTE, COOP_STAMPS } from '../temples/the034/coop';
for (const [l, d] of Object.entries(COOP_DICTS)) registerLanguage(l as Lang, d);
Object.assign(LOTUS_ETIQUETTE, COOP_ETIQUETTE);
RITUAL_STAMPS.push(...COOP_STAMPS);
// Phase 6: mythical experiences (wonders seen at their own times; seals beside the passport)
import { Wonders } from './wonders';
import { WONDER_DICTS } from '../temples/the034/wonders';
// Phase 2 polish: richer materials, living water, deeper ambience
import { POLISH, polishMaterials } from '../engine/polish';
import { Water } from '../engine/water';
import { Solids } from '../engine/solids';
// The spiritual home (灵山心灵家园): arrival, garden, companion, wisdom, journey, letters… one file per feature
import { Home } from './home';
import { clock } from './home/clock';
import { Arrival, type Landing } from './home/arrival';
import { FLIGHT_SECONDS, flyAt } from './home/flight';
import { register } from './home/words';
import { CORE_WORDS } from '../temples/the034/home/core';
import { LAMP_WORDS } from '../temples/the034/home/lamps';
import { FAMILY_WORDS } from '../temples/the034/home/family';
import { DEVICE_WORDS } from '../temples/the034/home/devices';
import { haptic, native, publicOrigin, share, wsUrl } from '../platform';
import { startSync } from '../sync/sync';
import { Sharpness, lastPlace, proven, rememberPlace, setProven } from './handheld';
import { reducedMotion, saveView, viewPrefs } from './view-prefs';
import { VIEW_MODES, type ViewMode } from '../engine/view';
register(CORE_WORDS); register(LAMP_WORDS); register(FAMILY_WORDS); register(DEVICE_WORDS);
// what was promised to stay on one device: still true unless the visitor links their devices, and the texts say so
follow(['passport.intro', 'explore.intro', 'garden.private', 'comp.private', 'sanct.private', 'jrn.local', 'arr.note', 'help.privacyText'], 'dev.unless');
import { Ambience } from '../engine/ambience';
for (const [l, d] of Object.entries(WONDER_DICTS)) registerLanguage(l as Lang, d);

// ---------------------------------------------------------------------------
// Temple passport: seals for places visited and practices tried (this device only)
// ---------------------------------------------------------------------------
interface Passport { seals: Record<string, number>; verses: number[] }
const PASSPORT_KEY = 't034.passport';
const passport: Passport = (() => { try { const p = JSON.parse(localStorage.getItem(PASSPORT_KEY) ?? '{}'); return { seals: p.seals ?? {}, verses: Array.isArray(p.verses) ? p.verses : [] }; } catch { return { seals: {}, verses: [] }; } })();
const savePassport = () => { try { localStorage.setItem(PASSPORT_KEY, JSON.stringify(passport)); } catch { /* storage full or disabled */ } };
// the no-3D tour (/tour/) stamps the same record; merge its seals from another tab instead of overwriting them later
addEventListener('storage', (e) => {
  if (e.key !== PASSPORT_KEY || !e.newValue) return;
  try { const p = JSON.parse(e.newValue); Object.assign(passport.seals, p.seals ?? {}); for (const v of p.verses ?? []) if (!passport.verses.includes(v)) passport.verses.push(v); } catch { /* ignore a malformed record */ }
});
// progress from the visitor's other devices has been written to this one (src/sync): read again what is held in memory
addEventListener('lingshan-sync', (e) => {
  const got = (e as CustomEvent<string[]>).detail, has = (k: string) => got.includes(k), read = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? '{}'); } catch { return {}; } };
  if (has('passport')) { const p = read(PASSPORT_KEY); passport.seals = p.seals ?? {}; passport.verses = Array.isArray(p.verses) ? p.verses : []; }
  if (has('profile')) {
    const p = read('t034.prefs'); prefs.name = p.name ?? prefs.name; prefs.look = p.look ?? prefs.look; nameInput.value = prefs.name;
    looksEl.querySelectorAll('.look').forEach((x, k) => { x.classList.toggle('sel', k === prefs.look); x.setAttribute('aria-pressed', String(k === prefs.look)); });
    if (app?.joined) { app.me.setName(prefs.name, { self: true }); app.net.send({ t: 'act', k: 'rename', d: prefs.name }); }
  }
  if (has('tz')) clock.setTz(localStorage.getItem('t034.tz') ?? '');
  if (has('garden')) app?.garden?.reload(); if (has('companion')) app?.companion?.reload(); if (has('wonders')) app?.wonders?.load();
  app?.home?.synced(got);
  if (has('lang')) { const l = localStorage.getItem('t034.lang') as Lang; if (LANGS.includes(l)) setLang(l); } else arrival?.draw();
});
const SEAL_KEYS = [...CFG.zones.map((z) => 'zone:' + z.id), ...RITUAL_STAMPS.map(([id]) => 'do:' + id)];
// hidden places are passport seals too ('find:<id>'), so the Explorer's Journal and the passport share one record
const FIND_KEYS = HIDDEN.map((h) => 'find:' + h.id);
SEAL_KEYS.push(...FIND_KEYS);
const sealLabel = (key: string) => {
  if (key.startsWith('find:')) return t(`find.${key.slice(5)}.name`);
  if (key.startsWith('zone:')) { const z = CFG.zones.find((x) => x.id === key.slice(5)); return z ? L(z.name) : key; }
  const r = RITUAL_STAMPS.find(([id]) => id === key.slice(3)); return r ? t(r[1]) : key;
};
/** Award a seal; returns true when it is new. */
function stamp(key: string) {
  if (!SEAL_KEYS.includes(key) || passport.seals[key]) return false;
  passport.seals[key] = Date.now(); savePassport();
  const n = SEAL_KEYS.filter((k) => passport.seals[k]).length;
  haptic('seal'); toast('🔴 ' + t('passport.new', { name: sealLabel(key), n, total: SEAL_KEYS.length }));
  if (n === SEAL_KEYS.length) setTimeout(() => toast(t('passport.complete'), 7000), 1500);
  return true;
}
/** Runner ids that are open-ended (no target): they earn a seal after this many seconds. */
const OPEN_ENDED_SECONDS = 8;
/** 'off' once the visitor sent Little Lotus home on this device */
const LOTUS_KEY = 't034.lotus';
/** practices that make a day's visit meaningful (the journey, Task 5) */
const VISIT_OF: Record<string, 'meditate' | 'garden' | 'companion' | 'ceremony' | 'story'> = {
  meditate: 'meditate', group: 'meditate', garden: 'garden', gardenOffer: 'garden', companionPat: 'companion', pet: 'companion', feedPet: 'companion', read: 'story',
  ...Object.fromEntries(['incense', 'candle', 'bell', 'drum', 'lamps', 'arhats', 'circum', 'prostrate', 'bow', 'chant', 'beads', 'woodfish', 'tea', 'meal', 'offer', 'fortune', 'koi'].map((k) => [k, 'ceremony'])),
};
const RUNNER_TO_SEAL: Record<string, string> = { group: 'meditate', sit: '', palms: '', kneel: '', greet: '', bow: '', chant: '', offer: '' };

// ---------------------------------------------------------------------------
// Preferences (all local; nothing personal is sent anywhere except the chosen display name)
// ---------------------------------------------------------------------------
/** qualityAuto: the device picks graphics quality each visit until the visitor chooses one in Settings. */
interface Prefs { name: string; look: number; quality: Quality; qualityAuto: boolean; season: Season; weather: Weather; time: TimeMode; audio: AudioPrefs; firstPerson: boolean; showNames: boolean; showNpcs: boolean; showGuests: boolean; showGiants: boolean; showSky: boolean; showSpirits: boolean; showSprites: boolean; breathVoice: boolean; showWard: boolean; background?: boolean; /** Ultra: every pixel of the screen. Saver: 30 pictures a second */ ultra?: boolean; saver?: boolean }
const isTouch = matchMedia('(pointer: coarse)').matches;
if (isTouch) document.querySelectorAll<HTMLElement>('[data-touch]').forEach((el) => { el.dataset.i18n = el.dataset.touch; });
/** the guardian dome covers the whole walled compound */
const WARD_DOME: { centre: [number, number]; radii: [number, number, number] } = { centre: [0, -3], radii: [68, 50, 96] };
/** the Festive Corner: between the pagoda and the path to Sudhana's shrine, facing the entrance path */
const CORNER = { x: 23.5, z: 42.3, yaw: -1.03, r: 2.9 };
const defaultPrefs: Prefs = { name: '', look: 0, quality: isTouch ? 'low' : 'medium', qualityAuto: true, season: 'auto', weather: 'auto', time: 'local', audio: structuredClone(DEFAULT_AUDIO), firstPerson: false, showNames: true, showNpcs: true, showGuests: true, showGiants: true, showSky: true, showSpirits: true, showSprites: true, breathVoice: true, showWard: true };
const prefs: Prefs = (() => {
  try {
    const p = JSON.parse(localStorage.getItem('t034.prefs') ?? '{}');
    // a quality saved before auto-detection existed (or set by the visitor) is a deliberate choice
    const qualityAuto = typeof p.qualityAuto === 'boolean' ? p.qualityAuto : !('quality' in p);
    return { ...defaultPrefs, ...p, qualityAuto, audio: { ...DEFAULT_AUDIO, ...(p.audio ?? {}), ch: { ...DEFAULT_AUDIO.ch, ...(p.audio?.ch ?? {}) } } };
  } catch { return defaultPrefs; }
})();
/** Why the current quality was chosen automatically (shown in the About panel; read by the tests). */
let qualityReason: QualityReason | 'chosen' = 'chosen';
const savePrefs = () => localStorage.setItem('t034.prefs', JSON.stringify(prefs));

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

function randomName() {
  const adj = t('names.adj').split(','), noun = t('names.noun').split(',');
  const a = adj[Math.floor(Math.random() * adj.length)], n = noun[Math.floor(Math.random() * noun.length)];
  return ['zh-Hans', 'zh-Hant', 'ja'].includes(lang()) ? a + n : lang() === 'ko' ? `${a} ${n}` : lang() === 'ms' ? `${n} ${a}` : `${a} ${n}`;
}

function toast(msg: string, ms = 4000) {
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
  $('toasts').appendChild(el); setTimeout(() => el.remove(), ms);
}

// ---------------------------------------------------------------------------
// Language selects and entry screen
// ---------------------------------------------------------------------------
setLang(detectLang());
function fillLangSelect(sel: HTMLSelectElement) {
  sel.innerHTML = LANGS.map((l) => `<option value="${l}">${LANG_NAMES[l]}</option>`).join('');
  sel.value = lang();
  sel.onchange = () => setLang(sel.value as Lang);
}
fillLangSelect($<HTMLSelectElement>('entry-lang'));
fillLangSelect($<HTMLSelectElement>('hud-lang'));
function refreshTexts() {
  translateDom();
  $('entry-title').textContent = L(CFG.name);
  $('entry-tagline').textContent = L(CFG.tagline);
  // contributing is a free click inside the temple; the entrance has the button only when there is a payment page to show
  document.querySelectorAll<HTMLElement>('.support-word').forEach((w) => { w.textContent = L(SUPPORT_UI.button); }); $('entry-support').hidden = !supportMoney();
  $('brand-name').textContent = L(CFG.name);
  document.title = `${L(CFG.name)} · the034`;
  $<HTMLSelectElement>('entry-lang').value = lang(); $<HTMLSelectElement>('hud-lang').value = lang();
}
onLangChange(() => { refreshTexts(); arrival?.draw(); if (app?.joined) app.onLang(); });
refreshTexts();

const nameInput = $<HTMLInputElement>('entry-name');
nameInput.value = prefs.name || randomName();
$('entry-reroll').onclick = () => (nameInput.value = randomName());
const looksEl = $('entry-looks');
ROBES.forEach((r, i) => {
  const b = document.createElement('button');
  b.className = 'look' + (i === prefs.look ? ' sel' : '');
  // a small portrait of the figure (public/looks, made by scripts/look-shots.mjs); the robe colour shows until it loads
  b.style.background = `#${r.robe.toString(16).padStart(6, '0')} url(/looks/${i}.webp) center / cover`;
  b.title = r.kind === 'monk' ? t('entry.monk') : t('entry.visitor');
  // screen readers hear "Monk's robe 2, selected" instead of an unnamed coloured circle
  b.setAttribute('aria-label', `${b.title} ${i + 1}`); b.setAttribute('aria-pressed', String(i === prefs.look));
  b.onclick = () => { prefs.look = i; looksEl.querySelectorAll('.look').forEach((x, k) => { x.classList.toggle('sel', k === i); x.setAttribute('aria-pressed', String(k === i)); }); };
  looksEl.appendChild(b);
});

var app: App | undefined; // var: a language change can reach the listener above before this line has run
var arrival: Arrival | undefined;
$('entry-go').onclick = () => enter();
// before the temple is opened: the same page, without the scenes; a plain close button of its own
$('entry-support').onclick = () => { const back = document.activeElement as HTMLElement | null, m = $('modal'); if (app) { app.openSupport(); return; } $('modal-body').innerHTML = supportHtml(); m.hidden = false; const x = m.querySelector<HTMLButtonElement>('.modal-x')!, shut = () => { x.onclick = null; m.hidden = true; $('modal-body').innerHTML = ''; document.removeEventListener('keydown', key); back?.focus(); }, key = (ev: KeyboardEvent) => { if (ev.key === 'Escape') shut(); }; x.onclick = shut; document.addEventListener('keydown', key); x.focus(); };
nameInput.onkeydown = (e) => { if (e.key === 'Enter') enter(); };
$('entry-retry').onclick = () => { prefs.quality = 'low'; prefs.qualityAuto = false; enter(); };
$('entry-return').onclick = () => { $('entry-fail').hidden = true; $('entry').classList.remove('failed'); if (arrival) { $('entry').hidden = true; arrival.show(); } };
// the 2D temple reads the same saved name, passport, journal and garden, so nothing is lost by choosing it
$('entry-tour').addEventListener('click', () => { prefs.name = (nameInput.value.trim() || prefs.name).slice(0, 20); savePrefs(); });
// Chinese visitors get the Chinese introduction page; others the English guide
const syncEntryLinks = () => {
  const zh = lang().startsWith('zh'), href = zh ? '/zh/' : '/guide/';
  // the no-3D tour (EN-07) has a page in every language
  $('entry-about').setAttribute('href', href); $('entry-tour').setAttribute('href', TOUR_PATH[lang()]); $('entry-no3d').setAttribute('href', TOUR_PATH[lang()]);
  $('entry-zh').hidden = zh;
};
syncEntryLinks(); onLangChange(syncEntryLinks);
/** Can this browser make a WebGL context at all? (Some locked-down or old browsers cannot.) */
function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    // Release the probe at once: browsers cap live WebGL contexts and evict the oldest one.
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch { return false; }
}
/** Never leave a visitor stuck on "Preparing…": explain, offer light graphics and a no-3D page. */
function showEntryFail(why = '') {
  sessionStorage.removeItem('t034.entered'); // don't auto-enter into the same failure on reload
  arrival?.hide(); $('hud').hidden = true;
  $('entry').hidden = false; $('entry-loading').hidden = true;
  $('entry-fail-msg').textContent = t(why === 'slow' ? 'fail.slow' : webglAvailable() ? 'entry.fail' : 'fail.none');
  $('entry-fail').hidden = false; $('entry').classList.add('failed');
  $('entry-fail').scrollIntoView({ block: 'nearest' });
}
/** Move the loading bar. Steps are named so the wait reads as progress, not a hang. */
function setProgress(f: number, step?: string) {
  const pct = Math.round(Math.max(0, Math.min(1, f)) * 100);
  $('entry-bar').style.width = pct + '%';
  $('entry-progress').setAttribute('aria-valuenow', String(pct));
  $('entry-pct').textContent = pct + '%';
  if (step) $('entry-step').textContent = t(step);
  bootLog.push(pct);
}
/** Progress values reported during this start-up (the tests check they rise to 100). */
const bootLog: number[] = [];
let booting = false;
/**
 * Building the temple can fail in three ways: the browser gives no 3D canvas (an error), the graphics driver drops it
 * half-way (the shader compile then never answers), or it simply stops. All three must reach the failure screen, so the
 * start-up races against a lost context and against a minute and a half without any progress.
 */
async function prepare(progress: (f: number, step?: string) => void) {
  const a = new App(); app = a;
  let moved = performance.now(), stop = 0;
  const guard = new Promise<never>((_, no) => {
    a.renderer.domElement.addEventListener('webglcontextlost', () => no(new Error('graphics lost during start-up')), { once: true });
    stop = window.setInterval(() => { if (performance.now() - moved > 90e3) no(new Error('slow')); }, 1000);
  });
  guard.catch(() => { /* reported by the race below */ });
  try {
    // audio must start inside the click itself: iPhones refuse sound started after a delay
    if (booting) a.sound.start();
    await new Promise((r) => setTimeout(r, 30)); // let the bar paint before the heavy work starts
    await Promise.race([a.prepare((f, step) => { moved = performance.now(); progress(f, step); }), guard]);
    return a;
  } catch (e) { a.dead = true; if (app === a) app = undefined; try { a.renderer.dispose(); } catch { /* already gone */ } throw e; } finally { clearInterval(stop); }
}
/** the temple being built behind the arrival screen, if any */
let preparing: Promise<App> | undefined;
let reportProgress: (f: number, step?: string) => void = () => {};
async function enter(then: Landing = null) {
  if (booting || app?.joined) return; // a double click must not build two temples
  booting = true;
  prefs.name = (nameInput.value.trim() || randomName()).slice(0, 20);
  savePrefs();
  arrival?.hide();
  $('entry').hidden = false; $('entry').classList.add('waiting'); $('entry').classList.remove('failed'); $('entry-fail').hidden = true;
  // No probe on the normal path: the renderer itself throws when WebGL is missing, and the catch below handles it.
  $('entry-loading').hidden = false; $<HTMLButtonElement>('entry-go').disabled = true;
  if (!preparing) { bootLog.length = 0; setProgress(0, 'load.start'); }
  sessionStorage.setItem('t034.entered', '1');
  try {
    // audio must start inside the click itself: iPhones refuse sound started after a delay
    app?.sound.start();
    reportProgress = setProgress;
    let a: App;
    try { a = await (preparing ?? prepare(setProgress)); } catch (e) {
      // the view behind the arrival screen may have failed with rich graphics: one quiet second try with light ones
      if (!preparing || !webglAvailable()) throw e;
      preparing = undefined; prefs.quality = 'low'; setProgress(0, 'load.start'); a = await prepare(setProgress);
    }
    preparing = undefined;
    await a.join(setProgress, then);
  } catch (e) {
    console.warn('3D start-up failed', e);
    try { app?.renderer.dispose(); } catch { /* already gone */ }
    app = undefined; preparing = undefined; freshCanvas(); showEntryFail((e as Error)?.message === 'slow' ? 'slow' : '');
  } finally {
    booting = false; $<HTMLButtonElement>('entry-go').disabled = false; $('entry').classList.remove('waiting');
  }
}
/** a canvas whose 3D context was lost or refused can never get another: the next try needs a new one */
function freshCanvas() { const c = $('scene'), n = c.cloneNode(false) as HTMLElement; c.replaceWith(n); }

/** The arrival screen: the real temple is built behind it, so the flight is live and Enter is quick. */
function openArrival() {
  $('entry').hidden = true;
  arrival = new Arrival({
    get name() { return prefs.name; },
    get last() { const z = lastPlace()?.zone; return z ? L(CFG.zones.find((x) => x.id === z)?.name) : ''; },
    form: () => { arrival!.hide(); $('entry').hidden = false; nameInput.focus({ preventScroll: true }); },
    enter: (then) => enter(then),
    skip: () => app?.skipFlight(),
    invited: (text) => { const m = /(?:[?&]room=|^)([A-Za-z0-9_-]{12})\s*$/.exec(text.trim()); return m ? `${location.origin}/?room=${m[1]}` : null; },
  });
  const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (saver || !webglAvailable()) { arrival.progress(1); return; } // the still picture stays; 3D is tried only when asked for
  reportProgress = (f) => arrival!.progress(f);
  bootLog.length = 0;
  // let the picture and buttons appear first
  setTimeout(() => {
    if (booting || app) return;
    preparing = prepare((f, step) => { bootLog.push(Math.round(f * 100)); reportProgress(f, step); });
    preparing.then((a) => { arrival!.progress(1); if (!booting && arrival!.open) { a.startFlight(); arrival!.live(true); arrival!.flying(!reducedMotion.matches); } else if (!booting) a.startFlight(); },
      (e) => { console.warn('live view unavailable', e); arrival!.progress(1); if (!booting) { preparing = undefined; freshCanvas(); } });
  }, 350);
}
/** a link or a notification that names a place: ?go=garden, wisdom, companion, family, last, or one of the temple's places */
const goTo = ((): Landing => { const g = new URLSearchParams(location.search).get('go') ?? ''; return ['garden', 'wisdom', 'companion', 'family', 'last'].includes(g) ? (g as Landing) : CFG.zones.some((z) => z.id === g) ? `zone:${g}` : null; })();
const wantAuto = sessionStorage.getItem('t034.entered') && new URLSearchParams(location.search).get('auto') !== '0';
// automated browsers get the plain entry form unless they ask for the arrival screen (?arrival=1)
const automated = (navigator as Navigator & { webdriver?: boolean }).webdriver === true && new URLSearchParams(location.search).get('arrival') !== '1';
$('arrival').hidden = true; $('entry').hidden = false;
// everything below this file's class must exist first
queueMicrotask(() => { startSync(); const back = sessionStorage.getItem('t034.back'); sessionStorage.removeItem('t034.back'); if (goTo) { const u = new URL(location.href); u.searchParams.delete('go'); history.replaceState(history.state, '', u); } if (wantAuto || (goTo && prefs.name)) enter(goTo ?? (back ? 'last' : null)); else if (!automated) openArrival(); });

// ---------------------------------------------------------------------------
// The running temple
// ---------------------------------------------------------------------------
interface Peer { av: Avatar; tgt: THREE.Vector3; yaw: number; state: PeerState }

const zoneBy = (id: string) => CFG.zones.find((z) => z.id === id);
/** the money part of the support page: words, the payment company's own page, or a code to scan */
const supportHtml = () => !supportMoney() ? `<h2>❤ ${esc(L(SUPPORT_UI.button))}</h2><p>${esc(L(SUPPORT_UI.free))}</p>` : `<h2>❤ ${esc(L(SUPPORT_UI.button))}</h2>${supportReady() ? '' : `<p class="support-preview" role="note">${esc(L(SUPPORT_UI.preview))}</p>`}<p>${esc(L(SUPPORT_UI.intro))}</p>
  ${/^https:/.test(SUPPORT.link) ? `<p><a class="support-pay" href="${esc(SUPPORT.link)}" target="_blank" rel="noopener noreferrer">❤ ${esc(L(SUPPORT_UI.pay))}</a></p><p class="tiny muted">${esc(L(SUPPORT_UI.payNote))}</p>` : supportReady() ? '' : `<p><button class="support-pay" disabled>❤ ${esc(L(SUPPORT_UI.pay))}</button></p>`}
  ${SUPPORT.qr ? `<p>${esc(L(SUPPORT_UI.scan))}</p><img class="support-qr" src="${esc(SUPPORT.qr)}" alt="DuitNow QR" width="260">${SUPPORT.payee ? `<p>${esc(L(SUPPORT_UI.payee))} <b>${esc(SUPPORT.payee)}</b></p>` : ''}<p><a class="support-pay" href="${esc(SUPPORT.qr)}" download="lingshan-duitnow-qr.png">⬇ ${esc(L(SUPPORT_UI.save))}</a></p><p class="small">${esc(L(SUPPORT_UI.phone))}</p>` : ''}<p class="small muted">${esc(L(SUPPORT_UI.honest))}</p>`;
class App {
  renderer: THREE.WebGLRenderer;
  camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 5000);
  // set in start(): the constructor only makes the renderer, so a WebGL failure surfaces at once
  world!: World;
  controls!: Controls;
  sound = new SoundEngine(prefs.audio);
  captions = new ChantCaptions(this.sound);
  me!: Avatar;
  peers = new Map<string, Peer>();
  npcs: { av: Avatar; def: (typeof CFG.npcs)[number]; len: number; segs: number[] }[] = [];
  /** the Eight Immortals and other legendary guests */
  guests: { av: Immortal; def: (typeof CFG.guests)[number]; len: number; segs: number[]; said: number; met: boolean; d: number }[] = [];
  spells = new Spells(); giants!: Giants; sky!: SkyBeasts; private guestBuilt = 0;
  net!: Net;
  runner!: ActivityRunner;
  /** how this start-up went, for the About panel and the tests */
  boot = { quality: prefs.quality as Quality, reason: 'chosen' as QualityReason | 'chosen', gpu: '', log: bootLog };
  community = new Community(CFG.id);
  zone: ZoneDef | null = null;
  rooms: RoomInfo[] = [];
  /** the room this visitor is in, as the server describes it (private rooms are unlisted: their id is the invite code) */
  here: RoomHere | null = null;
  /** set while a private room this visitor asked for is being made; roomError is the last refusal (for the tests) */
  private madeRoom = false;
  roomError = '';
  total = 1;
  session: GroupSession | null = null;
  clock = new THREE.Clock();
  fps = 60; private fpsAcc = 0; private fpsN = 0; private lowFpsFor = 0;
  private lastTime = 0;
  private lanternGroup = new THREE.Group();
  private lanternCount = 0;
  private stats = { incense: 0 };
  /** visitor id → last time they fed the koi (s), to celebrate feeding together */
  private koiFeeders = new Map<string, number>();
  private koiCheer = -99;
  /** temple cats and puppies; nearPet is the index of the one beside the visitor (-1: none) */
  pets!: Pets;
  nearPet = -1;
  private petMet = new Map<number, number>();
  private petFed = new Map<number, number>();
  /** 小莲 Little Lotus, the floating guide; guide.tips is what the panel can say here, guide.i the one shown */
  lotus!: LittleLotus;
  guide = { on: false, i: 0, hello: false, tips: [] as { kind: string; text: string; go?: string }[] };
  /** festival days: calendar, decorations, practice, seals (src/app/festivals.ts) */
  fest!: Festivals;
  /** the visitor's own plot in the Field of Merit garden (src/app/garden.ts) */
  garden!: Garden;
  pals!: Companions;
  companion!: Companion;
  private owners = new Map<string, Owner>();
  /** lamps together, laps round the pagoda and bowing together in the visitor's room (src/app/coop.ts) */
  coop!: Coop;
  /** rare wonders: apsaras, auspicious clouds, rainbow, moonlit lotus, cranes (src/app/wonders.ts) */
  wonders!: Wonders;
  water!: Water;
  ambience!: Ambience;
  /** which shared materials carry the Phase 2 surface detail (for checks) */
  polish = POLISH;

  constructor() {
    // First guess from cheap signals; the GPU name below can only lower it.
    const nav = navigator as Navigator & { deviceMemory?: number };
    const signals = { touch: isTouch, cores: nav.hardwareConcurrency, memory: nav.deviceMemory, proven: proven() };
    if (prefs.qualityAuto) { const p = pickQuality(signals); prefs.quality = p.quality; qualityReason = p.reason; } else qualityReason = 'chosen';
    const canvas = $<HTMLCanvasElement>('scene');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: prefs.quality !== 'low', powerPreference: 'high-performance' });
    // a software renderer (no graphics chip) draws every pixel on the CPU: always use light graphics there
    const gpu = gpuName(this.renderer.getContext()) ?? '';
    if (prefs.qualityAuto) { const p = pickQuality({ ...signals, gpu }); prefs.quality = p.quality; qualityReason = p.reason; }
    savePrefs();
    const q = prefs.quality;
    this.boot.quality = q; this.boot.reason = qualityReason; this.boot.gpu = gpu;
    // if the graphics driver drops the context mid-visit, say so and offer a reload instead of a frozen view
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      if (!this.joined) return; // still starting: prepare() notices and shows the start-up failure screen
      this.keepPlace();
      // phones take the graphics memory back from an app that waits in the background: open the temple again where the visitor
      // stood, without asking. If that happens twice within two minutes something is wrong, and the visitor decides below.
      const again = Number(sessionStorage.getItem('t034.lostAt')) || 0; sessionStorage.setItem('t034.lostAt', String(Date.now()));
      if (native && Date.now() - again > 120e3) { const go = () => { if (document.hidden) return; sessionStorage.setItem('t034.back', '1'); location.reload(); }; go(); document.addEventListener('visibilitychange', go); return; }
      const b = document.createElement('button'); b.className = 'primary context-lost'; b.textContent = t('entry.lost');
      b.onclick = () => location.reload(); document.body.appendChild(b);
    }, { once: true });
    const cap = q === 'low' ? 1 : q === 'medium' ? 1.5 : prefs.ultra ? 3 : 2;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, cap));
    // on a phone or tablet left on Automatic, the picture grows sharper as long as the device keeps up, and softer when it does not
    if (prefs.qualityAuto && isTouch && !/swiftshader|llvmpipe|software/i.test(gpu)) this.sharp = new Sharpness(this.renderer, Math.min(devicePixelRatio, 2));
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.renderer.shadowMap.enabled = q !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  /** joined: the visitor is inside. dead: this start-up was given up. */
  joined = false; dead = false;
  sharp?: Sharpness;
  home!: Home;
  private flightAt = -1; private flightStill = false;
  /** Show the finished temple behind the arrival screen: the eight-second flight, then a quiet view. */
  startFlight() { this.flightAt = performance.now(); this.flightStill = reducedMotion.matches; this.renderer.setAnimationLoop(() => this.flightFrame()); }
  skipFlight() { if (this.flightAt >= 0) this.flightAt = performance.now() - (FLIGHT_SECONDS + 1) * 1000; }
  flightInfo() { return { s: this.flightAt < 0 ? -1 : (performance.now() - this.flightAt) / 1000, at: this.camera.position.toArray().map((v) => +v.toFixed(1)) }; }
  private flightFrame() {
    const dt = Math.min(0.1, this.clock.getDelta()), now = this.clock.elapsedTime, s = (performance.now() - this.flightAt) / 1000;
    this.camera.fov = this.camera.aspect < 0.8 ? 72 : 55; this.camera.updateProjectionMatrix();
    flyAt(this.camera, s, this.flightStill); if (s > FLIGHT_SECONDS) arrival?.flying(false);
    this.world.setTimeOfDay(dayFraction(prefs.time));
    this.updateNpcs(dt, now);
    // no guest may fly through the picture
    for (const g of this.guests) if (g.av.root.visible && g.av.root.position.distanceTo(this.camera.position) < 38) g.av.root.visible = false;
    if (this.giants.group.visible) { this.giants.clear(this.camera.position, 34); for (const g of this.giants.list) if (g.label) g.label.visible = false; }
    this.world.update(now, dt, this.camera.position, this.controls.pos, this.camera);
    this.fest.update(now, dt);
    this.water.update(dt, this.camera.position, (this.world.scene.fog as THREE.Fog).color, reducedMotion.matches);
    this.renderer.toneMappingExposure = 0.95 + this.world.night * 0.3;
    this.renderer.render(this.world.scene, this.camera);
  }

  /**
   * Build the temple in slices, yielding to the browser between them so the loading bar moves.
   * Throws if anything fails; enter() then shows the friendly failure panel.
   */
  async prepare(progress: (f: number, step?: string) => void) {
    const q = prefs.quality;
    let last = performance.now();
    // yield only when ~50 ms of work has piled up: enough to paint the bar, without slowing the build
    const breathe = async () => { if (performance.now() - last > 50) { await new Promise((r) => setTimeout(r, 0)); last = performance.now(); } };
    polishMaterials(q); this.water = new Water(q); // before the world is built, so its shared materials carry the detail
    this.world = new World(CFG, { quality: q, season: prefs.season, weather: prefs.weather, time: prefs.time }, true, FAUNA_GROUPS);
    const steps: [number, string][] = [[0.12, 'load.land'], [0.3, 'load.halls'], [0.86, 'load.life']];
    for (const f of this.world.build()) {
      const step = steps.filter(([at]) => f >= at).pop()?.[1] ?? 'load.land';
      progress(f * 0.75, step); await breathe();
    }
    this.world.scene.add(this.lanternGroup);
    this.water.attach(this.world.scene, this.world.apis, CFG.waterfallPos);
    this.controls = new Controls(this.renderer.domElement, this.camera, this.world);
    this.controls.view = viewPrefs; this.controls.calm = () => reducedMotion.matches; this.controls.setMode(viewPrefs.mode);
    this.world.solids = new Solids(CFG.worldRadius + 12, (x, z) => this.world.groundY(x, z));
    this.controls.teleport(CFG.spawn[0], CFG.spawn[1], CFG.spawnFacing);
    this.controls.onMoveIntent = () => { if (this.runner.state !== 'idle') this.runner.interrupt(); };
    this.runner = new ActivityRunner({
      walkTo: (x, z) => this.controls.walkTo(x, z),
      distTo: (x, z) => Math.hypot(this.controls.pos.x - x, this.controls.pos.z - z),
      face: (x, z) => { this.controls.yaw = Math.atan2(x - this.controls.pos.x, z - this.controls.pos.z); },
      setPose: (p) => this.me.setPose(p),
    });
    this.runner.onChange = () => this.renderActivity();
    this.runner.onFinish = (id, completed, _count, elapsed) => {
      const seal = id in RUNNER_TO_SEAL ? RUNNER_TO_SEAL[id] : id;
      if (completed || elapsed >= OPEN_ENDED_SECONDS) {
        if (seal) stamp('do:' + seal);
        const what = VISIT_OF[id]; if (what) this.home?.did(what, id);
      }
    };
    progress(0.78, 'load.monks'); await breathe();
    this.spawnNpcs();
    this.pets = new Pets(PET_DEFS, { quality: q, groundY: (x, z) => this.world.groundY(x, z) });
    this.pets.onSound = (k, p) => this.sound[k]({ x: p.x, y: p.y + 0.3, z: p.z });
    this.world.scene.add(this.pets.group);
    this.lotus = new LittleLotus();
    this.world.scene.add(this.lotus.group);
    this.fest = new Festivals(this.festHost()); // before the shader pre-compile, so today's decorations are compiled too
    this.garden = new Garden({
      world: this.world, runner: this.runner, sound: this.sound, toast, esc,
      modal: (html: string) => this.modal(html), closeModal: () => this.closeModal(),
      today: () => ymdKey(this.fest.today),
      mine: () => { const f = this.home?.get('garden'); return f?.open ? [t('sanct.mine'), () => f.open!()] : null; },
    });
    this.pals = new Companions({ collide: (x, z, r) => this.world.collide(x, z, r), groundY: (x, z) => this.world.pavedY(x, z), colliders: this.world.colliders, radius: CFG.worldRadius });
    this.world.scene.add(this.pals.group);
    this.companion = new Companion({
      pals: this.pals, runner: this.runner, sound: this.sound, toast, esc,
      me: () => ({ x: this.controls.pos.x, z: this.controls.pos.z, setYaw: (y: number) => { this.controls.yaw = y; }, reach: (r) => { if (this.me) this.me.reach = r; }, moving: () => this.controls.moving() }),
      view: Object.defineProperties({}, { yaw: { get: () => this.controls.camYaw, set: (v) => { this.controls.camYaw = v; }, enumerable: true }, pitch: { get: () => this.controls.camPitch, set: (v) => { this.controls.camPitch = v; }, enumerable: true }, dist: { get: () => this.controls.dist, set: (v) => { this.controls.dist = v; }, enumerable: true }, first: { get: () => this.controls.firstPerson }, focus: { value: this.controls.focus } }) as CompanionHost['view'],
      reduced: () => reducedMotion.matches,
      modal: (html: string) => this.modal(html), closeModal: () => this.closeModal(),
      today: () => ymdKey(this.fest.today),
      send: (k, d) => this.net?.send(k === 'cpat' ? { t: 'act', k: 'cpat' } : { t: 'act', k: 'companion', d: d ?? '' }),
      changed: () => this.renderActions(),
    });
    const corners: [number, number][] = [[-43, 60], [43, 60], [-43, -66], [43, -66]];
    this.ward = new Ward({ ...WARD_DOME, pillars: corners, groundY: (x, z) => this.world.groundY(x, z), low: this.world.settings.quality === 'low' });
    this.world.scene.add(this.ward.group, this.spells.points);
    this.giants = new Giants((x, z) => this.world.groundY(x, z), this.world.settings.quality === 'low' ? 0.6 : 1); this.giants.names((id) => L(CFG.giants[id])); this.world.scene.add(this.giants.group);
    this.sky = new SkyBeasts(); this.sky.names((id) => L(CFG.sky[id])); this.world.scene.add(this.sky.group);
    this.sprites = new LittleSprites(this.world, SPRITE_HOMES, this.world.settings.quality === 'low'); this.spriteNames(); this.world.scene.add(this.sprites.group);
    // the animals' human forms: fewer at once on a simple device
    this.spirits = new Spirits({ low: 2, medium: 5, high: 7 }[this.world.settings.quality]); this.world.scene.add(this.spirits.group);
    this.spirits.sources = spiritSouls({ fauna: this.world.fauna, pets: this.pets, pals: this.pals, sky: this.sky, scene: this.world.scene, guests: this.guests, swarm: this.world.apis.butterflies, pond: this.world.apis.pond, on: { guests: () => prefs.showGuests, sky: () => prefs.showSky } });
    this.spirits.onBubble = (n) => spiritWords(n, lang()); this.spirits.onChime = (p, up) => this.sound.chime(p, up);
    this.corner = new FestiveCorner(CORNER.x, this.world.groundY(CORNER.x, CORNER.z), CORNER.z, CORNER.yaw);
    this.world.scene.add(this.corner.root); this.world.colliders.push({ x: CORNER.x, z: CORNER.z, r: CORNER.r });
    this.world.colliders.push(...corners.map(([x, z]) => ({ x, z, r: 0.85 })));
    this.wonders = new Wonders({
      world: this.world, runner: this.runner, sound: this.sound, camera: () => this.camera, toast, esc,
      today: () => this.fest.today, zone: () => this.zone?.id ?? null, reduced: () => reducedMotion.matches,
      seal: (id) => { const k = 'wonder:' + id; if (passport.seals[k]) return false; passport.seals[k] = Date.now(); savePassport(); toast('🔴 ' + t('wonders.seal', { name: t(`wonder.${id}.name`) }), 5000); return true; },
      hasSeal: (id) => passport.seals['wonder:' + id],
    });
    this.world.setTimeOfDay(dayFraction(prefs.time));
    this.controls.update(0);
    this.camera.updateMatrixWorld();
    this.net = new Net(wsUrl()); // connects in join()
    // Compile every shader now, while the bar is up, instead of freezing on the first frame.
    // Where the browser supports parallel compilation this also keeps the page responsive.
    progress(0.82, 'load.lanterns'); await new Promise((r) => setTimeout(r, 0));
    try { await this.renderer.compileAsync(this.world.scene, this.camera); } catch (e) { console.warn('shader pre-compile skipped', e); }
    progress(0.97, 'load.lanterns'); await breathe();
    addEventListener('resize', () => { if (this.dead) return; this.controls.fit(); this.renderer.setSize(innerWidth, innerHeight); });
    this.world.solids.buildQuietly(this.world.scene);
  }

  /** The visitor comes in: their figure, the other visitors, the buttons, the sound. */
  async join(progress: (f: number, step?: string) => void, then: Landing = null) {
    this.renderer.setAnimationLoop(null); this.flightAt = -1; this.giants.clear(this.camera.position, 0);
    this.controls.fit(); this.controls.settle();
    this.me = new Avatar(ROBES[prefs.look] ?? ROBES[0], prefs.name, { self: true });
    this.world.scene.add(this.me.root);
    this.coop = new Coop({
      net: this.net, world: this.world, runner: this.runner, sound: this.sound, toast, stamp,
      zone: () => this.zone, pos: () => this.controls.pos, quiet: () => !!this.here?.quiet,
      peer: (id) => { const p = this.peers.get(id); return p && { state: p.state, muted: isMuted(p.state), blocked: isBlocked(p.state) }; },
    }); // before setupNet, so the room's counts sent on joining are heard
    this.setupNet();
    this.world.faunaClock = () => this.net.serverNow() / 1000; // every visitor sees the same animals
    this.home = new Home(this.homeHost()); this.makeSupport();
    this.net.on((m) => this.home.net(m));
    this.setupHud();
    this.loadCommunity();
    this.sound.start(); // already started by the Enter click; this resumes it after an auto-enter
    if (prefs.background) this.sound.setBackground(true, L(CFG.name));
    if (CFG.waterfallPos) this.sound.setWaterfall(CFG.waterfallPos[0], 4, CFG.waterfallPos[1]);
    const groves = CFG.structures.filter((d) => d.type === 'bamboo').map((d) => ({ x: d.pos[0], z: d.pos[1], r: Math.max((d.params?.w as number) ?? 20, (d.params?.d as number) ?? 14) / 2 }));
    this.ambience = new Ambience(this.sound, () => this.controls && ({
      pos: this.camera.position, frac: dayFraction(prefs.time), night: this.world.night, raining: this.world.rain, wind: this.world.windLevel,
      indoor: !!this.world.interiorAt(this.controls.pos.clone().setY(this.controls.pos.y + 1)), quiet: !!this.here?.quiet,
      water: this.water.bodies, groves,
    }));
    this.ambience.start();
    progress(1, 'load.ready');
    $('entry').hidden = true; $('entry-loading').hidden = true; $('hud').hidden = false;
    setTimeout(() => $('hint').style.opacity = '0', 9000);
    this.joined = true;
    // someone who chose where to go is taken there; the welcome tour and greetings wait for another visit
    this.rests();
    if (then) this.land(then); else this.maybeOrient();
    this.setupGuide();
    this.renderer.setAnimationLoop(() => this.frame());
    (window as any).__t034 = this;
    this.home.entered(!localStorage.getItem('t034.been')); localStorage.setItem('t034.been', '1');
  }

  /** remember where the visitor stands, for "Continue my visit"; a family's garden is only reached through its room */
  keepPlace() { if (this.joined && !this.here?.fam) rememberPlace({ x: this.controls.pos.x, z: this.controls.pos.z, yaw: this.controls.yaw, zone: this.zone?.id ?? '' }); }
  /** a call, a locked screen, another app: keep the place, rest the sound; on return pick both up and look for the others at once */
  private rests() {
    setInterval(() => { if (!document.hidden) this.keepPlace(); }, 15000);
    addEventListener('pagehide', () => this.keepPlace());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.keepPlace(); if (isTouch && !prefs.background) this.sound.rest(true); return; }
      if (isTouch) this.sound.rest(false); this.clock.getDelta(); this.net.wake();
    });
  }

  /** open what was chosen on the arrival screen */
  land(then: Exclude<Landing, null>) {
    if (then === 'last') { const p = lastPlace(); if (p) { const [x, z] = this.world.collide(p.x, p.z); this.controls.teleport(x, z, p.yaw); } }
    else if (then.startsWith('zone:')) { const z = zoneBy(then.slice(5)); if (z) this.travelTo(z); }
    else if (then.startsWith('peace:')) this.home.get('peace')?.act?.('go:' + then.slice(6));
    // rooms need the connection, which is made a moment after the visitor comes in
    else if (then === 'family') { const f = this.home.get('family'), go = (n: number) => { if (this.net.status === 'online' || n > 40) { if (f) f.open?.(); else this.openRooms(); } else setTimeout(() => go(n + 1), 250); }; go(0); }
    else if (then === 'companion' && !this.home.get('companion')) this.companion.openPanel();
    else if (then === 'garden' && !this.home.get('garden')) { const z = CFG.zones.find((x) => x.id === 'garden'); if (z) this.travelTo(z); }
    else this.home.get(then)?.open?.();
  }

  /** what the features of the spiritual home may use of the running temple */
  homeHost() {
    const zoneOf = (id: string) => CFG.zones.find((z) => z.id === id);
    return {
      world: this.world, controls: this.controls, runner: this.runner, sound: this.sound, net: this.net,
      renderer: this.renderer, camera: this.camera, garden: this.garden, companion: this.companion,
      coop: () => this.coop, joinSession: (wait?: number) => this.joinSession(wait),
      me: () => this.me, name: () => prefs.name, quality: () => prefs.quality, reduced: () => reducedMotion.matches,
      zone: () => this.zone, here: () => this.here, peers: () => [...this.peers].map(([id, p]) => ({ id, state: p.state, av: p.av })),
      $, esc, toast, modal: (html: string) => this.modal(html), closeModal: () => this.closeModal(),
      travel: (id: string) => { const z = zoneOf(id); if (z) this.travelTo(z); },
      goTo: (x: number, z: number, yaw: number, cam: { yaw?: number; pitch?: number; dist?: number } = {}) => {
        const c = this.controls; this.runner.interrupt(); c.teleport(x, z, yaw);
        c.frame(cam);
      },
      action: (id: ActionId) => this.doAction(id), journal: (p?: { title?: string; text?: string }) => this.openJournal(p),
      meditate: (m?: number) => (m ? this.startMeditation(m * 60) : this.openMeditate()),
      scripture: (id?: string) => this.openScripture(id), passport: () => this.openPassport(), rooms: () => this.openRooms(), invite: () => { this.invite(); }, map: () => this.openMap(),
      shareCard: (title: string, body: string[], accent?: string) => this.shareCard(title, body, accent),
      stamp, seals: () => ({ n: SEAL_KEYS.filter((k) => passport.seals[k]).length, total: SEAL_KEYS.length }),
      refresh: () => this.renderActions(),
    };
  }

  onLang() {
    this.captions.texts();
    this.me.setName(prefs.name, { self: true });
    for (const n of this.npcs) n.av.setName(L(n.def.name), { npc: true });
    for (const g of this.guests) g.av.setName(L(g.def.name));
    this.giants?.names((id) => L(CFG.giants[id])); this.sky?.names((id) => L(CFG.sky[id])); this.spriteNames(); this.supportNames();
    this.renderActions();
    this.renderActivity();
    this.renderRooms();
    if (this.guide.on) this.renderGuide();
    this.home.lang();
  }

  // ------------------------------------------------------------------ NPCs
  spawnNpcs() {
    for (const def of CFG.npcs) {
      const av = new Avatar({ kind: 'monk', robe: def.robe, sash: 0xd8a84a, skin: 0xf2c9a4, hair: 0 }, L(def.name), { npc: true });
      const segs: number[] = []; let len = 0;
      for (let i = 0; i < def.route.length; i++) {
        const a = def.route[i], b = def.route[(i + 1) % def.route.length];
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push(d); len += d;
      }
      if (def.pose) av.setPose(def.pose);
      av.root.visible = prefs.showNpcs;
      this.world.scene.add(av.root);
      this.npcs.push({ av, def, len, segs });
    }
    for (const def of CFG.guests) {
      const av = new Immortal(def.id, L(def.name), false, true); av.root.visible = false;
      const segs = def.route.map((a, i) => { const b = def.route[(i + 1) % def.route.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); });
      this.world.scene.add(av.root);
      this.guests.push({ av, def, len: segs.reduce((x, y) => x + y, 0), segs, said: -1, met: false, d: 999 });
    }
  }

  /** the guardian ward: shared by everyone every 20 minutes, or watched on request (then it starts where you are looking) */
  ward!: Ward; wardOwn: { at: number; facing: number } | null = null; private wardLast = -1;
  /** automated browsers see it only on request, so that it never lands in the middle of another test */
  wardAuto = !(navigator as Navigator & { webdriver?: boolean }).webdriver;
  /** look up and follow the nearest flying animal for a while; moving, or the end of the time, returns the view */
  /** `t`: seconds of animation since it began (frame time, so a slow device still gets the whole turn and follow) */
  skyOwn: { t: number; i: number; q: THREE.Quaternion } | null = null;
  spirits!: Spirits;
  sprites!: LittleSprites;
  /** "Support the website": the stands beside the thank-you scenes, and the scene that is playing. Seen by this visitor only. */
  stands: SupportStands | null = null; wave: GoldenWave | null = null; thanksOwn: { id: ThanksId; t: number; step: number } | null = null; private standNear: string | null = null;
  supportNames() { this.stands?.names(prefs.showNames ? (id) => { const k = THANKS.find((q) => q.id === id)!; return k.icon + ' ' + L(k.name); } : null); }
  makeSupport() {
    this.stands = new SupportStands(THANKS.map((k) => { const z = zoneBy(k.zone)!, [sx, sz] = z.stand!, [fx, fz] = z.face!, l = Math.hypot(fx - sx, fz - sz) || 1, dx = (fx - sx) / l, dz = (fz - sz) / l, [x, zz] = this.world.collide(sx + dx * 0.5 - dz * 1.5, sz + dz * 0.5 + dx * 1.5, 0.35); return { id: k.id, x, y: this.world.pavedY(x, zz), z: zz, yaw: Math.atan2(sx - x, sz - zz) }; }));
    this.wave = new GoldenWave(...WARD_DOME.centre); this.world.scene.add(this.stands.group, this.wave.mesh); this.supportNames();
    // the dining hall's aisle is narrow: its stand is only for show, so that the way to the stage stays open
    this.world.colliders.push(...this.stands.places.filter((q) => q.id !== 'chefs').map((q) => ({ x: q.x, z: q.z, r: 0.22 }))); this.controls.obstaclesChanged();
    const before = this.controls.onTap; this.controls.onTap = (cx, cy) => { if (before?.(cx, cy)) return true; const r = this.renderer.domElement.getBoundingClientRect(), id = this.stands!.hit(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2, this.camera); if (id) this.openSupport(id as ThanksId); return !!id; };
    $('btn-support').onclick = () => this.openSupport(this.standNear as ThanksId | null);
  }
  openSupport(first: ThanksId | null = null) {
    const list = first ? [...THANKS].sort((a, b) => Number(b.id === first) - Number(a.id === first)) : THANKS;
    this.modal(supportHtml() + `<h3>🎁 ${esc(L(supportMoney() ? SUPPORT_UI.thanks : SUPPORT_UI.choose))}</h3>${supportMoney() ? `<p class="small muted">${esc(L(SUPPORT_UI.trust))}</p>` : ''}<div class="zone-list sprite-list">${list.map((k) => `<button data-thanks="${k.id}"${k.id === first ? ' class="mine"' : ''}><b>${k.icon} ${esc(L(k.name))}</b><br><span class="tiny">${esc(L(k.note))}</span></button>`).join('')}</div>`);
    $('modal-body').querySelectorAll<HTMLButtonElement>('[data-thanks]').forEach((b) => (b.onclick = () => { this.closeModal(); this.playThanks(b.dataset.thanks as ThanksId); }));
  }
  /** go to the scene and start it from its best moment */
  playThanks(id: ThanksId) {
    this.stopThanks(); const k = THANKS.find((q) => q.id === id)!, z = zoneBy(k.zone)!, [sx, sz] = z.stand!, [fx, fz] = z.face!, c = this.controls; this.runner.interrupt(); this.spriteOwn = null; this.skyOwn = null;
    c.teleport(sx, sz, Math.atan2(fx - sx, fz - sz)); c.frame({ pitch: id === 'dome' ? 0.05 : id === 'sprites' ? 0.5 : 0.22, dist: id === 'dome' ? 9 : id === 'sprites' ? 4.6 : 5 }); c.camYaw += { dome: 0, monk: 0.45, chefs: 0, duel: 0, koi: 0.4, sprites: 1.4 }[id]; this.thanksOwn = { id, t: 0, step: -1 };
    if (id === 'dome') { this.wardOwn = { at: performance.now() - (WARD_LAST - 5) * 1000, facing: Math.atan2(fx - sx, fz - sz) }; this.wardLast = -1; }
    if (id === 'duel') { this.world.apis.bambooDuel?.show(0); this.world.apis.bambooDuel?.show(-1); }
    if (id === 'sprites') { prefs.showSprites = true; this.sprites.dance(sx, sz, this.net.serverNow() / 1000, k.secs); }
    toast('❤ ' + L(supportMoney() ? SUPPORT_UI.started : SUPPORT_UI.thankFree), 6000); this.sound.bowl();
  }
  stopThanks() { const o = this.thanksOwn; if (!o) return; this.thanksOwn = null; if (o.id === 'monk') this.world.apis.sweeper?.show(-1); if (o.id === 'chefs') this.world.apis.chefs?.show(-1); if (o.id === 'dome') { this.wave?.set(-1, 0, false); this.ward.fade = 1; } if (o.id === 'sprites') this.sprites.party = null; }
  updateSupport(dt: number, now: number) {
    if (this.stands) { const near = this.stands.update(now, this.controls.pos, reducedMotion.matches, !!this.thanksOwn); if (near !== this.standNear) { this.standNear = near; const k = THANKS.find((q) => q.id === near); document.querySelector<HTMLElement>('#btn-support .support-word')!.textContent = L(k ? k.name : SUPPORT_UI.button); } }
    const o = this.thanksOwn; if (!o) return; o.t += dt; const secs = THANKS.find((q) => q.id === o.id)!.secs; if (o.t > secs) { this.stopThanks(); return; }
    // the monk and the chefs go through their best acts one after another
    const run = (api: Record<string, (...a: never[]) => unknown> | undefined, acts: string[]) => { if (!api) return; const ids = api.ids() as string[], lens = api.lens() as number[]; let at = 0, i = 0; for (; i < acts.length; i++) { const L0 = lens[ids.indexOf(acts[i])] + 0.4; if (o.t < at + L0) break; at += L0; } if (i !== o.step) { o.step = i; (api.show as unknown as (n: number) => void)(i < acts.length ? ids.indexOf(acts[i]) : -1); } };
    if (o.id === 'monk') { const api = this.world.apis.sweeper; if (api) { const ids = api.ids() as string[], lens = api.lens() as number[]; run(api, ids.map((q, i) => [q, lens[i]] as const).sort((a, b) => b[1] - a[1]).map((q) => q[0]).slice(0, 12)); } }
    if (o.id === 'chefs') run(this.world.apis.chefs, ['cross', 'spin', 'bun', 'lid', 'rain', 'harmony']);
    if (o.id === 'koi') { const n = Math.floor(o.t / 3); if (n !== o.step && n < 7) { o.step = n; const z = zoneBy('pond')!, [sx, sz] = z.stand!, [fx, fz] = z.face!, l = Math.hypot(fx - sx, fz - sz), a = n * 2.1; this.world.apis.pond?.feed(sx + ((fx - sx) / l) * 5.4 + Math.sin(a) * 0.9, sz + ((fz - sz) / l) * 5.4 + Math.cos(a) * 0.9); } }
    // the dome keeps step with the wave, however few pictures a slow device draws
    if (o.id === 'dome') { if (this.wardOwn) this.wardOwn.at = performance.now() - (WARD_LAST - 5 + o.t) * 1000; this.ward.fade = Math.min(1, o.t / 2.5); const w = (o.t - 7) / 7.5; this.wave?.set(w, now, reducedMotion.matches); if (w > 0 && o.step < 0) { o.step = 0; this.ward.boost = 1.6; this.sound.bowl(); toast('🌅 ' + L(SUPPORT_UI.strong), 8000); } }
  }
  spriteNames() { this.sprites?.names(prefs.showNames ? (id) => L(SPRITE_NAMES[id]) : null); }
  openSprites() {
    this.modal(`<h2>🌱 ${esc(L(SPRITE_UI.title))}</h2><p class="small">${esc(L(SPRITE_UI.hint))}</p><div class="zone-list sprite-list">${SPRITE_HOMES.map((h) => `<button data-sp="${h.id}"><b>${esc(L(SPRITE_NAMES[h.id]))}</b><br><span class="tiny">${esc(L(SPRITE_NOTES[h.id]))}</span></button>`).join('')}</div>`);
    $('modal-body').querySelectorAll<HTMLButtonElement>('[data-sp]').forEach((b) => (b.onclick = () => { this.closeModal(); this.visitSprite(b.dataset.sp as SpriteId); }));
  }
  /** a close look at the group after the visitor chose it; moving, looking round, or the end of the time gives the view back */
  spriteOwn: { t: number; id: SpriteId; yaw: number; pitch: number; a: number; up: number; far: number; next: number; cut: boolean } | null = null; private spriteLook = new THREE.Vector3(); private spriteEye = new THREE.Vector3(); private sight = new ClearView();
  updateSpriteView(dt: number) {
    const o = this.spriteOwn; if (!o) return; o.t += dt; const c = this.controls, g = this.sprites.groups.find((q) => q.home.id === o.id)!;
    if (o.t > 14 || !prefs.showSprites || (o.t > 0.5 && c.speed > 0.3) || Math.abs(c.camYaw - o.yaw) > 0.05 || Math.abs(c.camPitch - o.pitch) > 0.05) { this.spriteOwn = null; return; }
    const m = g.mid, r = g.home.air ? 2 : 1.35, look = this.spriteLook, eye = this.spriteEye;
    const place = (a: number, up: number, far: number) => { const x = m.x + Math.sin(a) * r * far, z = m.z + Math.cos(a) * r * far; return new THREE.Vector3(x, Math.max(m.y + (g.home.air ? 0.25 : 0.55) + up, this.world.groundY(x, z) + 0.3), z); };
    // twice a second: how much of the group can be seen from here, and would another side, or a higher place, show more of it?
    if (g.near && o.t >= o.next) {
      const first = o.next === 0; o.next = o.t + 0.5; this.sight.moving(this.world.scene, m, 6, this.me.root);
      const seen = (a: number, up: number, far: number) => { const e = place(a, up, far), to = new THREE.Vector3(m.x, m.y + 0.1, m.z).sub(e).normalize(), v = new THREE.Vector3(); if (!this.sight.roomy(e.x, e.y, e.z)) return -1; let k = 0; for (const q of g.members) { v.set(q.at.x, q.at.y + 0.1, q.at.z).sub(e); const d = v.length(); if (d > 0.35 && v.dot(to) / d > 0.87 && this.sight.clear(e, q.at.x, q.at.y + 0.1, q.at.z)) k++; } return k / g.members.length; };
      const now = seen(o.a, o.up, o.far); let best = now, to: [number, number, number] | null = null;
      if (first || now < 0.6) for (const [up, far] of [[0, 1], [0, 1.5], [0.6, 1.2], [1.3, 1.1]]) for (let i = 0; i < 16; i++) { const a = o.a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.393, k = seen(a, up, far) - Math.ceil(i / 2) * 0.01 - up * 0.08; if (k > best + (first ? 0 : 0.2)) { best = k; to = [a, up, far]; } }
      if (to) { o.cut = first || Math.abs(to[0] - o.a) > 0.6; [o.a, o.up, o.far] = to; }
    }
    // a glide for a small step; a cut for a big one, so that the camera never travels through what was in the way
    const k = o.next === 0 || o.cut ? 1 : Math.min(1, dt * 2); o.cut = false;
    look.lerp(new THREE.Vector3(m.x, m.y + 0.1, m.z), k); eye.lerp(place(o.a, o.up, o.far), k); this.camera.position.copy(eye); this.camera.lookAt(look); this.camera.updateMatrixWorld();
  }
  /** stand a few steps from a group, on the side with the most room, looking down at it */
  visitSprite(id: SpriteId) {
    prefs.showSprites = true; const h = SPRITE_HOMES.find((q) => q.id === id)!, [x, z] = this.sprites.spot(id, this.net.serverNow() / 1000 + 1); let to = h.view;
    if (!to) { let best = Infinity; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, d = h.air ? 2.6 : 1.7, wx = x + Math.sin(a) * d, wz = z + Math.cos(a) * d, [cx, cz] = this.world.collide(wx, wz), [bx, bz] = this.world.collide(x + Math.sin(a) * (d + 2.4), z + Math.cos(a) * (d + 2.4)), off = Math.hypot(cx - wx, cz - wz) * 4 + Math.hypot(bx - x - Math.sin(a) * (d + 2.4), bz - z - Math.cos(a) * (d + 2.4)) + Math.abs(this.world.groundY(wx, wz) - this.world.groundY(x, z)); if (off < best - 0.01) { best = off; to = [cx, cz]; } } }
    const c = this.controls; c.teleport(to![0], to![1], Math.atan2(x - to![0], z - to![1])); c.camYaw += 0.5; c.frame({ pitch: h.air ? 0.2 : 0.42, dist: 2.6 }); this.spriteOwn = { t: 0, id, yaw: c.camYaw, pitch: c.camPitch, a: Math.atan2(c.pos.x - x, c.pos.z - z), up: 0, far: 1, next: 0, cut: true };
    const xs = h.loop.map((q) => q[0]), zs = h.loop.map((q) => q[1]), wide = h.wide + 3.2, y = this.world.groundY(x, z); this.sight.still(this.world.scene, new THREE.Box3(new THREE.Vector3(Math.min(...xs) - wide, y - 0.6, Math.min(...zs) - wide), new THREE.Vector3(Math.max(...xs) + wide, y + 4.2, Math.max(...zs) + wide)));
    toast('🌱 ' + L(SPRITE_NAMES[id]) + ' · ' + L(SPRITE_NOTES[id]), 6000);
  }
  /** the change belongs to the shared clock; automated browsers see it only when they ask */
  spiritsAuto = !(navigator as Navigator & { webdriver?: boolean }).webdriver;
  callSpirits() { prefs.showSpirits = true; this.spiritsAuto = true; toast('✨ ' + L(this.spirits.call(this.net.serverNow() / 1000, this.camera.position) ? SPIRIT_UI.come : SPIRIT_UI.none), 5000); }
  watchSky() {
    if (this.world.interiorAt(this.controls.pos.clone().setY(this.controls.pos.y + 1))) { toast(t('sky.outside')); return; }
    prefs.showSky = true; const p = this.controls.pos; let i = 0, best = -1;
    // the one that stands highest in the sky from here is the least likely to be behind a roof
    this.sky.list.forEach((n, k) => { const q = n.root.position, up = (q.y - p.y) / (Math.hypot(q.x - p.x, q.z - p.z) + 12); if (up > best) { best = up; i = k; } });
    this.skyOwn = { t: 0, i, q: this.camera.quaternion.clone() }; toast('👀 ' + L(CFG.sky[this.sky.list[i].id]), 5000);
  }
  updateSkyView(dt: number) {
    const o = this.skyOwn; if (!o) return; const s = (o.t += dt);
    if (s > 16 || (s > 0.5 && this.controls.speed > 0.3)) { this.skyOwn = null; return; }
    const normal = this.camera.quaternion.clone(); this.camera.lookAt(this.sky.list[o.i].root.position);
    o.q.slerp(s > 14.5 ? normal : this.camera.quaternion, Math.min(1, dt * 3 + (s > 1.5 && s <= 14.5 ? 0.5 : 0))); // a gentle turn, then a firm follow
    this.camera.quaternion.copy(o.q); this.camera.updateMatrixWorld();
  }
  watchWard() {
    // the strike lands where the visitor is looking: walk along the view until it meets the dome at the strike's height
    const d = this.camera.getWorldDirection(new THREE.Vector3()), [rx, , rz] = WARD_DOME.radii, l = Math.hypot(d.x, d.z) || 1, p = this.controls.pos;
    let x = 0, z = 0; for (let s = 0; s < 200; s++) { x = (p.x + (d.x / l) * s - WARD_DOME.centre[0]) / rx; z = (p.z + (d.z / l) * s - WARD_DOME.centre[1]) / rz; if (s > 12 && Math.hypot(x, z) > Math.cos(RISE)) break; }
    this.wardOwn = { at: performance.now(), facing: Math.atan2(x, z) }; this.wardLast = -1;
  }
  updateWard() {
    let s = -1, facing = Math.PI;
    if (this.wardOwn) { s = (performance.now() - this.wardOwn.at) / 1000; facing = this.wardOwn.facing; if (s >= WARD_LENGTH) { this.wardOwn = null; s = -1; } }
    else if (this.wardAuto && prefs.showWard) s = ((this.net.serverNow() / 1000 + WARD_PERIOD - WARD_OFFSET) % WARD_PERIOD);
    if (s >= WARD_LENGTH) s = -1;
    const last = this.wardLast, crossed = (x: number) => last >= 0 && last < x && s >= x && s < x + 3; this.wardLast = s;
    this.ward.update(s, facing, { night: this.world.night, calm: reducedMotion.matches, height: this.renderer.domElement.height, fov: this.camera.fov });
    if (s < 0) return;
    if (crossed(1)) toast('🌑 ' + t('ward.start'), 6500);
    if (crossed(WARD_HITS[0] + 1.5)) toast('✨ ' + t('ward.hold'), 7500);
    if (crossed(WARD_BOW[0] - 1.5)) { toast('🌈 ' + t('ward.end'), 9000); this.sound.bowl(); }
    // ten strikes three seconds apart: the hum answers every third, the hiss of sparks every one
    WARD_HITS.forEach((h, i) => { if (crossed(h)) this.sound.ward(this.ward.at(i), i % 3 ? 0 : 0.7); });
    if (crossed(WARD_LAST + 0.5)) this.sound.ward(this.ward.at(0));
  }

  /** the Festive Corner follows the calendar; a visitor may look at another season's display (this visit only) */
  corner!: FestiveCorner; cornerPick: CornerTheme | null = null; private cornerKey = ''; private cornerNear = false;
  cornerTheme() { return this.cornerPick ?? cornerTheme(this.fest.today); }
  updateCorner(dt: number, now: number) {
    const key = `${ymdKey(this.fest.today)}|${this.cornerPick}|${lang()}`;
    if (key !== this.cornerKey) { this.cornerKey = key; const th = this.cornerTheme(); this.corner.show(th, th === 'quiet' ? '' : t('corner.who.' + th)); }
    const d = this.controls.pos.distanceTo(this.corner.root.position), h = this.corner.host;
    this.corner.root.visible = d < 60;
    if (!h) return;
    if (d < 7.5 && !this.cornerNear) h.say(t('corner.hi.' + this.corner.theme), now, 6);
    this.cornerNear = d < (this.cornerNear ? 10 : 7.5);
    h.showLabel(prefs.showNames && d < 24); if (d < 60) h.update(dt, now);
  }
  openCorner() {
    const cur = this.cornerTheme();
    this.modal(`<h2>🎄 ${t('corner.title')}</h2><p class="small">${t('corner.intro')}</p><div class="zone-list">${CORNER_THEMES.map((k) => `<button data-c="${k}">${t('corner.' + k)}${k === cur ? ` ✓ <span class="tiny">${t('corner.today')}</span>` : ''}</button>`).join('')}</div>`);
    $('modal-body').querySelectorAll<HTMLButtonElement>('[data-c]').forEach((b) => (b.onclick = () => { this.closeModal(); this.visitCorner(b.dataset.c as CornerTheme); }));
  }
  visitCorner(th: CornerTheme) {
    this.cornerPick = th === cornerTheme(this.fest.today) ? null : th; this.cornerNear = false;
    const a = CORNER.yaw; this.controls.teleport(CORNER.x + Math.sin(a) * 6.2, CORNER.z + Math.cos(a) * 6.2, a + Math.PI); this.controls.frame({ yaw: a + 0.28, pitch: 0.12, dist: 7 });
  }

  updateNpcs(dt: number, now: number) {
    const tSec = this.net.serverNow() / 1000; // shared clock: every visitor sees NPCs in the same place
    for (const n of this.npcs) {
      const r = n.def.route;
      let x = r[0][0], z = r[0][1], yaw = n.av.root.rotation.y, speed = 0;
      if (n.len > 0 && n.def.speed > 0) {
        let d = (tSec * n.def.speed) % n.len;
        for (let i = 0; i < r.length; i++) {
          if (d <= n.segs[i]) {
            const a = r[i], b = r[(i + 1) % r.length], f = d / n.segs[i];
            x = a[0] + (b[0] - a[0]) * f; z = a[1] + (b[1] - a[1]) * f;
            yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); speed = n.def.speed; break;
          }
          d -= n.segs[i];
        }
      } else if (n.def.pose === 'meditate' || n.def.pose === 'woodfish') {
        yaw = n.def.pose === 'woodfish' ? Math.PI : Math.PI / 2;
        if (n.def.pose === 'woodfish' && Math.floor(tSec * 1.2) !== n.av.root.userData.beat) {
          n.av.root.userData.beat = Math.floor(tSec * 1.2);
          n.av.pulse();
          const d = this.controls.pos.distanceTo(n.av.root.position);
          if (d < 16 && this.zone?.id === 'mainHall') this.sound.woodfish({ x, y: 1, z });
        }
      }
      n.av.root.position.set(x, this.world.groundY(x, z), z);
      let diff = yaw - n.av.root.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      n.av.root.rotation.y += diff * Math.min(1, dt * 5);
      n.av.speed = speed;
      n.av.update(dt, now);
    }
    this.updateGuests(dt, now, tSec);
  }

  /** The legendary guests: each walks, pauses, casts and speaks by its own mind (minds.ts) on the same shared clock.
   *  Hidden when far; one still mesh at middle distance; only the nearest few move in full. */
  updateGuests(dt: number, now: number, tSec: number) {
    const me = this.controls.pos, w = this.ward.t, casts: (Cast & { d: number })[] = [], low = this.world.settings.quality === 'low', dy = this.camera.position.y;
    this.guests.forEach((g, i) => {
      const m = mind(i, tSec, g.def.speed), r = g.def.route, p = g.av.root;
      let d = (m.dist + g.def.phase * g.len) % g.len, k = 0;
      while (k < r.length - 1 && d > g.segs[k]) d -= g.segs[k++];
      const a = r[k], b = r[(k + 1) % r.length], f = d / g.segs[k], x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f;
      p.position.set(x, g.def.sky ?? this.world.groundY(x, z) + g.def.fly, z);
      g.d = Math.hypot(x - me.x, z - me.z, g.def.sky ? g.def.sky - dy : 0);
      p.visible = prefs.showGuests && g.av.built && g.d < (low ? (g.def.sky ? 48 : 28) : g.def.sky ? 62 : 40);
      if (p.visible && Math.hypot(x - this.camera.position.x, z - this.camera.position.z, (p.position.y + 1 - dy) * 0.6) < 1.7) p.visible = false; // never inside the visitor's view
      if (!p.visible) return;
      // while the dark spirits press in, half of the guests leave their thoughts and help to hold the dome
      const help = w > 5 && w < 46 && i % 2 === 0, since = help ? (w + i * 0.7) % 9 : m.since, act = help ? 'spell' : m.act, on = since >= 0 && since < ACT;
      if (on && act === 'spell') casts.push({ id: g.def.id, x, y: p.position.y, z, yaw: p.rotation.y, age: since, life: ACT, d: g.d });
      const near = g.d < 9 && !g.def.sky, beat = m.n * 2 + (help ? 1 : 0);
      if (g.d < 15 && on && since < 3 && g.said !== beat) { g.said = beat; g.met = true; const pool = act === 'blessing' ? BLESSINGS : THOUGHTS; g.av.say(inWords(act === 'spell' ? SPELL_WORDS[g.def.id] : pool[Math.floor(m.pick * pool.length)], lang()), now, ACT, true); }
      else if (g.d < 5 && !g.met && !g.def.sky && !on) { g.met = true; g.av.say(inWords(BLESSINGS[Math.floor(hash(i, m.n + 500) * BLESSINGS.length)], lang()), now, 5, true); } // a greeting for someone who walks up
      else if (g.d > 12) g.met = false;
      let turn = (near && (m.speed < 0.45 || g.d < 3.2) ? Math.atan2(me.x - x, me.z - z) : Math.atan2(b[0] - a[0], b[1] - a[1])) - p.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      p.rotation.y += turn * Math.min(1, dt * 1.6);
      g.av.speed = m.speed;
    });
    // the closest few in full detail (with a little slack, so that nobody flickers between the two)
    const order = this.guests.filter((g) => g.av.root.visible).sort((a, b) => a.d - b.d);
    order.forEach((g, i) => { const full = i < (low ? 2 : 3) + (g.av.isFar ? 0 : 1) && g.d < (g.av.isFar ? 15 : 17) + (g.av.mount?.wings ? 12 : 0); g.av.setFar(!full); g.av.showLabel(prefs.showNames && g.d < (g.def.sky ? 30 : 18)); g.av.update(dt, now); });
    this.spells.update(casts.filter((c) => c.d < 34).sort((a, b) => a.d - b.d), { height: this.renderer.domElement.height, fov: this.camera.fov });
    // each figure is made only when somebody first comes near it, one at a time, so that opening the temple stays quick
    if (prefs.showGuests && now - this.guestBuilt > 0.15) { const next = this.guests.filter((g) => !g.av.built && g.d < (g.def.sky ? 66 : 46)).sort((a, b) => a.d - b.d)[0]; if (next) { next.av.build(); this.guestBuilt = now; } }
    this.updateSupport(dt, now);
    this.sprites.group.visible = prefs.showSprites;
    if (prefs.showSprites) this.sprites.update(this.net.serverNow() / 1000, dt, { eye: this.camera.position, me: this.controls.pos, calm: reducedMotion.matches, night: this.world.night, height: this.renderer.domElement.height, fov: this.camera.fov });
    this.sky.group.visible = prefs.showSky;
    if (prefs.showSky) this.sky.update(now, { night: this.world.night, calm: reducedMotion.matches, labels: prefs.showNames });
    this.giants.group.visible = prefs.showGiants;
    if (prefs.showGiants) this.giants.update(now, { power: this.ward.u.uPower.value, night: this.world.night, calm: reducedMotion.matches, labels: prefs.showNames });
  }

  // ------------------------------------------------------------------ network
  setupNet() {
    this.net.onStatus = (s) => {
      $('net-dot').className = 'dot ' + (s === 'online' ? '' : s === 'connecting' ? 'wait' : 'off');
      if (s !== 'online') { this.renderRooms(); }
    };
    this.net.on((m) => {
      switch (m.t) {
        case 'welcome':
          for (const p of this.peers.values()) p.av.dispose();
          this.peers.clear(); this.pals.clearPeers();
          this.here = m.here ?? null;
          m.peers.forEach((p) => this.addPeer(p));
          this.rooms = m.rooms; this.total = m.total; this.session = m.session ?? null;
          this.renderRooms(); this.renderSession(); this.onRoomJoined();
          break;
        case 'join': this.addPeer(m.peer); break;
        case 'leave': { const p = this.peers.get(m.id); if (p) { p.av.dispose(); this.peers.delete(m.id); } this.pals.set(m.id, null); break; }
        case 'snap':
          for (const [id, x, y, z, yaw, a, v] of m.s) {
            const p = this.peers.get(id); if (!p) continue;
            p.tgt.set(x, y, z); p.yaw = yaw; p.av.setPose(a); p.av.speed = v;
          }
          break;
        case 'counts': this.rooms = m.rooms; this.total = m.total; if (m.here) this.here = m.here; this.renderRooms(); break;
        case 'error': this.onRoomError(m.msg); break;
        case 'session': this.session = m.session; this.renderSession(); break;
        case 'act': this.onPeerAct(m.id, m.k, m.d); break;
      }
    });
    // static preview builds have no server: run as a quiet solo visit without retry noise
    if (import.meta.env.VITE_OFFLINE === '1') { this.net.onStatus?.('offline'); return; }
    // an invite link (?room=N, or a private room's code) puts friends in the same room
    const invited = inviteFromUrl(location.search);
    // the board owner token is sent only so the server can derive the same public pseudonym the board shows (a block then covers both)
    this.net.connect({ t: 'hello', temple: CFG.id, name: prefs.name, look: { ...(ROBES[prefs.look] ?? ROBES[0]), pet: this.companion.lookId() }, room: invited, owner: ownerToken() });
    // a phone that loses its signal is not told that the line is dead, so it is asked for a sign of life
    setInterval(() => { if (this.net.status === 'online') this.net.wake(); }, 20000);
    addEventListener('offline', () => this.net.wake()); addEventListener('online', () => this.net.wake());
  }

  addPeer(s: PeerState) {
    if (s.id === this.net.id || this.peers.has(s.id)) return;
    const av = new Avatar(s.look, s.name);
    av.root.position.set(...s.p); av.root.rotation.y = s.y; av.setPose(s.a);
    av.root.visible = !isBlocked(s);
    if (this.here?.quiet) setFaint(av.root, true);
    this.world.scene.add(av.root);
    this.peers.set(s.id, { av, tgt: new THREE.Vector3(...s.p), yaw: s.y, state: s });
    this.pals.set(s.id, s.look.pet);
  }

  onPeerAct(id: string, k: string, d: any) {
    const p = this.peers.get(id);
    const pos = p?.av.root.position;
    const now = this.clock.elapsedTime;
    // a blocked visitor is hidden entirely: only their changes to the shared temple (incense sticks, altar candles) still show
    if (p && isBlocked(p.state) && k !== 'incense' && k !== 'candle') return;
    if (k === 'offering' && d && blocked().includes((d as Item).author)) return;
    // a muted visitor (or anyone, in a quiet room) brings no greetings, gifts or ritual sounds
    const hush = !!p && (isMuted(p.state) || !!this.here?.quiet);
    if (hush && (k === 'greet' || k === 'gift' || k === 'woodfish')) return;
    if (k === 'greet' && p && p.av.root.visible) p.av.say(t(`greet.${d}`), now);
    if (k === 'bell') { this.world.apis.bell?.ring(); if (!hush) this.sound.bell(this.bellPos()); }
    if (k === 'drum') { this.world.apis.drum?.strike(); if (!hush) this.sound.drum(this.drumPos()); }
    if (k === 'woodfish' && pos && pos.distanceTo(this.controls.pos) < 25) { p!.av.pulse(); this.sound.woodfish(pos); }
    if (k === 'incense') this.world.apis.burner?.addStick();
    if (k === 'candle' && typeof d === 'string') this.world.apis[d]?.light();
    if (k === 'offering' && d) this.showOffering(d as Item, false);
    if (k === 'pet') this.onPeerPet(p, d);
    if (k === 'companion' && p && typeof d === 'string') { p.state.look.pet = d; this.pals.set(id, d); }
    if (k === 'cpat' && p) this.pals.react(id);
    if (k === 'koi' && Array.isArray(d) && d.length === 2) {
      const [x, z] = d.map(Number);
      if (Number.isFinite(x) && Number.isFinite(z)) {
        this.world.apis.pond?.feed(x, z);
        const near = Math.hypot(this.controls.pos.x - x, this.controls.pos.z - z) < 30;
        if (near) {
          this.sound.plop({ x, y: 0, z });
          if (p && p.av.root.visible && !this.koiFeeders.has(id)) toast(t('koi.peer', { name: p.state.name }));
        }
        this.koiFeeders.set(id, now);
        if (near) this.cheerKoi();
      }
    }
    if (k === 'gift' && d?.to === this.net.id && p) {
      toast(t('gift.received', { name: p.state.name, item: t(`gift.${d.item}`) }));
      this.me.say(t(`gift.${d.item}`), now);
      if (this.runner.state === 'idle') { this.me.setPose('tea'); setTimeout(() => { if (this.runner.state === 'idle') this.me.setPose('idle'); }, 6000); }
    }
  }

  bellPos() { const b = CFG.structures.find((s) => s.type === 'bellTower')!; return { x: b.pos[0], y: 6, z: b.pos[1] }; }
  drumPos() { const b = CFG.structures.find((s) => s.type === 'drum'); return { x: b?.pos[0] ?? 0, y: 2.5, z: b?.pos[1] ?? 0 }; }

  // ------------------------------------------------------------------ main loop
  private drawnAt = 0;
  frame() {
    // battery saver: every second picture is enough
    if (prefs.saver) { const n = performance.now(); if (n - this.drawnAt < 30) return; this.drawnAt = n; }
    const rawDt = Math.min(1, this.clock.getDelta());
    const dt = Math.min(0.1, rawDt); // animation step; rituals use real time so timers stay honest on slow devices
    const now = this.clock.elapsedTime;
    this.fpsAcc += dt; this.fpsN++;
    if (this.fpsAcc > 1) {
      this.fps = this.fpsN / this.fpsAcc; this.fpsAcc = 0; this.fpsN = 0;
      this.world.timeTo(dayFraction(prefs.time));
      this.fest.tick();
      if (this.sharp && prefs.qualityAuto && this.sharp.second(this.fps)) setProven(true);
      if (this.fps < 24 && prefs.quality !== 'low') {
        if (++this.lowFpsFor === 6) {
          // an automatic choice that proved too heavy is corrected for next time; a visitor's own choice is only advised on
          if (prefs.qualityAuto && this.sharp) { setProven(false); toast(t('perf.autoLow'), 7000); } // the next visit starts lighter; Automatic stays on
          else if (prefs.qualityAuto) { prefs.quality = 'low'; prefs.qualityAuto = false; savePrefs(); toast(t('perf.autoLow'), 7000); }
          else toast(t('perf.suggestLow'));
        }
      } else this.lowFpsFor = 0;
    }
    this.controls.update(dt); this.updateSkyView(dt); this.updateSpriteView(dt);
    this.runner.update(rawDt);
    const c = this.controls;
    this.me.root.position.copy(c.pos);
    this.me.root.rotation.y = c.yaw;
    this.me.speed = this.runner.state === 'running' ? 0 : c.speed;
    if (this.me.speed > 0.2 && this.me.pose !== 'idle' && this.runner.state !== 'running') this.me.setPose('idle');
    this.me.update(dt, now);
    this.me.root.visible = c.selfVisible && !this.spriteOwn;
    // a card that nobody asked for waits until the scene, or the close look, is over
    const zone = this.thanksOwn && zoneBy(THANKS.find((q) => q.id === this.thanksOwn!.id)!.zone); this.home.hold(!!this.spriteOwn || !!(zone && Math.hypot(c.pos.x - zone.stand![0], c.pos.z - zone.stand![1]) < 8));
    this.me.showLabel(prefs.showNames && this.camera.position.distanceTo(c.pos) > 5.5);
    for (const p of this.peers.values()) {
      p.av.root.position.lerp(p.tgt, Math.min(1, dt * 8));
      let diff = p.yaw - p.av.root.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      p.av.root.rotation.y += diff * Math.min(1, dt * 8);
      p.av.update(dt, now);
    }
    this.updateNpcs(dt, now);
    this.updateWard();
    this.updateCorner(dt, now);
    this.updatePets(dt, now);
    this.updateCompanions(dt, now);
    if (prefs.showSpirits && this.spiritsAuto) this.spirits.update(this.net.serverNow() / 1000, now, dt, { eye: this.camera.position, me: this.controls.pos, calm: reducedMotion.matches, height: this.renderer.domElement.height, fov: this.camera.fov }); else this.spirits.clear();
    this.lotus.update(dt, now, c.pos, c.yaw, this.camera.position);
    // animals react to every visitor nearby, not just this one
    const vis = this.world.visitors; vis.length = 0; vis.push(c.pos);
    for (const p of this.peers.values()) vis.push(p.av.root.position);
    this.world.update(now, dt, this.camera.position, c.pos, this.camera);
    const sweeper = this.world.apis.sweeper; if (sweeper) sweeper.tag(prefs.showNames ? L((sweeper.now() as { name: Parameters<typeof L>[0] }).name) : ''); // the name of the form the old monk is showing
    const chefs = this.world.apis.chefs; if (chefs) chefs.tag(prefs.showNames ? L((chefs.now() as { name: Parameters<typeof L>[0] }).name) : ''); // and of the round the two chefs are in
    this.world.apis.shennong?.tag(prefs.showNames ? L(SHENNONG_NAME) : '');
    const blades = this.world.apis.bambooDuel; if (blades) blades.tag(prefs.showNames ? L((blades.now() as { name: Parameters<typeof L>[0] }).name) : '');
    this.fest.update(now, dt);
    this.wonders.update(now, dt);
    this.home.frame(now, dt);
    this.net.sendState([c.pos.x, c.pos.y, c.pos.z], c.yaw, this.me.pose, this.me.speed);
    this.updateZone();
    // audio listener & ambience
    const fwd = new THREE.Vector3(); this.camera.getWorldDirection(fwd);
    const pc = CFG.pondCenter ?? [0, 0];
    const nearWater = Math.max(0, 1 - Math.hypot(c.pos.x - pc[0], c.pos.z - pc[1]) / 35);
    this.sound.updateWorld({ pos: this.camera.position, fwd, nearWater, raining: this.world.rain, wind: this.world.windLevel, night: this.world.night, indoor: this.world.room ? 1 : 0 }, dt);
    this.water.update(dt, this.camera.position, (this.world.scene.fog as THREE.Fog).color, reducedMotion.matches);
    // a little more exposure after dark keeps the night scene bright and readable
    this.renderer.toneMappingExposure = 0.95 + this.world.night * 0.3;
    this.renderer.render(this.world.scene, this.camera);
    if (now - this.lastTime > 0.25) { this.lastTime = now; this.tickHud(); }
  }

  /** Record a hidden place when the visitor walks within its radius (a passport seal plus a journal note). */
  checkFinds() {
    const p = this.controls.pos;
    for (const h of HIDDEN) {
      if (passport.seals['find:' + h.id] || Math.hypot(p.x - h.at[0], p.z - h.at[1]) > h.r) continue;
      if (!stamp('find:' + h.id)) continue;
      const k = FIND_KEYS.filter((f) => passport.seals[f]).length;
      this.sound.bowl();
      setTimeout(() => toast(t('explore.newFind', { name: t(`find.${h.id}.name`), k, total: HIDDEN.length }), 6000), 600);
      if (k === HIDDEN.length) setTimeout(() => toast(t('explore.allFound'), 7000), 3000);
    }
  }

  private zoneMoved = false;
  updateZone() {
    this.checkFinds();
    const p = this.controls.pos;
    let best: ZoneDef | null = null, bd = Infinity;
    for (const z of CFG.zones) {
      const d = Math.hypot(p.x - z.center[0], p.z - z.center[1]);
      if (d < z.radius && d < bd) { best = z; bd = d; }
    }
    if (best?.id !== this.zone?.id || (best === null && this.zone === null && !$('actions').childElementCount)) {
      this.zone = best;
      const tall = best?.gaze ? this.world.scene.getObjectByName(best.gaze) : null;
      this.controls.gaze = tall ? new THREE.Vector3(best!.face![0], new THREE.Box3().setFromObject(tall).max.y, best!.face![1]) : null;
      if (best) stamp('zone:' + best.id);
      // the place a visitor simply appears in when the page opens is not yet a visit
      if (best && this.zoneMoved) this.home.did('place', best.id); this.zoneMoved = true;
      this.home.zone(best);
      if (best) {
        const b = $('zone-banner'); b.textContent = L(best.name); b.classList.add('show');
        clearTimeout((b as any)._t); (b as any)._t = setTimeout(() => b.classList.remove('show'), 3000);
      }
      this.renderActions();
      if (this.guide.on) { this.guide.i = 0; this.renderGuide(); }
    }
  }

  // ------------------------------------------------------------------ HUD
  setupHud() {
    $('btn-mute').onclick = () => { prefs.audio.muted = !prefs.audio.muted; this.sound.prefs = prefs.audio; this.sound.applyPrefs(); savePrefs(); this.tickHud(); };
    $('btn-settings').onclick = () => this.openSettings();
    $('btn-help').onclick = () => this.openHelp();
    $('btn-map').onclick = () => this.openMap();
    $('btn-board').onclick = () => this.openBoard();
    $('btn-room').onclick = () => this.openRooms();
    $('btn-visitors').onclick = () => this.openVisitors();
    $('btn-chant').onclick = () => this.toggleChant();
    $('btn-passport').onclick = () => this.openPassport();
    $('btn-explore').onclick = () => this.openExplorer();
    $('act-voice').onclick = () => this.setBreathVoice(!prefs.breathVoice);
    $('act-pause').onclick = () => (this.runner.state === 'paused' ? this.runner.resume() : this.runner.pause());
    $('act-stop').onclick = () => this.runner.stop(true);
    $('act-tap').onclick = () => this.runner.advance();
    $('modal').addEventListener('click', (e) => { if (e.target === $('modal') || (e.target as HTMLElement).classList.contains('modal-x')) this.closeModal(); });
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { if (!$('orient').hidden) this.endOrientation(); this.closeModal(); }
      // J opens (or closes) the Explorer's Journal, except while typing
      if (e.key.toLowerCase() === 'j' && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target as HTMLElement).closest?.('input,textarea,select,[contenteditable]')) {
        if (!$('modal').hidden && $('modal-body').querySelector('.explorer')) this.closeModal(); else this.openExplorer();
        e.preventDefault();
      }
      if (e.key === ' ' && this.runner.state === 'running' && !(e.target as HTMLElement).closest('input,textarea')) { this.runner.advance(); e.preventDefault(); }
    });
    if (isTouch) this.setupJoystick();
    $('actions').addEventListener('click', () => haptic('light'));
    $('act-main').onclick = () => { const b = this.mainAct; if (b?.isConnected) b.click(); };
    this.renderActions();
    this.renderRooms();
  }

  tickHud() {
    $('btn-mute').textContent = prefs.audio.muted ? '🔇' : '🔊';
    $('btn-chant').textContent = this.sound.chanting ? t('hud.stopChant') : t('hud.chant');
    if (this.runner.spec) this.renderActivity();
    this.renderSession();
  }

  setupJoystick() {
    const j = $('joystick'); j.hidden = false;
    const knob = j.querySelector('i') as HTMLElement;
    let id: number | null = null;
    const move = (e: PointerEvent) => {
      const r = j.getBoundingClientRect();
      let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      knob.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
      this.controls.setJoystick(x, -y);
    };
    j.addEventListener('pointerdown', (e) => { id = e.pointerId; j.setPointerCapture(id); move(e); e.stopPropagation(); });
    j.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
    const end = () => { id = null; knob.style.transform = ''; this.controls.setJoystick(0, 0); };
    j.addEventListener('pointerup', end); j.addEventListener('pointercancel', end);
  }

  /** The room's name for people: "Room 2", or "Family room 🔒" (a private room's code is not a name). */
  roomName() { return this.here?.fam ? '👪 ' + this.here.fam : isPrivate(this.here) ? `${t('rooms.kind.' + this.here!.kind)} 🔒` : t('hud.room', { room: this.net.room }); }

  renderRooms() {
    const n = this.net?.status === 'online' ? (this.here?.n ?? this.rooms.find((r) => r.id === this.net.room)?.n ?? 1) : 1;
    $('room-label').textContent = this.net?.status === 'online' ? this.roomName() : t('hud.solo');
    $('visitor-count').textContent = this.net?.status === 'online' ? (isTouch && innerWidth <= 480 ? String(n) : `${n} · ${t('hud.online', { n: this.total })}`) : '1';
  }

  renderSession() {
    const s = this.session; const el = $('session-banner');
    if (!s || this.net.serverNow() > s.startedAt + s.duration * 1000) { el.hidden = true; return; }
    const left = Math.max(0, Math.round((s.startedAt + s.duration * 1000 - this.net.serverNow()) / 1000));
    const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    const joined = this.runner.spec?.id === 'group';
    el.hidden = false;
    if (el.dataset.state !== `${s.kind}${joined}`) {
      el.dataset.state = `${s.kind}${joined}`;
      el.innerHTML = `<div><strong>${t(s.kind === 'chant' ? 'session.chant' : 'session.meditate')}</strong> · <span class="left"></span></div>${joined ? '' : `<button class="ghost" id="join-session">${t('session.join')}</button>`}`;
      el.querySelector('#join-session')?.addEventListener('click', () => this.joinSession());
    }
    el.querySelector('.left')!.textContent = mmss;
  }

  // ------------------------------------------------------------------ actions
  renderActions() {
    const bar = $('actions');
    const global: [ActionId | 'more', string][] = [['greet', '🙏'], ['bow', '🙇'], ['beads108', '📿'], ['woodfish', '🪘'], ['meditate', '🧘'], ['sit', '🪑'], ['guide', '🌸'], ['more', '⋯']];
    const zoneActs = this.zone?.actions ?? [];
    const icons: Partial<Record<ActionId, string>> = { incense: '🕯', bell: '🔔', circumambulate: '🔄', prostrate108: '🙇', candle: '🕯', woodfish: '🪘', chant: '🎶', kneel: '🧎', scripture: '📜', memorial: '🕊', lantern: '🏮', plaque: '🎋', lotus: '🪷', tea: '🍵', meditate: '🧘', gratitude: '💌', journal: '📓', sit: '🪑', fortune: '🎴', koi: '🐟', ask: '🙋', passport: '📕', legend: '📖', drum: '🥁', arhats: '🙏', meal: '🍚', garden: '🌱', lamps: '🪔' };
    // 'lamps' lights one at once, in silence; the home's own Light a Lamp (with its dedication) is the one shown
    const lampHome = !!this.home?.has('lamps');
    let html = zoneActs.map((a) => `<button class="act zone" data-a="${a}"${a === 'lamps' && lampHome ? ' hidden' : ''}><span class="ico">${icons[a] ?? '•'}</span>${t('action.' + a)}</button>`).join('');
    if (zoneActs.length) html += '<span class="act-sep"></span>';
    const mine = this.home?.actions(this.zone) ?? [];
    if (mine.length) html = mine.map(([k, i, l]) => `<button class="act zone home" data-a="${esc(k)}"><span class="ico">${i}</span>${esc(l)}</button>`).join('') + (zoneActs.length ? '' : '<span class="act-sep"></span>') + html;
    html = (this.companion?.actionButton() ?? '') + this.petButtons() + (this.fest?.actionButton() ?? '') + html;
    html += global.filter(([a]) => !zoneActs.includes(a as ActionId)).map(([a, i]) => `<button class="act" data-a="${a}"><span class="ico">${i}</span>${t('action.' + a)}</button>`).join('');
    bar.innerHTML = html;
    bar.querySelectorAll<HTMLButtonElement>('button').forEach((b) => (b.onclick = () => (b.dataset.a === 'festival' ? this.fest.startPractice() : b.dataset.a!.startsWith('home:') ? this.home.act(b.dataset.a!) : this.doAction(b.dataset.a as ActionId | 'more'))));
    // the one thing to do right here, within reach of the right thumb: an animal close by, else what this place is for
    const at = zoneActs.find((a) => !(a === 'lamps' && lampHome));
    const main = isTouch ? bar.querySelector<HTMLButtonElement>('[data-a="pet"]') ?? (at ? bar.querySelector<HTMLButtonElement>(`.act.zone[data-a="${at}"]`) : null) ?? bar.querySelector<HTMLButtonElement>('.act.zone.home') : null;
    this.mainAct = main; const big = $('act-main'); big.hidden = !main; if (main) { big.innerHTML = main.innerHTML; big.setAttribute('aria-label', [...main.childNodes].filter((n) => !(n as HTMLElement).classList?.contains('ico')).map((n) => n.textContent).join('')); }
  }
  private mainAct: HTMLButtonElement | null = null;

  renderActivity() {
    const s = this.runner.spec; const el = $('activity');
    if (!s) { el.hidden = true; return; }
    el.hidden = false;
    $('act-title').textContent = s.title;
    $('act-count').textContent = this.runner.state === 'approach' ? '' : s.target ? `${this.runner.count} / ${s.target}` : s.interval ? String(this.runner.count) : '';
    const status = this.runner.state === 'approach' ? t('act.walking') : this.runner.state === 'paused' ? t('act.paused') : s.status?.(this.runner.elapsed, this.runner.count) ?? '';
    $('act-status').textContent = status;
    $('act-bar').style.width = `${Math.round(this.runner.progress * 100)}%`;
    $('act-pause').textContent = this.runner.state === 'paused' ? t('act.resume') : t('act.pause');
    $('act-tap').hidden = !s.manual && !s.interval;
    const sitting = s.id === 'meditate' || s.id === 'group', vb = $('act-voice'); vb.hidden = !sitting; if (sitting) { vb.textContent = (prefs.breathVoice ? '🔊 ' : '🔇 ') + breathWord('voice', lang()); vb.setAttribute('aria-pressed', String(prefs.breathVoice)); }
    const beads = $('act-beads');
    beads.hidden = s.id !== 'beads';
    if (s.id === 'beads') {
      if (beads.childElementCount !== 109) beads.innerHTML = '<i class="guru"></i>' + '<i></i>'.repeat(108);
      beads.querySelectorAll('i').forEach((b, i) => i > 0 && b.classList.toggle('on', i <= this.runner.count));
    }
  }

  doAction(a: ActionId | 'more') {
    const z = this.zone;
    const zoneStand = z?.stand, zoneFace = z?.face;
    const R = this.runner;
    const S = this.sound;
    const pulse = () => this.me.pulse();
    switch (a) {
      case 'more': return this.openMore();
      case 'greet': return this.openGreet();
      case 'palms': return R.start({ id: 'palms', title: t('action.palms'), pose: 'palms' });
      case 'sit': return R.start({ id: 'sit', title: t('action.sit'), pose: 'sit', status: () => t('act.sitHint') });
      case 'kneel': return R.start({ id: 'kneel', title: t('action.kneel'), pose: 'kneel', stand: zoneStand, face: zoneFace });
      case 'bow': return this.openBowChoice();
      case 'prostrate108': return this.startProstrations(108, zoneStand, zoneFace);
      case 'beads108': return R.start({
        id: 'beads', title: t('action.beads108'), pose: 'beads', interval: 1.6, target: 108, manual: false,
        onTick: () => { S.bead(); pulse(); }, status: () => t('act.beadsHint'),
        onEnd: (done) => done && (S.bowl(), toast(t('done.beads'))),
      });
      case 'woodfish': {
        const tempo = 72;
        return R.start({
          id: 'woodfish', title: t('action.woodfish'), pose: 'woodfish', interval: 60 / tempo,
          onTick: () => { S.woodfish(); pulse(); this.net.send({ t: 'act', k: 'woodfish' }); }, status: () => t('act.woodfishHint'),
        });
      }
      case 'meditate': return this.openMeditate();
      case 'chant': return this.toggleChant(true);
      case 'bell': {
        const bp = this.bellPos();
        return R.start({
          id: 'bell', title: t('action.bell'), pose: 'bell', interval: 7, target: 3, stand: zoneStand, face: zoneFace,
          onStart: () => R.advance(),
          onTick: () => { pulse(); setTimeout(() => { this.world.apis.bell?.ring(); S.bell(bp); haptic('bell'); this.net.send({ t: 'act', k: 'bell' }); }, 350); },
          status: () => t('act.bellHint'),
        });
      }
      case 'incense': { let placed = false; return R.start({
        id: 'incense', title: t('action.incense'), pose: 'incense', interval: 7, target: 1, stand: zoneStand, face: zoneFace,
        poseAt: (f) => (f < 0.45 ? 'incense' : f < 0.6 ? 'palms' : 'bow'),
        onFrame: (_dt, el) => { if (el > 2.8 && !placed) { placed = true; this.world.apis.burner?.addStick(); this.net.send({ t: 'act', k: 'incense' }); } },
        status: () => t('act.incenseHint'),
        onEnd: (done) => { if (done) toast(t('done.incense')); },
      }); }
      case 'candle': {
        const altar = z?.id === 'guanyin' ? 'guanyinAltar' : z?.id === 'memorial' ? 'memorialAltar' : z?.id === 'mahavira' ? 'mahaviraAltar'
          : z && this.world.apis[z.id + 'Altar'] ? z.id + 'Altar' : 'mainAltar';
        return R.start({
          id: 'candle', title: t('action.candle'), pose: 'kneel', duration: 4, stand: zoneStand, face: zoneFace,
          onEnd: (done) => { if (done) { this.world.apis[altar]?.light(); this.net.send({ t: 'act', k: 'candle', d: altar }); toast(t('done.candle')); } },
        });
      }
      case 'circumambulate': return this.startCircumambulation();
      case 'tea': return R.start({
        id: 'tea', title: t('action.tea'), pose: 'tea', interval: 6, stand: zoneStand, face: zoneFace,
        onTick: pulse, status: () => t('act.teaHint'),
      });
      case 'scripture': return this.openScripture();
      case 'lantern': case 'plaque': case 'lotus': case 'gratitude': case 'memorial': return this.openWriter(a);
      case 'journal': return this.openJournal();
      case 'fortune': {
        let next = 0.9;
        return R.start({
          id: 'fortune', title: t('fortune.title'), pose: 'kneel', duration: 4.5, stand: zoneStand, face: zoneFace,
          onStart: () => S.sticks(),
          onFrame: (_dt, el) => { if (el > next && el < 3.6) { next += 0.9; S.sticks(); pulse(); } },
          status: () => t('fortune.shake'),
          onEnd: (done) => { if (done) this.showFortune(LOTS[Math.floor(Math.random() * LOTS.length)]); },
        });
      }
      case 'koi': return this.feedKoi();
      case 'pet': case 'feedPet': return this.touchPet(a === 'feedPet');
      case 'ask': return this.openAsk();
      case 'passport': return this.openPassport();
      case 'legend': return this.openLegend();
      case 'guide': return this.summonGuide();
      // WD-05 halls
      case 'drum': {
        const dp = this.drumPos();
        return R.start({
          id: 'drum', title: t('action.drum'), pose: 'bell', interval: 3, target: 3, stand: zoneStand, face: zoneFace,
          onStart: () => R.advance(),
          onTick: () => { pulse(); setTimeout(() => { this.world.apis.drum?.strike(); S.drum(dp); this.net.send({ t: 'act', k: 'drum' }); }, 250); },
          status: () => t('act.drumHint'),
          onEnd: (done) => { if (done) setTimeout(() => toast(t('done.drum')), 600); },
        });
      }
      case 'arhats': {
        // walk along the rows: each arhat in turn lights up, the visitor steps in front of it, faces it and bows
        const api = this.world.apis.arhats;
        const total = (api?.count() as number | undefined) ?? 18;
        const go = (i: number) => { api?.highlight(i); const p = api?.spot(i, 1.7) as [number, number] | undefined; if (p) this.controls.walkTo(p[0], p[1]); };
        return R.start({
          id: 'arhats', title: t('action.arhats'), pose: 'palms', interval: 3.2, target: total, stand: zoneStand, face: zoneFace,
          poseAt: (f) => (f > 0.62 && f < 0.92 ? 'bow' : 'palms'),
          onStart: () => go(0),
          onTick: (n) => { if (n < total) go(n); },
          onFrame: () => {
            const p = api?.spot(Math.max(0, (api.lit() as number)), 0) as [number, number] | undefined;
            if (p && !this.controls.moving()) this.controls.yaw = Math.atan2(p[0] - this.controls.pos.x, p[1] - this.controls.pos.z);
          },
          status: () => { const n = Math.min(total, R.count + 1), who = api?.name?.(n - 1) as Parameters<typeof L>[0] | undefined; return (who ? L(who) + ' · ' : '') + t('act.arhatsHint', { n, total }); },
          onEnd: (done) => { api?.highlight(-1); if (done) toast(t('done.arhats')); },
        });
      }
      case 'garden': return this.garden.openPanel();
      case 'companion': return this.companion.openPanel();
      case 'companionPat': return this.companion.pat();
      case 'lamps': return this.coop.lightLamp();
      case 'meal': return R.start({
        id: 'meal', title: t('action.meal'), pose: 'sit', interval: 5, target: 5, stand: zoneStand, face: zoneFace,
        onStart: () => S.bowl(),
        onTick: (n) => { if (n < 5) pulse(); },
        status: () => t('meal.c' + Math.min(5, R.count + 1)),
        onEnd: (done) => { if (done) { S.bowl(); toast(t('done.meal')); } },
      });
    }
  }

  /** Tell the story of the legend corner (or hall) the visitor is standing in. */
  openLegend(id = this.zone?.id ?? 'mainHall') {
    const lg = LEGENDS[id] ?? LEGENDS.mainHall;
    const paras = L(lg.body).split('\n\n');
    this.modal(`<div class="legend" data-legend="${esc(id)}"><h2>${esc(L(lg.title))}</h2>
      ${paras.map((p) => `<p>${esc(p)}</p>`).join('')}
      <p class="tiny muted">${esc(L(lg.source))}</p>
      <div class="row gap"><button class="primary" id="lg-close">${esc(t('legend.close'))}</button><button class="ghost" id="lg-share">${esc(t('legend.share'))}</button></div></div>`);
    $('lg-close').onclick = () => this.closeModal();
    $('lg-share').onclick = () => this.shareCard(L(lg.title), [paras[paras.length - 1]]);
    stamp('do:legend'); this.home.did('story', id);
  }

  // ------------------------------------------------------------------ fortune sticks / koi / ask a monk / passport
  showFortune(lot: Lot) {
    const zh = lang() === 'zh-Hant' ? lot.poem['zh-Hant'] : lot.poem['zh-Hans'];
    const lines = zh.split(/(?<=[，。])/).filter(Boolean);
    this.modal(`<div class="fortune" data-lot="${lot.n}">
      <div class="fortune-stick"><span>${esc(t('fortune.lot', { n: lot.n }))}</span><b>${esc(t('fortune.grade' + lot.grade))}</b></div>
      <h2>${esc(t('fortune.title'))} · ${esc(t('fortune.lot', { n: lot.n }))}</h2>
      <div class="fortune-poem" lang="${lang() === 'zh-Hant' ? 'zh-Hant' : 'zh-Hans'}">${lines.map((l) => `<div>${esc(l)}</div>`).join('')}</div>
      <p class="fortune-meaning">${esc(L(lot.meaning))}</p>
      <p class="tiny muted">${esc(t('fortune.note'))}</p>
      <div class="row gap"><button class="primary" id="f-keep">${esc(t('fortune.keep'))}</button><button class="ghost" id="f-share">${esc(t('share.card'))}</button><button class="ghost" id="f-return">${esc(t('fortune.again'))}</button></div></div>`);
    $('f-share').onclick = () => this.shareCard(`${t('fortune.lot', { n: lot.n })} · ${t('fortune.grade' + lot.grade)}`, [L(lot.meaning)], lines.join('\n'));
    $('f-keep').onclick = () => {
      if (!passport.verses.includes(lot.n)) { passport.verses.push(lot.n); savePassport(); }
      toast(t('fortune.kept')); this.closeModal();
    };
    $('f-return').onclick = () => this.closeModal();
  }

  /** Scatter food on the pond between the visitor and the pond centre; nearby visitors see the koi gather too. */
  feedKoi() {
    const pc = CFG.pondCenter; const p = this.controls.pos;
    if (!pc || Math.hypot(p.x - pc[0], p.z - pc[1]) > 22) { toast(t('koi.far')); return; }
    const dx = p.x - pc[0], dz = p.z - pc[1], d = Math.hypot(dx, dz) || 1;
    const reach = Math.min(7.5, Math.max(2, d - 3.5));
    const x = pc[0] + (dx / d) * reach + (Math.random() - 0.5) * 2.2;
    const z = pc[1] + (dz / d) * reach + (Math.random() - 0.5) * 2.2;
    this.runner.start({
      id: 'koi', title: t('action.koi'), pose: 'palms', duration: 2.4,
      onStart: () => {
        this.controls.yaw = Math.atan2(x - p.x, z - p.z);
        setTimeout(() => {
          this.world.apis.pond?.feed(x, z); this.sound.plop({ x, y: 0, z });
          this.net.send({ t: 'act', k: 'koi', d: [x, z] });
          this.koiFeeders.set(this.net.id || 'me', this.clock.elapsedTime);
          if (!this.cheerKoi()) toast(t('koi.fed'));
        }, 450);
      },
    });
  }

  /** Celebrate when several visitors fed the koi within the last 12 s. Returns true if it showed a message. */
  cheerKoi() {
    const now = this.clock.elapsedTime;
    for (const [id, tm] of this.koiFeeders) if (now - tm > 12) this.koiFeeders.delete(id);
    const n = this.koiFeeders.size;
    if (n >= 2 && now - this.koiCheer > 15) { this.koiCheer = now; toast('🐟 ' + t('koi.together', { n })); return true; }
    return false;
  }

  // ------------------------------------------------------------------ animal companions (Phase 5)
  /** Each companion walks beside its owner: this visitor, and the nearest visitors in the room. */
  updateCompanions(dt: number, now: number) {
    const o = this.owners, c = this.controls;
    const mine = o.get('me') ?? { pos: new THREE.Vector3(), yaw: 0, speed: 0, pose: 'idle', visible: true };
    mine.pos.copy(c.pos); mine.yaw = c.yaw; mine.speed = this.me.speed; mine.pose = this.me.pose; mine.visible = true;
    o.set('me', mine);
    for (const k of o.keys()) if (k !== 'me' && !this.peers.has(k)) o.delete(k);
    for (const [id, p] of this.peers) {
      const q = o.get(id) ?? { pos: p.av.root.position, yaw: 0, speed: 0, pose: 'idle', visible: true };
      q.pos = p.av.root.position; q.yaw = p.av.root.rotation.y; q.speed = p.av.speed; q.pose = p.av.pose; q.visible = p.av.root.visible;
      o.set(id, q);
    }
    this.pals.update(now, dt, this.camera.position, o);
  }

  // ------------------------------------------------------------------ temple cats and puppies
  /** Move the cats and puppies on the shared clock; offer Pet / Feed when one is beside the visitor. */
  updatePets(dt: number, now: number) {
    const c = this.controls.pos;
    this.pets.update(this.net.serverNow() / 1000, now, dt, this.camera.position, c);
    const near = this.pets.nearest(c.x, c.z, this.nearPet >= 0 ? 3.6 : 3); // a little hysteresis so the buttons do not flicker
    if (near === this.nearPet) return;
    this.nearPet = near; this.renderActions();
    if (near >= 0 && now - (this.petMet.get(near) ?? -999) > 90) { this.petMet.set(near, now); toast('🐾 ' + this.petIntro(near), 6000); }
  }

  petIntro(i: number) {
    const d = PET_DEFS[i];
    return t('pets.meet', { name: L(d.name), personality: t('pets.p.' + d.personality), kind: t('pets.kind.' + d.kind), bio: t('pets.bio.' + d.id) });
  }

  petButtons() {
    const d = PET_DEFS[this.nearPet]; if (!d) return '';
    const name = L(d.name), cat = d.kind === 'cat';
    return `<button class="act zone" data-a="pet"><span class="ico">${cat ? '🐱' : '🐶'}</span>${esc(t('action.pet', { name }))}</button>`
      + `<button class="act zone" data-a="feedPet"><span class="ico">${cat ? '🐟' : '🦴'}</span>${esc(t('action.feedPet', { name }))}</button><span class="act-sep"></span>`;
  }

  /** Kneel and pet (or feed) the animal beside the visitor; everyone nearby sees it react. */
  touchPet(feed: boolean) {
    const i = this.nearPet, def = PET_DEFS[i], pet = this.pets.list[i]; if (!def || !pet) return;
    const name = L(def.name), now = this.clock.elapsedTime;
    if (feed && now - (this.petFed.get(i) ?? -999) < 45) { toast(t('pets.full', { name })); return; }
    this.runner.start({
      id: feed ? 'feedPet' : 'pet', title: t(feed ? 'action.feedPet' : 'action.pet', { name }), pose: 'kneel', duration: feed ? 5 : 3.5,
      status: () => t('pets.hint'),
      onStart: () => {
        const p = this.controls.pos;
        this.controls.yaw = Math.atan2(pet.pos.x - p.x, pet.pos.z - p.z);
        this.pets.react(i, feed ? 'feed' : 'pet', p);
        this.net.send({ t: 'act', k: 'pet', d: [i, feed ? 1 : 0, Math.round(pet.pos.x * 100) / 100, Math.round(pet.pos.z * 100) / 100] });
        if (feed) this.petFed.set(i, now);
        toast((def.kind === 'cat' ? '🐱 ' : '🐶 ') + t(`pets.${feed ? 'fed' : 'petted'}.${def.kind}`, { name }));
      },
    });
  }

  onPeerPet(p: Peer | undefined, d: unknown) {
    if (!Array.isArray(d) || !Number.isInteger(d[0]) || !PET_DEFS[d[0]]) return;
    const i = d[0] as number, feed = d[1] === 1, pet = this.pets.list[i];
    this.pets.react(i, feed ? 'feed' : 'pet', p?.av.root.position ?? pet.pos);
    if (p && p.av.root.visible && pet.pos.distanceTo(this.controls.pos) < 25) toast(t(`pets.peer.${feed ? 'feed' : 'pet'}`, { who: p.state.name, name: L(PET_DEFS[i].name) }));
  }

  /** The nearest resident monk answers a few prepared questions (no AI service, no network). */
  openAsk(view?: number | 'next') {
    const me = this.controls.pos;
    const monk = this.npcs.length ? this.npcs.reduce((a, b) => (a.av.root.position.distanceTo(me) <= b.av.root.position.distanceTo(me) ? a : b)) : null;
    // in the Guest Hall the virtual guest master answers; elsewhere the nearest resident monk does
    const guide = this.home.get('guide')?.ask, name = this.zone?.id === 'guest' && guide ? t('gd.name') : monk ? L(monk.def.name) : L(CFG.name);
    const qs = Array.from({ length: MONK_QUESTIONS }, (_, i) => i + 1);
    let body: string;
    if (view === undefined) {
      body = `<p>${esc(t('ask.intro', { name }))}</p><div class="zone-list ask-list">${qs.map((i) => `<button data-q="${i}">${esc(t('ask.q' + i))}</button>`).join('')}
        <button data-q="next">🧭 ${esc(t('ask.next'))}</button></div>${guide?.html() ?? ''}`;
    } else {
      let answer: string, extra = '';
      if (view === 'next') {
        const unseen = CFG.zones.filter((z) => !passport.seals['zone:' + z.id]);
        const target = unseen.sort((a, b) => Math.hypot(a.center[0] - me.x, a.center[1] - me.z) - Math.hypot(b.center[0] - me.x, b.center[1] - me.z))[0];
        answer = target ? t('ask.nextA', { zone: L(target.name) }) : t('ask.allSeen');
        if (target) extra = `<button class="primary" data-go="${target.id}">${esc(t('ask.go'))}</button>`;
      } else answer = t('ask.a' + view);
      if (monk && monk.av.root.visible && monk.av.root.position.distanceTo(me) < 30) monk.av.say(answer.length > 46 ? answer.slice(0, 44) + '…' : answer, this.clock.elapsedTime);
      body = `<p class="ask-q">${esc(view === 'next' ? t('ask.next') : t('ask.q' + view))}</p><blockquote class="ask-a">${esc(answer)}</blockquote>
        <div class="row gap">${extra}<button class="ghost" data-q="menu">${esc(t('ask.back'))}</button></div>`;
    }
    this.modal(`<h2>🙋 ${esc(t('ask.title', { name }))}</h2>${body}<p class="tiny muted">${esc(guide?.note() ?? t('ask.note'))}</p>`);
    const mb = $('modal-body'); guide?.wire(mb);
    mb.querySelectorAll<HTMLButtonElement>('[data-q]').forEach((b) => (b.onclick = () => {
      const q = b.dataset.q!;
      if (q === 'menu') return this.openAsk();
      if (view === undefined) stamp('do:ask');
      this.openAsk(q === 'next' ? 'next' : Number(q));
    }));
    mb.querySelector<HTMLButtonElement>('[data-go]')?.addEventListener('click', (e) => {
      this.closeModal(); this.travelTo(CFG.zones.find((zz) => zz.id === (e.currentTarget as HTMLElement).dataset.go)!);
    });
  }

  /** Move to a zone's standing spot, facing its focus. */
  travelTo(z: ZoneDef) {
    this.runner.interrupt();
    const [x, zz] = z.stand ?? [z.center[0], z.center[1] + Math.min(5, z.radius - 1)];
    const face = z.face ?? z.center;
    this.controls.teleport(x, zz, Math.atan2(face[0] - x, face[1] - zz));
  }

  /** Copy a link that brings a friend into this room. */
  async invite() {
    // a family sanctuary's address opens only for its people: others need an invitation, which its owner makes
    if (this.here?.fam) { this.home.get('family')?.act?.('invite'); return; }
    const url = `${publicOrigin()}/?room=${encodeURIComponent(this.net.room || '1')}`;
    try {
      if (!(isTouch && await share({ title: L(CFG.name), text: t('invite.text'), url }))) { await navigator.clipboard.writeText(url); toast(t('invite.copied')); }
    } catch { prompt(t('invite.button'), url); }
  }

  /**
   * A keepsake image card (fortune verse, passport, a cup offered to someone) that visitors can
   * save or share. Drawn on a canvas in the browser: nothing is uploaded.
   */
  shareCard(title: string, body: string[], accent = '') {
    const W = 1080, H = 1350; const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d')!;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#fbf7ee'); bg.addColorStop(1, '#efe4cc'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#c9a24a'; g.lineWidth = 6; g.strokeRect(40, 40, W - 80, H - 80); g.lineWidth = 2; g.strokeRect(58, 58, W - 116, H - 116);
    // lotus mark
    g.fillStyle = '#e9a7b8'; g.beginPath(); g.ellipse(W / 2, 170, 26, 60, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f2c3cf'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(W / 2 + s * 46, 190, 22, 52, s * 0.7, 0, Math.PI * 2); g.fill(); }
    g.textAlign = 'center'; g.fillStyle = '#1f2a26';
    const serif = '"Noto Serif SC","Songti SC","SimSun",Georgia,serif';
    g.font = `600 44px ${serif}`; g.fillText(L(CFG.name), W / 2, 300);
    g.fillStyle = '#9b2d20'; g.font = `600 58px ${serif}`; g.fillText(title, W / 2, 400, W - 160);
    const wrap = (text: string, font: string, maxW: number) => {
      g.font = font; const out: string[] = []; let line = '';
      const tokens = /[\u3000-\u9fff\uac00-\ud7af]/.test(text) ? [...text] : text.split(/(?<=\s)/);
      for (const tk of tokens) { if (g.measureText(line + tk).width > maxW && line) { out.push(line.trim()); line = tk.trimStart(); } else line += tk; }
      if (line.trim()) out.push(line.trim()); return out;
    };
    let y = 500;
    if (accent) { g.fillStyle = '#9b2d20'; for (const l of accent.split('\n')) { g.font = `52px ${serif}`; g.fillText(l, W / 2, y); y += 78; } y += 20; }
    g.fillStyle = '#1f2a26';
    for (const para of body) { for (const l of wrap(para, `36px ${serif}`, W - 220)) { if (y > H - 220) break; g.fillText(l, W / 2, y); y += 54; } y += 24; }
    // red seal + site
    g.save(); g.translate(W - 190, H - 200); g.rotate(-0.12); g.strokeStyle = '#9b2d20'; g.lineWidth = 6; g.strokeRect(-55, -55, 110, 110);
    g.fillStyle = '#9b2d20'; g.font = `700 64px ${serif}`; g.fillText('印', 0, 22); g.restore();
    g.fillStyle = '#6b6a63'; g.font = '30px system-ui, sans-serif'; g.fillText(publicOrigin().replace(/^https?:\/\//, '') || 'www.the034.com', W / 2, H - 100);
    const dataUrl = cv.toDataURL('image/png');
    this.modal(`<h2>${esc(t('share.title'))}</h2><img class="share-card" id="share-img" alt="${esc(title)}" src="${dataUrl}">
      <div class="row gap"><a class="primary btn-link" id="share-dl" ${native ? 'hidden' : ''} download="the034-${Date.now()}.png" href="${dataUrl}">${esc(t('share.download'))}</a>
      <button class="ghost" id="share-go" ${native || 'canShare' in navigator ? '' : 'hidden'}>${esc(t('share.share'))}</button></div>
      <p class="tiny muted">${esc(t('share.note'))}</p>`);
    $('share-go').onclick = () => cv.toBlob(async (blob) => {
      if (!blob) return;
      try { if (!(await share({ file: { name: 'lingshan.png', blob }, title: L(CFG.name), url: publicOrigin() })) && !native) toast(t('share.unsupported')); } catch { /* cancelled */ }
    });
  }

  openPassport() {
    const mine = this.home.list.map((f) => f.passport?.()).filter(Boolean);
    const have = (k: string) => !!passport.seals[k];
    const n = SEAL_KEYS.filter(have).length;
    const seal = (k: string) => `<div class="seal${have(k) ? ' on' : ''}" data-seal="${esc(k)}" title="${esc(sealLabel(k))}"><i>${have(k) ? '印' : ''}</i><span>${esc(sealLabel(k))}</span></div>`;
    const verses = passport.verses.map((v) => LOTS.find((l) => l.n === v)).filter((l): l is Lot => !!l);
    this.modal(`<h2>📕 ${esc(t('passport.title'))}</h2>
      <p class="muted small">${esc(t('passport.intro'))}</p>
      <div class="passport-count"><b id="passport-n">${esc(t('passport.count', { n, total: SEAL_KEYS.length }))}</b><div class="bar"><i style="width:${Math.round((n / SEAL_KEYS.length) * 100)}%"></i></div></div>
      ${mine.map((x) => x!.html).join('')}
      <h3 id="passport-places">${esc(t('passport.places'))}</h3><div class="seals">${SEAL_KEYS.filter((k) => k.startsWith('zone:')).map(seal).join('')}</div>
      <h3>${esc(t('passport.practices'))}</h3><div class="seals">${SEAL_KEYS.filter((k) => k.startsWith('do:')).map(seal).join('')}</div>
      <h3>${esc(t('passport.hidden'))}</h3><div class="seals">${FIND_KEYS.map((k) => have(k) ? seal(k) : `<div class="seal" data-seal="${esc(k)}"><i>${esc(t('explore.unknown'))}</i><span>${esc(t('explore.notFound'))}</span></div>`).join('')}</div>
      <h3>${esc(t('fest.seals'))}</h3><p class="tiny muted">${esc(t('fest.sealsNote'))}</p><div class="seals fest-seals">${this.fest.sealsHtml()}</div>
      <h3>✨ ${esc(t('wonders.seals'))}</h3><p class="tiny muted">${esc(t('wonders.sealsNote'))}</p><div class="seals wonder-seals">${this.wonders.sealsHtml()}</div>
      <p><button class="ghost" id="passport-explore">🧭 ${esc(t('explore.title'))}</button> <button class="ghost" id="passport-fest">🏮 ${esc(t('fest.title'))}</button></p>
      ${verses.length ? `<h3>${esc(t('passport.verses'))}</h3><div class="list">${verses.map((l) => `<button class="ghost" data-verse="${l.n}">${esc(t('fortune.lot', { n: l.n }))} · ${esc(t('fortune.grade' + l.grade))}</button>`).join('')}</div>` : ''}
      <div class="row gap"><button class="ghost" id="passport-share">${esc(t('share.card'))}</button><button class="text-btn tiny" id="passport-reset">${esc(t('passport.reset'))}</button></div>`);
    $('passport-share').onclick = () => this.shareCard(t('passport.title'), [t('passport.count', { n, total: SEAL_KEYS.length }), t('share.passportLine')]);
    for (const x of mine) x!.wire?.($('modal-body'));
    $('passport-explore').onclick = () => this.openExplorer();
    $('passport-fest').onclick = () => this.fest.openPanel();
    $('modal-body').querySelectorAll<HTMLButtonElement>('[data-verse]').forEach((b) => (b.onclick = () => this.showFortune(LOTS.find((l) => l.n === Number(b.dataset.verse))!)));
    $('passport-reset').onclick = () => {
      if (!confirm(t('passport.resetConfirm'))) return;
      passport.seals = {}; passport.verses = []; savePassport();
      if (this.zone) passport.seals['zone:' + this.zone.id] = Date.now();
      savePassport(); this.openPassport();
    };
  }

  /**
   * Explorer's Journal: hidden places (found ones described, the rest shown only as hints) and the temple's
   * places visited. It reads the passport seals, so nothing is stored twice.
   */
  openExplorer() {
    const found = HIDDEN.filter((h) => passport.seals['find:' + h.id]);
    const n = SEAL_KEYS.filter((k) => passport.seals[k]).length;
    const date = (ts: number) => { try { return new Date(ts).toLocaleDateString(lang(), { year: 'numeric', month: 'short', day: 'numeric' }); } catch { return new Date(ts).toDateString(); } };
    const places = HIDDEN.map((h) => {
      const ts = passport.seals['find:' + h.id];
      return ts
        ? `<li class="find on" data-find="${esc(h.id)}"><span class="find-ico" aria-hidden="true">印</span><div><b>${esc(t(`find.${h.id}.name`))}</b> <span class="tiny muted">${esc(t('explore.found', { date: date(ts) }))}</span><p class="small">${esc(t(`find.${h.id}.desc`))}</p></div></li>`
        : `<li class="find" data-find="${esc(h.id)}"><span class="find-ico" aria-hidden="true">${esc(t('explore.unknown'))}</span><div><b>${esc(t('explore.notFound'))}</b><p class="small muted">${esc(t('explore.hint', { hint: t(`find.${h.id}.hint`) }))}</p></div></li>`;
    }).join('');
    const zones = CFG.zones.map((z) => {
      const on = !!passport.seals['zone:' + z.id];
      return `<li class="${on ? 'on' : ''}" data-zone="${esc(z.id)}"><span aria-hidden="true">${on ? '✓' : '·'}</span> ${esc(L(z.name))}<span class="sr-only">, ${esc(t(on ? 'explore.zoneVisited' : 'explore.zoneNot'))}</span></li>`;
    }).join('');
    this.modal(`<div class="explorer"><h2 id="explore-title">🧭 ${esc(t('explore.title'))}</h2>
      <p class="muted small">${esc(t('explore.intro'))}</p>
      <div class="passport-count"><b id="explore-n">${esc(t('explore.count', { k: found.length, total: HIDDEN.length }))}</b><div class="bar" role="progressbar" aria-labelledby="explore-n" aria-valuemin="0" aria-valuemax="${HIDDEN.length}" aria-valuenow="${found.length}"><i style="width:${Math.round((found.length / HIDDEN.length) * 100)}%"></i></div></div>
      <p class="small">${esc(t('explore.passport', { n, total: SEAL_KEYS.length }))} · <button class="text-btn" id="explore-passport">📕 ${esc(t('explore.openPassport'))}</button></p>
      <h3 id="explore-h-hidden">${esc(t('explore.hidden'))}</h3><ul class="finds" aria-labelledby="explore-h-hidden">${places}</ul>
      ${this.wonders.journalHtml()}
      <h3 id="explore-h-zones">${esc(t('explore.visited'))}</h3><ul class="zones-visited" aria-labelledby="explore-h-zones">${zones}</ul></div>`);
    $('explore-passport').onclick = () => this.openPassport();
  }

  openBowChoice() {
    this.modal(`<h2>${t('action.bow')}</h2><div class="row wrap gap">
      ${[1, 3, 9, 108].map((n) => `<button class="ghost" data-n="${n}">${t('bow.times', { n })}</button>`).join('')}
      <button class="ghost" data-n="p108">${t('action.prostrate108')}</button></div><p class="muted small">${t('bow.note')}</p>`);
    $('modal-body').querySelectorAll<HTMLButtonElement>('button[data-n]').forEach((b) => (b.onclick = () => {
      this.closeModal();
      if (b.dataset.n === 'p108') return this.startProstrations(108, this.zone?.stand, this.zone?.face);
      const n = Number(b.dataset.n);
      this.runner.start({
        id: 'bow', title: t('action.bow'), pose: 'palms', interval: 3, target: n,
        poseAt: (f) => (f < 0.3 ? 'palms' : f < 0.75 ? 'bow' : 'palms'),
        onTick: () => this.sound.rustle(),
        onEnd: (done) => done && n >= 9 && toast(t('done.bows', { n })),
      });
    }));
  }

  startProstrations(n: number, stand?: [number, number], face?: [number, number]) {
    this.runner.start({
      id: 'prostrate', title: t('action.prostrate108'), pose: 'palms', interval: 5.5, target: n, stand, face,
      poseAt: (f) => (f < 0.18 ? 'palms' : f < 0.35 ? 'kneel' : f < 0.72 ? 'prostrate' : f < 0.86 ? 'kneel' : 'palms'),
      onTick: (c) => { this.sound.rustle(); if (c % 27 === 0) this.sound.bowl(); },
      status: () => t('act.prostrateHint'),
      onEnd: (done, c) => done ? (this.sound.bowl(), toast(t('done.prostrate'))) : c > 0 && toast(t('done.partial', { n: c })),
    });
  }

  startCircumambulation() {
    const [cx, cz] = CFG.pagodaCenter!; const r = CFG.pagodaRadius!;
    const p = this.controls.pos;
    let theta = Math.atan2(p.x - cx, -(p.z - cz));
    const start = theta; let rad = Math.max(r, Math.hypot(p.x - cx, p.z - cz));
    const laps = 3;
    this.runner.start({
      id: 'circum', title: t('action.circumambulate'), pose: 'palms', target: laps,
      onStart: () => {
        this.controls.autoPath = (dt) => {
          if (this.runner.state !== 'running') return null;
          theta += dt * (1.15 / r); rad += (r - rad) * Math.min(1, dt * 2);
          const lap = Math.floor((theta - start) / (Math.PI * 2));
          if (lap > this.runner.count) { this.runner.advance(); this.sound.bowl(); }
          return { x: cx + Math.sin(theta) * rad, z: cz - Math.cos(theta) * rad, yaw: Math.atan2(Math.cos(theta), Math.sin(theta)) };
        };
      },
      onFrame: () => this.me.speed = 1.15,
      status: () => t('act.circumHint'),
      onEnd: (done) => { this.controls.autoPath = null; if (done) toast(t('done.circum')); },
    });
  }

  toggleChant(withPose = false) {
    if (this.sound.chanting) { this.sound.stopChant(); if (this.runner.spec?.id === 'chant') this.runner.stop(true); }
    else {
      this.sound.start(); this.sound.startChant();
      if (withPose) this.runner.start({ id: 'chant', title: t('action.chant'), pose: this.zone?.id === 'mainHall' || this.zone?.id === 'mahavira' ? 'kneel' : 'palms', stand: this.zone?.stand, face: this.zone?.face, status: () => t('act.chantHint'), onEnd: () => this.sound.stopChant() });
      toast(t('chant.note'));
    }
    this.tickHud();
  }

  // ------------------------------------------------------------------ meditation
  openMeditate() {
    this.modal(`<h2>${t('action.meditate')}</h2>
      <p class="muted small">${t('med.intro')} ${breathWord('pattern', lang())}</p>
      <label class="row gap" style="margin:8px 0"><input type="checkbox" id="med-voice" ${prefs.breathVoice ? 'checked' : ''}> 🔊 ${breathWord('voice', lang())}</label>
      <div class="row wrap gap">${[3, 5, 10, 20, 30].map((m) => `<button class="ghost" data-m="${m}">${t('med.min', { n: m })}</button>`).join('')}</div>
      <h3>${t('med.together')}</h3>
      <p class="muted small">${t('med.togetherNote')}</p>
      <div class="row wrap gap">${[5, 10, 20].map((m) => `<button class="ghost" data-g="${m}">${t('med.startGroup', { n: m })}</button>`).join('')}</div>`);
    const body = $('modal-body');
    body.querySelector<HTMLInputElement>('#med-voice')!.onchange = (e) => this.setBreathVoice((e.target as HTMLInputElement).checked);
    body.querySelectorAll<HTMLButtonElement>('[data-m]').forEach((b) => (b.onclick = () => { this.closeModal(); this.startMeditation(Number(b.dataset.m) * 60); }));
    body.querySelectorAll<HTMLButtonElement>('[data-g]').forEach((b) => (b.onclick = () => {
      this.closeModal();
      if (this.net.status !== 'online') { toast(t('net.needOnline')); return this.startMeditation(Number(b.dataset.g) * 60); }
      this.net.send({ t: 'act', k: 'session', d: { kind: 'meditate', duration: Number(b.dataset.g) * 60 } });
      setTimeout(() => this.joinSession(20000), 400);
    }));
  }

  /** the spoken breathing guide; its loudness follows the Chanting slider and the mute button */
  breath = new BreathGuide(prefs.breathVoice, () => ({ ctx: this.sound.ctx, out: this.sound.ctx && this.sound.bus.chanting, volume: prefs.audio.muted ? 0 : prefs.audio.master * Math.min(1, prefs.audio.ch.chanting * 1.6) }));
  setBreathVoice(on: boolean) { prefs.breathVoice = on; savePrefs(); this.breath.toggle(on); this.renderActivity(); }

  /** from: seconds since a group session began, so that everyone in it breathes together */
  startMeditation(seconds: number, id = 'meditate', from = 0) {
    this.sound.bowl();
    const music = !this.sound.music; if (music) this.sound.startMusic();
    if (this.runner.spec) this.runner.stop(true); // an earlier sit ends before this one's voice begins
    this.breath.begin(lang());
    this.runner.start({
      id, title: id === 'group' ? t('session.meditate') : t('action.meditate'), pose: 'meditate', duration: seconds,
      stand: this.zone?.actions.includes('meditate') ? this.zone.stand : undefined, face: this.zone?.face,
      status: (el) => {
        const left = Math.max(0, Math.ceil(seconds - el));
        const breath = breathWord(breathAt(from + el, from).phase, lang());
        return `${breath} · ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      },
      onFrame: (_dt, el) => { this.breath.tick(from + el, from, seconds - el); },
      onEnd: (done) => { this.breath.end(done); if (music) this.sound.stopMusic(); if (done) { this.sound.bowl(); toast(t('done.meditate')); } },
    });
  }

  /** `wait`: how long (ms) to wait for the news that the session has begun, which can come after the visitor's own "Come"; walking off, or starting something else, ends the wait */
  joinSession(wait = 0) {
    const s = this.session, left = s ? (s.startedAt + s.duration * 1000 - this.net.serverNow()) / 1000 : 0;
    if (!s || left < 5) { const from = this.controls.pos.clone(); if (wait > 0) setTimeout(() => { if (this.runner.state === 'idle' && Math.hypot(this.controls.pos.x - from.x, this.controls.pos.z - from.z) < 0.3) this.joinSession(wait - 200); }, 200); return; }
    if (s.kind === 'chant') { this.toggleChant(true); return; }
    this.startMeditation(left, 'group', Math.max(0, s.duration - left));
    this.renderSession();
  }

  // ------------------------------------------------------------------ greetings & visitors
  openGreet() {
    this.modal(`<h2>${t('action.greet')}</h2><p class="muted small">${t('greet.note')}</p><div class="list">${[1, 2, 3, 4, 5, 6].map((i) => `<button class="ghost" data-g="${i}">${t('greet.' + i)}</button>`).join('')}</div>`);
    $('modal-body').querySelectorAll<HTMLButtonElement>('[data-g]').forEach((b) => (b.onclick = () => {
      this.closeModal();
      const i = Number(b.dataset.g);
      this.me.say(t('greet.' + i), this.clock.elapsedTime);
      this.net.send({ t: 'act', k: 'greet', d: i });
      this.runner.start({ id: 'greet', title: t('action.greet'), pose: 'greet', duration: 2.2 });
    }));
  }

  openVisitors() {
    const humans = [...this.peers.entries()];
    const near = humans.map(([id, p]) => ({ id, p, d: p.av.root.position.distanceTo(this.controls.pos) })).sort((a, b) => a.d - b.d);
    const bl = blocked();
    this.modal(`<h2>${t('visitors.title')}</h2>
      <p class="muted small">${this.net.status === 'online' ? t('visitors.summary', { n: humans.length + 1, room: this.net.room, total: this.total }) : t('visitors.offline')}</p>
      ${this.net.status === 'online' ? `<button class="ghost" id="invite-btn">🔗 ${t('invite.button')}</button>` : ''}
      <div class="list">
        <div class="card"><strong>${esc(prefs.name)}</strong> <span class="muted small">(${t('visitors.you')})</span></div>
        ${near.map(({ id, p, d }) => {
          const blockedHere = isBlocked(p.state, bl), mutedHere = isMuted(p.state);
          return `<div class="card"><strong>${esc(p.state.name)}</strong> <span class="muted small">${Math.round(d)} m</span>
          <div class="meta"><span>${t('visitors.human')}</span><span>
            <button data-gift="${id}" data-item="tea">${t('gift.offerTea')}</button>
            <button data-gift="${id}" data-item="coffee">${t('gift.offerCoffee')}</button>
            <button data-mute="${esc(id)}" aria-pressed="${mutedHere}">${mutedHere ? t('mod.unmute') : t('mod.mute')}</button>
            <button data-block="${esc(id)}" aria-pressed="${blockedHere}">${blockedHere ? t('mod.unblock') : t('mod.block')}</button></span></div></div>`;
        }).join('')}
        ${near.length ? `<p class="muted small">${t('mod.peerNote')}</p>` : ''}
        ${this.npcs.map((n) => `<div class="card"><strong>${esc(L(n.def.name))}</strong><span class="badge">AI</span><div class="meta"><span>${t('visitors.ai')}</span><span><button data-ask="1">${t('action.ask')}</button></span></div></div>`).join('')}
      </div>`);
    const body = $('modal-body');
    body.querySelectorAll<HTMLButtonElement>('[data-ask]').forEach((b) => (b.onclick = () => this.openAsk()));
    body.querySelector<HTMLButtonElement>('#invite-btn')?.addEventListener('click', () => this.invite());
    body.querySelectorAll<HTMLButtonElement>('[data-gift]').forEach((b) => (b.onclick = () => {
      this.net.send({ t: 'act', k: 'gift', d: { to: b.dataset.gift, item: b.dataset.item } });
      toast(t('gift.sent', { item: t('gift.' + b.dataset.item) }));
      this.runner.start({ id: 'tea', title: t('action.tea'), pose: 'tea', duration: 6 });
      const to = this.peers.get(b.dataset.gift!)?.state.name ?? '';
      this.shareCard(t('share.giftTitle'), [t('share.giftLine', { from: prefs.name, item: t('gift.' + b.dataset.item), to })], b.dataset.item === 'tea' ? '🍵' : '☕');
    }));
    // mute and block are kept on this device only; nothing about them is sent to the server
    body.querySelectorAll<HTMLButtonElement>('[data-mute]').forEach((b) => (b.onclick = () => {
      const p = this.peers.get(b.dataset.mute!); if (!p) return;
      if (toggleMute(p.state)) toast(t('mod.mutedPeer'));
      this.openVisitors();
    }));
    body.querySelectorAll<HTMLButtonElement>('[data-block]').forEach((b) => (b.onclick = () => {
      const p = this.peers.get(b.dataset.block!); if (!p) return;
      if (isBlocked(p.state)) { unblock(peerKey(p.state)); unblock('peer:' + p.state.name); } else { block(peerKey(p.state)); toast(t('mod.blockedPeer')); }
      for (const q of this.peers.values()) q.av.root.visible = !isBlocked(q.state);
      this.openVisitors();
    }));
  }

  openRooms() {
    if (this.net.status !== 'online') { toast(t('visitors.offline')); return; }
    const h = this.here, priv = isPrivate(h);
    this.modal(`<h2>${t('rooms.title')}</h2>
      ${priv ? `<div class="card"><strong>${esc(this.roomName())}</strong> <span class="muted small">${h!.n}/${h!.cap}</span>
        ${h!.fam ? '' : `<p class="small">${t('rooms.code')}: <code id="room-code">${esc(h!.id)}</code></p>`}
        <button class="ghost" id="invite-btn"${h!.fam ? ' hidden' : ''}>🔗 ${t('rooms.copy')}</button> <button class="ghost" id="room-leave">${t('rooms.leave')}</button></div>` : ''}
      <p class="muted small">${t('rooms.note')}</p><div class="list">${this.rooms.map((r) =>
      `<button class="ghost" data-r="${r.id}" ${r.n >= r.cap && r.id !== this.net.room ? 'disabled' : ''}>${t('hud.room', { room: r.id })} · ${r.n}/${r.cap}${r.id === this.net.room ? ' ✓' : ''}</button>`).join('')}</div>
      ${priv ? '' : `<p><button class="ghost" id="invite-btn">🔗 ${t('invite.button')}</button></p>`}
      <h3 id="private-rooms-h">${t('rooms.private')}</h3>
      <p class="muted small">${t('rooms.privateNote', { cap: 12 })}</p>
      <div class="list" role="group" aria-labelledby="private-rooms-h">${(['family', 'private', 'quiet'] as const).map((k) => `<button class="ghost" data-mk="${k}">${t('rooms.make.' + k)}</button>`).join('')}</div>
      <p class="muted small">${t('rooms.quietNote')}</p>
      <h3>${t('fam.title')}</h3><p class="muted small">${t('fam.roomsNote')}</p><button class="ghost" id="family-home">👪 ${t('fam.open')}</button>`);
    $('family-home').onclick = () => { this.closeModal(); this.home.get('family')?.open?.(); };
    $('invite-btn').onclick = () => this.invite();
    $('modal-body').querySelector<HTMLButtonElement>('#room-leave')?.addEventListener('click', () => this.leavePrivateRoom());
    $('modal-body').querySelectorAll<HTMLButtonElement>('[data-r]').forEach((b) => (b.onclick = () => { this.closeModal(); this.net.switchRoom(b.dataset.r!); }));
    $('modal-body').querySelectorAll<HTMLButtonElement>('[data-mk]').forEach((b) => (b.onclick = () => this.makeRoom(b.dataset.mk as Exclude<RoomKind, 'public'>)));
  }

  /** Ask the server for a private room; it answers with a welcome into the new room (or a refusal). */
  makeRoom(kind: Exclude<RoomKind, 'public'>) {
    this.madeRoom = true; this.roomError = '';
    this.net.send({ t: 'mkroom', kind });
  }

  leavePrivateRoom() {
    this.closeModal();
    this.net.switchRoom((this.rooms.find((r) => r.n < r.cap) ?? { id: '1' }).id);
  }

  onRoomJoined() {
    // an invite link that no longer names this room (left it, or it was refused) must not pull a reload back there
    const u = new URL(location.href);
    if (u.searchParams.has('room') && u.searchParams.get('room') !== this.net.room) { u.searchParams.delete('room'); history.replaceState(history.state, '', u); }
    if (this.madeRoom && isPrivate(this.here)) { this.madeRoom = false; this.openRoomMade(); }
    if (this.here?.quiet) toast(t('rooms.quietOn'), 6000);
  }

  onRoomError(msg: string) {
    this.madeRoom = false; this.roomError = msg;
    // switchRoom() names the new room before the server agrees: a refusal keeps the visitor (and later reconnects) where they are
    if (this.here) this.net.room = this.here.id;
    toast(t(msg === 'room-full' ? 'rooms.full' : msg === 'room-rate' ? 'rooms.rate' : 'rooms.invalid'), 6000);
  }

  /** The new private room's link, to copy and share. */
  openRoomMade() {
    const url = `${publicOrigin()}/?room=${encodeURIComponent(this.net.room)}`;
    this.modal(`<h2>${t('rooms.made', { kind: t('rooms.kind.' + this.here!.kind) })}</h2>
      <p class="muted small">${t('rooms.madeNote')}</p>
      <label class="small" for="room-link">${t('rooms.code')}: <code>${esc(this.net.room)}</code></label>
      <input id="room-link" type="text" readonly value="${esc(url)}" style="width:100%">
      <p><button class="ghost" id="invite-btn">🔗 ${t('rooms.copy')}</button></p>
      ${this.here!.quiet ? `<p class="muted small">${t('rooms.quietNote')}</p>` : ''}`);
    $('invite-btn').onclick = () => this.invite();
  }

  // ------------------------------------------------------------------ community
  async loadCommunity() {
    const items = await this.community.list();
    for (const it of items.slice(-150)) this.showOffering(it, true);
    const s = await this.community.stats();
    if (s) this.stats.incense = s.incense;
  }

  showOffering(it: Item, silent: boolean) {
    if (it.kind === 'plaque') this.world.apis.wishTree?.add(it.color);
    if (it.kind === 'lotus') this.world.apis.pond?.addLamp(it.color);
    if (it.kind === 'lantern') this.addLantern(it.color);
    if (!silent && it.text && (it.kind === 'lantern' || it.kind === 'plaque')) toast(`${it.name}: ${it.text.slice(0, 60)}`);
  }

  addLantern(color: number) {
    // community lanterns hang in rows over the lantern garden
    const i = this.lanternCount++ % 120;
    const row = Math.floor(i / 20), col = i % 20;
    const x = -37 + col * 1.15, z = 41 + row * 2.6, y = 3.6 + Math.sin(col * 0.4) * 0.15;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9 }));
    m.scale.y = 1.25; m.position.set(x, y, z);
    if (this.lanternGroup.children.length >= 120) this.lanternGroup.remove(this.lanternGroup.children[0]);
    this.lanternGroup.add(m);
  }

  openWriter(kind: Kind) {
    const colors = [0xd8352a, 0xf2a03d, 0xf6d06b, 0x7fb069, 0x6a9fd4, 0xf3a6c0, 0xf7f1e3];
    let color = colors[0];
    const max = kind === 'lotus' ? 80 : 200;
    this.modal(`<h2>${t('action.' + kind)}</h2><p class="muted small">${t('write.' + kind)}</p>
      <textarea id="w-text" maxlength="${max}" placeholder="${t('write.placeholder')}"></textarea>
      <div class="row wrap gap" style="margin:10px 0">${colors.map((c, i) => `<button class="swatch${i ? '' : ' sel'}" data-c="${c}" style="background:#${c.toString(16).padStart(6, '0')}"></button>`).join('')}</div>
      <div class="row gap"><button class="primary" id="w-go">${t('write.offer')}</button><button class="ghost" id="w-board">${t('hud.board')}</button></div>
      <p class="tiny muted">${t('write.rules')}</p>`);
    const body = $('modal-body');
    body.querySelectorAll<HTMLButtonElement>('.swatch').forEach((b) => (b.onclick = () => { color = Number(b.dataset.c); body.querySelectorAll('.swatch').forEach((x) => x.classList.toggle('sel', x === b)); }));
    $('w-board').onclick = () => this.openBoard(kind);
    $('w-go').onclick = async () => {
      const text = ($('w-text') as HTMLTextAreaElement).value.trim();
      if (!text && kind !== 'lotus') { toast(t('write.empty')); return; }
      try {
        const it = await this.community.create(kind, text, prefs.name, color);
        this.closeModal();
        this.showOffering(it, true);
        this.net.send({ t: 'act', k: 'offering', d: it });
        const pose: PoseId = kind === 'lotus' ? 'kneel' : 'palms';
        this.runner.start({ id: 'offer', title: t('action.' + kind), pose, duration: 3, stand: this.zone?.stand, face: this.zone?.face });
        if (kind === 'memorial') this.world.apis.memorialAltar?.light();
        toast(t('write.done'));
      } catch (e) { toast(t('write.error', { msg: String((e as Error).message) })); }
    };
  }

  async openBoard(kind: Kind = 'lantern') {
    const kinds: Kind[] = ['lantern', 'plaque', 'lotus', 'gratitude', 'memorial'];
    const items = (await this.community.list(kind)).slice().reverse();
    this.modal(`<h2>${t('board.title')}</h2>
      <div class="tabs">${kinds.map((k) => `<button data-k="${k}" class="${k === kind ? 'on' : ''}">${t('action.' + k)}</button>`).join('')}</div>
      ${this.community.online ? '' : `<p class="tiny muted">${t('board.local')}</p>`}
      <div class="list">${items.length ? items.map((i) => `<div class="card" data-id="${i.id}">
        <div>${esc(i.text) || '—'}</div>
        <div class="meta"><span>${esc(i.name)} · ${new Date(i.createdAt).toLocaleDateString(lang())}</span><span>
        <button data-loc="${kind}" title="${t('board.show')}">📍 ${t('board.show')}</button>
        ${i.mine ? `<button data-edit="${i.id}">${t('mod.edit')}</button><button data-del="${i.id}">${t('mod.delete')}</button>` : `<button data-rep="${i.id}">${t('mod.report')}</button><button data-blk="${esc(i.author)}">${t('mod.block')}</button>`}
        </span></div></div>`).join('') : `<p class="muted">${t('board.empty')}</p>`}</div>
      <p class="tiny muted">${t('board.privacy')}</p>`);
    const body = $('modal-body');
    body.querySelectorAll<HTMLButtonElement>('[data-k]').forEach((b) => (b.onclick = () => this.openBoard(b.dataset.k as Kind)));
    body.querySelectorAll<HTMLButtonElement>('[data-loc]').forEach((b) => (b.onclick = () => {
      const z = CFG.zones.find((zz) => zz.actions.includes(b.dataset.loc as ActionId));
      if (z) { this.closeModal(); this.travelTo(z); }
    }));
    body.querySelectorAll<HTMLButtonElement>('[data-del]').forEach((b) => (b.onclick = async () => { if (confirm(t('mod.confirmDelete'))) { await this.community.remove(b.dataset.del!); this.openBoard(kind); } }));
    body.querySelectorAll<HTMLButtonElement>('[data-edit]').forEach((b) => (b.onclick = async () => {
      const it = items.find((i) => i.id === b.dataset.edit)!;
      const text = prompt(t('mod.edit'), it.text);
      if (text !== null) { try { await this.community.update(it.id, text.trim()); } catch (e) { toast(String((e as Error).message)); } this.openBoard(kind); }
    }));
    body.querySelectorAll<HTMLButtonElement>('[data-rep]').forEach((b) => (b.onclick = async () => {
      const reason = prompt(t('mod.reportReason')) ?? '';
      await this.community.report(b.dataset.rep!, reason); toast(t('mod.reported'));
    }));
    body.querySelectorAll<HTMLButtonElement>('[data-blk]').forEach((b) => (b.onclick = () => { block(b.dataset.blk!); toast(t('mod.blocked')); this.openBoard(kind); }));
  }

  openJournal(prefill?: { title?: string; text?: string }) {
    const render = () => {
      const extra = this.home?.list.map((f) => f.journal?.()).filter((x) => !!x) ?? [];
      const list = Journal.all();
      this.modal(`<h2>${t('action.journal')}</h2><p class="muted small">${t('journal.private')}</p>
        ${prefill?.title ? `<p class="j-title">${esc(prefill.title)}</p>` : ''}<textarea id="j-text" maxlength="4000" placeholder="${t('journal.placeholder')}">${esc(prefill?.text ?? '')}</textarea>
        <div class="row gap" style="margin:8px 0 14px"><button class="primary" id="j-save">${t('journal.save')}</button>${prefill ? `<button class="ghost" id="j-cancel">${t('home.cancel')}</button>` : ''}</div>
        ${extra.map((x) => x.html).join('')}
        <div class="list">${list.map((e) => `<div class="card"><div style="white-space:pre-wrap">${esc(e.text)}</div><div class="meta"><span>${new Date(e.at).toLocaleString(lang())}</span><span><button data-e="${e.id}">${t('mod.edit')}</button><button data-d="${e.id}">${t('mod.delete')}</button></span></div></div>`).join('')}</div>`);
      $('j-save').onclick = () => { const v = ($('j-text') as HTMLTextAreaElement).value.trim(); if (v && v !== prefill?.text?.trim()) { Journal.add(v); this.home.did('reflect'); prefill = undefined; render(); } };
      const cancel = document.getElementById('j-cancel'); if (cancel) cancel.onclick = () => this.closeModal();
      for (const x of extra) x.wire?.($('modal-body'));
      if (prefill) { const ta = $<HTMLTextAreaElement>('j-text'); ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); }
      $('modal-body').querySelectorAll<HTMLButtonElement>('[data-d]').forEach((b) => (b.onclick = () => { if (confirm(t('mod.confirmDelete'))) { Journal.remove(b.dataset.d!); render(); } }));
      $('modal-body').querySelectorAll<HTMLButtonElement>('[data-e]').forEach((b) => (b.onclick = () => {
        const e = Journal.all().find((x) => x.id === b.dataset.e)!; const v = prompt(t('mod.edit'), e.text); if (v !== null) { Journal.edit(e.id, v); render(); }
      }));
    };
    render();
  }

  // ------------------------------------------------------------------ scriptures
  openScripture(id = 'heart') {
    const s = CFG.scriptures.find((x) => x.id === id) ?? CFG.scriptures[0];
    this.modal(`<h2>${t('action.scripture')}</h2>
      <div class="tabs">${CFG.scriptures.map((x) => `<button data-s="${x.id}" class="${x.id === s.id ? 'on' : ''}">${esc(L(x.title))}</button>`).join('')}</div>
      <div class="scripture">${esc(L(s.text))}</div>
      <p class="tiny muted">${t('scripture.source')}: ${esc(s.source)}<br>${esc(s.licence)}</p>`);
    $('modal-body').querySelectorAll<HTMLButtonElement>('[data-s]').forEach((b) => (b.onclick = () => this.openScripture(b.dataset.s)));
    if (this.runner.spec?.id !== 'read') this.runner.start({ id: 'read', title: t('action.scripture'), pose: 'read', status: () => L(s.title) });
  }

  // ------------------------------------------------------------------ more / map / settings / help
  openMore() {
    const items: ActionId[] = ['companion', 'ask', 'passport', 'palms', 'kneel', 'prostrate108', 'chant', 'scripture', 'journal', 'gratitude'];
    this.modal(`<h2>${t('action.more')}</h2><div class="zone-list">${this.home.more().map(([k, i, l]) => `<button data-h="${esc(k)}">${i} ${esc(l)}</button>`).join('')}${items.map((a) => `<button data-a="${a}">${t('action.' + a)}</button>`).join('')}
      <button data-x="visitors">${t('visitors.title')}</button><button data-x="map">${t('hud.map')}</button><button data-x="festivals">🏮 ${t('fest.title')}</button><button data-x="corner">🎄 ${t('corner.title')}</button><button data-x="ward">✨ ${t('ward.watch')}</button><button data-x="sky">🐉 ${t('sky.watch')}</button><button data-x="spirits">🦌 ${esc(L(SPIRIT_UI.call))}</button><button data-x="sprites">🌱 ${esc(L(SPRITE_UI.title))}</button></div>`);
    $('modal-body').querySelectorAll<HTMLButtonElement>('[data-h]').forEach((b) => (b.onclick = () => { this.closeModal(); this.home.act(b.dataset.h!); }));
    $('modal-body').querySelector<HTMLButtonElement>('[data-x=corner]')!.onclick = () => this.openCorner();
    $('modal-body').querySelector<HTMLButtonElement>('[data-x=spirits]')!.onclick = () => { this.closeModal(); this.callSpirits(); };
    $('modal-body').querySelector<HTMLButtonElement>('[data-x=sprites]')!.onclick = () => this.openSprites();
    $('modal-body').querySelector<HTMLButtonElement>('[data-x=sky]')!.onclick = () => { this.closeModal(); this.watchSky(); };
    $('modal-body').querySelector<HTMLButtonElement>('[data-x=ward]')!.onclick = () => { this.closeModal(); this.watchWard(); };
    $('modal-body').querySelectorAll<HTMLButtonElement>('[data-a]').forEach((b) => (b.onclick = () => { this.closeModal(); this.doAction(b.dataset.a as ActionId); }));
    $('modal-body').querySelector<HTMLButtonElement>('[data-x=visitors]')!.onclick = () => this.openVisitors();
    $('modal-body').querySelector<HTMLButtonElement>('[data-x=map]')!.onclick = () => this.openMap();
    $('modal-body').querySelector<HTMLButtonElement>('[data-x=festivals]')!.onclick = () => this.fest.openPanel();
  }

  openMap() {
    this.modal(`<h2>${t('hud.map')}</h2><canvas id="map" class="map" width="600" height="600"></canvas>
      <div class="zone-list">${this.home.places().map(([k, i, l]) => `<button data-h="${esc(k)}" class="mine">${i} ${esc(l)}</button>`).join('')}${CFG.zones.map((z) => `<button data-z="${z.id}">${esc(L(z.name))}</button>`).join('')}</div>`);
    $('modal-body').querySelectorAll<HTMLButtonElement>('[data-h]').forEach((b) => (b.onclick = () => { this.closeModal(); this.home.act(b.dataset.h!); }));
    const cv = $<HTMLCanvasElement>('map'); const g = cv.getContext('2d')!;
    const S = 600 / 280, toC = (x: number, z: number) => [300 + x * S, 300 + (z - 0) * S];
    g.fillStyle = '#dfe6d2'; g.fillRect(0, 0, 600, 600);
    g.fillStyle = '#c8d6b8'; g.beginPath(); g.arc(300, 300, CFG.worldRadius * S, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#8a7f6a'; g.lineWidth = 3; const [wx, wz] = toC(-45, -68); g.strokeRect(wx, wz, 90 * S, 130 * S);
    for (const s of CFG.structures) {
      const [x, y] = toC(...s.pos);
      g.fillStyle = s.type === 'pond' ? '#6aa5b8' : s.type === 'hall' ? '#9b2d20' : s.type === 'pagoda' ? '#8a8476' : s.type === 'bamboo' ? '#6f9a3f' : '';
      if (!g.fillStyle || s.type === 'path' || s.type === 'trees') continue;
      const r = s.type === 'pond' ? 11 * S : s.type === 'hall' ? 6 * S : s.type === 'bamboo' ? 12 * S : 4 * S;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    g.font = '13px system-ui'; g.textAlign = 'center';
    for (const z of CFG.zones) { const [x, y] = toC(...z.center); g.fillStyle = '#1f2a26'; g.fillText(L(z.name), x, y - 10); }
    for (const p of this.peers.values()) { const [x, y] = toC(p.av.root.position.x, p.av.root.position.z); g.fillStyle = '#2c5a8c'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
    const [mx, my] = toC(this.controls.pos.x, this.controls.pos.z); g.fillStyle = '#e8a03a'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(mx, my, 7, 0, 7); g.fill(); g.stroke();
    const go = (z: ZoneDef) => {
      this.closeModal(); this.runner.interrupt();
      const [x, zz] = z.stand ?? [z.center[0], z.center[1] + Math.min(5, z.radius - 1)];
      const face = z.face ?? z.center;
      this.controls.teleport(x, zz, Math.atan2(face[0] - x, face[1] - zz));
    };
    $('modal-body').querySelectorAll<HTMLButtonElement>('[data-z]').forEach((b) => (b.onclick = () => go(CFG.zones.find((z) => z.id === b.dataset.z)!)));
    cv.onclick = (e) => {
      const r = cv.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width * 600 - 300) / S, z = ((e.clientY - r.top) / r.height * 600 - 300) / S;
      let best = CFG.zones[0], bd = Infinity; for (const zz of CFG.zones) { const d = Math.hypot(zz.center[0] - x, zz.center[1] - z); if (d < bd) { bd = d; best = zz; } }
      go(best);
    };
  }

  openSettings() {
    const extra = this.home.list.map((f) => f.settings?.()).filter(Boolean);
    const opt = (v: string, cur: string, label: string) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${label}</option>`;
    const a = prefs.audio, gfx = prefs.qualityAuto ? 'auto' : prefs.ultra && prefs.quality === 'high' ? 'ultra' : prefs.quality;
    this.modal(`<h2>${t('hud.settings')}</h2>
      <h3>${t('settings.display')}</h3>
      <div class="form-row">
        <label for="s-name">${t('settings.name')}</label><input type="text" id="s-name" maxlength="20" value="${esc(prefs.name)}">
        <label for="s-quality">${t('settings.quality')}</label><select id="s-quality">${(['auto', 'ultra', 'high', 'medium', 'low'] as const).map((q) => opt(q, gfx, t('gfx.' + q))).join('')}</select>
        <label for="s-camera">${t('settings.camera')}</label><select id="s-camera">${VIEW_MODES.map((m) => opt(m, viewPrefs.mode, t('cam.' + m))).join('')}</select>
        <label for="s-time">${t('settings.time')}</label><select id="s-time">${(['local', 'cycle', 'dawn', 'day', 'dusk', 'night'] as const).map((q) => opt(q, prefs.time, t('time.' + q))).join('')}</select>
        <label for="s-season">${t('settings.season')}</label><select id="s-season">${(['auto', 'spring', 'summer', 'autumn', 'winter'] as const).map((q) => opt(q, prefs.season, t('season.' + q))).join('')}</select>
        <label for="s-weather">${t('settings.weather')}</label><select id="s-weather">${(['auto', 'clear', 'cloudy', 'rain', 'snow', 'mist'] as const).map((q) => opt(q, prefs.weather, t('weather.' + q))).join('')}</select>
        <label for="s-names">${t('settings.names')}</label><input type="checkbox" id="s-names" ${prefs.showNames ? 'checked' : ''}>
        <label for="s-npcs">${t('settings.npcs')}</label><input type="checkbox" id="s-npcs" ${prefs.showNpcs ? 'checked' : ''}>
        <label for="s-guests">${t('settings.guests')}</label><input type="checkbox" id="s-guests" ${prefs.showGuests ? 'checked' : ''}>
        <label for="s-giants">${t('settings.giants')}</label><input type="checkbox" id="s-giants" ${prefs.showGiants ? 'checked' : ''}>
        <label for="s-sky">${t('settings.sky')}</label><input type="checkbox" id="s-sky" ${prefs.showSky ? 'checked' : ''}>
        <label for="s-spirits">${esc(L(SPIRIT_UI.set))}</label><input type="checkbox" id="s-spirits" ${prefs.showSpirits ? 'checked' : ''}>
        <label for="s-sprites">${esc(L(SPRITE_UI.set))}</label><input type="checkbox" id="s-sprites" ${prefs.showSprites ? 'checked' : ''}>
        <label for="s-ward">${t('settings.ward')}</label><input type="checkbox" id="s-ward" ${prefs.showWard ? 'checked' : ''}>
        <label for="s-bg" title="${t('settings.backgroundNote')}">${t('settings.background')}</label><input type="checkbox" id="s-bg" ${prefs.background ? 'checked' : ''}>
        ${extra.map((x) => x!.html).join('')}
      </div>
      <h3>${t('settings.sound')}</h3>
      <div class="form-row">
        <label for="s-master">${t('settings.master')}</label><input type="range" id="s-master" min="0" max="1" step="0.05" value="${a.master}">
        ${CHANNELS.map((c) => `<label for="s-ch-${c}">${t('ch.' + c)}</label><input type="range" id="s-ch-${c}" data-ch="${c}" min="0" max="1" step="0.05" value="${a.ch[c]}">`).join('')}
      </div>
      <p class="tiny muted">${t('settings.reloadNote')}</p>
      <div class="row gap"><button class="primary" id="s-save">${t('settings.save')}</button></div>`);
    const body = $('modal-body');
    $<HTMLInputElement>('s-master').oninput = (e) => { a.master = Number((e.target as HTMLInputElement).value); this.sound.applyPrefs(); };
    body.querySelectorAll<HTMLInputElement>('[data-ch]').forEach((r) => (r.oninput = () => { a.ch[r.dataset.ch as Channel] = Number(r.value); this.sound.applyPrefs(); }));
    $<HTMLSelectElement>('s-weather').onchange = (e) => { prefs.weather = (e.target as HTMLSelectElement).value as Weather; this.world.setWeather(prefs.weather === 'auto' ? 'clear' : prefs.weather as Exclude<Weather, 'auto'>); };
    $<HTMLSelectElement>('s-time').onchange = (e) => { prefs.time = (e.target as HTMLSelectElement).value as TimeMode; this.world.timeTo(dayFraction(prefs.time)); };
    $<HTMLSelectElement>('s-camera').onchange = (e) => { this.controls.setMode((e.target as HTMLSelectElement).value as ViewMode); saveView(); this.controls.onView?.(); };
    $('s-save').onclick = () => {
      const g = $<HTMLSelectElement>('s-quality').value, needReload = g !== gfx || $<HTMLSelectElement>('s-season').value !== prefs.season;
      if (g !== gfx) { prefs.qualityAuto = g === 'auto'; prefs.ultra = g === 'ultra'; prefs.saver = g === 'low'; if (g !== 'auto') prefs.quality = g === 'ultra' ? 'high' : (g as Quality); }
      prefs.season = $<HTMLSelectElement>('s-season').value as Season;
      prefs.showNames = $<HTMLInputElement>('s-names').checked;
      prefs.showNpcs = $<HTMLInputElement>('s-npcs').checked; prefs.showGuests = $<HTMLInputElement>('s-guests').checked; prefs.showGiants = $<HTMLInputElement>('s-giants').checked; prefs.showSky = $<HTMLInputElement>('s-sky').checked; prefs.showSpirits = $<HTMLInputElement>('s-spirits').checked; prefs.showWard = $<HTMLInputElement>('s-ward').checked; prefs.showSprites = $<HTMLInputElement>('s-sprites').checked; this.spriteNames();
      prefs.background = $<HTMLInputElement>('s-bg').checked;
      this.sound.setBackground(prefs.background, L(CFG.name));
      const nm = $<HTMLInputElement>('s-name').value.trim().slice(0, 20);
      if (nm && nm !== prefs.name) { prefs.name = nm; this.me.setName(nm, { self: true }); this.net.send({ t: 'act', k: 'rename', d: nm }); }
      for (const n of this.npcs) n.av.root.visible = prefs.showNpcs;
      this.world.scene.traverse((o) => { if ((o as THREE.Sprite).isSprite && o.parent?.parent !== null && o.renderOrder === 10) o.visible = prefs.showNames; });
      for (const x of extra) x!.save($('modal-body'));
      savePrefs(); this.closeModal();
      if (needReload) location.reload();
    };
  }

  openHelp() {
    this.modal(`<h2>${t('help.title')}</h2>
      <h3>${t('help.controls')}</h3><p class="small">${t('help.controlsText')}</p>
      <p><button id="help-orient" class="ghost">${t('orient.again')}</button></p>
      <h3>🌸 ${t('help.guide')}</h3><p class="small">${t('help.guideText')}</p>
      <p><button id="help-guide" class="ghost">${t('help.guideBtn')}</button></p>
      <h3>🏮 ${t('fest.title')}</h3><p class="small">${t('fest.intro')}</p>
      <p><button id="help-fest" class="ghost">${t('fest.open')}</button></p>
      <h3>${t('help.etiquette')}</h3><p class="small">${t('help.etiquetteText')}</p>
      <h3>${t('help.respect')}</h3><p class="small">${t('help.respectText')}</p>
      <h3>${t('help.privacy')}</h3><p class="small">${t('help.privacyText')} <a href="/privacy.html" target="_blank" rel="noopener">${t('privacy.link')}</a></p>
      <h3>${t('help.credits')}</h3><p class="small">${t('help.creditsText')}</p>
      <p class="tiny muted">FPS ${Math.round(this.fps)} · ${this.renderer.info.render.calls} draw calls · ${prefs.quality}${this.boot.reason !== 'chosen' ? ` (auto: ${this.boot.reason})` : ''}</p>`);
    $('help-orient').onclick = () => { this.closeModal(); this.showOrientation(); };
    $('help-guide').onclick = () => { this.closeModal(); this.summonGuide(); };
    $('help-fest').onclick = () => this.fest.openPanel();
  }

  /** what the festival module may use of the running temple */
  festHost() {
    return {
      world: this.world, runner: this.runner, sound: this.sound,
      pos: () => this.controls.pos, toast, esc,
      modal: (html: string) => this.modal(html), closeModal: () => this.closeModal(),
      travelTo: (id: string) => { const z = CFG.zones.find((zz) => zz.id === id); if (z) this.travelTo(z); },
      seal: (id: string) => {
        // festival seals sit beside the passport's own (not counted in its total: they take a year to gather)
        const key = 'fest:' + id; if (passport.seals[key]) return false;
        passport.seals[key] = Date.now(); savePassport();
        toast('🔴 ' + t('fest.seal', { name: t(`fest.${id}.name`) }), 5000); return true;
      },
      hasSeal: (id: string) => passport.seals['fest:' + id],
      refreshActions: () => this.renderActions(),
      bell: () => { const bp = this.bellPos(); this.me.pulse(); setTimeout(() => { this.world.apis.bell?.ring(); this.sound.bell(bp); haptic('bell'); this.net.send({ t: 'act', k: 'bell' }); }, 350); },
    };
  }

  // ------------------------------------------------------------------ first-visit orientation
  /** Show the three-step welcome once per device, unless the visitor has seen it already. */
  maybeOrient() { if (!localStorage.getItem('t034.oriented')) this.showOrientation(); else if (!this.fest.greet()) this.seasonGreeting(); }
  /** A short seasonal welcome, shown once per season (first-time visitors get the tour instead). */
  seasonGreeting() {
    const key = `${new Date().getFullYear()}-${this.world.season}`;
    if (localStorage.getItem('t034.greeted') === key) return false;
    localStorage.setItem('t034.greeted', key);
    setTimeout(() => toast(t('greet.' + this.world.season), 6000), 2500);
    return true;
  }
  showOrientation(step = 1) {
    const box = $('orient');
    $('hint').style.opacity = '0'; // the tour replaces the one-line hint
    document.querySelectorAll('.pulse').forEach((e) => e.classList.remove('pulse'));
    if (step > 3) { this.endOrientation(); return; }
    $('orient-step').textContent = t('orient.step', { n: step });
    $('orient-text').textContent = t(step === 1 ? (isTouch ? 'orient.1t' : 'orient.1') : `orient.${step}`);
    $('orient-next').textContent = t(step === 3 ? 'orient.done' : 'orient.next');
    $('orient-skip').hidden = step === 3;
    // point at what the step talks about
    const targets = step === 1 ? [isTouch ? 'joystick' : 'scene'] : step === 2 ? ['actions'] : ['btn-map', 'btn-passport'];
    for (const id of targets) if (id !== 'scene') $(id).classList.add('pulse');
    $('orient-next').onclick = () => this.showOrientation(step + 1);
    $('orient-skip').onclick = () => this.endOrientation();
    box.dataset.step = String(step);
    box.hidden = false;
    $('orient-next').focus({ preventScroll: true });
  }
  endOrientation() {
    $('orient').hidden = true;
    document.querySelectorAll('.pulse').forEach((e) => e.classList.remove('pulse'));
    localStorage.setItem('t034.oriented', '1');
    // the guide waits until the welcome tour is over, so the two never talk at once
    if (this.lotus && !this.guide.on && localStorage.getItem(LOTUS_KEY) !== 'off') this.summonGuide(false);
  }

  // ------------------------------------------------------------------ 小莲 Little Lotus guide
  setupGuide() {
    const follow = () => { this.lotus.reduced = reducedMotion.matches; document.body.classList.toggle('reduced-motion', reducedMotion.matches); };
    follow(); reducedMotion.addEventListener?.('change', follow);
    $('lotus-next').onclick = () => { if (this.guide.hello) this.guide.hello = false; else this.guide.i++; this.renderGuide(); };
    $('lotus-close').onclick = () => this.dismissGuide();
    $('lotus-go').onclick = () => { const z = CFG.zones.find((zz) => zz.id === this.guide.tips[this.guide.i % this.guide.tips.length]?.go); if (z) this.travelTo(z); };
    // on by default for every visitor until they send it home; first-time visitors meet it after the tour
    if (localStorage.getItem(LOTUS_KEY) !== 'off' && $('orient').hidden) this.summonGuide(false);
  }
  /** Bring Little Lotus out (again). focus: move keyboard focus to the panel, as when a visitor asked for it. */
  summonGuide(focus = true) {
    const first = !this.guide.on;
    this.guide.on = true; this.guide.i = 0;
    try { localStorage.setItem(LOTUS_KEY, 'on'); } catch { /* storage disabled */ }
    this.lotus.show(true);
    $('lotus').hidden = false;
    this.guide.hello = first && !localStorage.getItem(LOTUS_KEY + '.met');
    this.renderGuide();
    try { localStorage.setItem(LOTUS_KEY + '.met', '1'); } catch { /* storage disabled */ }
    if (focus) $('lotus-next').focus({ preventScroll: true });
  }
  dismissGuide() {
    const hadFocus = $('lotus').contains(document.activeElement);
    this.guide.on = false;
    try { localStorage.setItem(LOTUS_KEY, 'off'); } catch { /* storage disabled */ }
    this.lotus.show(false);
    $('lotus').hidden = true;
    toast(t('lotus.bye'));
    if (hadFocus) $('actions').querySelector<HTMLButtonElement>('[data-a="guide"]')?.focus({ preventScroll: true });
  }
  /** The rule-based tips for where the visitor stands now: place (and its story), actions, etiquette, next unvisited place. */
  guideTips() {
    const z = this.zone, tips: { kind: string; text: string; go?: string }[] = [];
    if (z) {
      const lg = LEGENDS[z.id];
      tips.push({ kind: 'where', text: t('lotus.where', { zone: L(z.name) }) + (lg && z.actions.includes('legend') ? ' ' + t('lotus.story', { title: L(lg.title) }) : '') });
      const acts = z.actions.filter((a) => a !== 'legend');
      if (acts.length) tips.push({ kind: 'do', text: t('lotus.do', { list: acts.map((a) => t('action.' + a)).join(t('lotus.sep')) }) });
    } else tips.push({ kind: 'where', text: t('lotus.grounds') });
    tips.push({ kind: 'etiquette', text: t('lotus.et.' + (LOTUS_ETIQUETTE[z?.id ?? ''] ?? 'monks')) });
    // the nearest place without a passport seal, and which way it lies from where the visitor faces
    const p = this.controls.pos;
    let best: ZoneDef | null = null, bd = Infinity;
    for (const zz of CFG.zones) {
      if (passport.seals['zone:' + zz.id] || zz.id === z?.id) continue;
      const d = Math.hypot(zz.center[0] - p.x, zz.center[1] - p.z); if (d < bd) { bd = d; best = zz; }
    }
    if (best) {
      let rel = Math.atan2(best.center[0] - p.x, best.center[1] - p.z) - this.controls.yaw;
      rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      // facing +z, +x lies to the left (the visitor's right is -x)
      const dir = Math.abs(rel) < Math.PI / 4 ? 'ahead' : Math.abs(rel) > (Math.PI * 3) / 4 ? 'behind' : rel > 0 ? 'left' : 'right';
      tips.push({ kind: 'next', text: t('lotus.next', { zone: L(best.name), dist: Math.max(1, Math.round(bd)), dir: t('lotus.dir.' + dir) }), go: best.id });
    } else tips.push({ kind: 'next', text: t('lotus.allSeen') });
    return tips;
  }
  renderGuide() {
    if (!this.guide.on) return;
    const hello = this.guide.hello;
    this.guide.tips = this.guideTips();
    const tip = this.guide.tips[this.guide.i % this.guide.tips.length];
    const el = $('lotus-tip');
    el.dataset.kind = hello ? 'hello' : tip.kind;
    el.textContent = hello ? t('lotus.hello') + ' ' + tip.text : tip.text;
    $('lotus-go').hidden = !tip.go;
    $('lotus-count').textContent = `${(this.guide.i % this.guide.tips.length) + 1} / ${this.guide.tips.length}`;
  }

  private modalReturn: HTMLElement | null = null;
  modal(html: string) {
    // keyboard and screen-reader users land inside the dialog, and return to where they were on close
    if ($('modal').hidden) this.modalReturn = document.activeElement as HTMLElement | null;
    $('modal-body').innerHTML = html; $('modal').hidden = false;
    // screen readers announce the dialog by its heading
    const h = $('modal-body').querySelector('h2');
    if (h) { h.id ||= 'modal-title'; $('modal').setAttribute('aria-labelledby', h.id); } else $('modal').removeAttribute('aria-labelledby');
    // focus the card itself, not the × button, so Space keeps working for rituals shown in a dialog
    const card = $('modal').querySelector<HTMLElement>('.modal-card');
    if (card && !card.contains(document.activeElement)) { card.tabIndex = -1; card.focus({ preventScroll: true }); }
  }
  closeModal() {
    if ($('modal').hidden) return;
    $('modal').hidden = true;
    this.modalReturn?.focus?.({ preventScroll: true }); this.modalReturn = null;
    if (this.runner.spec?.id === 'read') this.runner.stop(true);
  }
}
