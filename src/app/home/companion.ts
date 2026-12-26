import { t } from '../../engine/i18n';
import type { ZoneDef } from '../../engine/types';
import { PAL_WORDS } from '../../temples/the034/home/companion';
import { store } from './clock';
import type { Feature, HomeHost } from './host';
import { register } from './words';

// Task 3 · the animal companion as a feature of the spiritual home. The animal itself is src/app/companion.ts (what is
// kept, adoption, patting, playing, feeding) and src/engine/pal-brain.ts (how it behaves); this file adds the small menu
// shown when the visitor stands near it, "Visit My Companion", and its welcome in the personal garden.

register(PAL_WORDS);
const MENU = 't034.palmenu';
/** what the garden feature may offer; any of it can be missing */
type GardenLike = Feature & { inside?: (x: number, z: number) => boolean; restSpot?: () => unknown };

export function companion(h: HomeHost): Feature {
  const c = h.companion;
  c.onCare = () => h.did('companion');
  c.canPhoto = () => !!h.feature('photo'); c.onPhoto = () => h.photo('companion');
  const bar = document.createElement('div');
  bar.id = 'pal-bar'; bar.className = 'pal-bar'; bar.hidden = true; bar.setAttribute('role', 'group');
  document.getElementById('hud')!.append(bar);
  let open = store.get<number>(MENU, 1) !== 0, drawn = '', shown = 0, still = 0, garden = false, near = false;

  const draw = () => {
    const name = c.name(), staying = c.staying(), key = [name, staying, open, t('pal.pet')].join('|');
    if (key === drawn) return; drawn = key;
    const e = h.esc, b = (k: string, i: string, pressed?: boolean) => `<button class="act" data-p="${k}"${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}><span class="ico" aria-hidden="true">${i}</span>${e(t('pal.' + k))}</button>`;
    bar.dataset.open = open ? '1' : '0'; bar.setAttribute('aria-label', t('pal.menu', { name }));
    bar.innerHTML = `<button class="pal-head" aria-expanded="${open}"><span aria-hidden="true">${c.face()}</span><bdi>${e(name)}</bdi><span aria-hidden="true">${open ? '▾' : '▴'}</span></button>
      <div class="pal-btns">${b('pet', '🤲')}${b('play', c.toyIcon())}${b('feed', '🥣')}${b('follow', '🐾', !staying)}${b('stay', '✋', staying)}</div>`;
    bar.querySelector<HTMLButtonElement>('.pal-head')!.onclick = () => { open = !open; store.set(MENU, open ? 1 : 0); draw(); };
    bar.querySelectorAll<HTMLButtonElement>('[data-p]').forEach((el) => (el.onclick = () => act(el.dataset.p!)));
  };
  const act = (k: string) => {
    if (k === 'pet') c.pat(); else if (k === 'play') c.play(); else if (k === 'feed') c.feed();
    else if (k === 'follow') c.follow(); else if (k === 'stay') c.stay(); else if (k === 'open') visit(); else if (k === 'panel') c.openPanel();
  };

  /** go to it (or call it over) and look at each other */
  const visit = () => {
    if (!c.s.cid) { c.openPanel(); return; }
    h.closeModal(); h.runner.interrupt();
    const pal = c.where(), me = h.controls.pos;
    if (pal && c.staying() && Math.hypot(pal.x - me.x, pal.z - me.z) > 2.2) {
      const [x, z] = c.spotBy(pal, 1.2); h.goTo(x, z, Math.atan2(pal.x - x, pal.z - z), { yaw: Math.atan2(pal.x - x, pal.z - z) + Math.PI, pitch: 0.3, dist: 4 });
    } else { h.controls.camYaw = h.controls.yaw + Math.PI; h.controls.camPitch = 0.3; h.controls.dist = Math.min(h.controls.dist, 4.4); }
    c.greet(true); h.refresh();
  };

  const inGarden = () => {
    const g = h.feature('garden') as GardenLike | undefined; if (!g?.inside) return null;
    const p = h.controls.pos; try { if (!g.inside(p.x, p.z)) return null; } catch { return null; }
    let r: unknown = null; try { r = g.restSpot?.(); } catch { /* the garden has no resting place yet */ }
    const at = Array.isArray(r) ? { x: +r[0], z: +r[1] } : r && typeof r === 'object' ? { x: +(r as { x: number }).x, z: +(r as { z: number }).z } : null;
    return { rest: at && Number.isFinite(at.x) && Number.isFinite(at.z) ? at : null };
  };

  return {
    id: 'companion', open: visit, act,
    more: () => (c.s.cid ? [['open', c.face(), t('pal.visit', { name: c.name() })]] : [['panel', '🐾', t('pal.meet')]]),
    frame: (_now, dt) => {
      still = h.controls.moving() ? 0 : still + dt;
      if ((shown -= dt) > 0) return; shown = 0.2;
      const g = c.s.cid ? inGarden() : null;
      if (!!g !== garden && g && !c.staying()) h.toast(c.face() + ' ' + t('pal.gardenHello', { name: c.name() }));
      garden = !!g; c.garden(g);
      const pal = c.where(), me = h.controls.pos;
      near = !!pal && Math.hypot(pal.x - me.x, pal.z - me.z) < (near ? 3 : 2.4);
      const show = near && still > 0.5 && !h.runner.spec && !document.querySelector('.modal:not([hidden]), dialog[open]');
      if (show) draw(); if (bar.hidden === show) bar.hidden = !show;
    },
    zone: (_z: ZoneDef | null) => undefined,
    lang: () => { drawn = ''; if (!bar.hidden) draw(); },
    info: () => ({ menu: !bar.hidden, open, near, garden }),
  };
}
