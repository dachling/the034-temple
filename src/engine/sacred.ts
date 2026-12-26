import * as THREE from 'three';
import { M, type Built } from './architecture';
import { dragonHead, monk, type Look } from './arhats';
import { type Ring } from './figure';
import { BROCADE, GOLD, HEM, INK, PATCH, PLAIN, Sculptor, col, drape, hand, head, khakkhara, lotus, type Tint, type V3 } from './statue';

// Three great statues made from the owner's pictures (2026-12-26), in the same painted-statue manner as the arhats:
//   地藏王菩萨 Ksitigarbha seated on his sacred beast 谛听 Diting, 白衣观音 the white-robed Guanyin standing on a sea dragon, and
//   药师佛 the Medicine Buddha cast in lapis blue. Each is one mesh. Original sculptures; they face +z.
type P = Record<string, any>;
const TAU = Math.PI * 2, glow = { gloss: 1 };

/** a five-leaf jewelled crown round a head at the origin; `cap`: the colour of the cap inside it */
function crown(s: Sculptor, cap: number, y = 0.1, r = 0.142, h = 1) {
  s.lathe([[0.001, 0.12 * h], [0.06, 0.112 * h], [r * 0.8, 0.07 * h], [r * 0.99, 0]], cap, { at: [0, y, -0.012], scale: [0.95, 1, 1.05] }, 20); for (const k of [0, 0.03]) s.ring(r, 0.009, GOLD, [0, y + k, -0.012], [Math.PI / 2, 0, 0], {}, 28);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; s.ball(0.0075, i % 2 ? 0xc23a30 : 0x2f8a7a, [Math.sin(a) * r * 1.03, y + 0.015, -0.012 + Math.cos(a) * r * 1.03], [1, 1, 1], glow, 6); }
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.56; s.put([Math.sin(a) * r, y + 0.03, -0.012 + Math.cos(a) * r], [-0.16, a, 0], 1, () => {
    const g = new THREE.SphereGeometry(0.046, 12, 9); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const v = (p.getY(k) / 0.046 + 1) / 2; p.setXYZ(k, p.getX(k) * (v > 0.55 ? 1 - ((v - 0.55) / 0.45) * 0.5 : 0.9 + v * 0.18), p.getY(k), p.getZ(k)); } g.computeVertexNormals(); s.add(g, 0xc9922e, { at: [0, 0.052 * h, 0], scale: [1, 1.42 * h, 0.2], ...glow });
    for (let k = 0; k < 9; k++) { const b = (k / 8 - 0.5) * 4.4; s.ball(0.0062, 0xf0c866, [Math.sin(b) * 0.041, 0.056 * h + Math.cos(b) * 0.05 * h, 0.006], [1, 1, 1], glow, 5); }
    s.ball(0.013, 0xf4d888, [0, 0.042 * h, 0.01], [1.2, 1, 0.7], glow, 8); s.ball(0.009, 0xf4d888, [0, 0.062 * h, 0.012], [1, 1.2, 0.8], glow, 7); s.ring(0.02, 0.0028, i % 2 ? 0x2f8a7a : 0xc23a30, [0, 0.054 * h, 0.009], [0, 0, 0], {}, 14); }); }
}
/** pearls hung in a curve from a to b, sagging by d */
function beads(s: Sculptor, a: V3, b: V3, d: number, n: number, r: number, tint: (i: number) => number, bulge = 0) { for (let i = 0; i <= n; i++) { const u = i / n, k = 4 * u * (1 - u); s.ball(r, tint(i), [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - d * k, a[2] + (b[2] - a[2]) * u + bulge * k], [1, 1, 1], glow, 6); } }
/** a flat ornamented halo behind the figure, centred on the origin */
function halo(s: Sculptor, r: number, disc: Tint, rim: Tint, flames: Tint | null, kind = BROCADE) {
  const g = new THREE.RingGeometry(0.001, r, 48, 2); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getY(i)); s.add(g, disc, { kind, gloss: 0.8 }); s.ring(r, r * 0.028, rim, [0, 0, 0.005], [0, 0, 0], {}, 56); s.ring(r * 0.72, r * 0.012, rim, [0, 0, 0.008], [0, 0, 0], {}, 44);
  if (flames) for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU, k = r * (0.2 + 0.05 * (i % 2)); s.limb([[Math.sin(a) * r, Math.cos(a) * r, 0], [Math.sin(a + 0.06) * (r + k * 0.6), Math.cos(a + 0.06) * (r + k * 0.6), 0.004], [Math.sin(a) * (r + k), Math.cos(a) * (r + k), 0]], [r * 0.055, r * 0.04, r * 0.004], flames, { gloss: 0.9 }, 5, 5, 1); }
}
/** 卍, the Buddhist sign of good fortune, on the breast */
function srivatsa(s: Sculptor, at: V3, z: number, t: Tint) { s.put(at, [-0.12, 0, 0], z, () => { const b = (x: number, y: number, w: number, h: number) => s.add(new THREE.BoxGeometry(w, h, 0.25), t, { at: [x, y, 0], ...glow }); b(0, 0, 0.3, 2.3); b(0, 0, 2.3, 0.3); b(-0.6, 1, 1.2 , 0.3); b(0.6, -1, 1.2, 0.3); b(-1, -0.6, 0.3, 1.2); b(1, 0.6, 0.3, 1.2); }); }

// ---- 谛听 ------------------------------------------------------------------------------------------------------------
/** the sacred beast, back at about y = 0.84, seen from its side: it walks towards -x and turns its head to the visitor */
function diting(s: Sculptor) {
  const hide: Tint = (x, y, z, c) => { c.set(0x1e2350).lerp(col(0x34386e), THREE.MathUtils.clamp((y - 0.55) * 1.6 + 0.12 * Math.sin(x * 40 + z * 30), 0, 1)); }, mane = 0x5c2118, maneTip = 0x8a3a22, sh = { gloss: 0.45 };
  s.limb([[0.6, 0.6, 0], [0.42, 0.68, 0], [0.05, 0.6, 0], [-0.32, 0.68, 0], [-0.55, 0.84, 0.02]], [0.17, 0.25, 0.215, 0.255, 0.18], hide, sh, 24, 18);
  for (const [x, z, f] of [[-0.42, 0.16, -0.07], [-0.3, -0.16, 0.08], [0.5, 0.16, 0.04], [0.62, -0.15, -0.06]]) { // four strong legs, each paw on a gold lotus
    const px = x + f - 0.03; s.ball(0.15, hide, [x, 0.6, z * 0.9], [0.95, 1.2, 0.72], sh, 13); s.limb([[x, 0.56, z], [x + (x > 0 ? 0.06 : 0.01), 0.36, z * 1.08], [px + 0.03, 0.2, z * 1.1]], [0.115, 0.078, 0.062], hide, sh, 10, 11); s.ball(0.085, hide, [px, 0.155, z * 1.1], [1.25, 0.62, 1], sh, 12);
    for (const k of [-1, 0, 1]) { s.ball(0.034, hide, [px - 0.095, 0.145, z * 1.1 + k * 0.045], [1.1, 0.95, 0.85], sh, 8); s.limb([[px - 0.12, 0.15, z * 1.1 + k * 0.045], [px - 0.15, 0.14, z * 1.1 + k * 0.047], [px - 0.158, 0.115, z * 1.1 + k * 0.047]], [0.012, 0.01, 0.002], 0xe9dcc0, glow, 4, 5); }
    for (let k = 0; k < 4; k++) s.limb([[x + 0.06, 0.3 + k * 0.045, z * 1.15], [x + 0.13, 0.32 + k * 0.05, z * 1.2], [x + 0.17, 0.38 + k * 0.05, z * 1.15]], [0.02, 0.018, 0.002], k % 2 ? mane : maneTip, {}, 5, 6); s.put([px - 0.02, 0.055, z * 1.1], 0, 1, () => { s.lathe([[0.001, 0.05], [0.105, 0.05], [0.115, 0.02], [0.09, -0.03]], 0x3a4a3c, {}, 16); lotus(s, 0.115, 11, (t, c) => c.set(0x9a6a1e).lerp(col(0xf0c866), t), 2, 0.9); });
  }
  s.limb([[0.72, 0.66, 0], [0.86, 0.72, 0], [0.92, 0.88, 0.02], [0.86, 1.02, 0.02]], [0.06, 0.07, 0.075, 0.01], mane, {}, 10, 8); for (let i = 0; i < 6; i++) s.limb([[0.84, 0.72 + i * 0.03, 0], [0.98, 0.78 + i * 0.045, (i % 2 ? 1 : -1) * 0.06], [0.98, 0.92 + i * 0.05, (i % 2 ? 1 : -1) * 0.05]], [0.035, 0.032, 0.003], i % 2 ? mane : maneTip, {}, 7, 6);
  // the mane: rows of tight curls down the neck and chest
  for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU, R0 = 0.2 + r * 0.016, x = -0.62 + r * 0.075, y = 0.9 - r * 0.045; s.ball(0.05, (i + r) % 2 ? mane : 0x46170f, [x - Math.cos(a) * 0.02, y + Math.cos(a) * R0, Math.sin(a) * R0 * 0.95 + 0.02], [1, 1, 1], {}, 8); s.ring(0.03, 0.007, maneTip, [x - Math.cos(a) * 0.02, y + Math.cos(a) * (R0 + 0.03), Math.sin(a) * (R0 + 0.03) * 0.95 + 0.02], [a, Math.PI / 2, 0], { gloss: 0.3 }, 9); }
  s.put([-0.74, 1.02, 0.09], [0.02, -0.95, 0], 1.18, () => { // the head: a lion's strength, a dragon's brow, one horn
    s.ball(0.155, hide, [0, 0.02, 0], [1, 0.92, 1], sh, 18); s.ball(0.1, hide, [0, -0.01, 0.13], [1.05, 0.62, 1.05], sh, 14); s.ball(0.085, hide, [0, -0.112, 0.105], [1.1, 0.42, 1.2], sh, 12); s.ball(0.075, 0x8a2620, [0, -0.07, 0.125], [1.15, 0.4, 1.25], glow, 12); s.ball(0.04, 0xc8504a, [0, -0.082, 0.17], [1, 0.3, 1.2], glow, 9); s.ball(0.036, 0x2c2f60, [0, 0.035, 0.225], [1.5, 0.85, 0.8], glow, 11);
    for (const e of [-1, 1]) { s.ball(0.017, 0x10122c, [e * 0.028, 0.03, 0.247], [1, 0.8, 0.6], {}, 7); s.ball(0.037, 0xf2e2b0, [e * 0.082, 0.075, 0.115], [1, 0.95, 0.8], glow, 12); s.ball(0.019, 0x9a2a1a, [e * 0.086, 0.076, 0.138], [1, 1, 0.6], glow, 9); s.ball(0.01, INK, [e * 0.087, 0.076, 0.147], [1, 1, 0.6], glow, 7); s.limb([[e * 0.03, 0.105, 0.145], [e * 0.09, 0.135, 0.115], [e * 0.15, 0.12, 0.05]], [0.02, 0.028, 0.01], maneTip, {}, 8, 7);
      s.limb([[e * 0.13, 0.09, -0.03], [e * 0.2, 0.16, -0.06], [e * 0.21, 0.24, -0.09]], [0.045, 0.04, 0.004], hide, sh, 7, 8); for (let k = 0; k < 4; k++) s.add(new THREE.ConeGeometry(0.0095, k === 0 ? 0.062 : 0.032, 6), 0xfff4dc, { at: [e * (0.066 + k * 0.008), k === 0 ? -0.062 : -0.055, 0.2 - k * 0.034], rot: [Math.PI, 0, 0], ...glow }); s.add(new THREE.ConeGeometry(0.0105, 0.055, 6), 0xfff4dc, { at: [e * 0.05, -0.062, 0.2], ...glow }); for (let k = 0; k < 5; k++) { s.ball(0.04, k % 2 ? mane : 0x46170f, [e * (0.14 - k * 0.012), 0.03 - k * 0.045, 0.0 + k * 0.012], [1, 1, 1], {}, 8); } }
    for (let k = -3; k <= 3; k++) s.limb([[k * 0.022, -0.135, 0.13], [k * 0.028, -0.2, 0.145], [k * 0.024, -0.25, 0.1]], [0.02, 0.018, 0.002], k % 2 ? mane : maneTip, {}, 6, 6); s.limb([[0, 0.15, 0.03], [0, 0.26, -0.03], [0, 0.35, -0.12]], [0.032, 0.022, 0.004], 0xe8d3a0, glow, 9, 9); for (let k = 0; k < 4; k++) s.ring(0.029 - k * 0.004, 0.004, 0xb98a3a, [0, 0.175 + k * 0.035, 0.02 - k * 0.018], [Math.PI / 2 - 0.5, 0, 0], {}, 12);
  });
  // harness and saddle cloth
  s.ring(0.262, 0.024, 0x9c2c1e, [-0.36, 0.68, 0], [0, Math.PI / 2 - 0.12, 0.12], { kind: HEM, uv: [1.6, 0.2], gloss: 0.4 }, 36); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; s.ball(0.017, 0xe9b84a, [-0.385, 0.68 + Math.cos(a) * 0.268, Math.sin(a) * 0.268], [1, 1, 1], glow, 7); }
  const saddle = (r: number, w: number, a: number, t: Tint, kind: number) => { const g = drape([[w, r, r], [-w, r, r]], { a0: -a, a1: a, seg: 26, rows: 5 }); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 2); s.add(g, t, { kind, at: [0.08, 0.6, 0] }); }; saddle(0.262, 0.31, 2.0, 0x24483a, BROCADE); for (const x of [-0.29, 0.29]) { const g = drape([[0.028, 0.27, 0.27], [-0.028, 0.27, 0.27]], { a0: -2.02, a1: 2.02, seg: 26, rows: 1 }); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 2); s.add(g, 0x7a2a1c, { kind: HEM, at: [0.08 + x, 0.6, 0] }); }
}
const DIZANG: Look = {
  seat: 'relaxed', robe: 0x9a2a1c, under: 0x2c5a48, hem: 0x274a3c, kind: PATCH, wrap: 'open', smooth: true, face: { skin: 0xf2cdb0, serene: true, eyes: 'half', smile: 0.25, fat: 0.35, age: 0 },
  right: { elbow: [-0.4, 0.36, 0.14], wrist: [-0.4, 0.52, 0.36], dir: [0.12, 0.85, 0.5], palm: [0.6, -0.1, 0.75], grip: 'mudra' }, left: { elbow: [0.37, 0.27, 0.13], wrist: [0.17, 0.2, 0.36], dir: [-1, 0.05, 0.35], palm: [0, 1, 0], grip: 'rest' },
};
function ksitigarbha(p: P): Built {
  const s = new Sculptor(), y0 = p.plinth ?? 0.3, k = p.scale ?? 1.75; s.shine = 0.12;
  s.put([0, y0, 0], 0, k, () => {
    // a dark ground of swirling cloud
    s.add(drape([[0.05, 0.05, 0.05], [0.02, 0.95, 0.44], [-0.04, 1.06, 0.52]], { seg: 48, rows: 6, fold: 0.03, n: 14 }), (x, y, z, c) => { c.set(0x20342e).lerp(col(0x46685a), 0.5 + 0.5 * Math.sin(x * 17 + Math.sin(z * 19) * 2.5)); }, { gloss: 0.3 }); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; s.ring(0.06, 0.016, 0x3c5c50, [Math.sin(a) * 0.93, 0.03, Math.cos(a) * 0.44], [-0.9, 0, a], { gloss: 0.3 }, 12); }
    diting(s);
    s.put([0.1, 0.93, -0.06], 0, 0.98, () => {
      monk(s, DIZANG); s.put([0, 0.835, 0.035], 0, 1, () => crown(s, 0x7a1f18, 0.105, 0.146, 1.12));
      for (const e of [-1, 1]) { s.limb([[e * 0.142, 0.93, 0.02], [e * 0.165, 0.78, 0.07], [e * 0.19, 0.58, 0.13], [e * 0.175, 0.36, 0.2], [e * 0.19, 0.22, 0.24]], [0.012, 0.02, 0.022, 0.022, 0.026], 0xb8281c, { gloss: 0.4 }, 14, 5, 1); beads(s, [e * 0.15, 0.6, 0.07], [0, 0.47, 0.17], 0.02, 9, 0.0095, (i) => (i % 3 ? GOLD : 0x2f8a7a), 0.02); }
      s.ball(0.024, GOLD, [0, 0.45, 0.178], [1, 1.1, 0.6], glow); s.ball(0.013, 0xc23a30, [0, 0.45, 0.193], [1, 1.1, 0.6], glow); beads(s, [-0.09, 0.44, 0.165], [0.09, 0.44, 0.165], 0.045, 10, 0.007, () => GOLD, 0.012);
      s.ball(0.052, 0xfff3cf, [0.06, 0.255, 0.4], [1, 1, 1], glow, 18); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; s.limb([[0.06 + Math.sin(a) * 0.04, 0.275, 0.4 + Math.cos(a) * 0.04], [0.06 + Math.sin(a) * 0.055, 0.325, 0.4 + Math.cos(a) * 0.055], [0.06 + Math.sin(a + 0.5) * 0.012, 0.385, 0.4 + Math.cos(a + 0.5) * 0.012]], [0.012, 0.01, 0.001], 0xf0a83a, glow, 5, 5); }
      s.put([0.222, -0.505, 0.6], 0, 1, () => { s.lathe([[0.001, 0.03], [0.1, 0.03], [0.09, -0.02], [0.03, -0.06]], 0x3f6b58, {}, 16); lotus(s, 0.105, 11, (t, c) => c.set(0xf6d8d8).lerp(col(0xd8456a), t), 2, 1); });
      s.put([0, 0.86, -0.17], 0, 1, () => { halo(s, 0.34, (x, y, _z, c) => { c.set(0xe9c46a).lerp(col(0xfff2c0), 1 - Math.hypot(x, y - 0) * 0.2); }, GOLD, 0xf0b040, PLAIN); [0xc2483a, 0xe0a03a, 0x5f9a5a, 0x3f7fae, 0x7a5aa0].forEach((c, i) => s.ring(0.315 - i * 0.017, 0.0085, c, [0, 0, 0.012], [0, 0, 0], {}, 48)); });
    });
    khakkhara(s, [-0.33, 0.0, 0.42], [-0.33, 1.98, 0.36], 1.05);
  });
  const g = new THREE.Group(), m = s.mesh('ksitigarbha'); m.castShadow = true; g.add(m, slab(3.6, y0, 1.9)); g.userData.figure = 'ksitigarbha'; g.userData.lod = p.lod ?? 42;
  return { group: g, colliders: [{ x: 0, z: 0, hw: 1.9, hd: 1.0 }], api: { mount: () => 'diting' } };
}
/** the lacquered plinth under a great statue */
function slab(w: number, h: number, d: number) { const g = new THREE.Group(), b = (x: number, y: number, z: number, m: THREE.Material, at: number) => { const q = new THREE.Mesh(new THREE.BoxGeometry(x, y, z), m); q.position.y = at; q.receiveShadow = true; g.add(q); }; b(w, h - 0.012, d, M.darkRed, h / 2); b(w + 0.1, 0.06, d + 0.1, M.gold, h - 0.03); return g; }

// ---- 白衣观音 --------------------------------------------------------------------------------------------------------
function guanyinDragon(p: P): Built {
  const s = new Sculptor(), k = p.scale ?? 1.42, y0 = p.plinth ?? 0.55, silk = 0xf3f1ee, shade = 0xdfe3ee, skin = 0xf8dcc8; s.shine = 0.14;
  const green = col(0x3f9a82), dark = col(0x1f6a62), sc: Tint = (x, y, z, c) => { const q = Math.sin((x + z) * 60) * Math.sin(y * 58 + (x - z) * 30); c.copy(q > 0.05 ? green : dark).lerp(col(0xbfe6cf), q > 0.75 ? 0.45 : 0); }, pale = 0xf4dfae, fire = 0xe0692a;
  s.put([0, y0, 0], 0, k, () => {
    // the sea, with curling crests of foam
    s.add(drape([[0.12, 0.04, 0.03], [0.09, 0.7, 0.42], [0.02, 1.2, 0.74], [-0.01, 1.26, 0.8]], { seg: 64, rows: 9, fold: 0.035, n: 13 }), (x, y, z, c) => { const r = Math.hypot(x, z * 1.6), w = Math.sin(r * 26 + Math.sin(Math.atan2(z, x) * 5) * 2); c.set(0x24549a).lerp(col(0x6fb2dc), 0.5 + 0.5 * w).lerp(col(0xf4fbff), w > 0.82 ? 0.8 : 0); }, { gloss: 0.7 });
    for (const [x, z, h, d] of [[-0.88, 0.2, 0.62, 1], [-0.98, -0.16, 0.86, 1], [0.92, -0.12, 0.8, -1], [0.98, 0.26, 0.46, -1], [-0.55, 0.52, 0.3, 1], [0.5, -0.42, 0.7, -1]] as [number, number, number, number][]) { for (let i = 0; i < 5; i++) { const o = (i - 2) * 0.075, q = h * (1 - Math.abs(i - 2) * 0.12); s.limb([[x - d * 0.14, 0, z + o], [x - d * 0.13, q * 0.6, z + o], [x + d * 0.02, q, z + o], [x + d * 0.17, q * 0.93, z + o], [x + d * 0.19, q * 0.72, z + o]], [0.1, 0.075, 0.052, 0.032, 0.008], (_x, y, _z, c) => { c.set(0x2c62a8).lerp(col(0x9cd0ea), THREE.MathUtils.clamp(y / q, 0, 1)); }, { gloss: 0.7 }, 14, 7); for (let j = 0; j < 4; j++) s.ball(0.03 - j * 0.003, 0xfafdff, [x + d * (0.04 + j * 0.047), q * (1.03 - j * j * 0.022), z + o + (j % 2 ? 0.02 : -0.02)], [1, 1, 1], {}, 7); } }
    // the dragon rises from the sea, passes under her feet and looks out before her
    const D: V3[] = [[-0.5, -0.05, -0.55], [-0.82, 0.34, -0.42], [-0.62, 0.74, -0.24], [-0.3, 0.6, 0.02], [0.0, 0.46, 0.08], [0.34, 0.42, -0.06], [0.72, 0.52, -0.02], [0.78, 0.66, 0.28], [0.52, 0.66, 0.52]], Rr = [0.09, 0.13, 0.15, 0.165, 0.175, 0.17, 0.155, 0.135, 0.13];
    s.limb(D, Rr, sc, { gloss: 0.6 }, 80, 14); s.limb(D.map(([x, y, z]) => [x, y - 0.03, z + 0.03] as V3), Rr.map((r) => r * 0.92), pale, { gloss: 0.4 }, 60, 10); const cv = new THREE.CatmullRomCurve3(D.map((q) => new THREE.Vector3(...q))); for (let i = 2; i < 34; i++) { const q = cv.getPointAt(i / 35); if (Math.abs(q.x) < 0.26 && q.z > -0.05) continue; s.limb([[q.x, q.y + 0.12, q.z - 0.02], [q.x - 0.02, q.y + 0.19, q.z - 0.04], [q.x - 0.06, q.y + 0.24, q.z - 0.07]], [0.026, 0.02, 0.002], fire, { gloss: 0.4 }, 5, 5); }
    s.put([0.42, 0.72, 0.62], [0.16, -0.34, 0], 1.02, () => dragonHead(s, sc, pale, fire)); s.limb([[-0.42, -0.05, 0.4], [-0.62, 0.22, 0.48], [-0.74, 0.42, 0.42], [-0.66, 0.56, 0.4]], [0.07, 0.055, 0.035, 0.012], sc, { gloss: 0.6 }, 16, 9); for (let i = 0; i < 6; i++) s.limb([[-0.7, 0.48, 0.41], [-0.72 + (i - 3) * 0.05, 0.62, 0.41], [-0.7 + (i - 3) * 0.085, 0.72, 0.4]], [0.02, 0.022, 0.002], fire, {}, 6, 5);
    // a lotus on the dragon's back, and Guanyin upon it
    s.put([0, 0.64, 0.05], 0, 1, () => { s.lathe([[0.001, 0.035], [0.23, 0.035], [0.22, -0.03], [0.08, -0.07]], 0x7fae5a, {}, 22); lotus(s, 0.235, 15, (t, c) => c.set(0xfdeef0).lerp(col(0xe0708e), t), 2, 1.05); });
    s.put([0, 0.68, 0.05], [0, -0.06, 0], 1, () => {
      const T: Ring[] = [[1.42, 0.055, 0.06], [1.36, 0.17, 0.1], [1.28, 0.195, 0.125], [1.12, 0.165, 0.128], [1.0, 0.142, 0.112], [0.86, 0.18, 0.145], [0.5, 0.2, 0.17], [0.03, 0.29, 0.25]];
      s.add(drape(T, { seg: 60, rows: 26, fold: 0.03, n: 10, from: 0.3 }), silk, {}); s.add(drape(T, { seg: 60, rows: 2, fold: 0.03, n: 10, from: 0.3, out: 0.008, top: () => 0.085 }), 0xc9a14a, { kind: HEM }); s.limb([[0, 1.36, 0], [0, 1.52, 0.012]], [0.056, 0.05], skin, {}, 4, 12); for (const e of [-1, 1]) s.ball(0.05, skin, [e * 0.08, 0.02, 0.24], [0.62, 0.45, 1.2], {}, 10);
      s.add(drape(T, { a0: -0.75, a1: 0.75, seg: 12, rows: 5, out: 0.004, bottom: (a) => 1.17 + 0.13 * Math.abs(a) }), skin, {}); // the open neckline
      const coat: Ring[] = [[1.42, 0.075, 0.075], [1.36, 0.2, 0.12], [1.28, 0.225, 0.145], [1.05, 0.2, 0.155], [0.86, 0.225, 0.185], [0.32, 0.31, 0.27]]; for (const g0 of [0.5]) { s.add(drape(coat, { a0: g0, a1: TAU - g0, seg: 56, rows: 18, fold: 0.03, n: 9, from: 0.2, bottom: (a) => 0.36 - 0.12 * Math.sin(a / 2) }), 0xfbfaf8, {}); for (const e of [-1, 1]) s.add(drape(coat, { a0: e * g0, a1: e * (g0 + 0.16), seg: 4, rows: 20, out: 0.01, fold: 0.03, n: 9, from: 0.2, bottom: () => 0.34 }), 0x3a4a86, { kind: HEM }); }
      s.add(drape([[1.05, 0.156, 0.128], [0.93, 0.166, 0.134]], { seg: 32, rows: 2, out: 0.012 }), 0xd8def0, { kind: HEM }); s.limb([[0.02, 0.97, 0.15], [0.05, 0.75, 0.2], [0.02, 0.5, 0.215], [0.05, 0.3, 0.24]], [0.014, 0.016, 0.015, 0.02], 0xd9a441, { gloss: 0.6 }, 14, 6); s.limb([[-0.02, 0.97, 0.15], [-0.06, 0.78, 0.195], [-0.04, 0.6, 0.21]], [0.012, 0.014, 0.018], 0x7a6ab8, { gloss: 0.4 }, 10, 6); beads(s, [-0.13, 0.93, 0.13], [0.13, 0.93, 0.13], 0.24, 26, 0.0085, (i) => (i % 5 ? 0xf0d9a0 : 0xc23a30), 0.085);
      // arms in wide hanging sleeves
      const wide = (side: number, sh: V3, el: V3, wr: V3) => { const m: V3 = [el[0] + (wr[0] - el[0]) * 0.72, el[1] + (wr[1] - el[1]) * 0.72, el[2] + (wr[2] - el[2]) * 0.72]; s.limb([sh, el, m], [0.09, 0.094, 0.115], 0xfbfaf8, {}, 14, 12); s.limb([[m[0], m[1] - 0.03, m[2]], [m[0] + side * 0.03, m[1] - 0.24, m[2] - 0.03], [m[0] + side * 0.05, m[1] - 0.46, m[2] - 0.06], [m[0] + side * 0.05, m[1] - 0.53, m[2] - 0.07]], [0.1, 0.092, 0.08, 0.02], (_x, y, z, c) => { c.set(0xfbfaf8).lerp(col(shade), 0.5 + 0.5 * Math.sin(z * 90 + y * 9)); }, {}, 12, 10); s.limb([[m[0] + side * 0.05, m[1] - 0.47, m[2] - 0.06], [m[0] + side * 0.05, m[1] - 0.51, m[2] - 0.07]], [0.087, 0.07], 0xc9a14a, { kind: HEM }, 2, 10); s.limb([m, wr], [0.042, 0.03], skin, {}, 5, 9); for (const q of [0.55, 0.7]) s.ball(0.037, GOLD, [m[0] + (wr[0] - m[0]) * q, m[1] + (wr[1] - m[1]) * q, m[2] + (wr[2] - m[2]) * q], [1.05, 0.3, 1.05], glow, 10); };
      wide(-1, [-0.19, 1.31, 0], [-0.3, 1.08, 0.1], [-0.24, 1.32, 0.25]); hand(s, [-0.24, 1.32, 0.25], [0.05, 1, 0.12], [0.25, 0, 1], 'mudra', -1, skin, 0.92); s.limb([[-0.2, 1.3, 0.3], [-0.24, 1.48, 0.31], [-0.32, 1.62, 0.32], [-0.42, 1.64, 0.33]], [0.005, 0.005, 0.004, 0.002], 0x6b8a3a, {}, 12, 5); for (let i = 0; i < 20; i++) { const u = 0.3 + (i / 20) * 0.7, x = -0.2 - 0.22 * u * u, y = 1.3 + 0.36 * u - 0.02 * u * u, e = i % 2 ? 1 : -1; s.limb([[x, y, 0.31 + 0.02 * u], [x - 0.025 + e * 0.025, y - 0.01, 0.32 + e * 0.02], [x - 0.04 + e * 0.032, y - 0.065, 0.32 + e * 0.025]], [0.002, 0.0085, 0.001], i % 3 ? 0x6fa84a : 0x4f8a3a, {}, 5, 5); }
      wide(1, [0.19, 1.31, 0], [0.29, 1.07, 0.1], [0.14, 1.06, 0.29]); hand(s, [0.14, 1.06, 0.29], [-0.75, 0.05, 0.5], [0, 0.6, 0.8], 'hold', 1, skin, 0.92); s.put([0.07, 1.03, 0.36], [0.25, 0, 0.18], 1, () => s.lathe([[0.001, -0.02], [0.028, -0.02], [0.045, 0.02], [0.05, 0.06], [0.03, 0.11], [0.014, 0.145], [0.014, 0.18], [0.026, 0.2], [0.012, 0.2]], (_x, y, _z, c) => c.set(Math.abs(y - 0.06) < 0.012 || y > 0.185 ? 0x5f86c0 : 0xfdfdfb), glow, 20));
      // head: calm face, black hair, jewelled crown, white veil
      s.put([0, 1.63, 0.035], [0.1, 0, 0], 0.86, () => { head(s, { skin, serene: true, eyes: 'half', smile: 0.3, fat: 0.4, age: 0, brow: 0x3a2a22 }); s.ball(0.155, INK, [0, 0.045, -0.026], [0.93, 1.12, 1], { gloss: 0.5 }, 20); for (const e of [-1, 1]) { s.limb([[e * 0.02, 0.165, 0.1], [e * 0.09, 0.11, 0.105], [e * 0.128, 0.0, 0.05], [e * 0.13, -0.16, 0.02], [e * 0.14, -0.34, 0.09], [e * 0.13, -0.46, 0.13]], [0.02, 0.03, 0.028, 0.026, 0.024, 0.004], INK, { gloss: 0.5 }, 18, 8); beads(s, [e * 0.134, -0.09, 0.03], [e * 0.134, -0.16, 0.035], 0, 4, 0.0075, (i) => (i === 4 ? 0xc23a30 : GOLD)); } s.ball(0.075, INK, [0, 0.235, -0.035], [0.9, 1.1, 0.9], { gloss: 0.5 }, 12); crown(s, INK, 0.112, 0.138, 1.05); s.put([0, 0.2, 0.108], 0, 0.55, () => { s.ball(0.04, 0xc23a30, [0, 0.05, 0], [1, 1.2, 0.3], glow); s.ball(0.03, GOLD, [0, 0.03, 0.015], [1.2, 0.7, 0.7], glow); s.ball(0.017, GOLD, [0, 0.065, 0.018], [1, 1.1, 0.9], glow); }); });
      const veil: Ring[] = [[2.0, 0.012, 0.012], [1.985, 0.06, 0.07], [1.93, 0.115, 0.13], [1.82, 0.15, 0.165], [1.68, 0.16, 0.168], [1.5, 0.175, 0.165], [1.38, 0.26, 0.19], [1.1, 0.29, 0.21], [0.62, 0.34, 0.27]]; const lift = -0.035; const vg = drape(veil, { a0: 0.92, a1: TAU - 0.92, seg: 48, rows: 30, fold: 0.028, n: 8, from: 0.25, bottom: (a) => 0.72 - 0.16 * Math.sin(a / 2) }); s.add(vg, 0xffffff, { at: [0, 0, lift] }); for (const e of [-1, 1]) s.add(drape(veil, { a0: e * 0.92, a1: e * 0.99, seg: 2, rows: 30, out: 0.004, fold: 0.028, n: 8, from: 0.25, bottom: () => 0.82 }), 0xd8c08a, { at: [0, 0, lift], gloss: 0.4 });
      beads(s, [-0.11, 1.4, 0.07], [0.11, 1.4, 0.07], 0.09, 14, 0.009, (i) => (i % 2 ? GOLD : 0xf4f0e4), 0.08); s.ball(0.022, GOLD, [0, 1.29, 0.158], [1, 1.1, 0.5], glow); s.ball(0.012, 0xc23a30, [0, 1.29, 0.17], [1, 1.1, 0.6], glow); for (const x of [-0.03, 0, 0.03]) beads(s, [x, 1.275, 0.162], [x, 1.235, 0.166], 0, 3, 0.006, () => 0xf0c866);
      // ribbons lifted by the sea wind
      for (const [e, w] of [[-1, 1], [1, 0.75]]) s.limb([[e * 0.24, 1.2, -0.06], [e * 0.46, 1.05, -0.12], [e * 0.6, 0.8, -0.08], [e * 0.78 * w, 0.72, -0.02], [e * 0.98 * w, 0.88, -0.06], [e * 1.08 * w, 0.8, -0.04]], [0.02, 0.034, 0.03, 0.034, 0.026, 0.004], (_x, y, _z, c) => { c.set(0xfafaff).lerp(col(0xb9c4e6), 0.5 + 0.5 * Math.sin(y * 34)); }, {}, 26, 6, 1);
      s.put([0, 1.7, -0.24], 0, 1, () => { s.add(new THREE.CircleGeometry(0.47, 48), (x, y, _z, c) => { c.set(0xfff6dc).lerp(col(0xf2d9a6), Math.min(1, Math.hypot(x, y) * 1.2)); }, { gloss: 0.4 }); s.ring(0.47, 0.013, GOLD, [0, 0, 0.004], [0, 0, 0], {}, 60); });
    });
  });
  const g = new THREE.Group(), m = s.mesh('guanyinDragon'); m.castShadow = true; g.add(m, slab(3.5, y0, 2.1)); g.userData.figure = 'guanyin'; g.userData.lod = p.lod ?? 42;
  return { group: g, colliders: [{ x: 0, z: 0, hw: 2.0, hd: 1.25 }], api: { mount: () => 'dragon' } };
}

// ---- 药师佛 ----------------------------------------------------------------------------------------------------------
const LAPIS = 0x4a90d6;
const YAOSHI: Look = {
  seat: 'cross', robe: 0x3574bc, under: 0x4080c4, hem: 0xb4cfe4, kind: PLAIN, wrap: 'open', smooth: true, face: { skin: LAPIS, serene: true, eyes: 'closed', smile: 0.25, fat: 0.4, age: 0, brow: 0x163f78, lip: 0x2462ac, ink: 0x123462 },
  right: { elbow: [-0.38, 0.3, 0.1], wrist: [-0.33, 0.44, 0.3], dir: [0, 1, 0.06], palm: [0.12, 0, 1], grip: 'open' }, left: { elbow: [0.36, 0.26, 0.12], wrist: [0.12, 0.155, 0.36], dir: [-1, 0, 0.1], palm: [0, 1, 0], grip: 'open' },
};
function lapisBuddha(p: P): Built {
  const s = new Sculptor(), k = p.scale ?? 1.45; s.shine = 0.62; const deep = (t: number, c: THREE.Color) => c.set(0x245a9c).lerp(col(0x6aaae4), t);
  s.put([0, 0, 0], 0, k, () => {
    s.lathe([[0.001, 0], [0.62, 0], [0.62, 0.05], [0.56, 0.07], [0.5, 0.13], [0.46, 0.2], [0.5, 0.26], [0.001, 0.26]], 0x1f4f92, { kind: HEM, uv: [3.6, 0.6] }, 32); lotus(s, 0.5, 20, deep, 1, 0.62); s.ring(0.505, 0.014, GOLD, [0, 0.235, 0], [Math.PI / 2, 0, 0], {}, 48); s.put([0, 0.25, 0], 0, 1, () => { s.lathe([[0.001, 0.2], [0.5, 0.2], [0.54, 0.1], [0.42, 0.0]], 0x2a62a8, {}, 30); lotus(s, 0.52, 18, deep, 2, 1.0); });
    s.put([0, 0.55, -0.1], 0, 1, () => {
      monk(s, YAOSHI); s.put([0, 0.835, 0.035], 0, 1, () => { // tight curls and the crown of wisdom
        s.ball(0.075, 0x1d549c, [0, 0.185, -0.03], [1, 0.8, 1], {}, 14); s.ball(0.153, 0x1d549c, [0, 0.03, -0.018], [0.92, 1.12, 1.02], {}, 18); const curl = (c: V3, R0: V3, lo: number, n: number, r: number) => { for (let i = 0; i < n; i++) { const y = 1 - ((i + 0.5) / n) * (1 - lo), q = Math.sqrt(1 - y * y), a = i * 2.39996, x = Math.sin(a) * q, z = Math.cos(a) * q; if (z > 0.18 && y < 0.62 && r > 0.0165) continue; s.ball(r, 0x2766b4, [c[0] + x * R0[0], c[1] + y * R0[1], c[2] + z * R0[2]], [1, 1, 1], {}, 7); } }; curl([0, 0.03, -0.018], [0.143, 0.174, 0.158], -0.45, 190, 0.0172); curl([0, 0.185, -0.03], [0.075, 0.062, 0.075], 0.05, 44, 0.0155); s.ball(0.013, 0xfff2c8, [0, 0.165, 0.118], [1, 0.8, 0.6], glow);
      });
      srivatsa(s, [0, 0.425, 0.168], 0.0215, GOLD);
      // the medicine jar, with its lid and lotus band
      s.put([0.0, 0.2, 0.37], 0, 1, () => { s.lathe([[0.001, 0], [0.055, 0], [0.066, 0.02], [0.07, 0.1], [0.062, 0.135], [0.07, 0.142], [0.066, 0.155], [0.035, 0.178], [0.012, 0.19], [0.016, 0.205], [0.001, 0.218]], 0x5f9ede, { kind: HEM, uv: [0.45, 0.22] }, 24); s.ring(0.071, 0.005, GOLD, [0, 0.03, 0], [Math.PI / 2, 0, 0]); s.ring(0.07, 0.005, GOLD, [0, 0.14, 0], [Math.PI / 2, 0, 0]); });
      s.ring(0.014, 0.003, GOLD, [-0.33, 0.51, 0.335], [0, 0, 0], {}, 14); // the wheel on the raised palm
      s.put([0, 0.6, -0.32], 0, 1, () => { halo(s, 0.5, (x, y, _z, c) => { c.set(Math.hypot(x, y) < 0.36 ? 0xc8a062 : 0xa87c3e); }, 0xd9b26a, null); s.put([0, 0, -0.02], 0, 1, () => { const g = new THREE.RingGeometry(0.5, 0.76, 60, 3), q = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i), q.getY(i)); s.add(g, 0x24599e, { kind: BROCADE }); s.ring(0.76, 0.018, 0x5c9ad8, [0, 0, 0.004], [0, 0, 0], {}, 72); s.ring(0.63, 0.008, 0x8fc0ea, [0, 0, 0.006], [0, 0, 0], {}, 64); for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; if (Math.cos(a) < -0.72) continue; s.ring(0.034, 0.009, 0x6fa8de, [Math.sin(a) * 0.7, Math.cos(a) * 0.7, 0.008], [0, 0, a], {}, 14); s.ball(0.02, 0x8fc0ea, [Math.sin(a) * 0.79, Math.cos(a) * 0.79, 0], [1, 1, 0.5], {}, 7); } }); });
    });
    // white lotuses and leaves at its foot
    for (const [x, z, r] of [[0, 0.72, 0.075], [-0.42, 0.62, 0.05], [0.42, 0.62, 0.05]]) s.put([x, 0.03, z], 0, 1, () => { lotus(s, r, 9, (t, c) => c.set(0xf4d2dc).lerp(col(0xffffff), t), 2, 1.15); s.ball(r * 0.42, 0x4f94da, [0, r * 0.45, 0], [1, 0.7, 1], {}, 9); }); for (const [x, z, r] of [[-0.2, 0.74, 0.12], [0.21, 0.74, 0.13], [-0.58, 0.5, 0.11], [0.58, 0.5, 0.11]]) s.add(new THREE.ConeGeometry(r, 0.035, 18, 1, true, 0.2, 5.9), (px, _y, pz, c) => c.set(0x3f8a52).multiplyScalar(0.85 + 0.2 * Math.sin(Math.atan2(pz, px) * 9)), { at: [x, 0.03, z], rot: [Math.PI, 0, 0] });
  });
  const g = new THREE.Group(), m = s.mesh('lapisBuddha'); m.castShadow = true; g.add(m); g.userData.buddhas = ['bhaisajya']; g.userData.lod = p.lod ?? 42;
  return { group: g, colliders: [{ x: 0, z: 0, hw: 1.0, hd: 0.9 }], api: { cast: () => 'lapis' } };
}
export const SACRED_BUILDERS: Record<string, (p: P) => Built> = { ksitigarbha, guanyinDragon, lapisBuddha };
