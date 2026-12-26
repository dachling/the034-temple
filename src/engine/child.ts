import * as THREE from 'three';
import { cloth, headAt, headGeometry, paint, ribbon, spot, type Ring } from './figure';

// The little human an animal turns into (owner, 2026-12-26): a child about one unit tall in the animal's own colours,
// who keeps its ears, horns, tail or wings. Original designs with the novice monks' face. Everything is one skinned
// mesh, so a child costs one draw call; the shape is built once per kind and shared.

export interface Look {
  hair: number; robe: number; trim: number; skin?: number; eye?: number;
  style?: 'bob' | 'buns' | 'tails' | 'knot' | 'long';
  ears?: 'cat' | 'dog' | 'fox' | 'round' | 'rabbit' | 'deer' | 'elephant' | 'horse'; earIn?: number;
  horns?: 'antlers' | 'dragon' | 'qilin' | 'ox';
  tail?: 'cat' | 'dog' | 'bushy' | 'ring' | 'puff' | 'dragon' | 'fan' | 'bird' | 'fish' | 'peacock' | 'horse' | 'phoenix';
  tailTip?: number;
  wings?: 'bird' | 'butterfly' | 'dragonfly'; wing?: number; wingTip?: number;
  crest?: number; shell?: number; lotus?: boolean; stripes?: number;
}
type V3 = [number, number, number];
export const BONES = ['root', 'body', 'head', 'armL', 'armR', 'legL', 'legR', 'tail', 'wingL', 'wingR', 'earL', 'earR'] as const;
export type BoneId = (typeof BONES)[number];
const AT: Record<BoneId, V3> = { root: [0, 0, 0], body: [0, 0.17, 0], head: [0, 0.525, 0], armL: [0.088, 0.485, 0], armR: [-0.088, 0.485, 0], legL: [0.05, 0.19, 0], legR: [-0.05, 0.19, 0], tail: [0, 0.27, -0.09], wingL: [0.03, 0.43, -0.085], wingR: [-0.03, 0.43, -0.085], earL: [0.115, 0.91, 0], earR: [-0.115, 0.91, 0] };
const UP: Partial<Record<BoneId, BoneId>> = { body: 'root', head: 'body', armL: 'body', armR: 'body', legL: 'root', legR: 'root', tail: 'body', wingL: 'body', wingR: 'body', earL: 'head', earR: 'head' };
type Tint = Parameters<typeof paint>[1];

const cache = new Map<string, THREE.BufferGeometry>();
export function childGeometry(L: Look): THREE.BufferGeometry {
  const key = JSON.stringify(L); let g = cache.get(key); if (g) return g;
  const P: number[] = [], N: number[] = [], C: number[] = [], B: number[] = [], I: number[] = [], m4 = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const col = (n: number) => new THREE.Color(n), shade = (n: number, k: number) => col(n).multiplyScalar(k).getHex(), blend = (a: number, b: number, k: number) => col(a).lerp(col(b), k).getHex();
  /** add a piece in the child's standing space, moved by the named bone */
  const put = (bone: BoneId, geo: THREE.BufferGeometry, tint: Tint | null, at: V3 = [0, 0, 0], scale: number | V3 = 1, rot: V3 = [0, 0, 0]) => {
    if (tint !== null) paint(geo, tint); const s: V3 = typeof scale === 'number' ? [scale, scale, scale] : scale;
    m4.compose(new THREE.Vector3(...at), q.setFromEuler(e.set(...rot)), new THREE.Vector3(...s)); nm.getNormalMatrix(m4);
    const { position: p, normal: n, color: c } = geo.attributes, base = P.length / 3, b = BONES.indexOf(bone);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m4); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.getX(i), c.getY(i), c.getZ(i)); B.push(b, 0, 0, 0); }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) I.push(base + geo.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(base + i);
  };
  const ball = (bone: BoneId, r: number, tint: Tint, at: V3, scale: V3 = [1, 1, 1], rot: V3 = [0, 0, 0], n = 10) => put(bone, new THREE.SphereGeometry(r, n, Math.max(5, Math.round(n * 0.7))), tint, at, scale, rot);
  const tube = (bone: BoneId, pts: V3[], radii: number[], tint: Tint, seg = 10, sides = 7, flat = 1) => {
    const cv = new THREE.CatmullRomCurve3(pts.map((k) => new THREE.Vector3(...k))), t = new THREE.TubeGeometry(cv, seg, 1, sides), p = t.attributes.position, o = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) { cv.getPointAt(i / seg, o); const f = (i / seg) * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(f)), r = radii[k] + (radii[k + 1] - radii[k]) * (f - k); for (let j = 0; j <= sides; j++) { const x = i * (sides + 1) + j; p.setXYZ(x, o.x + (p.getX(x) - o.x) * r, o.y + (p.getY(x) - o.y) * r, o.z + (p.getZ(x) - o.z) * r * flat); } }
    t.computeVertexNormals(); put(bone, t, tint);
  };
  const pair = (f: (s: 1 | -1, side: 'L' | 'R') => void) => { f(1, 'L'); f(-1, 'R'); };

  const skin = L.skin ?? 0xf8d2b4, H = L.hair, robe = L.robe, trim = L.trim, hairT: Tint = (x, y, z, c) => { c.set(H).multiplyScalar(0.86 + 0.16 * Math.sin((Math.atan2(x, z) * 14) + y * 9)); };
  // ---- legs: trousers and little boots
  pair((s, k) => { const b = ('leg' + k) as BoneId, x = s * 0.05; tube(b, [[x, 0.22, 0], [x, 0.12, 0], [x, 0.05, 0]], [0.043, 0.041, 0.034], shade(trim, 0.92), 5, 9); ball(b, 0.042, shade(H, 0.7), [x, 0.028, 0.018], [0.92, 0.68, 1.45]); });
  // ---- the robe: crossed collar, belt, a flared skirt with a coloured hem
  const T: Ring[] = [[0.545, 0.04, 0.04], [0.505, 0.088, 0.066], [0.43, 0.1, 0.08], [0.33, 0.104, 0.086], [0.2, 0.152, 0.134], [0.125, 0.182, 0.164]];
  const cloth1: Tint = (x, y, z, c) => { c.set(robe).multiplyScalar(0.94 + 0.08 * Math.cos(Math.atan2(x, z) * 9)); if (L.stripes !== undefined && Math.sin(y * 74 + Math.abs(x) * 26) > 0.52) c.set(L.stripes); if (y < 0.153) c.set(trim); else if (y < 0.163) c.set(blend(trim, 0xf4d27a, 0.75)); };
  put('body', cloth(T, { seg: 32, rows: 22, fold: 0.012 }), cloth1); ball('body', 0.15, shade(robe, 0.7), [0, 0.2, 0], [0.86, 0.1, 0.76]);
  put('body', cloth([[0.345, 0.107, 0.089], [0.3, 0.114, 0.095]], { seg: 24, rows: 1, out: 0.004 }), trim); ball('body', 0.018, 0xf2c65a, [0, 0.322, 0.102], [1.2, 1, 0.6]);
  tube('body', [[0.075, 0.525, 0.035], [0.03, 0.46, 0.09], [-0.045, 0.36, 0.092]], [0.012, 0.015, 0.014], blend(trim, 0xffffff, 0.35), 9, 5); tube('body', [[-0.075, 0.525, 0.035], [-0.03, 0.465, 0.082], [0.01, 0.425, 0.088]], [0.012, 0.014, 0.012], blend(trim, 0xffffff, 0.35), 8, 5);
  for (const s of [-1, 1]) tube('body', [[s * 0.012, 0.31, 0.104], [s * 0.026, 0.25, 0.135], [s * 0.034, 0.185, 0.155]], [0.008, 0.012, 0.014], trim, 6, 5, 0.6);
  // ---- arms hang straight down from the shoulder; the sleeves widen towards the hand
  pair((s, k) => { const b = ('arm' + k) as BoneId, x = s * 0.088; ball(b, 0.04, robe, [x, 0.482, 0]); tube(b, [[x, 0.49, 0], [x, 0.4, 0], [x, 0.315, 0]], [0.038, 0.045, 0.064], (_x, y, _z, c) => { c.set(y < 0.337 ? trim : robe); }, 8, 11); ball(b, 0.059, shade(trim, 0.8), [x, 0.324, 0], [1, 0.12, 1], [0, 0, 0], 11); tube(b, [[x, 0.36, 0], [x, 0.3, 0]], [0.021, 0.019], skin, 2, 7); ball(b, 0.027, skin, [x, 0.285, 0.002], [0.85, 1.1, 0.95]); ball(b, 0.011, skin, [x - s * 0.02, 0.294, 0.012]); });
  // ---- head
  tube('head', [[0, 0.49, 0], [0, 0.58, 0]], [0.034, 0.034], shade(skin, 0.93), 2, 8);
  const F = 0.72, FY = 0.745, on = (geo: THREE.BufferGeometry, t: Tint | null) => put('head', geo, t, [0, FY, 0.005], F), blush = col(0xf08a80), dark = 0x2a1a16;
  on(headGeometry(col(skin), col(skin), blush, 34, 24), null);
  for (const s of [-1, 1]) {
    const x = s * 0.355, y = 0.01;
    on(spot(headAt, x, y, 0.165, 0.135, 0.003, 0.35, 16), 0xffffff); on(spot(headAt, x - s * 0.004, y, 0.115, 0.128, 0.0055, 0, 16), L.eye ?? 0x5a3420); on(spot(headAt, x - s * 0.004, y + 0.03, 0.075, 0.075, 0.0072, 0, 12), 0x120b0a); on(spot(headAt, x + 0.045, y + 0.06, 0.034, 0.038, 0.0095, 0, 8), 0xffffff); on(spot(headAt, x - 0.04, y - 0.06, 0.018, 0.02, 0.0095, 0, 6), 0xffffff);
    on(ribbon(headAt, [[x - s * 0.165, y + 0.01], [x - s * 0.095, y + 0.105], [x, y + 0.138], [x + s * 0.1, y + 0.108], [x + s * 0.19, y + 0.02]], (t) => 0.024 * (0.5 + t * 0.6), 0.01), dark);
    on(ribbon(headAt, [[x - s * 0.13, 0.225], [x, 0.258], [x + s * 0.14, 0.23]], (t) => 0.026 * Math.sin(Math.PI * (0.15 + t * 0.75)), 0.004), shade(H, 0.6)); on(spot(headAt, s * 0.66, -0.27, 0.12, 0.075, 0.003, 0, 14), blend(skin, 0xf27c78, 0.42));
    if (!L.ears) ball('head', 0.048, skin, [s * 0.183, 0.732, 0], [0.45, 1, 0.75]);
  }
  on(spot(headAt, 0, -0.45, 0.075, 0.052, 0.004, 0.2, 12), 0xb8413f); on(ribbon(headAt, [[-0.125, -0.402], [0, -0.436], [0.125, -0.402]], () => 0.016, 0.007), 0x8a3030); // an open, happy smile
  // ---- hair: a full cap over the crown and the back, with a swept fringe of soft points
  const cap = new THREE.SphereGeometry(0.212, 26, 18), cp = cap.attributes.position;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), a = Math.abs(Math.atan2(x, z)); const line = a < 0.95 ? 0.095 : a < 1.5 ? 0.095 - (a - 0.95) * 0.32 : -0.115; if (y < line) { const k = 0.8 - Math.min(0.25, (line - y) * 1.2), w = a < 1.5 ? k : 0.965 - Math.min(0.5, (line - y) * 2.2); cp.setXYZ(i, x * w, Math.max(y, line - 0.05), z * w); } }
  cap.computeVertexNormals(); put('head', cap, hairT, [0, 0.755, -0.012], [1, 1.04, 1.02]);
  for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, a = u * 1.05, r = 0.207, drop = 0.075 - Math.abs(u) * -0.035 + (i % 2) * 0.014; tube('head', [[Math.sin(a) * 0.12, 0.93, Math.cos(a) * 0.115], [Math.sin(a + 0.05) * r * 0.97, 0.88, Math.cos(a) * r * 0.99], [Math.sin(a + 0.16) * r * 0.99, 0.875 - drop, Math.cos(a + 0.1) * r * 1.0]], [0.022, 0.036, 0.003], hairT, 7, 6, 0.62); }
  for (const s of [-1, 1]) tube('head', [[s * 0.185, 0.84, 0.06], [s * 0.202, 0.74, 0.065], [s * 0.185, 0.635, 0.06]], [0.02, 0.026, 0.003], hairT, 7, 6);
  const style = L.style ?? 'bob';
  if (style === 'buns') for (const s of [-1, 1]) { ball('head', 0.068, hairT, [s * 0.135, 0.955, -0.045], [1, 0.95, 1], [0, 0, 0], 12); put('head', new THREE.TorusGeometry(0.05, 0.012, 5, 14), trim, [s * 0.115, 0.915, -0.04], 1, [Math.PI / 2, s * 0.6, 0]); }
  if (style === 'tails') for (const s of [-1, 1]) { ball('head', 0.028, trim, [s * 0.2, 0.8, -0.06]); tube('head', [[s * 0.205, 0.8, -0.065], [s * 0.285, 0.72, -0.075], [s * 0.275, 0.59, -0.05], [s * 0.245, 0.5, -0.03]], [0.026, 0.05, 0.04, 0.004], hairT, 10, 8); }
  if (style === 'knot') { ball('head', 0.062, hairT, [0, 0.995, -0.03], [1, 1.05, 1], [0, 0, 0], 12); put('head', new THREE.TorusGeometry(0.044, 0.013, 5, 14), trim, [0, 0.958, -0.028], 1, [Math.PI / 2, 0, 0]); }
  if (style === 'long') for (let i = 0; i < 7; i++) { const a = Math.PI + (i - 3) * 0.33; tube('head', [[Math.sin(a) * 0.17, 0.78, Math.cos(a) * 0.17], [Math.sin(a) * 0.205, 0.62, Math.cos(a) * 0.2], [Math.sin(a) * 0.19, 0.42, Math.cos(a) * 0.215], [Math.sin(a) * 0.17, 0.3, Math.cos(a) * 0.2]], [0.05, 0.055, 0.045, 0.004], hairT, 9, 7); }
  if (style === 'bob') for (let i = 0; i < 7; i++) { const a = Math.PI + (i - 3) * 0.4; tube('head', [[Math.sin(a) * 0.17, 0.75, Math.cos(a) * 0.17], [Math.sin(a) * 0.19, 0.64, Math.cos(a) * 0.185], [Math.sin(a) * 0.14, 0.57, Math.cos(a) * 0.14]], [0.055, 0.05, 0.006], hairT, 7, 7); }
  // ---- what stays of the animal
  const inn = L.earIn ?? 0xf6b0ae;
  if (L.ears) pair((s, k) => { const b = ('ear' + k) as BoneId, E = L.ears!;
    if (E === 'cat' || E === 'fox') { const h = E === 'fox' ? 0.16 : 0.12; put(b, new THREE.ConeGeometry(0.066, h, 9), H, [s * 0.118, 0.945 + h * 0.4, -0.005], [1, 1, 0.55], [0, 0, s * -0.22]); put(b, new THREE.ConeGeometry(0.041, h * 0.72, 8), inn, [s * 0.116, 0.937 + h * 0.36, 0.018], [1, 1, 0.45], [0, 0, s * -0.22]); if (L.tailTip !== undefined && E === 'fox') put(b, new THREE.ConeGeometry(0.024, h * 0.36, 7), L.tailTip, [s * 0.137, 0.945 + h * 0.74, -0.005], [1, 1, 0.6], [0, 0, s * -0.22]); }
    if (E === 'dog') tube(b, [[s * 0.115, 0.935, 0], [s * 0.2, 0.93, 0.005], [s * 0.232, 0.83, 0.02], [s * 0.222, 0.76, 0.03]], [0.03, 0.05, 0.056, 0.018], shade(L.tailTip ?? H, 0.9), 9, 8, 0.6);
    if (E === 'round') { ball(b, 0.062, H, [s * 0.145, 0.945, -0.01], [1, 1, 0.5], [0, 0, 0], 12); ball(b, 0.04, inn, [s * 0.146, 0.943, 0.014], [1, 1, 0.4]); }
    if (E === 'rabbit') { ball(b, 0.05, H, [s * 0.085, 1.075, -0.01], [0.85, 2.9, 0.5], [0, 0, s * -0.16], 12); ball(b, 0.03, inn, [s * 0.086, 1.072, 0.012], [0.8, 3.6, 0.45], [0, 0, s * -0.16]); }
    if (E === 'deer' || E === 'horse') { const up = E === 'horse'; ball(b, 0.046, H, up ? [s * 0.1, 1.0, -0.01] : [s * 0.21, 0.885, -0.01], up ? [0.75, 1.75, 0.5] : [1.75, 0.8, 0.5], [0, 0, up ? s * -0.18 : s * -0.25], 12); ball(b, 0.028, inn, up ? [s * 0.1, 0.995, 0.012] : [s * 0.213, 0.883, 0.012], up ? [0.7, 1.9, 0.4] : [1.9, 0.75, 0.4], [0, 0, up ? s * -0.18 : s * -0.25]); }
    if (E === 'elephant') { ball(b, 0.105, H, [s * 0.255, 0.79, -0.03], [1, 1.15, 0.22], [0, s * -0.35, 0], 14); ball(b, 0.074, inn, [s * 0.258, 0.785, -0.012], [1, 1.15, 0.2], [0, s * -0.35, 0], 12); }
  });
  if (L.horns) pair((s) => { const K = L.horns!, bone = 0xf0dcae;
    if (K === 'antlers') { tube('head', [[s * 0.07, 0.94, 0], [s * 0.115, 1.04, -0.01], [s * 0.105, 1.15, 0.02]], [0.014, 0.012, 0.005], 0xb98a56, 8, 6); tube('head', [[s * 0.105, 1.02, -0.005], [s * 0.165, 1.08, 0.01]], [0.01, 0.004], 0xb98a56, 4, 5); }
    if (K === 'dragon') { tube('head', [[s * 0.075, 0.94, -0.02], [s * 0.12, 1.03, -0.06], [s * 0.115, 1.14, -0.075]], [0.017, 0.014, 0.004], bone, 8, 6); tube('head', [[s * 0.115, 1.03, -0.06], [s * 0.18, 1.075, -0.06]], [0.011, 0.004], bone, 4, 5); }
    if (K === 'ox') tube('head', [[s * 0.1, 0.93, -0.01], [s * 0.19, 0.965, 0], [s * 0.2, 1.06, 0.015]], [0.026, 0.02, 0.004], 0xe8dcc0, 9, 7); });
  if (L.horns === 'qilin') tube('head', [[0, 0.95, 0.06], [0, 1.04, 0.075], [0, 1.13, 0.05]], [0.02, 0.014, 0.003], 0xf2c65a, 8, 7);
  if (L.crest !== undefined) for (let i = 0; i < 3; i++) tube('head', [[(i - 1) * 0.02, 0.96, 0], [(i - 1) * 0.05, 1.04 + (i === 1 ? 0.03 : 0), -0.03], [(i - 1) * 0.085, 1.09 + (i === 1 ? 0.04 : 0), -0.08]], [0.008, 0.014, 0.003], L.crest, 7, 6);
  const tip = L.tailTip ?? H, tails: Record<string, () => void> = {
    cat: () => tube('tail', [[0, 0.27, -0.1], [0, 0.2, -0.24], [0.03, 0.29, -0.35], [0.02, 0.43, -0.37]], [0.022, 0.026, 0.026, 0.017], (_x, y, _z, c) => { c.set(y > 0.38 ? tip : H); }, 14, 8),
    dog: () => tube('tail', [[0, 0.27, -0.1], [0, 0.34, -0.21], [0.02, 0.45, -0.2], [0.03, 0.44, -0.13]], [0.03, 0.045, 0.042, 0.014], (_x, y, _z, c) => { c.set(y > 0.42 ? tip : H); }, 12, 8),
    bushy: () => tube('tail', [[0, 0.26, -0.1], [0, 0.22, -0.26], [0, 0.4, -0.38], [0, 0.6, -0.33]], [0.024, 0.075, 0.09, 0.006], (_x, y, _z, c) => { c.set(H).lerp(tmp2.set(tip), THREE.MathUtils.smoothstep(y, 0.44, 0.53)); }, 14, 10),
    ring: () => tube('tail', [[0, 0.26, -0.1], [0, 0.2, -0.26], [0, 0.32, -0.4], [0, 0.5, -0.4]], [0.03, 0.058, 0.06, 0.02], (_x, y, z, c) => { c.set(Math.sin((y - z) * 42) > 0 ? tip : H); }, 22, 9),
    puff: () => ball('tail', 0.055, tip, [0, 0.27, -0.155], [1, 1, 1], [0, 0, 0], 10),
    horse: () => { for (let i = -1; i <= 1; i++) tube('tail', [[0, 0.28, -0.1], [i * 0.02, 0.27, -0.21], [i * 0.04, 0.12, -0.26], [i * 0.05, 0.04, -0.24]], [0.018, 0.03, 0.03, 0.004], tip, 10, 7); },
    dragon: () => { tube('tail', [[0, 0.26, -0.1], [0.03, 0.14, -0.24], [-0.02, 0.17, -0.4], [0.02, 0.32, -0.48]], [0.05, 0.042, 0.03, 0.012], (x, y, z, c) => { c.set(robe).lerp(tmp2.set(0xffffff), Math.sin(z * 90) * Math.sin(x * 90 + y * 40) > 0.3 ? 0.3 : 0); }, 16, 9); for (let i = -1; i <= 1; i++) tube('tail', [[0.02, 0.31, -0.48], [0.02 + i * 0.03, 0.38, -0.52], [0.02 + i * 0.06, 0.43, -0.54]], [0.012, 0.02, 0.003], tip, 6, 6); },
    bird: () => { for (let i = -1; i <= 1; i++) ball('tail', 0.05, i ? H : tip, [i * 0.045, 0.21, -0.2], [0.6, 0.18, 2], [0.55, i * -0.28, 0], 10); },
    fish: () => { for (const s of [-1, 1]) ball('tail', 0.075, (x, _y, z, c) => { c.set(robe).lerp(tmp2.set(tip), 0.3 + 0.35 * Math.sin((x * 3 + z) * 60)); }, [s * 0.06, 0.21, -0.25], [0.8, 0.18, 2.1], [0.35, s * -0.42, 0], 12); },
    peacock: () => { for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.27, x = Math.sin(a), y = Math.cos(a); tube('tail', [[0, 0.28, -0.1], [x * 0.2, 0.28 + y * 0.2, -0.17], [x * 0.44, 0.28 + y * 0.44, -0.2]], [0.008, 0.024, 0.03], 0x2f9a6a, 7, 6, 0.4); ball('tail', 0.042, 0xe0b23a, [x * 0.45, 0.28 + y * 0.45, -0.195], [1, 1, 0.3]); ball('tail', 0.028, 0x2450a8, [x * 0.45, 0.28 + y * 0.45, -0.195], [1, 1, 0.62]); } },
    phoenix: () => { for (let i = -1; i <= 1; i++) { tube('tail', [[0, 0.27, -0.1], [i * 0.08, 0.18, -0.26], [i * 0.15, 0.2, -0.45], [i * 0.2, 0.32, -0.58]], [0.014, 0.03, 0.034, 0.012], i ? tip : robe, 13, 7, 0.6); ball('tail', 0.036, 0xf2c65a, [i * 0.2, 0.33, -0.58], [1, 1, 0.5]); } },
    fan: () => { for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.34; ball('tail', 0.06, i % 2 ? H : tip, [Math.sin(a) * 0.12, 0.27 + Math.cos(a) * 0.06, -0.16], [0.5, 1.7, 0.2], [0.3, 0, -a], 10); } },
  };
  if (L.tail) tails[L.tail]();
  if (L.wings) pair((s, k) => { const b = ('wing' + k) as BoneId, w = L.wing ?? 0xffffff, t = L.wingTip ?? shade(w, 0.8);
    if (L.wings === 'bird') for (let r = 0; r < 2; r++) for (let i = 0; i < 6 - r; i++) { const a = 0.95 - i * 0.27 - r * 0.1, len = (r ? 0.12 : 0.2) + 0.05 * Math.sin(i * 0.9); ball(b, 1, i < 2 && !r ? t : r ? shade(w, 0.96) : w, [s * (0.05 + Math.cos(a) * len * 0.95), 0.44 + Math.sin(a) * len * 0.95, -0.1 - r * -0.012 - i * 0.004], [0.032, len * 0.62, 0.009], [0, 0, s * (a - Math.PI / 2)], 9); }
    if (L.wings === 'butterfly') { const face: Tint = (x, y, _z, c) => { const r = Math.hypot(x, y); c.set(w).lerp(tmp2.set(t), THREE.MathUtils.smoothstep(r, 0.72, 0.86)); if (Math.hypot(x - s * 0.25, y - 0.3) < 0.24) c.set(blend(w, 0xffffff, 0.75)); }; ball(b, 1, face, [s * 0.2, 0.56, -0.115], [0.17, 0.13, 0.008], [0, 0, s * 0.55], 20); ball(b, 1, face, [s * 0.155, 0.345, -0.108], [0.115, 0.1, 0.008], [0, 0, s * -0.6], 18); }
    if (L.wings === 'dragonfly') for (const [y, r] of [[0.5, 0.28], [0.41, -0.12]]) ball(b, 1, (x, _y, _z, c) => { c.set(w).lerp(tmp2.set(t), Math.abs(x) > 0.78 ? 0.7 : 0.12 + 0.12 * Math.sin(x * 40)); }, [s * 0.215, y + Math.sin(r) * 0.19, -0.105], [0.195, 0.036, 0.006], [0, 0, s * r], 16); });
  if (L.shell !== undefined) { ball('body', 0.15, (x, y, _z, c) => { const h = Math.cos(x * 62) * Math.cos((x * 0.5 + y * 0.87) * 62) * Math.cos((x * 0.5 - y * 0.87) * 62); c.set(L.shell!).multiplyScalar(h < -0.06 || h > 0.35 ? 1.35 : 0.85); }, [0, 0.38, -0.105], [0.95, 1.12, 0.55], [0, 0, 0], 18); put('body', new THREE.TorusGeometry(0.143, 0.014, 6, 24), blend(L.shell, 0xf2e2b0, 0.55), [0, 0.38, -0.1], [0.97, 1.14, 1]); }
  if (L.lotus) { ball('root', 0.26, 0x4e9a5c, [0, -0.012, 0], [1, 0.07, 1], [0, 0, 0], 18); for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const a = ((i + r * 0.5) / 9) * Math.PI * 2, R = 0.2 - r * 0.035; ball('root', 0.075, (_x, y, _z, c) => { c.set(0xfff0f3).lerp(tmp2.set(0xf27fa4), THREE.MathUtils.clamp(0.35 + y * 8, 0, 1)); }, [Math.sin(a) * R, 0.035 + r * 0.012, Math.cos(a) * R], [0.62, 1, 0.24], [0.62 - r * 0.2, a, 0, ] as V3, 8); } }

  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(B, 4)); const w = new Float32Array(B.length); for (let i = 0; i < w.length; i += 4) w[i] = 1; g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); g.setIndex(I);
  cache.set(key, g); return g;
}
const tmp2 = new THREE.Color();

/** a skeleton for one child: real bones, so a pose is just a few rotations */
export function childBones() {
  const bone = Object.fromEntries(BONES.map((b) => [b, new THREE.Bone()])) as Record<BoneId, THREE.Bone>, off = (b: BoneId): V3 => { const p = AT[b], u = UP[b] ? AT[UP[b]!] : [0, 0, 0]; return [p[0] - u[0], p[1] - u[1], p[2] - u[2]]; };
  for (const b of BONES) { bone[b].position.set(...off(b)); if (UP[b]) bone[UP[b]!].add(bone[b]); }
  const inv = BONES.map((b) => new THREE.Matrix4().makeTranslation(-AT[b][0], -AT[b][1], -AT[b][2]));
  return { bone, rest: Object.fromEntries(BONES.map((b) => [b, bone[b].position.clone()])) as Record<BoneId, THREE.Vector3>, skeleton: new THREE.Skeleton(BONES.map((b) => bone[b]), inv) };
}
