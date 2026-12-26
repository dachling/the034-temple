// Original illustrations drawn by the program: one picture for each motif of the wisdom calendar, the pilgrimage scenes
// with their teachers, and the keepsakes of the journey. Each is an SVG string, so it stays sharp on every screen and can
// be put as it is into the printable memory book. The same day always gives the same picture; other days differ in
// light, season and arrangement.

const W = 640, H = 400;
type Rng = () => number;
const rng = (seed: number): Rng => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const n = (x: number) => String(Math.round(x * 10) / 10);
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, k: number) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };

interface Pal { top: string; mid: string; low: string; far: string; near: string; water: string; light: string; night?: boolean }
const PAL: Record<string, Pal> = {
  dawn: { top: '#f3c9b0', mid: '#fbe3c6', low: '#fff4df', far: '#b9a7b8', near: '#5d6a6e', water: '#e7cfc0', light: '#fff1d0' },
  morning: { top: '#a9cfd6', mid: '#d5e8e0', low: '#f7f3df', far: '#9dbab5', near: '#4c7263', water: '#b5d5d2', light: '#fffbe8' },
  spring: { top: '#c3dcc4', mid: '#e6efd3', low: '#fbf6e2', far: '#a8c3a0', near: '#5a7f56', water: '#c2dccb', light: '#fffbe0' },
  gold: { top: '#e9b872', mid: '#f6d79c', low: '#fdefcd', far: '#c79f72', near: '#75543a', water: '#e8c891', light: '#fff3c9' },
  autumn: { top: '#dfae8b', mid: '#f1d1ae', low: '#fbecd6', far: '#c2917a', near: '#7c4b3c', water: '#dcb79b', light: '#fff0d2' },
  dusk: { top: '#5f5c86', mid: '#c98f96', low: '#f3c7a2', far: '#7b6a8a', near: '#37384f', water: '#9b7f95', light: '#ffe6b4' },
  mist: { top: '#c9d2d0', mid: '#e2e6e0', low: '#f4f2ea', far: '#b2bfbd', near: '#5f716f', water: '#ccd6d3', light: '#ffffff' },
  night: { top: '#141d38', mid: '#28375c', low: '#4a5a80', far: '#33446b', near: '#121b2f', water: '#233356', light: '#ffeab0', night: true },
  indigo: { top: '#1d1b3c', mid: '#3d3565', low: '#7d6590', far: '#453c6c', near: '#1b1a33', water: '#352f5b', light: '#ffdf9e', night: true },
  teal: { top: '#0f2b33', mid: '#1f4b52', low: '#4d7c7a', far: '#2a5a60', near: '#0d2429', water: '#1c454c', light: '#ffeebb', night: true },
};
const DAY = ['dawn', 'morning', 'spring', 'gold', 'mist', 'autumn', 'dusk'], NIGHT = ['night', 'indigo', 'teal'];

let serial = 0;
/** collects shapes; ids are unique on the page so that several pictures can be shown together */
class Pen {
  out: string[] = []; defs: string[] = []; private id = `a${++serial}`; private k = 0;
  constructor(public r: Rng, public p: Pal) {}
  add(...s: string[]) { this.out.push(...s); return this; }
  range(a: number, b: number) { return a + this.r() * (b - a); }
  pick<T>(a: T[]) { return a[Math.floor(this.r() * a.length)]; }
  lin(stops: [number, string, number?][], dir = 'x1="0" y1="0" x2="0" y2="1"') { return this.def((id) => `<linearGradient id="${id}" ${dir}>${st(stops)}</linearGradient>`); }
  rad(stops: [number, string, number?][], at = '') { return this.def((id) => `<radialGradient id="${id}" ${at}>${st(stops)}</radialGradient>`); }
  def(make: (id: string) => string) { const id = `${this.id}-${++this.k}`; this.defs.push(make(id)); return `url(#${id})`; }
  svg(label = '', w = W, h = H) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" ${label ? `role="img" aria-label="${label.replace(/[&<>"]/g, '')}"` : 'aria-hidden="true"'} preserveAspectRatio="xMidYMid slice"><defs>${this.defs.join('')}</defs>${this.out.join('')}</svg>`;
  }
}
const st = (s: [number, string, number?][]) => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('');
const path = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d: string, c: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const ell = (x: number, y: number, rx: number, ry: number, fill: string, more = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${more}/>`;
const dot = (x: number, y: number, r: number, fill: string, more = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${more}/>`;
const box = (x: number, y: number, w: number, h: number, fill: string, more = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${more}/>`;
const at = (x: number, y: number, s: string, rot = 0, sc = 1, sy = sc) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)}) scale(${Math.round(sc * 1000) / 1000} ${Math.round(sy * 1000) / 1000})">${s}</g>`;

// ------------------------------------------------------------------ the land
const sky = (a: Pen) => a.add(box(0, 0, W, H, a.lin([[0, a.p.top], [0.55, a.p.mid], [1, a.p.low]])));
const glow = (a: Pen, x: number, y: number, r: number, c: string, k = 0.8) => a.add(dot(x, y, r, a.rad([[0, c, k], [0.35, c, k * 0.45], [1, c, 0]])));
function disc(a: Pen, x: number, y: number, r: number, moon = !!a.p.night) {
  glow(a, x, y, r * 3.2, moon ? '#fff3cf' : a.p.light, 0.55);
  a.add(dot(x, y, r, moon ? a.rad([[0, '#fffdf0'], [0.75, '#fdf1cb'], [1, '#f1dfae']]) : a.rad([[0, '#fffbe6'], [0.6, mix(a.p.light, '#f0a060', 0.35)], [1, mix(a.p.light, '#e57f4d', 0.55)]])));
  if (moon) a.add(ell(x - r * 0.3, y - r * 0.15, r * 0.22, r * 0.16, '#e6d3a0', 'opacity=".45"'), ell(x + r * 0.28, y + r * 0.3, r * 0.28, r * 0.18, '#e6d3a0', 'opacity=".38"'), ell(x + r * 0.2, y - r * 0.42, r * 0.13, r * 0.1, '#e6d3a0', 'opacity=".4"'));
}
function stars(a: Pen, count: number, bottom = 230) { for (let i = 0; i < count; i++) { const s = a.range(0.5, 1.7); a.add(dot(a.range(0, W), a.range(4, bottom), s, '#fff6d8', `opacity="${n(a.range(0.35, 1))}"`)); } }
/** a soft ridge that fades into mist below */
function ridge(a: Pen, y: number, amp: number, c: string, sharp = 0, fade = 0.9) {
  const f1 = a.range(0.006, 0.011), f2 = a.range(0.017, 0.028), p1 = a.range(0, 6.3), p2 = a.range(0, 6.3); const pts: [number, number][] = [];
  for (let x = -20; x <= W + 20; x += 20) {
    const s1 = Math.sin(x * f1 + p1), s2 = Math.sin(x * f2 + p2); const peak = 1 - Math.abs(s1);
    pts.push([x, y - amp * ((1 - sharp) * (0.5 + 0.5 * s1) + sharp * peak * peak * 1.25 + 0.22 * s2)]);
  }
  let d = `M-20 ${H} L${n(pts[0][0])} ${n(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; d += ` Q${n(x0)} ${n(y0)} ${n((x0 + x1) / 2)} ${n((y0 + y1) / 2)}`; }
  a.add(path(d + ` L${W + 20} ${H}Z`, a.lin([[0, c], [fade, mix(c, a.p.low, 0.75)], [1, mix(c, a.p.low, 0.8)]])));
  return (x: number) => { const i = Math.max(1, Math.min(pts.length - 1, Math.ceil((x + 20) / 20))); return pts[i][1]; };
}
const mist = (a: Pen, y: number, h: number, k = 0.7) => a.add(box(0, y - h / 2, W, h, a.lin([[0, a.p.low, 0], [0.5, a.p.night ? mix(a.p.low, '#ffffff', 0.15) : '#ffffff', k], [1, a.p.low, 0]])));
function hills(a: Pen, y = 270, sharp = 0.4) {
  ridge(a, y - 50, 90, mix(a.p.far, a.p.mid, 0.45), sharp); mist(a, y - 20, 70, 0.45);
  ridge(a, y, 60, mix(a.p.far, a.p.near, 0.2), sharp * 0.7); mist(a, y + 25, 60, 0.4);
}
function water(a: Pen, y: number, shine?: number) {
  a.add(box(0, y, W, H - y, a.lin([[0, mix(a.p.water, a.p.low, 0.5)], [1, mix(a.p.water, a.p.near, 0.35)]])));
  if (shine !== undefined) for (let i = 0; i < 16; i++) { const yy = y + 6 + (i * (H - y)) / 16, w = 14 + i * 3 + a.range(0, 26); a.add(box(shine - w / 2 + a.range(-10, 10), yy, w, 2.2, a.p.light, `rx="1" opacity="${n(0.75 - i * 0.03)}"`)); }
  for (let i = 0; i < 18; i++) { const yy = a.range(y + 8, H), w = a.range(24, 90), x = a.range(-20, W); a.add(line(`M${n(x)} ${n(yy)}q${n(w / 2)} ${n(-3)} ${n(w)} 0`, '#ffffff', 1.1, `opacity="${n(a.p.night ? 0.14 : 0.42)}"`)); }
}
const ripples = (x: number, y: number, r: number, c: string, k = 3) => Array.from({ length: k }, (_, i) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(r * (0.45 + i * 0.4))}" ry="${n(r * (0.45 + i * 0.4) * 0.3)}" fill="none" stroke="${c}" stroke-width="1.6" opacity="${n(0.75 - i * 0.2)}"/>`).join('');
const gull = (x: number, y: number, s: number, c: string) => line(`M${n(x - 10 * s)} ${n(y - 3 * s)}Q${n(x - 4 * s)} ${n(y - 7 * s)} ${n(x)} ${n(y)}Q${n(x + 4 * s)} ${n(y - 7 * s)} ${n(x + 10 * s)} ${n(y - 3 * s)}`, c, 1.7 * s);
function flock(a: Pen, x: number, y: number, k: number, c: string) { for (let i = 0; i < k; i++) a.add(gull(x + i * a.range(18, 30), y + (i % 2 ? 1 : -1) * a.range(3, 14), a.range(0.6, 1.1), c)); }

// ------------------------------------------------------------------ plants
const leaf = (len: number, w: number, c: string, more = '') => path(`M0 0C${n(len * 0.25)} ${n(-w)} ${n(len * 0.7)} ${n(-w * 0.7)} ${n(len)} 0C${n(len * 0.7)} ${n(w * 0.5)} ${n(len * 0.25)} ${n(w * 0.6)} 0 0Z`, c, more);
const petal = (w: number, h: number, c: string, more = '') => path(`M0 0C${n(-w)} ${n(-h * 0.3)} ${n(-w * 0.8)} ${n(-h * 0.75)} 0 ${n(-h)}C${n(w * 0.8)} ${n(-h * 0.75)} ${n(w)} ${n(-h * 0.3)} 0 0Z`, c, more);
function lotus(a: Pen, x: number, y: number, s: number, tint = '#e58fa8') {
  const g1 = a.lin([[0, mix(tint, '#b04a72', 0.25)], [0.6, mix(tint, '#ffffff', 0.35)], [1, '#fff6f0']]), g2 = a.lin([[0, tint], [0.45, mix(tint, '#ffffff', 0.5)], [1, '#fffaf5']]);
  const e = `stroke="${mix(tint, '#8e3355', 0.45)}" stroke-opacity=".3" stroke-width=".8"`; let o = '';
  for (const r of [-78, 78, -56, 56, -30, 30, 0]) o += at(0, 0, petal(20, 88 - Math.abs(r) * 0.12, g1, e), r);
  o += ell(0, -26, 15, 9, '#e9c75c') + Array.from({ length: 9 }, (_, i) => dot(-12 + i * 3, -31 - (i % 2) * 4, 1.6, '#f7dc83')).join('');
  for (const r of [-66, 66, -42, 42, -16, 16]) o += at(0, 2, petal(21, 64 - Math.abs(r) * 0.08, g2, e), r);
  a.add(at(x, y, o, 0, s));
}
function pad(a: Pen, x: number, y: number, r: number, c: string) {
  const cut = a.range(0, 6.28), p = (t: number, k = 1) => `${n(Math.cos(t) * r * k)} ${n(Math.sin(t) * r * 0.32 * k)}`;
  let veins = ''; for (let i = 1; i < 9; i++) veins += `M0 0L${p(cut + (i * 6.0) / 9, 0.92)}`;
  a.add(at(x, y + 3, ell(0, 0, r, r * 0.33, '#0f2a24', 'opacity=".22"')), at(x, y, path(`M0 0L${p(cut + 0.16)}A${n(r)} ${n(r * 0.32)} 0 1 1 ${p(cut - 0.16)}Z`, a.lin([[0, mix(c, '#ffffff', 0.25)], [1, c]])) + line(veins, mix(c, '#ffffff', 0.45), 1, 'opacity=".6"')));
}
function bamboo(a: Pen, x: number, w: number, c: string, lean: number, leaves = 5) {
  let y = H + 10, px = x; const seg = w * a.range(4.2, 5.2); const g = a.lin([[0, mix(c, '#000000', 0.18)], [0.35, mix(c, '#ffffff', 0.32)], [1, mix(c, '#000000', 0.25)]], 'x1="0" y1="0" x2="1" y2="0"');
  while (y > -20) { const nx = px + lean, ny = y - seg; a.add(path(`M${n(px - w / 2)} ${n(y)}L${n(nx - w / 2)} ${n(ny + 3)}h${n(w)}L${n(px + w / 2)} ${n(y)}Z`, g), line(`M${n(nx - w * 0.6)} ${n(ny + 2)}h${n(w * 1.2)}`, mix(c, '#000000', 0.35), 2)); px = nx; y = ny; }
  for (let i = 0; i < leaves; i++) { const yy = a.range(20, 250), xx = x + lean * ((H - yy) / seg), side = a.r() < 0.5 ? 1 : -1; sprig(a, xx, yy, side, w * a.range(4, 6), mix(c, '#1d4a2a', a.range(0.1, 0.5))); }
}
function sprig(a: Pen, x: number, y: number, side: number, len: number, c: string) {
  let o = line(`M0 0q${n(len * 0.4)} ${n(-len * 0.12)} ${n(len * 0.7)} ${n(len * 0.08)}`, c, 1.6);
  for (const [k, r] of [[0.7, 34], [0.62, 8], [0.45, 52], [0.32, 20], [0.7, 62]]) o += at(len * k, 0, leaf(len * 0.72, len * 0.09, c), r);
  a.add(`<g transform="translate(${n(x)} ${n(y)}) scale(${side} 1)">${o}</g>`);
}
function branch(a: Pen, pts: [number, number][], w: number, c: string) {
  // a tapering branch through the given points
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], k = w * (1 - (i - 1) / pts.length); a.add(line(`M${n(x0)} ${n(y0)}Q${n((x0 + x1) / 2 + a.range(-8, 8))} ${n((y0 + y1) / 2 + a.range(-10, 10))} ${n(x1)} ${n(y1)}`, c, k)); }
}
function blossom(x: number, y: number, r: number, c: string, rot: number) {
  let o = ''; for (let i = 0; i < 5; i++) o += at(0, 0, ell(0, -r * 0.62, r * 0.5, r * 0.56, i % 2 ? c : mix(c, '#ffffff', 0.25)), i * 72);
  for (let i = 0; i < 7; i++) o += at(0, 0, line(`M0 0V${n(-r * 0.5)}`, mix(c, '#a02040', 0.6), 0.9) + dot(0, -r * 0.55, r * 0.07, '#e8b93c'), i * 51);
  return at(x, y, o + dot(0, 0, r * 0.12, mix(c, '#a02040', 0.6)), rot);
}
function pine(a: Pen, x: number, y: number, s: number, c: string) {
  const lean = a.range(-14, 14); let o = line(`M0 0Q${n(lean * 0.2)} -30 ${n(lean)} -62`, mix(c, '#3a2214', 0.5), 5);
  for (const [dx, dy, w] of [[-20, -34, 26], [22, -44, 28], [lean, -64, 32], [-14, -54, 20], [14, -28, 20]]) o += path(`M${n(dx - w)} ${dy}Q${n(dx - w * 0.6)} ${n(dy - 13)} ${dx} ${n(dy - 14)}Q${n(dx + w * 0.6)} ${n(dy - 13)} ${n(dx + w)} ${dy}Q${dx} ${n(dy + 5)} ${n(dx - w)} ${dy}Z`, mix(c, '#1c3a2c', 0.35));
  a.add(at(x, y, o, 0, s));
}
function tree(a: Pen, x: number, y: number, s: number, c: string) {
  let o = path('M-4 0Q-2 -24 -3 -40h6Q2 -24 5 0Z', '#5a4030'); for (let i = 0; i < 9; i++) { const t = i * 0.7; o += dot(Math.cos(t) * a.range(10, 24), -56 + Math.sin(t) * a.range(8, 18), a.range(12, 18), mix(c, i % 3 ? '#ffffff' : '#000000', i % 3 ? 0.12 : 0.12)); }
  a.add(at(x, y, o, 0, s));
}
function reeds(a: Pen, x: number, y: number, k: number, h: number, c: string) { for (let i = 0; i < k; i++) { const dx = a.range(-26, 26), hh = h * a.range(0.6, 1.1), b = a.range(-20, 20); a.add(line(`M${n(x + dx)} ${n(y)}q${n(b * 0.2)} ${n(-hh * 0.6)} ${n(b)} ${n(-hh)}`, c, 2)); if (i % 3 === 0) a.add(at(x + dx + b, y - hh, ell(0, 0, 3, 11, mix(c, '#7a4a22', 0.6)), b * 0.8)); } }
const flowerDots = (a: Pen, y: number, k: number, cs: string[]) => { for (let i = 0; i < k; i++) { const yy = a.range(y, H); a.add(dot(a.range(0, W), yy, 1.2 + ((yy - y) / (H - y)) * 2.8, a.pick(cs), 'opacity=".85"')); } };

// ------------------------------------------------------------------ buildings and things
const roof = (w: number, h: number, c: string) => path(`M${n(-w)} 0Q${n(-w * 0.78)} ${n(-h * 0.12)} ${n(-w * 0.42)} ${n(-h)}H${n(w * 0.42)}Q${n(w * 0.78)} ${n(-h * 0.12)} ${n(w)} 0Q${n(w * 0.98)} ${n(h * 0.02)} ${n(w * 1.08)} ${n(-h * 0.22)}Q${n(w)} ${n(h * 0.2)} ${n(w * 0.82)} ${n(h * 0.16)}H${n(-w * 0.82)}Q${n(-w)} ${n(h * 0.2)} ${n(-w * 1.08)} ${n(-h * 0.22)}Q${n(-w * 0.98)} ${n(h * 0.02)} ${n(-w)} 0Z`, c);
function pagoda(a: Pen, x: number, y: number, s: number, tiers = 5, c = '#4a4f58', wall = '#b0533f') {
  let o = '', yy = 0;
  for (let i = 0; i < tiers; i++) {
    const w = 52 - i * 6, h = 30 - i * 2; o += box(-w * 0.62, yy - h, w * 1.24, h, wall);
    for (let j = -1; j <= 1; j++) o += box(j * w * 0.36 - 5, yy - h + 8, 10, h - 11, a.p.night || a.p === PAL.dusk ? '#ffd98a' : '#f3dfb8', 'rx="4"');
    o += at(0, yy - h, roof(w, 17, a.lin([[0, mix(c, '#ffffff', 0.18)], [1, c]]))); yy -= h + 15;
  }
  o += line(`M0 ${n(yy + 2)}v-30`, '#b88a35', 3) + [0, 7, 14].map((k) => ell(0, yy - 6 - k, 7 - k * 0.3, 2.2, '#d9ae52')).join('') + dot(0, yy - 30, 4, '#e8c56a');
  a.add(at(x, y, box(-44, -4, 88, 10, '#9d9485', 'rx="2"') + o, 0, s));
}
function hall(a: Pen, x: number, y: number, s: number, c = '#58504a', wall = '#a8493a') {
  let o = box(-86, -8, 172, 14, '#a79d8c', 'rx="2"') + box(-70, -50, 140, 42, wall); for (const j of [-54, -27, 0, 27, 54]) o += box(j - 8, -42, 16, 34, a.p.night ? '#ffd68a' : '#eed9ae', 'rx="1"');
  for (const j of [-70, -41, -13.5, 13.5, 41, 70]) o += box(j - 2.5, -52, 5, 46, mix(wall, '#000000', 0.25));
  o += at(0, -50, roof(98, 40, a.lin([[0, mix(c, '#ffffff', 0.22)], [1, c]]))) + box(-44, -94, 88, 5, mix(c, '#000000', 0.2), 'rx="2"');
  a.add(at(x, y, o, 0, s));
}
function lantern(a: Pen, x: number, y: number, s: number, c = '#d8432f', top = 0, sway = 0) {
  a.add(line(`M${n(x)} ${top}L${n(x)} ${n(y - 44 * s)}`, mix(a.p.near, '#2a1a12', 0.4), 1.6)); glow(a, x, y, 100 * s, '#ffc062', a.p.night ? 0.6 : 0.35);
  const g = a.rad([[0, '#fff0b0'], [0.35, mix(c, '#ffc45c', 0.62)], [1, c]]); let ribs = ''; for (const k of [0.35, 0.72, 1]) ribs += `<ellipse cx="0" cy="0" rx="${n(38 * k)}" ry="33" fill="none" stroke="${mix(c, '#7a1a10', 0.5)}" stroke-width="1" opacity=".5"/>`;
  let t = ''; for (let i = -3; i <= 3; i++) t += line(`M${i * 2} 44q${i} 14 ${n(i * 2.2)} 30`, '#e0a63e', 1.4);
  a.add(at(x, y, ell(0, 0, 38, 33, g) + ribs + box(-15, -39, 30, 7, '#8a5a24', 'rx="2"') + box(-15, 32, 30, 7, '#8a5a24', 'rx="2"') + dot(0, 42, 3, '#e0a63e') + t, sway, s));
}
function boat(a: Pen, x: number, y: number, s: number, person = true) {
  const c = mix(a.p.near, '#3b2417', 0.6); const rod = person ? at(26, -8, path('M-11 0Q-12 -26 0 -30Q12 -26 11 0Z', mix('#7d5a3a', a.p.near, 0.2)) + dot(0, -34, 6.5, '#e2b993') + path('M-17 -35Q0 -52 17 -35Q0 -31 -17 -35Z', '#caa15a')) + line('M44 -26L-2 -2', '#6b4a2c', 1.6) : '';
  const hull = path('M-78 -14Q-60 10 -34 12H38Q62 9 82 -18Q50 -4 0 -4Q-48 -4 -78 -14Z', c) + line('M-70 -10Q0 2 74 -13', mix(c, '#ffffff', 0.35), 1.5);
  const roofP = path('M-40 -5Q-38 -34 -12 -35Q12 -34 13 -5Z', a.lin([[0, '#c9a766'], [1, '#8d6a3b']])) + line('M-32 -22H8M-36 -13H11', '#7a5a30', 1.2, 'opacity=".6"');
  a.add(at(x, y + 13, `<g opacity=".25">${hull}${roofP}</g>`, 0, s, -s * 0.7), at(x, y, rod + roofP + hull, 0, s), ripples(x, y + 14 * s, 90 * s, '#ffffff', 2));
}
function smoke(a: Pen, x: number, y: number, h: number, c: string, k = 2, w = 5) {
  for (let i = 0; i < k; i++) { const s = (i % 2 ? 1 : -1) * a.range(16, 34); a.add(line(`M${n(x + i * 6 - k * 3)} ${n(y)}c${n(s)} ${n(-h * 0.22)} ${n(-s * 1.4)} ${n(-h * 0.4)} ${n(-s * 0.2)} ${n(-h * 0.62)}s${n(s * 1.7)} ${n(-h * 0.2)} ${n(s * 0.5)} ${n(-h * 0.38)}`, a.lin([[0, c, 0], [0.4, c, 0.75], [1, c, 0.45]], `gradientUnits="userSpaceOnUse" x1="0" y1="${n(y - h)}" x2="0" y2="${n(y)}"`), w - i)); }
}
function curlCloud(a: Pen, x: number, y: number, s: number, c: string, edge: string) {
  const e = `stroke="${edge}" stroke-width="2.2"`;
  a.add(at(x, y, path('M-92 22C-116 22 -116 -8 -90 -8C-90 -34 -52 -40 -42 -20C-32 -58 26 -58 30 -20C48 -38 82 -26 76 -2C102 -6 108 22 84 22Z', c, e)
    + line('M-78 8C-88 6 -86 -4 -78 -3C-68 -1 -72 12 -84 12', edge, 2) + line('M-22 2C-38 0 -36 -26 -14 -26C10 -24 8 6 -10 4C-22 2 -20 -14 -10 -13', edge, 2) + line('M46 8C34 6 38 -12 52 -9C64 -6 60 12 48 9', edge, 2), 0, s));
}
const steps = (a: Pen, x0: number, y0: number, x1: number, y1: number, k: number, c: string, bend = 60) => { for (let i = 0; i < k; i++) { const t = i / (k - 1), u = t * t * 0.6 + t * 0.4, x = x0 + (x1 - x0) * u + Math.sin(u * 4.5) * bend * (1 - u), y = y0 + (y1 - y0) * u, w = 62 * (1 - u) + 5; a.add(ell(x, y + 3, w, w * 0.2, '#1d2a22', 'opacity=".18"'), ell(x, y, w, w * 0.2, mix(c, a.p.low, u * 0.45))); } };

// ------------------------------------------------------------------ one picture for each motif
type Motif = (a: Pen, v: number) => void;
const ART: Record<string, [string[], Motif]> = {
  lotus: [DAY, (a, v) => {
    sky(a); if (v % 2) disc(a, a.range(100, 540), 70, 26, false); hills(a, 190); water(a, 200);
    for (let i = 0; i < 9; i++) pad(a, a.range(20, 620), a.range(228, 370), a.range(34, 66), mix('#4c8a62', a.p.near, a.range(0.05, 0.4)));
    const x = a.range(230, 410), tint = a.pick(['#e58fa8', '#dc7f9d', '#edb0a0', '#c99ad0', '#f0d6b0']); const x2 = x < 320 ? x + 190 : x - 190;
    a.add(line(`M${n(x)} 330Q${n(x + 6)} 290 ${n(x)} 262`, '#5b8a5c', 6), line(`M${n(x2)} 330q-6 -50 0 -92`, '#5b8a5c', 4)); pad(a, x, 334, 86, '#4f8f66'); lotus(a, x, 268, 1.55, tint);
    if (v % 3 === 0) lotus(a, x2, 252, 0.62, tint); else a.add(at(x2, 244, petal(13, 44, mix(tint, '#ffffff', 0.25)) + at(0, 0, petal(8, 40, tint), 9) + at(0, 0, petal(8, 40, mix(tint, '#ffffff', 0.4)), -9)));
    a.add(ripples(x, 350, 100, '#ffffff'));
  }],
  bodhi: [['spring', 'gold', 'morning', 'autumn'], (a, v) => {
    sky(a); glow(a, 420, 90, 320, a.p.light, 0.95); for (let i = 0; i < 14; i++) a.add(dot(a.range(0, W), a.range(0, H), a.range(8, 34), a.p.light, 'opacity=".28"'));
    const c = a.p === PAL.autumn || a.p === PAL.gold ? '#a98435' : '#5b8c4a', side = v % 2; const px = (x: number) => (side ? W - x : x);
    branch(a, [[px(-10), 70], [px(150), 96], [px(300), 84], [px(430), 128], [px(540), 120]], 15, '#6b4c34'); branch(a, [[px(190), 94], [px(270), 170], [px(330), 236]], 8, '#6b4c34');
    const heart = (s: number, col: string) => line('M0 -14V0', '#7d6a3c', 1.8) + path('M0 0C-14 -13 -40 -4 -34 22C-29 44 -8 50 0 82C8 50 29 44 34 22C40 -4 14 -13 0 0Z', a.lin([[0, mix(col, '#ffffff', 0.28)], [1, col]]), `stroke="${mix(col, '#000000', 0.25)}" stroke-width=".8"`) + line('M0 2V60M0 14L-24 10M0 14L24 10M0 27L-26 26M0 27L26 26M0 39L-17 40M0 39L17 40', mix(col, '#ffffff', 0.5), 1.2, 'opacity=".8"');
    for (const [x, y, s] of [[70, 92, 0.8], [130, 110, 1.05], [205, 110, 0.9], [262, 176, 1.2], [330, 100, 1.05], [336, 246, 1.35], [400, 130, 1.25], [470, 140, 0.95], [540, 126, 1.15], [38, 80, 0.6], [300, 214, 0.85]]) a.add(at(px(x), y + 8, heart(1, mix(c, a.pick(['#d8b64e', '#38733f', c]), a.range(0, 0.45))), a.range(-24, 24), s));
    a.add(at(px(500), 320, heart(1, mix(c, '#d8b64e', 0.5)), 68, 0.8));
  }],
  bamboo: [['morning', 'spring', 'mist', 'gold', 'teal'], (a, v) => {
    sky(a); if (v % 2) disc(a, a.range(200, 460), a.range(90, 150), 48); const c = a.p.night ? '#4d8f78' : '#6f9f58';
    for (let i = 0; i < 9; i++) bamboo(a, a.range(0, W), a.range(5, 9), mix(c, a.p.mid, 0.68), a.range(-1.5, 1.5), 2); mist(a, 300, 200, 0.4);
    for (let i = 0; i < 4; i++) bamboo(a, 60 + i * 160 + a.range(-40, 40), a.range(11, 15), mix(c, a.p.mid, 0.3), a.range(-3, 3), 4);
    bamboo(a, v % 2 ? 90 : 540, 24, c, a.range(-3, 4), 6); bamboo(a, v % 2 ? 150 : 480, 17, mix(c, '#2c5a35', 0.25), a.range(-3, 3), 5);
  }],
  moon: [NIGHT, (a, v) => {
    sky(a); stars(a, 70, 200); const x = a.range(200, 440); disc(a, x, 128, a.range(56, 76)); ridge(a, 262, 46, mix(a.p.far, a.p.near, 0.25), 0.3, 0.6); water(a, 262, x);
    for (let i = 0; i < 3; i++) a.add(at(x + a.range(-120, 120), a.range(110, 180), path('M-90 0Q-40 -9 0 -4T90 0Q40 9 0 5T-90 0Z', '#d9dff0', 'opacity=".32"')));
    if (v % 2) pine(a, a.range(50, 130), 345, 2.3, a.p.near); else reeds(a, a.range(520, 590), 405, 12, 120, mix(a.p.near, '#8a8060', 0.3)); ridge(a, 392, 22, a.p.near, 0, 1);
  }],
  lantern: [['indigo', 'night', 'dusk', 'teal'], (a, v) => {
    sky(a); stars(a, 40, 140); ridge(a, 320, 60, a.p.far, 0.3); if (v % 2) hall(a, a.range(210, 430), 352, 1.15, a.p.near, mix('#a8493a', a.p.near, 0.4)); else pagoda(a, a.range(200, 440), 360, 1, 5, a.p.near, mix('#a8493a', a.p.near, 0.4)); ridge(a, 384, 14, a.p.near, 0, 1);
    for (let i = 0; i < 7; i++) glow(a, a.range(30, 610), a.range(180, 300), a.range(10, 20), '#ffcf7a', 0.9);
    const cs = ['#d8432f', '#e0762f', '#d8a02f', '#c93f55']; lantern(a, 110 + a.range(-20, 20), 150, 1.4, a.pick(cs), 0, -3); lantern(a, 530 + a.range(-20, 20), 120, 1.15, a.pick(cs), 0, 3); lantern(a, 330 + a.range(-50, 50), 78, 0.75, a.pick(cs)); if (v % 3) lantern(a, 220 + a.range(-10, 10), 60, 0.55, a.pick(cs));
  }],
  bridge: [DAY, (a, v) => {
    sky(a); disc(a, a.range(120, 520), 78, 28); hills(a, 230, 0.3); if (v % 2) pagoda(a, 110, 262, 0.7, 5); else hall(a, 530, 262, 0.6); water(a, 258);
    const c = mix('#a89a86', a.p.near, 0.12), arch = (s: string) => path('M110 0Q210 -10 262 -52Q320 -96 378 -52Q430 -10 530 0V22H404Q398 -46 320 -48Q242 -46 236 22H110Z', s);
    a.add(at(0, 306, `<g opacity=".3">${arch(c)}</g>`, 0, 1, -0.8), at(0, 270, arch(a.lin([[0, mix(c, '#ffffff', 0.35)], [1, c]])) + line('M236 22Q242 -46 320 -48Q398 -46 404 22', mix(c, '#000000', 0.3), 3)));
    for (let i = 0; i <= 12; i++) { const t = i / 12, x = 122 + t * 396, y = 270 - 74 * Math.exp(-Math.pow((x - 320) / 88, 2)) - 4; a.add(box(x - 3, y - 20, 6, 22, mix(c, '#ffffff', 0.3), 'rx="2"')); if (i) { const x0 = 122 + ((i - 1) / 12) * 396, y0 = 270 - 74 * Math.exp(-Math.pow((x0 - 320) / 88, 2)) - 4; a.add(line(`M${n(x0)} ${n(y0 - 15)}L${n(x)} ${n(y - 15)}`, mix(c, '#ffffff', 0.15), 4)); } }
    // willow
    const wx = v % 2 ? 590 : 50, s = v % 2 ? -1 : 1; branch(a, [[wx, 410], [wx + 6 * s, 220], [wx + 30 * s, 90]], 20, '#5f4a39'); for (let i = 0; i < 20; i++) { const x = wx + a.range(-50, 130) * s, y = a.range(56, 100); a.add(line(`M${n(wx + 28 * s)} 96Q${n((wx + x) / 2)} ${n(y - 40)} ${n(x)} ${n(y)}q${n(a.range(-6, 12) * s)} 60 ${n(a.range(-4, 8) * s)} ${n(a.range(90, 170))}`, mix('#7fa552', a.p.near, a.range(0, 0.4)), 2.4, 'opacity=".85"')); }
  }],
  mountain: [[...DAY, 'night'], (a, v) => {
    sky(a); if (a.p.night) stars(a, 60, 160); disc(a, a.range(90, 550), 74, 26); ridge(a, 230, 180, mix(a.p.far, a.p.mid, 0.55), 1); mist(a, 220, 80, 0.55); ridge(a, 292, 170, mix(a.p.far, a.p.mid, 0.12), 0.95); mist(a, 286, 90, 0.6);
    const top = ridge(a, 350, 110, mix(a.p.far, a.p.near, 0.55), 0.7); mist(a, 350, 60, 0.45); const x = v % 2 ? 470 : 180; if (v % 3 === 0) pagoda(a, x, top(x) + 6, 0.5, 5); ridge(a, 404, 50, a.p.near, 0.2, 1);
    for (let i = 0; i < 5; i++) pine(a, a.range(10, 630), a.range(384, 404), a.range(0.8, 1.6), a.p.near); flock(a, a.range(150, 420), a.range(90, 140), 5, a.p.near);
  }],
  tea: [['spring', 'morning', 'dawn', 'gold', 'autumn', 'mist'], (a, v) => {
    const wall = mix(a.p.mid, '#efe2c8', 0.5); a.add(box(0, 0, W, H, a.lin([[0, mix(wall, '#b79a72', 0.25)], [1, wall]])));
    const x = v % 2 ? 210 : 430; const cp = a.def((id) => `<clipPath id="${id}"><circle cx="${x}" cy="150" r="118"/></clipPath>`); const o = a.out; a.out = []; sky(a); disc(a, x + 40, 90, 20); hills(a, 210); if (v % 3) sprig(a, x - 100, 40, 1, 110, '#4f8052'); else a.add(blossom(x - 60, 90, 15, '#e88f9f', 0), blossom(x - 30, 70, 12, '#e88f9f', 30)); const view = a.out.join(''); a.out = o;
    a.add(`<g clip-path="${cp}">${view}</g>`, `<circle cx="${x}" cy="150" r="120" fill="none" stroke="#7d5436" stroke-width="9"/>`, box(0, 296, W, 110, a.lin([[0, '#a87a50'], [0.08, '#8f6340'], [1, '#6f4a30']])), line('M0 326H640M0 366H640', '#5f3e28', 1.5, 'opacity=".4"'));
    const col = a.pick(['#7f9f97', '#8a5a44', '#5d7fa0', '#a8b083', '#c47f5c']); const pot = (g: string) => line('M66 -52C112 -66 112 -8 62 -16', mix(col, '#000000', 0.2), 9) + path('M-64 -40Q-104 -46 -112 -78Q-104 -82 -98 -76Q-90 -56 -58 -56Z', mix(col, '#000000', 0.1)) + path('M-68 -36C-68 -78 68 -78 68 -36C68 -8 40 0 0 0C-40 0 -68 -8 -68 -36Z', g) + ell(0, -66, 34, 8, mix(col, '#ffffff', 0.25)) + dot(0, -78, 7, mix(col, '#000000', 0.15));
    const px = v % 2 ? 440 : 200, g = a.lin([[0, mix(col, '#ffffff', 0.45)], [0.5, col], [1, mix(col, '#000000', 0.3)]]); a.add(ell(px, 336, 96, 12, '#3a2418', 'opacity=".35"'), at(px, 336, pot(g)));
    const cup = (cx: number, cy: number, s: number) => { a.add(ell(cx, cy + 2, 50 * s, 8 * s, '#3a2418', 'opacity=".35"'), at(cx, cy, path('M-42 -44Q-38 -4 -18 0H18Q38 -4 42 -44Z', g) + ell(0, -44, 42, 11, mix(col, '#ffffff', 0.55)) + ell(0, -43, 36, 8.5, '#a8823a'), 0, s)); smoke(a, cx, cy - 48 * s, 110 * s, '#ffffff', 2, 5 * s); };
    cup(px + (v % 2 ? -170 : 170), 354, 1.1); cup(px + (v % 2 ? -260 : 270), 338, 0.8);
  }],
  koi: [['morning', 'spring', 'teal', 'mist', 'night'], (a, v) => {
    const c = mix(a.p.water, '#2d7470', a.p.night ? 0.3 : 0.45); a.add(box(0, 0, W, H, a.rad([[0, mix(c, '#ffffff', 0.3)], [1, mix(c, '#0b2c33', 0.45)]], 'cx=".45" cy=".4" r=".8"')));
    for (let i = 0; i < 26; i++) a.add(ell(a.range(0, W), a.range(0, H), a.range(20, 70), a.range(10, 26), mix(c, '#123a3c', 0.6), 'opacity=".16"'));
    const fish = (x: number, y: number, rot: number, s: number, main: string, patch: string) => {
      const cp = a.def((id) => `<clipPath id="${id}"><path d="M-92 0C-60 -26 20 -40 74 -20Q96 -8 98 0Q96 8 74 20C20 40 -60 22 -92 0Z"/></clipPath>`); let sp = ''; for (const [px, py, pr] of [[50, -8, 24], [4, 14, 27], [-42, -8, 20], [84, 8, 9]]) sp += ell(px + a.range(-8, 8), py + a.range(-6, 6), pr, pr * 0.72, patch);
      const fin = mix(main, '#ffffff', 0.35);
      const body = path('M-84 0C-112 -6 -130 -40 -156 -44C-146 -20 -144 -6 -150 4C-142 8 -146 26 -154 42C-128 36 -110 8 -84 0Z', fin, 'opacity=".8"') + path('M36 -24C30 -56 8 -66 -8 -68C-2 -48 0 -34 6 -26Z', fin, 'opacity=".75"') + path('M36 24C30 56 8 66 -8 68C-2 48 0 34 6 26Z', fin, 'opacity=".75"') + path('M-92 0C-60 -26 20 -40 74 -20Q96 -8 98 0Q96 8 74 20C20 40 -60 22 -92 0Z', a.lin([[0, mix(main, '#c9b9a0', 0.35)], [0.5, main], [1, mix(main, '#c9b9a0', 0.35)]])) + `<g clip-path="${cp}">${sp}</g>` + path('M-54 0Q-10 -9 40 0Q-10 9 -54 0Z', mix(patch, '#ffffff', 0.35), 'opacity=".5"') + dot(80, -11, 3, '#1c1c1c') + dot(80, 11, 3, '#1c1c1c') + line('M94 -6q12 -4 16 -12M94 6q12 4 16 12', main, 1.6);
      a.add(at(x + 14, y + 22, `<g opacity=".2">${path('M-150 0C-60 -26 20 -40 74 -20Q96 -8 98 0Q96 8 74 20C20 40 -60 22 -150 0Z', '#04191d')}</g>`, rot, s), at(x, y, body, rot, s));
    };
    const cs: [string, string][] = [['#fffaf0', '#e2552f'], ['#f7b24a', '#e98a2a'], ['#fff6e6', '#30343a'], ['#f26d3c', '#fff3e2'], ['#f4e3b0', '#d8902f']]; const r = a.range(0, 360); fish(320 + Math.cos(r / 57) * 105, 200 + Math.sin(r / 57) * 62, r + 90, 1.02, ...cs[v % 5]); fish(320 - Math.cos(r / 57) * 115, 200 - Math.sin(r / 57) * 66, r - 90, 0.86, ...cs[(v + 2) % 5]);
    const leafTop = (x: number, y: number, q: number) => { const cut = a.range(0, 6.28); let vv = ''; for (let i = 1; i < 10; i++) vv += `M0 0L${n(Math.cos(cut + i * 0.62) * q * 0.92)} ${n(Math.sin(cut + i * 0.62) * q * 0.92)}`; a.add(dot(x + 8, y + 10, q, '#04191d', 'opacity=".22"'), at(x, y, path(`M0 0L${n(Math.cos(cut + 0.12) * q)} ${n(Math.sin(cut + 0.12) * q)}A${n(q)} ${n(q)} 0 1 1 ${n(Math.cos(cut - 0.12) * q)} ${n(Math.sin(cut - 0.12) * q)}Z`, a.rad([[0, '#8fc07e'], [1, '#4b8b61']])) + line(vv, '#b9dba3', 1.2, 'opacity=".6"'))); };
    leafTop(60, 60, 74); leafTop(590, 340, 84); leafTop(v % 2 ? 560 : 80, v % 2 ? 50 : 350, 50); if (v % 2) a.add(at(596, 334, [0, 45, 90, 135, 180, 225, 270, 315].map((t) => at(0, 0, petal(11, 38, '#f6cdd6', 'stroke="#d98ba2" stroke-width=".8"'), t)).join('') + dot(0, 0, 8, '#eec75a')));
    a.add(ripples(a.range(200, 440), a.range(60, 340), 60, '#ffffff').replace(/ry="([\d.]+)"/g, (_, y) => `ry="${n(Number(y) * 3)}"`));
  }],
  bell: [['dawn', 'gold', 'dusk', 'morning', 'night'], (a, v) => {
    sky(a); disc(a, v % 2 ? 130 : 510, 150, 38); hills(a, 300); const w = '#6b3b2a';
    a.add(box(36, 0, 26, H, a.lin([[0, '#9a4a34'], [1, w]], 'x1="0" y1="0" x2="1" y2="0"')), box(578, 0, 26, H, a.lin([[0, '#9a4a34'], [1, w]], 'x1="0" y1="0" x2="1" y2="0"')), box(0, 26, W, 28, a.lin([[0, '#a5583c'], [1, w]])), box(0, 60, W, 8, '#4f2b1f'));
    const g = a.lin([[0, '#5a4a26'], [0.25, '#c7a85a'], [0.45, '#8c7336'], [1, '#43371c']], 'x1="0" y1="0" x2="1" y2="0"'); let b = line('M-16 -112Q0 -150 16 -112', '#8c7336', 9) + path('M-62 -96Q-58 -116 0 -118Q58 -116 62 -96C70 -40 72 30 90 78Q0 98 -90 78C-72 30 -70 -40 -62 -96Z', g);
    b += ell(0, 80, 90, 14, '#2d2513') + ell(0, 77, 88, 11, '#43371c'); for (const y of [-72, -8, 46]) b += line(`M${y === 46 ? -78 : y === -8 ? -69 : -65} ${y}Q0 ${y + 16} ${y === 46 ? 78 : y === -8 ? 69 : 65} ${y}`, '#e2c477', 2.4, 'opacity=".75"');
    for (let r = 0; r < 3; r++) for (const x of [-50, -36, -22, 22, 36, 50]) b += dot(x, -52 + r * 15 + (1 - (x * x) / 2800) * 8, 3.6, '#dcbc6c');
    b += dot(0, 26, 11, '#dcbc6c', 'opacity=".9"') + `<text x="0" y="-18" font-size="34" text-anchor="middle" fill="#e9cf8c" font-family="Noto Serif SC,Songti SC,SimSun,serif">${v % 2 ? '靜' : '和'}</text>`;
    a.add(at(320, 196, b, a.range(-2, 2), 1.3)); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) a.add(line(`M${n(320 + s * (150 + i * 26))} ${230 - i * 14}q${s * 16} ${24 + i * 6} 0 ${48 + i * 14}`, a.p.light, 3, `opacity="${n(0.85 - i * 0.25)}"`));
    a.add(line('M640 262L470 272', '#7d5636', 15), line('M560 54V266M620 54V262', '#caa66b', 2)); if (v % 2 === 0) for (let i = 0; i < 6; i++) a.add(at(a.range(20, 620), a.range(260, 390), leaf(15, 5, '#d08a3a'), a.range(0, 360)));
  }],
  stones: [['mist', 'morning', 'dawn', 'gold', 'spring'], (a, v) => {
    sky(a); disc(a, v % 2 ? 480 : 160, 96, 34); hills(a, 230, 0.2); a.add(box(0, 240, W, 160, a.lin([[0, mix('#efe3c9', a.p.low, 0.4)], [1, mix('#d8c6a0', a.p.near, 0.1)]])));
    const x = v % 2 ? 230 : 400; for (let i = 0; i < 13; i++) a.add(`<ellipse cx="${x}" cy="336" rx="${110 + i * 34}" ry="${22 + i * 9}" fill="none" stroke="#a8946c" stroke-width="2" opacity="${n(0.62 - i * 0.03)}"/>`);
    let y = 340, w = a.range(82, 98); a.add(ell(x + 14, 344, w * 1.1, 14, '#6d5d42', 'opacity=".35"')); const k = 4 + (v % 3);
    for (let i = 0; i < k; i++) { const h = w * a.range(0.34, 0.46), c = a.pick(['#8b8f8c', '#a39b8d', '#6f7a7a', '#b3a898', '#7e8890']), dx = a.range(-7, 7); a.add(ell(x + dx, y - h, w, h, a.rad([[0, mix(c, '#ffffff', 0.45)], [0.6, c], [1, mix(c, '#000000', 0.35)]], 'cx=".38" cy=".25" r=".85"'))); y -= h * 1.88; w *= a.range(0.68, 0.8); }
    a.add(at(x + 4, y + 2, leaf(26, 8, '#6f9f58') + at(0, 0, leaf(22, 7, '#8ab868'), -60), -40)); const o = v % 2 ? 520 : 120; a.add(ell(o, 330, 46, 20, a.rad([[0, '#c2b9a8'], [1, '#7f786a']], 'cx=".4" cy=".2" r=".9"')), ell(o + 44, 340, 22, 10, '#8b8474')); if (v % 2) sprig(a, 0, 40, 1, 190, '#5d8a50'); else a.add(...Array.from({ length: 5 }, () => at(a.range(30, 610), a.range(300, 390), ell(0, 0, 6, 4, '#eeb0bd'), a.range(0, 90))));
  }],
  rain: [['mist', 'morning', 'spring', 'teal', 'dusk'], (a, v) => {
    sky(a); hills(a, 230, 0.3); water(a, 262); for (let i = 0; i < 9; i++) a.add(ripples(a.range(20, 620), a.range(284, 390), a.range(18, 44), '#ffffff', 2));
    const x = v % 2 ? 420 : 220, c = a.pick(['#c94f3a', '#d6963a', '#4f7f8f', '#a8567a']); a.add(ell(x, 380, 120, 17, mix(a.p.near, '#2a3a34', 0.3), 'opacity=".55"'), ell(x, 374, 116, 16, a.lin([[0, '#c9c3b2'], [1, '#8d8a7c']]))); person(a, x, 376, 0.95, 'monk', '#b8763a', false);
    let u = path('M-104 0Q-90 -62 0 -72Q90 -62 104 0Q78 -14 52 0Q26 -14 0 0Q-26 -14 -52 0Q-78 -14 -104 0Z', a.lin([[0, mix(c, '#ffffff', 0.3)], [1, c]])); for (const q of [-52, 0, 52]) u += line(`M0 -72Q${q * 0.9} -50 ${q} -1`, mix(c, '#000000', 0.3), 1.6); u += line('M0 -72V-84M0 -4V66', '#5b3d28', 4); a.add(at(x + 20, 226, u, 4, 1));
    // eaves above, with drops falling from the tiles
    const e = mix(a.p.near, '#2b2f33', 0.5); a.add(path('M0 0H640V34Q320 62 0 34Z', e)); for (let i = 0; i < 27; i++) { const ex = i * 24.6, ey = 36 + 22 * Math.sin((ex / W) * Math.PI) * 0.62; a.add(dot(ex, ey, 9.5, mix(e, '#ffffff', 0.16)), dot(ex, ey, 5, e)); if (i % 2) for (let j = 0; j < 3; j++) { const dy = ey + 16 + j * a.range(38, 74) + a.range(0, 30); a.add(path(`M${n(ex)} ${n(dy)}q-3 9 0 12q3 -3 0 -12Z`, '#ffffff', 'opacity=".8"')); } }
    for (let i = 0; i < 80; i++) { const rx = a.range(-10, 650), ry = a.range(40, 380), l = a.range(14, 34); a.add(line(`M${n(rx)} ${n(ry)}l${n(-l * 0.12)} ${n(l)}`, '#ffffff', 1.1, `opacity="${n(a.range(0.18, 0.5))}"`)); }
  }],
  sunrise: [['dawn', 'gold', 'dusk', 'morning'], (a, v) => {
    sky(a); const x = a.range(220, 420); glow(a, x, 210, 420, a.p.light, 0.9); for (let i = 0; i < 9; i++) { const t = Math.PI * (1.08 + i * 0.105); a.add(path(`M${n(x)} 210L${n(x + Math.cos(t) * 620)} ${n(210 + Math.sin(t) * 620)}L${n(x + Math.cos(t + 0.05) * 620)} ${n(210 + Math.sin(t + 0.05) * 620)}Z`, '#ffffff', 'opacity=".16"')); }
    disc(a, x, 206, 62, false); if (v % 2) { ridge(a, 268, 80, mix(a.p.far, a.p.mid, 0.35), 0.5); mist(a, 268, 80, 0.6); ridge(a, 328, 70, a.p.far, 0.4); mist(a, 330, 70, 0.5); const top = ridge(a, 388, 60, a.p.near, 0.2, 1); const px = x < 320 ? 520 : 110; pine(a, px, top(px) + 8, 1.7, a.p.near); } else { water(a, 236, x); boat(a, x < 320 ? 480 : 150, 320, 0.7); reeds(a, x < 320 ? 60 : 580, 404, 14, 110, a.p.near); }
    flock(a, a.range(80, 180), a.range(60, 110), 6, a.p.near);
  }],
  boat: [[...DAY, 'night'], (a, v) => {
    sky(a); if (a.p.night) stars(a, 50, 150); const sx = a.range(100, 540); disc(a, sx, 80, 28); hills(a, 200, 0.5); water(a, 212, sx); boat(a, v % 2 ? 250 : 390, 306, 1.25, v % 4 !== 3);
    if (v % 3 === 0) for (let i = 0; i < 4; i++) pad(a, a.range(20, 620), a.range(350, 394), a.range(26, 48), '#55906a'); reeds(a, v % 2 ? 580 : 50, 408, 18, 150, mix(a.p.near, '#6f7a3f', 0.4)); flock(a, v % 2 ? 420 : 90, 120, 4, a.p.near);
  }],
  path: [['spring', 'morning', 'autumn', 'gold', 'dawn', 'mist'], (a, v) => {
    sky(a); disc(a, v % 2 ? 150 : 500, 80, 26); hills(a, 230, 0.4); const c = mix(a.p.far, a.p.near, 0.4); ridge(a, 278, 40, mix(c, '#8fae6a', 0.45), 0, 1); const tx = v % 2 ? 400 : 250; hall(a, tx, 262, 0.62); ridge(a, 312, 16, mix(c, '#8fae6a', 0.6), 0, 1); a.add(box(0, 306, W, 100, a.lin([[0, mix(c, '#9dbb74', 0.65)], [1, mix(a.p.near, '#7d9a52', 0.5)]])));
    steps(a, 300 + a.range(-60, 60), 384, tx, 272, 13, '#d9ccb0', v % 2 ? 70 : -70); const tc = a.p === PAL.autumn ? '#c9602f' : a.p === PAL.gold ? '#c99a35' : a.p === PAL.dawn ? '#e0a0ac' : '#6f9f58'; tree(a, 60, 340, 2, tc); tree(a, 585, 330, 1.8, mix(tc, '#ffffff', 0.1)); tree(a, 150, 296, 1, tc); tree(a, 510, 290, 0.9, tc); flowerDots(a, 330, 50, ['#ffffff', '#f3c66a', '#e78fa0']);
  }],
  bird: [['morning', 'spring', 'dawn', 'mist', 'autumn', 'gold'], (a, v) => {
    sky(a); disc(a, v % 2 ? 470 : 180, 130, 74, a.p === PAL.mist); const s = v % 2 ? 1 : -1, X = (x: number) => (s > 0 ? x : W - x); hills(a, 340, 0.3);
    branch(a, [[X(-10), 330], [X(140), 288], [X(290), 282], [X(430), 244], [X(560), 250]], 17, '#5d4636'); branch(a, [[X(300), 280], [X(380), 190], [X(420), 130]], 7, '#5d4636');
    const f = a.pick(['blossom', 'leaf']); for (let i = 0; i < 15; i++) { const [x, y] = a.pick([[430, 242], [560, 250], [410, 140], [385, 185], [120, 292], [500, 246], [340, 232]]); if (f === 'blossom') a.add(blossom(X(x) + a.range(-24, 24), y + a.range(-20, 14), a.range(9, 15), a.pick(['#f2b8c0', '#fbe0e0', '#e88f9f']), a.range(0, 70))); else a.add(at(X(x) + a.range(-10, 10), y, leaf(a.range(28, 44), 8, a.pick(['#7fa552', '#5b8a48', '#a9bf62'])), a.range(-150, 40))); }
    const c = a.pick(['#4f7fae', '#d07a3c', '#6f9f58', '#b85450', '#7b6fae']); const bird = path('M-58 10L-124 40L-118 24L-128 20L-56 -8Z', mix(c, '#1f2a36', 0.45)) + path('M-62 6C-60 -30 -14 -44 14 -52C18 -84 62 -90 72 -58C80 -30 58 22 14 30C-20 36 -52 26 -62 6Z', a.lin([[0, mix(c, '#ffffff', 0.18)], [1, c]])) + path('M66 -44C76 -10 46 26 10 30C-2 30 -14 26 -20 22C24 18 44 -14 44 -40Z', '#fbe9d0') + path('M-70 10C-52 -30 -8 -40 18 -22C10 8 -28 20 -70 10Z', mix(c, '#1f2a36', 0.3)) + line('M-52 4Q-24 0 2 -18M-40 10Q-14 6 8 -8', mix(c, '#ffffff', 0.35), 2) + path('M70 -62L92 -54L70 -48Z', '#e0a03a') + dot(52, -62, 5, '#1c1c1c') + dot(53.6, -63.6, 1.6, '#ffffff') + line('M4 30v16M20 28v16', '#8a5a34', 3);
    a.add(`<g transform="translate(${X(250)} 242) scale(${s * 1.12} 1.12)">${bird}</g>`);
  }],
  plum: [['mist', 'dawn', 'dusk', 'indigo', 'morning'], (a, v) => {
    sky(a); disc(a, v % 2 ? 460 : 190, 126, 66, v % 3 !== 0 || !!a.p.night); const X = (x: number) => (v % 2 ? x : W - x), c = a.p.night ? '#2a2030' : '#4d382f'; hills(a, 350, 0.4);
    branch(a, [[X(-10), 380], [X(90), 270], [X(210), 240], [X(330), 160], [X(480), 130], [X(600), 70]], 24, c); branch(a, [[X(200), 242], [X(330), 270], [X(450), 250], [X(540), 280]], 11, c); branch(a, [[X(100), 262], [X(130), 150], [X(190), 70]], 11, c); branch(a, [[X(340), 160], [X(370), 90], [X(360), 40]], 7, c);
    const cs = a.pick([['#e2566e', '#f08a98'], ['#fbeef0', '#f6d3da'], ['#f0a3b2', '#f9cdd3'], ['#f5e3a0', '#f0cf6a']]);
    for (const [x, y] of [[90, 266], [150, 118], [190, 68], [215, 236], [262, 214], [330, 158], [372, 92], [360, 42], [420, 140], [480, 130], [545, 98], [600, 70], [330, 270], [400, 256], [450, 250], [540, 280], [128, 170], [300, 182]]) { a.add(blossom(X(x) + a.range(-10, 10), y + a.range(-12, 8), a.range(14, 23), a.pick(cs), a.range(0, 72))); if (a.r() < 0.7) a.add(dot(X(x) + a.range(-34, 34), y + a.range(-26, 20), a.range(4, 7), cs[0])); }
    const snow = v % 2 === 0; for (let i = 0; i < (snow ? 60 : 16); i++) a.add(snow ? dot(a.range(0, W), a.range(0, H), a.range(1.2, 3.6), '#ffffff', 'opacity=".9"') : at(a.range(0, W), a.range(100, H), ell(0, 0, 7, 4.5, cs[1]), a.range(0, 180)));
  }],
  candle: [NIGHT.concat('dusk'), (a, v) => {
    a.add(box(0, 0, W, H, a.lin([[0, mix(a.p.top, '#1a1210', 0.35)], [1, mix(a.p.mid, '#3a2114', 0.55)]])), box(0, 300, W, 100, a.lin([[0, '#6b4128'], [1, '#321c12']])));
    const one = (x: number, y: number, h: number, w: number, bowl: boolean) => {
      glow(a, x, y - h - 26, 190 * (w / 24), '#ffc45c', 0.72); a.add(ell(x, y + 3, w * 2.6, w * 0.4, '#000000', 'opacity=".3"')); if (bowl) a.add(path(`M${n(x - w * 2.1)} ${n(y - w * 1.1)}Q${n(x - w * 1.5)} ${n(y + 2)} ${n(x)} ${n(y + 2)}Q${n(x + w * 1.5)} ${n(y + 2)} ${n(x + w * 2.1)} ${n(y - w * 1.1)}Z`, a.lin([[0, '#d9a94c'], [1, '#7a5320']])), ell(x, y - w * 1.1, w * 2.1, w * 0.45, '#f1cf7d'));
      a.add(box(x - w, y - h, w * 2, h - w * 0.6, a.lin([[0, '#fff3d2'], [1, '#d5a987']]), `rx="${n(w * 0.25)}"`), ell(x, y - h, w, w * 0.28, '#fffbe8'), line(`M${n(x)} ${n(y - h)}v-10`, '#3a2a20', 2.5), at(x, y - h - 6, path('M0 2C-17 -8 -12 -32 2 -56C14 -32 17 -8 0 2Z', a.lin([[0, '#fff0a8'], [0.6, '#ffb63c'], [1, '#f07a2c']])) + path('M0 0C-8 -6 -6 -18 1 -30C7 -18 8 -6 0 0Z', '#fffbe0'), a.range(-4, 4), w / 24));
    };
    const mid = a.range(270, 370), k = 1 + (v % 4); if (k > 1) one(mid - 165, 330, 84, 17, false); if (k > 2) one(mid + 160, 326, 60, 17, false); one(mid, 356, k === 1 ? 120 : 140, 26, v % 2 === 0); if (k > 3) { one(mid - 245, 318, 44, 12, true); one(mid + 235, 318, 40, 12, true); }
    if (k === 1) { lotus(a, mid + (v % 2 ? 150 : -150), 372, 0.7); } for (let i = 0; i < 14; i++) a.add(dot(a.range(30, 610), a.range(20, 260), a.range(1, 2.4), '#ffd98a', 'opacity=".5"'));
  }],
  cloud: [DAY.concat('indigo'), (a, v) => {
    sky(a); if (a.p.night) stars(a, 50, 200); disc(a, a.range(200, 440), a.range(80, 120), 44); ridge(a, 250, 120, mix(a.p.far, a.p.mid, 0.3), 1); if (v % 3 === 0) pagoda(a, v % 2 ? 480 : 150, 262, 0.72, 5); const c = a.p.night ? '#c5bcdc' : '#ffffff', e = mix(a.p.far, '#c9a24a', 0.35);
    for (const [y, k, s] of [[252, 5, 0.8], [306, 5, 1.05], [366, 5, 1.35]]) for (let i = 0; i < k; i++) curlCloud(a, i * (W / (k - 1)) + a.range(-30, 30), y + a.range(-12, 12), s * a.range(0.85, 1.12), mix(c, a.p.low, a.range(0, 0.35)), e);
    curlCloud(a, v % 2 ? 110 : 530, a.range(70, 130), 0.55, c, e); if (v % 2) flock(a, 300, 60, 4, a.p.near);
  }],
  pagoda: [[...DAY, 'night'], (a, v) => {
    sky(a); if (a.p.night) stars(a, 60, 200); const x = v % 2 ? 400 : 240; disc(a, x + (v % 2 ? -190 : 190), 96, 36); hills(a, 280, 0.6); const tiers = 4 + (v % 4); pagoda(a, x, 352, [1.5, 1.32, 1.14, 1][v % 4], tiers, '#46505c', '#b0533f'); a.add(path('M0 356Q320 330 640 360V400H0Z', mix(a.p.near, '#4a6a3f', 0.4)));
    const tc = a.p === PAL.autumn ? '#c9602f' : a.p === PAL.gold ? '#c9952f' : a.p === PAL.dawn ? '#e3a3b0' : mix('#5f9159', a.p.near, 0.35); for (const [dx, s] of [[-190, 1.7], [-120, 1.2], [115, 1.35], [180, 1.9], [250, 1.3], [-260, 1.4]]) tree(a, x + dx, 372 + a.range(-6, 10), s, mix(tc, '#ffffff', a.range(0, 0.15))); flock(a, v % 2 ? 90 : 430, 170, 4, a.p.near); mist(a, 392, 40, 0.5);
  }],
  stars: [NIGHT, (a, v) => {
    sky(a); const t = a.range(-35, -15); a.add(at(320, 160, ell(0, 0, 430, 60, a.rad([[0, '#cfd6ff', 0.5], [0.6, '#b7a8e0', 0.2], [1, '#b7a8e0', 0]])) + ell(60, 8, 250, 24, a.rad([[0, '#fff2d0', 0.42], [1, '#fff2d0', 0]])), t)); stars(a, 260, 320);
    const spark = (x: number, y: number, s: number) => at(x, y, path('M0 -12Q1.4 -1.4 12 0Q1.4 1.4 0 12Q-1.4 1.4 -12 0Q-1.4 -1.4 0 -12Z', '#fffbe6'), 0, s); for (let i = 0; i < 9; i++) a.add(spark(a.range(20, 620), a.range(20, 230), a.range(0.5, 1.2)));
    if (v % 3 === 0) { const x = a.range(300, 560); a.add(line(`M${n(x)} 60L${n(x - 130)} 118`, a.lin([[0, '#fff', 0], [1, '#fff', 0.95]], `gradientUnits="userSpaceOnUse" x1="${n(x)}" y1="60" x2="${n(x - 130)}" y2="118"`), 2.6)); }
    ridge(a, 350, 90, mix(a.p.far, a.p.near, 0.35), 0.7); const top = ridge(a, 396, 56, a.p.near, 0.1, 1.2); const px = v % 2 ? 150 : 480; if (v % 2) { person(a, px, top(px) + 14, 0.62, 'monk', '#c98a45', false); pine(a, 560, top(560) + 8, 2, a.p.near); } else { hall(a, px, top(px) + 12, 0.72, a.p.near, mix('#a8493a', a.p.near, 0.5)); pine(a, 90, top(90) + 8, 1.8, a.p.near); }
  }],
  river: [['spring', 'morning', 'gold', 'autumn', 'dawn', 'dusk'], (a, v) => {
    sky(a); const sx = v % 2 ? 420 : 220; disc(a, sx, 84, 30); hills(a, 218, 0.7); const g = mix(a.p.near, '#86a455', 0.5); a.add(box(0, 226, W, 180, a.lin([[0, mix(g, a.p.low, 0.55)], [1, g]]))); const m = v % 2 ? 1 : -1, X = (x: number) => 320 + (x - 320) * m;
    const d = `M${X(420)} 226C${X(330)} 240 ${X(250)} 246 ${X(300)} 262C${X(380)} 284 ${X(520)} 284 ${X(430)} 316C${X(330)} 346 ${X(120)} 340 ${X(60)} 410H${X(470)}C${X(480)} 360 ${X(620)} 344 ${X(560)} 300C${X(510)} 268 ${X(350)} 268 ${X(350)} 254C${X(352)} 242 ${X(420)} 238 ${X(436)} 226Z`;
    a.add(path(d, a.lin([[0, mix(a.p.water, '#ffffff', 0.55)], [1, mix(a.p.water, '#4f8794', 0.4)]]), `stroke="${mix(g, '#ffffff', 0.4)}" stroke-width="3"`)); for (const [x, y, w] of [[330, 262, 40], [470, 296, 60], [400, 330, 80], [250, 362, 110], [330, 384, 120], [180, 388, 80]]) a.add(line(`M${X(x)} ${y}q${n((w / 2) * m)} -5 ${n(w * m)} 0`, '#ffffff', 2, 'opacity=".7"'));
    const tc = a.p === PAL.autumn ? '#c9602f' : a.p === PAL.gold ? '#c9952f' : a.p === PAL.dawn ? '#e0a0ac' : '#6f9f58'; for (const [x, y, s] of [[150, 268, 0.8], [200, 262, 0.6], [560, 262, 0.7], [600, 276, 1], [90, 312, 1.3], [590, 380, 1.8]]) tree(a, X(x), y, s, tc); for (const [x, y] of [[520, 392], [90, 398]]) reeds(a, X(x), y, 8, 50, mix(g, '#3a5a2a', 0.4)); flowerDots(a, 340, 26, ['#ffffff', '#f3c66a']); flock(a, X(120), 120, 4, a.p.near);
  }],
  maple: [['autumn', 'gold', 'dawn', 'dusk', 'mist'], (a, v) => {
    sky(a); glow(a, v % 2 ? 460 : 180, 120, 280, a.p.light, 0.8); hills(a, 320, 0.4); if (v % 3 === 0) water(a, 330); const X = (x: number) => (v % 2 ? x : W - x); branch(a, [[X(-10), 40], [X(150), 84], [X(310), 76], [X(450), 120], [X(590), 110]], 14, '#54382c'); branch(a, [[X(180), 84], [X(260), 160], [X(350), 190]], 7, '#54382c');
    const ml = (c: string) => path('M0 26C-3 14 -4 8 -5 4C-14 12 -24 12 -30 8C-26 2 -20 -2 -14 -5C-24 -8 -36 -12 -40 -20C-30 -24 -20 -20 -12 -16C-14 -26 -8 -40 0 -50C8 -40 14 -26 12 -16C20 -20 30 -24 40 -20C36 -12 24 -8 14 -5C20 -2 26 2 30 8C24 12 14 12 5 4C4 8 3 14 0 26Z', c, `stroke="${mix(c, '#5a1a10', 0.35)}" stroke-width=".9"`) + line('M0 26V-42M0 -2L-32 -17M0 -2L32 -17M0 2L-22 7M0 2L22 7', mix(c, '#ffe0a0', 0.5), 1.1, 'opacity=".75"');
    const cs = ['#cf4a2a', '#e07a2e', '#b8352a', '#e8a63c', '#d85f35']; for (const [x, y] of [[30, 56], [90, 74], [150, 96], [205, 70], [262, 90], [310, 88], [365, 80], [420, 124], [480, 106], [540, 132], [590, 104], [230, 140], [275, 176], [350, 200], [318, 168], [130, 50]]) a.add(at(X(x) + a.range(-10, 10), y + a.range(8, 26), ml(a.pick(cs)), a.range(120, 240), a.range(0.62, 1.1)));
    for (let i = 0; i < 7; i++) a.add(at(a.range(30, 610), a.range(230, 380), ml(a.pick(cs)), a.range(0, 360), a.range(0.34, 0.62)));
  }],
  incense: [['indigo', 'gold', 'mist', 'autumn', 'teal', 'dusk'], (a, v) => {
    a.add(box(0, 0, W, H, a.lin([[0, mix(a.p.top, '#6a4a34', 0.2)], [1, mix(a.p.mid, '#e8c890', a.p.night ? 0.1 : 0.3)]]))); glow(a, 320, 170, 330, a.p.light, a.p.night ? 0.32 : 0.8); a.add(box(0, 324, W, 80, a.lin([[0, '#7f3a2a'], [0.12, '#64291d'], [1, '#431a13']])), line('M0 338H640', '#d9ae52', 2, 'opacity=".7"'));
    const g = a.lin([[0, '#5a3f1c'], [0.3, '#dcb560'], [0.55, '#9a7430'], [1, '#4a3416']], 'x1="0" y1="0" x2="1" y2="0"'), x = a.range(270, 370); smoke(a, x, 188, 190, a.p.night ? '#e6e2f2' : '#ffffff', 3, 9);
    for (const [dx, r] of [[-14, -5], [0, 0], [14, 5]]) a.add(at(x + dx, 246, line('M0 0V-62', '#8a4a2c', 3) + dot(0, -64, 3.4, '#ff7a3c') + dot(0, -64, 8, '#ffb060', 'opacity=".35"'), r));
    let b = path('M-78 -66Q-104 -84 -96 -46M78 -66Q104 -84 96 -46', 'none', 'stroke="#a8803a" stroke-width="9" stroke-linecap="round"') + path('M-86 -70H86Q84 -8 0 -6Q-84 -8 -86 -70Z', g) + ell(0, -72, 88, 13, '#e6c472') + ell(0, -71, 74, 9, '#8f8474') + line('M-80 -48Q0 -34 80 -48', '#f0d890', 2.5, 'opacity=".7"') + path('M-54 -12L-64 22H-46L-36 -8ZM54 -12L64 22H46L36 -8ZM-9 -8H9V24H-9Z', g); b += `<g fill="none" stroke="#f3dc98" stroke-width="2.4" opacity=".85"><path d="M-26 -24c-10 -2 -10 -16 0 -15c8 1 7 11 0 10M26 -24c10 -2 10 -16 0 -15c-8 1 -7 11 0 10M-10 -26q10 -12 20 0"/></g>`; a.add(ell(x, 352, 100, 10, '#1f0c08', 'opacity=".4"'), at(x, 330, b, 0, 1.12));
    if (v % 2) { lotus(a, x - 190, 356, 0.6); lotus(a, x + 190, 356, 0.6); } else { for (const s of [-1, 1]) a.add(at(x + s * 180, 352, path('M-32 -20Q-28 0 0 0Q28 0 32 -20Z', '#d8c39a') + [[-14, -26], [14, -26], [0, -32], [0, -46]].map(([q, y]) => dot(q, y, 13, a.rad([[0, '#ffc777'], [1, '#d9762a']], 'cx=".35" cy=".3" r=".8"'))).join(''))); }
  }],
  orchid: [['spring', 'mist', 'morning', 'dawn', 'gold'], (a, v) => {
    a.add(box(0, 0, W, H, a.lin([[0, mix(a.p.mid, '#f6efdc', 0.5)], [1, mix(a.p.low, '#e9dcc0', 0.35)]]))); const m = v % 2 ? 1 : -1, x = 320 - m * a.range(40, 90); a.add(dot(x + m * 150, 150, 104, a.p.mid, 'opacity=".75"')); const c = '#5f8a58';
    a.add(box(0, 340, W, 60, a.lin([[0, '#b18a62'], [1, '#8a6544']])), ell(x, 358, 74, 9, '#3a2418', 'opacity=".35"'));
    for (let i = 0; i < 13; i++) { const s = (i - 6) / 6, len = a.range(170, 250), w = a.range(5, 9), ex = s * len + m * 30, ey = -len * (1 - Math.abs(s) * 0.62) + Math.abs(s) * 60; a.add(at(x, 292, path(`M${n(-w / 2)} 0Q${n(ex * 0.35)} ${n(ey * 1.05)} ${n(ex)} ${n(ey)}Q${n(ex * 0.35 + w)} ${n(ey * 1.05 + w)} ${n(w / 2)} 0Z`, mix(c, i % 2 ? '#a5c07a' : '#2f5a3c', a.range(0.1, 0.45))))); }
    const f = a.pick(['#f6e7ef', '#d8a5cf', '#f1df9a', '#e3c0dc']); const flower = [0, 72, 144, 216, 288].map((t) => at(0, 0, petal(t % 144 ? 9 : 11, 32, a.lin([[0, f], [1, mix(f, '#8a5a90', 0.3)]]), `stroke="${mix(f, '#7a3a70', 0.5)}" stroke-width=".7"`), t)).join('') + path('M-6 0Q-10 14 0 18Q10 14 6 0Z', '#b0487c') + dot(0, 0, 3.5, '#f3cf5a');
    a.add(at(x, 292, line(`M0 0Q${m * 30} -150 ${m * 150} -190`, '#7d9a5c', 3.6))); for (const [t, s] of [[0.42, 0.95], [0.58, 1.1], [0.74, 1.2], [0.88, 1], [1, 0.75]]) { const q = 1 - t; a.add(at(x + 2 * q * t * m * 30 + t * t * m * 150, 292 - 2 * q * t * 150 - t * t * 190 + (t * 10) % 7, flower, a.range(-25, 25), s * 1.12)); }
    const pc = a.pick(['#7f9f97', '#a85a44', '#5d7fa0', '#8a7a68']); a.add(at(x, 356, path('M-58 -72H58L42 0H-42Z', a.lin([[0, mix(pc, '#ffffff', 0.4)], [0.5, pc], [1, mix(pc, '#000000', 0.3)]], 'x1="0" y1="0" x2="1" y2="0"')) + box(-64, -84, 128, 15, mix(pc, '#ffffff', 0.18), 'rx="3"'))); if (v % 3 === 0) a.add(at(x + m * 200, 356, path('M-30 -26Q-28 0 0 0Q28 0 30 -26Z', mix(pc, '#ffffff', 0.3)) + ell(0, -26, 30, 7, '#a8823a')));
  }],
  butterfly: [['spring', 'morning', 'dawn', 'gold'], (a, v) => {
    sky(a); for (let i = 0; i < 16; i++) a.add(dot(a.range(0, W), a.range(0, H), a.range(14, 46), a.pick([a.p.light, '#ffffff', mix(a.p.far, '#ffffff', 0.4)]), 'opacity=".3"')); const g = '#6f9f58'; for (let i = 0; i < 30; i++) { const x = a.range(-10, 650); a.add(line(`M${n(x)} 410q${n(a.range(-14, 14))} ${n(-a.range(40, 90))} ${n(a.range(-30, 30))} ${n(-a.range(80, 160))}`, mix(g, a.pick(['#ffffff', '#2f5a3c']), a.range(0.1, 0.45)), a.range(2, 4.5))); }
    const fc = a.pick(['#f2a03c', '#e8718a', '#fff3e0', '#b48ad8']); const daisy = (x: number, y: number, s: number) => a.add(line(`M${n(x)} 410Q${n(x + 12)} ${n(y + 80)} ${n(x)} ${n(y)}`, mix(g, '#2f5a3c', 0.3), 5 * s), at(x, y, Array.from({ length: 12 }, (_, i) => at(0, 0, petal(8, 42, i % 2 ? fc : mix(fc, '#ffffff', 0.35)), i * 30)).join('') + dot(0, 0, 13, '#e0a63e') + dot(-3, -3, 7, '#f5cf72'), 0, s)); const fx = v % 2 ? 230 : 420; daisy(fx, 262, 1.25); daisy(fx + (v % 2 ? 210 : -210), 310, 0.95); daisy(fx + (v % 2 ? 320 : -320), 280, 0.7); daisy(fx + (v % 2 ? -150 : 150), 330, 0.8);
    const wing = (c: string) => { const e = mix(c, '#2a1a30', 0.72), w1 = a.lin([[0, mix(c, '#ffffff', 0.35)], [1, c]]); return path('M0 -6C16 -66 84 -86 96 -56C102 -30 52 4 0 2Z', w1, `stroke="${e}" stroke-width="4.5"`) + path('M0 2C44 4 78 26 62 52C44 72 8 40 0 8Z', mix(c, '#ffffff', 0.18), `stroke="${e}" stroke-width="4"`) + line('M4 -6Q40 -44 84 -60M4 -3Q48 -26 88 -40M6 8Q32 24 52 48', e, 1.4, 'opacity=".6"') + dot(74, -52, 6, '#fff3d6') + dot(48, 40, 6, '#fff3d6') + dot(84, -36, 3.4, '#fff3d6'); };
    const fly = (x: number, y: number, s: number, r: number, c: string) => a.add(at(x, y, wing(c) + `<g transform="scale(-.82 1)">${wing(c)}</g>` + ell(0, 6, 4.4, 28, '#3a2a30') + dot(0, -24, 5.4, '#3a2a30') + line('M-2 -28Q-10 -48 -20 -52M2 -28Q10 -48 20 -52', '#3a2a30', 1.8), r, s)); const bc = ['#f0913a', '#5d8fd0', '#e8c13c', '#c96fb0', '#58b0a0']; fly(fx + (v % 2 ? 40 : -40), 148, 1.25, v % 2 ? 22 : -22, bc[v % 5]); fly(v % 2 ? 500 : 130, 100, 0.55, -30, bc[(v + 2) % 5]); if (v % 3 === 0) fly(320, 60, 0.36, 40, bc[(v + 1) % 5]);
  }],
};
export const MOTIFS = Object.keys(ART);

/** the picture for one day of the wisdom calendar */
export function wisdomArt(motif: string, day: number, label = ''): string {
  const [pals, draw] = ART[motif] ?? ART.lotus, r = rng(day * 7919 + motif.length * 31); r(); const a = new Pen(r, PAL[pals[Math.floor(((day * 0.61803399) % 1) * pals.length)]]); draw(a, Math.floor(r() * 60));
  // about half the days face the other way (not the bell: it carries a word)
  if (motif !== 'bell' && r() < 0.5) a.out = [`<g transform="translate(${W} 0) scale(-1 1)">`, ...a.out, '</g>'];
  return a.svg(label);
}

// ------------------------------------------------------------------ people: small storybook figures, drawn simply and with respect
type Who = 'monk' | 'nun' | 'layman' | 'laywoman' | 'boy' | 'girl' | 'king' | 'brahmin' | 'merchant' | 'goddess' | 'bodhisattva' | 'ascetic' | 'couple' | 'sudhana';
/** stands with the feet at (x, y); about 150 units tall at scale 1 */
function person(a: Pen, x: number, y: number, s: number, who: Who, robe: string, left: boolean) {
  if (who === 'couple') { person(a, x + 34 * s, y, s * 1.06, 'girl', mix(robe, '#c96f8a', 0.5), left); person(a, x - 34 * s, y, s * 1.06, 'boy', robe, left); return; } // chapter 51: the boy and the girl
  const skin = who === 'ascetic' ? '#c99770' : '#ecc7a2', hair = '#2c2623', dark = mix(robe, '#2a1a14', 0.35), pale = mix(robe, '#ffffff', 0.45), gold = '#e2b84f'; const small = who === 'boy' || who === 'girl' || who === 'sudhana'; let o = '';
  const holy = who === 'bodhisattva' || who === 'goddess';
  if (holy) o += dot(0, -128, 40, a.rad([[0, '#fff6cf', 0.95], [0.7, '#ffe49a', 0.6], [1, '#ffe49a', 0.15]])) + `<circle cx="0" cy="-128" r="39" fill="none" stroke="${gold}" stroke-width="2"/>`;
  if (who === 'goddess') o += line('M-34 -92C-82 -120 -70 -40 -58 -12M34 -92C82 -120 70 -40 58 -12', pale, 7, 'opacity=".85"');
  if (['laywoman', 'girl', 'goddess', 'bodhisattva'].includes(who)) o += path(`M-20 -134C-26 -106 -24 -88 -17 -76H17C24 -88 26 -106 20 -134Z`, hair);
  // robe, collar and sleeves joined before the chest
  o += path('M-16 -106C-34 -84 -32 -40 -44 -2Q0 10 44 -2C32 -40 34 -84 16 -106Z', a.lin([[0, mix(robe, '#ffffff', 0.18)], [1, robe]])) + line('M-16 -40Q-20 -18 -26 0M16 -40Q20 -18 26 0M0 -46V4', dark, 1.6, 'opacity=".45"') + path('M-13 -107L0 -82L13 -107L6 -110H-6Z', who === 'monk' || who === 'nun' ? '#f2dfb8' : pale);
  o += path('M-24 -92C-42 -70 -34 -52 -4 -58L-2 -72Z', dark) + path('M24 -92C42 -70 34 -52 4 -58L2 -72Z', mix(dark, robe, 0.4)) + path('M-5 -58Q-6 -78 0 -86Q6 -78 5 -58Z', skin);
  if (who === 'monk' || who === 'nun' || who === 'ascetic') o += path('M18 -106C6 -80 -16 -62 -36 -50L-34 -36C-8 -48 20 -70 26 -98Z', who === 'ascetic' ? '#d9c7a0' : mix(robe, '#8a2a1a', 0.5), 'opacity=".9"');
  // head
  o += box(-5, -116, 10, 12, mix(skin, '#a06a4a', 0.2)) + ell(0, -128, 16, 18, skin) + ell(-16, -126, 3, 5, skin) + ell(16, -126, 3, 5, skin);
  o += line('M-9 -127q3 2.4 6 0M3 -127q3 2.4 6 0', '#4a342a', 1.6) + line('M-3.6 -118.5q3.6 2.6 7.2 0', '#a8523f', 1.6) + ell(-9, -121, 3.4, 2, '#e79a86', 'opacity=".5"') + ell(9, -121, 3.4, 2, '#e79a86', 'opacity=".5"');
  const cap = path('M-17 -128C-19 -152 19 -152 17 -128C12 -140 -12 -140 -17 -128Z', hair);
  switch (who) {
    case 'monk': o += path('M-15 -134C-12 -150 12 -150 15 -134C8 -141 -8 -141 -15 -134Z', '#b6a89a', 'opacity=".55"'); break;
    case 'nun': o += path('M-19 -122C-22 -154 22 -154 19 -122L15 -132C10 -142 -10 -142 -15 -132Z', mix(robe, '#ffffff', 0.35)); break;
    case 'layman': o += cap + dot(0, -150, 7, hair) + box(-8, -147, 16, 3.4, robe, 'rx="1.5"'); break;
    case 'laywoman': o += cap + ell(0, -152, 12, 8, hair) + dot(11, -146, 3.4, '#e8718a') + dot(16, -142, 2.6, '#f4a6b4'); break;
    case 'boy': case 'sudhana': o += path('M-16 -132C-14 -150 14 -150 16 -132C6 -139 -6 -139 -16 -132Z', hair) + dot(-13, -149, 7, hair) + dot(13, -149, 7, hair) + line('M-18 -145h10M8 -145h10', who === 'sudhana' ? '#e0483a' : robe, 3); break;
    case 'girl': o += cap + dot(-17, -142, 7, hair) + dot(17, -142, 7, hair) + dot(-17, -135, 3, '#f0a03c') + dot(17, -135, 3, '#f0a03c'); break;
    case 'king': o += cap + path('M-18 -140L-20 -164L-9 -152L0 -170L9 -152L20 -164L18 -140Z', gold, 'stroke="#a97a24" stroke-width="1.2"') + dot(0, -150, 3.4, '#c9402f') + path('M-8 -114Q0 -100 8 -114Q0 -109 -8 -114Z', hair) + line('M-28 -88Q0 -66 28 -88', gold, 4); break;
    case 'brahmin': o += path('M-17 -130C-19 -154 19 -154 17 -130C12 -142 -12 -142 -17 -130Z', '#d9d5cc') + ell(0, -154, 8, 9, '#d9d5cc') + path('M-12 -120Q-10 -84 0 -80Q10 -84 12 -120Q0 -110 -12 -120Z', '#efece4') + line('M-22 -96Q0 -40 28 -36', '#f6f1e2', 3); break;
    case 'merchant': o += path('M-20 -134C-22 -160 22 -164 21 -136Q0 -146 -20 -134Z', mix(robe, '#ffffff', 0.25)) + line('M-18 -142Q0 -154 19 -146', gold, 3.4) + path('M-10 -115Q0 -104 10 -115Q0 -111 -10 -115Z', hair) + at(38, -30, path('M-12 0Q-18 22 0 24Q18 22 12 0Q0 6 -12 0Z', '#b98a45') + line('M-10 0H10', '#7a5424', 3)); break;
    case 'goddess': o += cap + ell(-9, -152, 8, 10, hair) + ell(9, -152, 8, 10, hair) + dot(0, -146, 4, gold) + line('M-14 -140Q0 -148 14 -140', gold, 2.6); break;
    case 'bodhisattva': o += cap + ell(0, -155, 9, 11, hair) + path('M-17 -138L-14 -154L-6 -146L0 -160L6 -146L14 -154L17 -138Q0 -146 -17 -138Z', gold) + dot(0, -148, 2.8, '#d2503c') + dot(0, -134, 1.8, '#d2503c') + line('M-14 -100Q0 -84 14 -100M-16 -96Q0 -72 16 -96', gold, 2.4); break;
    case 'ascetic': o += path('M-18 -122C-24 -156 24 -156 18 -122C12 -142 -12 -142 -18 -122Z', '#8a7f74') + ell(0, -156, 9, 10, '#8a7f74') + path('M-11 -119Q-8 -92 0 -90Q8 -92 11 -119Q0 -110 -11 -119Z', '#a59a8e') + line('M46 -140V2', '#7d5636', 4); break;
  }
  if (who === 'sudhana') o += path('M-22 -88C-62 -86 -60 -52 -74 -40M22 -88C62 -86 58 -58 72 -50', 'none', 'stroke="#e8604a" stroke-width="6" stroke-linecap="round" opacity=".9"');
  if (holy) lotusSeat(a, x, y + 4 * s, s);
  const k = s * (small ? 0.68 : 1); a.add(`<g transform="translate(${n(x)} ${n(y)}) scale(${Math.round((left ? -k : k) * 1000) / 1000} ${Math.round(k * 1000) / 1000})">${ell(0, 1, 46, 6, '#1d1a14', 'opacity=".25"')}${o}</g>`);
}
function lotusSeat(a: Pen, x: number, y: number, s: number) { const g = a.lin([[0, '#e58fa8'], [1, '#fff1ee']]); let o = ''; for (const q of [-60, -40, -20, 0, 20, 40, 60]) o += at(q * 0.95, 10, petal(16, 26, g, 'stroke="#c76a88" stroke-width=".8"'), q * 0.7); a.add(at(x, y, o, 0, s)); }

// ------------------------------------------------------------------ the pilgrimage of Sudhana
const SCENE: Record<string, [string[], Motif]> = {
  sea: [['morning', 'dawn', 'dusk'], (a, v) => { sky(a); disc(a, v % 2 ? 480 : 170, 90, 34); water(a, 200, v % 2 ? 480 : 170); for (let i = 0; i < 4; i++) a.add(line(`M-10 ${226 + i * 22}${'q20 -14 40 0t40 0'.repeat(9)}`, '#ffffff', 2.4, 'opacity=".5"')); boat(a, 320, 236, 0.55, false); a.add(path('M0 330Q160 300 320 322T640 312V400H0Z', a.lin([[0, '#f1dfb8'], [1, '#d3b683']]))); flock(a, 260, 80, 4, a.p.near); }],
  mountain: [['mist', 'morning', 'dawn', 'gold'], (a) => { sky(a); disc(a, a.range(260, 380), 70, 26); ridge(a, 230, 190, mix(a.p.far, a.p.mid, 0.45), 1); mist(a, 230, 90, 0.6); ridge(a, 300, 130, a.p.far, 0.9); mist(a, 300, 70, 0.55); a.add(path('M0 330Q200 296 640 334V400H0Z', a.lin([[0, mix(a.p.near, '#9aa876', 0.5)], [1, a.p.near]]))); pine(a, 40, 344, 1.9, a.p.near); pine(a, 602, 348, 2.2, a.p.near); pine(a, 322, 326, 0.8, a.p.near); }],
  city: [['gold', 'dawn', 'morning', 'dusk', 'spring'], (a, v) => { sky(a); disc(a, 330, 80, 26); ridge(a, 230, 50, mix(a.p.far, a.p.mid, 0.4), 0.3); for (let i = 0; i < 9; i++) { const h = a.range(50, 120), x = i * 76 - 10, c = a.pick(['#dcb68a', '#cf9b74', '#e6cda4', '#c08a68']); a.add(box(x, 300 - h, 66, h + 20, c)); for (let j = 0; j < 2; j++) a.add(box(x + 12 + j * 26, 316 - h, 14, 20, mix(c, '#5a3320', 0.55), 'rx="7"')); if (i % 2) a.add(at(x + 33, 300 - h, roof(40, 20, '#7a4b3a'))); else a.add(path(`M${n(x + 8)} ${n(300 - h)}Q${n(x + 33)} ${n(250 - h)} ${n(x + 58)} ${n(300 - h)}Z`, '#c2683f')); } a.add(box(0, 306, W, 100, a.lin([[0, '#e5cfa4'], [1, '#c5a675']])));
    if (v % 3 === 1) { a.add(box(0, 252, W, 62, '#b98a62')); for (let x = 0; x < W; x += 32) a.add(box(x, 240, 18, 14, '#b98a62')); a.add(line('M0 272H640M0 292H640', '#9a6e4a', 1.5, 'opacity=".5"'), path('M280 314V268Q320 232 360 268V314Z', '#5f3f2a')); hall(a, 320, 246, 0.62); }
    if (v % 3 === 2) { a.add(box(0, 292, W, 42, a.lin([[0, mix(a.p.water, '#ffffff', 0.3)], [1, mix(a.p.water, '#4f8794', 0.45)]]))); for (let i = 0; i < 10; i++) a.add(line(`M${n(a.range(0, 600))} ${n(a.range(300, 328))}q18 -3 36 0`, '#ffffff', 1.4, 'opacity=".6"')); boat(a, 320, 312, 0.5); a.add(box(0, 330, W, 8, '#a98a62')); tree(a, 40, 340, 1.5, '#7fa962'); tree(a, 604, 340, 1.6, '#e3a3b0'); } }],
  palace: [['gold', 'dawn', 'dusk'], (a) => { sky(a); glow(a, 320, 130, 300, a.p.light, 0.8); hall(a, 320, 306, 2.1, '#a8782c', '#b8463a'); a.add(box(0, 300, W, 100, a.lin([[0, '#d9c39c'], [1, '#b0946a']]))); for (const x of [36, 604]) { a.add(box(x - 13, 40, 26, 276, a.lin([[0, '#cf5a44'], [1, '#8d2f24']], 'x1="0" y1="0" x2="1" y2="0"')), box(x - 20, 306, 40, 14, '#c9a24a'), box(x - 20, 34, 40, 10, '#c9a24a')); lantern(a, x + (x < 300 ? 44 : -44), 100, 0.5); } a.add(path('M0 0H640V26Q560 58 480 26Q400 58 320 26Q240 58 160 26Q80 58 0 26Z', '#b8463a'), line('M0 26Q80 58 160 26Q240 58 320 26Q400 58 480 26Q560 58 640 26', '#e2b84f', 3)); }],
  forest: [['spring', 'morning', 'gold'], (a) => { sky(a); glow(a, 320, 110, 290, a.p.light, 0.9); for (let i = 0; i < 9; i++) tree(a, a.range(0, W), 296, a.range(1.6, 2.5), mix('#7fa565', a.p.mid, 0.5)); mist(a, 280, 120, 0.4); a.add(box(0, 300, W, 100, a.lin([[0, '#a9bd78'], [1, '#6d8a4c']]))); for (const x of [10, 70, 574, 636]) { a.add(path(`M${x - 13} 340Q${x - 6} 200 ${x - 9} -10H${x + 11}Q${x + 6} 200 ${x + 17} 340Z`, a.lin([[0, '#8a6547'], [1, '#54392a']], 'x1="0" y1="0" x2="1" y2="0"'))); } for (let i = 0; i < 26; i++) a.add(dot(i < 13 ? a.range(-20, 170) : a.range(470, 660), a.range(-20, 84), a.range(24, 44), mix('#5f8f4c', a.pick(['#b6cf72', '#2f5f3a']), a.range(0, 0.5)))); flowerDots(a, 330, 34, ['#ffffff', '#f3c66a', '#e78fa0']); }],
  garden: [['spring', 'dawn', 'morning'], (a) => { sky(a); hills(a, 230, 0.3); a.add(box(0, 262, W, 140, a.lin([[0, '#bcd08c'], [1, '#7fa05a']])), box(0, 236, W, 32, '#f2e8d4'), box(0, 230, W, 9, '#6b655c')); for (const x of [70, 180, 460, 575]) tree(a, x, 290 + a.range(-4, 14), a.range(1.3, 1.8), a.pick(['#e9a3b2', '#f0c2c8', '#7fa962'])); a.add(ell(320, 300, 120, 20, mix(a.p.water, '#6fb0b0', 0.4)), ell(320, 300, 120, 20, 'none', 'stroke="#cfc4ae" stroke-width="6"')); lotus(a, 292, 300, 0.32); lotus(a, 352, 304, 0.26); flowerDots(a, 326, 90, ['#f5f0e0', '#f3c66a', '#e8718a', '#b48ad8']); }],
  night: [['night', 'indigo', 'teal'], (a, v) => { sky(a); stars(a, 150, 280); const k = v % 4, mx = [150, 300, 560, 330][k]; disc(a, mx, k === 2 ? 70 : 84, k % 2 ? 38 : 46); ridge(a, 270, 90, a.p.far, 0.6);
    if (k === 0) water(a, 250, mx); if (k === 1) { pagoda(a, 96, 318, 0.95, 5, a.p.near, mix('#a8493a', a.p.near, 0.4)); hall(a, 330, 316, 0.8, a.p.near, mix('#a8493a', a.p.near, 0.4)); hall(a, 575, 316, 0.8, a.p.near, mix('#a8493a', a.p.near, 0.4)); }
    a.add(path(k === 0 ? 'M0 340Q320 316 640 344V400H0Z' : 'M0 312Q320 288 640 316V400H0Z', a.lin([[0, mix(a.p.near, '#5a7a90', 0.35)], [1, a.p.near]])));
    if (k === 0) { for (const [x, q] of [[60, 0.5], [320, 0.42], [585, 0.55]]) { pad(a, x, 306, 40, '#3f7a68'); lotus(a, x, 302, q, '#d99ac0'); } } if (k === 2) for (const [x, q] of [[60, 2.2], [150, 1.3], [330, 1.2], [590, 2.1]]) tree(a, x, 336, q, mix('#e9a3b8', a.p.mid, 0.25)); if (k === 3) { pine(a, 44, 336, 2, a.p.near); pine(a, 600, 340, 1.8, a.p.near); } for (let i = 0; i < 22; i++) glow(a, a.range(10, 630), a.range(230, 380), a.range(5, 11), '#ffe79a', 0.95); }],
  river: [['morning', 'spring', 'gold'], (a) => { sky(a); disc(a, 320, 78, 26); hills(a, 224, 0.5); water(a, 230, 320); a.add(path('M0 324Q180 298 330 326T640 310V400H0Z', a.lin([[0, '#c9cf98'], [1, '#8ba05f']]))); reeds(a, 34, 356, 12, 110, '#6d8650'); reeds(a, 606, 352, 12, 100, '#6d8650'); boat(a, 330, 262, 0.5); }],
  temple: [['gold', 'mist', 'dusk', 'morning'], (a) => { sky(a); disc(a, 480, 76, 26); hills(a, 240, 0.4); pagoda(a, 118, 306, 1, 5); hall(a, 380, 306, 1.45); a.add(box(0, 302, W, 100, a.lin([[0, '#ddd0b2'], [1, '#b8a582']]))); smoke(a, 320, 316, 110, '#ffffff', 2, 5); a.add(at(320, 336, path('M-26 -20H26Q24 0 0 0Q-24 0 -26 -20ZM-16 -3L-20 9H-12ZM16 -3L20 9H12Z', '#8a6a2c'))); pine(a, 600, 330, 1.8, a.p.near); }],
  market: [['gold', 'autumn', 'morning'], (a) => { sky(a); hills(a, 220, 0.3); a.add(box(0, 296, W, 110, a.lin([[0, '#e2cb9e'], [1, '#c0a06e']]))); const cs = ['#c9503c', '#3f8a8a', '#d99a35', '#7b6fae']; for (let i = 0; i < 4; i++) { const x = 4 + i * 160, c = cs[i]; a.add(box(x + 10, 176, 6, 134, '#7a5436'), box(x + 138, 176, 6, 134, '#7a5436'), box(x + 6, 262, 142, 44, '#a87a50')); for (let j = 0; j < 6; j++) a.add(dot(x + 24 + j * 21, 256, 10, a.pick(['#e2893a', '#c9402f', '#8ab04f', '#f0c65a', '#8a5aa0']))); a.add(path(`M${x} 186L${x + 16} 146H${x + 138}L${x + 154} 186${'q-9.6 14 -19.2 0'.repeat(8)}Z`, c)); for (let j = 0; j < 4; j++) a.add(path(`M${n(x + 19 + j * 38)} 186L${n(x + 31 + j * 30)} 146h15L${n(x + 38 + j * 38)} 186Z`, '#fbf0da', 'opacity=".75"')); } }],
  sky: [['dawn', 'morning', 'indigo', 'dusk'], (a) => { sky(a); if (a.p.night) stars(a, 90, 260); glow(a, 320, 160, 330, a.p.light, 0.9); for (let i = 0; i < 7; i++) a.add(`<circle cx="320" cy="330" r="${150 + i * 12}" fill="none" stroke="${['#e58a8a', '#efb27a', '#f3dc8a', '#a8cf9a', '#8fc0d8', '#9a9fd8', '#bf9ad0'][i]}" stroke-width="10" opacity=".35"/>`); const c = a.p.night ? '#cfc6e6' : '#ffffff'; for (const [y, k, s] of [[300, 5, 0.9], [360, 5, 1.35], [396, 5, 1.4]]) for (let i = 0; i < k; i++) curlCloud(a, i * 160 + a.range(-24, 24), y, s, mix(c, a.p.low, a.range(0, 0.3)), mix(a.p.far, '#c9a24a', 0.4)); }],
  tower: [['gold', 'dawn', 'indigo'], (a) => { sky(a); if (a.p.night) stars(a, 70, 200); glow(a, 320, 150, 330, '#ffe7a8', 0.85); pagoda(a, 90, 320, 0.8, 5, '#a8782c', '#c45a46'); pagoda(a, 550, 320, 0.8, 5, '#a8782c', '#c45a46'); pagoda(a, 320, 318, 1.28, 6, '#b8862f', '#c45a46'); a.add(box(0, 312, W, 90, a.lin([[0, '#ead7a8'], [1, '#bf9d63']]))); for (let i = 0; i < 4; i++) curlCloud(a, 60 + i * 175, 312, 0.42, '#ffffff', '#d9b25a'); }],
};
export const SCENES = Object.keys(SCENE);
export const FIGURES: Who[] = ['monk', 'nun', 'layman', 'laywoman', 'boy', 'girl', 'king', 'brahmin', 'merchant', 'goddess', 'bodhisattva', 'ascetic', 'couple'];
/** Sudhana greets the teacher of one chapter */
export function pilgrimArt(c: { n: number; scene: string; figure: string; tint: string }, label = ''): string {
  const [pals, draw] = SCENE[c.scene] ?? SCENE.temple, r = rng(c.n * 104729 + 17); r(); const a = new Pen(r, PAL[pals[Math.floor(((c.n * 0.61803399) % 1) * pals.length)]]); draw(a, c.n);
  const who = (FIGURES as string[]).includes(c.figure) ? (c.figure as Who) : 'monk', holy = who === 'bodhisattva' || who === 'goddess'; glow(a, 432, 258, 150, '#fff4d0', holy ? 0.8 : 0.35);
  person(a, 432, holy ? 366 : 380, 1.28, who, /^#[0-9a-f]{6}$/i.test(c.tint) ? c.tint : '#c9a24a', true); person(a, 214, 384, 1.2, 'sudhana', '#d8b24a', false); return a.svg(label);
}

// ------------------------------------------------------------------ the keepsakes of the journey (Task 5)
const serif = 'font-family="Noto Serif SC,Songti SC,SimSun,Georgia,serif"';
const frame = (a: Pen, c = '#c9a24a') => a.add(`<rect x="12" y="12" width="616" height="376" rx="8" fill="none" stroke="${c}" stroke-width="5"/>`, `<rect x="22" y="22" width="596" height="356" rx="5" fill="none" stroke="${c}" stroke-width="1.5"/>`);
export function keepsakeArt(days: number, seed: number, label = ''): string {
  const r = rng(seed * 31 + days * 977); r();
  if (days === 7) { const a = new Pen(r, PAL.spring); a.add(box(0, 0, W, H, a.lin([[0, '#fbf7ee'], [1, '#f1e2c4']]))); glow(a, 320, 190, 250, '#fff', 1); for (let i = 0; i < 7; i++) { const t = Math.PI * (1.06 + i * 0.147); lotus(a, 320 + Math.cos(t) * 218, 296 + Math.sin(t) * 178, 0.42, ['#e58fa8', '#edb0a0', '#c99ad0', '#f0c98a', '#9fc3a8', '#92b8d4', '#dc7f9d'][i]); } a.add(`<text x="320" y="282" text-anchor="middle" font-size="120" fill="#9b2d20" ${serif}>七</text>`); hillsLow(a); frame(a); return a.svg(label); }
  if (days === 30) { const a = new Pen(r, PAL.indigo); sky(a); stars(a, 80, 260); ridge(a, 360, 60, a.p.far, 0.4); ridge(a, 404, 40, a.p.near, 0, 1); a.add(path('M-10 30Q160 74 330 40T650 60', 'none', 'stroke="#5d4636" stroke-width="12"')); lantern(a, 320, 206, 2.3, '#d8432f', 44); lantern(a, 112, 150, 0.8, '#e0a02f', 56); lantern(a, 530, 150, 0.8, '#e0762f', 46); a.add(`<text x="320" y="230" text-anchor="middle" font-size="66" fill="#8a2417" ${serif}>灵山</text>`); frame(a); return a.svg(label); }
  if (days === 90) { const a = new Pen(r, PAL.dawn); sky(a); disc(a, 470, 90, 34, false); ridge(a, 230, 150, mix(a.p.far, a.p.mid, 0.4), 1); mist(a, 230, 80, 0.6); a.add(box(0, 250, W, 150, a.lin([[0, '#cdd6a0'], [1, '#7f9f5a']]))); hall(a, 440, 262, 0.75); steps(a, 230, 380, 440, 270, 15, '#e6d9bc', 80); pagoda(a, 560, 268, 0.5, 5); boat(a, 90, 292, 0.36, false); tree(a, 60, 372, 2, '#e3a3b0'); tree(a, 590, 366, 1.9, '#d98f4a'); tree(a, 330, 292, 0.8, '#7fa962'); lotus(a, 480, 384, 0.4); person(a, 200, 372, 0.72, 'monk', '#b8763a', false); flowerDots(a, 320, 70, ['#ffffff', '#f3c66a', '#e8718a']); flock(a, 200, 80, 5, a.p.near); frame(a); return a.svg(label); }
  if (days === 180) { const a = new Pen(r, PAL.gold); a.add(box(0, 0, W, H, a.lin([[0, '#7c231b'], [1, '#54140f']]))); for (let i = 0; i < 24; i++) a.add(at(320, 200, path('M-7 -178L0 -240L7 -178Z', '#e2b84f', 'opacity=".35"'), i * 15)); a.add(dot(320, 200, 160, a.rad([[0, '#fff0bd'], [0.7, '#e2b84f'], [1, '#a87a28']])), '<circle cx="320" cy="200" r="146" fill="none" stroke="#8f6420" stroke-width="3"/><circle cx="320" cy="200" r="136" fill="none" stroke="#fff3c8" stroke-width="1.5"/>'); for (let i = 0; i < 18; i++) a.add(at(320, 200, at(0, -122, petal(7, 18, '#a87a28', 'opacity=".7"')), i * 20)); lotus(a, 320, 252, 1.05, '#d98f6a'); a.add(`<text x="320" y="152" text-anchor="middle" font-size="44" fill="#7c231b" ${serif}>半年</text>`); frame(a, '#e2b84f'); return a.svg(label); }
  const a = new Pen(r, PAL.gold); a.add(box(0, 0, W, H, a.lin([[0, '#234b45'], [1, '#14302d']]))); glow(a, 320, 180, 330, '#f3d58a', 0.4); const four: [number, string][] = [[116, '#e9a3b2'], [252, '#6fa35c'], [388, '#d9763a'], [524, '#eef3f6']]; for (const [x, c] of four) { a.add(`<circle cx="${x}" cy="150" r="58" fill="${mix(c, '#fff8e6', 0.72)}" stroke="#d9ae52" stroke-width="3"/>`); tree(a, x, 192, 1.12, c); } lotus(a, 320, 344, 0.95); a.add(`<text x="140" y="326" text-anchor="middle" font-size="46" fill="#f0d490" ${serif}>一年</text><text x="500" y="326" text-anchor="middle" font-size="46" fill="#f0d490" ${serif}>灵山</text>`); frame(a, '#e2b84f'); return a.svg(label);
}
const hillsLow = (a: Pen) => { ridge(a, 372, 26, '#a9bf8a', 0.2, 1); };
