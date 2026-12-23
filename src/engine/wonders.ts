import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Tex } from './textures';
import type { Quality, Vec2 } from './types';

// Phase 6: mythical experiences. Rare, quiet wonders drawn from Buddhist and Chinese temple tradition:
// flying apsaras (飞天) above the Main Buddha Hall, auspicious clouds and Buddha-light (祥云佛光) over the pagoda,
// a rainbow after rain, lotuses opening under the full moon, and cranes circling the summit at sunrise.
// This file only draws them; when each one appears is decided by rules in src/app/wonders.ts.
//
// Budget: every wonder is a handful of instanced or merged meshes (2-5 draw calls, no shadow pass). A wonder that is
// not showing has its group hidden (visible = false), so it costs nothing to draw. Every wonder fades in and out.

export type WonderId = 'apsaras' | 'auspicious' | 'rainbow' | 'moonLotus' | 'cranes';
export const WONDER_IDS: WonderId[] = ['apsaras', 'auspicious', 'rainbow', 'moonLotus', 'cranes'];

/** Where the wonders appear (temple configuration). */
export interface WonderSites { mahavira: Vec2; pagoda: Vec2; pond: Vec2; pondR: number; summit: Vec2; rainbow: Vec2 }
export interface WonderFrame { night: number; camera: THREE.Camera; calm: boolean }

interface Vis {
  id: WonderId;
  group: THREE.Group;
  /** centre and radius of what a visitor must have in view to have "seen" it, and how far away it still counts */
  anchor: THREE.Vector3; radius: number; range: number;
  /** 0..1 fade level */
  level: number;
  on: boolean;
  /** seconds since it last appeared (drives opening and unfolding) */
  age: number;
  mats: THREE.Material[];
  update: (t: number, dt: number, f: WonderFrame, age: number) => void;
  counts: () => Record<string, number>;
}

const FADE_IN = 3.5, FADE_OUT = 4;
const C = (hex: number) => new THREE.Color(hex);
const smooth = THREE.MathUtils.smoothstep;

/** Give a geometry one flat vertex colour (non-indexed, no uv) so differently coloured parts merge into one mesh. */
function paint(g: THREE.BufferGeometry, color: number) {
  const out = g.index ? g.toNonIndexed() : g;
  if (out.attributes.uv) out.deleteAttribute('uv');
  const n = out.attributes.position.count, c = C(color), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  out.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return out;
}
const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
const ball = (r: number, color: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, seg = 12) => paint(at(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 4)), x, y, z, 0, 0, 0, sx, sy, sz), color);
/** a capsule from a to b */
function limb(r: number, a: THREE.Vector3, b: THREE.Vector3, color: number) {
  const len = a.distanceTo(b), g = new THREE.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 3, 8);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  return paint(g, color);
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const merged = (parts: THREE.BufferGeometry[]) => { const g = mergeGeometries(parts)!; g.computeBoundingSphere(); return g; };
function fadeMat<T extends THREE.Material>(m: T, base = 1): T { m.transparent = true; m.userData.base = base; m.opacity = 0; return m; }

// -------------------------------------------------------------------------------------------------------------------
// 飞天 Apsaras: Dunhuang-style celestials circling above the Main Buddha Hall, borne by long silk scarves,
// scattering heavenly flowers (天女散花)
// -------------------------------------------------------------------------------------------------------------------
/** a smooth tapered tube along a curve, coloured along its length (a flowing robe), slightly flattened */
function robe(pts: THREE.Vector3[], radius: (f: number) => number, stops: [number, number][]) {
  const curve = new THREE.CatmullRomCurve3(pts), TS = 24, RS = 10;
  const g = new THREE.TubeGeometry(curve, TS, 1, RS, false);
  const pos = g.attributes.position, c = new THREE.Color(), c2 = new THREE.Color(), ctr = new THREE.Vector3(), v = new THREE.Vector3();
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i <= TS; i++) {
    const f = i / TS; curve.getPointAt(f, ctr);
    let k = 0; while (k < stops.length - 2 && f > stops[k + 1][0]) k++;
    c.setHex(stops[k][1]).lerp(c2.setHex(stops[k + 1][1]), Math.min(1, Math.max(0, (f - stops[k][0]) / (stops[k + 1][0] - stops[k][0]))));
    for (let j = 0; j <= RS; j++) {
      const n = i * (RS + 1) + j;
      v.fromBufferAttribute(pos, n).sub(ctr).multiplyScalar(radius(f));
      v.y *= 0.72; // a flat, ribbon-like drape rather than a round tube
      pos.setXYZ(n, ctr.x + v.x, ctr.y + v.y, ctr.z + v.z);
      col.set([c.r, c.g, c.b], n * 3);
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const out = g.toNonIndexed(); out.deleteAttribute('uv');
  return out;
}

function apsarasGeo() {
  const skin = 0xf1cfa2, hair = 0x2a1d1a, gold = 0xe2b04a, red = 0xb5362a, green = 0x2f8a78, blue = 0x3a5fa8, white = 0xf8f2e6;
  const p: THREE.BufferGeometry[] = [];
  // she flies along +z, lying almost level; the legs trail behind and sweep upwards
  p.push(ball(0.15, skin, 0, 0.2, 0.98, 0.92, 1.05, 1));                          // head
  p.push(ball(0.12, hair, 0, 0.33, 0.9, 1, 0.9, 1.1));                             // hair
  p.push(ball(0.07, hair, 0, 0.45, 0.86));                                         // top knot
  p.push(paint(at(new THREE.TorusGeometry(0.15, 0.022, 5, 18), 0, 0.27, 0.94, -1.25, 0, 0), gold)); // diadem
  p.push(ball(0.05, gold, 0, 0.36, 1.07));                                         // jewel of the diadem
  p.push(paint(at(new THREE.TorusGeometry(0.2, 0.012, 4, 24), 0, 0.33, 0.83, 0.25, 0, 0), gold)); // fine head halo ring
  p.push(limb(0.075, V(0, 0.12, 0.86), V(0, 0.08, 0.74), skin));                 // neck
  p.push(ball(0.17, skin, 0, 0.06, 0.6, 1.05, 0.72, 1.25));                       // chest
  p.push(paint(at(new THREE.TorusGeometry(0.15, 0.025, 5, 16), 0, 0.1, 0.72, 1.15, 0, 0), gold)); // necklace
  p.push(ball(0.14, red, 0, 0.03, 0.38, 1, 0.75, 1.0));                           // waist sash
  p.push(paint(at(new THREE.TorusGeometry(0.135, 0.028, 5, 16), 0, 0.03, 0.4, 1.57, 0, 0), gold)); // girdle
  // one long skirt sweeping back and up in a single curve, vermilion to malachite, flaring lapis at the hem
  p.push(robe([V(0, 0.03, 0.42), V(0, 0.02, 0.05), V(0, 0.1, -0.45), V(0, 0.28, -0.85), V(0, 0.5, -1.15)],
    (f) => 0.16 + Math.sin(f * Math.PI) * 0.05 - f * 0.06 + (f > 0.85 ? (f - 0.85) * 0.9 : 0),
    [[0, red], [0.55, red], [0.8, green], [1, blue]]));
  p.push(ball(0.045, skin, 0.06, 0.6, -1.22, 1, 1, 1.6), ball(0.045, skin, -0.06, 0.56, -1.19, 1, 1, 1.6)); // bare feet
  // arms: the right reaches forward with a lotus, the left sweeps back along the body in the gesture of flight
  p.push(limb(0.045, V(0.15, 0.1, 0.68), V(0.34, 0.2, 0.92), skin), limb(0.04, V(0.34, 0.2, 0.92), V(0.3, 0.34, 1.22), skin));
  p.push(ball(0.035, gold, 0.34, 0.2, 0.92));                                      // armlet
  p.push(limb(0.045, V(-0.15, 0.08, 0.66), V(-0.34, 0.06, 0.42), skin), limb(0.04, V(-0.34, 0.06, 0.42), V(-0.42, 0.14, 0.14), skin));
  // the lotus she offers
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; p.push(ball(0.06, k % 2 ? 0xf6b4c8 : white, 0.3 + Math.cos(a) * 0.045, 0.42, 1.27 + Math.sin(a) * 0.045, 0.6, 1.3, 0.6, 8)); }
  p.push(ball(0.035, gold, 0.3, 0.45, 1.27, 1, 1, 1, 8));
  return merged(p);
}

function buildApsaras(sites: WonderSites, quality: Quality, groundY: (x: number, z: number) => number): Vis {
  const N = quality === 'low' ? 2 : quality === 'medium' ? 4 : 6;
  const S = quality === 'low' ? 14 : quality === 'medium' ? 22 : 28; // segments per scarf
  const NP = quality === 'low' ? 0 : quality === 'medium' ? 90 : 160; // falling flowers
  // in front of and over the hall's front roof, low enough to be seen from the courtyard with the usual camera
  const cx = sites.mahavira[0], cz = sites.mahavira[1] + 9, H = groundY(cx, cz) + 17.5, R = 11, SCALE = 2.5;
  const g = new THREE.Group(); g.name = 'wonder:apsaras';
  const figM = fadeMat(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a2a1a, emissiveIntensity: 0.6 }));
  const figs = new THREE.InstancedMesh(apsarasGeo(), figM, N);
  // scarves (披帛): one strip geometry for every scarf, rebuilt each frame from the flyer's path
  const RIB = N * 2, vPer = (S + 1) * 2;
  const rPos = new Float32Array(RIB * vPer * 3), rCol = new Float32Array(RIB * vPer * 3);
  const idx: number[] = [];
  for (let r = 0; r < RIB; r++) for (let j = 0; j < S; j++) { const o = r * vPer + j * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const palettes = [[0xd8452f, 0xe9b44c, 0xf4dc9a], [0x2f9a82, 0x3d6fb8, 0xbfe0ec]].map((p) => p.map(C));
  const tmp = new THREE.Color();
  for (let r = 0; r < RIB; r++) {
    const pal = palettes[r % 2];
    for (let j = 0; j <= S; j++) {
      const f = j / S; if (f < 0.5) tmp.copy(pal[0]).lerp(pal[1], f * 2); else tmp.copy(pal[1]).lerp(pal[2], (f - 0.5) * 2);
      for (let k = 0; k < 2; k++) rCol.set([tmp.r, tmp.g, tmp.b], (r * vPer + j * 2 + k) * 3);
    }
  }
  const rGeo = new THREE.BufferGeometry();
  rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3).setUsage(THREE.DynamicDrawUsage));
  rGeo.setAttribute('color', new THREE.BufferAttribute(rCol, 3)); rGeo.setIndex(idx);
  const ribM = fadeMat(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthWrite: false }), 0.92);
  const ribbons = new THREE.Mesh(rGeo, ribM);
  // heavenly flowers drifting down from them
  let petals: THREE.Points | null = null, pPos: Float32Array | null = null;
  const petM = fadeMat(new THREE.PointsMaterial({ map: Tex.soft(), vertexColors: true, size: 0.3, depthWrite: false }), 0.95);
  if (NP) {
    pPos = new Float32Array(NP * 3); const pCol = new Float32Array(NP * 3);
    const pc = [0xffb7cf, 0xffe1a6, 0xfff4f6, 0xf59ab8].map(C);
    for (let i = 0; i < NP; i++) { const c = pc[i % 4]; pCol.set([c.r, c.g, c.b], i * 3); pPos.set([cx + (Math.random() - 0.5) * 2 * R, H - Math.random() * 14, cz + (Math.random() - 0.5) * 2 * R], i * 3); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    petals = new THREE.Points(pg, petM);
  }
  for (const o of [figs, ribbons, petals]) if (o) { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; g.add(o); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), pos = new THREE.Vector3(), sc = new THREE.Vector3(SCALE, SCALE, SCALE);
  const local = new THREE.Vector3(), w = new THREE.Vector3(), up = new THREE.Vector3();
  const mats: THREE.Matrix4[] = Array.from({ length: N }, () => new THREE.Matrix4());
  let phase = 0, wave = 0;
  return {
    id: 'apsaras', group: g, anchor: V(cx, H, cz), radius: R + 4, range: 170, level: 0, on: false, age: 0, mats: [figM, ribM, petM],
    update: (t, dt, f) => {
      const calm = f.calm ? 0.3 : 1;
      phase += dt * 0.085 * calm; wave += dt * calm;
      figM.emissiveIntensity = 0.45 + f.night * 0.5;
      ribM.color.setScalar(1 - f.night * 0.25);
      for (let i = 0; i < N; i++) {
        const a = phase + (i / N) * Math.PI * 2;
        // a slow procession round the hall, clockwise seen from above, gently rising and falling
        const rr = R + Math.sin(wave * 0.23 + i * 2.1) * 1.4;
        pos.set(cx + Math.cos(a) * rr, H + Math.sin(wave * 0.5 + i * 1.7) * 0.9 + (i % 2) * 1.6, cz + Math.sin(a) * rr);
        // face along the circle (tangent), bank inwards a little, swim with a soft undulation
        e.set(Math.sin(wave * 0.8 + i) * 0.07 - 0.08, Math.atan2(-Math.sin(a), Math.cos(a)), 0.32 + Math.sin(wave * 0.6 + i) * 0.06);
        q.setFromEuler(e); m4.compose(pos, q, sc); figs.setMatrixAt(i, m4); mats[i].copy(m4);
        // two scarves from the shoulders, streaming back in long S-curves
        for (let k = 0; k < 2; k++) {
          const side = k ? -1 : 1, r = i * 2 + k, base = r * vPer;
          for (let j = 0; j <= S; j++) {
            const s = j / S, wv = wave * 1.6 - s * 5.5 + i + k * 1.3;
            local.set(side * (0.22 + s * 0.55 + Math.sin(wv) * 0.38 * s), 0.12 + Math.sin(wv * 0.8 + 0.7) * 0.42 * s + s * 0.35, 0.62 - s * 3.6 - s * s * 0.6);
            w.copy(local).applyMatrix4(m4);
            const tw = s * 2.4 + Math.sin(wv) * 0.6, half = 0.13 * (1 - s * 0.45);
            up.set(Math.sin(tw) * 0.6, Math.cos(tw), 0).transformDirection(m4).multiplyScalar(half * SCALE);
            rPos.set([w.x + up.x, w.y + up.y, w.z + up.z, w.x - up.x, w.y - up.y, w.z - up.z], (base + j * 2) * 3);
          }
        }
      }
      figs.instanceMatrix.needsUpdate = true; rGeo.attributes.position.needsUpdate = true; rGeo.computeBoundingSphere();
      if (petals && pPos) {
        const fall = dt * 0.9 * calm;
        for (let i = 0; i < NP; i++) {
          const o = i * 3;
          pPos[o + 1] -= fall * (0.7 + (i % 5) * 0.12);
          pPos[o] += Math.sin(t * 0.7 + i) * dt * 0.35 * calm; pPos[o + 2] += Math.cos(t * 0.5 + i * 1.3) * dt * 0.35 * calm;
          if (pPos[o + 1] < H - 15) {
            // let a flower go from one of the flyers
            const src = mats[i % N]; local.set((Math.random() - 0.5) * 0.6, 0.3, 1 + Math.random() * 0.4).applyMatrix4(src);
            pPos.set([local.x, local.y, local.z], o);
          }
        }
        petals.geometry.attributes.position.needsUpdate = true;
      }
    },
    counts: () => ({ flyers: N, scarves: RIB, flowers: NP }),
  };
}

// -------------------------------------------------------------------------------------------------------------------
// 祥云 auspicious clouds and 佛光 Buddha-light over the pagoda (1st and 15th of the lunar month)
// -------------------------------------------------------------------------------------------------------------------
function glowRing(outer: number) {
  // a glory: a soft golden core, then rings of colour from blue at the inside to red at the outside, and a faint second ring
  const g = new THREE.RingGeometry(0, outer, 72, 22);
  const p = g.attributes.position, col = new Float32Array(p.count * 4);
  const stops: [number, number, number][] = [
    [0.0, 0xfff6d8, 0.5], [0.3, 0xffefc2, 0.32], [0.46, 0xfff2d0, 0.12], [0.55, 0x9fc4ff, 0.3], [0.62, 0x8fe0c0, 0.38],
    [0.7, 0xffe48a, 0.46], [0.78, 0xffa060, 0.42], [0.85, 0xf06a7a, 0.3], [0.9, 0xb89ae8, 0.1], [0.94, 0x9fd8c8, 0.14], [0.97, 0xf0a0b0, 0.1], [1, 0xffffff, 0],
  ];
  const c = new THREE.Color(), c2 = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getY(i)) / outer;
    let k = 0; while (k < stops.length - 2 && r > stops[k + 1][0]) k++;
    const [r0, h0, a0] = stops[k], [r1, h1, a1] = stops[k + 1], f = Math.min(1, Math.max(0, (r - r0) / (r1 - r0)));
    c.setHex(h0).lerp(c2.setHex(h1), f);
    col.set([c.r, c.g, c.b, a0 + (a1 - a0) * f], i * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  return g;
}

function buildAuspicious(sites: WonderSites, quality: Quality, groundY: (x: number, z: number) => number): Vis {
  const [px, pz] = sites.pagoda, gy = groundY(px, pz);
  const NC = quality === 'low' ? 4 : quality === 'medium' ? 6 : 8, PUFFS = quality === 'low' ? 6 : 9;
  const g = new THREE.Group(); g.name = 'wonder:auspicious';
  // ruyi clouds: each a row of soft puffs that ends in a curl, white with gold and rose at the edges
  const cloudM = fadeMat(new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xfff6ea, emissiveIntensity: 0.62 }), 0.94);
  const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), cloudM, NC * PUFFS);
  const tints = [0xffffff, 0xfff7e6, 0xfff0f3, 0xfffcf6].map(C);
  const layout: { x: number; y: number; z: number; s: number }[] = [];
  for (let k = 0; k < PUFFS; k++) {
    const f = k / (PUFFS - 1);
    if (f < 0.62) layout.push({ x: -2.6 + f * 6.5, y: Math.sin(f * 9) * 0.18, z: Math.cos(f * 7) * 0.25, s: 0.75 + Math.sin(f * Math.PI / 0.62) * 0.45 });
    else { const a = (f - 0.62) / 0.38 * Math.PI * 1.5; layout.push({ x: 1.6 + Math.sin(a) * 1.0, y: 0.15 + (1 - Math.cos(a)) * 0.6, z: 0.1, s: 0.62 - (f - 0.62) * 0.7 }); }
  }
  for (let i = 0; i < NC * PUFFS; i++) puffs.setColorAt(i, tints[(i * 7) % 4]);
  const halo = new THREE.Mesh(glowRing(7.5), fadeMat(new THREE.MeshBasicMaterial({ vertexColors: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), 1));
  const haloAt = V(px, gy + 26.5, pz);
  halo.position.copy(haloAt);
  for (const o of [puffs, halo]) { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; g.add(o); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Vector3(), yAx = new THREE.Vector3(0, 1, 0);
  let phase = 0;
  return {
    id: 'auspicious', group: g, anchor: haloAt.clone().setY(gy + 24), radius: 14, range: 230, level: 0, on: false, age: 0, mats: [cloudM, halo.material as THREE.Material],
    update: (_t, dt, f) => {
      phase += dt * (f.calm ? 0.012 : 0.04);
      cloudM.emissiveIntensity = 0.55 + f.night * 0.3;
      let n = 0;
      for (let ci = 0; ci < NC; ci++) {
        const a = phase * (ci % 2 ? -1 : 1) + (ci / NC) * Math.PI * 2, rr = 10 + (ci % 3) * 2.2, h = gy + 13.5 + (ci % 4) * 2.8 + Math.sin(phase * 3 + ci) * 0.5;
        c.set(px + Math.cos(a) * rr, h, pz + Math.sin(a) * rr);
        q.setFromAxisAngle(yAx, -a - Math.PI / 2 + (ci % 2 ? Math.PI : 0)); // the row lies along the orbit, curl leading
        const big = 1.15 + (ci % 3) * 0.2;
        for (const L of layout) {
          p.set(L.x * big, L.y * big, L.z * big).applyQuaternion(q).add(c);
          s.set(L.s * big * 1.15, L.s * big * 0.5, L.s * big * 0.85);
          puffs.setMatrixAt(n++, m4.compose(p, q, s));
        }
      }
      puffs.instanceMatrix.needsUpdate = true;
      // the Buddha-light always faces the viewer, breathing slowly
      halo.quaternion.copy(f.camera.quaternion);
      halo.scale.setScalar(1 + Math.sin(phase * 6) * (f.calm ? 0.01 : 0.03));
    },
    counts: () => ({ clouds: NC, puffs: NC * PUFFS, halo: 1 }),
  };
}

// -------------------------------------------------------------------------------------------------------------------
// 彩虹 a rainbow after the rain, over the hills to the north-west
// -------------------------------------------------------------------------------------------------------------------
function buildRainbow(sites: WonderSites): Vis {
  const bands = [0x8a4ad8, 0x3f6ff0, 0x3fb8e8, 0x52c86a, 0xf2e04a, 0xf5a03a, 0xe8483a].map(C); // inside (violet) to outside (red)
  const bow = (r0: number, r1: number, alpha: number, reverse: boolean) => {
    const g = new THREE.RingGeometry(r0, r1, 120, 14, 0, Math.PI);
    const p = g.attributes.position, col = new Float32Array(p.count * 4), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      let f = Math.min(1, Math.max(0, (Math.hypot(p.getX(i), p.getY(i)) - r0) / (r1 - r0))); if (reverse) f = 1 - f;
      const x = f * (bands.length - 1), k = Math.min(bands.length - 2, Math.floor(x));
      c.copy(bands[k]).lerp(bands[k + 1], x - k);
      // soft edges, and the feet of the arc fade into the haze
      const ang = Math.atan2(p.getY(i), p.getX(i)), foot = smooth(Math.sin(ang), 0.02, 0.35);
      col.set([c.r, c.g, c.b, Math.sin(Math.PI * Math.min(1, Math.max(0, (Math.hypot(p.getX(i), p.getY(i)) - r0) / (r1 - r0)))) * alpha * foot], i * 4);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.deleteAttribute('uv');
    return g;
  };
  const geo = mergeGeometries([bow(110, 122, 0.5, false), bow(132, 140, 0.16, true)])!;
  const m = fadeMat(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), 1);
  const mesh = new THREE.Mesh(geo, m);
  const [x, z] = sites.rainbow;
  mesh.position.set(x, -20, z); mesh.lookAt(0, -20, 0);
  mesh.frustumCulled = false; mesh.renderOrder = -1;
  const g = new THREE.Group(); g.name = 'wonder:rainbow'; g.add(mesh);
  return {
    id: 'rainbow', group: g, anchor: V(x, 50, z), radius: 125, range: 2000, level: 0, on: false, age: 0, mats: [m],
    update: (_t, _dt, f) => { m.color.setScalar(1 - f.night * 0.6); },
    counts: () => ({ bows: 2 }),
  };
}

// -------------------------------------------------------------------------------------------------------------------
// 月下莲开 lotuses opening on the Lotus Pond under the full moon
// -------------------------------------------------------------------------------------------------------------------
function buildMoonLotus(sites: WonderSites, quality: Quality): Vis {
  const NF = quality === 'low' ? 5 : quality === 'medium' ? 9 : 13;
  const OUT = 10, MID = 8, INN = 6, PER = OUT + MID + INN, NM = quality === 'low' ? 0 : quality === 'medium' ? 70 : 120;
  const [cx, cz] = sites.pond, R = sites.pondR, WATER = -0.16;
  const g = new THREE.Group(); g.name = 'wonder:moonLotus';
  // petal: a cupped spoon shape, white at the base blushing pink at the tip
  // half an ellipsoid shell: pointed at both ends, its convex back to +z (outwards once tilted), base at the origin
  const pg = new THREE.SphereGeometry(1, 8, 10, 0, Math.PI);
  pg.scale(0.17, 0.42, 0.1); pg.translate(0, 0.42, 0); pg.deleteAttribute('uv');
  const pc = new Float32Array(pg.attributes.position.count * 3), base = C(0xfffdf8), tip = C(0xee7fa8), tc = new THREE.Color();
  for (let i = 0; i < pg.attributes.position.count; i++) { const f = Math.min(1, Math.max(0, pg.attributes.position.getY(i) / 0.84)); tc.copy(base).lerp(tip, Math.pow(f, 1.6)); pc.set([tc.r, tc.g, tc.b], i * 3); }
  pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const petalM = fadeMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: 0xffd6e4, emissiveIntensity: 0.3, side: THREE.DoubleSide }));
  const petals = new THREE.InstancedMesh(pg, petalM, NF * PER);
  const podGeo = merged([paint(new THREE.CylinderGeometry(0.2, 0.13, 0.16, 12), 0xf2c84a), ...Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * Math.PI * 2; return ball(0.035, 0xfff0a0, Math.cos(a) * 0.24, 0.06, Math.sin(a) * 0.24, 1, 2.2, 1, 6); })]);
  const podM = fadeMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: 0xffc850, emissiveIntensity: 0.9 }));
  const pods = new THREE.InstancedMesh(podGeo, podM, NF);
  const padGeo = new THREE.CircleGeometry(1, 18, 0.25, Math.PI * 2 - 0.25); padGeo.rotateX(-Math.PI / 2);
  const padM = fadeMat(new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.7, side: THREE.DoubleSide, emissive: 0x0e2a12, emissiveIntensity: 0.6 }));
  const pads = new THREE.InstancedMesh(padGeo, padM, NF);
  // the moon's reflection, a soft shimmering light on the water in the middle of the pond
  const moonM = fadeMat(new THREE.MeshBasicMaterial({ map: Tex.soft(), color: 0xfff6dc, depthWrite: false, blending: THREE.AdditiveBlending }), 0.85);
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), moonM);
  moon.position.set(cx, WATER + 0.03, cz); moon.scale.set(5.5, 1, 9);
  // light motes rising from the open flowers, like fireflies
  let motes: THREE.Points | null = null; const mPos = new Float32Array(NM * 3);
  const moteM = fadeMat(new THREE.PointsMaterial({ map: Tex.soft(), color: 0xfff0c8, size: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }), 0.9);
  if (NM) { const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mPos, 3)); motes = new THREE.Points(mg, moteM); }
  const spots: { x: number; z: number; s: number; d: number; yaw: number }[] = [];
  for (let i = 0; i < NF; i++) {
    const a = i * 2.39996 + 0.4, rr = R * (0.18 + 0.58 * Math.sqrt((i + 0.5) / NF));
    spots.push({ x: cx + Math.cos(a) * rr, z: cz + Math.sin(a) * rr, s: 0.85 + ((i * 5) % 4) * 0.08, d: (i % 4) * 0.9, yaw: i * 1.3 });
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (const [i, sp] of spots.entries()) pads.setMatrixAt(i, m4.compose(p.set(sp.x + 0.5, WATER - 0.02, sp.z - 0.4), q.setFromAxisAngle(V(0, 1, 0), sp.yaw), s.set(sp.s * 1.25, 1, sp.s * 1.25)));
  pads.instanceMatrix.needsUpdate = true;
  for (const o of [pads, petals, pods, moon, motes]) if (o) { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; g.add(o); }
  let clock = 0, opened = 0;
  return {
    id: 'moonLotus', group: g, anchor: V(cx, 0.5, cz), radius: R, range: 75, level: 0, on: false, age: 0, mats: [petalM, podM, padM, moonM, moteM],
    update: (t, dt, f, age) => {
      clock += dt * (f.calm ? 0.3 : 1);
      petalM.emissiveIntensity = 0.12 + f.night * 0.4;
      let n = 0; opened = 0;
      for (const [i, sp] of spots.entries()) {
        // each flower unfolds over about eight seconds, one after another (at once when motion is reduced)
        const open = f.calm ? 1 : smooth(age - sp.d, 0, 8); opened += open / NF;
        const bob = Math.sin(clock * 0.8 + i) * 0.025, y = WATER + 0.05 + bob, k = sp.s;
        for (let j = 0; j < PER; j++) {
          // three rings: the outer petals open widest, the inner ones stay cupped round the golden seed pod
          const ring = j < OUT ? 0 : j < OUT + MID ? 1 : 2, jj = j - (ring === 0 ? 0 : ring === 1 ? OUT : OUT + MID), cnt = [OUT, MID, INN][ring];
          const yaw = sp.yaw + (jj / cnt) * Math.PI * 2 + ring * 0.35;
          const tilt = THREE.MathUtils.lerp([0.25, 0.15, 0.08][ring], [1.2, 0.8, 0.42][ring], open);
          e.set(tilt, yaw, 0); q.setFromEuler(e);
          const ks = [1, 0.86, 0.7][ring] * k * (0.7 + 0.3 * open);
          petals.setMatrixAt(n++, m4.compose(p.set(sp.x, y, sp.z), q, s.set(ks, ks, ks)));
        }
        pods.setMatrixAt(i, m4.compose(p.set(sp.x, y + 0.1 * k, sp.z), q.identity(), s.set(k * 0.7, k * 0.7, k * 0.7)));
      }
      petals.instanceMatrix.needsUpdate = true; pods.instanceMatrix.needsUpdate = true;
      moon.scale.set(5.5 + Math.sin(t * 1.3) * (f.calm ? 0.05 : 0.25), 1, 9 + Math.sin(t * 0.9) * (f.calm ? 0.1 : 0.5));
      moonM.color.setScalar(0.35 + f.night * 0.65);
      if (motes) {
        for (let i = 0; i < NM; i++) {
          const sp = spots[i % NF], life = ((clock * (0.1 + (i % 7) * 0.012) + i * 0.137) % 1);
          mPos.set([sp.x + Math.sin(i * 3.7 + clock * 0.6) * (0.3 + life * 1.4), WATER + 0.3 + life * 4.5, sp.z + Math.cos(i * 2.3 + clock * 0.5) * (0.3 + life * 1.4)], i * 3);
        }
        motes.geometry.attributes.position.needsUpdate = true;
        moteM.size = 0.22 + f.night * 0.14;
      }
    },
    counts: () => ({ flowers: NF, petals: NF * PER, motes: NM, open: +opened.toFixed(2) }),
  };
}

// -------------------------------------------------------------------------------------------------------------------
// 仙鹤 red-crowned cranes circling the Mountain Lookout at sunrise
// -------------------------------------------------------------------------------------------------------------------
function craneBody() {
  const white = 0xf7f5ef, black = 0x1d1c1e, red = 0xd2262c, bill = 0x9a9470, leg = 0x3c3a38;
  return merged([
    ball(0.26, white, 0, 0, 0, 1, 0.95, 2.3),                                    // body
    limb(0.055, V(0, 0.06, 0.5), V(0, 0.12, 1.12), black),                        // black neck
    limb(0.045, V(0, 0.12, 1.1), V(0, 0.13, 1.25), white),                        // white nape
    ball(0.085, white, 0, 0.13, 1.32, 1, 0.95, 1.2),                              // head
    ball(0.045, red, 0, 0.2, 1.33, 1, 0.6, 1.1, 8),                               // red crown
    ball(0.05, black, 0, 0.1, 1.38, 1.1, 0.7, 1, 8),                              // black face
    paint(at(new THREE.ConeGeometry(0.03, 0.3, 6), 0, 0.11, 1.53, Math.PI / 2, 0, 0), bill),
    ball(0.13, black, 0, 0.05, -0.55, 1.3, 0.5, 1.1),                             // black tertials over the tail
    limb(0.018, V(0.05, -0.12, -0.45), V(0.06, -0.14, -1.35), leg), limb(0.018, V(-0.05, -0.12, -0.45), V(-0.06, -0.14, -1.35), leg),
  ]);
}
/** one wing along +x: white, with the black secondary feathers along the inner trailing edge */
function craneWing() {
  const SEG = 7, span = 1.65, pos: number[] = [], col: number[] = [];
  const white = C(0xf7f5ef), black = C(0x1d1c1e);
  const edge = (f: number) => { const chord = 0.6 * (1 - f * 0.5) + (f > 0.8 ? -(f - 0.8) * 0.9 : 0); return { lead: 0.18 - f * 0.12, trail: 0.18 - f * 0.12 - chord }; };
  for (let k = 0; k < SEG; k++) {
    const f0 = k / SEG, f1 = (k + 1) / SEG, a = edge(f0), b = edge(f1), x0 = f0 * span, x1 = f1 * span;
    const y0 = Math.sin(f0 * Math.PI) * 0.06, y1 = Math.sin(f1 * Math.PI) * 0.06;
    const mid0 = (a.lead + a.trail) / 2, mid1 = (b.lead + b.trail) / 2;
    const quad = (za0: number, za1: number, zb0: number, zb1: number, c: THREE.Color) => {
      pos.push(x0, y0, za0, x1, y1, za1, x0, y0, zb0, x1, y1, za1, x1, y1, zb1, x0, y0, zb0);
      for (let i = 0; i < 6; i++) col.push(c.r, c.g, c.b);
    };
    quad(a.lead, b.lead, mid0, mid1, white);                                         // coverts
    quad(mid0, mid1, a.trail, b.trail, f1 <= 0.72 ? black : white);                 // flight feathers
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function buildCranes(sites: WonderSites, quality: Quality, groundY: (x: number, z: number) => number): Vis {
  const N = quality === 'low' ? 3 : quality === 'medium' ? 5 : 7, SCALE = 1.7;
  const [cx, cz] = sites.summit, H = groundY(cx, cz) + 10, R = 22;
  const g = new THREE.Group(); g.name = 'wonder:cranes';
  const bodyM = fadeMat(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x302820, emissiveIntensity: 0.5 }));
  const wingM = fadeMat(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x302820, emissiveIntensity: 0.5 }));
  const bodies = new THREE.InstancedMesh(craneBody(), bodyM, N);
  const wings = new THREE.InstancedMesh(craneWing(), wingM, N * 2);
  for (const o of [bodies, wings]) { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; g.add(o); }
  const m4 = new THREE.Matrix4(), w4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3(SCALE, SCALE, SCALE);
  const wq = new THREE.Quaternion(), wp = new THREE.Vector3(), ws = new THREE.Vector3(), zAx = new THREE.Vector3(0, 0, 1);
  let phase = 0, clock = 0;
  return {
    id: 'cranes', group: g, anchor: V(cx, H, cz), radius: R + 5, range: 240, level: 0, on: false, age: 0, mats: [bodyM, wingM],
    update: (_t, dt, f) => {
      const calm = f.calm ? 0.35 : 1;
      phase += dt * 0.11 * calm; clock += dt * calm;
      for (let i = 0; i < N; i++) {
        // a loose skein following one another round the summit, counter-clockwise seen from above
        const a = -phase - i * 0.42, rr = R + Math.sin(i * 1.7) * 3;
        p.set(cx + Math.cos(a) * rr, H + Math.sin(clock * 0.25 + i) * 1.4 + i * 0.5, cz + Math.sin(a) * rr);
        e.set(-0.05, Math.atan2(Math.sin(a), -Math.cos(a)), -0.3); q.setFromEuler(e);
        m4.compose(p, q, s); bodies.setMatrixAt(i, m4);
        // long glides broken by bouts of slow, deep wing-beats (no beating when motion is reduced)
        const bout = f.calm ? 0 : smooth(Math.sin(clock * 0.35 + i * 1.9), 0.2, 0.6);
        const flap = 0.12 + Math.sin(clock * 3.2 + i) * 0.6 * bout;
        for (let k = 0; k < 2; k++) {
          const side = k ? -1 : 1;
          wq.setFromAxisAngle(zAx, side * flap);
          w4.compose(wp.set(side * 0.18, 0.1, 0.12), wq, ws.set(side, 1, 1));
          wings.setMatrixAt(i * 2 + k, w4.premultiply(m4));
        }
      }
      bodies.instanceMatrix.needsUpdate = true; wings.instanceMatrix.needsUpdate = true;
      bodyM.emissiveIntensity = wingM.emissiveIntensity = 0.35 + f.night * 0.4;
    },
    counts: () => ({ cranes: N, wings: N * 2 }),
  };
}

// -------------------------------------------------------------------------------------------------------------------
export class WonderFx {
  group = new THREE.Group();
  readonly items: Record<WonderId, Vis>;
  private frustum = new THREE.Frustum();
  private pv = new THREE.Matrix4();
  private sphere = new THREE.Sphere();

  constructor(opts: { quality: Quality; sites: WonderSites; groundY: (x: number, z: number) => number }) {
    const { quality: q, sites, groundY } = opts;
    this.group.name = 'wonders';
    this.items = {
      apsaras: buildApsaras(sites, q, groundY),
      auspicious: buildAuspicious(sites, q, groundY),
      rainbow: buildRainbow(sites),
      moonLotus: buildMoonLotus(sites, q),
      cranes: buildCranes(sites, q, groundY),
    };
    // built visible so the start-up shader pre-compile includes them; the first update hides those not showing
    for (const v of Object.values(this.items)) this.group.add(v.group);
  }

  set(id: WonderId, on: boolean) { const v = this.items[id]; if (v.on !== on) { v.on = on; if (on && v.level < 0.05) v.age = 0; } }

  /** dt drives the animation; fadeDt (real seconds) drives fades and ages, so a slow device fades just as fast */
  calm = false;
  update(t: number, dt: number, f: WonderFrame, fadeDt = dt) {
    this.calm = f.calm;
    for (const v of Object.values(this.items)) {
      v.level = v.on ? Math.min(1, v.level + fadeDt / FADE_IN) : Math.max(0, v.level - fadeDt / FADE_OUT);
      v.group.visible = v.level > 0;
      if (!v.group.visible) continue;
      v.age += fadeDt;
      const k = smooth(v.level, 0, 1);
      for (const m of v.mats) m.opacity = (m.userData.base ?? 1) * k;
      v.update(t, dt, f, v.age);
    }
  }

  /** Is the wonder showing, within range and inside the camera's view? */
  inView(id: WonderId, cam: THREE.Camera) {
    const v = this.items[id];
    if (v.level < 0.6) return false;
    const cp = cam.position;
    if (Math.hypot(cp.x - v.anchor.x, cp.z - v.anchor.z) > v.range) return false;
    cam.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(this.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    return this.frustum.intersectsSphere(this.sphere.set(v.anchor, v.radius));
  }

  /** for the tests: fade levels, what is drawn, and how much */
  info() {
    const out: Record<string, { on: boolean; level: number; visible: boolean; meshes: number; counts: Record<string, number> }> = {};
    for (const v of Object.values(this.items)) {
      let meshes = 0; v.group.traverse((o) => { if ((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints) meshes++; });
      out[v.id] = { on: v.on, level: +v.level.toFixed(3), visible: v.group.visible, meshes, counts: v.counts() };
    }
    return { calm: this.calm, items: out };
  }
}
