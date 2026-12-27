import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MATTE, paint } from './figure';

// The guardian ward (owner's scene, 2026-12-26): now and then ten dark spirits, each a different shape, hurl themselves at
// the temple from every side, flatten against an invisible dome of golden-white light, and are driven off. Runes on the four
// corner pillars flare together, and pale sparks hiss where claws scrape. When the last spirit has backed away the golden
// dome turns to rainbow light for ten seconds, then fades. The whole scene is a pure function of its own time t, so every
// visitor sees the same. Kept gentle for children and light-sensitive visitors: the dome brightens once and holds, with
// only soft local glows where it is struck; never a strobe.

/** the shapes, in the order they strike */
export const SPIRITS = ['shade', 'serpent', 'bat', 'wolf', 'spider', 'bull', 'kraken', 'owl', 'centipede', 'hand'] as const;
const N = SPIRITS.length;
/** first strikes, one spirit after another; then all ten together */
export const WARD_HITS = SPIRITS.map((_, i) => 8 + i * 3.2);
export const WARD_LAST = 44;
/** the rainbow dome: fades in, stands for ten seconds, fades out */
export const WARD_BOW: [number, number] = [56, 66];
export const WARD_LENGTH = 72;
/** the shared scene plays once every 20 minutes of server time */
export const WARD_PERIOD = 1200, WARD_OFFSET = 420;
/** how high each strikes (radians in the dome's own unit sphere): above the roofs. The first is where the visitor looks. */
const RISES = [0.95, 0.72, 1.12, 0.64, 0.86, 1.0, 0.74, 1.16, 0.62, 0.9];
export const RISE = RISES[0];
const PRESS = 2.6, PRESS_LAST = 4; // how long they claw at the dome
const S = THREE.MathUtils.smoothstep;

export interface SpiritState { k: number; angle: number; rise: number; press: number; seen: number; age: number; hitAngle: number }
/** Where spirit i is at time t. k is the distance from the centre (1 = on the dome); bearings go right round the temple. */
export function spiritState(i: number, t: number): SpiritState {
  const h1 = WARD_HITS[i], h2 = WARD_LAST + ((i * 3) % N) * 0.2, a1 = t - h1, a2 = t - h2;
  const press = Math.max(S(a1, 0, 0.35) * (1 - S(a1, PRESS, PRESS + 0.9)), S(a2, 0, 0.35) * (1 - S(a2, PRESS_LAST, PRESS_LAST + 1)));
  const lunge = Math.max(S(a1, -1.4, 0) ** 2 * (1 - S(a1, PRESS, PRESS + 1.8)), S(a2, -1.6, 0) ** 2 * (1 - S(a2, PRESS_LAST, PRESS_LAST + 2)));
  // after its first strike each circles on with the others, so they close in from every side for the last one
  const at = (q: number) => (i * 3 * Math.PI * 2) / N + 0.95 * S(q, h1 + PRESS + 0.5, h2 - 1.5) - 0.5 * (1 - S(q, 0, h1 - 1)) + 0.07 * (S(q, h1 + 0.2, h1 + PRESS) + S(q, h2 + 0.2, h2 + PRESS_LAST));
  const far = 1.34 + (i % 3) * 0.07 + 1.4 * (1 - S(t, h1 - 8, h1 - 0.5)) + 2.2 * S(a2, PRESS_LAST + 1.5, PRESS_LAST + 8);
  const age = a2 >= 0 ? a2 : a1;
  return { k: far + (1 - far) * lunge, angle: at(t), rise: RISES[i] + 0.05 * Math.sin(t * 0.5 + i), press, seen: S(t, h1 - 7, h1 - 2.5) * (1 - S(a2, PRESS_LAST + 1.5, PRESS_LAST + 6)), age, hitAngle: at(Math.min(t, a2 >= 0 ? h2 + PRESS_LAST : h1 + PRESS)) };
}
/** How bright the dome stands, and how much of it has turned to rainbow. */
export const domeState = (t: number) => ({ power: S(t, WARD_HITS[0] - 1.2, WARD_HITS[0] + 1.6) * (0.5 + 0.14 * S(t, WARD_LAST - 1.5, WARD_LAST + 2) + 0.24 * S(t, WARD_BOW[0] - 2, WARD_BOW[0])) * (1 - S(t, WARD_BOW[1], WARD_BOW[1] + 3.5)), bow: S(t, WARD_BOW[0] - 2, WARD_BOW[0]) });

const NOISE = /* glsl */`
  float wob(vec3 p, float t) { return sin(p.x * 3.1 + t * 1.7) * sin(p.y * 3.7 - t * 1.3) * 0.5 + sin(p.z * 5.3 + p.x * 4.0 + t * 2.3) * 0.28 + sin(p.y * 9.0 - p.z * 7.0 - t * 3.1) * 0.13; }`;
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

type V3 = [number, number, number];
/** Ten boiling shapes in one mesh. Each faces +z (the temple), about one unit across; aFx = spirit, boil, ember. */
function shapes(low: boolean) {
  const out: THREE.BufferGeometry[] = []; let id = 0;
  const put = (g: THREE.BufferGeometry, boil: number, ember = 0) => {
    const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); const c = n.attributes.position.count, a = new Float32Array(c * 3); for (let i = 0; i < c; i++) a.set([id, boil, ember], i * 3);
    n.setAttribute('aFx', new THREE.BufferAttribute(a, 3)); out.push(n);
  };
  const blob = (x: number, y: number, z: number, sx: number, sy = sx, sz = sx, boil = 0.2) => {
    const g = new THREE.IcosahedronGeometry(1, (low ? 4 : 7) + (sx > 0.7 ? 2 : 0)), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) n.setXYZ(i, p.getX(i), p.getY(i), p.getZ(i)); // smooth
    g.scale(sx, sy, sz); g.translate(x, y, z); put(g, boil * Math.min(sx, sy, sz));
  };
  const limb = (pts: V3[], r0: number, r1 = 0.012, boil = 0.03) => {
    const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg = low ? 9 : 14, g = new THREE.TubeGeometry(cv, seg, 1, 6), p = g.attributes.position, m = new THREE.Vector3();
    for (let j = 0; j <= seg; j++) { cv.getPointAt(j / seg, m); const r = r0 + (r1 - r0) * (j / seg); for (let h = 0; h <= 6; h++) { const q = j * 7 + h; p.setXYZ(q, m.x + (p.getX(q) - m.x) * r, m.y + (p.getY(q) - m.y) * r, m.z + (p.getZ(q) - m.z) * r); } }
    put(g, boil);
  };
  const eye = (x: number, y: number, z: number, r = 0.15, slant = 0.42, flat = 0.5) => { const g = new THREE.SphereGeometry(r, 12, 8); g.scale(1.45, flat, 0.5); g.rotateZ(Math.sign(x) * slant); g.translate(x, y, z); put(g, 0, 1); };
  const both = (f: (s: number) => void) => { f(-1); f(1); };
  const tail = () => { blob(0.45, 0.25, -0.75, 0.6); blob(-0.5, 0.05, -0.85, 0.56); blob(0.1, -0.2, -1.4, 0.45); blob(-0.05, 0.3, -1.95, 0.3); };
  const claws = (s: number, spread = 1) => { for (let i = 0; i < 4; i++) { const f = (i - 1.5) * 0.2 * spread, y = 0.18 + (1.5 - Math.abs(i - 1.5)) * 0.14; limb([[s * (1 + f * 0.3), 0.16, 1.02], [s * (1 + f * 1.3), y + 0.24, 1.2], [s * (0.98 + f * 1.7), y + 0.1, 1.42]], 0.07); } };
  const draw: Record<(typeof SPIRITS)[number], () => void> = {
    shade() { blob(0, 0, 0, 1); tail(); both((s) => { eye(s * 0.36, 0.26, 1.0); limb([[s * 0.7, -0.1, 0.2], [s * 1.12, 0.05, 0.62], [s, 0.16, 1.05]], 0.13, 0.1); claws(s); }); },
    serpent() { // a horned snake rearing out of its own coils
      const path: V3[] = [[0, 0.55, 0.75], [0, 0.35, 0.25], [0.45, -0.1, 0], [0.55, -0.5, -0.5], [-0.3, -0.55, -0.9], [-0.7, -0.1, -1.3], [0, 0.35, -1.8], [0.6, 0.1, -2.4], [0.2, -0.3, -3]]; const cv = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)));
      for (let i = 0; i < 17; i++) { const p = cv.getPointAt(i / 16), r = 0.42 * (1 - (i / 16) * 0.78); blob(p.x, p.y, p.z, r, r, r * 1.25, 0.16); }
      blob(0, 0.6, 0.85, 0.5, 0.36, 0.55, 0.12); both((s) => { eye(s * 0.27, 0.74, 1.24, 0.11); limb([[s * 0.2, 0.85, 0.7], [s * 0.42, 1.2, 0.5], [s * 0.4, 1.5, 0.15]], 0.09); limb([[s * 0.12, 0.42, 1.3], [s * 0.13, 0.25, 1.42], [s * 0.1, 0.05, 1.42]], 0.05); }); },
    bat() { blob(0, 0, 0, 0.5, 0.6, 0.5); blob(0, 0.5, 0.25, 0.4, 0.36, 0.38, 0.14); both((s) => {
      limb([[s * 0.18, 0.7, 0.2], [s * 0.3, 1.0, 0.15], [s * 0.36, 1.25, 0.1]], 0.13); eye(s * 0.17, 0.55, 0.62, 0.1);
      for (let i = 0; i < 6; i++) { const u = i / 5; blob(s * (0.5 + u * 1.5), 0.35 * Math.sin(u * 2.6) + 0.1, -0.1 - u * 0.4, 0.34, 0.42 * (1 - u * 0.45), 0.1, 0.5); limb([[s * (0.35 + u * 1.45), 0.35 * Math.sin(u * 2.6) + 0.3, 0], [s * (0.45 + u * 1.6), 0.1, -0.1 - u * 0.3], [s * (0.5 + u * 1.7), -0.75 + u * 0.35, -0.2 - u * 0.4]], 0.06); }
      limb([[s * 0.4, 0.3, 0.1], [s * 1.1, 0.85, 0], [s * 2.2, 0.35, -0.5]], 0.1, 0.03); limb([[s * 0.15, -0.5, 0.2], [s * 0.2, -0.75, 0.5], [s * 0.18, -0.65, 0.85]], 0.07); }); },
    wolf() { blob(0, 0, -0.3, 0.72, 0.66, 0.9); blob(0, 0.35, 0.5, 0.5, 0.46, 0.5, 0.14); blob(0, 0.28, 1.0, 0.24, 0.17, 0.42, 0.08); blob(0, 0.06, 0.92, 0.18, 0.09, 0.36, 0.08); tail(); both((s) => {
      limb([[s * 0.26, 0.65, 0.4], [s * 0.36, 0.95, 0.34], [s * 0.38, 1.2, 0.24]], 0.16); eye(s * 0.22, 0.5, 0.92, 0.1); for (const z of [1.05, 1.2, 1.34]) limb([[s * 0.15, 0.2, z], [s * 0.15, 0.12, z + 0.01], [s * 0.14, 0.03, z + 0.02]], 0.035, 0.004, 0);
      limb([[s * 0.5, -0.2, 0.1], [s * 0.72, -0.45, 0.6], [s * 0.6, -0.35, 1.15]], 0.18, 0.12); for (const k of [-1, 0, 1]) limb([[s * 0.6 + k * 0.1, -0.33, 1.12], [s * 0.6 + k * 0.14, -0.3, 1.3], [s * 0.6 + k * 0.15, -0.42, 1.42]], 0.05); }); },
    spider() { blob(0, 0.1, -0.75, 0.8, 0.72, 0.85); blob(0, 0, 0.25, 0.48, 0.42, 0.5, 0.14); both((s) => {
      for (let i = 0; i < 4; i++) { const f = (i - 1.5) * 0.62; limb([[s * 0.3, 0.05, 0.25 + f * 0.25], [s * (1.0 + (i % 3) * 0.08), 0.85 - i * 0.06, 0.4 + f * 0.8], [s * 1.45, 0.35, 0.7 + f], [s * 1.55, -0.45, 1.05 + f * 0.8]], 0.09, 0.02); }
      eye(s * 0.13, 0.14, 0.72, 0.075, 0, 1); eye(s * 0.29, 0.2, 0.64, 0.055, 0, 1); eye(s * 0.1, 0.3, 0.64, 0.045, 0, 1); limb([[s * 0.12, -0.1, 0.65], [s * 0.17, -0.25, 0.85], [s * 0.08, -0.42, 0.9]], 0.07); }); },
    bull() { blob(0, 0, 0, 0.95, 0.85, 0.85); blob(0, 0.1, 0.75, 0.5, 0.5, 0.45, 0.12); blob(0, -0.15, 1.08, 0.34, 0.25, 0.26, 0.08); tail(); both((s) => { eye(s * 0.28, 0.28, 1.1, 0.11); limb([[s * 0.35, 0.45, 0.75], [s * 0.95, 0.55, 0.75], [s * 1.25, 0.95, 0.95], [s * 1.1, 1.4, 1.15]], 0.18, 0.02); eye(s * 0.12, -0.12, 1.32, 0.045, 0, 1); limb([[s * 0.8, -0.3, 0], [s * 1.1, -0.5, 0.5], [s * 0.9, -0.4, 1.0]], 0.24, 0.17); }); },
    kraken() { blob(0, 0.5, -0.5, 0.72, 0.95, 0.75); blob(0, 0, 0, 0.6, 0.5, 0.55); both((s) => eye(s * 0.32, 0.22, 0.52, 0.13, 0, 0.8)); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2, c = Math.cos(a), q = Math.sin(a); limb([[c * 0.3, -0.15 + q * 0.2, 0.2], [c * 0.95, -0.2 + q * 0.7, 0.35], [c * 1.35, q * 1.15, 0.85], [c * 1.15 - q * 0.35, q * 1.0 + c * 0.35, 1.3], [c * 0.85 - q * 0.45, q * 0.75 + c * 0.45, 1.25]], 0.17, 0.03, 0.06); } },
    owl() { blob(0, -0.2, -0.1, 0.75, 0.95, 0.65); blob(0, 0.6, 0.15, 0.62, 0.52, 0.5, 0.12); both((s) => { eye(s * 0.27, 0.64, 0.6, 0.15, 0, 1.4); limb([[s * 0.3, 0.95, 0.2], [s * 0.45, 1.25, 0.2], [s * 0.62, 1.45, 0.1]], 0.14); for (let i = 0; i < 5; i++) limb([[s * 0.55, 0.3 - i * 0.12, -0.1], [s * (1.25 - i * 0.08), 0.75 - i * 0.3, -0.05], [s * (1.75 - i * 0.16), 0.55 - i * 0.42, -0.3]], 0.2, 0.05, 0.05); for (const k of [-1, 0, 1]) limb([[s * 0.3 + k * 0.08, -0.95, 0.2], [s * 0.3 + k * 0.13, -0.95, 0.6], [s * 0.3 + k * 0.14, -1.1, 0.8]], 0.06); }); limb([[0, 0.55, 0.62], [0, 0.46, 0.82], [0, 0.32, 0.82]], 0.09); },
    centipede() { const cv = new THREE.CatmullRomCurve3(([[0, 0.3, 0.9], [0.3, 0, 0.3], [-0.35, -0.2, -0.4], [0.35, 0.05, -1.1], [-0.3, 0.2, -1.8], [0.2, 0, -2.5]] as V3[]).map((p) => new THREE.Vector3(...p))); for (let i = 0; i < 13; i++) { const p = cv.getPointAt(i / 12), r = 0.36 * (1 - i * 0.045); blob(p.x, p.y, p.z, r, r * 0.8, r * 0.75, 0.1); both((s) => limb([[p.x + s * r * 0.7, p.y, p.z], [p.x + s * (r + 0.4), p.y + 0.18, p.z + 0.12], [p.x + s * (r + 0.6), p.y - 0.25, p.z + 0.3]], 0.05)); }
      both((s) => { eye(s * 0.17, 0.42, 1.18, 0.08); limb([[s * 0.15, 0.55, 1.0], [s * 0.5, 1.0, 1.3], [s * 0.85, 1.1, 1.1]], 0.04); limb([[s * 0.25, 0.2, 1.1], [s * 0.42, 0.1, 1.4], [s * 0.12, 0.05, 1.6]], 0.09); }); },
    hand() { // a great open hand with an eye in its palm
      blob(0, -0.2, 0.2, 0.72, 0.75, 0.3, 0.3); blob(0, -0.95, -0.2, 0.42, 0.55, 0.36); blob(0.05, -1.3, -0.8, 0.4, 0.4, 0.6); blob(-0.05, -1.4, -1.5, 0.28, 0.28, 0.5);
      for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.4, l = 1.0 - Math.abs(i - 1.3) * 0.16; limb([[x * 0.9, 0.3, 0.2], [x * 1.25, 0.3 + l * 0.55, 0.32], [x * 1.4, 0.3 + l, 0.6], [x * 1.4, 0.32 + l * 1.05, 1.0]], 0.19, 0.03, 0.03); } limb([[0.6, -0.35, 0.2], [1.1, -0.15, 0.4], [1.3, 0.15, 0.8]], 0.2, 0.03, 0.03);
      const e = new THREE.SphereGeometry(0.2, 14, 10); e.scale(1.5, 0.75, 0.5); e.translate(0, -0.15, 0.5); put(e, 0, 1); },
  };
  SPIRITS.forEach((k, i) => { id = i; draw[k](); });
  return mergeGeometries(out);
}

export class Ward {
  group = new THREE.Group();
  /** seconds into the scene, or −1 when all is quiet */
  t = -1;
  /** a stronger dome (1 = as always), and a soft entry when the scene is joined part-way through */
  boost = 1; fade = 1;
  private live = new THREE.Group(); // everything that exists only during the scene
  private runes: THREE.MeshBasicMaterial;
  u = {
    uTime: { value: 0 }, uPower: { value: 0 }, uBow: { value: 0 }, uNight: { value: 0 }, uScale: { value: 1 },
    uHit: { value: SPIRITS.map(() => new THREE.Vector3(0, 1, 0)) }, uAt: { value: SPIRITS.map(() => new THREE.Vector3()) }, uAge: { value: SPIRITS.map(() => -1) },
    uM: { value: SPIRITS.map(() => new THREE.Matrix4()) }, uSeen: { value: SPIRITS.map(() => 0) },
  };
  private centre: THREE.Vector3; private r: THREE.Vector3; private pose = new THREE.Object3D(); private flare = new THREE.Color();
  private places = SPIRITS.map(() => new THREE.Vector3());

  constructor(o: { centre: [number, number]; radii: [number, number, number]; pillars: [number, number][]; groundY: (x: number, z: number) => number; low?: boolean }) {
    this.centre = new THREE.Vector3(o.centre[0], 0, o.centre[1]); this.r = new THREE.Vector3(...o.radii);

    // ---- the four corner pillars stand all year: grey stone, carved with the six syllables 唵嘛呢叭咪吽
    const stone: THREE.BufferGeometry[] = [], faces: THREE.BufferGeometry[] = [], tops: number[] = [];
    for (const [x, z] of o.pillars) {
      const y = o.groundY(x, z), at = (g: THREE.BufferGeometry, h: number, tint: number) => { const n = g.index ? g.toNonIndexed() : g; paint(n, tint); n.translate(x, y + h, z); stone.push(n); };
      at(new THREE.BoxGeometry(1.5, 0.35, 1.5), 0.17, 0x8d8a82); at(new THREE.BoxGeometry(1.15, 0.3, 1.15), 0.48, 0xa19d93);
      at(new THREE.BoxGeometry(0.82, 4.2, 0.82), 2.7, 0xb0aca1); at(new THREE.BoxGeometry(1.1, 0.22, 1.1), 4.9, 0xa19d93);
      const roof = new THREE.ConeGeometry(0.95, 0.55, 4); roof.rotateY(Math.PI / 4); at(roof, 5.28, 0x6f6d68); at(new THREE.SphereGeometry(0.2, 12, 8), 5.68, 0xd9b04e);
      for (let i = 0; i < 4; i++) { const f = new THREE.PlaneGeometry(0.6, 3.6); f.translate(0, 0, 0.417); f.rotateY((i * Math.PI) / 2); f.translate(x, y + 2.7, z); faces.push(f); }
      tops.push(x, y + 2.9, z);
    }
    const pillars = new THREE.Mesh(mergeGeometries(stone), MATTE); pillars.castShadow = pillars.receiveShadow = true; this.group.add(pillars);
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 768; const c = cv.getContext('2d')!;
    c.font = '700 92px "Noto Serif SC","Songti SC","SimSun",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; [...'唵嘛呢叭咪吽'].forEach((ch, i) => c.fillText(ch, 64, 64 + i * 128));
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    this.runes = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: 0x7a5a24, opacity: 0.8 });
    this.group.add(new THREE.Mesh(mergeGeometries(faces), this.runes));

    // ---- the dome
    const add = (m: THREE.Mesh | THREE.Points, order: number) => { m.frustumCulled = false; m.renderOrder = order; this.live.add(m); return m; };
    const mat = (vertexShader: string, fragmentShader: string, extra: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ uniforms: this.u, vertexShader, fragmentShader, transparent: true, depthWrite: false, ...extra });
    const R = `vec3(${this.r.toArray().map((v) => v.toFixed(1)).join(',')})`;
    const dome = add(new THREE.Mesh(new THREE.SphereGeometry(1, 72, 30, 0, Math.PI * 2, 0, Math.PI / 2), mat(/* glsl */`
      varying vec3 vP; varying float vRim;
      void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(modelMatrix) * (position / ${R} / ${R})); vRim = 1.0 - abs(dot(n, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }`, /* glsl */`
      uniform float uTime, uPower, uBow, uNight, uAge[${N}]; uniform vec3 uHit[${N}]; varying vec3 vP; varying float vRim;
      void main() {
        vec3 p = normalize(vP); float glow = 0.0, ring = 0.0;
        for (int i = 0; i < ${N}; i++) if (uAge[i] > 0.0 && uAge[i] < 11.0) {
          float a = uAge[i], d = distance(p, uHit[i]), fade = exp(-max(0.0, a - ${PRESS.toFixed(1)}) * 0.7), on = smoothstep(0.0, 0.7, a);
          glow += exp(-d * d * 26.0) * fade * on;
          for (int k = 0; k < 2; k++) { float q = a - float(k) * 1.1; if (q > 0.0) ring += exp(-pow((d - q * 0.24) * 20.0, 2.0)) * exp(-q * 0.7) * 0.7; }
        }
        glow = min(glow, 1.2); ring = min(ring, 1.2);
        // a lattice of lotus petals woven into the light, brightest near each blow
        float el = asin(clamp(p.y, 0.0, 1.0)), az = atan(p.x, p.z), row = el * 9.0, v = fract(row);
        float u = fract(az * 24.0 / 6.28318 + 0.5 * mod(floor(row), 2.0)) - 0.5, edge = abs(abs(u) - 0.5 * sqrt(max(0.0, 1.0 - v)));
        float web = (1.0 - smoothstep(0.0, 0.05, edge)) * (1.0 - smoothstep(1.0, 1.35, el));
        float a = uPower * mix(2.1, 1.35, uNight) * (0.06 + 0.3 * pow(vRim, 3.0) + 0.2 * web + 0.03 * sin(uTime * 0.8 + p.y * 9.0)) + glow * 0.34 + ring * (0.5 + 0.35 * web) + glow * web * 0.5;
        vec3 gold = mix(vec3(1.0, 0.36, 0.02), vec3(1.0, 0.82, 0.42), clamp(glow * 0.8 + ring * 0.35, 0.0, 1.0)) * (1.0 + 0.5 * uNight + glow * 0.8);
        // the rainbow opens from the crown downwards: seven broad bands that drift slowly round the dome
        float open = smoothstep(0.0, 0.25, uBow * 1.25 - (1.0 - p.y)), h = el * 1.35 + sin(az) * 0.09 - uTime * 0.035;
        vec3 bow = 0.5 + 0.5 * cos(6.28318 * (h + vec3(0.0, 0.67, 0.33))); bow = pow(bow, vec3(2.3)) * mix(1.05, 1.25, uNight) + 0.03;
        float ba = uPower * (0.52 + 0.3 * web + 0.16 * pow(vRim, 2.0));
        a = mix(a, ba, open) * smoothstep(0.0, 0.05, p.y);
        gl_FragColor = vec4(mix(gold, bow + web * 0.25, open), clamp(a, 0.0, 0.86));
        ${END}
      }`, { side: THREE.DoubleSide })), 6);
    dome.scale.copy(this.r); dome.position.copy(this.centre);

    // ---- the ten spirits, in one draw call
    add(new THREE.Mesh(shapes(!!o.low), mat(/* glsl */`
      uniform float uTime, uSeen[${N}]; uniform mat4 uM[${N}]; attribute vec3 aFx; varying float vN, vFace, vE, vSolid, vSeen; varying vec3 vTint; ${NOISE}
      void main() {
        int i = int(aFx.x + 0.5); float id = aFx.x; vSeen = uSeen[i]; vE = aFx.z; vSolid = 1.0 - smoothstep(0.02, 0.07, aFx.y);
        vec3 p = position; float w = wob(p * 1.3 + id * 2.7, uTime); vN = w; p += normal * w * aFx.y * 1.25;
        p.xy += vec2(sin(uTime * 1.3 + p.z * 2.0 + id), cos(uTime * 1.1 + p.z * 2.4 + id)) * 0.13 * max(0.0, -p.z); // the trailing parts sway
        p.y += sin(uTime * 2.0 + id * 1.9 + sign(p.x) * 0.6) * 0.09 * smoothstep(0.7, 1.9, abs(p.x)); // wings, legs and arms beat slowly
        mat4 M = uM[i]; vec4 mv = viewMatrix * M * vec4(p, 1.0); vFace = abs(dot(normalize(mat3(viewMatrix) * mat3(M) * normal), normalize(-mv.xyz)));
        vTint = 0.5 + 0.5 * cos(6.28318 * (0.72 + 0.32 * sin(id * 2.4) + vec3(0.0, 0.67, 0.33)));
        gl_Position = vSeen > 0.004 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
      }`, /* glsl */`
      uniform float uNight, uPower; varying float vN, vFace, vE, vSolid, vSeen; varying vec3 vTint;
      void main() {
        float a = mix(smoothstep(0.02, 0.24, vFace + vN * 0.12), 1.0, max(vSolid, vE));
        vec3 col = mix(vec3(0.005, 0.003, 0.009), vec3(0.012) + vTint * 0.05, smoothstep(0.15, 0.95, vN * 0.9 + 0.5 - vFace * 0.25)); // each has its own dim edge colour
        col += vTint * (0.03 + 0.1 * uNight) * pow(1.0 - vFace, 2.0) + vec3(0.5, 0.26, 0.06) * uPower * 0.03;
        gl_FragColor = vec4(mix(col, vec3(1.0, 0.24, 0.04) + vTint * 0.12, vE), a * 0.95 * vSeen);
        ${END}
      }`, { depthWrite: true })), 4);

    // ---- pale sparks where the claws scrape, and a soft halo on each pillar
    const K = o.low ? 26 : 44, seed = new Float32Array(K * N * 4), hit = new Float32Array(K * N);
    for (let i = 0; i < K * N; i++) { hit[i] = Math.floor(i / K); for (let j = 0; j < 4; j++) { const q = Math.sin((i * 4 + j + 1) * 78.233) * 43758.5453; seed[i * 4 + j] = q - Math.floor(q); } }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(K * N * 3), 3)); sg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4)); sg.setAttribute('aHit', new THREE.BufferAttribute(hit, 1));
    const DOT = /* glsl */`float d = length(gl_PointCoord - 0.5) * 2.0;`;
    add(new THREE.Points(sg, mat(/* glsl */`
      uniform float uAge[${N}], uScale; uniform vec3 uAt[${N}], uHit[${N}]; attribute vec4 aSeed; attribute float aHit; varying float vL;
      void main() {
        int h = int(aHit + 0.5); float age = uAge[h]; vec3 at = uAt[h], n = uHit[h];
        float born = aSeed.x * ${PRESS.toFixed(1)}, life = 0.9 + aSeed.y * 1.1, t = (age - born) / life; vL = t > 0.0 && t < 1.0 ? 1.0 - t : 0.0;
        vec3 side = normalize(cross(n, vec3(0.0, 1.0, 0.0))), up = cross(side, n); float a = aSeed.z * 6.2832, s = (2.0 + aSeed.w * 7.0) * life;
        vec3 p = at + side * (cos(a) * s * t + (aSeed.w - 0.5) * 9.0) + up * (sin(a) * s * t) - vec3(0.0, 5.0 * t * t, 0.0) - n * 0.6;
        vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = vL > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = uScale * (0.9 + aSeed.y * 1.3) * (0.4 + vL) / -mv.z;
      }`, /* glsl */`varying float vL; void main() { ${DOT} gl_FragColor = vec4(mix(vec3(1.0, 0.72, 0.3), vec3(1.0, 0.98, 0.9), vL) * 1.3, smoothstep(1.0, 0.1, d) * min(1.0, vL * 2.0)); ${END} }`)), 7);
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(tops, 3));
    add(new THREE.Points(hg, mat(/* glsl */`uniform float uScale; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(420.0, uScale * 8.0 / -mv.z); }`,
      /* glsl */`uniform float uPower; void main() { ${DOT} gl_FragColor = vec4(1.0, 0.82, 0.42, pow(max(0.0, 1.0 - d), 2.0) * 0.6 * uPower); ${END} }`)), 7);
    this.live.visible = false; this.group.add(this.live);
  }

  /** The unit direction of a strike, seen from the centre of the dome. */
  private aim(angle: number, rise: number, facing: number, out: THREE.Vector3) { const a = facing + angle; return out.set(Math.sin(a) * Math.cos(rise), Math.sin(rise), Math.cos(a) * Math.cos(rise)); }

  /** t: seconds into the scene (outside 0–WARD_LENGTH = quiet). facing: the bearing the first strike comes from. */
  update(t: number, facing: number, o: { night: number; calm: boolean; height: number; fov: number }) {
    const on = t >= 0 && t < WARD_LENGTH; this.live.visible = on;
    if (!on) { if (this.t >= 0) { this.runes.color.set(0x7a5a24); this.runes.opacity = 0.8; } this.t = -1; return; }
    this.t = t; const u = this.u, d = domeState(t), power = Math.min(1.25, d.power * this.boost) * this.fade * (o.calm ? 0.7 : 1);
    u.uTime.value = o.calm ? t * 0.4 : t; u.uPower.value = power; u.uBow.value = d.bow; u.uNight.value = o.night; u.uScale.value = o.height / (2 * Math.tan((o.fov * Math.PI) / 360));
    this.flare.setRGB(3.2, 2.3, 1.0); if (d.bow > 0) this.flare.lerp(new THREE.Color().setHSL((t * 0.06) % 1, 0.85, 0.6).multiplyScalar(2), d.bow);
    this.runes.color.set(0x7a5a24).lerp(this.flare, Math.min(1, power * 1.7)); this.runes.opacity = 0.8 + 0.2 * power;
    const size = 11, q = this.pose;
    for (let i = 0; i < N; i++) {
      const s = spiritState(i, t), flat = 1 - 0.6 * s.press, dir = this.places[i];
      this.aim(s.angle, s.rise, facing, dir); q.position.copy(dir).multiply(this.r).multiplyScalar(s.k).add(this.centre).addScaledVector(dir, size * flat * 1.1);
      q.lookAt(this.centre.x, 6, this.centre.z); q.scale.set(size * (1 + 0.35 * s.press), size * (1 + 0.3 * s.press), size * flat); q.updateMatrix();
      u.uM.value[i].copy(q.matrix); u.uSeen.value[i] = s.seen * this.fade; u.uAge.value[i] = s.age; dir.copy(q.position);
      this.aim(s.hitAngle, RISES[i], facing, u.uHit.value[i]); u.uAt.value[i].copy(u.uHit.value[i]).multiply(this.r).add(this.centre);
    }
  }
  /** where spirit i is now (for its sounds) */
  at(i: number) { return this.places[i]; }
}
