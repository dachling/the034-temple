import * as THREE from 'three';
import { Tex } from './textures';
import { anim, compact } from './legends';
import { cloth, lift, paint, weld, MATTE, GLOSS, type Ring } from './figure';
import { animal } from './immortals';
import { beast } from './mounts';

// Legendary sacred animals that fly over the temple beside the white dragon (owner, 2026-12-26): the phoenix 凤凰, the
// golden-winged Garuda 金翅鸟, the qilin 麒麟, the winged pixiu 貔貅 and a pair of celestial cranes 仙鹤. Original figures.
// Each follows its own closed loop above the roofs and inside the ring of giant guardians. None of them rides a cloud,
// which would block the view; a thin trail of light marks where each has flown, and all the trails are one draw call.

export const SKY_BEASTS = ['phoenix', 'garuda', 'qilin', 'pixiu', 'cranes'] as const;
export type SkyBeastId = (typeof SKY_BEASTS)[number];
type V3 = [number, number, number];
type Tint = Parameters<typeof paint>[1];
interface Body { g: THREE.Group; wings: THREE.Object3D[]; legs: THREE.Object3D[] }

const C = (n: number) => new THREE.Color(n);
const GOLD = C(0xe8b647), INK = C(0x15101a), WHITE = C(0xfffaf0);
const add = (p: THREE.Object3D, geo: THREE.BufferGeometry, t: Tint, at: V3 = [0, 0, 0], mat: THREE.Material = MATTE) => { const m = new THREE.Mesh(paint(geo, t), mat); m.position.set(...at); p.add(m); return m; };
const ball = (p: THREE.Object3D, r: number, t: Tint, at: V3, s: V3 = [1, 1, 1], mat: THREE.Material = MATTE) => { const m = add(p, new THREE.SphereGeometry(r, 14, 10), t, at, mat); m.scale.set(...s); return m; };
/** a tube whose thickness changes along its length */
const limb = (p: THREE.Object3D, pts: V3[], radii: number[], t: Tint, seg = 12, mat: THREE.Material = MATTE) => {
  const cv = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), n = 8, geo = new THREE.TubeGeometry(cv, seg, 1, n), q = geo.attributes.position, m = new THREE.Vector3();
  for (let j = 0; j <= seg; j++) {
    cv.getPointAt(j / seg, m); const u = (j / seg) * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(u)), r = THREE.MathUtils.lerp(radii[i], radii[i + 1], u - i);
    for (let h = 0; h <= n; h++) { const k = j * (n + 1) + h; q.setXYZ(k, m.x + (q.getX(k) - m.x) * r, m.y + (q.getY(k) - m.y) * r, m.z + (q.getZ(k) - m.z) * r); }
  }
  geo.computeVertexNormals(); return add(p, geo, t, [0, 0, 0], mat);
};
/** a flat feather pointing back (-z) from its root, turned outwards by `turn` */
const feather = (p: THREE.Object3D, at: V3, len: number, wide: number, turn: number, t: (along: number, c: THREE.Color) => void) => {
  const f = new THREE.SphereGeometry(1, 7, 6); f.scale(wide, 0.014, len / 2); f.translate(0, 0, -len / 2); f.rotateY(turn);
  return add(p, f, (x, _y, z, c) => t(Math.min(1, Math.hypot(x, z) / len), c), at);
};
/** layered wing: long flight feathers, two rows of coverts and a strong leading edge. s = side (-1 or 1) */
function wing(s: number, span: number, long: number, base: THREE.Color, mid: THREE.Color, tip: THREE.Color) {
  const w = anim(new THREE.Group()), n = 15;
  const edge = (u: number): V3 => [s * u * span, 0.1 * Math.sin(u * Math.PI) * span * 0.4, 0.2 * Math.sin(u * 2.6) - u * u * 0.16 * span];
  for (let i = 0; i < n; i++) { const u = i / (n - 1), len = long * (0.62 + 0.5 * Math.sin(u * 2.5)); feather(w, edge(0.06 + u * 0.94), len, 0.062 * span * 0.75, s * -(0.04 + u * u * 1.05), (a, c) => { c.copy(mid).lerp(tip, THREE.MathUtils.smoothstep(a, 0.45, 0.9)); }); }
  for (const [row, k, col] of [[0, 0.56, base], [1, 0.33, GOLD]] as [number, number, THREE.Color][]) for (let i = 0; i < 11; i++) { const u = i / 10, e = edge(0.04 + u * 0.9); feather(w, [e[0], e[1] + 0.02 + row * 0.018, e[2] + 0.03], long * k * (0.75 + 0.35 * Math.sin(u * 2.5)), 0.05 * span * 0.8, s * -(0.04 + u * u * 0.95), (a, c) => { c.copy(col).lerp(mid, a * 0.5); }); }
  limb(w, [edge(0), edge(0.33), edge(0.66), edge(1)], [0.085, 0.075, 0.05, 0.02], base, 14);
  return w;
}

function garuda(): Body {
  const g = anim(new THREE.Group()), bronze = C(0xc9822a), red = C(0xb8322a), teal = C(0x1f7f86), wings: THREE.Object3D[] = [], legs: THREE.Object3D[] = [];
  const rings: Ring[] = [[0.62, 0.06, 0.07], [0.42, 0.24, 0.24], [0.08, 0.31, 0.29], [-0.32, 0.22, 0.18], [-0.66, 0.08, 0.05]], body = cloth(rings, { seg: 22, rows: 20 }); body.rotateX(Math.PI / 2);
  add(g, body, (x, y, z, c) => { const k = Math.sin(z * 34) * Math.sin((x + y) * 30); c.copy(GOLD).lerp(k > 0.2 ? bronze : WHITE, k > 0.2 ? 0.55 : y < -0.05 ? 0.35 : 0.05); });
  limb(g, [[0, 0.04, 0.42], [0, 0.2, 0.66], [0, 0.34, 0.78]], [0.24, 0.17, 0.15], (_x, y, z, c) => { c.copy(GOLD).lerp(bronze, 0.4 + 0.4 * Math.sin((y + z) * 44)); }, 14);
  ball(g, 0.18, GOLD, [0, 0.4, 0.84], [0.92, 0.95, 1.1]); // head, with a hooked beak and a fierce but kindly brow
  limb(g, [[0, 0.4, 0.98], [0, 0.4, 1.14], [0, 0.32, 1.24], [0, 0.24, 1.23]], [0.085, 0.07, 0.04, 0.006], C(0xf0a02c), 12, GLOSS); limb(g, [[0, 0.33, 0.98], [0, 0.31, 1.1], [0, 0.285, 1.15]], [0.06, 0.04, 0.01], C(0xd9822a), 6, GLOSS);
  for (const s of [-1, 1]) {
    ball(g, 0.05, WHITE, [s * 0.125, 0.45, 0.94], [0.6, 1, 1], GLOSS); ball(g, 0.029, INK, [s * 0.15, 0.452, 0.965], [0.6, 1.1, 1], GLOSS); limb(g, [[s * 0.06, 0.52, 1.02], [s * 0.14, 0.54, 0.95], [s * 0.2, 0.57, 0.82]], [0.018, 0.028, 0.006], red, 8);
    for (let i = 0; i < 4; i++) limb(g, [[s * 0.13, 0.42 - i * 0.05, 0.78], [s * (0.22 + i * 0.01), 0.42 - i * 0.07, 0.62], [s * 0.24, 0.45 - i * 0.09, 0.46]], [0.045, 0.04, 0.005], i % 2 ? GOLD : red, 8);
    const l = anim(new THREE.Group()); l.position.set(s * 0.15, -0.2, -0.12); g.add(l); legs.push(l); // tucked legs with strong claws
    ball(l, 0.12, bronze, [0, -0.03, -0.02], [0.9, 1.1, 1.3]); limb(l, [[0, -0.1, -0.05], [0, -0.2, -0.16], [0, -0.25, -0.3]], [0.06, 0.045, 0.04], C(0xf0a02c), 8);
    for (const j of [-1, 0, 1]) limb(l, [[0, -0.25, -0.3], [j * 0.07, -0.31, -0.37], [j * 0.08, -0.4, -0.35]], [0.032, 0.026, 0.004], j ? C(0xf0a02c) : INK, 7, GLOSS);
    const w = wing(s, 2.15, 1.0, bronze, GOLD, red); w.position.set(s * 0.2, 0.12, 0.16); g.add(w); wings.push(w);
  }
  add(g, new THREE.CylinderGeometry(0.15, 0.17, 0.07, 18), GOLD, [0, 0.555, 0.8], GLOSS); // crown with the wish-granting jewel
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, h = i === 0 ? 0.2 : 0.13; add(g, new THREE.ConeGeometry(0.036, h, 6), GOLD, [Math.sin(a) * 0.14, 0.59 + h / 2, 0.8 + Math.cos(a) * 0.14], GLOSS); }
  ball(g, 0.075, C(0x37b6c8), [0, 0.67, 0.8], [1, 1.25, 1], GLOSS); add(g, new THREE.TorusGeometry(0.235, 0.024, 7, 26), red, [0, 0.13, 0.54], GLOSS).rotation.x = 0.55; ball(g, 0.055, teal, [0, -0.04, 0.72], [1, 1.2, 0.8], GLOSS);
  for (let i = -4; i <= 4; i++) feather(g, [i * 0.03, 0.01 - Math.abs(i) * 0.006, -0.5], 1.15 - Math.abs(i) * 0.06, 0.1, i * -0.13, (a, c) => { c.copy(GOLD).lerp(a > 0.82 ? teal : a > 0.68 ? red : bronze, a > 0.68 ? 0.9 : a * 0.5); });
  return { g, wings, legs };
}

/** the winged pixiu: a stout jade lion with one horn, a curly golden mane and short wings */
function pixiu(): Body {
  const g = anim(new THREE.Group()), jade = C(0x8fd0b4), deep = C(0x3f9a84), pale = C(0xf0f8ea), red = C(0xc8402f), wings: THREE.Object3D[] = [], legs: THREE.Object3D[] = [];
  const rings: Ring[] = [[0.6, 0.08, 0.1], [0.44, 0.27, 0.3], [0.1, 0.27, 0.28], [-0.25, 0.23, 0.23], [-0.48, 0.25, 0.26], [-0.64, 0.06, 0.07]], body = cloth(rings, { seg: 24, rows: 22 }); body.rotateX(Math.PI / 2);
  add(g, body, (x, y, z, c) => { const k = Math.sin(z * 30) * Math.sin(Math.atan2(x, y) * 9); c.copy(jade).lerp(y < -0.1 ? pale : deep, y < -0.1 ? 0.75 : k > 0.35 ? 0.5 : 0.05); });
  for (let i = 0; i < 9; i++) ball(g, 0.055, GOLD, [0, 0.27 - Math.abs(i - 4) * 0.006, 0.3 - i * 0.1], [0.6, 1, 1.1]); // ridge
  const hy = 0.3, hz = 0.74; ball(g, 0.29, jade, [0, hy, hz], [1.02, 0.92, 0.95]); ball(g, 0.17, pale, [0, hy - 0.08, hz + 0.23], [1.2, 0.72, 0.85]); ball(g, 0.065, C(0x2a5a50), [0, hy + 0.01, hz + 0.37], [1.35, 0.8, 0.7], GLOSS);
  ball(g, 0.13, red, [0, hy - 0.17, hz + 0.21], [1.1, 0.42, 0.8]); ball(g, 0.12, pale, [0, hy - 0.235, hz + 0.17], [1.05, 0.42, 0.9]);
  limb(g, [[0, hy + 0.2, hz + 0.06], [0, hy + 0.38, hz - 0.02], [0, hy + 0.52, hz - 0.17], [0, hy + 0.56, hz - 0.33]], [0.075, 0.06, 0.04, 0.008], GOLD, 12, GLOSS);
  for (const s of [-1, 1]) {
    ball(g, 0.072, WHITE, [s * 0.13, hy + 0.09, hz + 0.21], [1, 1, 0.6], GLOSS); ball(g, 0.042, INK, [s * 0.135, hy + 0.09, hz + 0.25], [0.95, 1.1, 0.5], GLOSS); ball(g, 0.014, WHITE, [s * 0.122, hy + 0.11, hz + 0.272], [1, 1, 0.6], GLOSS);
    limb(g, [[s * 0.05, hy + 0.17, hz + 0.24], [s * 0.15, hy + 0.21, hz + 0.21], [s * 0.26, hy + 0.17, hz + 0.1]], [0.03, 0.045, 0.01], GOLD, 8); const e = ball(g, 0.09, jade, [s * 0.27, hy + 0.17, hz - 0.04], [0.5, 1.1, 0.8]); e.rotation.z = s * -0.7;
    add(g, new THREE.ConeGeometry(0.018, 0.075, 6), WHITE, [s * 0.09, hy - 0.16, hz + 0.31], GLOSS).rotation.x = Math.PI;
    for (let i = 0; i < 3; i++) limb(g, [[s * 0.12, hy - 0.06, hz + 0.33], [s * 0.3, hy - 0.02 - i * 0.06, hz + 0.32], [s * 0.42, hy - i * 0.08, hz + 0.2]], [0.012, 0.01, 0.003], GOLD, 7);
    const w = wing(s, 1.25, 0.72, jade, pale, deep); w.position.set(s * 0.2, 0.17, 0.18); g.add(w); wings.push(w);
  }
  for (let i = 0; i < 22; i++) { const a = (i / 11) * Math.PI * 2, far = i > 10 ? 1 : 0, r = 0.3 + far * 0.05; ball(g, 0.095 - far * 0.01, i % 3 ? GOLD : C(0xd9822a), [Math.sin(a + far * 0.28) * r, hy - 0.02 + Math.cos(a + far * 0.28) * r * 0.95, hz - 0.1 - far * 0.13]); } // curls
  for (const k of [0, 1]) { // two pairs of legs, reaching forward and back as it bounds through the air
    const l = anim(new THREE.Group()); l.position.set(0, -0.12, k ? -0.4 : 0.36); g.add(l); legs.push(l);
    for (const s of [-1, 1]) { const f = k ? -1 : 1; limb(l, [[s * 0.18, 0, 0], [s * 0.21, -0.18, f * 0.12], [s * 0.2, -0.3, f * 0.32]], [0.13, 0.1, 0.08], jade, 9); ball(l, 0.1, pale, [s * 0.2, -0.33, f * 0.38], [1, 0.7, 1.25]); for (const j of [-1, 0, 1]) ball(l, 0.024, GOLD, [s * 0.2 + j * 0.05, -0.36, f * 0.38 + 0.11], [0.8, 0.8, 1.5], GLOSS); ball(l, 0.07, GOLD, [s * 0.22, -0.15, f * 0.05 - 0.08], [0.7, 1.3, 1]); }
  }
  for (let i = 0; i < 5; i++) limb(g, [[0, 0.1, -0.56], [(i - 2) * 0.06, 0.3, -0.76], [(i - 2) * 0.13, 0.36 + (i % 2) * 0.08, -1.02], [(i - 2) * 0.17, 0.26, -1.26]], [0.05, 0.07, 0.06, 0.006], i % 2 ? C(0xd9822a) : GOLD, 12);
  return { g, wings, legs };
}

/** the qilin: a deer's body in blue scales, a dragon's head with antlers, and mane, tail and hooves of flame */
function qilin(): Body {
  const g = anim(new THREE.Group()), blue = C(0x3f7fc4), deep = C(0x24508f), cream = C(0xffeec4), fire = C(0xf2702a), legs: THREE.Object3D[] = [];
  const scale: Tint = (x, y, z, c) => { const k = Math.sin(z * 40) * Math.sin(Math.atan2(x, y) * 10); c.copy(k > 0.15 ? deep : blue); if (y < -0.1) c.lerp(cream, 0.85); };
  const flame = (p: THREE.Object3D, pts: V3[], r: number) => { const o = new THREE.Vector3(...pts[0]), far = o.distanceTo(new THREE.Vector3(...pts[pts.length - 1])), v = new THREE.Vector3(); return limb(p, pts, [r, r * 1.15, r * 0.7, 0.004], (x, y, z, c) => { c.copy(fire).lerp(C(0xffdc5e), THREE.MathUtils.clamp(v.set(x, y, z).distanceTo(o) / far, 0, 1)); }, 9); };
  const rings: Ring[] = [[0.62, 0.07, 0.09], [0.46, 0.22, 0.26], [0.12, 0.21, 0.22], [-0.24, 0.18, 0.18], [-0.48, 0.2, 0.22], [-0.64, 0.05, 0.06]], body = cloth(rings, { seg: 26, rows: 26 }); body.rotateX(Math.PI / 2); add(g, body, scale);
  limb(g, [[0, 0.05, 0.44], [0, 0.28, 0.66], [0, 0.52, 0.76]], [0.22, 0.16, 0.13], (x, y, z, c) => { c.copy(Math.sin(y * 44) * Math.sin(x * 50) > 0.15 ? deep : blue); if (z > 0.6 + (y - 0.2) * 0.45 + 0.08) c.copy(cream); }, 14);
  const hy = 0.62, hz = 0.84; ball(g, 0.18, blue, [0, hy, hz], [1, 0.92, 1.05]); ball(g, 0.125, blue, [0, hy - 0.03, hz + 0.21], [1.02, 0.7, 1.35]); ball(g, 0.075, cream, [0, hy + 0.0, hz + 0.35], [1.35, 0.75, 0.8]); ball(g, 0.105, cream, [0, hy - 0.115, hz + 0.16], [0.95, 0.42, 1.4]);
  for (const k of [0, 1, 2]) flame(g, [[(k - 1) * 0.05, hy - 0.14, hz + 0.2], [(k - 1) * 0.07, hy - 0.26, hz + 0.18], [(k - 1) * 0.08, hy - 0.36, hz + 0.08]], 0.028); // beard
  for (const s of [-1, 1]) {
    ball(g, 0.024, INK, [s * 0.05, hy + 0.02, hz + 0.405]); ball(g, 0.062, WHITE, [s * 0.115, hy + 0.09, hz + 0.1], [0.75, 1, 0.9], GLOSS); ball(g, 0.036, INK, [s * 0.143, hy + 0.092, hz + 0.128], [0.7, 1.1, 0.8], GLOSS); ball(g, 0.012, WHITE, [s * 0.152, hy + 0.11, hz + 0.148], [1, 1, 1], GLOSS);
    limb(g, [[s * 0.05, hy + 0.15, hz + 0.18], [s * 0.13, hy + 0.19, hz + 0.1], [s * 0.21, hy + 0.2, hz - 0.03]], [0.018, 0.034, 0.005], GOLD, 8);
    limb(g, [[s * 0.07, hy + 0.14, hz - 0.03], [s * 0.15, hy + 0.32, hz - 0.13], [s * 0.21, hy + 0.5, hz - 0.17], [s * 0.18, hy + 0.66, hz - 0.13]], [0.036, 0.03, 0.022, 0.005], GOLD, 12, GLOSS); limb(g, [[s * 0.15, hy + 0.32, hz - 0.13], [s * 0.18, hy + 0.42, hz - 0.03], [s * 0.17, hy + 0.5, hz + 0.02]], [0.024, 0.016, 0.004], GOLD, 7, GLOSS); limb(g, [[s * 0.2, hy + 0.46, hz - 0.17], [s * 0.3, hy + 0.54, hz - 0.23], [s * 0.34, hy + 0.63, hz - 0.23]], [0.02, 0.014, 0.004], GOLD, 7, GLOSS);
    const e = ball(g, 0.08, blue, [s * 0.2, hy + 0.1, hz - 0.07], [1.1, 0.45, 0.4]); e.rotation.z = s * 0.45; limb(g, [[s * 0.09, hy - 0.02, hz + 0.36], [s * 0.26, hy + 0.05, hz + 0.36], [s * 0.38, hy - 0.05, hz + 0.18], [s * 0.46, hy + 0.02, hz - 0.02]], [0.014, 0.012, 0.009, 0.003], GOLD, 14);
    for (let i = 0; i < 4; i++) flame(g, [[s * 0.14, hy - 0.02 - i * 0.055, hz - 0.03], [s * 0.24, hy + 0.0 - i * 0.075, hz - 0.17], [s * 0.25, hy + 0.05 - i * 0.09, hz - 0.36]], 0.045);
  }
  for (let i = 0; i < 9; i++) { const u = i / 8, y = hy + 0.14 - u * 0.42, z = hz - 0.12 - u * 0.36, x = i & 1 ? 0.05 : -0.05; flame(g, [[x * 0.4, y, z], [x, y + 0.13, z - 0.13], [x * 1.6, y + 0.14, z - 0.32]], 0.062); }
  for (let i = 0; i < 8; i++) ball(g, 0.036, GOLD, [0, 0.215 - Math.abs(i - 3.5) * 0.007, 0.26 - i * 0.1], [0.6, 1.1, 1.2]);
  for (const k of [0, 1]) {
    const l = anim(new THREE.Group()), f = k ? -1 : 1; l.position.set(0, -0.08, k ? -0.42 : 0.38); g.add(l); legs.push(l);
    for (const s of [-1, 1]) { const h: V3 = [s * 0.15, -0.5, f * 0.36]; limb(l, [[s * 0.13, 0, 0], [s * 0.16, -0.22, f * 0.17], [s * 0.15, -0.34, f * 0.2], h], [0.11, 0.075, 0.05, 0.045], blue, 11); ball(l, 0.06, GOLD, h, [0.95, 0.8, 1.2], GLOSS); for (const j of [-1, 0, 1]) flame(l, [[h[0] + j * 0.02, h[1] + 0.05, h[2] - 0.03], [h[0] + j * 0.07, h[1] + 0.08, h[2] - 0.16], [h[0] + j * 0.08, h[1] + 0.16 + (j ? 0 : 0.05), h[2] - 0.32]], 0.036); }
  }
  for (let i = 0; i < 6; i++) flame(g, [[0, 0.08, -0.56], [(i - 2.5) * 0.05, 0.26, -0.76], [(i - 2.5) * 0.1, 0.24 + (i % 2) * 0.12, -1.04], [(i - 2.5) * 0.13, 0.34 + (i % 2) * 0.1, -1.36]], 0.06);
  return { g, wings: [], legs };
}

interface Flight { id: SkyBeastId; scale: number; speed: number; beat: number; glow: number; loop: V3[] }
/** loops as [x, height, z], above every roof and inside the ring of giants. Each kind keeps to its own height, so no two ever meet:
 *  the qilin and pixiu (on their own sides of the temple) lowest, then the phoenix, the cranes and the Garuda */
const FLIGHTS: Flight[] = [
  { id: 'phoenix', scale: 3.6, speed: 7.5, beat: 2.3, glow: 0xffa24a, loop: [[0, 35, 40], [38, 35, 30], [54, 35, -6], [34, 35, -44], [-4, 35, -56], [-40, 35, -40], [-52, 35, -2], [-34, 35, 32]] },
  { id: 'garuda', scale: 4.4, speed: 9, beat: 1.5, glow: 0xffd766, loop: [[70, 53, 0], [48, 53, 44], [0, 53, 58], [-48, 53, 44], [-70, 54, -4], [-46, 54, -54], [4, 54, -76], [52, 53, -50]] },
  { id: 'qilin', scale: 3.4, speed: 6, beat: 2.6, glow: 0xffa050, loop: [[-14, 25, 44], [-40, 25, 34], [-58, 25, 2], [-46, 25, -34], [-22, 26, -46], [-10, 26, -12]] },
  { id: 'pixiu', scale: 3.6, speed: 6, beat: 3, glow: 0xa8f0c0, loop: [[14, 25, 44], [10, 26, -12], [22, 26, -46], [46, 25, -34], [58, 25, 2], [40, 25, 34]] },
  { id: 'cranes', scale: 2.4, speed: 5.5, beat: 2.7, glow: 0xdff0ff, loop: [[0, 44, -62], [36, 44, -34], [32, 44, 12], [0, 44, 30], [-32, 44, 12], [-36, 44, -34]] },
];
const MOTES = 26, TAILS = 5, LINKS = 16;

export class SkyBeasts {
  group = new THREE.Group();
  list: { id: SkyBeastId; root: THREE.Group; body: Body; label?: THREE.Sprite }[] = [];
  private fly: { f: Flight; curve: THREE.CatmullRomCurve3; len: number }[];
  private glow = { value: 0 };
  private motes: THREE.Points; private tail: THREE.Mesh;
  private p = new THREE.Vector3(); private a = new THREE.Vector3(); private b = new THREE.Vector3(); private s = new THREE.Vector3(); private m = new THREE.Matrix4();

  constructor() {
    this.group.name = 'skyBeasts';
    // the visitors' cloth and shine, but lit a little from within so that they read against the sky, more so at night
    const own = (src: THREE.MeshStandardMaterial, rough: number) => { const m = lift(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, side: src.side }), 0.3), first = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { first.call(m, sh, r); sh.uniforms.uSky = this.glow; sh.fragmentShader = 'uniform float uSky;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * uSky;'); }; m.customProgramCacheKey = () => 'skybeast'; return m; };
    const matte = own(MATTE, 0.8), gloss = own(GLOSS, 0.3);
    this.fly = FLIGHTS.map((f) => { const curve = new THREE.CatmullRomCurve3(f.loop.map((q) => new THREE.Vector3(...q)), true, 'centripetal'); curve.arcLengthDivisions = 400; return { f, curve, len: curve.getLength() }; });
    for (const { f } of this.fly) for (let n = 0; n < (f.id === 'cranes' ? 2 : 1); n++) {
      const body = f.id === 'garuda' ? garuda() : f.id === 'pixiu' ? pixiu() : f.id === 'qilin' ? qilin() : this.borrowed(f.id), root = new THREE.Group();
      body.g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = m.material === GLOSS ? gloss : matte; m.castShadow = false; } });
      root.add(body.g); compact(root); root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry = weld(m.geometry); m.castShadow = false; } });
      root.scale.setScalar(f.scale); this.group.add(root); this.list.push({ id: f.id, root, body });
    }
    // trails of light, one draw call for all
    const n = this.list.length * MOTES, col = new Float32Array(n * 3), c = new THREE.Color(); this.list.forEach((b, i) => { c.set(FLIGHTS.find((f) => f.id === b.id)!.glow); for (let k = 0; k < MOTES; k++) c.clone().multiplyScalar(1 - k / MOTES).toArray(col, (i * MOTES + k) * 3); });
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.motes = new THREE.Points(pg, new THREE.PointsMaterial({ map: Tex.soft(), size: 0.7, vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); this.motes.frustumCulled = false; this.group.add(this.motes);
    // the phoenix's five long tail streamers, which follow the very path it has flown
    const tg = new THREE.BufferGeometry(), tc: number[] = [], ix: number[] = [], hues = [C(0xd8322c), GOLD, C(0xf07a2c), GOLD, C(0x2f9a9a)];
    for (let k = 0; k < TAILS; k++) for (let i = 0; i <= LINKS; i++) { const u = i / LINKS; c.copy(hues[k]).lerp(u > 0.86 ? C(0x2f8dc0) : GOLD, u > 0.86 ? 0.8 : 0.25 + 0.25 * Math.sin(i * 1.9)); tc.push(c.r, c.g, c.b, c.r, c.g, c.b); if (i < LINKS) { const q = (k * (LINKS + 1) + i) * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TAILS * (LINKS + 1) * 6), 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3)); tg.setIndex(ix);
    this.tail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); this.tail.frustumCulled = false; this.group.add(this.tail);
  }

  /** the phoenix and the cranes share their shapes with the guests' own animals */
  private borrowed(id: SkyBeastId): Body {
    const m = id === 'phoenix' ? beast('phoenix', 0xe8502e, 0xc4272c) : animal('crane');
    return { g: m.g, wings: m.wings ? m.limbs : [], legs: m.wings ? [] : m.limbs };
  }

  names(of: (id: SkyBeastId) => string) {
    let last = ''; for (const n of this.list) { if (n.label) { n.label.removeFromParent(); n.label.material.map?.dispose(); n.label.material.dispose(); n.label = undefined; } if (n.id === last) continue; last = n.id; const l = (n.label = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.label(of(n.id), 'rgba(255,246,224,0.92)', '#5a3b12'), transparent: true, depthWrite: false, fog: false }))); l.scale.set(8, 1.5, 1); this.group.add(l); }
  }

  /** where flight i is, `back` metres behind its leader */
  private at(i: number, now: number, back: number, out: THREE.Vector3) { const { f, curve, len } = this.fly[i]; return curve.getPointAt((((now * f.speed - back) / len) % 1 + 1) % 1, out); }

  update(now: number, o: { night: number; calm: boolean; labels: boolean }) {
    this.glow.value = 0.12 + o.night * 0.5; const t = o.calm ? now * 0.35 : now, up = THREE.Object3D.DEFAULT_UP, mp = this.motes.geometry.attributes.position as THREE.BufferAttribute;
    this.list.forEach((n, j) => {
      const i = this.fly.findIndex((q) => q.f.id === n.id), { f } = this.fly[i], mate = n.id === 'cranes' && this.list[j - 1]?.id === 'cranes', back = mate ? 6 : 0, side = n.id === 'cranes' ? (mate ? -2.6 : 2.6) : 0;
      this.at(i, t, back, this.p); this.at(i, t, back - 1.5, this.a); this.at(i, t, back - 9, this.b); this.a.sub(this.p).normalize(); this.b.sub(this.p).normalize();
      const turn = this.b.z * this.a.x - this.b.x * this.a.z; // > 0: curving to its right
      this.m.lookAt(this.s.copy(this.p).add(this.a), this.p, up); n.root.quaternion.setFromRotationMatrix(this.m);
      const beat = t * f.beat + j * 1.7, glide = o.calm ? 0 : 0.45 + 0.55 * THREE.MathUtils.smoothstep(Math.sin(t * 0.33 + j * 2), -0.5, 0.3), flap = Math.sin(beat * (n.id === 'pixiu' ? 1.6 : 1)) * glide;
      this.s.crossVectors(this.a, up).normalize(); n.root.position.copy(this.p).addScaledVector(this.s, side); n.root.position.y += (n.body.wings.length ? -flap * 0.12 : Math.sin(beat) * 0.12) * f.scale + Math.sin(t * 0.5 + j) * 0.6;
      n.root.rotateZ(THREE.MathUtils.clamp(turn * 1.6, -0.55, 0.55)); if (!n.body.wings.length || n.id === 'pixiu') n.root.rotateX(Math.sin(beat) * 0.09);
      n.body.wings.forEach((w, k) => { w.rotation.z = (k ? 1 : -1) * (0.12 + flap * 0.62); });
      n.body.legs.forEach((l, k) => { l.rotation.x = n.id === 'garuda' ? 0.12 * Math.sin(t + k) : (k ? 1 : -1) * Math.sin(beat) * 0.42 * (o.calm ? 0.2 : 1); });
      for (let k = 0; k < MOTES; k++) { const q = this.at(i, t, back + f.scale * 0.8 + k * 0.5, this.b), w = k * 1.3 + t * 1.1; mp.setXYZ(j * MOTES + k, q.x + this.s.x * side + Math.sin(w) * 0.05 * k, q.y + Math.sin(w * 0.8) * 0.06 * k - k * 0.03, q.z + this.s.z * side + Math.cos(w) * 0.05 * k); }
      if (n.label) { n.label.visible = o.labels; n.label.position.copy(n.root.position); n.label.position.y += f.scale * 1.15 + 1; }
    });
    mp.needsUpdate = true;
    const tp = this.tail.geometry.attributes.position as THREE.BufferAttribute, bird = this.list[0];
    for (let k = 0; k < TAILS; k++) for (let i = 0; i <= LINKS; i++) {
      const u = i / LINKS, q = this.at(0, t, 5.4 + u * (9 + (2 - Math.abs(k - 2)) * 1.6), this.b), wave = Math.sin(t * 2 - u * 5 + k * 1.1); this.at(0, t, 5 + u * 10, this.a); this.at(0, t, 3 + u * 10, this.s); this.a.sub(this.s).normalize(); this.s.crossVectors(this.a, up).normalize();
      const x = (k - 2) * (0.4 + u * 1.05) + wave * u * 0.5, y = bird.root.position.y - this.at(0, t, 0, this.a).y + Math.cos(t * 1.7 - u * 4 + k) * u * 0.7 - u * 0.5, half = 0.2 * (1 - u * 0.4) + (u > 0.84 ? 0.26 * Math.sin(((u - 0.84) / 0.16) * Math.PI) : 0) + (i === LINKS ? -0.1 : 0), v = (k * (LINKS + 1) + i) * 2;
      tp.setXYZ(v, q.x + this.s.x * (x - half), q.y + y, q.z + this.s.z * (x - half)); tp.setXYZ(v + 1, q.x + this.s.x * (x + half), q.y + y + 0.12, q.z + this.s.z * (x + half));
    }
    tp.needsUpdate = true;
  }
}
