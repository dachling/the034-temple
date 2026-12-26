import { DEDICATIONS, GARDEN_DAYS, PLANT_ORDER } from '../../temples/the034/garden';
import { myDate, ymdKey } from '../../engine/lunar';
import { TAU, clamp, ease, el, glow, line, oval, parts, play, rect, shape, store, t, type G, type Scene } from '../kit';

// The visitor's plot in the Field of Merit: the very record the 3D temple keeps (t034.garden, src/app/garden.ts) and
// its rules: one watering a day by the Malaysian date, one stage a day, an offering a day once it flourishes, and
// plants never wither. What is planted here is found growing in the 3D garden, and the other way round.
const KEY = 't034.garden', W = 640, H = 360, BX = 320, BY = 268;
type Kind = (typeof PLANT_ORDER)[number];
type Ded = (typeof DEDICATIONS)[number];
interface Plot { kind: Kind | null; ded: Ded; days: string[]; offered: number; lastOffer: string | null; planted: string | null }
const today = () => ymdKey(myDate());
function load(): Plot {
  const p = store.get<Partial<Plot> | null>(KEY, null) ?? {};
  const kind = PLANT_ORDER.includes(p.kind as Kind) ? p.kind! : null;
  return {
    kind, ded: DEDICATIONS.includes(p.ded as Ded) ? p.ded! : 'all',
    days: kind && Array.isArray(p.days) ? p.days.filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-60) : [],
    offered: Number.isFinite(p.offered) ? Math.max(0, Math.floor(p.offered!)) : 0,
    lastOffer: typeof p.lastOffer === 'string' ? p.lastOffer : null, planted: kind && typeof p.planted === 'string' ? p.planted : null,
  };
}
const stageOf = (s: Plot) => (s.kind ? Math.min(GARDEN_DAYS, new Set(s.days).size) : 0);

export function garden(box: HTMLElement) {
  const { canvas, q, tell, finish } = parts(box);
  const ui = q('.controls');
  let s = load(), grown = stageOf(s); // grown follows the stage smoothly
  let act: '' | 'water' | 'offer' = '', p = 0, sure = false;
  const name = () => t('garden.kind.' + s.kind);

  const scene: Scene = {
    w: W, h: H, idle: true, busy: () => !!act || Math.abs(grown - stageOf(s)) > 0.001,
    step(dt) {
      const d = stageOf(s) - grown; grown = Math.abs(d) < dt * 0.6 ? stageOf(s) : grown + Math.sign(d) * dt * 0.6;
      if (!act) return;
      p += dt / (act === 'water' ? 3.4 : 4);
      if (p < 1) return;
      const what = act; act = ''; p = 0;
      s = load(); // another tab may have changed it meanwhile
      if (!s.kind) { render(); return; }
      if (what === 'water') {
        if (!s.days.includes(today())) s.days.push(today());
        const ok = store.set(KEY, s), st = stageOf(s);
        render(true);
        if (!ok) { tell(t('home.full')); return; }
        finish('garden', st >= GARDEN_DAYS && s.days.length === GARDEN_DAYS ? '🌸 ' + t('garden.bloom', { plant: name() }) : '🌱 ' + t('garden.grew', { plant: name(), stage: t('garden.stage' + st) }));
      } else {
        s.offered++; s.lastOffer = today(); const ok = store.set(KEY, s);
        render(true);
        if (ok) finish('gardenOffer', '🙏 ' + t('garden.doneOffer', { plant: name(), who: t('garden.ded.' + s.ded) })); else tell(t('home.full'));
      }
    },
    draw(g, time) {
      const sky = g.createLinearGradient(0, 0, 0, 230); sky.addColorStop(0, '#cfe6ee'); sky.addColorStop(1, '#f6efd9'); rect(g, 0, 0, W, H, sky);
      shape(g, 'M0 200C90 130 170 150 250 190S430 130 520 170 640 160 640 160V230H0z', '#b9cfae'); rect(g, 0, 214, W, 146, '#a8bd84');
      for (let i = 0; i < 13; i++) { rect(g, 12 + i * 52, 176, 9, 54, '#c9a874'); shape(g, `M${11 + i * 52} 177h11l-5.5-9z`, '#c9a874'); } rect(g, 0, 190, W, 6, '#b8935c'); rect(g, 0, 212, W, 6, '#b8935c');
      oval(g, BX, BY + 44, 214, 34, 'rgba(40,50,20,.22)'); g.fillStyle = '#9a8f7c'; g.beginPath(); g.roundRect(122, 254, 396, 72, 22); g.fill();
      const wet = act === 'water' ? ease((p - 0.25) / 0.5) : s.days.includes(today()) ? 1 : 0;
      g.fillStyle = `rgb(${122 - wet * 42},${84 - wet * 30},${54 - wet * 18})`; g.beginPath(); g.roundRect(134, 260, 372, 56, 16); g.fill();
      for (let i = 0; i < 26; i++) oval(g, 150 + (i * 53) % 342, 270 + (i * 29) % 40, 4, 2, 'rgba(40,20,8,.22)');
      const off = act === 'offer' ? Math.sin(clamp(p) * Math.PI) : 0;
      if (off) { glow(g, BX, 150, 210, '255,214,120', 0.75 * off); }
      if (s.kind) { g.save(); g.translate(BX, BY + 6 - off * 16); plant(g, s.kind, grown, Math.sin(time * 1.1) * 0.02); g.restore(); }
      else for (let i = 0; i < 3; i++) oval(g, BX - 40 + i * 40, BY + 12, 13, 5, '#5e3d25');
      if (off) for (let i = 0; i < 16; i++) { const f = (p * 1.6 + i / 16) % 1; g.globalAlpha = off * (1 - f); oval(g, BX + Math.sin(i * 2.4 + p * 5) * (40 + f * 120), 220 - f * 200, 6, 3.4, i % 2 ? '#ffd98a' : '#f6b3c6', i + p * 6); g.globalAlpha = 1; }
      if (act === 'water') can(g, ease(p / 0.2) * ease((1 - p) / 0.15), p, time);
    },
  };
  const film = play(canvas, scene);
  const button = (label: string, cls: string, go: () => void) => el('button', { type: 'button', className: cls, textContent: label, onclick: go });

  function render(focus = false) {
    canvas.dataset.kind = s.kind ?? ''; canvas.dataset.stage = String(stageOf(s));
    sure = false; ui.replaceChildren();
    if (!s.kind) {
      const id = 'g2-choose';
      const list = el('div', { className: 'kinds' }, ...PLANT_ORDER.map((k, i) => el('label', {}, el('input', { type: 'radio', name: 'g2-kind', value: k, checked: !i }), el('span', {}, el('b', { textContent: t('garden.kind.' + k) }), el('span', { className: 'muted small', textContent: t('garden.mean.' + k) })))));
      list.setAttribute('role', 'radiogroup'); list.setAttribute('aria-labelledby', id);
      const ded = el('select', { id: 'g2-ded' }, ...DEDICATIONS.map((d) => el('option', { value: d, textContent: t('garden.ded.' + d) })));
      ui.append(el('p', { id, className: 'lab', textContent: t('garden.choose') }), list, el('label', { className: 'lab', htmlFor: 'g2-ded', textContent: t('garden.dedicate') }), ded,
        el('p', {}, button('🌱 ' + t('garden.plant'), 'btn', () => {
          const kind = ui.querySelector<HTMLInputElement>('input:checked')!.value as Kind;
          s = { kind, ded: ded.value as Ded, days: [], offered: s.offered, lastOffer: null, planted: today() };
          grown = -0.6; const ok = store.set(KEY, s); render(true); film.kick();
          tell(ok ? `${name()}: ${t('garden.stage0')}` : t('home.full'));
        })));
    } else {
      const st = stageOf(s), watered = s.days.includes(today()), offered = s.lastOffer === today();
      const bar = el('div', { className: 'bar' }, el('i')); (bar.firstChild as HTMLElement).style.width = (st / GARDEN_DAYS) * 100 + '%'; bar.setAttribute('aria-hidden', 'true');
      const row = el('div', { className: 'row' });
      if (watered) row.append(el('p', { className: 'small', textContent: t('garden.watered') })); else row.append(button('💧 ' + t('garden.water'), 'btn', () => begin('water')));
      if (st >= GARDEN_DAYS) row.append(offered ? el('p', { className: 'small', textContent: t('garden.offeredToday') }) : button('🙏 ' + t('garden.offer'), 'btn', () => begin('offer')));
      const re = button(t('garden.replant'), 'btn ghost', () => {
        if (act) return;
        if (!sure) { sure = true; re.textContent = t('garden.replantSure'); tell(t('garden.replantSure')); return; }
        s = { kind: null, ded: 'all', days: [], offered: s.offered, lastOffer: null, planted: null }; grown = 0; store.set(KEY, s); q('.result').hidden = true; render(true); film.kick();
      });
      row.append(re);
      ui.append(el('p', { className: 'state', tabIndex: -1 }, el('b', { textContent: name() }), ' · ' + t('garden.stage' + st)), el('p', { className: 'small', textContent: t('garden.progress', { n: st, total: GARDEN_DAYS }) }), bar,
        el('p', { className: 'small', textContent: t('garden.dedication', { who: t('garden.ded.' + s.ded) }) }), row);
    }
    if (s.offered) ui.append(el('p', { className: 'small', textContent: t('garden.offered', { n: s.offered }) }));
    // the pressed button may be gone: keep the keyboard where the visitor was
    if (focus) ['.row .btn:not(.ghost)', '.state', 'input:checked'].map((x) => ui.querySelector<HTMLElement>(x)).find(Boolean)?.focus({ preventScroll: true });
  }
  function begin(what: 'water' | 'offer') {
    if (act) return;
    act = what; p = 0; tell(t(what === 'water' ? 'garden.waterHint' : 'garden.offerHint')); film.kick();
  }
  // the 3D temple in another tab tends the same plot
  addEventListener('storage', (e) => { if (e.key === KEY && !act) { s = load(); render(); film.kick(); } });
  render();
}

// ------------------------------------------------------------------ drawing
const GREEN = '#4f8a45', DARK = '#3b6b38';
function blade(g: G, x: number, y: number, len: number, w: number, a: number, c = GREEN) {
  if (len <= 1) return;
  g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -w, len, 0); g.quadraticCurveTo(len * 0.5, w, 0, 0); g.fillStyle = c; g.fill(); g.restore();
}
function flower(g: G, x: number, y: number, r: number, n: number, w: number, c: string, c2: string, eye: string) {
  if (r <= 0.5) return;
  for (const [k, col, off] of [[1, c, 0], [0.66, c2, 0.5]] as const) for (let i = 0; i < n; i++) { const a = ((i + off) * TAU) / n; oval(g, x + Math.cos(a) * r * k * 0.55, y + Math.sin(a) * r * k * 0.55, r * k * 0.52, r * w * k, col, a); }
  oval(g, x, y, r * 0.2, r * 0.2, eye);
}
/** v: 0 seed, 1 sprout, 2 growing, 3 budding, 4 flourishing (and everything between) */
function plant(g: G, kind: Kind, v: number, sway: number) {
  oval(g, 0, 4, 34, 9, '#5e3d25'); if (v < 0.9) oval(g, 0, -2 - v * 3, 5, 6, '#a97b45');
  if (v <= 0) return;
  g.rotate(sway);
  const up = clamp(v / 3), leaf = clamp(v / 2.4), bud = clamp(v - 2), open = clamp(v - 3);
  const top = -22 - up * 118;
  if (kind === 'bodhi' || kind === 'plum') {
    const c = kind === 'plum' ? '#5f4334' : '#7b5a3c';
    line(g, [0, 4, kind === 'plum' ? -9 * up : 2, top * 0.5, kind === 'plum' ? 8 * up : 0, top], c, 4 + up * 7);
    const tips: [number, number][] = [];
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, y = top * (0.42 + i * 0.1), l = up * (72 - i * 6); const x2 = s * l, y2 = y - l * 0.55; line(g, [0, y, x2 * 0.6, y - l * 0.18, x2, y2], c, 2 + up * 2.5); tips.push([x2, y2], [x2 * 0.6, y - l * 0.18], [x2 * 0.8, y - l * 0.4]); }
    tips.push([8 * up, top]);
    tips.forEach(([x, y], i) => {
      if (kind === 'bodhi') { for (let j = 0; j < 3; j++) { const r = 11 * leaf * (0.7 + 0.5 * clamp(v - 1.5)); g.save(); g.translate(x, y); g.rotate(j * 2.1 + i); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-r, -r * 0.6, -r * 0.9, -r * 1.7, 0, -r * 1.5); g.bezierCurveTo(r * 0.9, -r * 1.7, r, -r * 0.6, 0, 0); g.lineTo(0, r * 0.6); g.fillStyle = (i + j) % 2 ? '#5b9a4c' : '#79b45f'; g.fill(); g.restore(); } if (open) oval(g, x + 4, y + 6, 4 * open, 4 * open, '#e0a94a'); }
      else { if (v < 2.4) blade(g, x, y, 16 * leaf, 5, i, '#7fae62'); if (bud) flower(g, x, y, 5 * bud + 10 * open, 5, 0.42, '#f3a6bb', '#fbd9e2', '#d9a13a'); }
    });
    return;
  }
  if (kind === 'lotus') {
    for (const [x, h, r] of [[-86, 0.42, 36], [82, 0.5, 34], [-40, 0.24, 26], [44, 0.2, 24]]) { const y = top * h * 1.2 * leaf; g.strokeStyle = GREEN; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 2); g.quadraticCurveTo(x * 0.4 * leaf, y * 0.3, x * leaf, y); g.stroke(); oval(g, x * leaf, y, r * leaf, r * 0.42 * leaf, DARK); oval(g, x * leaf, y - 2, r * 0.86 * leaf, r * 0.32 * leaf, '#69a55b'); }
  } else for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; const strap = kind === 'orchid'; blade(g, 0, strap ? 0 : top * (0.12 + i * 0.09), (strap ? 96 - i * 7 : 52 - i * 3) * leaf, strap ? 9 : 15, s > 0 ? -0.45 - i * 0.06 : Math.PI + 0.45 + i * 0.06, i % 3 ? GREEN : '#69a55b'); }
  const heads: [number, number, number][] = kind === 'orchid' ? [[34, top + 4, 1], [58, top + 26, 0.85], [6, top - 6, 0.8], [74, top + 52, 0.7]] : kind === 'chrysanthemum' ? [[0, top, 1], [-44, top + 38, 0.75], [44, top + 34, 0.75]] : [[0, top, 1]];
  if (v > 0.6) heads.forEach(([x, y], i) => { if (i && !bud) return; const k = i ? bud : 1; g.strokeStyle = GREEN; g.lineWidth = 5 - (i ? 2 : 0); g.beginPath(); g.moveTo(0, i ? top * 0.45 : 2); g.quadraticCurveTo(x * 0.1, (y + top * 0.4) / 2, x * k, y); g.stroke(); });
  if (!bud) { blade(g, 0, top, 24, 9, -0.8, '#7fb866'); blade(g, 0, top, 24, 9, Math.PI + 0.8, '#7fb866'); return; }
  for (const [x, y, k] of heads) {
    const r = k * bud;
    if (kind === 'lotus') {
      for (let i = -3; i <= 3; i++) { const a = -Math.PI / 2 + i * (0.1 + 0.3 * open); blade(g, x, y + 8, 56 * r, 11 + 9 * open, a, i % 2 ? '#f7c3d3' : '#ee9ab7'); }
      for (let i = -2; i <= 2; i++) blade(g, x, y + 10, 42 * r, 9 + 6 * open, -Math.PI / 2 + i * (0.08 + 0.3 * open), '#fbdde6'); if (open) oval(g, x, y - 8, 13 * open, 6 * open, '#f2c94c');
    } else if (kind === 'chrysanthemum') { oval(g, x, y, 10 * r, 11 * r, '#8fae4a'); flower(g, x, y, (10 + 24 * open) * r, 18, 0.12, '#eeb02c', '#f9d668', '#c9852a'); }
    else if (kind === 'orchid') { oval(g, x, y, 6 * r, 9 * r, '#b58ad0'); flower(g, x, y, 24 * open * r, 5, 0.34, '#b07ccf', '#dcc0ec', '#f2d15c'); }
    else { oval(g, x, y, 15 * r, 16 * r, '#c23f76'); flower(g, x, y, 46 * open * r, 9, 0.34, '#cf4a83', '#e985ad', '#f6d15e'); if (open > 0.3) flower(g, x, y, 22 * open, 7, 0.4, '#f3a9c6', '#f9d0de', '#f6d15e'); }
  }
}
function can(g: G, a: number, p: number, time: number) {
  const x = 470 - a * 34, y = 128 - a * 26, tilt = -0.62 * a;
  if (a > 0.9) for (let i = 0; i < 34; i++) { const f = (time * 1.7 + i / 34) % 1, sx = x - 84, sy = y + 44; oval(g, sx - 60 * f - (i % 7) * 7 * f + Math.sin(i) * 3, sy + f * f * 130 + (i % 3) * 3, 2.2, 4.2, 'rgba(120,180,214,.9)', 0.4); }
  g.save(); g.translate(x, y); g.rotate(tilt); g.globalAlpha = clamp(Math.min(p, 1 - p) * 14);
  g.strokeStyle = '#3f6d78'; g.lineWidth = 8; g.beginPath(); g.arc(34, 6, 24, -1.5, 1.7); g.stroke();
  shape(g, 'M-26 18L-84-14l6-9L-26-4z', '#4a7f8b'); shape(g, 'M-96-20l18-16 5 8-17 15z', '#3f6d78'); g.fillStyle = '#5a97a5'; g.beginPath(); g.roundRect(-30, -20, 62, 54, 9); g.fill(); oval(g, 1, -20, 31, 7, '#3f6d78'); oval(g, -12, 4, 6, 16, 'rgba(255,255,255,.25)');
  g.restore();
}
