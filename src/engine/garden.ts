import * as THREE from 'three';
import { M, type Built } from './architecture';
import { compact, toon } from './legends';
import { heightAt } from './terrain';
import { Tex } from './textures';
import type { Collider } from './types';

// Phase 5: personal gardens. The Field of Merit (福田) is a small walled garden of square plots. Everything is
// static and merged with the temple except the visitor's own plot (`gardenPlot`), which is rebuilt when its
// plant grows: one merged vertex-coloured mesh, plus a few water drops shown only while watering.

export const PLANT_KINDS = ['lotus', 'chrysanthemum', 'orchid', 'plum', 'peony', 'bodhi'] as const;
export type PlantKind = (typeof PLANT_KINDS)[number];
/** 0 planted · 1 sprouting · 2 growing · 3 budding · 4 flourishing */
export const MAX_STAGE = 4;

const SOIL_TOP = 0.16;
const C = {
  stem: toon(0x4f8a3c, 0.06), leaf: toon(0x5aa046, 0.08), leafDark: toon(0x3d7a35, 0.06), leafGold: toon(0xc9b24a, 0.12),
  soil: toon(0x5b3d2a, 0.03), soilDark: toon(0x46301f, 0.03), bark: toon(0x5a3e2b, 0.04),
  lotus: toon(0xf2a0bd, 0.16), lotusTip: toon(0xd9577f, 0.14), gold: toon(0xf2c94c, 0.2), orange: toon(0xe8892e, 0.15),
  mum: toon(0xf3c13a, 0.16), mumBud: toon(0x9fbf4a, 0.08), orchid: toon(0xf1e6fa, 0.18), orchidLip: toon(0x9c5bb8, 0.12),
  plum: toon(0xf28aa4, 0.18), plumBud: toon(0xc2334f, 0.12), peony: toon(0xe0538a, 0.16), peonyIn: toon(0xf6a3c2, 0.18),
  mumIn: toon(0xf7d46a, 0.18), peonyMid: toon(0xea7aa4, 0.17),
  basin: toon(0x6f9a8a, 0.08), basinRim: toon(0x58806f, 0.06), water: toon(0x4f8f99, 0.12), label: toon(0xd8c39a, 0.05),
  sand: toon(0xcbb894, 0.04), sign: toon(0xb48a5a, 0.05),
};
const DROP = new THREE.MeshBasicMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0.85 });

function part(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
// low-poly shared shapes (each plant is a few dozen of these, merged into one mesh)
const BALL = new THREE.SphereGeometry(1, 8, 6);
const ROD = new THREE.CylinderGeometry(1, 1, 1, 6);
const CONE = new THREE.ConeGeometry(1, 1, 7);
const DISC = new THREE.CylinderGeometry(1, 1, 1, 12);

/** small deterministic random numbers, so every visitor sees the same temple plantings */
function rng(seed: number) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/** a stem from (x, 0, z) up to height h, leaning by (lx, lz) at the top; returns the top point */
function stem(g: THREE.Group, x: number, z: number, h: number, r: number, lx = 0, lz = 0, mat: THREE.Material = C.stem) {
  const len = Math.hypot(h, lx, lz);
  const m = part(ROD, mat, x + lx / 2, h / 2, z + lz / 2, r, len, r);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(lx, h, lz).normalize());
  m.castShadow = false; g.add(m);
  return new THREE.Vector3(x + lx, h, z + lz);
}
/** a straight piece (stalk, branch) between two points */
function seg(g: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material) {
  const m = part(ROD, mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, r, a.distanceTo(b), r);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  m.castShadow = false; g.add(m);
}
/** a leaf: a flattened, elongated ball pointing outwards at angle a, tilted up by `up` */
function leaf(g: THREE.Group, at: THREE.Vector3, a: number, len: number, w: number, up = 0.5, mat: THREE.Material = C.leaf) {
  const m = part(BALL, mat, 0, 0, 0, w, len / 2, w * 0.22);
  const dir = new THREE.Vector3(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up));
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  m.position.copy(at).addScaledVector(dir, len / 2);
  m.castShadow = false; g.add(m);
}
/** a ring of n petals around a centre, opening by `open` (0 closed bud → 1 flat) */
function flower(g: THREE.Group, at: THREE.Vector3, n: number, len: number, w: number, open: number, mat: THREE.Material, centre?: THREE.Material, cr = len * 0.3, phase = 0) {
  for (let i = 0; i < n; i++) leaf(g, at, phase + (i / n) * Math.PI * 2, len, w, 1.35 - open * 1.1, mat);
  if (centre) g.add(part(BALL, centre, at.x, at.y + len * 0.12, at.z, cr, cr * 0.6, cr));
}
const bud = (g: THREE.Group, at: THREE.Vector3, r: number, mat: THREE.Material) => g.add(part(BALL, mat, at.x, at.y + r * 0.6, at.z, r * 0.8, r * 1.25, r * 0.8));

/** the same small parts for the plants of the visitor's own garden (sanctuary.ts) */
export const PLANT_PARTS = { part, stem, seg, leaf, flower, bud, C };

// ------------------------------------------------------------------------------------------------- the six plants
function lotus(g: THREE.Group, st: number, R: () => number) {
  // a low celadon-glazed basin of water on the soil; pads float, the flower rises on its own stalk
  g.add(part(DISC, C.basin, 0, 0.13, 0, 0.7, 0.26, 0.7));
  g.add(part(new THREE.TorusGeometry(0.7, 0.035, 5, 16), C.basinRim, 0, 0.26, 0, 1, 1, 1, Math.PI / 2));
  g.add(part(DISC, C.water, 0, 0.245, 0, 0.66, 0.02, 0.66));
  if (st === 0) return;
  const pads = [2, 3, 5, 6][st - 1];
  for (let i = 0; i < pads; i++) {
    const a = i * 2.4 + R(), r = 0.2 + R() * 0.32, s = 0.12 + st * 0.03 + R() * 0.03;
    const up = st >= 2 && i < 2; // older plants hold one or two pads up out of the water
    const y = up ? 0.42 + i * 0.12 : 0.262;
    if (up) stem(g, Math.sin(a) * r, Math.cos(a) * r, y, 0.011);
    // a pad is a shallow cone, so it reads as a cupped leaf rather than a flat coin
    g.add(part(CONE, up ? C.leafDark : C.leaf, Math.sin(a) * r, y + 0.01, Math.cos(a) * r, s, up ? -0.05 : 0.012, s, up ? 0.25 : 0, a));
  }
  if (st >= 3) {
    const top = stem(g, 0.05, -0.05, st === 3 ? 0.62 : 0.78, 0.013, 0.02, 0.03);
    if (st === 3) bud(g, top, 0.07, C.lotusTip);
    else {
      flower(g, top, 9, 0.16, 0.075, 0.55, C.lotus, C.gold, 0.045);
      flower(g, top.clone().setY(top.y + 0.02), 7, 0.12, 0.055, 0.2, C.lotusTip, undefined, 0, 0.4);
    }
  }
}
function chrysanthemum(g: THREE.Group, st: number, R: () => number) {
  const s = [0, 0.35, 0.65, 0.85, 1][st];
  for (const [x, z] of [[-0.45, -0.38], [0.42, -0.32], [-0.1, 0.42], [0.5, 0.45]]) {
    for (let i = 0; i < 7; i++) leaf(g, new THREE.Vector3(x, 0.02, z), i * 0.9 + R(), 0.2 * s + 0.04, 0.07, 0.35 + R() * 0.4, i % 2 ? C.leaf : C.leafDark);
    if (st < 2) continue;
    for (let i = 0; i < 4; i++) {
      const a = i * 1.6 + R();
      const top = stem(g, x, z, 0.16 + st * 0.06 + R() * 0.06, 0.012, Math.sin(a) * 0.12, Math.cos(a) * 0.12);
      // leaves climb the stem, so the clump reads as a bush
      leaf(g, top.clone().multiplyScalar(0.55).setY(top.y * 0.55), a + 1.5, 0.09, 0.045, 0.4, C.leafDark);
      if (st === 2) leaf(g, top, a, 0.08, 0.04, 0.6, C.leaf);
      else if (st === 3) bud(g, top, 0.045, C.mumBud);
      else { flower(g, top, 14, 0.085, 0.022, 0.7, C.mum, undefined); flower(g, top.clone().setY(top.y + 0.015), 9, 0.055, 0.02, 0.35, C.mumIn, C.orange, 0.025); }
    }
  }
}
function orchid(g: THREE.Group, st: number, R: () => number) {
  const s = [0, 0.35, 0.65, 0.85, 1][st];
  for (const [x, z] of [[-0.42, 0.12], [0.4, -0.2], [0.05, 0.45]]) {
    for (let i = 0; i < 9; i++) leaf(g, new THREE.Vector3(x, 0.01, z), i * 0.7 + R() * 0.4, 0.5 * s + 0.05, 0.035, 0.6 + R() * 0.45, i % 3 ? C.leaf : C.leafDark);
    if (st < 3) continue;
    // an arching flower spike with blooms along its outer half
    const pts = [0, 0.2, 0.4, 0.6, 0.8, 1].map((f) => new THREE.Vector3(x + f * 0.28, 0.08 + Math.sin(f * 2.2) * 0.5, z + f * 0.06));
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], len = a.distanceTo(b);
      const m = part(ROD, C.stem, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, 0.007, len, 0.007);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); m.castShadow = false; g.add(m);
    }
    for (let i = 2; i < pts.length; i++) {
      if (st === 3) bud(g, pts[i], 0.025, C.orchidLip);
      else flower(g, pts[i].clone().setY(pts[i].y - 0.02), 5, 0.065, 0.032, 0.85, C.orchid, C.orchidLip, 0.02, i);
    }
  }
}
function plum(g: THREE.Group, st: number, R: () => number) {
  // a low, gnarled little tree that blooms on bare branches
  for (let i = 0; i < 6; i++) leaf(g, new THREE.Vector3((R() - 0.5) * 1.3, 0.01, (R() - 0.5) * 1.3), R() * 6, 0.1, 0.05, 0.3, C.leafDark); // moss tufts
  if (st === 0) return;
  const h = [0, 0.3, 0.6, 0.85, 1.0][st];
  // the trunk bends once, the way old plum trees do
  const trunk = new THREE.Vector3(0.07, h * 0.55, -0.05), top = new THREE.Vector3(-0.05, h, 0.02);
  seg(g, new THREE.Vector3(), trunk, 0.025 + st * 0.006, C.bark);
  seg(g, trunk, top, 0.018 + st * 0.004, C.bark);
  const tips: THREE.Vector3[] = [top];
  const branch = (from: THREE.Vector3, a: number, len: number, r: number, rise = 0.55) => {
    const dir = new THREE.Vector3(Math.sin(a), rise, Math.cos(a)).normalize();
    const m = part(ROD, C.bark, 0, 0, 0, r, len, r);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); m.position.copy(from).addScaledVector(dir, len / 2); m.castShadow = false; g.add(m);
    return from.clone().addScaledVector(dir, len);
  };
  if (st >= 2) for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + R() * 0.4, from = new THREE.Vector3(trunk.x * 0.8, h * (0.45 + i * 0.1), trunk.z * 0.8);
    const end = branch(from, a, 0.2 + st * 0.07, 0.014);
    tips.push(end);
    if (st >= 3) tips.push(branch(end, a + 0.7, 0.12 + st * 0.03, 0.008, 0.9));
  }
  for (const tp of tips) {
    const n = st === 4 ? 6 : st === 3 ? 4 : 2;
    for (let i = 0; i < n; i++) {
      const p = tp.clone().add(new THREE.Vector3((R() - 0.5) * 0.16, -R() * 0.14, (R() - 0.5) * 0.16));
      if (st <= 2) leaf(g, p, R() * 6, 0.08, 0.035, 0.5, C.leaf);
      else if (st === 3) bud(g, p, 0.025, C.plumBud);
      else flower(g, p, 5, 0.045, 0.032, 0.9, i % 3 ? C.plum : C.plumBud, C.gold, 0.014, i);
    }
  }
}
function peony(g: THREE.Group, st: number, R: () => number) {
  const s = [0, 0.35, 0.65, 0.85, 1][st];
  for (const [x, z] of [[-0.4, -0.25], [0.42, -0.2], [0, 0.42]]) {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + R() * 0.3;
      const top = stem(g, x, z, 0.12 + 0.25 * s, 0.012, Math.sin(a) * 0.12 * s, Math.cos(a) * 0.12 * s);
      for (const d of [-0.5, 0, 0.5]) leaf(g, top, a + d, 0.16 * s + 0.03, 0.07 * s + 0.02, 0.35, i % 2 ? C.leafDark : C.leaf);
    }
    if (st < 3) continue;
    for (let i = 0; i < 2; i++) {
      const top = stem(g, x + (i - 0.5) * 0.16, z + (R() - 0.5) * 0.1, 0.46 + R() * 0.08, 0.012);
      if (st === 3) bud(g, top, 0.06, C.peony);
      else {
        // layered, ruffled bloom: an outer cup, a middle ring and a pale heart
        flower(g, top, 10, 0.15, 0.085, 0.55, C.peony);
        flower(g, top.clone().setY(top.y + 0.025), 8, 0.11, 0.07, 0.3, C.peonyMid, undefined, 0, 0.3);
        flower(g, top.clone().setY(top.y + 0.045), 6, 0.07, 0.05, 0.1, C.peonyIn, C.gold, 0.025, 0.6);
      }
    }
  }
}
function bodhi(g: THREE.Group, st: number, R: () => number) {
  if (st === 0) return;
  const h = [0, 0.35, 0.75, 1.1, 1.4][st];
  const top = stem(g, 0, 0, h, 0.018 + st * 0.007, -0.04, 0.05, C.bark);
  // short twigs around the crown, each with a few heart-shaped leaves hanging on their long "drip tips"
  const twigs = [0, 2, 5, 8, 11][st];
  if (st === 1) for (let i = 0; i < 4; i++) leaf(g, top, i * 1.6, 0.1, 0.055, 0.2, C.leaf);
  for (let i = 0; i < twigs; i++) {
    const a = i * 2.4 + R() * 0.5, y = h * (0.5 + 0.5 * (i / Math.max(1, twigs - 1)));
    const dir = new THREE.Vector3(Math.sin(a), 0.35, Math.cos(a)).normalize(), len = 0.12 + st * 0.05;
    const from = new THREE.Vector3(-0.04 * (y / h), y, 0.05 * (y / h));
    const m = part(ROD, C.bark, 0, 0, 0, 0.008, len, 0.008);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); m.position.copy(from).addScaledVector(dir, len / 2); m.castShadow = false; g.add(m);
    const end = from.clone().addScaledVector(dir, len);
    for (let k = 0; k < 4; k++) leaf(g, end.clone().addScaledVector(dir, -k * len * 0.25), a + (k - 1.5) * 0.9, 0.12, 0.06, -0.15 + R() * 0.35, st === 4 && (i + k) % 6 === 0 ? C.leafGold : (i + k) % 2 ? C.leaf : C.leafDark);
  }
}
const PLANTS: Record<PlantKind, (g: THREE.Group, st: number, R: () => number) => void> = { lotus, chrysanthemum, orchid, plum, peony, bodhi };

/** One plot's plant at a stage, standing on the soil (local y = 0 is the soil top). */
export function plantGroup(kind: PlantKind, stage: number, seed = 7) {
  const g = new THREE.Group();
  const st = Math.max(0, Math.min(MAX_STAGE, Math.round(stage)));
  // freshly planted: a small mound of dark soil (the lotus waits in its basin) and a bamboo marker
  if (st === 0 && kind !== 'lotus') g.add(part(BALL, C.soilDark, 0, 0, 0, 0.32, 0.07, 0.32));
  PLANTS[kind](g, st, rng(seed * 97 + st));
  if (st === 0) g.add(part(ROD, C.label, 0.55, 0.18, 0.55, 0.015, 0.36, 0.015));
  g.position.y = SOIL_TOP;
  if (kind !== 'lotus') g.scale.setScalar(1.15);
  return g;
}

// ------------------------------------------------------------------------------------------------- the garden
interface GardenParams { plots?: [number, number][]; gate?: [number, number]; mine?: number; jar?: [number, number]; fence?: [number, number, number, number]; gateGap?: number; /** a way out through the east fence: [z, half width] */ east?: [number, number] }

/** World-space builder: fence, gate with its 福田 plaque, gravel ground, every plot and the temple's own plantings. */
export function meritGarden(p: GardenParams): Built {
  const group = new THREE.Group();
  const colliders: Collider[] = [];
  const [x0, z0, x1, z1] = p.fence ?? [51.4, 47.5, 66.4, 61.5];
  // gravel ground following the slope
  const gw = x1 - x0, gd = z1 - z0;
  const gravel = new THREE.PlaneGeometry(gw, gd, 12, 10); gravel.rotateX(-Math.PI / 2);
  const gp = gravel.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < gp.count; i++) gp.setY(i, heightAt(gp.getX(i) + (x0 + x1) / 2, gp.getZ(i) + (z0 + z1) / 2) + 0.04);
  gravel.computeVertexNormals();
  const gm = new THREE.Mesh(gravel, C.sand); gm.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); gm.receiveShadow = true; group.add(gm);

  // plots: stone kerb, dark soil, and the temple's plantings in every plot but the visitor's own
  const R = rng(4242);
  (p.plots ?? []).forEach(([x, z], i) => {
    const y = heightAt(x, z);
    const plot = new THREE.Group(); plot.position.set(x, y, z); group.add(plot);
    plot.add(part(new THREE.BoxGeometry(2.0, SOIL_TOP + 0.06, 2.0), C.soil, 0, (SOIL_TOP + 0.06) / 2 - 0.06, 0));
    for (const [kx, kz, w, d] of [[0, -1.06, 2.24, 0.12], [0, 1.06, 2.24, 0.12], [-1.06, 0, 0.12, 2.0], [1.06, 0, 0.12, 2.0]]) plot.add(part(new THREE.BoxGeometry(w, 0.26, d), M.stone, kx, 0.07, kz));
    colliders.push({ x, z, hw: 1.15, hd: 1.15 });
    if (i === p.mine) {
      // the visitor's own plot is marked by a small wooden sign on a stake at its front corner
      plot.add(part(new THREE.BoxGeometry(0.05, 0.7, 0.05), C.sign, 0.85, 0.35, -1.15));
      plot.add(part(new THREE.BoxGeometry(0.42, 0.26, 0.04), C.sign, 0.85, 0.62, -1.16));
      plot.add(part(new THREE.BoxGeometry(0.34, 0.03, 0.01), C.soilDark, 0.85, 0.66, -1.185));
      plot.add(part(new THREE.BoxGeometry(0.26, 0.03, 0.01), C.soilDark, 0.85, 0.59, -1.185));
      return;
    }
    const kind = PLANT_KINDS[(i * 5 + 1) % PLANT_KINDS.length];
    const stage = 2 + Math.floor(R() * 3);
    const pg = plantGroup(kind, stage, i + 3); pg.rotation.y = R() * Math.PI * 2; plot.add(pg);
  });

  // a low wooden fence with a gap for the gate in the north side
  const [gx, gz] = p.gate ?? [(x0 + x1) / 2, z0];
  const gap = p.gateGap ?? 3;
  const fence = (ax: number, az: number, bx: number, bz: number) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 1.6)), rot = Math.atan2(bx - ax, bz - az);
    for (let k = 0; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n;
      group.add(part(new THREE.BoxGeometry(0.12, 0.95, 0.12), M.wood, x, heightAt(x, z) + 0.47, z));
    }
    for (const h of [0.42, 0.8]) {
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      const r = part(new THREE.BoxGeometry(0.06, 0.07, len), M.wood, mx, heightAt(mx, mz) + h, mz); r.rotation.y = rot; group.add(r);
    }
    colliders.push({ x: (ax + bx) / 2, z: (az + bz) / 2, hw: 0.1, hd: len / 2, rot });
  };
  fence(x0, z0, gx - gap / 2, z0); fence(gx + gap / 2, z0, x1, z0);
  if (p.east) { fence(x1, z0, x1, p.east[0] - p.east[1]); fence(x1, p.east[0] + p.east[1], x1, z1); } else fence(x1, z0, x1, z1);
  fence(x1, z1, x0, z1); fence(x0, z1, x0, z0);

  // the gate: two red posts, a lintel, a little tiled roof and the plaque 福田 ("field of merit") on both faces
  const gy = heightAt(gx, gz);
  const gate = new THREE.Group(); gate.position.set(gx, gy, gz); group.add(gate);
  for (const s of [-1, 1]) {
    gate.add(part(new THREE.CylinderGeometry(0.13, 0.15, 2.7, 10), M.red, s * gap / 2, 1.35, 0));
    gate.add(part(new THREE.BoxGeometry(0.42, 0.3, 0.42), M.stone, s * gap / 2, 0.15, 0));
    colliders.push({ x: gx + s * gap / 2, z: gz, r: 0.25 });
  }
  gate.add(part(new THREE.BoxGeometry(gap + 0.7, 0.2, 0.24), M.red, 0, 2.55, 0));
  gate.add(part(new THREE.BoxGeometry(gap + 0.4, 0.12, 0.2), M.red, 0, 2.15, 0));
  for (const s of [-1, 1]) gate.add(part(new THREE.BoxGeometry(gap + 1.3, 0.07, 0.7), M.roofDark, 0, 2.86, s * 0.27, 1, 1, 1, s * 0.42, 0, 0));
  gate.add(part(new THREE.BoxGeometry(gap + 1.4, 0.12, 0.12), M.roofDark, 0, 3.0, 0));
  const plq = new THREE.MeshStandardMaterial({ map: Tex.plaque('福田'), roughness: 0.6 }); plq.name = 'gardenPlaque';
  for (const s of [-1, 1]) {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.42), plq);
    pl.position.set(0, 2.35, s * 0.125); pl.rotation.y = s > 0 ? 0 : Math.PI; gate.add(pl);
  }

  // the water jar (水缸) with a wooden ladle, where visitors fill their dipper
  const [jx, jz] = p.jar ?? [x1 - 1.2, z0 + 1.1];
  const jar = new THREE.Group(); jar.position.set(jx, heightAt(jx, jz), jz); group.add(jar);
  jar.add(part(new THREE.CylinderGeometry(0.42, 0.32, 0.72, 14), toon(0x6b4a2e, 0.06), 0, 0.36, 0));
  jar.add(part(new THREE.TorusGeometry(0.42, 0.04, 6, 14), toon(0x7d5735, 0.06), 0, 0.72, 0, 1, 1, 1, Math.PI / 2));
  jar.add(part(DISC, C.water, 0, 0.66, 0, 0.39, 0.01, 0.39));
  jar.add(part(ROD, M.wood, 0.12, 0.82, 0, 0.018, 0.6, 0.018, 0, 0, 0.9));
  jar.add(part(new THREE.CylinderGeometry(0.07, 0.06, 0.08, 8), M.wood, -0.12, 0.7, 0));
  colliders.push({ x: jx, z: jz, r: 0.5 });
  return { group, colliders };
}

/** The visitor's own plot: the plant they chose at the stage they reached, and water drops while watering. */
export function gardenPlot(): Built {
  const group = new THREE.Group();
  let plant: THREE.Object3D | null = null;
  let state = '';
  const N = 14;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 6, 4), DROP, N);
  drops.userData.dynamic = true; drops.visible = false; drops.frustumCulled = false; group.add(drops);
  const seeds = Array.from({ length: N }, (_, i) => ({ ph: i / N, x: Math.sin(i * 2.4) * 0.35, z: Math.cos(i * 2.4) * 0.35 }));
  const tm = new THREE.Matrix4();
  let pourUntil = 0, clock = 0;
  const api = {
    /** show a plant (or none); rebuilt only when kind or stage changes */
    show(kind: PlantKind | null, stage = 0) {
      const key = kind ? `${kind}:${stage}` : '';
      if (key === state) return;
      state = key;
      if (plant) { group.remove(plant); plant.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); plant = null; }
      if (!kind) return;
      const g = plantGroup(kind, stage, 11);
      compact(g);
      g.userData.kind = kind; g.userData.stage = stage;
      plant = g; group.add(g);
    },
    pour(seconds = 2.5) { pourUntil = clock + seconds; drops.visible = true; },
    state: () => state,
    tris() { let n = 0; plant?.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return Math.round(n); },
  };
  const update = (t: number) => {
    clock = t;
    if (!drops.visible) return;
    if (t > pourUntil) { drops.visible = false; return; }
    for (let i = 0; i < N; i++) {
      const s = seeds[i], f = (t * 1.6 + s.ph) % 1;
      tm.makeTranslation(s.x * (1 - f * 0.3), SOIL_TOP + 1.1 - f * 1.0, s.z * (1 - f * 0.3));
      drops.setMatrixAt(i, tm);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
  return { group, colliders: [], update, api };
}

export const GARDEN_BUILDERS = { meritGarden, gardenPlot };
