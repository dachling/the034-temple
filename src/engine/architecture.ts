import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Tex } from './textures';
import type { Collider, StructureDef } from './types';
import { heightAt } from './terrain';

// ---------------------------------------------------------------------------
// Materials (shared so static batching can merge them)
// ---------------------------------------------------------------------------
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
export const M = {
  red: std({ color: 0x9b2d20, roughness: 0.6 }),
  darkRed: std({ color: 0x6b1f16 }),
  wood: std({ map: Tex.wood(), color: 0xb07050 }),
  floor: std({ color: 0xb58a62, roughness: 0.55 }),
  stone: std({ map: Tex.stone(), color: 0xffffff, roughness: 0.95 }),
  stonePlain: std({ color: 0x9d988e, roughness: 0.95 }),
  plaster: std({ color: 0xeee6d4, roughness: 0.95 }),
  roof: std({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, color: 0x9aa0a8 }),
  roofDark: std({ color: 0x3a3f46, roughness: 0.7 }),
  green: std({ color: 0x2f7a63, roughness: 0.6 }),
  blue: std({ color: 0x2c5a8c, roughness: 0.6 }),
  gold: std({ color: 0xd8a640, metalness: 0.85, roughness: 0.32, emissive: 0x2a1a00 }),
  bronze: std({ color: 0x6d5434, metalness: 0.7, roughness: 0.45 }),
  lattice: std({ map: Tex.lattice(), roughness: 0.7 }),
  white: std({ color: 0xf5f1e8, roughness: 0.5 }),
  water: new THREE.MeshStandardMaterial({ color: 0x3f7f8a, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.86 }),
  gravel: std({ map: Tex.gravel(), roughness: 1 }),
  bark: std({ color: 0x4a3526, roughness: 1 }),
  rock: std({ color: 0x7c7a74, roughness: 1, flatShading: true }),
  paper: std({ color: 0xfff1d6, emissive: 0xffc46b, emissiveIntensity: 0.2 }),
  candle: std({ color: 0xf3ead8 }),
  flame: new THREE.MeshBasicMaterial({ color: 0xffc35a }),
  interiorLamp: new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffb860, emissiveIntensity: 1.4 }),
  /** golden glazed roof tiles (Main Buddha Hall only) */
  roofGold: std({ vertexColors: true, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide, color: 0xffffff }),
  /** gilding that stays warm without an environment map (statues, carved trim) */
  gilt: std({ color: 0xe6b450, metalness: 0.45, roughness: 0.35, emissive: 0x6a4208, emissiveIntensity: 0.55 }),
  /** carved lattice door leaves (隔扇) on the hall fronts: one leaf per texture repeat */
  doors: std({ map: Tex.doors(), roughness: 0.5 }),
  /** round tile-end caps (瓦当) along the eaves; vertex colour tints them grey or gold per roof */
  tileEnd: std({ map: Tex.tileEnds(), vertexColors: true, roughness: 0.6 }),
};

/** How a hall's interior is lit (KI-9): its own colour, strength, ambient fill and focal point. */
export interface InteriorLook {
  color: number;
  intensity: number;
  /** soft even fill (hemisphere light) so far corners are not dark */
  fill: number;
  range: number;
  /** world-space point the light leans towards (the statue or shrine); set by the world */
  focus?: THREE.Vector3;
}
const LOOKS: Record<string, Omit<InteriorLook, 'focus'>> = {
  default: { color: 0xffd6a0, intensity: 9, fill: 0.35, range: 16 },
  mahavira: { color: 0xffc36a, intensity: 13, fill: 0.55, range: 24 },
  library: { color: 0xffcf8a, intensity: 8, fill: 0.4, range: 16 },
  meditation: { color: 0xe6d2b0, intensity: 6, fill: 0.3, range: 16 },
  memorial: { color: 0xffb07a, intensity: 8, fill: 0.35, range: 16 },
};

export const swayUniform = { value: 0 };
/** Wind sway in the vertex shader: cost-free animation for foliage & bamboo. */
export function addSway(mat: THREE.Material, strength = 0.15) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = swayUniform;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
        #else
          vec3 ip = vec3(0.0);
        #endif
        float k = max(position.y, 0.0) * ${strength.toFixed(3)};
        transformed.x += sin(uTime * 1.3 + ip.x * 0.3 + ip.z * 0.2) * k * 0.6;
        transformed.z += cos(uTime * 1.1 + ip.z * 0.3) * k * 0.4;`);
  };
  return mat;
}

export interface Built {
  group: THREE.Group;
  colliders: Collider[];
  floors?: { x: number; z: number; hw: number; hd: number; rot: number; h: number }[];
  /** local-space interior volume (halls): camera stays inside it, interior light switches on */
  interior?: THREE.Box3;
  /** lighting for that interior; its focus is in local space until the world places it */
  interiorLook?: InteriorLook;
  update?: (t: number, dt: number, night: number) => void;
  api?: Record<string, (...a: any[]) => unknown>;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
/** Give a geometry one flat vertex colour (for parts that share a vertex-coloured material). */
function tinted(geo: THREE.BufferGeometry, hex: number) {
  const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}
const OFFERING = std({ vertexColors: true, roughness: 0.6 });
/**
 * Merge a live group's fixed meshes by material (children of g only, kept in g's space). Groups that have an
 * update or api are not folded into the world's static merge, so without this each small part costs a draw call
 * (twice, with shadows).
 */
function mergeByMaterial(g: THREE.Group, keep: Set<THREE.Object3D>) {
  g.updateMatrix();
  const buckets = new Map<THREE.Material, THREE.Mesh[]>();
  for (const o of g.children) {
    const m = o as THREE.Mesh;
    if (!m.isMesh || keep.has(m) || Array.isArray(m.material)) continue;
    const list = buckets.get(m.material) ?? []; list.push(m); buckets.set(m.material, list);
  }
  for (const [mat, parts] of buckets) {
    if (parts.length < 2) continue;
    const geos = parts.map((m) => { m.updateMatrix(); const ge = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); return ge.applyMatrix4(m.matrix); });
    const merged = mergeGeometries(geos, false);
    if (!merged) continue;
    parts.forEach((m) => m.removeFromParent());
    g.add(mesh(merged, mat));
  }
}
const box = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 12) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);

/** Curved East-Asian hip roof with up-turned corners. Ridge runs along X. */
export interface RoofOpts {
  /** hip ridges with a row of little guardian beasts, curled ridge-end ornaments (chiwen) */
  ornate?: boolean;
  /** centre-ridge jewel (flaming pearl) for the grandest hall */
  pearl?: boolean;
  mat?: THREE.Material;
  /** round tile-end caps (瓦当) along the front and back eaves, one at the end of every convex tile row */
  tileEnds?: 'lotus' | 'shou';
}

export function makeRoof(w: number, d: number, h: number, overhang = 1.6, upturn = 0.9, tint = 0x5b636d, opts: RoofOpts = {}) {
  const W = w / 2 + overhang, D = d / 2 + overhang;
  const sx = Math.max(8, Math.round(W * 3)), sz = Math.max(8, Math.round(D * 3));
  const geo = new THREE.PlaneGeometry(W * 2, D * 2, sx, sz);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const ridge = Math.max(0, W - D);
  const col = new Float32Array(pos.count * 3);
  const base = new THREE.Color(tint);
  const heightAtRoof = (ax: number, az: number) => {
    const mx = Math.max(0, ax - ridge) / (W - ridge), mz = az / D;
    const m = Math.min(1, Math.max(mx, mz));
    const corner = Math.pow(Math.min(ax / W, az / D), 3);
    return h * Math.pow(1 - m, 1.35) + upturn * Math.pow(m, 7) * (0.35 + 1.8 * corner);
  };
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const ax = Math.abs(x), az = Math.abs(z);
    const mx = Math.max(0, ax - ridge) / (W - ridge), mz = az / D;
    const m = Math.min(1, Math.max(mx, mz));
    const y = heightAtRoof(ax, az);
    pos.setY(i, y);
    const stripe = (mz >= mx ? Math.sin(x * 7) : Math.sin(z * 7)) > 0 ? 1 : 0.78;
    const edge = m > 0.97 ? 0.6 : 1;
    col[i * 3] = base.r * stripe * edge; col[i * 3 + 1] = base.g * stripe * edge; col[i * 3 + 2] = base.b * stripe * edge;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const g = new THREE.Group();
  const top = mesh(geo, opts.mat ?? M.roof);
  g.add(top);
  if (opts.ornate && ridge > 0.2) {
    // tall main ridge with a capping strip
    g.add(box(ridge * 2 + 0.4, 0.62, 0.42, M.roofDark, 0, h + 0.22, 0));
    g.add(box(ridge * 2 + 0.5, 0.1, 0.56, M.roofDark, 0, h + 0.56, 0));
    // chiwen: curled ridge-end ornaments facing each other along the ridge
    for (const s of [-1, 1]) {
      const c = mesh(chiwenGeo(), M.roofDark, s * (ridge + 0.15), h + 0.45, 0);
      c.scale.set(-s * 1.05, 1.05, 1); g.add(c);
    }
    if (opts.pearl) {
      g.add(mesh(new THREE.SphereGeometry(0.34, 14, 10), M.gold, 0, h + 1.02, 0));
      const flame = mesh(new THREE.ConeGeometry(0.2, 0.62, 8), M.gold, 0, h + 1.55, 0); g.add(flame);
      g.add(box(0.5, 0.3, 0.3, M.roofDark, 0, h + 0.72, 0));
    }
    // four hip ridges following the curve down to the up-turned corners, each with a row of little beasts
    const beast = beastGeo();
    for (const sxn of [-1, 1]) for (const szn of [-1, 1]) {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 10; k++) {
        const m = 0.04 + (k / 10) * 0.86;
        const ax = ridge + (W - ridge) * m, az = D * m;
        pts.push(new THREE.Vector3(sxn * ax, heightAtRoof(ax, az) + 0.17 + 0.6 * Math.pow(m, 6), szn * az));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      g.add(mesh(new THREE.TubeGeometry(curve, 10, 0.14, 4), M.roofDark));
      for (let k = 0; k < 4; k++) {
        const u = 0.93 - k * 0.08;
        const p = curve.getPointAt(u), tg = curve.getTangentAt(u);
        const b = mesh(beast, M.roofDark, p.x, p.y + 0.1, p.z);
        b.rotation.y = Math.atan2(tg.x, tg.z);
        if (k === 0) b.scale.setScalar(1.25);
        g.add(b);
      }
    }
  } else if (ridge > 0.2) {
    g.add(box(ridge * 2 + 0.6, 0.5, 0.5, M.roofDark, 0, h + 0.15, 0));
    for (const s of [-1, 1]) {
      const orn = mesh(new THREE.ConeGeometry(0.28, 1.1, 6), M.roofDark, s * (ridge + 0.3), h + 0.55, 0);
      orn.rotation.z = -s * 0.5;
      g.add(orn);
    }
  } else {
    g.add(mesh(new THREE.SphereGeometry(0.35, 10, 8), M.gold, 0, h + 0.2, 0));
  }
  if (opts.tileEnds) g.add(tileEndRow(W, D, heightAtRoof, opts.tileEnds, opts.mat === M.roofGold ? 0xf2c457 : 0xa3a9b0));
  return g;
}

/**
 * Tile-end caps (瓦当) along the front (+z) and back (-z) eaves of a roof, one at the end of every convex tile row
 * (the light stripes of makeRoof, centred where sin(7x) peaks). All caps of a roof are one merged mesh in the shared
 * M.tileEnd material, so every roof in the temple adds a single draw call between them after the static merge.
 */
function tileEndRow(W: number, D: number, yAt: (ax: number, az: number) => number, motif: 'lotus' | 'shou', tint: number) {
  const r = 0.17, base = new THREE.CircleGeometry(r, 8);
  const uv = base.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.5 + (motif === 'shou' ? 0.5 : 0));
  tinted(base, tint);
  const geos: THREE.BufferGeometry[] = [];
  const step = (2 * Math.PI) / 7, first = Math.PI / 14;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  for (const side of [1, -1]) {
    for (let x = first - Math.ceil((W - first) / step) * step; x < W - 0.35; x += step) {
      if (x < -W + 0.35) continue;
      // the eave dips slightly below the tile ends; caps lean out a little, like the real drip line
      m4.compose(new THREE.Vector3(x, yAt(Math.abs(x), D) - r * 0.55, side * (D + 0.02)), q.setFromEuler(e.set(side * 0.12, side > 0 ? 0 : Math.PI, 0)), one);
      geos.push(base.clone().applyMatrix4(m4));
    }
  }
  const m = mesh(mergeGeometries(geos)!, M.tileEnd);
  m.castShadow = false;
  m.userData.tileEnds = geos.length;
  return m;
}

// --- roof ornaments and dougong brackets (shared geometry, built once) ---------
let chiwenCache: THREE.BufferGeometry | null = null;
/** Ridge-end ornament: a curled, fish-tailed guardian biting the ridge (+x faces the ridge). */
function chiwenGeo() {
  if (chiwenCache) return chiwenCache;
  const s = new THREE.Shape();
  const P: [number, number][] = [[-0.35, 0], [0.55, 0], [0.62, 0.22], [0.32, 0.34], [0.56, 0.5], [0.36, 0.74], [0.2, 0.98], [0.36, 1.2], [0.18, 1.44], [-0.18, 1.42], [-0.44, 1.12], [-0.42, 0.62]];
  s.moveTo(...P[0]); for (const p of P.slice(1)) s.lineTo(...p); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: false });
  g.translate(0, 0, -0.13);
  return (chiwenCache = g);
}
let beastCache: THREE.BufferGeometry | null = null;
/** One of the little guardian beasts that sit in a row on each hip ridge (faces +z). */
function beastGeo() {
  if (beastCache) return beastCache;
  const body = new THREE.BoxGeometry(0.15, 0.17, 0.24); body.translate(0, 0.085, 0);
  const head = new THREE.BoxGeometry(0.13, 0.12, 0.14); head.translate(0, 0.22, 0.08);
  return (beastCache = mergeGeometries([body, head])!);
}

const ddgCache = new Map<boolean, { arms: THREE.BufferGeometry; blocks: THREE.BufferGeometry }>();
/**
 * One dougong (interlocking bracket set) in local space: x along the wall, z outward, base at y = 0.
 * The full set has two tiers of arms, a slanting cantilever arm and a block on every bearing point;
 * the simple set (for the smaller halls) keeps just the silhouette.
 */
function dougongCluster(full: boolean) {
  const hit = ddgCache.get(full); if (hit) return hit;
  const b = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0) => {
    const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); return g;
  };
  const arms = [b(1.0, 0.15, 0.15, 0, 0.29, 0), b(0.13, 0.13, 1.25, 0, 0.5, 0.5, -0.32)];
  const blocks = [b(0.36, 0.22, 0.36, 0, 0.11, 0), b(0.15, 0.15, 0.95, 0, 0.29, 0.3)];
  if (full) {
    arms.push(b(1.5, 0.15, 0.15, 0, 0.58, 0), b(0.95, 0.14, 0.14, 0, 0.58, 0.66));
    blocks.push(b(0.2, 0.13, 0.2, -0.42, 0.43, 0), b(0.2, 0.13, 0.2, 0.42, 0.43, 0));
    blocks.push(b(0.2, 0.13, 0.2, 0, 0.43, 0.68));
  }
  const out = { arms: mergeGeometries(arms)!, blocks: mergeGeometries(blocks)! };
  ddgCache.set(full, out);
  return out;
}

/**
 * A ring of dougong brackets around a rectangle (half-extents hw, hd, centred at z = cz), base at height y.
 * All brackets are merged into two meshes (arms and blocks), so a whole ring costs two draw calls before the
 * world's static merge folds them into the shared painted materials.
 */
export function dougongRing(hw: number, hd: number, y: number, cz = 0, spacing = 1.8, full = false) {
  const { arms, blocks } = dougongCluster(full);
  const A: THREE.BufferGeometry[] = [], B: THREE.BufferGeometry[] = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const place = (x: number, z: number, rot: number) => {
    m4.compose(new THREE.Vector3(x, y, z + cz), q.setFromAxisAngle(up, rot), one);
    A.push(arms.clone().applyMatrix4(m4)); B.push(blocks.clone().applyMatrix4(m4));
  };
  // sides: front (+z), back (-z), right (+x), left (-x); local +z of a bracket points outwards
  for (const [len, off, rot, alongX] of [[hw, hd, 0, true], [hw, -hd, Math.PI, true], [hd, hw, Math.PI / 2, false], [hd, -hw, -Math.PI / 2, false]] as const) {
    const n = Math.max(2, Math.round((len * 2) / spacing));
    for (let i = 1; i < n; i++) {
      const t = -len + (2 * len * i) / n;
      if (alongX) place(t, off, rot); else place(off, t, rot);
    }
  }
  // corner brackets point diagonally outwards
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) place(sx * hw, sz * hd, Math.atan2(sx, sz));
  const g = new THREE.Group();
  g.add(mesh(mergeGeometries(A)!, M.green), mesh(mergeGeometries(B)!, M.blue));
  g.userData.dougong = A.length;
  return g;
}

/** Polygonal (hex/oct) pavilion roof with up-turned corners. */
export function makePolyRoof(r: number, h: number, sides: number, upturn = 0.6) {
  const geo = new THREE.CylinderGeometry(0.15, r, h, sides, 4, true);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = (y + h / 2) / h; // 0 bottom .. 1 top
    const x = pos.getX(i), z = pos.getZ(i);
    const rr = Math.hypot(x, z);
    const curve = Math.pow(1 - t, 2) * 0.35 * r;
    const s = rr > 0 ? (rr - curve * (1 - t)) / rr : 1;
    pos.setX(i, x * s); pos.setZ(i, z * s);
    if (t === 0) pos.setY(i, y + upturn);
  }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  const m = mesh(geo, new THREE.MeshStandardMaterial({ color: 0x4b525b, roughness: 0.75, side: THREE.DoubleSide }));
  g.add(m);
  g.add(mesh(new THREE.SphereGeometry(0.28, 10, 8), M.gold, 0, h / 2 + 0.2, 0));
  return g;
}

function steps(w: number, h: number, n: number, depth: number, z: number) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const sh = h * (i + 1) / n;
    g.add(box(w, sh, depth / n, M.stone, 0, sh / 2, z + depth - (i + 0.5) * depth / n));
  }
  return g;
}

function plaque(text: string, w: number, h: number, vertical = false) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: Tex.plaque(text, vertical), roughness: 0.6 }));
  return m;
}

/** A row of n carved lattice door leaves (隔扇) as one thin slab: the texture repeats once per leaf. */
function doorLeaves(n: number, w: number, h: number, x: number, y: number, z: number) {
  const geo = new THREE.BoxGeometry(w, h, 0.1);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n);
  return mesh(geo, M.doors, x, y, z);
}

function bracketBand(w: number, d: number, y: number) {
  // painted beam band (dancheong-style colour band) under the eaves
  const g = new THREE.Group();
  g.add(box(w + 0.6, 0.35, d + 0.6, M.green, 0, y, 0));
  g.add(box(w + 0.8, 0.2, d + 0.8, M.blue, 0, y + 0.27, 0));
  g.add(box(w + 1.0, 0.18, d + 1.0, M.red, 0, y + 0.45, 0));
  return g;
}

// ---------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------
type P = Record<string, any>;

function hall(p: P): Built {
  const w = p.w ?? 18, d = p.d ?? 12, h = p.h ?? 5, base = p.base ?? 0.6;
  const g = new THREE.Group();
  const colliders: Collider[] = [];
  g.add(box(w + 4, base, d + 4, M.stone, 0, base / 2, 0));
  g.add(steps(Math.min(8, w * 0.45), base, 3, 1.6, d / 2 + 2));
  const y0 = base;
  // columns
  const bays = Math.max(3, Math.round(w / 4));
  for (let i = 0; i <= bays; i++) {
    const x = -w / 2 + (w * i) / bays;
    for (const z of [-d / 2, d / 2 + 1.2]) {
      // no column in front of the doorway: it would hide the name plaque
      if (z > 0 && Math.abs(x) < 0.5) continue;
      g.add(cyl(0.3, 0.34, h, M.red, x, y0 + h / 2, z, 10));
      g.add(cyl(0.45, 0.45, 0.25, M.stonePlain, x, y0 + 0.12, z, 10));
    }
  }
  // walls: back, sides; front lattice except central bay (open door)
  g.add(box(w, h, 0.3, M.plaster, 0, y0 + h / 2, -d / 2));
  g.add(box(0.3, h, d, M.plaster, -w / 2, y0 + h / 2, 0));
  g.add(box(0.3, h, d, M.plaster, w / 2, y0 + h / 2, 0));
  const bw = w / bays;
  const mid = Math.floor(bays / 2);
  // carved lattice doors (隔扇门): every side bay is a row of four closed leaves; the doorway's leaves stand folded
  // open against the jambs (hall front only; the monks' quarters keep plain lattice)
  const carved = p.doors !== false;
  let leaves = 0;
  for (let i = 0; i < bays; i++) {
    if (i === mid || (bays % 2 === 0 && i === mid - 1)) continue;
    const x = -w / 2 + bw * (i + 0.5);
    if (carved) { g.add(doorLeaves(4, bw - 0.25, h - 0.3, x, y0 + (h - 0.3) / 2, d / 2)); leaves += 4; continue; }
    const panel = mesh(new THREE.BoxGeometry(bw - 0.25, h - 0.3, 0.12), M.lattice, x, y0 + (h - 0.3) / 2, d / 2);
    g.add(panel);
  }
  if (carved) {
    const doorHalf = bays % 2 === 0 ? bw : bw / 2, leafW = (bw - 0.25) / 4;
    for (const s of [-1, 1]) {
      const open = doorLeaves(2, leafW * 2, h - 0.3, s * (doorHalf - 0.16), y0 + (h - 0.3) / 2, d / 2 - 0.1 - leafW);
      open.rotation.y = Math.PI / 2; g.add(open); leaves += 2;
    }
  }
  // interior floor (wood) & ceiling
  g.add(box(w - 0.4, 0.06, d - 0.4, M.floor, 0, y0 + 0.03, 0));
  g.add(box(w, 0.2, d + 1.4, M.darkRed, 0, y0 + h + 0.05, 0.6));
  g.add(bracketBand(w, d + 1.2, y0 + h + 0.3));
  // dougong brackets carry the eaves (off for plain buildings such as the monks' quarters)
  const grand = !!p.grand;
  if (p.dougong !== false) g.add(dougongRing(w / 2 + 0.55, (d + 1.2) / 2 + 0.55, y0 + h + 0.05, 0, grand ? 1.75 : 1.9, grand));
  const roofY = y0 + h + 0.8;
  const gold = p.roofTint === 'gold';
  const ropts: RoofOpts = { ornate: p.ornate ?? true, pearl: grand, mat: gold ? M.roofGold : undefined, tileEnds: p.tileEnds ?? 'lotus' };
  if (leaves) g.userData.doors = leaves;
  const tint = gold ? 0xe0a83e : undefined;
  const roof = makeRoof(w + 0.6, d + 1.8, p.roofH ?? 3.6, p.overhang ?? 2.0, 1.0, tint, { ...ropts, pearl: false });
  roof.position.set(0, roofY, 0.6);
  g.add(roof);
  if (p.double) {
    const r2 = makeRoof(w * 0.72, d * 0.7, 2.8, 1.4, 0.8, tint, ropts);
    const lift = p.lift ?? 2.4;
    g.add(box(w * 0.72, lift, d * 0.7, M.red, 0, roofY + 1.3 + lift / 2 - 0.6, 0.6));
    if (grand) {
      // the upper storey gets its own bracket ring and a row of lattice windows
      g.add(dougongRing(w * 0.36 + 0.12, d * 0.35 + 0.12, roofY + lift - 0.05, 0.6, 1.7, false));
      for (const s of [-1, 1]) g.add(box(w * 0.6, lift * 0.5, 0.06, M.lattice, 0, roofY + 0.7 + lift * 0.45, 0.6 + s * (d * 0.35 + 0.02)));
    }
    r2.position.set(0, roofY + 1.3 + lift - 0.4, 0.6);
    g.add(r2);
  }
  if (p.plaque) {
    const pl = plaque(p.plaque, Math.min(4.4, 1 + p.plaque.length * 0.8), 1.3);
    pl.position.set(0, y0 + h - 0.6, d / 2 + 1.4);
    g.add(pl);
  }
  if (p.interior === 'library') {
    // scripture shelves with scroll ends along the back and side walls
    for (const [x, z, rw, rot] of [[0, -d / 2 + 0.6, w * 0.8, 0], [-w / 2 + 0.6, 0, d * 0.6, Math.PI / 2], [w / 2 - 0.6, 0, d * 0.6, Math.PI / 2]] as const) {
      const shelf = new THREE.Group();
      shelf.add(box(rw, h * 0.75, 0.7, M.wood, 0, y0 + h * 0.375, 0));
      for (let r = 0; r < 4; r++) for (let k = 0; k < Math.floor(rw / 0.35); k++) {
        const sc = cyl(0.11, 0.11, 0.6, k % 3 ? M.paper : M.gold, -rw / 2 + 0.25 + k * 0.35, y0 + 0.5 + r * h * 0.17, 0.12, 8);
        sc.rotation.x = Math.PI / 2; shelf.add(sc);
      }
      shelf.position.set(x, 0, z); shelf.rotation.y = rot; g.add(shelf);
    }
    // the reading table stands to one side, so the middle of the floor is free for the sweeping monk
    g.add(box(1.2, 0.08, 3, M.wood, -4.3, y0 + 0.75, 0.9));
    for (const z of [-1, 0, 1]) g.add(box(0.12, 0.7, 0.12, M.wood, -4.3, y0 + 0.35, 0.9 + z * 1.3));
  }
  if (p.interior === 'meditation') {
    const cushion = new THREE.CylinderGeometry(0.42, 0.45, 0.22, 14);
    const mat = std({ color: 0x5b3b2c, roughness: 0.95 });
    for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) g.add(mesh(cushion, mat, -w / 2 + 2 + k * ((w - 4) / 4), y0 + 0.11, -d / 2 + 2.2 + r * 2.2));
    g.add(box(w - 1, 0.3, 1.2, M.wood, 0, y0 + 0.15, -d / 2 + 0.8));
  }
  if (p.interior === 'memorial') {
    // tiered stand of remembrance tablets along the back wall
    for (let tier = 0; tier < 4; tier++) {
      g.add(box(w * 0.8, 0.35, 0.6, M.darkRed, 0, y0 + 0.2 + tier * 0.6, -d / 2 + 0.6 + tier * 0.05));
      for (let k = 0; k < Math.floor(w * 0.8 / 0.45); k++) g.add(box(0.28, 0.5, 0.06, k % 4 ? M.gold : M.white, -w * 0.4 + 0.25 + k * 0.45, y0 + 0.62 + tier * 0.6, -d / 2 + 0.6 + tier * 0.05));
    }
  }
  if (p.interior === 'mahavira') mahaviraInterior(g, colliders, w, d, h, y0);
  if (p.balustrade) balustrade(g, colliders, w + 4, d + 4, base, Math.min(8, w * 0.45));
  // warm hanging lanterns inside instead of point lights (cheap on phones)
  for (const lx of [-w / 4, w / 4]) {
    g.add(cyl(0.01, 0.01, 0.8, M.bark, lx, y0 + h - 0.4, 0, 3));
    g.add(mesh(new THREE.SphereGeometry(0.35, 10, 8), M.interiorLamp, lx, y0 + h - 1.0, 0));
  }
  const look: InteriorLook = { ...(LOOKS[p.interior as string] ?? LOOKS.default), ...(p.look ?? {}) };
  const f = (p.focus as [number, number, number] | undefined) ?? [0, y0 + h * 0.55, -d / 2 + 2.5];
  look.focus = new THREE.Vector3(...f);
  // colliders (local): back & side walls, front panels left/right of door
  colliders.push({ x: 0, z: -d / 2, hw: w / 2, hd: 0.4 });
  colliders.push({ x: -w / 2, z: 0, hw: 0.4, hd: d / 2 });
  colliders.push({ x: w / 2, z: 0, hw: 0.4, hd: d / 2 });
  const door = bays % 2 === 0 ? bw : bw / 2;
  const sideW = (w / 2 - door) / 2;
  colliders.push({ x: -(door + sideW), z: d / 2, hw: sideW, hd: 0.3 });
  colliders.push({ x: door + sideW, z: d / 2, hw: sideW, hd: 0.3 });
  return {
    group: g, colliders, floors: [{ x: 0, z: 0.5, hw: (w + 4) / 2, hd: (d + 4) / 2 + 0.3, rot: 0, h: base }],
    interior: new THREE.Box3(new THREE.Vector3(-w / 2 + 0.3, base, -d / 2 + 0.3), new THREE.Vector3(w / 2 - 0.3, base + h, d / 2 - 0.1)),
    interiorLook: look,
  };
}

/**
 * Interior of the Main Buddha Hall: painted coffered ceiling with a stepped octagonal caisson over the
 * central Buddha, "thousand Buddhas" murals on the side walls, gold-banded inner columns, hanging
 * cylindrical banners and palace lanterns. The Buddhas, dais and offering table are separate structures.
 */
function mahaviraInterior(g: THREE.Group, colliders: Collider[], w: number, d: number, h: number, y0: number) {
  const top = y0 + h;
  // coffered ceiling: painted panel plus a grid of green beams
  const ct = Tex.coffers().clone(); ct.needsUpdate = true; ct.repeat.set(Math.round(w / 1.6), Math.round(d / 1.6));
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, d - 0.4), new THREE.MeshStandardMaterial({ map: ct, roughness: 0.8 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, top - 0.06, 0); g.add(ceil);
  for (let i = 0; i <= Math.round(w / 1.6); i++) g.add(box(0.12, 0.14, d - 0.4, M.green, -w / 2 + 0.2 + i * ((w - 0.4) / Math.round(w / 1.6)), top - 0.13, 0));
  for (let i = 0; i <= Math.round(d / 1.6); i++) g.add(box(w - 0.4, 0.14, 0.12, M.green, 0, top - 0.13, -d / 2 + 0.2 + i * ((d - 0.4) / Math.round(d / 1.6))));
  // caisson: stepped octagonal rims over the central Buddha
  const cz = -d / 2 + 4.8;
  for (const [r, dy, mat] of [[2.6, 0.09, M.green], [2.15, 0.22, M.gilt], [1.7, 0.35, M.red]] as const) {
    const tier = mesh(new THREE.CylinderGeometry(r, r, 0.14, 8), mat, 0, top - dy, cz); tier.rotation.y = Math.PI / 8; g.add(tier);
  }
  const disc = mesh(new THREE.CircleGeometry(1.5, 8), new THREE.MeshStandardMaterial({ map: Tex.coffers(), color: 0xffe3a0, roughness: 0.6 }), 0, top - 0.425, cz);
  disc.rotation.x = Math.PI / 2; disc.rotation.z = Math.PI / 8; g.add(disc);
  g.add(mesh(new THREE.SphereGeometry(0.24, 12, 8), M.gilt, 0, top - 0.62, cz));
  // murals on the side walls
  const mural = new THREE.MeshStandardMaterial({ map: Tex.mural(), roughness: 0.9 });
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(d - 2.4, h * 0.5), mural);
    m.rotation.y = -s * Math.PI / 2; m.position.set(s * (w / 2 - 0.17), y0 + h * 0.48, -0.4); g.add(m);
    g.add(box(0.06, 0.12, d - 2.2, M.gilt, s * (w / 2 - 0.18), y0 + h * 0.73 + 0.06, -0.4));
    g.add(box(0.06, 0.12, d - 2.2, M.gilt, s * (w / 2 - 0.18), y0 + h * 0.23 - 0.06, -0.4));
  }
  // inner columns with gold bands
  for (const sx of [-1, 1]) for (const z of [-1.6, 3.4]) {
    const x = sx * (w / 2 - 3.8);
    g.add(cyl(0.32, 0.36, h, M.red, x, y0 + h / 2, z, 12));
    for (const by of [0.5, h - 0.8]) g.add(cyl(0.37, 0.37, 0.16, M.gilt, x, y0 + by, z, 12));
    g.add(cyl(0.48, 0.48, 0.22, M.stonePlain, x, y0 + 0.11, z, 12));
    colliders.push({ x, z, r: 0.5 });
  }
  // hanging cylindrical banners (layered silk drums) and hexagonal palace lanterns
  const silkA = std({ color: 0xc23a2a, roughness: 0.9, side: THREE.DoubleSide }), silkB = std({ color: 0xe6b84a, roughness: 0.9, side: THREE.DoubleSide });
  for (const [x, z] of [[-(w / 2 - 3.8), 0.9], [w / 2 - 3.8, 0.9], [-(w / 2 - 4.6), -d / 2 + 1.6], [w / 2 - 4.6, -d / 2 + 1.6]] as const) {
    g.add(cyl(0.02, 0.02, 0.6, M.bark, x, top - 0.3, z, 3));
    g.add(cyl(0.42, 0.42, 0.14, M.gilt, x, top - 0.65, z, 10));
    for (let k = 0; k < 3; k++) g.add(mesh(new THREE.CylinderGeometry(0.36 - k * 0.02, 0.4 - k * 0.02, 0.9, 10, 1, true), k % 2 ? silkB : silkA, x, top - 1.2 - k * 0.85, z));
    g.add(cyl(0.3, 0.3, 0.1, M.gilt, x, top - 3.75, z, 10));
  }
  for (const x of [-2.8, 2.8]) {
    g.add(cyl(0.02, 0.02, 1.0, M.bark, x, top - 0.5, 1.6, 3));
    g.add(cyl(0.5, 0.5, 0.12, M.darkRed, x, top - 1.05, 1.6, 6));
    g.add(cyl(0.42, 0.42, 0.75, M.interiorLamp, x, top - 1.5, 1.6, 6));
    g.add(cyl(0.5, 0.5, 0.12, M.darkRed, x, top - 1.93, 1.6, 6));
    g.add(cyl(0.05, 0.05, 0.4, M.red, x, top - 2.2, 1.6, 4));
  }
}

/** White-stone balustrade round the hall terrace, open at the front steps. */
function balustrade(g: THREE.Group, colliders: Collider[], W: number, D: number, base: number, stair: number) {
  const hw = W / 2 - 0.15, hd = D / 2 - 0.15, gap = stair / 2 + 0.4;
  const runs: [number, number, number, number][] = [ // x0, z0, x1, z1
    [-hw, -hd, hw, -hd], [-hw, -hd, -hw, hd], [hw, -hd, hw, hd], [-hw, hd, -gap, hd], [gap, hd, hw, hd],
  ];
  for (const [x0, z0, x1, z1] of runs) {
    const len = Math.hypot(x1 - x0, z1 - z0), along = x0 === x1 ? 'z' : 'x';
    const n = Math.max(1, Math.round(len / 1.4));
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const rail = (y: number, t: number, hh: number) => along === 'x' ? box(len, hh, t, M.white, cx, base + y, cz) : box(t, hh, len, M.white, cx, base + y, cz);
    g.add(rail(0.78, 0.16, 0.12), rail(0.14, 0.2, 0.2));
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      g.add(box(0.2, 0.9, 0.2, M.white, x, base + 0.45, z));
      g.add(mesh(new THREE.ConeGeometry(0.13, 0.22, 4), M.white, x, base + 1.0, z));
    }
    colliders.push(along === 'x' ? { x: cx, z: cz, hw: len / 2, hd: 0.2 } : { x: cx, z: cz, hw: 0.2, hd: len / 2 });
  }
}

function gate(p: P): Built {
  const w = p.w ?? 10, h = p.h ?? 6;
  const g = new THREE.Group();
  for (const x of [-w / 2, -w / 6, w / 6, w / 2]) {
    g.add(cyl(0.35, 0.38, h, M.red, x, h / 2, 0, 10));
    g.add(box(0.9, 0.5, 0.9, M.stonePlain, x, 0.25, 0));
  }
  g.add(box(w + 1, 0.5, 0.6, M.red, 0, h - 0.5, 0));
  g.add(bracketBand(w, 1.4, h));
  const roof = makeRoof(w + 1, 2, 2.0, 1.6, 0.8, undefined, { tileEnds: 'shou' });
  roof.position.y = h + 0.6;
  g.add(roof);
  if (p.plaque) {
    const pl = plaque(p.plaque, 4.2, 1.3);
    pl.position.set(0, h - 1.4, 0.45);
    g.add(pl);
    const back = pl.clone(); back.rotation.y = Math.PI; back.position.z = -0.45; g.add(back);
  }
  const colliders: Collider[] = [-w / 2, -w / 6, w / 6, w / 2].map((x) => ({ x, z: 0, r: 0.5 }));
  return { group: g, colliders };
}

function pagoda(p: P): Built {
  const tiers = p.tiers ?? 7;
  const g = new THREE.Group();
  g.add(cyl(5.2, 5.6, 0.6, M.stone, 0, 0.3, 0, 8));
  g.add(cyl(3.6, 3.8, 1.0, M.stonePlain, 0, 1.1, 0, 8));
  let y = 1.6, r = 2.6;
  const bodyMat = std({ color: 0xbdb6a8, roughness: 0.9 });
  for (let i = 0; i < tiers; i++) {
    const th = i === 0 ? 2.6 : 1.5;
    g.add(cyl(r * 0.92, r, th, bodyMat, 0, y + th / 2, 0, 8));
    // little niche doors on 4 sides
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 8;
      const door = box(0.5, th * 0.5, 0.05, M.darkRed, Math.sin(a) * r * 0.93, y + th * 0.45, Math.cos(a) * r * 0.93);
      door.rotation.y = a;
      g.add(door);
    }
    y += th;
    const roof = makePolyRoof(r + 1.5, 1.0, 8, 0.35);
    roof.position.y = y + 0.4;
    roof.rotation.y = Math.PI / 8;
    g.add(roof);
    y += 0.8;
    r *= 0.86;
  }
  // spire with rings
  g.add(cyl(0.12, 0.12, 4, M.bronze, 0, y + 2, 0, 8));
  for (let i = 0; i < 7; i++) g.add(mesh(new THREE.TorusGeometry(0.45 - i * 0.04, 0.07, 6, 14), M.bronze, 0, y + 0.5 + i * 0.45, 0).rotateX(Math.PI / 2));
  g.add(mesh(new THREE.SphereGeometry(0.3, 10, 8), M.gold, 0, y + 4.2, 0));
  return { group: g, colliders: [{ x: 0, z: 0, r: 5.4 }] };
}

function bellTower(p: P): Built {
  const g = new THREE.Group();
  const s = 3.4, h = 5.5;
  g.add(box(s * 2 + 2, 0.8, s * 2 + 2, M.stone, 0, 0.4, 0));
  for (const x of [-s, s]) for (const z of [-s, s]) g.add(cyl(0.3, 0.33, h, M.red, x, 0.8 + h / 2, z, 10));
  g.add(bracketBand(s * 2, s * 2, h + 0.8));
  const roof = makeRoof(s * 2, s * 2, 2.6, 1.8, 1.0);
  roof.position.y = h + 1.4;
  g.add(roof);
  // bell (lathe profile)
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    pts.push(new THREE.Vector2(0.9 + 0.35 * Math.pow(t, 3) - 0.2 * Math.sin(t * Math.PI) * 0.3, -t * 2.4));
  }
  pts.unshift(new THREE.Vector2(0.001, 0.25), new THREE.Vector2(0.75, 0.1));
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, h + 0.5, 0);
  const bell = mesh(new THREE.LatheGeometry(pts, 28), M.bronze, 0, -0.3, 0);
  bellPivot.add(bell);
  bellPivot.add(cyl(0.06, 0.06, 0.4, M.bronze, 0, 0, 0, 6));
  bellPivot.userData.dynamic = true;
  g.add(bellPivot);
  // striker log on ropes
  const logPivot = new THREE.Group();
  logPivot.position.set(-0.2, h + 0.4, 0);
  const log = cyl(0.22, 0.22, 2.6, M.wood, 0, -2.0, 0, 10);
  log.rotation.z = Math.PI / 2; log.position.set(-2.4, -2.0, 0);
  logPivot.add(log);
  for (const x of [-3.2, -1.6]) logPivot.add(cyl(0.02, 0.02, 2.0, M.bark, x, -1.0, 0, 4));
  logPivot.userData.dynamic = true;
  g.add(logPivot);
  let swing = 0, strike = 0;
  return {
    group: g,
    colliders: [{ x: 0, z: 0, r: 1.4 }, ...[-s, s].flatMap((x) => [-s, s].map((z) => ({ x, z, r: 0.45 })))],
    floors: [{ x: 0, z: 0, hw: s + 1, hd: s + 1, rot: 0, h: 0.8 }],
    update: (_t, dt) => {
      strike = Math.max(0, strike - dt * 1.6);
      logPivot.rotation.z = -Math.sin(Math.min(1, strike) * Math.PI) * 0.45;
      swing *= Math.pow(0.35, dt);
      bellPivot.rotation.z = Math.sin(_t * 5) * swing * 0.05;
    },
    api: { ring: () => { strike = 1; setTimeout(() => (swing = 1), 300); } },
  };
}

function pavilion(p: P): Built {
  const g = new THREE.Group();
  const r = p.r ?? 3.6, sides = p.sides ?? 6, h = 3.4;
  g.add(cyl(r + 0.8, r + 1, 0.5, M.stone, 0, 0.25, 0, sides));
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    g.add(cyl(0.18, 0.2, h, M.red, Math.cos(a) * r, 0.5 + h / 2, Math.sin(a) * r, 8));
  }
  const roof = makePolyRoof(r + 1.8, 2.2, sides, 0.6);
  roof.position.y = 0.5 + h + 1.0;
  g.add(roof);
  if (p.tea) {
    g.add(cyl(0.9, 0.9, 0.12, M.wood, 0, 1.2, 0, 16));
    g.add(cyl(0.12, 0.2, 0.7, M.wood, 0, 0.85, 0, 8));
    g.add(mesh(new THREE.SphereGeometry(0.22, 12, 8), std({ color: 0x6d8f7b, roughness: 0.3 }), 0, 1.4, 0));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      g.add(cyl(0.07, 0.05, 0.1, M.white, Math.cos(a) * 0.55, 1.31, Math.sin(a) * 0.55, 10));
      g.add(box(0.7, 0.12, 0.7, std({ color: 0x8e6a3c }), Math.cos(a) * 1.7, 0.56, Math.sin(a) * 1.7));
    }
  }
  return { group: g, colliders: Array.from({ length: sides }, (_, i) => ({ x: Math.cos((i / sides) * Math.PI * 2) * r, z: Math.sin((i / sides) * Math.PI * 2) * r, r: 0.3 })), floors: [{ x: 0, z: 0, hw: r + 0.8, hd: r + 0.8, rot: 0, h: 0.5 }] };
}

function incenseBurner(): Built {
  const g = new THREE.Group();
  g.add(cyl(2.0, 2.2, 0.5, M.stone, 0, 0.25, 0, 16));
  const pts = [new THREE.Vector2(0.001, 0), new THREE.Vector2(0.9, 0.05), new THREE.Vector2(1.25, 0.5), new THREE.Vector2(1.3, 0.95), new THREE.Vector2(1.45, 1.05), new THREE.Vector2(1.2, 1.1)];
  g.add(mesh(new THREE.LatheGeometry(pts, 24), M.bronze, 0, 1.0, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    g.add(cyl(0.12, 0.08, 0.8, M.bronze, Math.cos(a) * 0.8, 0.85, Math.sin(a) * 0.8, 6));
  }
  for (const s of [-1, 1]) g.add(mesh(new THREE.TorusGeometry(0.3, 0.07, 6, 12), M.bronze, s * 1.45, 2.3, 0));
  // incense sticks (dynamic)
  const sticks = new THREE.Group(); sticks.userData.dynamic = true;
  sticks.position.y = 2.05; g.add(sticks);
  const stickMat = std({ color: 0xb33a2a });
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xff7a2a });
  const addStick = () => {
    if (sticks.children.length > 60) sticks.remove(sticks.children[0]);
    const s = new THREE.Group();
    const a = Math.random() * Math.PI * 2, rr = Math.random() * 0.8;
    s.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
    s.rotation.set((Math.random() - 0.5) * 0.15, 0, (Math.random() - 0.5) * 0.15);
    s.add(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 4), stickMat).translateY(0.45));
    s.add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), emberMat).translateY(0.92));
    sticks.add(s);
  };
  for (let i = 0; i < 9; i++) addStick();
  // smoke
  const N = 90;
  const geo = new THREE.BufferGeometry();
  const arr = new Float32Array(N * 3), life = new Float32Array(N);
  for (let i = 0; i < N; i++) life[i] = Math.random();
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const smoke = new THREE.Points(geo, new THREE.PointsMaterial({ map: Tex.soft(), size: 0.9, transparent: true, opacity: 0.22, depthWrite: false, color: 0xe8e8e8 }));
  smoke.userData.dynamic = true; smoke.frustumCulled = false;
  g.add(smoke);
  return {
    group: g, colliders: [{ x: 0, z: 0, r: 2.1 }],
    update: (t, dt) => {
      for (let i = 0; i < N; i++) {
        life[i] += dt * 0.12;
        if (life[i] > 1) life[i] -= 1;
        const L = life[i];
        arr[i * 3] = Math.sin(t * 0.7 + i) * L * 0.8;
        arr[i * 3 + 1] = 2.9 + L * 6;
        arr[i * 3 + 2] = Math.cos(t * 0.5 + i * 1.3) * L * 0.8;
      }
      geo.attributes.position.needsUpdate = true;
    },
    api: { addStick },
  };
}

function seatedBuddha(p: P): Built {
  const s = p.scale ?? 1;
  const g = new THREE.Group();
  const gold = M.gold;
  // lotus pedestal
  g.add(cyl(1.6, 1.9, 1.0, M.darkRed, 0, 0.5, 0, 16));
  const petal = new THREE.SphereGeometry(0.5, 10, 8); petal.scale(1, 0.55, 0.45);
  for (let ring = 0; ring < 2; ring++) {
    const n = 16 - ring * 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.2;
      const m = mesh(petal, gold, Math.cos(a) * (1.55 - ring * 0.3), 1.15 + ring * 0.18, Math.sin(a) * (1.55 - ring * 0.3));
      m.rotation.y = -a; m.rotation.z = 0.6 - ring * 0.2;
      g.add(m);
    }
  }
  // crossed legs
  const legs = mesh(new THREE.SphereGeometry(1.3, 24, 14), gold, 0, 1.65, 0.2); legs.scale.set(1.15, 0.38, 0.75); g.add(legs);
  // body (lathe)
  const body = [new THREE.Vector2(0.001, 0), new THREE.Vector2(0.95, 0.05), new THREE.Vector2(0.9, 0.6), new THREE.Vector2(0.85, 1.2), new THREE.Vector2(0.95, 1.55), new THREE.Vector2(0.55, 1.85), new THREE.Vector2(0.28, 1.95), new THREE.Vector2(0.001, 1.96)];
  const torso = mesh(new THREE.LatheGeometry(body, 24), gold, 0, 1.7, 0); torso.scale.z = 0.72; g.add(torso);
  // hands in dhyana mudra
  const hands = mesh(new THREE.SphereGeometry(0.34, 12, 8), gold, 0, 1.95, 0.55); hands.scale.set(1.3, 0.45, 0.8); g.add(hands);
  // arms
  for (const sx of [-1, 1]) {
    const arm = mesh(new THREE.CapsuleGeometry(0.2, 1.0, 4, 8), gold, sx * 0.85, 2.55, 0.25);
    arm.rotation.set(-0.55, 0, sx * 0.25); g.add(arm);
  }
  // head, ushnisha, ears
  g.add(mesh(new THREE.SphereGeometry(0.52, 24, 18), gold, 0, 4.05, 0.02));
  g.add(mesh(new THREE.SphereGeometry(0.3, 16, 12), gold, 0, 4.55, -0.02));
  for (const sx of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.14, 8, 8), gold, sx * 0.5, 3.85, 0); e.scale.set(0.5, 1.8, 0.7); g.add(e); }
  g.add(cyl(0.22, 0.26, 0.25, gold, 0, 3.6, 0, 12));
  // halo
  const halo = mesh(new THREE.RingGeometry(0.75, 1.0, 40), new THREE.MeshStandardMaterial({ color: 0xe9c46a, emissive: 0x7a5410, emissiveIntensity: 0.6, metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide }), 0, 4.1, -0.55);
  g.add(halo);
  const aura = mesh(new THREE.CircleGeometry(2.2, 40), new THREE.MeshStandardMaterial({ color: 0xa0702a, emissive: 0x3a2508, metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide }), 0, 3.0, -0.9);
  g.add(aura);
  g.scale.setScalar(s);
  return { group: g, colliders: [{ x: 0, z: 0, r: 2.0 * s }] };
}

function standingGuanyin(p: P): Built {
  const s = p.scale ?? 1;
  const g = new THREE.Group();
  g.add(cyl(1.2, 1.4, 0.8, M.stonePlain, 0, 0.4, 0, 16));
  const petal = new THREE.SphereGeometry(0.4, 10, 8); petal.scale(1, 0.5, 0.45);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const m = mesh(petal, std({ color: 0xf1d6dc }), Math.cos(a) * 1.0, 0.95, Math.sin(a) * 1.0);
    m.rotation.y = -a; m.rotation.z = 0.6; g.add(m);
  }
  const robe = [new THREE.Vector2(0.001, 0), new THREE.Vector2(0.75, 0), new THREE.Vector2(0.62, 1.2), new THREE.Vector2(0.55, 2.4), new THREE.Vector2(0.62, 3.0), new THREE.Vector2(0.4, 3.35), new THREE.Vector2(0.18, 3.45), new THREE.Vector2(0.001, 3.46)];
  const body = mesh(new THREE.LatheGeometry(robe, 24), M.white, 0, 1.0, 0); body.scale.z = 0.7; g.add(body);
  g.add(mesh(new THREE.SphereGeometry(0.36, 20, 16), std({ color: 0xf6efe2, roughness: 0.4 }), 0, 4.75, 0));
  // hood / crown
  const hood = mesh(new THREE.SphereGeometry(0.44, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), M.white, 0, 4.82, -0.05); g.add(hood);
  g.add(mesh(new THREE.ConeGeometry(0.16, 0.4, 8), M.gold, 0, 5.3, 0.05));
  // arms, vase and willow sprig
  const armL = mesh(new THREE.CapsuleGeometry(0.13, 1.1, 4, 8), M.white, -0.55, 3.4, 0.15); armL.rotation.set(-0.3, 0, 0.15); g.add(armL);
  const armR = mesh(new THREE.CapsuleGeometry(0.13, 0.9, 4, 8), M.white, 0.5, 3.6, 0.35); armR.rotation.set(-1.1, 0, -0.2); g.add(armR);
  const vasePts = [new THREE.Vector2(0.001, 0), new THREE.Vector2(0.12, 0.02), new THREE.Vector2(0.16, 0.15), new THREE.Vector2(0.07, 0.32), new THREE.Vector2(0.05, 0.45), new THREE.Vector2(0.08, 0.5)];
  g.add(mesh(new THREE.LatheGeometry(vasePts, 14), std({ color: 0x9fc7b6, roughness: 0.25 }), -0.62, 2.7, 0.3));
  g.add(mesh(new THREE.RingGeometry(0.5, 0.62, 36), new THREE.MeshStandardMaterial({ color: 0xe9c46a, emissive: 0x6a4a10, side: THREE.DoubleSide, metalness: 0.5 }), 0, 4.8, -0.45));
  g.scale.setScalar(s);
  return { group: g, colliders: [{ x: 0, z: 0, r: 1.3 * s }] };
}

function altar(p: P): Built {
  const w = p.w ?? 5;
  const g = new THREE.Group();
  g.add(box(w, 1.1, 1.4, M.darkRed, 0, 0.55, 0));
  g.add(box(w + 0.2, 0.08, 1.5, M.gold, 0, 1.12, 0));
  // candles (dynamic flames)
  const flames: THREE.Mesh[] = [];
  const candleXs = [-w / 2 + 0.5, -w / 2 + 0.9, w / 2 - 0.9, w / 2 - 0.5];
  for (const x of candleXs) {
    g.add(cyl(0.07, 0.07, 0.5, M.candle, x, 1.41, 0.2, 8));
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M.flame);
    f.scale.y = 1.8; f.position.set(x, 1.75, 0.2); f.visible = !!p.lit; f.userData.dynamic = true;
    flames.push(f); g.add(f);
  }
  // offerings: flowers, fruit bowl, incense pot (vertex-coloured, so they share one material)
  for (const x of [-1.1, 1.1]) {
    g.add(mesh(tinted(new THREE.CylinderGeometry(0.18, 0.12, 0.45, 10), 0x2e6a8a), OFFERING, x, 1.38, -0.2));
    for (let i = 0; i < 5; i++) g.add(mesh(tinted(new THREE.SphereGeometry(0.12, 8, 6), [0xf3a6b8, 0xfff2a8, 0xffffff][i % 3]), OFFERING, x + Math.sin(i * 1.3) * 0.18, 1.75 + (i % 2) * 0.1, -0.2 + Math.cos(i * 1.3) * 0.15));
  }
  g.add(cyl(0.35, 0.2, 0.18, M.bronze, 0, 1.25, 0.1, 14));
  for (let i = 0; i < 3; i++) g.add(mesh(tinted(new THREE.SphereGeometry(0.1, 8, 6), [0xf2a33a, 0xd94e3a, 0xe6c84f][i]), OFFERING, (i - 1) * 0.12, 1.4, 0.1));
  // the altar stays a live object (its candles can be lit), so merge its fixed parts here: ~30 draw calls become 5
  mergeByMaterial(g, new Set(flames));
  let lit = !!p.lit;
  return {
    group: g, colliders: [{ x: 0, z: 0, hw: w / 2, hd: 0.8 }],
    update: (t) => {
      flames.forEach((f, i) => { f.scale.y = 1.6 + Math.sin(t * 13 + i * 2) * 0.25; });
    },
    api: { light: () => { lit = true; flames.forEach((f) => (f.visible = true)); } },
  };
}

function pond(p: P): Built {
  const r = p.r ?? 12;
  const g = new THREE.Group();
  const water = new THREE.Mesh(new THREE.CircleGeometry(r, 48), M.water);
  water.rotation.x = -Math.PI / 2; water.position.y = -0.25; water.receiveShadow = true;
  g.add(water);
  const bed = new THREE.Mesh(new THREE.CircleGeometry(r, 48), std({ color: 0x2b3a2c }));
  bed.rotation.x = -Math.PI / 2; bed.position.y = -0.9; g.add(bed);
  // rim stones
  const rockGeo = new THREE.DodecahedronGeometry(0.7, 0);
  const n = Math.round(r * 4);
  const rocks = new THREE.InstancedMesh(rockGeo, M.rock, n);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const sc = 0.7 + Math.random() * 0.6;
    m4.compose(new THREE.Vector3(Math.cos(a) * (r + 0.2), 0.0, Math.sin(a) * (r + 0.2)), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random(), Math.random(), 0)), new THREE.Vector3(sc, sc * 0.6, sc));
    rocks.setMatrixAt(i, m4);
  }
  rocks.castShadow = true; g.add(rocks);
  // lotus pads & flowers
  const pad = new THREE.CircleGeometry(0.6, 12, 0.3, Math.PI * 2 - 0.3); pad.rotateX(-Math.PI / 2);
  const pads = new THREE.InstancedMesh(pad, std({ color: 0x3f7a3a, side: THREE.DoubleSide }), 40);
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2, rr = r * (0.35 + Math.random() * 0.6);
    m4.compose(new THREE.Vector3(Math.cos(a) * rr, -0.2, Math.sin(a) * rr), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6), new THREE.Vector3(1, 1, 1).multiplyScalar(0.6 + Math.random() * 0.7));
    pads.setMatrixAt(i, m4);
  }
  g.add(pads);
  const flowerMat = std({ color: 0xf4b6c8, emissive: 0x401520, emissiveIntensity: 0.3 });
  const petalGeo = new THREE.SphereGeometry(0.16, 8, 6); petalGeo.scale(0.6, 1.2, 0.4); petalGeo.translate(0, 0.16, 0);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.4, rr = r * (0.4 + (i % 3) * 0.18);
    const fl = new THREE.Group();
    for (let k = 0; k < 8; k++) { const pm = new THREE.Mesh(petalGeo, flowerMat); pm.rotation.set(0.5, (k / 8) * Math.PI * 2, 0, 'YXZ'); fl.add(pm); }
    fl.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), M.gold).translateY(0.12));
    fl.position.set(Math.cos(a) * rr, -0.15, Math.sin(a) * rr);
    g.add(fl);
  }
  // koi
  const koiGeo = new THREE.SphereGeometry(0.22, 10, 8); koiGeo.scale(1, 0.45, 2.2);
  const tailGeo = new THREE.ConeGeometry(0.15, 0.35, 4); tailGeo.rotateX(Math.PI / 2); tailGeo.translate(0, 0, -0.6);
  const fish: { o: THREE.Group; r: number; sp: number; ph: number; w: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const col = [0xff7a2f, 0xffffff, 0xf2c14e, 0xe34a3a][i % 4];
    const o = new THREE.Group();
    o.add(new THREE.Mesh(koiGeo, std({ color: col, roughness: 0.4 })));
    o.add(new THREE.Mesh(tailGeo, std({ color: col })));
    o.userData.dynamic = true;
    g.add(o);
    fish.push({ o, r: r * (0.3 + Math.random() * 0.55), sp: 0.15 + Math.random() * 0.2 * (i % 2 ? 1 : -1), ph: Math.random() * 6, w: 0 });
  }
  // fish food: pellets float where they land; koi gather while any food is in the water.
  // More pellets in the water at once (several visitors feeding) draws more fish into a wider swirl.
  const pellets = new THREE.Group(); pellets.userData.dynamic = true; g.add(pellets);
  const pelletGeo = new THREE.SphereGeometry(0.05, 5, 4);
  const pelletMat = std({ color: 0xc8955a, roughness: 0.8 });
  const feeds: { x: number; z: number; t0: number; m: THREE.Group }[] = [];
  let clock = 0;
  const FEED_TTL = 9;
  const feed = (wx: number, wz: number) => {
    g.updateMatrixWorld();
    const lp = g.worldToLocal(new THREE.Vector3(wx, 0, wz));
    // keep the food on the water surface, inside the pond edge
    const d = Math.hypot(lp.x, lp.z), max = r * 0.82;
    if (d > max) { lp.x *= max / d; lp.z *= max / d; }
    const m = new THREE.Group();
    for (let k = 0; k < 6; k++) { const p = new THREE.Mesh(pelletGeo, pelletMat); p.position.set((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5); m.add(p); }
    m.position.set(lp.x, -0.18, lp.z);
    pellets.add(m);
    feeds.push({ x: lp.x, z: lp.z, t0: clock, m });
    if (feeds.length > 12) feeds.shift()!.m.removeFromParent();
  };
  /** Number of koi currently gathered at food (for UI and tests). */
  const gathered = () => fish.filter((f) => f.w > 0.6).length;
  // floating lotus lamps (community offerings)
  const lamps = new THREE.Group(); lamps.userData.dynamic = true; g.add(lamps);
  const addLamp = (color = 0xffb3c6) => {
    if (lamps.children.length > 40) lamps.remove(lamps.children[0]);
    const l = new THREE.Group();
    const mat = std({ color, emissive: color, emissiveIntensity: 0.5 });
    for (let k = 0; k < 8; k++) { const pm = new THREE.Mesh(petalGeo, mat); pm.rotation.set(0.7, (k / 8) * Math.PI * 2, 0, 'YXZ'); l.add(pm); }
    l.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), M.flame).translateY(0.25));
    const a = Math.random() * Math.PI * 2, rr = Math.random() * r * 0.8;
    l.position.set(Math.cos(a) * rr, -0.2, Math.sin(a) * rr);
    l.userData.drift = Math.random() * 6;
    lamps.add(l);
  };
  return {
    group: g, colliders: [{ x: 0, z: 0, r: r - 0.3 }],
    update: (t, _dt, night) => {
      // koi move by real elapsed time (the frame dt is capped), so they still reach the food
      // before it dissolves on slow devices running at a few frames per second
      const dt = Math.min(2, Math.max(0, t - clock)); clock = t;
      // expire eaten food
      while (feeds.length && t - feeds[0].t0 > FEED_TTL) feeds.shift()!.m.removeFromParent();
      for (const fd of feeds) {
        const age = (t - fd.t0) / FEED_TTL;
        fd.m.children.forEach((p, k) => { p.visible = k < Math.ceil(6 * (1 - age)); });
        fd.m.position.y = -0.18 + Math.sin(t * 2 + fd.x) * 0.01;
      }
      const attract = feeds.length ? Math.min(fish.length, 4 + feeds.length * 2) : 0;
      fish.forEach((f, i) => {
        const a = t * f.sp + f.ph;
        const fx = Math.cos(a) * f.r, fz = Math.sin(a) * f.r;
        const want = i < attract ? 1 : 0;
        f.w += (want - f.w) * Math.min(1, dt * (want ? 0.9 : 0.5));
        let x = fx, z = fz, yaw = -a + (f.sp > 0 ? 0 : Math.PI);
        if (f.w > 0.001 && feeds.length) {
          const fd = feeds[i % feeds.length];
          // tight nibbling swirl around the food; the swirl widens as more food is in the water
          const sw = 0.5 + (i % 3) * 0.25 + Math.min(1.2, feeds.length * 0.12);
          const b = t * (1.6 + (i % 4) * 0.2) * (i % 2 ? 1 : -1) + f.ph;
          const tx = fd.x + Math.cos(b) * sw, tz = fd.z + Math.sin(b) * sw;
          x = fx + (tx - fx) * f.w; z = fz + (tz - fz) * f.w;
          const px = f.o.position.x, pz = f.o.position.z;
          if (Math.hypot(x - px, z - pz) > 1e-4) yaw = Math.atan2(x - px, z - pz);
        }
        f.o.position.set(x, -0.45 + Math.sin(t + f.ph) * 0.05 + f.w * 0.22, z);
        let dy = yaw - f.o.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        f.o.rotation.y += dy * Math.min(1, dt * 6);
        (f.o.children[1] as THREE.Mesh).rotation.y = Math.sin(t * (6 + f.w * 6) + f.ph) * 0.4;
      });
      lamps.children.forEach((l) => {
        const d = l.userData.drift;
        l.position.x += Math.sin(t * 0.1 + d) * 0.002; l.position.z += Math.cos(t * 0.12 + d) * 0.002;
        l.position.y = -0.2 + Math.sin(t + d) * 0.03;
      });
      (M.water as THREE.MeshStandardMaterial).color.setHSL(0.52, 0.35, 0.18 + (1 - night) * 0.14);
    },
    api: { addLamp, feed, gathered },
  };
}

function waterfall(p: P): Built {
  const h = p.h ?? 16, w = p.w ?? 5;
  const g = new THREE.Group();
  // cliff of rocks
  const rockGeo = new THREE.DodecahedronGeometry(1, 1);
  for (let i = 0; i < 46; i++) {
    const x = (Math.random() - 0.5) * (w + 16), y = Math.random() * h, z = -2 - Math.random() * 4;
    if (Math.abs(x) < w / 2 + 0.3 && z > -3) continue;
    const r = mesh(rockGeo, M.rock, x, y, z);
    r.scale.set(2 + Math.random() * 3, 2 + Math.random() * 2.5, 2 + Math.random() * 2);
    r.rotation.set(Math.random(), Math.random(), Math.random());
    g.add(r);
  }
  g.add(box(w + 18, h + 2, 5, M.rock, 0, (h + 2) / 2 - 1, -5.5));
  const t = Tex.water().clone(); t.needsUpdate = true; t.repeat.set(2, 1.5);
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 1, 1), new THREE.MeshStandardMaterial({ map: t, color: 0xdaf0ff, transparent: true, opacity: 0.85, roughness: 0.1, emissive: 0x223844, depthWrite: false }));
  fall.position.set(0, h / 2, -2.6); fall.userData.dynamic = true;
  g.add(fall);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(w + 2.5, 32), M.water);
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.08, 0.5); g.add(pool);
  // mist
  const N = 70; const geo = new THREE.BufferGeometry(); const arr = new Float32Array(N * 3); const life = new Float32Array(N).map(() => Math.random());
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const mist = new THREE.Points(geo, new THREE.PointsMaterial({ map: Tex.soft(), size: 2.2, transparent: true, opacity: 0.25, depthWrite: false }));
  mist.userData.dynamic = true; mist.frustumCulled = false; g.add(mist);
  return {
    group: g, colliders: [{ x: 0, z: 0.5, r: w + 2 }, { x: 0, z: -5, hw: (w + 18) / 2, hd: 3 }],
    update: (time, dt) => {
      t.offset.y = time * 0.9;
      for (let i = 0; i < N; i++) {
        life[i] += dt * 0.35; if (life[i] > 1) life[i] -= 1;
        arr[i * 3] = Math.sin(i * 7.1) * w * 0.6 * (0.4 + life[i]);
        arr[i * 3 + 1] = 0.5 + life[i] * 3;
        arr[i * 3 + 2] = -1.5 + life[i] * 3 + Math.cos(i) * 0.5;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

function bamboo(p: P): Built {
  const w = p.w ?? 20, d = p.d ?? 14, n = p.n ?? 220;
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.07, 0.09, 9, 6, 6); geo.translate(0, 4.5, 0);
  const stalks = new THREE.InstancedMesh(geo, addSway(std({ color: 0x6f9a3f, roughness: 0.6 }), 0.06), n);
  // slender drooping blades round the upper stalk (the same leaves as on the swordsmen's bamboo, bambooduel.ts)
  const lp: number[] = [], ln: number[] = [], lc: number[] = [], li: number[] = [], tone = new THREE.Color();
  for (let i = 0; i < 54; i++) {
    const y = 5.0 + ((i * 0.618) % 1) * 4.3, a = i * 2.4, L = 0.5 + (i % 4) * 0.1, out = 0.08 + (i % 5) * 0.14, sx = Math.sin(a), cz = Math.cos(a), k0 = lp.length / 3;
    for (const [k, w, dy] of [[0, 0, 0], [0.45, 0.062, -0.07], [0.45, -0.062, -0.07], [1, 0, -0.34]]) { lp.push(sx * (out + L * k) + cz * w, y + dy, cz * (out + L * k) - sx * w); ln.push(0, 1, 0); tone.set([0x5b963f, 0x74ab4a, 0x47803a][i % 3]).multiplyScalar(1.1 - k * 0.2); lc.push(tone.r, tone.g, tone.b); }
    li.push(k0, k0 + 1, k0 + 2, k0 + 1, k0 + 3, k0 + 2);
  }
  const leafGeo = new THREE.BufferGeometry(); leafGeo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); leafGeo.setAttribute('normal', new THREE.Float32BufferAttribute(ln, 3)); leafGeo.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3)); leafGeo.setIndex(li);
  const leaves = new THREE.InstancedMesh(leafGeo, addSway(std({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, emissive: 0x20381a }), 0.06), n);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const x = (Math.random() - 0.5) * w, z = (Math.random() - 0.5) * d;
    if (Math.abs(x) < 1.4 || (p.clear as [number, number, number, number][] | undefined)?.some(([cx, cz, hw, hd]) => Math.abs(x - cx) < hw && Math.abs(z - cz) < hd)) { i--; continue; } // keep a walking path (and any clearing) through the grove
    const s = 0.75 + Math.random() * 0.5;
    m4.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((Math.random() - 0.5) * 0.08, Math.random() * 6, (Math.random() - 0.5) * 0.08)), new THREE.Vector3(1, s, 1));
    stalks.setMatrixAt(i, m4); leaves.setMatrixAt(i, m4);
  }
  stalks.castShadow = leaves.castShadow = true;
  g.add(stalks, leaves);
  return { group: g, colliders: [] };
}

function lanternString(p: P): Built {
  const pts: [number, number][] = p.points;
  const colors = [0xe85d4a, 0xf2a03d, 0xf6d06b, 0xe87aa0, 0x9cd08a, 0xf7f1e3];
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.34, 12, 10); geo.scale(1, 1.15, 1);
  const mats = colors.map((c) => std({ color: c, emissive: c, emissiveIntensity: 0.25, roughness: 0.6 }));
  const lines: THREE.Vector3[] = [];
  // Draw calls: the string stays live (lanterns sway, glow at night), so nothing here is merged by the world.
  // Lanterns are one InstancedMesh per colour, poles and cords one merged mesh each: ~9 draw calls per
  // string instead of one per lantern and cord (~34).
  const poles: THREE.BufferGeometry[] = [], cords: THREE.BufferGeometry[] = [];
  const spots: { x: number; y: number; z: number; c: number; ph: number }[] = [];
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    poles.push(new THREE.CylinderGeometry(0.12, 0.14, 5.8, 8).translate(x, 2.9, z));
    if (i === 0) continue;
    const [px, pz] = pts[i - 1];
    const seg = Math.max(3, Math.round(Math.hypot(x - px, z - pz) / 1.2));
    for (let k = 0; k <= seg; k++) {
      const t = k / seg;
      const y = 5.6 - Math.sin(t * Math.PI) * 0.7;
      const v = new THREE.Vector3(px + (x - px) * t, y, pz + (z - pz) * t);
      lines.push(v);
      if (k > 0 && k < seg) {
        spots.push({ x: v.x, y: y - 0.55, z: v.z, c: (i * 7 + k) % mats.length, ph: Math.random() * 6 });
        cords.push(new THREE.CylinderGeometry(0.005, 0.005, 0.2, 3).translate(v.x, y - 0.1, v.z));
      }
    }
  }
  g.add(mesh(mergeGeometries(poles)!, M.wood));
  g.add(new THREE.Mesh(mergeGeometries(cords)!, M.bark));
  const sets = mats.map((m, c) => {
    const own = spots.filter((s) => s.c === c);
    const im = new THREE.InstancedMesh(geo, m, Math.max(1, own.length)); im.count = own.length;
    im.userData.dynamic = true; g.add(im);
    return { im, own };
  }).filter((s) => s.own.length);
  const tm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3();
  const sway = (t: number) => {
    for (const { im, own } of sets) {
      own.forEach((s, j) => { q.setFromEuler(e.set(0, 0, Math.sin(t * 1.4 + s.ph) * 0.06)); im.setMatrixAt(j, tm.compose(at.set(s.x, s.y, s.z), q, one)); });
      im.instanceMatrix.needsUpdate = true;
    }
  };
  sway(0);
  for (const { im } of sets) im.computeBoundingSphere();
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(lines), new THREE.LineBasicMaterial({ color: 0x2a1d14 })));
  return {
    group: g, colliders: pts.map(([x, z]) => ({ x, z, r: 0.3 })),
    update: (t, _dt, night) => {
      sway(t);
      for (const m of mats) m.emissiveIntensity = 0.25 + night * 1.6;
    },
  };
}

function wishTree(): Built {
  const g = new THREE.Group();
  const trunk = mesh(new THREE.CylinderGeometry(0.5, 0.9, 5, 10), M.bark, 0, 2.5, 0); g.add(trunk);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const br = mesh(new THREE.CylinderGeometry(0.15, 0.3, 3.5, 6), M.bark, Math.cos(a) * 1.2, 5.4, Math.sin(a) * 1.2);
    br.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); g.add(br);
  }
  const leafMat = addSway(std({ color: 0x4f7f3a, flatShading: true }), 0.03);
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2, rr = 1.5 + Math.random() * 2.6;
    const c = mesh(new THREE.IcosahedronGeometry(1.4 + Math.random(), 0), leafMat, Math.cos(a) * rr, 6.4 + Math.random() * 2.4, Math.sin(a) * rr);
    g.add(c);
  }
  const ribbons = new THREE.Group(); ribbons.userData.dynamic = true; g.add(ribbons);
  const ribGeo = new THREE.PlaneGeometry(0.22, 0.6); ribGeo.translate(0, -0.3, 0);
  const plaqueGeo = new THREE.BoxGeometry(0.35, 0.22, 0.04); plaqueGeo.translate(0, -0.75, 0);
  const add = (color = 0xd8352a) => {
    if (ribbons.children.length > 120) ribbons.remove(ribbons.children[0]);
    const r = new THREE.Group();
    r.add(new THREE.Mesh(ribGeo, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide })));
    r.add(new THREE.Mesh(plaqueGeo, M.wood));
    const a = Math.random() * Math.PI * 2, rr = 1.6 + Math.random() * 2.4;
    r.position.set(Math.cos(a) * rr, 4.6 + Math.random() * 1.2, Math.sin(a) * rr);
    r.userData.ph = Math.random() * 6;
    ribbons.add(r);
  };
  return {
    group: g, colliders: [{ x: 0, z: 0, r: 1.1 }],
    update: (t) => ribbons.children.forEach((r) => (r.rotation.z = Math.sin(t * 2 + r.userData.ph) * 0.15)),
    api: { add },
  };
}

function zenGarden(p: P): Built {
  const w = p.w ?? 16, d = p.d ?? 10;
  const g = new THREE.Group();
  const t = Tex.gravel().clone(); t.needsUpdate = true; t.repeat.set(w / 4, d / 4);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
  gr.rotation.x = -Math.PI / 2; gr.position.y = 0.05; gr.receiveShadow = true; g.add(gr);
  for (const [x, z, hw, hd] of [[0, -d / 2, w / 2, 0.15], [0, d / 2, w / 2, 0.15], [-w / 2, 0, 0.15, d / 2], [w / 2, 0, 0.15, d / 2]]) g.add(box(hw * 2 + 0.3, 0.3, hd * 2 + 0.3, M.stonePlain, x, 0.15, z));
  const rocks: Collider[] = [];
  for (const [x, z, s] of [[-w * 0.25, -d * 0.1, 1.3], [w * 0.2, d * 0.15, 1.0], [w * 0.05, -d * 0.25, 0.7]]) {
    const r = mesh(new THREE.DodecahedronGeometry(s, 1), M.rock, x, s * 0.4, z); r.scale.y = 0.7; g.add(r);
    rocks.push({ x, z, r: s });
    const ring = new THREE.Mesh(new THREE.RingGeometry(s + 0.3, s + 0.5, 32), std({ color: 0xbdb5a0 }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.07, z); g.add(ring);
  }
  return { group: g, colliders: rocks };
}

function wall(p: P): Built {
  const pts: [number, number][] = p.points;
  const g = new THREE.Group();
  const colliders: Collider[] = [];
  const gaps: [number, number, number][] = p.gaps ?? []; // [x, z, halfWidth]
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const len = Math.hypot(bx - ax, bz - az), rot = Math.atan2(bz - az, bx - ax);
    const n = Math.ceil(len / 4);
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n;
      const cx = ax + (bx - ax) * (t0 + t1) / 2, cz = az + (bz - az) * (t0 + t1) / 2;
      if (gaps.some(([gx, gz, hw]) => Math.hypot(cx - gx, cz - gz) < hw)) continue;
      const sl = len / n;
      const seg = new THREE.Group();
      seg.add(box(sl, 2.2, 0.5, M.plaster, 0, 1.1, 0));
      seg.add(box(sl, 0.4, 0.55, M.stonePlain, 0, 0.2, 0));
      const cap = box(sl + 0.05, 0.25, 1.0, M.roofDark, 0, 2.35, 0); seg.add(cap);
      seg.position.set(cx, heightAt(cx, cz), cz); seg.rotation.y = -rot;
      g.add(seg);
      colliders.push({ x: cx, z: cz, hw: sl / 2, hd: 0.35, rot: -rot });
    }
  }
  return { group: g, colliders };
}

function path(p: P): Built {
  const pts: [number, number][] = p.points; const width = p.width ?? 3;
  const g = new THREE.Group();
  const slabGeo = new THREE.BoxGeometry(1, 0.12, 1);
  let count = 0; const mats: THREE.Matrix4[] = [];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const len = Math.hypot(bx - ax, bz - az), rot = Math.atan2(bz - az, bx - ax);
    const n = Math.ceil(len / 1.1);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const m4 = new THREE.Matrix4().compose(new THREE.Vector3(x, heightAt(x, z) + 0.04, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -rot + (Math.random() - 0.5) * 0.05), new THREE.Vector3(1.0, 1, width * (0.92 + Math.random() * 0.08)));
      mats.push(m4); count++;
    }
  }
  const inst = new THREE.InstancedMesh(slabGeo, M.stone, count);
  mats.forEach((m, i) => inst.setMatrixAt(i, m));
  inst.receiveShadow = true;
  g.add(inst);
  return { group: g, colliders: [] };
}

function bench(): Built {
  const g = new THREE.Group();
  g.add(box(2.2, 0.12, 0.6, M.wood, 0, 0.5, 0));
  for (const x of [-0.9, 0.9]) g.add(box(0.15, 0.5, 0.5, M.stonePlain, x, 0.25, 0));
  return { group: g, colliders: [{ x: 0, z: 0, hw: 1.1, hd: 0.35 }] };
}

function stoneLantern(): Built {
  const g = new THREE.Group();
  g.add(cyl(0.5, 0.6, 0.3, M.stonePlain, 0, 0.15, 0, 6));
  g.add(cyl(0.18, 0.22, 1.3, M.stonePlain, 0, 0.95, 0, 8));
  g.add(cyl(0.45, 0.35, 0.2, M.stonePlain, 0, 1.7, 0, 6));
  const win = new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffb050, emissiveIntensity: 0.2 });
  g.add(cyl(0.3, 0.3, 0.55, win, 0, 2.08, 0, 6));
  g.add(mesh(new THREE.ConeGeometry(0.65, 0.5, 6), M.stonePlain, 0, 2.6, 0));
  g.add(mesh(new THREE.SphereGeometry(0.12, 8, 6), M.stonePlain, 0, 2.95, 0));
  return { group: g, colliders: [{ x: 0, z: 0, r: 0.5 }], update: (_t, _d, night) => (win.emissiveIntensity = 0.2 + night * 2.5) };
}

/**
 * One seated stone guardian lion (石狮) facing +z, base at y = 0, built from low-poly parts in the shared stone
 * material (merged with everything else, so a lion costs no extra draw call). `inner` is the side towards the
 * pair's centre line (+1 or -1): the male rests his inner forepaw on an embroidered ball (绣球), the female hers on a cub.
 */
function lionStatue(male: boolean, inner: number, mat: THREE.Material) {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0, m = mat) => {
    const o = mesh(geo, m, x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, 0, rz); g.add(o); return o;
  };
  const S = (r: number, w = 6, h = 4) => new THREE.SphereGeometry(r, w, h);
  // low-poly curls and paws with sphere normals: they shade as rounded carving instead of faceted crystals
  const I = (r: number, d = 0) => {
    const geo = new THREE.IcosahedronGeometry(r, d), p = geo.attributes.position, n = geo.attributes.normal, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    return geo;
  };
  const outer = -inner;
  add(new THREE.BoxGeometry(1.0, 0.1, 1.3), 0, 0.05, 0.05); // carved ground plate
  for (const s of [-1, 1]) add(S(0.3), s * 0.27, 0.34, -0.3, 0.9, 1, 1.25); // haunches
  add(S(0.36), 0, 0.76, -0.06, 1, 1.35, 0.95, -0.25); // torso, leaning back
  add(S(0.28), 0, 0.82, 0.18, 1, 1.15, 0.8); // chest
  add(new THREE.CylinderGeometry(0.09, 0.11, 0.72, 5), outer * 0.22, 0.44, 0.3); // straight outer foreleg
  add(I(0.12), outer * 0.22, 0.13, 0.4, 1, 0.6, 1.3); // its paw
  add(new THREE.CylinderGeometry(0.09, 0.1, 0.46, 5), inner * 0.23, 0.74, 0.36, 1, 1, 1, 0.25); // raised inner foreleg
  add(I(0.11), inner * 0.25, 0.54, 0.46, 1.1, 0.7, 1.2); // inner paw, resting on the ball or the cub
  for (const s of [-1, 1]) add(I(0.11), s * 0.34, 0.12, -0.02, 1, 0.6, 1.4); // hind paws
  // head: broad skull, square muzzle, open mouth, bulging eyes under heavy brows
  add(S(0.32, 8, 6), 0, 1.34, 0.18, 1.15, 1, 1.05);
  add(S(0.18), 0, 1.25, 0.44, 1.35, 0.85, 0.9);
  add(I(0.07), 0, 1.32, 0.59);
  add(new THREE.BoxGeometry(0.24, 0.07, 0.1), 0, 1.13, 0.5, 1, 1, 1, 0, 0, M.darkRed);
  for (const s of [-1, 1]) {
    add(I(0.07), s * 0.13, 1.43, 0.46);
    add(I(0.08), s * 0.13, 1.51, 0.44, 1.4, 0.5, 0.8, 0, -s * 0.25); // heavy brow ridge
    add(new THREE.ConeGeometry(0.07, 0.12, 4), s * 0.27, 1.56, 0.14, 1, 1, 1, 0, -s * 0.4);
  }
  // mane: a ring of tight curls framing the face, two rows down the nape, and a curled tail
  for (let i = 0; i < 10; i++) { const a = -0.25 * Math.PI + (i / 9) * 1.5 * Math.PI; add(I(0.12), Math.cos(a) * 0.36, 1.3 + Math.sin(a) * 0.36, 0.04); }
  for (const [x, y] of [[-0.17, 1.05], [0.17, 1.05], [0, 0.95]]) add(I(0.13), x, y, -0.2);
  for (const [y, z] of [[0.42, -0.6], [0.62, -0.62]]) add(I(0.12), 0, y, z);
  if (male) {
    // embroidered ball with a carved ribbon band
    add(I(0.2, 1), inner * 0.26, 0.31, 0.46);
    add(new THREE.TorusGeometry(0.2, 0.025, 3, 10), inner * 0.26, 0.31, 0.46, 1, 1, 1, Math.PI / 2 - 0.4);
  } else {
    // a cub on its back under her paw, looking up at her
    add(S(0.15), inner * 0.27, 0.22, 0.46, 1, 0.75, 1.2);
    add(I(0.1, 1), inner * 0.27, 0.36, 0.6);
  }
  return g;
}

/**
 * A pair of guardian lions on plinths (须弥座), facing the approach (+z). Traditional placement: the male with the
 * ball on the building's own left, i.e. on the visitor's right as they face the gate or hall (+x here, as both the gate
 * and the halls face +z); the female with the cub on the other side.
 */
function guardianLions(p: P): Built {
  const gap = p.gap ?? 14, sc = p.lionScale ?? 1.2;
  const plinthMat = p.plinth === 'white' ? M.white : M.stonePlain;
  const g = new THREE.Group();
  const colliders: Collider[] = [];
  for (const male of [true, false]) {
    const x = (male ? 1 : -1) * gap / 2;
    // 须弥座: foot, recessed waist, cap
    g.add(box(1.5, 0.3, 1.8, plinthMat, x, 0.15, 0));
    g.add(box(1.24, 0.5, 1.54, plinthMat, x, 0.55, 0));
    g.add(box(1.46, 0.18, 1.76, plinthMat, x, 0.89, 0));
    const lion = lionStatue(male, male ? -1 : 1, M.stonePlain);
    lion.scale.setScalar(sc); lion.position.set(x, 0.98, 0);
    lion.userData.lion = male ? 'male' : 'female';
    g.add(lion);
    colliders.push({ x, z: 0, hw: 0.8, hd: 0.95 });
  }
  return { group: g, colliders };
}

function trees(p: P): Built {
  const n = p.n ?? 300, rMin = p.rMin ?? 70, rMax = p.rMax ?? 140, season = p.season ?? 'summer';
  const exclude: [number, number, number][] = p.exclude ?? [];
  const g = new THREE.Group();
  const trunkGeo = new THREE.CylinderGeometry(0.25, 0.4, 4, 6); trunkGeo.translate(0, 2, 0);
  const pineGeo = new THREE.ConeGeometry(2.2, 6, 7); pineGeo.translate(0, 6, 0);
  const broadGeo = new THREE.IcosahedronGeometry(2.6, 0); broadGeo.translate(0, 5.6, 0);
  const broadCol = ({ spring: 0xf2b8c8, summer: 0x4c8a3c, autumn: 0xd2602e, winter: 0xe8eef2 } as Record<string, number>)[season] ?? 0x4c8a3c;
  const trunks = new THREE.InstancedMesh(trunkGeo, M.bark, n);
  const nP = Math.floor(n * 0.55);
  const pines = new THREE.InstancedMesh(pineGeo, addSway(std({ color: season === 'winter' ? 0x5f7d6e : 0x2f5a3a, flatShading: true }), 0.02), nP);
  const broads = new THREE.InstancedMesh(broadGeo, addSway(std({ color: broadCol, flatShading: true }), 0.03), n - nP);
  const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const v = new THREE.Vector3(); const s = new THREE.Vector3();
  const colliders: Collider[] = [];
  let ip = 0, ib = 0;
  for (let i = 0; i < n; i++) {
    let x = 0, z = 0, tries = 0;
    do {
      const a = Math.random() * Math.PI * 2, r = rMin + Math.random() * (rMax - rMin);
      x = Math.cos(a) * r; z = Math.sin(a) * r; tries++;
    } while (tries < 20 && exclude.some(([ex, ez, er]) => Math.hypot(x - ex, z - ez) < er));
    const sc = 0.7 + Math.random() * 0.7;
    v.set(x, heightAt(x, z) - 0.2, z); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6); s.set(sc, sc, sc);
    m4.compose(v, q, s);
    trunks.setMatrixAt(i, m4);
    if (ip < nP && (i % 2 === 0 || ib >= n - nP)) pines.setMatrixAt(ip++, m4); else broads.setMatrixAt(ib++, m4);
    if (Math.hypot(x, z) < 110) colliders.push({ x, z, r: 0.5 * sc });
  }
  trunks.castShadow = pines.castShadow = broads.castShadow = true;
  g.add(trunks, pines, broads);
  return { group: g, colliders };
}

function mountainPath(p: P): Built {
  // stone stairway climbing the hill plus a small viewing pavilion at the top
  const pts: [number, number][] = p.points;
  const built = path({ points: pts, width: 2.2 });
  const [tx, tz] = pts[pts.length - 1];
  const pav = pavilion({ r: 2.6, sides: 4 });
  pav.group.position.set(tx, heightAt(tx, tz), tz);
  built.group.add(pav.group);
  return { group: built.group, colliders: pav.colliders.map((c) => ({ ...c, x: c.x + tx, z: c.z + tz })) };
}

export const BUILDERS: Record<string, (p: P) => Built> = {
  hall, gate, pagoda, bellTower, pavilion, incenseBurner, pond, waterfall, bamboo,
  lanternString, wishTree, buddha: seatedBuddha, guanyin: standingGuanyin, altar,
  zenGarden, wall, path, bench, stoneLantern, trees, mountainPath, guardianLions,
};

/** Builders whose geometry is authored in world coordinates (polylines / scatter). */
export const WORLD_SPACE = new Set(['wall', 'path', 'trees', 'mountainPath', 'lanternString']);

export function buildStructure(def: StructureDef, extra: P = {}): Built {
  const b = BUILDERS[def.type]({ ...(def.params ?? {}), ...extra });
  if (WORLD_SPACE.has(def.type)) return b;
  const [x, z] = def.pos; const rot = def.rot ?? 0; const sc = def.scale ?? 1;
  const y = def.params?.y as number | undefined ?? heightAt(x, z);
  b.group.position.set(x, y, z);
  b.group.rotation.y = rot;
  if (sc !== 1) b.group.scale.multiplyScalar(sc);
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const tf = <T extends { x: number; z: number; rot?: number }>(c: T): T => ({ ...c, x: x + (c.x * cos + c.z * sin) * sc, z: z + (-c.x * sin + c.z * cos) * sc, rot: (c.rot ?? 0) + rot });
  b.colliders = b.colliders.map((c) => {
    const t = tf(c);
    if (c.r) t.r = c.r * sc;
    if (c.hw) { t.hw = c.hw * sc; t.hd = c.hd! * sc; }
    return t;
  });
  if (b.floors) b.floors = b.floors.map((f) => ({ ...tf(f), hw: f.hw * sc, hd: f.hd * sc, h: f.h * sc + y }));
  return b;
}
