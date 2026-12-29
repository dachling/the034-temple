import * as THREE from 'three';
import { t } from '../../engine/i18n';
import {
  DECORATIONS, GROUNDS, KEEPSAKES, MAX_ITEMS, PLANTS, Portraits, SANCT, SHAPES, Sanctuary, clean, footprint, freeSpot, inPond, isPlant, pack, refusal, stageAt, starter, unpack,
  type Floor, type GardenItem, type GardenLayout, type Refusal, type SancKind,
} from '../../engine/sanctuary';
import type { Collider } from '../../engine/types';
import { SANCT_WORDS } from '../../temples/the034/home/garden';
import { store } from './clock';
import type { Feature, HomeButton, HomeHost } from './host';
import { register } from './words';

// Task 2 · 我的心灵花园: the visitor's own garden behind the moon gate, a part of the Field of Merit. What is planted and
// placed is kept in this browser only, with its place, its turn and its day. Plants grow by the calendar from that day
// and never wither. The same ground can show another arrangement for a while (a family's shared garden): the
// visitor's own garden is then left exactly as it was and comes back with showLayout(null).

register(SANCT_WORDS);

export type { GardenItem, GardenLayout, SancKind } from '../../engine/sanctuary';
const KEY = 't034.sanctuary', FAR = 45, ICON = '🪴';
interface Saved extends GardenLayout { /** last day it was watered */ w?: string; /** the welcome was shown */ hello?: boolean }

/** How to show someone else's garden, or one that is shared. */
export interface ShowOptions {
  title?: string;
  /** visitors may plant, place, move and remove; every change is handed to onChange (nothing is kept here) */
  editable?: boolean; onChange?: (layout: GardenLayout) => void;
  /** a [Water] button, and whether it was watered today */
  onWater?: () => void; watered?: () => boolean;
}
export interface GardenFeature extends Feature {
  /** show an arrangement (an object, or the short text of packed()) in the enclosure; null brings the visitor's own garden back. False when it cannot be read. */
  showLayout: (layout: GardenLayout | string | null, opts?: ShowOptions) => boolean;
  /** walk in: stand inside the moon gate, whichever garden is shown */
  go: () => void;
  /** a copy of the visitor's own garden, and the same as one short line of text (under 1 KB) */
  layout: () => GardenLayout; packed: () => string;
  /** a new garden as every visitor first finds it, for a family's shared garden */
  fresh: () => GardenLayout;
  /** give a keepsake (the thirty-day lantern) once: it stands in the visitor's own garden, free to be moved. False when it is already there or there is no room. */
  addKeepsake: (kind: SancKind) => boolean;
  /** open the Move, Rotate, Remove card of the first thing of a kind (what a tap on it does) */
  choose: (kind: SancKind) => boolean;
  /** the middle of the enclosure, whether a point lies in it, and a quiet spot for the companion to rest */
  centre: () => { x: number; z: number }; inside: (x: number, z: number, margin?: number) => boolean; restSpot: () => { x: number; z: number; yaw: number };
}

export function garden(h: HomeHost): GardenFeature {
  const esc = h.esc, name = (k: SancKind) => t('sanct.k.' + k), today = () => h.clock.day();
  const begin = (): Saved => starter(today(), h.clock.add(today(), -6));
  const kept = store.get<Record<string, unknown>>(KEY, {}), read = clean(kept);
  let own: Saved = read ? { ...read, w: typeof kept.w === 'string' ? kept.w : undefined, hello: !!kept.hello } : begin();
  let known = !!read; // a garden nobody has seen yet is not kept: it starts on the day of the first visit
  let guest: { layout: GardenLayout; o: ShowOptions } | null = null;

  const view = new Sanctuary(), portraits = new Portraits(h.renderer);
  view.group.visible = false; h.world.scene.add(view.group);
  // the tall gate wall: the camera stays on the visitor's side of it
  h.world.occluders.push(new THREE.Box3(new THREE.Vector3(SANCT.x - SANCT.half - 0.25, 0, SANCT.z + SANCT.gate - 1.8), new THREE.Vector3(SANCT.x - SANCT.half + 0.25, SANCT.level + 3.4, SANCT.z + SANCT.gate + 1.8)));
  const items = () => (guest ? guest.layout.items : own.items), editable = () => !guest || !!guest.o.editable;
  const age = (i: GardenItem) => Math.max(0, h.clock.between(i.d)), stage = (i: GardenItem) => (isPlant(i.k) ? stageAt(age(i)) : 0);
  const wet = () => (guest ? !!guest.o.watered?.() : own.w === today() || h.garden.wateredToday());
  const inside = (x: number, z: number, m = 0) => Math.abs(x - SANCT.x) < SANCT.half + m && Math.abs(z - SANCT.z) < SANCT.half + m;
  const copy = (l: GardenLayout): GardenLayout => ({ v: 1, items: l.items.map((i) => ({ ...i })) });

  const save = () => { known = true; if (!store.set(KEY, own)) h.toast(t('home.full'), 6000); };
  const changed = () => { if (guest) guest.o.onChange?.(copy(guest.layout)); else save(); build(); };

  // ---- the ground: what is built, and what visitors bump into
  let dirty = true, builtDay = '', solid: Collider[] = [], floors: Floor[] = [];
  const hidden = () => new Set(placing?.from ? [placing.from, ...placing.kids] : sprout ? [sprout] : []);
  let sprout: GardenItem | null = null;
  const build = () => {
    dirty = false; builtDay = today(); view.show(items(), stage, hidden()); view.wet(wet());
    const c = h.world.colliders, f = h.world.floors as Floor[];
    for (const x of solid) { const i = c.indexOf(x); if (i >= 0) c.splice(i, 1); }
    for (const x of floors) { const i = f.indexOf(x); if (i >= 0) f.splice(i, 1); }
    solid = view.colliders; floors = view.floors; c.push(...solid); f.push(...floors); h.controls.obstaclesChanged();
  };

  // ---- choosing: a catalogue with pictures of the real models
  let queue: SancKind[] = [];
  const catalogue = (what: 'plant' | 'decor') => {
    if (!editable()) return; select(null);
    if (items().length >= MAX_ITEMS) { h.toast(t('sanct.full'), 5000); return; }
    const pond = items().some((i) => i.k === 'pond'), kinds: SancKind[] = what === 'plant' ? [...PLANTS] : [...DECORATIONS, ...GROUNDS];
    h.modal(`<div class="sanct-cat"><h2>${ICON} ${esc(t(what === 'plant' ? 'sanct.choosePlant' : 'sanct.chooseDecor'))}</h2>${what === 'plant' ? `<p class="small muted">${esc(t('sanct.growNote'))}</p>` : ''}
      <div class="sanct-grid">${kinds.map((k) => { const no = k === 'lotus' ? !pond : k === 'pond' && pond; return `<button data-k="${k}"${no ? ' disabled' : ''}><img alt="" width="88" height="88" data-pic="${k}"${portraits.have(k) ? ` src="${portraits.have(k)}"` : ''}><span>${esc(name(k))}</span>${no ? `<small>${esc(t(k === 'pond' ? 'sanct.onePond' : 'sanct.no.needsPond'))}</small>` : ''}</button>`; }).join('')}</div>
      ${guest ? '' : `<p class="tiny muted">${esc(t('sanct.private'))}</p>`}</div>`);
    queue = kinds.filter((k) => !portraits.have(k));
    h.$('modal-body').querySelectorAll<HTMLButtonElement>('[data-k]').forEach((b) => (b.onclick = () => { h.closeModal(); start(b.dataset.k as SancKind); }));
  };

  // ---- placing: a see-through preview, moved by finger, mouse or buttons
  interface Placing { it: GardenItem; from: GardenItem | null; kids: GardenItem[]; why: Refusal; cam: { pitch: number; dist: number; first: boolean } }
  let placing: Placing | null = null;
  const bar = document.createElement('div'); bar.id = 'sanct-bar'; bar.className = 'sanct-bar'; bar.hidden = true; bar.setAttribute('role', 'group');
  h.$('hud').appendChild(bar);
  const others = (p: Placing) => items().filter((i) => i !== p.from && !p.kids.includes(i));
  const shifted = (p: Placing) => p.kids.map((i) => ({ ...i, x: i.x + p.it.x - p.from!.x, z: i.z + p.it.z - p.from!.z }));
  /** a pond is judged together with the lotuses and the bridge that move with it */
  const judge = (p: Placing): Refusal => { const o = others(p), kids = shifted(p); return refusal(p.it, o) ?? kids.map((k) => refusal(k, [...o, p.it, ...kids.filter((x) => x !== k)])).find(Boolean) ?? null; };
  const drawBar = () => {
    const p = placing; bar.hidden = !p; document.body.classList.toggle('sanct-placing', !!p); if (!p) { bar.innerHTML = ''; return; }
    const b = (id: string, sign: string, label: string) => `<button class="icon-btn" data-p="${id}" aria-label="${esc(label)}" title="${esc(label)}">${sign}</button>`;
    bar.setAttribute('aria-label', t('sanct.place', { thing: name(p.it.k) }));
    bar.innerHTML = `<p><strong>${esc(t('sanct.place', { thing: name(p.it.k) }))}</strong><span id="sanct-why" role="status"></span></p>
      <div class="sanct-keys">${b('left', '←', t('sanct.left'))}${b('far', '↑', t('sanct.far'))}${b('near', '↓', t('sanct.near'))}${b('right', '→', t('sanct.right'))}${b('turnL', '↺', t('sanct.turnL'))}${b('turnR', '↻', t('sanct.turnR'))}</div>
      <div class="sanct-ok"><button class="ghost" data-p="cancel">${esc(t('home.cancel'))}</button><button class="primary" data-p="confirm">${esc(t('sanct.confirm'))}</button></div>`;
    bar.querySelectorAll<HTMLButtonElement>('[data-p]').forEach((x) => (x.onclick = () => key(x.dataset.p!)));
    say();
  };
  const say = () => {
    const p = placing; if (!p) return; const w = bar.querySelector<HTMLElement>('#sanct-why')!, text = t(p.why ? 'sanct.no.' + p.why : 'sanct.ok');
    if (w.textContent !== text) w.textContent = text; bar.classList.toggle('bad', !!p.why); bar.querySelector<HTMLButtonElement>('[data-p=confirm]')!.disabled = !!p.why;
  };
  const put = (x: number, z: number) => {
    const p = placing; if (!p) return; const lim = SANCT.half - 0.3, o = others(p), pond = o.find((i) => i.k === 'pond');
    p.it.x = THREE.MathUtils.clamp(Math.round(x * 100) / 100, -lim, lim); p.it.z = THREE.MathUtils.clamp(Math.round(z * 100) / 100, -lim, lim);
    // a bridge brought close to the middle of the pond settles across it
    if (p.it.k === 'bridge' && pond && Math.hypot(p.it.x - pond.x, p.it.z - pond.z) < 0.9) { p.it.x = pond.x; p.it.z = pond.z; }
    p.why = judge(p); view.movePreview(p.it, !p.why); say();
  };
  const start = (k: SancKind, from: GardenItem | null = null) => {
    if (!editable()) return; stop(); view.settle(); select(null); h.runner.interrupt();
    if (!from && items().length >= MAX_ITEMS) { h.toast(t('sanct.full'), 5000); return; }
    const c = h.controls, ahead = { x: c.pos.x - SANCT.x + Math.sin(c.yaw) * 2.6, z: c.pos.z - SANCT.z + Math.cos(c.yaw) * 2.6 }, r2 = (v: number) => Math.round(v * 100) / 100;
    const first: GardenItem = from ? { ...from } : { k, x: THREE.MathUtils.clamp(ahead.x, -10, 10), z: THREE.MathUtils.clamp(ahead.z, -10, 10), r: 0, d: today() };
    const spot = from ? first : freeSpot(first, items()) ?? first; spot.x = r2(spot.x); spot.z = r2(spot.z); spot.r = Math.round(spot.r * 1000) / 1000;
    placing = { it: spot, from, kids: from?.k === 'pond' ? items().filter((i) => inPond(i, from)) : [], why: null, cam: { pitch: c.camPitch, dist: c.dist, first: c.firstPerson } };
    placing.why = judge(placing);
    if (!inside(c.pos.x, c.pos.z, 2)) go(); c.firstPerson = false; c.settle(); c.camPitch = Math.max(c.camPitch, 0.72); c.dist = Math.max(c.dist, 9); c.framed = false; // walking about does not end the arranging
    if (from) build();
    view.preview(spot, stage(spot), !placing.why); drawBar(); h.refresh();
  };
  /** leave the preview without changing anything */
  const stop = () => {
    const p = placing; if (!p) return; placing = null; dragging = null; view.preview(null); h.controls.firstPerson = p.cam.first; h.controls.settle(); h.controls.camPitch = p.cam.pitch; h.controls.dist = p.cam.dist; drawBar(); if (p.from) build(); h.refresh();
  };
  const confirm = () => {
    const p = placing; if (!p) return; p.why = judge(p); if (p.why) { say(); return; }
    const list = items(), it = { ...p.it }, kids = shifted(p), fresh = !p.from;
    if (p.from) { p.kids.forEach((k, i) => Object.assign(k, kids[i])); Object.assign(p.from, it); } else list.push(it);
    placing = null; dragging = null; view.preview(null); h.controls.firstPerson = p.cam.first; h.controls.settle(); h.controls.camPitch = p.cam.pitch; h.controls.dist = p.cam.dist; drawBar();
    if (fresh && !h.reduced()) { sprout = it; changed(); view.plant(it, stage(it), () => { sprout = null; build(); }); } else changed();
    if (fresh) { h.sound.plop(); h.toast((isPlant(it.k) ? '🌱 ' : '') + t(isPlant(it.k) ? 'sanct.planted' : 'sanct.placed', { thing: name(it.k) }), 4000); h.did('garden', it.k); }
    h.refresh();
  };
  const key = (k: string) => {
    const p = placing; if (!p) return;
    if (k === 'confirm') return confirm(); if (k === 'cancel') return stop();
    if (k === 'turnL' || k === 'turnR') { p.it.r = Math.round((((p.it.r + (k === 'turnL' ? 1 : -1) * (Math.PI / 12)) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) * 1000) / 1000; p.why = judge(p); view.preview(p.it, stage(p.it), !p.why); say(); return; }
    // the arrows follow the picture: "up" is away from the camera
    const a = h.controls.camYaw, step = 0.25, [f, s] = k === 'far' ? [1, 0] : k === 'near' ? [-1, 0] : k === 'left' ? [0, -1] : [0, 1];
    let dx = (-Math.sin(a) * f + Math.cos(a) * s) * step, dz = (-Math.cos(a) * f - Math.sin(a) * s) * step;
    const pond = p.it.k === 'bridge' && others(p).find((i) => i.k === 'pond'); if (pond && p.it.x === pond.x && p.it.z === pond.z) { dx *= 4; dz *= 4; } // let go of the pond again
    put(p.it.x + dx, p.it.z + dz);
  };

  // ---- fingers and the mouse
  const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(SANCT.level + 0.05)), at = new THREE.Vector3();
  const aim = (cx: number, cy: number) => { const r = h.renderer.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), h.camera); return ray.ray; };
  const ground = (cx: number, cy: number) => (aim(cx, cy).intersectPlane(floor, at) ? { x: at.x - SANCT.x, z: at.z - SANCT.z } : null);
  let dragging: { id: number; dx: number; dz: number } | null = null;
  // a finger that lands on the preview carries it; anywhere else it turns the view as always, and a tap brings the preview there
  addEventListener('pointerdown', (e) => {
    const p = placing; if (!p || e.target !== h.renderer.domElement || !e.isPrimary) return; const g = ground(e.clientX, e.clientY); if (!g) return;
    const tall = view.pickPreview(ray.ray); if (!tall && !footprint(p.it).some(([x, z, r]) => Math.hypot(x - g.x, z - g.z) < r + 0.35)) return;
    dragging = { id: e.pointerId, dx: p.it.x - g.x, dz: p.it.z - g.z }; e.stopImmediatePropagation();
  }, true);
  addEventListener('pointermove', (e) => { if (!dragging || e.pointerId !== dragging.id) return; e.stopImmediatePropagation(); const g = ground(e.clientX, e.clientY); if (g) put(g.x + dragging.dx, g.z + dragging.dz); }, true);
  for (const n of ['pointerup', 'pointercancel'] as const) addEventListener(n, (e) => { if (dragging && (e as PointerEvent).pointerId === dragging.id) { dragging = null; e.stopImmediatePropagation(); } }, true);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && placing) { stop(); e.stopImmediatePropagation(); } }, true);
  h.controls.onTap = (cx, cy) => {
    if (placing) { const g = ground(cx, cy); if (g) put(g.x, g.z); return true; }
    const c = h.controls.pos; if (!editable() || !view.group.visible || !inside(c.x, c.z, 3)) return false;
    const g = ground(cx, cy), hit = view.pick(aim(cx, cy), stage); if (!hit || !g) { select(null); return false; }
    select(hit); return SHAPES[hit.k].h > 0.09; // a path or stepping stones: the tap also walks there
  };

  // ---- a chosen thing: Move, Rotate, Remove
  let chosen: GardenItem | null = null;
  const select = (i: GardenItem | null) => {
    if (!i) { if (!chosen) return; chosen = null; view.mark(null); h.closeCard('sanct-item'); return; }
    chosen = i; view.mark(i); const n = age(i) + 1;
    h.closeCard('sanct-undo');
    h.card({
      id: 'sanct-item', now: true, icon: isPlant(i.k) ? '🌿' : ICON, title: name(i.k), text: isPlant(i.k) ? t('sanct.day', { n, stage: t('sanct.stage' + stage(i)) }) : t('sanct.since', { date: i.d }),
      onClose: () => { if (chosen === i) { chosen = null; view.mark(null); } },
      buttons: [{ id: 'move', label: t('sanct.move'), primary: true, run: () => start(i.k, i) }, { id: 'rotate', label: t('sanct.rotate'), run: () => rotate(i) }, { id: 'remove', label: t('sanct.remove'), run: () => remove(i) }],
    });
  };
  const rotate = (i: GardenItem) => {
    const rest = items().filter((x) => x !== i);
    for (let q = 1; q < 8; q++) { const r = Math.round(((i.r + (q * Math.PI) / 4) % (Math.PI * 2)) * 1000) / 1000; if (refusal({ ...i, r }, rest)) continue; i.r = r; changed(); h.did('garden', 'arrange'); select(i); return; }
    h.toast(t('sanct.noTurn'), 4000); select(i);
  };
  const remove = (i: GardenItem) => {
    const list = items(), gone = i.k === 'pond' ? [i, ...list.filter((x) => inPond(x, i))] : [i], before = list.slice();
    view.settle(); list.splice(0, list.length, ...list.filter((x) => !gone.includes(x))); changed(); h.refresh();
    h.card({ id: 'sanct-undo', now: true, title: t('sanct.removed', { thing: name(i.k) }), buttons: [{ id: 'undo', label: t('sanct.undo'), run: () => { if (items() !== list) return; list.splice(0, list.length, ...before); changed(); h.refresh(); } }, { id: 'ok', label: t('home.done'), primary: true }] });
  };

  // ---- watering: one record with the plot in the Field of Merit
  const water = () => {
    const plants = items().filter((i) => isPlant(i.k)); if (!plants.length) { h.toast(t('sanct.nothing'), 4000); return; }
    if (guest ? guest.o.watered?.() : own.w === today()) { h.toast(t('sanct.wateredToday'), 4000); return; }
    const c = h.controls.pos, face = plants.slice().sort((a, b) => Math.hypot(SANCT.x + a.x - c.x, SANCT.z + a.z - c.z) - Math.hypot(SANCT.x + b.x - c.x, SANCT.z + b.z - c.z))[0], where = guest; let next = 0.6;
    h.runner.start({
      // the same practice as at the plot, so it earns the same seal and counts for the same visit
      id: 'garden', title: t('sanct.watering'), pose: 'incense', duration: 5, face: [SANCT.x + face.x, SANCT.z + face.z], status: () => t('sanct.wateringHint'),
      onStart: () => view.water(4.8, time), onFrame: (_dt, el) => { if (el > next && el < 4.6) { next += 0.9; h.sound.plop(); } },
      onEnd: (done) => { if (!done || guest !== where) return; if (guest) guest.o.onWater?.(); else { own.w = today(); h.garden.tendToday(); save(); } view.wet(true); h.toast('💧 ' + t('sanct.watered'), 5000); },
    });
  };

  // ---- coming and going
  const go = () => { const tall = h.camera.aspect < 1, x = SANCT.x - (tall ? 2.4 : 4.6), z = SANCT.z + SANCT.gate; h.goTo(x, z, Math.PI / 2 - 0.12, { yaw: -Math.PI / 2 - 0.12, pitch: 0.34, dist: tall ? 8.5 : 6 }); };
  const showLayout = (l: GardenLayout | string | null, o: ShowOptions = {}) => {
    const next = l === null ? null : typeof l === 'string' ? unpack(l) : clean(l); if (l !== null && !next) return false;
    if (!next && !guest) return true;
    // an update of the same shared garden must not take the preview out of someone's hand
    const p = placing, same = !!(guest && next && guest.o.title === o.title && p && !p.from); if (!same) stop(); select(null); view.settle(); sprout = null;
    guest = next ? { layout: next, o } : null; dirty = true; if (same && placing) { placing.why = judge(placing); view.movePreview(placing.it, !placing.why); say(); }
    if (here) banner(); h.refresh(); return true;
  };
  const title = () => (guest ? guest.o.title ?? '' : `${t('sanct.mine')} · ${h.name()}`);
  const banner = () => { const b = h.$('zone-banner') as HTMLElement & { _t?: number }; b.textContent = title(); b.classList.add('show'); clearTimeout(b._t); b._t = window.setTimeout(() => b.classList.remove('show'), 3500); };
  const welcome = () => {
    if (guest) return; if (!known) { own = { ...begin(), w: own.w }; dirty = true; }
    if (own.hello) return; own.hello = true; save(); h.card({ id: 'sanct-hello', icon: ICON, title: t('sanct.hello'), text: t('sanct.helloText'), buttons: [{ id: 'ok', label: t('home.done'), primary: true }] });
  };

  let here = false, time = 0, tick = 0;
  return {
    id: 'garden',
    open: () => { showLayout(null); go(); },
    go, showLayout, inside,
    layout: () => copy(own), packed: () => pack(own), fresh: () => copy(begin()),
    addKeepsake: (k) => {
      if (!(KEEPSAKES as readonly string[]).includes(k) || own.items.some((i) => i.k === k) || own.items.length >= MAX_ITEMS + 2) return false;
      if (!known) own = { ...begin(), w: own.w };
      const spot = freeSpot({ k, x: -7, z: 0.4, r: 0, d: today() }, own.items); if (!spot) return false;
      spot.x = Math.round(spot.x * 100) / 100; spot.z = Math.round(spot.z * 100) / 100; own.items.push(spot); save(); if (!guest) dirty = true; h.toast('🎁 ' + t('sanct.gift', { thing: name(k) }), 6000); return true;
    },
    choose: (k) => { const i = editable() ? items().find((x) => x.k === k) : undefined; if (i) select(i); return !!i; },
    centre: () => ({ x: SANCT.x, z: SANCT.z }),
    restSpot: () => {
      const l = items(), by = l.find((i) => i.k === 'bench') ?? l.find((i) => i.k === 'pond') ?? { x: 0, z: 0 }, s = freeSpot({ k: 'pot', x: by.x - 1.7, z: by.z + 0.5, r: 0, d: today() }, l) ?? { x: -4.6, z: SANCT.gate };
      const to = l.find((i) => i.k === 'pond') ?? { x: 0, z: 0 }; return { x: SANCT.x + s.x, z: SANCT.z + s.z, yaw: Math.atan2(to.x - s.x, to.z - s.z) };
    },
    frame: (now, dt) => {
      time = now; const c = h.controls.pos, was = here, cam = h.camera.position, near = Math.hypot(cam.x - SANCT.x, cam.z - SANCT.z) < FAR || inside(c.x, c.z);
      here = inside(c.x, c.z);
      if (here !== was) { if (here) { welcome(); banner(); } else select(null); h.refresh(); }
      view.group.visible = near; if (!near) { if (placing) stop(); return; }
      if ((tick += dt) > 0.5) { tick = 0; if (builtDay !== today()) dirty = true; if (placing && !inside(c.x, c.z, 12)) stop(); }
      if (dirty && !view.busy()) build();
      view.frame(now, dt, h.world.night);
      const k = queue.shift(); if (k) { const url = portraits.take(k); document.querySelectorAll<HTMLImageElement>(`[data-pic="${k}"]`).forEach((i) => (i.src = url)); if (!queue.length) portraits.release(); }
    },
    actions: (z) => {
      if (here) {
        if (placing) return []; const l: HomeButton[] = [];
        if (editable()) { l.push(['plant', '🌱', t('sanct.plant')]); if (!guest || guest.o.onWater) l.push(['water', '💧', t('sanct.water')]); l.push(['decorate', '🏮', t('sanct.decorate')]); }
        if (h.feature('photo')) l.push(['photo', '📷', t('sanct.photo')]); return l;
      }
      return z?.id === 'garden' ? [['go', ICON, t('sanct.mine')]] : [];
    },
    places: () => [['go', ICON, t('sanct.mine')]],
    act: (k) => {
      if (k === 'go') { showLayout(null); go(); } else if (k === 'plant') catalogue('plant'); else if (k === 'decorate') catalogue('decor'); else if (k === 'water') water(); else if (k === 'photo') { select(null); h.photo('garden'); }
      else if (k.startsWith('place:')) start(k.slice(6) as SancKind); else if (k.startsWith('key:')) key(k.slice(4));
    },
    lang: () => { select(null); drawBar(); h.refresh(); },
    synced: (records) => {
      const k = store.get<Record<string, unknown>>(KEY, {}), r = records.includes('sanctuary') ? clean(k) : null; if (!r) { if (records.includes('garden')) view.wet(wet()); return; }
      select(null); own = { ...r, w: typeof k.w === 'string' ? k.w : undefined, hello: !!k.hello }; known = true; if (!guest) build();
    },
    info: () => ({ own: copy(own).items, watered: own.w ?? null, shown: copy({ v: 1, items: items() }).items, stages: items().map(stage), guest: guest ? { title: title(), editable: editable() } : null, here, visible: view.group.visible, busy: view.busy(),
      placing: placing ? { ...placing.it, why: placing.why, moving: !!placing.from } : null, preview: view.previewState(), chosen: chosen?.k ?? null, solids: solid.length, pictures: [...PLANTS, ...DECORATIONS, ...GROUNDS].filter((k) => portraits.have(k)).length }),
  };
}
