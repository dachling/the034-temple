import * as THREE from 'three';
import { L, t } from '../../engine/i18n';
import { native, share } from '../../platform';
import { PHOTO_WORDS } from '../../temples/the034/home/photo';
import { store } from './clock';
import type { Feature, HomeHost, PhotoCategory } from './host';
import { register } from './words';

// Task 12: the camera and the memory album. Pictures live in this browser's own database (IndexedDB) and are never sent.

register(PHOTO_WORDS);
export const CATS: PhotoCategory[] = ['first', 'garden', 'companion', 'family', 'landscape', 'ceremony'];
export interface Photo { id: string; cat: PhotoCategory; date: string; caption: string; place: string; blob: Blob }
const SHAPES = [4 / 3, 1, 3 / 4];
const SCENIC = new Set(['entrance', 'mainHall', 'pond', 'pagoda', 'bamboo', 'summit', 'waterfall', 'garden', 'lanterns']);
const CEREMONY = new Set(['bell', 'drum', 'lamps', 'incense', 'memorial']);

let db: Promise<IDBDatabase> | null = null;
const open = () => (db ??= new Promise((ok, bad) => {
  const r = indexedDB.open('t034-album', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' });
  r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; bad(r.error); };
}));
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await open();
  return new Promise((ok, bad) => { const x = d.transaction('photos', mode), r = fn(x.objectStore('photos')); x.oncomplete = () => ok(r.result); x.onerror = x.onabort = () => bad(x.error); });
}
const all = async () => ((await tx('readonly', (s) => s.getAll())) as Photo[]).sort((a, b) => (a.id < b.id ? 1 : -1));
const dataUrl = (b: Blob) => new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(b); });

export function photo(h: HomeHost): Feature {
  let on = false, shape = 0, cat: PhotoCategory = 'landscape', shot: { blob: Blob; url: string } | null = null, count = 0;
  let back: { yaw: number; camYaw: number; pitch: number; dist: number; first: boolean } | null = null, urls: string[] = [];
  const free = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; };
  const box = document.createElement('div'); box.id = 'photo'; box.hidden = true; box.setAttribute('role', 'dialog'); document.body.append(box);
  const name = (d: string) => `lingshan-${d}.jpg`;
  const save = (blob: Blob, file: string) => { if (native) { void share({ file: { name: file, blob } }); return; } const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
  const refresh = async () => { try { count = (await all()).length; } catch { count = 0; } };

  const start = async (c: PhotoCategory) => {
    if (on) return; h.closeModal(); h.closeCard(); await refresh();
    const k = h.controls; on = true; cat = count === 0 && c === 'landscape' ? 'first' : c;
    back = { yaw: k.yaw, camYaw: k.camYaw, pitch: k.camPitch, dist: k.dist, first: k.firstPerson };
    k.enabled = false; k.firstPerson = false; k.settle(); document.body.classList.add('photo-mode'); box.hidden = false; box.setAttribute('aria-label', t('ph.photo')); view();
  };
  const stop = () => {
    if (!on) return; on = false; box.hidden = true; box.innerHTML = ''; document.body.classList.remove('photo-mode'); h.controls.enabled = true;
    if (back) { h.controls.firstPerson = back.first; h.controls.settle(); h.controls.camYaw = back.camYaw; h.controls.camPitch = back.pitch; h.controls.dist = back.dist; }
    if (shot) { URL.revokeObjectURL(shot.url); shot = null; }
  };
  const view = () => {
    const b = (id: string, icon: string) => `<button data-c="${id}" aria-label="${h.esc(t('ph.' + id))}" title="${h.esc(t('ph.' + id))}">${icon}</button>`;
    box.innerHTML = `<div class="ph-frame"><i></i><i></i><i></i><i></i></div><p class="ph-hint">${h.esc(t('ph.hint'))}</p>
      <div class="ph-bar"><div class="ph-tools">${b('left', '⟲')}${b('right', '⟳')}${b('up', '↑')}${b('down', '↓')}${b('in', '＋')}${b('out', '－')}${b('face', '🙂')}${b('shape', '▭')}</div>
      <div class="ph-main"><button class="ghost" id="ph-close">${h.esc(t('home.close'))}</button><button class="ph-shot" id="ph-take" aria-label="${h.esc(t('ph.take'))}"></button><span></span></div></div>`;
    fit(); const k = h.controls;
    const move: Record<string, () => void> = {
      left: () => (k.camYaw += 0.2), right: () => (k.camYaw -= 0.2), up: () => (k.camPitch = Math.min(1.3, k.camPitch + 0.1)), down: () => (k.camPitch = Math.max(0.05, k.camPitch - 0.1)),
      in: () => (k.dist = Math.max(2.5, k.dist * 0.85)), out: () => (k.dist = Math.min(30, k.dist * 1.18)), face: () => (k.yaw = k.camYaw), shape: () => { shape = (shape + 1) % SHAPES.length; fit(); },
    };
    box.querySelectorAll<HTMLButtonElement>('[data-c]').forEach((e) => (e.onclick = () => move[e.dataset.c!]()));
    box.querySelector<HTMLButtonElement>('#ph-close')!.onclick = stop;
    const take = box.querySelector<HTMLButtonElement>('#ph-take')!; take.onclick = () => { void capture(); }; take.focus({ preventScroll: true });
  };
  /** the frame is as large as the space above the buttons allows */
  const fit = () => {
    const f = box.querySelector<HTMLElement>('.ph-frame'); if (!f) return;
    const w = innerWidth - 32, hh = innerHeight - 220, r = SHAPES[shape], fw = Math.min(w, hh * r); f.style.width = fw + 'px'; f.style.height = fw / r + 'px';
  };
  addEventListener('resize', fit);
  addEventListener('keydown', (e) => { if (on && e.key === 'Escape') { e.stopPropagation(); stop(); } });

  const capture = async () => {
    const f = box.querySelector('.ph-frame')!.getBoundingClientRect(), cv = h.renderer.domElement, c = cv.getBoundingClientRect(), sx = cv.width / c.width, sy = cv.height / c.height;
    // name labels and speech bubbles (drawn over everything) stay out of the picture
    const off: THREE.Object3D[] = []; h.world.scene.traverseVisible((o) => { const m = (o as THREE.Sprite).material; if ((o as THREE.Sprite).isSprite && m && !m.depthTest) off.push(o); });
    off.forEach((o) => (o.visible = false));
    h.renderer.render(h.world.scene, h.camera); // drawn and copied in the same step, before the browser clears the canvas
    const w = Math.min(1600, Math.round(f.width * sx)), out = document.createElement('canvas'); out.width = w; out.height = Math.round((w * f.height) / f.width);
    out.getContext('2d')!.drawImage(cv, (f.left - c.left) * sx, (f.top - c.top) * sy, f.width * sx, f.height * sy, 0, 0, out.width, out.height);
    off.forEach((o) => (o.visible = true));
    const blob = await new Promise<Blob | null>((ok) => out.toBlob(ok, 'image/jpeg', 0.88)); if (!blob || !on) return;
    h.sound.bowl(); shot = { blob, url: URL.createObjectURL(blob) }; preview(out.width, out.height);
  };
  const preview = (w: number, hh: number) => {
    const day = h.clock.day(), z = h.zone();
    box.innerHTML = `<div class="ph-preview"><h2>${h.esc(t('ph.preview'))}</h2><img src="${shot!.url}" width="${w}" height="${hh}" alt="${h.esc(t('ph.preview'))}">
      <label for="ph-cap">${h.esc(t('ph.caption'))}</label><input id="ph-cap" maxlength="80">
      <label for="ph-cat">${h.esc(t('ph.where'))}</label><select id="ph-cat">${CATS.map((c) => `<option value="${c}" ${c === cat ? 'selected' : ''}>${h.esc(t('ph.cat.' + c))}</option>`).join('')}</select>
      <div class="row gap wrap"><button class="primary" id="ph-save">${h.esc(t('ph.save'))}</button><button class="ghost" id="ph-down">${h.esc(t('ph.download'))}</button><button class="ghost" id="ph-no">${h.esc(t('ph.discard'))}</button></div><p class="tiny muted">${h.esc(t('ph.local'))}</p></div>`;
    box.querySelector<HTMLButtonElement>('#ph-save')!.onclick = async () => {
      const p: Photo = { id: `${new Date().toISOString()}-${Math.random().toString(36).slice(2, 6)}`, date: day, blob: shot!.blob, place: z ? L(z.name) : '',
        cat: box.querySelector<HTMLSelectElement>('#ph-cat')!.value as PhotoCategory, caption: box.querySelector<HTMLInputElement>('#ph-cap')!.value.trim() };
      try { await tx('readwrite', (s) => s.put(p)); count++; h.toast(t('ph.saved')); stop(); } catch { h.toast(t('home.full'), 7000); }
    };
    box.querySelector<HTMLButtonElement>('#ph-down')!.onclick = () => save(shot!.blob, name(day));
    box.querySelector<HTMLButtonElement>('#ph-no')!.onclick = () => { URL.revokeObjectURL(shot!.url); shot = null; view(); };
  };

  const album = async (sel: PhotoCategory | 'all' = 'all') => {
    let list: Photo[] = []; try { list = await all(); } catch { h.toast(t('home.full'), 7000); }
    count = list.length; free(); const seen = list.filter((p) => sel === 'all' || p.cat === sel);
    h.modal(`<h2>📷 ${h.esc(t('ph.album'))}</h2><div class="tabs">${(['all', ...CATS] as const).map((c) => `<button data-cat="${c}" class="${c === sel ? 'on' : ''}">${h.esc(t(c === 'all' ? 'ph.all' : 'ph.cat.' + c))} ${c === 'all' ? list.length : list.filter((p) => p.cat === c).length}</button>`).join('')}</div>
      ${seen.length ? `<div class="ph-grid">${seen.map((p) => { const u = URL.createObjectURL(p.blob); urls.push(u); return `<button data-p="${p.id}" aria-label="${h.esc(t('ph.pick') + ' ' + p.date + ' ' + p.caption)}"><img src="${u}" alt="" loading="lazy"><span>${h.esc(p.caption || p.place)}</span><small>${p.date}</small></button>`; }).join('')}</div>` : `<p class="muted">${h.esc(t('ph.empty'))}</p>`}
      <div class="row gap wrap"><button class="primary" id="ph-new">📷 ${h.esc(t('ph.photo'))}</button>${h.feature('journey') && list.length ? `<button class="ghost" id="ph-book">${h.esc(t('ph.book'))}</button>` : ''}</div><p class="tiny muted">${h.esc(t('ph.local'))}</p>`);
    const m = h.$('modal-body');
    m.querySelectorAll<HTMLButtonElement>('[data-cat]').forEach((b) => (b.onclick = () => { void album(b.dataset.cat as PhotoCategory | 'all'); }));
    m.querySelectorAll<HTMLButtonElement>('[data-p]').forEach((b) => (b.onclick = () => one(list.find((p) => p.id === b.dataset.p)!, sel)));
    m.querySelector<HTMLButtonElement>('#ph-new')!.onclick = () => { void start(sel === 'all' ? 'landscape' : sel); };
    m.querySelector<HTMLButtonElement>('#ph-book')?.addEventListener('click', () => h.feature('journey')?.act?.('book'));
  };
  const one = (p: Photo, sel: PhotoCategory | 'all', sure = false) => {
    free(); const u = URL.createObjectURL(p.blob); urls.push(u);
    h.modal(`<h2>${h.esc(p.caption || t('ph.cat.' + p.cat))}</h2><img class="ph-one" src="${u}" alt="${h.esc(p.caption || p.place)}"><p class="small muted">${p.date}${p.place ? ' · ' + h.esc(p.place) : ''} · ${h.esc(t('ph.cat.' + p.cat))}</p>
      ${sure ? `<p>${h.esc(t('ph.sure'))}</p>` : ''}<div class="row gap wrap"><button class="ghost" id="ph-back">${h.esc(t('home.back'))}</button><button class="ghost" id="ph-down">${h.esc(t('ph.download'))}</button><button class="${sure ? 'primary' : 'ghost'}" id="ph-del">${h.esc(t('ph.delete'))}</button></div>`);
    const m = h.$('modal-body');
    m.querySelector<HTMLButtonElement>('#ph-back')!.onclick = () => { if (sure) one(p, sel); else void album(sel); };
    m.querySelector<HTMLButtonElement>('#ph-down')!.onclick = () => save(p.blob, name(p.date));
    m.querySelector<HTMLButtonElement>('#ph-del')!.onclick = async () => { if (!sure) return one(p, sel, true); await tx('readwrite', (s) => s.delete(p.id)); void album(sel); };
  };
  void refresh();
  const catHere = (): PhotoCategory => { const z = h.zone()?.id ?? ''; return z === 'garden' ? 'garden' : CEREMONY.has(z) ? 'ceremony' : 'landscape'; };

  return {
    id: 'photo', open: () => { void album(); },
    more: () => [['take', '📷', t('ph.photo')], ['album', '🖼', t('ph.album')]],
    actions: (z) => (z && SCENIC.has(z.id) ? [['take', '📷', t('ph.photo')]] : []),
    act: (k) => { if (k === 'album') void album(); else if (k === 'take') void start(catHere()); else if (k.startsWith('photo:')) void start(k.slice(6) as PhotoCategory); },
    // in the last days of the year, once, and only for someone who has saved something
    entered: async () => {
      const d = h.clock.day(); if (!(d.slice(5) >= '12-26') || store.get<string>('t034.bookYear', '') === d.slice(0, 4)) return;
      await refresh(); if (!count || !h.feature('journey')) return;
      store.set('t034.bookYear', d.slice(0, 4));
      h.card({ id: 'book', icon: '📖', title: t('ph.bookOffer'), text: t('ph.bookText'), buttons: [{ id: 'make', label: t('ph.book'), primary: true, run: () => h.feature('journey')?.act?.('book') }, { id: 'no', label: t('home.notNow') }] });
    },
    photos: async () => Promise.all((await all()).map(async (p) => ({ id: p.id, cat: p.cat, date: p.date, caption: p.caption || p.place, src: await dataUrl(p.blob) }))),
    info: () => ({ on, shape, cat, count, preview: !!shot }),
  };
}
