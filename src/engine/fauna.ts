import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M } from './architecture';
import { SPECIES as TREE_SPECIES } from './foliage';
import type { Quality, Vec2 } from './types';

// The temple's wider living world (LW-08): about a hundred small animals that cost only a few
// draw calls.
//  - One InstancedMesh per species holds every nearby animal of that kind; ONE shared low-poly
//    InstancedMesh (8 triangles each, tinted per instance) draws all of them further out (LOD).
//  - Each frame, an animal beyond its species' culling distance, or outside the camera's view,
//    is skipped before any pose maths; visible ones are packed to the front of their mesh, so
//    the GPU only ever draws what is on screen. Animals cast no shadows (no shadow-pass cost).
//  - Wings, fins and tails move in the vertex shader (one time uniform), so animation costs
//    no per-vertex work on the CPU. Paths are pure functions of time: no per-animal state.

export type FaunaSpecies = 'sparrow' | 'dove' | 'swallow' | 'egret' | 'koi' | 'butterfly' | 'dragonfly' | 'squirrel' | 'tortoise' | 'deer';
export interface FaunaGroup {
  sp: FaunaSpecies;
  n: number;
  where: 'roofs' | 'trees' | 'ground' | 'shore' | 'water' | 'sky';
  at?: Vec2;
  /** radius of the area (a round pond's radius for 'shore' / round 'water') */
  r?: number;
  /** a rectangular pool instead of a round one */
  w?: number; d?: number;
  /** water surface height */
  water?: number;
  /** flying height ('sky') */
  y?: number;
}

export interface FaunaEnv {
  quality: Quality;
  season: 'spring' | 'summer' | 'autumn' | 'winter';
  groundY: (x: number, z: number) => number;
  collide: (x: number, z: number, r: number) => [number, number];
  /** the world's merged static meshes (roof tiles are read to find perches) */
  statics: THREE.Object3D;
  /** specimen trees [species, x, z, scale] */
  trees: [string, number, number, number?][];
}

type Mode = 'way' | 'fly' | 'flutter' | 'swim';
interface Spec {
  mode: Mode;
  /** near-LOD model (z forward, y up), triangles counted from it */
  geo: () => THREE.BufferGeometry;
  /** colour of the far silhouette, and its half-size (x, y, z) in metres */
  far: number; box: [number, number, number];
  /** near-detail and culling distances (m, at medium quality) */
  near: number; cull: number;
  /** shader motion: 0 = wings fold about the body axis, 1 = body/tail wave */
  flex: { mode: 0 | 1; rate: number; amp: number };
  /** per-instance tints (multiplied with the model's colours) */
  tints?: number[];
  scale: [number, number];
  /** waypoint walkers: seconds per stop, fraction of it spent moving, hop/arc height */
  period?: number; move?: number; arc?: number;
  /** pecks or grazes while resting */
  peck?: number;
  /** hidden at night / in rain / in winter */
  day?: boolean; dry?: boolean; warm?: boolean;
}

// ---------------------------------------------------------------------------- models
type Part = { g: THREE.BufferGeometry; c: number; f?: number | ((x: number, y: number, z: number) => number) };
const P = (g: THREE.BufferGeometry, c: number, f?: Part['f']): Part => ({ g, c, f });
/** Bake parts into one geometry with vertex colours and a flex weight per vertex. */
function bake(parts: Part[]) {
  const gs = parts.map(({ g, c, f = 0 }) => {
    const n = g.index ? g.toNonIndexed() : g;
    n.deleteAttribute('uv'); n.deleteAttribute('normal');
    const pos = n.attributes.position, cnt = pos.count;
    const col = new THREE.Color(c), ca = new Float32Array(cnt * 3), fa = new Float32Array(cnt);
    for (let i = 0; i < cnt; i++) {
      ca[i * 3] = col.r; ca[i * 3 + 1] = col.g; ca[i * 3 + 2] = col.b;
      fa[i] = typeof f === 'number' ? f : f(pos.getX(i), pos.getY(i), pos.getZ(i));
    }
    n.setAttribute('color', new THREE.BufferAttribute(ca, 3));
    n.setAttribute('aFlex', new THREE.BufferAttribute(fa, 1));
    return n;
  });
  const g = mergeGeometries(gs)!;
  g.computeVertexNormals();
  return g;
}
const sph = (r: number, w: number, h: number, sx = 1, sy = 1, sz = 1, x = 0, y = 0, z = 0) => { const g = new THREE.SphereGeometry(r, w, h); g.scale(sx, sy, sz); g.translate(x, y, z); return g; };
const cone = (r: number, h: number, seg: number, rx: number, x: number, y: number, z: number) => { const g = new THREE.ConeGeometry(r, h, seg); g.rotateX(rx); g.translate(x, y, z); return g; };
const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, rx = 0, rz = 0) => { const g = new THREE.CylinderGeometry(r0, r1, h, 3, 1, true); g.translate(0, -h / 2, 0); g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); return g; };
/** a flat wing/fin: a triangle fan in the xz plane from the root at (x0, z0) */
function wing(pts: [number, number][], y: number) {
  const v: number[] = [];
  for (let i = 1; i < pts.length - 1; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) v.push(p[0], y, p[1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return g;
}
const mirror = (pts: [number, number][]) => pts.map(([x, z]) => [-x, z] as [number, number]);
const both = (pts: [number, number][], y: number, c: number, f: Part['f'] = 1) => [P(wing(pts, y), c, f), P(wing(mirror(pts), y), c, f)];

function smallBird(body: number, belly: number, head: number, beak: number, wingC: number, s = 1) {
  const w: [number, number][] = [[0.03 * s, 0.03 * s], [0.16 * s, -0.02 * s], [0.12 * s, -0.07 * s], [0.03 * s, -0.05 * s]];
  return bake([
    P(sph(0.06 * s, 6, 4, 1, 0.85, 1.45, 0, 0.07 * s, 0), body),
    P(sph(0.04 * s, 4, 2, 1, 0.6, 1.2, 0, 0.05 * s, 0.015 * s), belly),
    P(sph(0.04 * s, 5, 3, 1, 1, 1, 0, 0.12 * s, 0.07 * s), head),
    P(cone(0.012 * s, 0.035 * s, 3, Math.PI / 2, 0, 0.115 * s, 0.12 * s), beak),
    P(wing([[0, -0.06 * s], [0.03 * s, -0.15 * s], [-0.03 * s, -0.15 * s]], 0.08 * s), wingC),
    ...both(w, 0.09 * s, wingC),
  ]);
}

const SPECS: Record<FaunaSpecies, Spec> = {
  // tree sparrow: brown cap, pale cheeks
  sparrow: { mode: 'way', geo: () => smallBird(0x8a5a36, 0xd8ccb4, 0x6a3a22, 0x2a2420, 0x6e4a2e), far: 0x8a6a4a, box: [0.08, 0.07, 0.12],
    near: 22, cull: 60, flex: { mode: 0, rate: 38, amp: 1.0 }, scale: [0.9, 1.1], period: 7, move: 0.18, arc: 0.06, peck: 1, dry: true },
  // spotted dove / temple pigeon
  dove: { mode: 'way', geo: () => smallBird(0xa8a4a8, 0xd8c8c8, 0x8a8890, 0x3a2a2a, 0x8c8890, 1.6), far: 0x9a98a0, box: [0.13, 0.11, 0.18],
    near: 26, cull: 70, flex: { mode: 0, rate: 30, amp: 0.9 }, scale: [0.9, 1.1], period: 9, move: 0.2, arc: 0.05, peck: 1 },
  // barn swallow: dark blue back, long pointed wings, forked tail
  swallow: { mode: 'fly', geo: () => bake([
    P(sph(0.05, 6, 4, 1, 0.8, 2.2, 0, 0, 0), 0x1c2a4a), P(sph(0.035, 5, 3, 1, 0.6, 1.6, 0, -0.015, 0.02), 0xf0e6d6),
    P(sph(0.035, 5, 3, 1, 1, 1, 0, 0.01, 0.11), 0x8a2a20),
    ...both([[0.02, 0.04], [0.32, -0.06], [0.3, -0.1], [0.02, -0.04]], 0, 0x1c2a4a),
    ...both([[0, -0.1], [0.06, -0.26], [0.02, -0.14]], 0, 0x1c2a4a, 0),
  ]), far: 0x1c2a4a, box: [0.3, 0.05, 0.15], near: 35, cull: 160, flex: { mode: 0, rate: 16, amp: 0.7 }, scale: [1.6, 2.0], day: true, dry: true },
  // little egret: white, long black legs, yellow feet, dark bill
  egret: { mode: 'way', geo: () => bake([
    P(sph(0.13, 7, 5, 0.85, 0.8, 1.6, 0, 0.62, -0.02), 0xf8f8f4),
    P(cyl(0.035, 0.03, 0.36, 0, 0.94, 0.27, 0.5), 0xf8f8f4),
    P(sph(0.055, 6, 4, 0.9, 0.9, 1.2, 0, 0.96, 0.31), 0xf8f8f4),
    P(cone(0.016, 0.16, 4, Math.PI / 2, 0, 0.95, 0.42), 0x2a2a2a),
    P(cyl(0.012, 0.01, 0.52, -0.05, 0.56, 0), 0x2a2a2a), P(cyl(0.012, 0.01, 0.52, 0.05, 0.56, 0), 0x2a2a2a),
    P(wing([[0, -0.16], [0.05, -0.36], [-0.05, -0.36]], 0.66), 0xf0f0ec),
  ]), far: 0xf4f4f0, box: [0.15, 0.5, 0.3], near: 40, cull: 90, flex: { mode: 0, rate: 0, amp: 0 }, scale: [0.95, 1.1], period: 22, move: 0.25, arc: 0, peck: 1 },
  // koi: body wave, tinted orange / white / gold / red
  koi: { mode: 'swim', geo: () => bake([
    P(sph(0.1, 7, 5, 0.75, 0.55, 2.2, 0, 0, 0), 0xffffff, (_x, _y, z) => Math.max(0, -z) * 3),
    P(wing([[0, -0.2], [0.1, -0.36], [-0.1, -0.36]], 0), 0xffffff, (_x, _y, z) => Math.max(0, -z) * 3),
    ...both([[0.05, 0.06], [0.12, 0.0], [0.05, 0.02]], -0.02, 0xffffff, 0.2),
    P(sph(0.03, 4, 3, 1.2, 0.5, 1, 0, 0.04, 0.05), 0xe8401c),
  ]), far: 0xf08a3a, box: [0.12, 0.06, 0.25], near: 24, cull: 50, flex: { mode: 1, rate: 5, amp: 0.05 },
    tints: [0xff6a1c, 0xfff8f0, 0xf6c24a, 0xe8401c, 0xffffff], scale: [0.8, 1.15] },
  // butterflies: four wing panels, tinted
  butterfly: { mode: 'flutter', geo: () => bake([
    P(sph(0.012, 4, 3, 1, 1, 5, 0, 0, 0), 0x2a2420),
    ...both([[0.01, 0.0], [0.07, 0.07], [0.11, 0.02], [0.08, -0.02]], 0, 0xffffff),
    ...both([[0.01, -0.01], [0.08, -0.03], [0.06, -0.08], [0.02, -0.05]], 0, 0xd8d0c0),
  ]), far: 0xf0d060, box: [0.1, 0.02, 0.06], near: 18, cull: 45, flex: { mode: 0, rate: 18, amp: 1.1 },
    tints: [0xfff3a0, 0xffffff, 0xf7b267, 0xa0d2ff, 0xf0a0c8], scale: [1.4, 1.9], day: true, dry: true, warm: true },
  // dragonflies: slim blue/red body, four clear wings buzzing
  dragonfly: { mode: 'way', geo: () => bake([
    P(sph(0.012, 4, 3, 1, 1, 9, 0, 0, -0.04), 0x2a6ab0), P(sph(0.02, 5, 3, 1, 1, 1, 0, 0, 0.07), 0x1a3a60),
    ...both([[0.01, 0.04], [0.11, 0.05], [0.1, 0.03]], 0.005, 0xd8eaf2),
    ...both([[0.01, 0.02], [0.1, 0.0], [0.09, -0.015]], 0.005, 0xd8eaf2),
  ]), far: 0x3a6aa0, box: [0.1, 0.02, 0.1], near: 16, cull: 40, flex: { mode: 0, rate: 70, amp: 0.4 },
    tints: [0xffffff, 0xffffff, 0xff8a6a], scale: [1.3, 1.6], period: 2.6, move: 0.3, arc: 0.15, day: true, dry: true, warm: true },
  // red squirrel with a bushy tail that sways
  squirrel: { mode: 'way', geo: () => bake([
    P(sph(0.07, 6, 4, 0.9, 0.85, 1.4, 0, 0.09, 0), 0x9a4a22), P(sph(0.045, 6, 4, 1, 1, 1.1, 0, 0.15, 0.1), 0x9a4a22),
    P(sph(0.02, 4, 2, 1, 1, 1, 0, 0.13, 0.15), 0xe8d0b0),
    P(cone(0.015, 0.04, 3, 0, -0.025, 0.2, 0.09), 0x7a3a1a), P(cone(0.015, 0.04, 3, 0, 0.025, 0.2, 0.09), 0x7a3a1a),
    P(sph(0.05, 6, 4, 0.8, 2.2, 0.8, 0, 0.2, -0.13), 0xb05a2a, (_x, y) => Math.max(0, y - 0.1) * 4),
  ]), far: 0x9a4a22, box: [0.07, 0.15, 0.15], near: 20, cull: 55, flex: { mode: 1, rate: 3, amp: 0.04 }, scale: [1, 1.2], period: 5, move: 0.3, arc: 0.12 },
  // pond tortoise: domed shell, slow
  tortoise: { mode: 'way', geo: () => bake([
    P(sph(0.18, 7, 4, 1, 0.55, 1.2, 0, 0.06, 0, ), 0x4a5a32), P(sph(0.17, 7, 2, 1.05, 0.15, 1.25, 0, 0.05, 0), 0x6a6a40),
    P(sph(0.05, 5, 3, 1, 0.9, 1.3, 0, 0.07, 0.25), 0x6a7a4a),
    ...[[-0.12, 0.14], [0.12, 0.14], [-0.12, -0.14], [0.12, -0.14]].map(([x, z]) => P(sph(0.04, 4, 2, 1, 0.8, 1, x, 0.03, z), 0x6a7a4a)),
  ]), far: 0x4a5a32, box: [0.2, 0.1, 0.25], near: 22, cull: 55, flex: { mode: 0, rate: 0, amp: 0 }, scale: [0.8, 1.2], period: 60, move: 0.7, arc: 0 },
  // sika deer: tan coat, white rump and spots read from a distance as a pale flank
  deer: { mode: 'way', geo: () => bake([
    P(sph(0.3, 8, 5, 0.85, 0.8, 1.45, 0, 0.8, 0), 0xc4824a), P(sph(0.22, 6, 4, 0.85, 0.5, 1.3, 0, 0.68, 0.02), 0xf2e4cc),
    P(cyl(0.1, 0.08, 0.44, 0, 1.24, 0.46, 0.45), 0xc4824a),
    P(sph(0.12, 6, 4, 0.85, 0.85, 1.45, 0, 1.28, 0.56), 0xc4824a), P(sph(0.045, 4, 3, 1, 1, 1, 0, 1.24, 0.73), 0x2a2020),
    P(cone(0.05, 0.16, 3, 0, -0.1, 1.42, 0.48), 0xa86a3a), P(cone(0.05, 0.16, 3, 0, 0.1, 1.42, 0.48), 0xa86a3a),
    P(sph(0.08, 5, 3, 1, 1, 0.6, 0, 0.86, -0.42), 0xfaf6ee),
    ...[[-0.14, 0.27], [0.14, 0.27], [-0.14, -0.27], [0.14, -0.27]].map(([x, z]) => P(cyl(0.05, 0.035, 0.66, x, 0.68, z), 0xa86a3a)),
  ]), far: 0xc4824a, box: [0.26, 0.7, 0.5], near: 40, cull: 110, flex: { mode: 0, rate: 0, amp: 0 }, scale: [0.85, 1.05], period: 18, move: 0.35, arc: 0, peck: 0.6 },
};
export const FAUNA_SPECIES = Object.keys(SPECS) as FaunaSpecies[];

// ---------------------------------------------------------------------------- shader motion
const timeU = { value: 0 };
function flexMaterial(sp: Spec) {
  // a little brighter than plain Lambert so the animals sit well beside the temple's cel-shaded figures
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, color: new THREE.Color(1.25, 1.25, 1.25) });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = timeU;
    sh.uniforms.uRate = { value: sp.flex.rate };
    sh.uniforms.uAmp = { value: sp.flex.amp };
    sh.uniforms.uMode = { value: sp.flex.mode };
    sh.vertexShader = 'attribute float aFlex;\nattribute float aAct;\nuniform float uTime, uRate, uAmp, uMode;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
      float fPh = dot(instanceMatrix[3].xz, vec2(1.37, 0.71));
#else
      float fPh = 0.0;
#endif
      float fK = aFlex * aAct * uAmp;
      if (uMode < 0.5) { float fa = sin(uTime * uRate + fPh) * fK; transformed.y += abs(transformed.x) * sin(fa); transformed.x *= cos(fa); }
      else { transformed.x += sin(uTime * uRate + fPh + transformed.z * 14.0) * fK; }`);
  };
  m.customProgramCacheKey = () => 'fauna-flex';
  return m;
}

// ---------------------------------------------------------------------------- the population
interface Animal {
  k: number; sp: FaunaSpecies; s: Spec;
  home: THREE.Vector3; r: number; ph: number; speed: number; scale: number;
  tint: THREE.Color | null;
  /** waypoints (walkers, perchers, waders, dragonflies) */
  pts: THREE.Vector3[];
  ground: boolean;
  /** pool size for koi in a rectangular pool */
  w: number; d: number;
  lod: 'near' | 'far' | 'hidden';
  dist: number;
  /** reaction to a nearby visitor, 0..1 (eases in fast, fades slowly), and the direction it moves */
  st: number; ax: number; az: number;
  /** the last pose worked out, whether there is one now, and whether it is shown changed by spirits.ts */
  at: THREE.Vector3; rot: THREE.Quaternion; live: boolean; away: boolean;
}

/** How each species reacts to a visitor within `r` metres: birds take off, small walkers and deer run, koi come closer. */
const REACT: Partial<Record<FaunaSpecies, { r: number; kind: 'fly' | 'run' | 'come'; far: number; up?: number }>> = {
  sparrow: { r: 3.5, kind: 'fly', far: 6, up: 4 },
  dove: { r: 4, kind: 'fly', far: 7, up: 5 },
  egret: { r: 6, kind: 'fly', far: 10, up: 6 },
  squirrel: { r: 4, kind: 'run', far: 5 },
  deer: { r: 8, kind: 'run', far: 6 },
  koi: { r: 5, kind: 'come', far: 1.2 },
};

function rng(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
const sstep = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const QMUL: Record<Quality, number> = { low: 0.65, medium: 1, high: 1.35 };
/** most triangles drawn in full detail in one frame; animals past it are drawn as silhouettes */
const NEAR_TRIS: Record<Quality, number> = { low: 3000, medium: 5000, high: 7000 };

export class Fauna {
  group = new THREE.Group();
  animals: Animal[] = [];
  /** one near-detail InstancedMesh per species, in FAUNA_SPECIES order */
  meshes: THREE.InstancedMesh[] = [];
  /** the shared far silhouette mesh */
  farMesh: THREE.InstancedMesh;
  private acts: THREE.InstancedBufferAttribute[] = [];
  private tris: number[] = [];
  private frustum = new THREE.Frustum();
  private pm = new THREE.Matrix4();
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler(0, 0, 0, 'YXZ');
  private v = new THREE.Vector3();
  private cp = new THREE.Vector3();
  private sc = new THREE.Vector3();
  private sphere = new THREE.Sphere();
  private col = new THREE.Color();
  private mul: number;
  /** the near-detail triangle budget per frame */
  budget: number;
  /** perches found on the roofs and in the trees */
  perches = { roofs: 0, trees: 0 };
  /** counts from the last update, for the HUD and tests */
  last = { near: 0, far: 0, culledDistance: 0, culledView: 0, resting: 0, ms: 0 };

  constructor(groups: FaunaGroup[], private env: FaunaEnv) {
    this.group.name = 'fauna';
    this.mul = QMUL[env.quality]; this.budget = NEAR_TRIS[env.quality];
    const R = rng(108);
    const perches = { roofs: this.roofPerches(), trees: this.treePerches() };
    this.perches = { roofs: perches.roofs.length, trees: perches.trees.length };
    const counts: Record<string, number> = {};
    for (const g of groups) {
      const s = SPECS[g.sp], k = FAUNA_SPECIES.indexOf(g.sp);
      for (let i = 0; i < g.n; i++) {
        const a: Animal = { k, sp: g.sp, s, home: new THREE.Vector3(), r: g.r ?? 3, ph: R(), speed: 0.8 + R() * 0.4, scale: s.scale[0] + R() * (s.scale[1] - s.scale[0]),
          tint: s.tints ? new THREE.Color(s.tints[i % s.tints.length]) : null, pts: [], ground: false, w: g.w ?? 0, d: g.d ?? 0, lod: 'hidden', dist: 0, st: 0, ax: 0, az: 1, at: new THREE.Vector3(), rot: new THREE.Quaternion(), live: false, away: false };
        const [cx, cz] = g.at ?? [0, 0];
        if (g.where === 'roofs' || g.where === 'trees') {
          // fall back to roofs when the trees are bare (winter) or a roof has no room left
          const pool = perches[g.where].length ? perches[g.where] : perches.roofs;
          if (!pool.length) continue;
          const p0 = pool[Math.floor(R() * pool.length)];
          const near = pool.filter((p) => p !== p0 && p.distanceTo(p0) < 14).sort((x, y) => x.distanceTo(p0) - y.distanceTo(p0));
          a.pts = [p0, ...near.slice(0, 2 + Math.floor(R() * 2))].map((p) => p.clone());
          a.home.copy(p0); a.r = 14;
        } else if (g.where === 'ground') {
          for (let j = 0; j < 4; j++) {
            const an = R() * Math.PI * 2, rr = Math.sqrt(R()) * a.r;
            const [x, z] = env.collide(cx + Math.cos(an) * rr, cz + Math.sin(an) * rr, 0.3);
            a.pts.push(new THREE.Vector3(x, 0, z));
          }
          a.ground = true; a.home.set(cx, env.groundY(cx, cz), cz);
          if (g.sp === 'butterfly') { const p = a.pts[0]; a.home.set(p.x, env.groundY(p.x, p.z) + 0.7, p.z); }
        } else if (g.where === 'shore') {
          const R0 = g.r ?? 10, wy = g.water ?? 0, base = R() * Math.PI * 2;
          for (let j = 0; j < 3; j++) {
            const an = base + (R() - 0.5) * (g.sp === 'tortoise' ? 0.5 : 0.9);
            // egrets wade in the shallows; tortoises keep to the bank, sometimes at the water's edge
            const rr = g.sp === 'egret' ? R0 * (0.8 + R() * 0.1) : R0 + 1.4 + R() * 0.8 - (j === 2 ? 1.2 : 0);
            const x = cx + Math.cos(an) * rr, z = cz + Math.sin(an) * rr;
            a.pts.push(new THREE.Vector3(x, g.sp === 'egret' ? wy - 0.12 : Math.max(env.groundY(x, z), wy - 0.05), z));
          }
          a.home.set(cx, wy, cz); a.r = R0 + 3;
        } else if (g.where === 'water') {
          // a small pool's water height is given above the ground it stands on
          const wy = (g.water ?? 0) + (g.w ? env.groundY(cx, cz) : 0), rect = !!g.w;
          // koi swim just under the surface, backs showing (the pools' water is not see-through)
          if (g.sp === 'koi') { a.home.set(cx, wy + 0.012, cz); a.r = Math.max(a.w, a.d) / 2; }
          else {
            for (let j = 0; j < 4; j++) {
              const x = rect ? cx + (R() - 0.5) * (a.w - 0.6) : cx + (R() - 0.5) * 1.4 * (g.r ?? 8), z = rect ? cz + (R() - 0.5) * (a.d - 0.6) : cz + (R() - 0.5) * 1.4 * (g.r ?? 8);
              a.pts.push(new THREE.Vector3(x, wy + 0.4 + R() * 0.5, z));
            }
            a.home.set(cx, wy, cz); a.r = rect ? Math.max(a.w, a.d) : g.r ?? 8;
          }
        } else if (g.where === 'sky') {
          a.home.set(cx + (R() - 0.5) * 80, (g.y ?? 22) + R() * 30, cz + (R() - 0.5) * 80);
          a.r = 25 + R() * (g.r ?? 60);
        }
        this.animals.push(a);
        counts[g.sp] = (counts[g.sp] ?? 0) + 1;
      }
    }
    // build the instanced meshes (capacity = population of that species)
    const farGeo = new THREE.OctahedronGeometry(1, 0);
    this.farMesh = new THREE.InstancedMesh(farGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), Math.max(1, this.animals.length));
    this.farMesh.setColorAt(0, new THREE.Color(1, 1, 1));
    for (const id of FAUNA_SPECIES) {
      const s = SPECS[id], n = Math.max(1, counts[id] ?? 0);
      const geo = s.geo();
      const act = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); act.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aAct', act);
      const mesh = new THREE.InstancedMesh(geo, flexMaterial(s), n);
      mesh.name = 'fauna-' + id; mesh.userData.fauna = id;
      if (s.tints) mesh.setColorAt(0, new THREE.Color(1, 1, 1)); // the tint buffer must exist before the shader compiles
      this.meshes.push(mesh); this.acts.push(act); this.tris.push(geo.attributes.position.count / 3);
    }
    this.farMesh.name = 'fauna-far';
    for (const m of [...this.meshes, this.farMesh]) {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false; // culled per animal below
      m.castShadow = false; m.receiveShadow = false;
      m.count = 0; m.visible = false;
      this.group.add(m);
    }
  }

  /** Perches on the temple roofs: the highest gently sloping roof tile in each 1.5 m cell. */
  private roofPerches() {
    const cells = new Map<string, THREE.Vector3>();
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), ca = new THREE.Vector3();
    const roofMats: THREE.Material[] = [M.roof, M.roofDark, M.roofGold];
    this.env.statics.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || !roofMats.includes(m.material as THREE.Material)) return;
      const p = m.geometry.attributes.position as THREE.BufferAttribute;
      if (m.geometry.index) return;
      for (let i = 0; i + 2 < p.count; i += 3) {
        a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
        const y = (a.y + b.y + c.y) / 3;
        if (y < 3.5) continue;
        n.subVectors(b, a).cross(ca.subVectors(c, a));
        const len = n.length();
        if (len < 1e-4 || Math.abs(n.y) / len < 0.8) continue;
        const x = (a.x + b.x + c.x) / 3, z = (a.z + b.z + c.z) / 3;
        const key = Math.floor(x / 1.5) + ',' + Math.floor(z / 1.5);
        const cur = cells.get(key);
        if (!cur || y > cur.y) cells.set(key, new THREE.Vector3(x, y, z));
      }
    });
    // only the topmost cells of each roof (ridges and upper slopes), never the eaves
    const pts = [...cells.values()];
    return pts.filter((p) => !pts.some((q) => q !== p && Math.abs(q.x - p.x) < 2.2 && Math.abs(q.z - p.z) < 2.2 && q.y > p.y + 0.9));
  }

  /** Perches in the specimen trees' crowns, found by dropping a ray onto their leaves. */
  private treePerches() {
    const leaves: THREE.Object3D[] = [];
    this.env.statics.traverse((o) => {
      const m = o as THREE.InstancedMesh;
      if (!m.isInstancedMesh || (m.material as THREE.Material).customProgramCacheKey?.() !== 'leafcards') return;
      m.computeBoundingSphere();
      if (m.boundingSphere && m.boundingSphere.radius < 120) leaves.push(m);
    });
    if (!leaves.length) return [];
    const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), out: THREE.Vector3[] = [];
    const R = rng(7);
    for (const [sp, x, z, s = 1] of this.env.trees) {
      const t = TREE_SPECIES[sp]; if (!t) continue;
      const y0 = this.env.groundY(x, z);
      for (let i = 0; i < 3; i++) {
        const an = R() * Math.PI * 2, rr = (0.15 + R() * 0.4) * t.rx * s;
        ray.set(new THREE.Vector3(x + Math.cos(an) * rr, y0 + 40, z + Math.sin(an) * rr), down);
        const hit = ray.intersectObjects(leaves, false)[0];
        if (hit && hit.point.y > y0 + 2) out.push(hit.point.clone().setY(hit.point.y - 0.05));
      }
    }
    return out;
  }

  /** Total animals, and how many of each species. */
  census() {
    const by: Record<string, number> = {};
    for (const a of this.animals) by[a.sp] = (by[a.sp] ?? 0) + 1;
    return { total: this.animals.length, species: by };
  }

  /** Budget figures: triangles drawn now, the worst case (every animal in full detail), draw calls now. */
  stats() {
    let tris = 0, worst = 0, calls = 0;
    this.meshes.forEach((m, k) => { tris += m.count * this.tris[k]; if (m.visible && m.count) calls++; worst += this.tris[k] * m.instanceMatrix.count; });
    const ft = this.farMesh.geometry.attributes.position.count / 3;
    tris += this.farMesh.count * ft;
    if (this.farMesh.visible && this.farMesh.count) calls++;
    const perSpecies = Object.fromEntries(FAUNA_SPECIES.map((id, k) => [id, Math.round(this.tris[k])]));
    return { tris: Math.round(tris), worstTris: Math.round(worst), budget: this.budget, calls, meshes: this.meshes.length + 1, perSpecies, ...this.last };
  }

  /** Where each animal is now and whether it is drawn in detail, as a silhouette, or not at all. */
  info() { return this.animals.map((a) => ({ sp: a.sp, lod: a.lod, d: +a.dist.toFixed(1), cull: +(a.s.cull * this.mul).toFixed(1), home: a.home.toArray().map((v) => +v.toFixed(2)) })); }

  /** Where animal i is at time t (pure: the same answer for the same t). */
  where(i: number, t: number) { this.pose(this.animals[i], t); return this.v.toArray().map((v) => +v.toFixed(3)); }

  private hidden(s: Spec, night: number, rain: number) {
    return (s.day && night > 0.6) || (s.dry && rain > 0.5) || (s.warm && this.env.season === 'winter');
  }

  /** Animals currently reacting to a visitor (for tests and the HUD). */
  reacting() { return this.animals.map((a, i) => ({ i, sp: a.sp, st: +a.st.toFixed(2) })).filter((x) => x.st > 0); }

  private lastT = NaN;

  /**
   * Shift a posed animal away from (or, for koi, towards) the nearest visitor. The path itself stays a pure
   * function of the shared clock, so every visitor sees the same animals; only the reaction is local.
   */
  private react(a: Animal, dt: number, visitors: readonly { x: number; z: number }[], act: number): number {
    const R = REACT[a.sp];
    if (!R) return act;
    const p = this.v;
    let best = Infinity, vx = 0, vz = 0;
    for (const v of visitors) { const d = Math.hypot(p.x - v.x, p.z - v.z); if (d < best) { best = d; vx = v.x; vz = v.z; } }
    if (best < R.r) {
      a.st = Math.min(1, a.st + dt * 4);
      const dx = p.x - vx, dz = p.z - vz, l = Math.hypot(dx, dz) || 1;
      a.ax = dx / l; a.az = dz / l;
    } else a.st = Math.max(0, a.st - dt * 0.25);
    if (a.st <= 0) return act;
    const k = sstep(a.st);
    if (R.kind === 'come') {
      // koi drift towards a visitor at the pool edge, but stay in the water
      const pull = Math.min(R.far, Math.max(0, best - 0.9)) * k;
      p.x -= a.ax * pull; p.z -= a.az * pull;
      this.q.setFromEuler(this.e.set(0, Math.atan2(-a.ax, -a.az), 0, 'YXZ'));
      return 1;
    }
    p.x += a.ax * R.far * k; p.z += a.az * R.far * k;
    if (R.kind === 'fly') {
      p.y += (R.up ?? 4) * k;
      this.q.setFromEuler(this.e.set(-0.35 * k, Math.atan2(a.ax, a.az), 0, 'YXZ'));
      return 1;
    }
    p.y = this.env.groundY(p.x, p.z);
    this.q.setFromEuler(this.e.set(0, Math.atan2(a.ax, a.az), 0, 'YXZ'));
    return a.st > 0.05 && a.st < 1 ? 0 : act;
  }

  /** Place this frame's animals. Only those in range and in view get any pose maths. */
  update(t: number, cam: THREE.Camera, night: number, rain: number, visitors: readonly { x: number; z: number }[] = []) {
    const t0 = performance.now();
    timeU.value = t;
    const dt = Number.isFinite(this.lastT) ? Math.min(0.25, Math.max(0, t - this.lastT)) : 0;
    this.lastT = t;
    cam.updateMatrixWorld();
    this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.pm);
    const cp = cam.getWorldPosition(this.cp);
    const L = this.last; L.near = L.far = L.culledDistance = L.culledView = L.resting = 0;
    const n = this.meshes.map(() => 0);
    let nf = 0, nearTris = 0;
    for (const a of this.animals) {
      const s = a.s;
      a.lod = 'hidden'; a.live = false;
      // 1. distance cull against the animal's whole range, before any pose maths
      const dh = Math.hypot(a.home.x - cp.x, a.home.z - cp.z);
      a.dist = dh;
      if (this.hidden(s, night, rain)) { a.st = 0; continue; }
      if (dh - a.r > s.cull * this.mul) { a.st = Math.max(0, a.st - dt * 0.25); L.culledDistance++; continue; }
      const act = a.away ? this.pose(a, t) : this.react(a, dt, visitors, this.pose(a, t)); if (a.away) a.st = 0;
      const p = this.v;
      a.dist = p.distanceTo(cp);
      if (a.dist > s.cull * this.mul) { L.culledDistance++; continue; }
      a.at.copy(p); a.rot.copy(this.q); a.live = true; if (a.away) continue; // shown as a spirit or a little human instead
      // 2. view cull
      this.sphere.center.copy(p); this.sphere.radius = Math.max(...s.box) * a.scale * 2;
      if (!this.frustum.intersectsSphere(this.sphere)) { L.culledView++; continue; }
      if (!act) L.resting++;
      // 3. LOD
      if (a.dist < s.near * this.mul && nearTris + this.tris[a.k] <= this.budget) {
        nearTris += this.tris[a.k];
        const i = n[a.k]++, m = this.meshes[a.k];
        this.m4.compose(p, this.q, this.sc.setScalar(a.scale));
        m.setMatrixAt(i, this.m4);
        this.acts[a.k].setX(i, act);
        if (a.tint) m.setColorAt(i, a.tint);
        a.lod = 'near'; L.near++;
      } else {
        const [bx, by, bz] = s.box;
        this.m4.compose(p.setY(p.y + by * a.scale), this.q, this.sc.set(bx * a.scale, by * a.scale, bz * a.scale));
        this.farMesh.setMatrixAt(nf, this.m4);
        this.farMesh.setColorAt(nf, a.tint ? this.col.setHex(s.far).lerp(a.tint, 0.6) : this.col.setHex(s.far));
        nf++;
        a.lod = 'far'; L.far++;
      }
    }
    this.meshes.forEach((m, k) => {
      m.count = n[k]; m.visible = n[k] > 0;
      if (n[k]) {
        m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n[k] * 16); m.instanceMatrix.needsUpdate = true;
        const ac = this.acts[k]; ac.clearUpdateRanges(); ac.addUpdateRange(0, n[k]); ac.needsUpdate = true;
        if (m.instanceColor) { m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n[k] * 3); m.instanceColor.needsUpdate = true; }
      }
    });
    const f = this.farMesh;
    f.count = nf; f.visible = nf > 0;
    if (nf) {
      f.instanceMatrix.clearUpdateRanges(); f.instanceMatrix.addUpdateRange(0, nf * 16); f.instanceMatrix.needsUpdate = true;
      f.instanceColor!.clearUpdateRanges(); f.instanceColor!.addUpdateRange(0, nf * 3); f.instanceColor!.needsUpdate = true;
    }
    L.ms = +(performance.now() - t0).toFixed(2);
  }

  /** Pose of one animal at time t: writes position to this.v and rotation to this.q; returns 1 while moving (wings / fins active). */
  private pose(a: Animal, t: number): number {
    const s = a.s, p = this.v;
    let yaw = 0, pitch = 0, roll = 0, act = 0;
    if (s.mode === 'fly') {
      const an = t * 0.12 * a.speed + a.ph * 20;
      p.set(a.home.x + Math.cos(an) * a.r, a.home.y + Math.sin(an * 3) * 2, a.home.z + Math.sin(an) * a.r);
      yaw = -an; roll = 0.35; pitch = -Math.cos(an * 3) * 0.25;
      act = Math.sin(t * 0.7 + a.ph * 9) > -0.3 ? 1 : 0.15; // flap, then glide
    } else if (s.mode === 'flutter') {
      const tt = t * 0.5 * a.speed + a.ph * 10, h = a.home;
      p.set(h.x + Math.sin(tt) * 3 + Math.sin(tt * 2.3) * 1.5, h.y + Math.sin(tt * 3) * 0.4, h.z + Math.cos(tt * 0.8) * 3);
      const dx = Math.cos(tt) * 3 + Math.cos(tt * 2.3) * 3.45, dz = -Math.sin(tt * 0.8) * 2.4;
      yaw = Math.atan2(dx, dz); act = 1;
    } else if (s.mode === 'swim') {
      const u = t * 0.25 * a.speed * (a.ph > 0.5 ? 1 : -1) + a.ph * 40;
      const hw = a.w / 2 - 0.55, hd = a.d / 2 - 0.7, wob = 0.75 + 0.25 * Math.sin(u * 2.3 + a.ph * 7);
      p.set(a.home.x + Math.cos(u) * hw * wob, a.home.y + Math.sin(t + a.ph * 5) * 0.03, a.home.z + Math.sin(u) * hd * wob);
      const dir = a.ph > 0.5 ? 1 : -1;
      yaw = Math.atan2(-Math.sin(u) * hw * dir, Math.cos(u) * hd * dir); act = 1;
    } else {
      // waypoints: rest at a point (pecking / grazing / looking about), then move to the next
      const m = a.pts.length, per = (s.period ?? 8) / a.speed, mv = s.move ?? 0.3;
      const c = t / per + a.ph * m, k = Math.floor(c), f = c - k;
      const i0 = ((k % m) + m) % m, i1 = (i0 + 1) % m, ip = (i0 + m - 1) % m;
      const A = a.pts[i0], B = a.pts[i1];
      const moving = f > 1 - mv;
      const u = moving ? sstep((f - (1 - mv)) / mv) : 0;
      p.lerpVectors(A, B, u);
      const span = Math.hypot(B.x - A.x, B.z - A.z);
      if (a.ground) p.y = this.env.groundY(p.x, p.z);
      // perching birds fly between perches in an arc; walkers hop or bound
      const arc = a.r >= 14 ? Math.max(1.2, span * 0.35) : (s.arc ?? 0) * (a.sp === 'squirrel' ? Math.abs(Math.sin(u * span * 6)) : 1);
      p.y += Math.sin(u * Math.PI) * arc;
      if (moving) { yaw = Math.atan2(B.x - A.x, B.z - A.z); act = a.r >= 14 || a.sp === 'dragonfly' ? 1 : 0; }
      else {
        const P0 = a.pts[ip];
        yaw = Math.atan2(A.x - P0.x, A.z - P0.z) + Math.sin(Math.floor(f * 5) * 2.1 + k) * 0.6; // looks about in small steps
        if (s.peck) pitch = s.peck * 0.5 * Math.pow(Math.max(0, Math.sin(t * (a.sp === 'deer' ? 0.6 : 5) + a.ph * 9)), a.sp === 'deer' ? 1 : 6);
        if (a.sp === 'dragonfly') { p.y += Math.sin(t * 3 + a.ph * 5) * 0.05; act = 1; }
      }
      if (a.sp === 'egret' && !moving) pitch = 0.6 * Math.pow(Math.max(0, Math.sin(t * 0.5 + a.ph * 9)), 24); // a quick strike at a fish
    }
    this.q.setFromEuler(this.e.set(pitch, yaw, roll, 'YXZ'));
    return act;
  }
}
