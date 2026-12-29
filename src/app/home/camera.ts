import * as THREE from 'three';
import { t } from '../../engine/i18n';
import { VIEW_WORDS } from '../../temples/the034/home/camera';
import { FOV_MAX, FOV_MIN, SENS_MAX, SENS_MIN, VIEW_DEFAULTS, VIEW_MODES, chosenFov, fromSlider, screenShape, toSlider, type ViewMode } from '../../engine/view';
import type { Shot } from '../../engine/controls';
import { calmChanged, saveView, viewPrefs } from '../view-prefs';
import type { Feature, HomeHost } from './host';
import { register } from './words';

// The camera button and its panel, and the better angles for rituals. The camera itself is src/engine/controls.ts, the
// same for the website and the apps. The panel leaves the temple in sight, because every change shows at once.

register(VIEW_WORDS);
const ICON: Record<ViewMode, string> = { first: '👁', third: '🧍', wide: '🏯', bird: '🕊' };

/** how each practice is best seen; the place and what is faced there come from the practice itself */
const SHOTS: Record<string, Omit<Shot, 'at'>> = {
  bell: { side: 0.75, pitch: 0.06, up: 1.9, dist: 7 }, drum: { side: 0.75, pitch: 0.08, up: 1.8, dist: 6.2 },
  koi: { side: 0.75, pitch: 0.5, up: 0.6, dist: 4.6 }, tea: { side: 0.95, pitch: 0.34, up: 0.9, dist: 3.2 }, meal: { side: 0.95, pitch: 0.34, up: 0.9, dist: 3.4 },
  incense: { side: 0.8, pitch: 0.2, up: 1.2, dist: 4 }, candle: { side: 0.55, pitch: 0.12, up: 1.4, dist: 5 }, kneel: { side: 0.5, pitch: 0.12, up: 1.4, dist: 5 }, prostrate: { side: 0.5, pitch: 0.12, up: 1.4, dist: 5 }, bow: { side: 0.5, pitch: 0.12, up: 1.4, dist: 5 }, offer: { side: 0.6, pitch: 0.16, up: 1.4, dist: 4.6 },
  garden: { side: 0.85, pitch: 0.4, up: 0.6, dist: 3.6 }, gardenOffer: { side: 0.85, pitch: 0.34, up: 0.8, dist: 3.8 },
};

export function camera(h: HomeHost): Feature {
  const k = h.controls, e = h.esc, panel = document.createElement('section'), ground = document.createElement('button');
  panel.id = 'view-panel'; panel.className = 'view-panel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 'v-title');
  ground.id = 'btn-ground'; ground.className = 'btn-ground'; ground.hidden = true; h.$('hud').append(panel, ground);
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('.btn-view')];
  let saving = 0; const save = () => { clearTimeout(saving); saving = window.setTimeout(saveView, 300); };
  const shape = () => screenShape(innerWidth, innerHeight);

  const slider = (id: string, key: string, from: string, to: string, v: number) => `<div class="v-row"><label for="${id}">${e(t(key))}</label><div class="v-slide"><span>${e(t(from))}</span><input type="range" id="${id}" min="0" max="1" step="0.01" value="${v.toFixed(3)}"><span>${e(t(to))}</span></div></div>`;
  const tick = (id: string, key: string, on: boolean) => `<label class="v-tick"><input type="checkbox" id="${id}"${on ? ' checked' : ''}> ${e(t(key))}</label>`;
  const fovAt = () => (chosenFov(viewPrefs, shape()) - FOV_MIN) / (FOV_MAX - FOV_MIN), sensAt = () => Math.log(viewPrefs.sens / SENS_MIN) / Math.log(SENS_MAX / SENS_MIN);
  const input = (id: string) => panel.querySelector<HTMLInputElement>('#' + id)!;
  /** the panel follows what the wheel, the fingers and the keyboard do */
  const show = () => {
    ground.hidden = k.mode !== 'bird'; ground.textContent = '↩ ' + t('cam.back'); for (const b of buttons) { b.title = t('cam.title'); b.setAttribute('aria-label', t('cam.title')); b.setAttribute('aria-expanded', String(!panel.hidden)); }
    if (panel.hidden || !panel.firstChild) return;
    panel.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === k.mode)));
    const d = input('v-dist'); d.disabled = k.mode === 'first'; if (document.activeElement !== d || k.mode === 'first') d.value = toSlider(k.mode, k.mode === 'first' ? 1 : viewPrefs[k.mode]).toFixed(3);
  };
  const draw = () => {
    panel.innerHTML = `<h2 id="v-title">🎥 ${e(t('cam.title'))}</h2><div class="v-modes" role="group" aria-label="${e(t('cam.mode'))}">${VIEW_MODES.map((m) => `<button data-view="${m}" aria-pressed="false"><span aria-hidden="true">${ICON[m]}</span> ${e(t('cam.' + m))}</button>`).join('')}</div>
      ${slider('v-dist', 'cam.dist', 'cam.near', 'cam.far', 0.5)}${slider('v-fov', 'cam.fov', 'cam.narrow', 'cam.broad', fovAt())}${slider('v-sens', 'cam.sens', 'cam.slow', 'cam.fast', sensAt())}
      <div class="v-ticks">${tick('v-smooth', 'cam.smooth', viewPrefs.smooth)}${tick('v-calm', 'cam.calm', viewPrefs.calm)}${tick('v-shots', 'cam.shots', viewPrefs.shots)}</div>
      <div class="row gap wrap"><button class="ghost" id="v-clean">🏞 ${e(t('view.hide'))}</button><button class="ghost" id="v-reset">${e(t('cam.reset'))}</button><button class="primary" id="v-close">${e(t('cam.close'))}</button></div>`;
    panel.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) => (b.onclick = () => choose(b.dataset.view as ViewMode)));
    input('v-dist').oninput = (x) => k.setDistance(fromSlider(k.mode, Number((x.target as HTMLInputElement).value)));
    input('v-fov').oninput = (x) => { viewPrefs.fov[shape()] = Math.round(FOV_MIN + Number((x.target as HTMLInputElement).value) * (FOV_MAX - FOV_MIN)); k.fit(); save(); };
    input('v-sens').oninput = (x) => { viewPrefs.sens = SENS_MIN * (SENS_MAX / SENS_MIN) ** Number((x.target as HTMLInputElement).value); save(); };
    input('v-smooth').onchange = (x) => { viewPrefs.smooth = (x.target as HTMLInputElement).checked; save(); };
    input('v-calm').onchange = (x) => { viewPrefs.calm = (x.target as HTMLInputElement).checked; calmChanged(); save(); };
    input('v-shots').onchange = (x) => { viewPrefs.shots = (x.target as HTMLInputElement).checked; save(); };
    h.$('v-clean').onclick = () => { close(); h.feature('phone')?.act?.('bare'); };
    h.$('v-reset').onclick = () => { const calm = viewPrefs.calm; Object.assign(viewPrefs, VIEW_DEFAULTS, { fov: {} }); if (calm) calmChanged(); k.camYaw = k.yaw + Math.PI + Math.round((k.camYaw - k.yaw - Math.PI) / (Math.PI * 2)) * Math.PI * 2; k.setMode('wide'); k.fit(); save(); draw(); };
    h.$('v-close').onclick = () => { close(); buttons.find((b) => b.getClientRects().length)?.focus({ preventScroll: true }); };
    show();
  };
  const choose = (m: ViewMode) => { k.setMode(m); save(); show(); };
  const open = () => { h.closeModal(); panel.hidden = false; draw(); document.body.classList.add('view-open'); panel.querySelector<HTMLButtonElement>(`[data-view="${k.mode}"]`)?.focus({ preventScroll: true }); };
  const close = () => { if (panel.hidden) return; panel.hidden = true; document.body.classList.remove('view-open'); show(); };
  for (const b of buttons) b.onclick = () => (panel.hidden ? open() : close());
  ground.onclick = () => choose('wide');
  addEventListener('keydown', (x) => { if (x.key === 'Escape') close(); });
  k.onView = () => { save(); show(); };
  // the outer controls must not turn the camera or walk the visitor
  panel.addEventListener('pointerdown', (x) => x.stopPropagation());

  // ---- rituals from their best side, then back to the visitor's own view
  let last: unknown = null, mine = false, friend = h.companion.s.cid, until = 0;
  const rituals = (now: number) => {
    const s = h.runner.state === 'running' ? h.runner.spec : null;
    if (s !== last) {
      const was = mine; mine = false; last = s; const how = s && SHOTS[s.id], at = s?.face ?? h.zone()?.face;
      // a practice that has already set its own view (goTo with a frame), or one far from what it faces, is left alone
      if (s && how && at && viewPrefs.shots && (!k.framed || was) && Math.hypot(at[0] - k.pos.x, at[1] - k.pos.z) < 14) { k.shot({ at, ...how }); mine = true; } else if (was) k.release();
    }
    // a new companion: the two of them together for a moment
    if (h.companion.s.cid !== friend) { friend = h.companion.s.cid; until = friend ? now + 12 : 0; }
    if (until && now < until && viewPrefs.shots && !k.framed && !h.runner.spec) { const p = h.companion.where(); if (p && Math.hypot(p.x - k.pos.x, p.z - k.pos.z) < 3.5) { k.shot({ at: [p.x, p.z], side: 1.2, pitch: 0.3, up: 0.7, dist: 3 }); until = -(now + 5); } }
    if (until < 0 && now > -until) { until = 0; if (!h.runner.spec) k.release(); }
  };

  // coming in under a roof from the bird's-eye view: a soft blink, not a plunge through the tiles
  const veil = document.createElement('div'); veil.className = 'view-veil'; veil.setAttribute('aria-hidden', 'true'); document.body.append(veil);
  k.onCut = () => { veil.classList.remove('on'); void veil.offsetWidth; veil.classList.add('on'); };

  k.calm = h.reduced; show();
  return {
    id: 'camera', open, act: open,
    more: () => [['open', '🎥', t('cam.title')]],
    frame: (now) => rituals(now),
    lang: () => { if (!panel.hidden) draw(); show(); },
    info: () => ({ open: !panel.hidden, mode: k.mode, dist: +k.dist.toFixed(2), arm: +h.camera.position.distanceTo(new THREE.Vector3(k.pos.x + k.focus.x, k.pos.y + k.focus.y, k.pos.z + k.focus.z)).toFixed(2), fov: h.camera.fov, framed: k.framed, shot: mine, prefs: { ...viewPrefs }, solids: h.world.solids.info() }),
  };
}
