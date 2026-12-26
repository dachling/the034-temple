import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { girth, paint, ribbon, spot, type Ring } from './figure';

// Tools for the painted temple statues (the eighteen arhats, Ksitigarbha on Diting): a sculptor that collects pieces into
// one mesh, an adult face, hands, limbs and draped cloth. Gold brocade, patched robes and scrolled hems are drawn by the
// material itself, so they stay sharp close up and need no extra triangles. A whole hall of statues is one draw call.

const TAU = Math.PI * 2;
export type V3 = [number, number, number];
export type Tint = Parameters<typeof paint>[1];
/** what the material draws on a piece: nothing, gold flowers, a patched kasaya, or a scrolled gold hem */
export const PLAIN = 0, BROCADE = 1, PATCH = 2, HEM = 3, /** gold fish-scale armour over a dark ground */ SCALES = 4;
export const col = (n: number) => new THREE.Color(n);
export const GOLD = 0xd9a441, INK = 0x17110f, WHITE = 0xfbf6ea;

function statueMaterial(uLit: { value: number }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uLit = uLit;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aPat; attribute float aId; varying vec4 vPat; varying float vId;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vPat = aPat; vId = aId;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uLit; varying vec4 vPat; varying float vId;
      // how much gold thread lies at this point of the cloth (x) and how much of the flower's coral heart (y)
      vec2 thread(vec2 p, float kind) {
        float w = max(fwidth(p.x) + fwidth(p.y), 0.0004);
        if (kind > 3.5) { vec2 best = vec2(0.0); for (int i = 0; i < 2; i++) { vec2 q = p / vec2(0.05, 0.044) + vec2(0.5, 0.5) * float(i); vec2 f = vec2(fract(q.x) - 0.5, 1.0 - fract(q.y)); float r = length(f), e = w / 0.05; best.x = max(best.x, smoothstep(e, -e, r - 0.44) * (0.55 + 0.45 * smoothstep(0.1, 0.42, r))); } return vec2(mix(best.x, 0.7, clamp(w / 0.05, 0.0, 1.0)), 0.0); }
        if (kind < 1.5) {
          vec2 q = p / 0.115; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q) - 0.5; float a = atan(f.y, f.x), r = length(f), e = w / 0.115;
          float petal = 0.25 + 0.075 * cos(a * 6.0), gold = smoothstep(e, -e, r - petal) * smoothstep(-e, e, r - petal + 0.075), heart = smoothstep(e, -e, r - 0.085);
          vec2 g = vec2(0.5 - abs(f.x), f.y); gold = max(gold, max(smoothstep(e, -e, length(g) - 0.055), smoothstep(e, -e, abs(length(g) - 0.105) - 0.014))); return vec2(gold, heart) * clamp(1.6 - e * 2.6, 0.0, 1.0);
        }
        if (kind < 2.5) { vec2 q = p / vec2(0.17, 0.115); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = min(fract(q), 1.0 - fract(q)) * vec2(0.17, 0.115); return vec2(smoothstep(w, -w, min(f.x, f.y) - 0.0026), 0.0); }
        vec2 q = p / vec2(0.05, 0.05), f = fract(q) - 0.5; float e = w / 0.05, r = length(f), a = atan(f.y, f.x); return vec2(max(smoothstep(e, -e, abs(r - 0.3 - 0.05 * sin(a * 4.0)) - 0.055), smoothstep(e, -e, r - 0.11)) * clamp(1.6 - e * 1.6, 0.4, 1.0), 0.0);
      }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 stitched = vPat.z > 0.5 ? thread(vPat.xy, vPat.z) : vec2(0.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.24, 0.14), stitched.y * 0.75); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.60, 0.20), stitched.x * 0.88);
      float counted = 1.0 - step(0.5, abs(vId - uLit));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n      roughnessFactor = mix(mix(roughnessFactor, 0.27, vPat.w), 0.36, stitched.x);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n      totalEmissiveRadiance += diffuseColor.rgb * (0.13 + 0.42 * counted) + vec3(0.20, 0.13, 0.03) * counted;');
  };
  m.customProgramCacheKey = () => 'statue';
  return m;
}

interface Opt { /** pattern, and metres of cloth per unit of the piece's own uv */ kind?: number; uv?: [number, number]; gloss?: number; at?: V3; scale?: V3 | number; rot?: V3; /** how deeply a limb's cloth is creased */ fold?: number }

export class Sculptor {
  private parts: THREE.BufferGeometry[] = []; private stack = [new THREE.Matrix4()]; private lit = { value: -1 };
  id = 0;
  /** the least shine any piece has: a cast or lacquered figure rather than painted wood */
  shine = 0;
  /** place everything made inside `make` */
  put(at: V3, rot: V3 | number, scale: number | V3, make: () => void) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(typeof rot === 'number' ? [0, rot, 0] as V3 : rot))), typeof scale === 'number' ? new THREE.Vector3(scale, scale, scale) : new THREE.Vector3(...scale));
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m)); make(); this.stack.pop();
  }
  add(g: THREE.BufferGeometry, tint: Tint | null, o: Opt = {}) {
    const n = g.attributes.position.count, uv = g.attributes.uv, pat = new Float32Array(n * 4), id = new Float32Array(n).fill(this.id), k = o.kind ?? PLAIN, [su, sv] = o.uv ?? [1, 1];
    for (let i = 0; i < n; i++) { pat[i * 4] = uv ? uv.getX(i) * su : 0; pat[i * 4 + 1] = uv ? uv.getY(i) * sv : 0; pat[i * 4 + 2] = uv ? k : 0; pat[i * 4 + 3] = Math.max(this.shine, o.gloss ?? 0); }
    if (tint !== null) paint(g, tint);
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(a)) g.deleteAttribute(a);
    g.setAttribute('aPat', new THREE.BufferAttribute(pat, 4)); g.setAttribute('aId', new THREE.BufferAttribute(id, 1));
    if (!g.index) g.setIndex([...Array(n).keys()]);
    const s = o.scale ?? 1; g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...(o.at ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot ?? [0, 0, 0]))), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s))).applyMatrix4(this.stack[this.stack.length - 1]);
    g.morphAttributes = {}; this.parts.push(g); return this;
  }
  ball(r: number, t: Tint, at: V3, scale: V3 = [1, 1, 1], o: Opt = {}, seg = 12) { const size = r * Math.max(...scale); seg = Math.min(seg, size < 0.012 ? 5 : size < 0.024 ? 6 : size < 0.045 ? 8 : size < 0.09 ? 11 : 24); /* small parts need few sides */ return this.add(new THREE.SphereGeometry(r, seg, Math.max(5, Math.round(seg * 0.7))), t, { ...o, at, scale, uv: o.uv ?? [r * 6 * scale[0], r * 3 * scale[1]] }); }
  /** a tube through the points whose thickness changes along its length */
  limb(pts: V3[], radii: number[], t: Tint, o: Opt = {}, seg = 12, sides = 9, flat = 1) {
    const thick = Math.max(...radii); sides = Math.min(sides, thick < 0.013 ? 4 : thick < 0.026 ? 5 : thick < 0.05 ? 7 : thick < 0.09 ? 10 : 18); if (thick < 0.05) seg = Math.max(3, Math.round(seg * 0.8));
    const cv = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), g = new THREE.TubeGeometry(cv, seg, 1, sides), q = g.attributes.position, m = new THREE.Vector3();
    for (let j = 0; j <= seg; j++) { cv.getPointAt(j / seg, m); const u = (j / seg) * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(u)), r0 = THREE.MathUtils.lerp(radii[i], radii[i + 1], THREE.MathUtils.smoothstep(u - i, 0, 1)); for (let h = 0; h <= sides; h++) { const k = j * (sides + 1) + h, r = r0 * (1 + (o.fold ?? 0) * (Math.sin((h / sides) * TAU * 3 + j * 0.55) + 0.6 * Math.sin((h / sides) * TAU * 5 - j * 0.9))); q.setXYZ(k, m.x + (q.getX(k) - m.x) * r, m.y + (q.getY(k) - m.y) * r * flat, m.z + (q.getZ(k) - m.z) * r); } }
    g.computeVertexNormals(); return this.add(g, t, { ...o, uv: o.uv ?? [cv.getLength(), radii[0] * 5] });
  }
  rod(a: V3, b: V3, r: number, t: Tint, o: Opt = {}, r2 = r, sides = 8) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r2, r, A.distanceTo(B), sides), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()), mid = A.clone().add(B).multiplyScalar(0.5);
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q)); return this.add(g, t, { gloss: 0.6, ...o, at: [mid.x, mid.y, mid.z] });
  }
  ring(r: number, thick: number, t: Tint, at: V3, rot: V3 = [0, 0, 0], o: Opt = {}, seg = 22) { return this.add(new THREE.TorusGeometry(r, thick, thick < 0.012 ? 4 : 6, r < 0.04 ? Math.min(seg, 11) : r < 0.1 ? Math.min(seg, 16) : seg), t, { gloss: 1, ...o, at, rot }); }
  lathe(pts: [number, number][], t: Tint, o: Opt = {}, seg = 18) { return this.add(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), t, o); }
  mesh(name: string) { const m = new THREE.Mesh(mergeGeometries(this.parts, false)!, statueMaterial(this.lit)); this.parts = []; m.name = name; m.receiveShadow = true; m.geometry.computeBoundingSphere(); return m; }
  /** light up one statue (its id), or none with -1 */
  light(i: number) { this.lit.value = i; }
}

/** cloth hung round a stack of oval rings between two angles (0 = front, + = the figure's left), with folds that deepen downwards */
export function drape(rings: Ring[], o: { a0?: number; a1?: number; seg?: number; rows?: number; out?: number; fold?: number; n?: number; top?: (a: number) => number; bottom?: (a: number) => number; from?: number } = {}) {
  const a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, seg = o.seg ?? 32, rows = o.rows ?? 8, yb = rings[rings.length - 1][0], pos: number[] = [], uv: number[] = [], ix: number[] = [], mid = rings[Math.floor(rings.length / 2)];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) {
    const a = a0 + ((a1 - a0) * i) / seg, v = j / rows, t = o.top?.(a) ?? rings[0][0], b = o.bottom?.(a) ?? yb, y = t + (b - t) * v, [rx, rz] = girth(rings, y), f = (o.fold ?? 0) * Math.max(0, (rings[0][0] - y) / (rings[0][0] - yb || 1) - (o.from ?? 0));
    const k = (o.out ?? 0) + f * (Math.sin(a * (o.n ?? 9)) + 0.4 * Math.sin(a * (o.n ?? 9) * 1.7 + 1)); pos.push(Math.sin(a) * (rx + k), y, Math.cos(a) * (rz + k)); uv.push(a * (mid[1] + mid[2]) * 0.5, y);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const p = j * (seg + 1) + i, q = p + seg + 1; ix.push(p, q, p + 1, q, q + 1, p + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

// ---- the adult face ------------------------------------------------------------------------------------------------
export interface Face {
  skin: number; hair?: number; /** 0 young .. 1 old */ age?: number; /** -1 gaunt .. 1 stout */ fat?: number;
  eyes?: 'open' | 'half' | 'closed'; /** -1 stern .. 1 beaming */ smile?: number; laugh?: boolean; brow?: number; bushy?: number;
  beard?: 'long' | 'curly' | 'short'; beardColour?: number; /** calm, smooth features for a bodhisattva */ serene?: boolean; earring?: boolean; /** lips and eyelid colours, for a figure cast in one colour */ lip?: number; ink?: number;
}
const R = 0.15, bump = (x: number, y: number, sx: number, sy: number) => Math.exp(-(x * x) / (sx * sx) - (y * y) / (sy * sy));
/** head about 0.36 m tall, centred on the origin and facing +z */
export function head(s: Sculptor, f: Face) {
  const age = f.age ?? 0.4, fat = f.fat ?? 0, k = f.serene ? 0.4 : 1, sm = f.smile ?? 0.2, C = new THREE.Color(), skin = col(f.skin), deep = skin.clone().multiply(col(0xb98a78)), blush = f.ink === undefined ? skin.clone().lerp(col(0xd8603f), f.serene ? 0.22 : 0.4) : skin.clone(), stub = f.hair === undefined ? null : col(f.hair);
  const on = (a: number, b: number, out: number, p: THREE.Vector3) => {
    const y = Math.sin(b), c = Math.cos(b), q = Math.abs(a), low = Math.max(0, -y); let r = R;
    r += 0.010 * k * bump(q - 0.74, b + 0.12, 0.26, 0.17) + 0.030 * bump(a, b + 0.2, 0.13, 0.11) + 0.015 * bump(a, b - 0.02, 0.085, 0.22) + 0.010 * bump(q - 0.15, b + 0.23, 0.08, 0.06);
    r += -0.014 * bump(q - 0.36, b - 0.05, 0.19, 0.12) + 0.011 * k * bump(q - 0.33, b - 0.26, 0.3, 0.08) + 0.009 * bump(a, b + 0.5, 0.22, 0.1) + 0.015 * bump(a, b + 0.88, 0.34, 0.2);
    r += (fat > 0 ? 0.022 * fat : 0.013 * fat * k) * bump(q - 0.68, b + 0.52, 0.34, 0.27) + 0.009 * sm * bump(q - 0.58, b + 0.27, 0.2, 0.14) + (f.serene ? 0 : 0.006) * bump(q - 0.5, b - 0.85, 0.5, 0.3) + out;
    return p.set(Math.sin(a) * c * r * 0.88 * (1 - (0.13 - 0.12 * Math.max(0, fat)) * low * low), y * r * (y < 0 ? 1.13 : 1.17), Math.cos(a) * c * r * (Math.cos(a) > 0 ? 0.99 : 1.07));
  };
  const nu = 34, nv = 24, pos: number[] = [], cs: number[] = [], ix: number[] = [], p = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const t = (i / nu - 0.5) * TAU, w = (0.5 - j / nv) * Math.PI, a = t - 0.5 * Math.sin(t), b = w - 0.16 * Math.sin(2 * w), q = Math.abs(a); on(a, b, 0, p); pos.push(p.x, p.y, p.z);
    C.copy(skin).lerp(blush, 0.55 * bump(q - 0.64, b + 0.3, 0.25, 0.2) + 0.3 * bump(a, b + 0.2, 0.14, 0.1)).lerp(deep, 0.5 * bump(q - 0.36, b - 0.06, 0.2, 0.12) * (f.serene ? 0.3 : 1) + 0.35 * age * bump(q - 0.62, b + 0.62, 0.2, 0.2));
    if (stub) { const line = q < 0.95 ? 0.66 : q < 1.4 ? 0.66 - ((q - 0.95) / 0.45) * 0.6 : q < 1.8 ? 0.06 : 0.06 - Math.min(1, (q - 1.8) / 0.5) * 0.6; C.lerp(stub, 0.6 * THREE.MathUtils.smoothstep(b, line - 0.12, line + 0.14)); if (f.beard === 'short' || f.beard === 'curly') C.lerp(stub, 0.55 * THREE.MathUtils.smoothstep(-b, 0.34, 0.5) * THREE.MathUtils.smoothstep(1.35 - q, 0, 0.3)); }
    cs.push(C.r, C.g, C.b);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i, r = q + nu + 1; ix.push(q, r, q + 1, r, r + 1, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); g.setIndex(ix); g.computeVertexNormals(); s.add(g, null, { gloss: 0.25 });
  const line = (path: [number, number][], w: number, t: Tint, out = 0.0022, n = 10) => s.add(ribbon(on, path, (u) => w * (0.35 + 0.65 * Math.sin(u * Math.PI)), out, n), t);
  const eyes = f.eyes ?? 'open', brow = f.brow ?? 0x2a2320, lip = col(f.lip ?? (f.serene ? 0xc4473f : 0xa8483c)), lid = f.ink ?? 0x2a1712;
  for (const e of [-1, 1]) {
    if (eyes === 'open') { s.add(spot(on, e * 0.36, 0.045, 0.155, 0.062, 0.0018, 0.6, 16), WHITE, { gloss: 1 }); s.add(spot(on, e * 0.35, 0.05, 0.066, 0.06, 0.0036, 0, 12), 0x24150f, { gloss: 1 }); s.add(spot(on, e * 0.35 + 0.02, 0.08, 0.018, 0.02, 0.0046, 0, 6), WHITE, { gloss: 1 }); line([[e * 0.18, 0.03], [e * 0.35, 0.118], [e * 0.55, 0.05]], 0.05, lid, 0.004); line([[e * 0.22, -0.03], [e * 0.36, -0.035], [e * 0.52, 0.015]], 0.02, deep); }
    else if (eyes === 'half') { s.add(spot(on, e * 0.36, -0.005, 0.16, 0.03, 0.0018, 0.6, 14), WHITE, { gloss: 1 }); s.add(spot(on, e * 0.35, -0.006, 0.052, 0.027, 0.0034, 0, 10), 0x24150f, { gloss: 1 }); line([[e * 0.18, -0.01], [e * 0.36, 0.03], [e * 0.55, 0.005]], 0.045, lid, 0.004); line([[e * 0.2, 0.09], [e * 0.37, 0.14], [e * 0.54, 0.08]], 0.018, deep); }
    else line([[e * 0.18, 0.045], [e * 0.36, sm > 0.5 ? 0.1 : -0.02], [e * 0.55, 0.04]], 0.05, lid, 0.003);
    const th = 0.06 + 0.07 * (f.bushy ?? 0), lift = sm < 0 ? 0.06 : 0; line([[e * 0.13, 0.25 - lift], [e * 0.36, 0.34], [e * 0.64, 0.23 + lift]], f.serene ? 0.035 : th, brow, 0.004 + 0.006 * (f.bushy ?? 0), 12);
    if (!f.serene && age > 0.15) { line([[e * 0.19, -0.2], [e * 0.33, -0.36], [e * 0.37, -0.56]], 0.022 + 0.02 * age, deep, 0.001); if (age > 0.55) for (const d of [-0.05, 0.04, 0.13]) line([[e * 0.64, 0.03 + d * 0.5], [e * 0.8, 0.02 + d * 1.3]], 0.014, deep, 0.001, 5); }
    s.ball(0.05, skin, [e * 0.128, 0.0, -0.008], [0.38, 1.25, 0.75], { gloss: 0.2 }, 10); s.ball(0.026, deep, [e * 0.139, 0.008, 0.004], [0.3, 1.25, 0.7], {}, 8); s.ball(0.028, skin, [e * 0.128, -0.078, 0.0], [0.5, 1.35, 0.75], { gloss: 0.2 }, 8); if (f.earring) s.ring(0.026, 0.0055, GOLD, [e * 0.132, -0.128, 0.0], [0, Math.PI / 2, 0], {}, 14);
  }
  if (age > 0.3 && !f.serene) for (let i = 0; i < 3; i++) line([[-0.34, 0.46 + i * 0.09], [0, 0.49 + i * 0.09], [0.34, 0.46 + i * 0.09]], 0.014 + 0.016 * age, deep, 0.0008);
  const w = 0.22 + 0.09 * Math.max(0, sm), up = 0.09 * sm;
  if (f.laugh) { s.add(spot(on, 0, -0.53, w * 0.95, 0.125, 0.002, 0.35, 18), 0x5a1512); s.add(spot(on, 0, -0.465, w * 0.72, 0.034, 0.0036, 0.3, 14), WHITE, { gloss: 1 }); s.add(spot(on, 0, -0.6, w * 0.45, 0.04, 0.0034, 0, 12), 0xc05a50); line([[-w, -0.47 + up], [0, -0.42], [w, -0.47 + up]], 0.05, lip, 0.004); line([[-w, -0.47 + up], [0, -0.68], [w, -0.47 + up]], 0.05, lip, 0.004); }
  else { line([[-w, -0.49 + up], [-0.07, -0.455], [0, -0.47], [0.07, -0.455], [w, -0.49 + up]], 0.05, lip, 0.003); line([[-w * 0.85, -0.52 + up], [0, -0.565], [w * 0.85, -0.52 + up]], 0.06, lip, 0.003); line([[-w * 1.05, -0.495 + up], [0, -0.51], [w * 1.05, -0.495 + up]], 0.014, f.ink ?? (f.serene ? 0x9a3a36 : 0x4a1a16), 0.0048); }
  if (f.serene) s.ball(0.008, 0xc22f26, [0, 0.062, 0.151], [1, 1.2, 0.6], { gloss: 1 }, 8);
  const bc = f.beardColour ?? 0xf0ece2, wave: Tint = (_x, y, _z, c) => { c.set(bc).multiplyScalar(0.9 + 0.12 * Math.sin(y * 90)); };
  if (f.beard === 'long') { for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, x = u * 0.09, z = 0.125 - u * u * 0.055; s.limb([[x, -0.1 + u * u * 0.03, z], [x * 1.05, -0.2, z + 0.035], [x * 0.8, -0.32 + u * u * 0.08, z + 0.03], [x * 0.5, -0.44 + u * u * 0.17, z + 0.01]], [0.017, 0.024, 0.016, 0.002], wave, {}, 9, 6); } for (const e of [-1, 1]) s.limb([[e * 0.012, -0.062, 0.158], [e * 0.055, -0.078, 0.15], [e * 0.085, -0.14, 0.14], [e * 0.09, -0.22, 0.14]], [0.011, 0.014, 0.01, 0.002], wave, {}, 8, 6); }
  if (f.beard === 'curly') { for (let i = 0; i < 26; i++) { const u = (i % 13) / 6 - 1, row = i > 12 ? 1 : 0; on(u * 1.15, -0.62 - row * 0.24 + Math.abs(u) * 0.34, 0.006, p); s.ball(0.024 - row * 0.002, bc, [p.x, p.y, p.z], [1, 1, 0.8], {}, 6); } for (const e of [-1, 0, 1]) { on(e * 0.17, -0.36, 0.004, p); s.ball(0.019, bc, [p.x, p.y, p.z], [1.4, 0.7, 0.7], {}, 7); } }
}

// ---- hands and arms ------------------------------------------------------------------------------------------------
export type Grip = 'open' | 'rest' | 'hold' | 'fist' | 'point' | 'mudra';
const CURL: Record<Grip, number[]> = { open: [0.05, 0.04, 0.06, 0.1], rest: [0.3, 0.35, 0.4, 0.45], hold: [0.85, 0.9, 0.95, 1], fist: [1, 1, 1, 1], point: [0.02, 0.95, 1, 1], mudra: [0.62, 0.12, 0.08, 0.05] };
/** a hand whose wrist is at `at`, fingers towards `dir`, palm towards `palm`. side: -1 right hand, +1 left */
export function hand(s: Sculptor, at: V3, dir: V3, palm: V3, grip: Grip, side: number, skin: number, size = 1) {
  const y = new THREE.Vector3(...dir).normalize(), z = new THREE.Vector3(...palm); z.addScaledVector(y, -z.dot(y)).normalize(); const x = new THREE.Vector3().crossVectors(y, z), e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)), o = { gloss: 0.2 };
  s.put(at, [e.x, e.y, e.z], size, () => {
    s.ball(0.04, skin, [0, 0.045, 0], [0.98, 1.2, 0.5], o, 10);
    CURL[grip].forEach((c, i) => { const fx = side * (0.029 - i * 0.0195), L = [0.075, 0.084, 0.078, 0.06][i], a = c * 1.25, b = c * 2.9; s.limb([[fx, 0.078, 0], [fx * 1.06, 0.078 + L * 0.5 * Math.cos(a), L * 0.5 * Math.sin(a)], [fx * 1.06, 0.078 + L * 0.5 * (Math.cos(a) + Math.cos(b)), L * 0.5 * (Math.sin(a) + Math.sin(b))]], [0.0115, 0.0105, 0.0075], skin, o, 5, 6); });
    const t = grip === 'open' ? 0 : grip === 'rest' ? 0.35 : 1; s.limb([[side * 0.028, 0.025, 0.006], [side * (0.062 - t * 0.012), 0.055, 0.012 + t * 0.022], [side * (0.07 - t * 0.05), 0.088 - t * 0.008, 0.012 + t * 0.035]], [0.015, 0.0125, 0.008], skin, o, 5, 6);
  });
}
export interface Arm { elbow: V3; wrist: V3; dir: V3; palm: V3; grip: Grip }
/** sleeve: cloth colour, or null for a bare arm */
export function arm(s: Sculptor, side: number, shoulder: V3, a: Arm, skin: number, sleeve: number | null, kind = BROCADE, lining = 0xf0dcae, thick = 1) {
  const [E, W] = [a.elbow, a.wrist], mid = (t: number): V3 => [E[0] + (W[0] - E[0]) * t, E[1] + (W[1] - E[1]) * t, E[2] + (W[2] - E[2]) * t];
  if (sleeve === null) { s.ball(0.098 * thick, skin, shoulder, [1, 1, 1], { gloss: 0.2 }); s.limb([shoulder, [(shoulder[0] + E[0]) / 2, (shoulder[1] + E[1]) / 2, (shoulder[2] + E[2]) / 2], E, mid(0.45), W], [0.085 * thick, 0.083 * thick, 0.06 * thick, 0.058 * thick, 0.036], skin, { gloss: 0.2 }, 16, 10); s.ring(0.047, 0.01, GOLD, mid(0.88), [Math.atan2(Math.hypot(W[0] - E[0], W[2] - E[2]), W[1] - E[1]) + Math.PI / 2, 0, 0]); }
  else {
    s.ball(0.112, sleeve, [shoulder[0] * 0.95, shoulder[1] - 0.01, shoulder[2]], [1.05, 0.86, 0.98], { kind }); s.limb([shoulder, E, mid(0.45), mid(0.82)], [0.1, 0.104, 0.112, 0.128], sleeve, { kind, fold: 0.045 }, 13, 14); s.limb([mid(0.78), mid(0.86)], [0.131, 0.134], GOLD, { kind: HEM }, 2, 12); s.limb([mid(0.4), mid(0.84)], [0.09, 0.116], lining, {}, 3, 10); s.limb([mid(0.4), W], [0.05, 0.036], skin, { gloss: 0.2 }, 6, 8);
    const d = mid(0.62); s.limb([[d[0], d[1] - 0.04, d[2]], [d[0] + side * 0.01, d[1] - 0.17, d[2] - 0.02], [d[0] + side * 0.02, d[1] - 0.27, d[2] - 0.03]], [0.095, 0.085, 0.03], sleeve, { kind }, 7, 9);
  }
  hand(s, W, a.dir, a.palm, a.grip, side, skin, 1.12);
}

/** an uneven dark rock with a flat top at y = 0 */
export function rock(s: Sculptor, r: number, h: number, seed = 1, tone = 0x3d4042, squash = 0.85) {
  const g = new THREE.SphereGeometry(1, 16, 10), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.09 * Math.sin(x * 5 + seed * 2.1) * Math.cos(z * 6 + seed) + 0.06 * Math.sin((x + y * 2 - z) * 9 + seed * 3); p.setXYZ(i, Math.sign(x) * Math.pow(Math.abs(x), 0.8) * r * n * (1.13 - 0.17 * y), Math.max(-h, Math.min(0, -h * 0.42 + y * h * 0.85 * n)), Math.sign(z) * Math.pow(Math.abs(z), 0.8) * r * squash * n * (1.13 - 0.17 * y)); }
  const f = g.toNonIndexed(); f.computeVertexNormals(); return s.add(f, (x, y, z, c) => { c.set(tone).multiplyScalar(0.8 + 0.3 * Math.sin(x * 23 + z * 17 + seed) * Math.sin(y * 31) + (y > -0.02 ? 0.2 : 0)); });
}
/** a ring of lotus petals round (0,0), opening upwards */
export function lotus(s: Sculptor, r: number, n: number, t: (tip: number, c: THREE.Color) => void, rows = 2, size = 1) {
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) {
    const a = ((i + k * 0.5) / n) * TAU, w = (r * TAU) / n / 1.55, L = w * 1.5 * size, g = new THREE.SphereGeometry(1, 8, 6); g.scale(w, L, w * 0.28); g.translate(0, L * 0.75, 0); g.rotateX(0.95 - k * 0.45); g.translate(0, -k * 0.01, r * (0.92 - k * 0.05)); g.rotateY(a);
    s.add(g, (x, y, z, c) => t(THREE.MathUtils.clamp((Math.hypot(x, z) - r * 0.9) / (L * 1.25) + y / (L * 3), 0, 1), c), { gloss: 0.4 });
  }
}
/** the ringed staff 锡杖 from foot to finial */
export function khakkhara(s: Sculptor, foot: V3, top: V3, size = 1, shaft = GOLD) {
  s.rod(foot, top, 0.014 * size, shaft); const [x, y, z] = top, k = size;
  for (const e of [-1, 1]) { s.limb([[x, y, z], [x + e * 0.1 * k, y + 0.05 * k, z], [x + e * 0.125 * k, y + 0.16 * k, z], [x + e * 0.055 * k, y + 0.26 * k, z], [x, y + 0.31 * k, z]], [0.011 * k, 0.012 * k, 0.012 * k, 0.01 * k, 0.008 * k], GOLD, { gloss: 1 }, 16, 7); s.ring(0.034 * k, 0.007 * k, GOLD, [x + e * 0.045 * k, y + 0.2 * k, z], [0, 0, 0], {}, 14); for (let i = 0; i < 3; i++) s.ring(0.034 * k, 0.006 * k, GOLD, [x + e * (0.115 + (i === 1 ? 0.018 : 0)) * k, y + (0.05 + i * 0.055) * k, z], [0.2, 0.7 + i * 0.5, 0], {}, 14); }
  s.rod([x, y, z], [x, y + 0.3 * k, z], 0.01 * k, GOLD, { gloss: 1 }); s.ball(0.026 * k, GOLD, [x, y + 0.13 * k, z], [1, 1.3, 1], { gloss: 1 }, 9); s.ball(0.024 * k, 0xc23a30, [x, y + 0.345 * k, z], [1, 1.5, 1], { gloss: 1 }, 9);
}
/** take the pieces of one of the visitors' animals into the statue */
export function borrow(s: Sculptor, root: THREE.Object3D, tint?: (c: THREE.Color) => void) {
  root.updateMatrixWorld(true); const c = new THREE.Color();
  root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry.clone().applyMatrix4(m.matrixWorld), a = g.attributes.color; if (tint) for (let i = 0; i < a.count; i++) { c.fromBufferAttribute(a, i); tint(c); a.setXYZ(i, c.r, c.g, c.b); } s.add(g, null, { gloss: 0.15 }); });
}
