import * as THREE from 'three';
import { BUILDERS, M, type Built } from './architecture';
import { PLANT_PARTS, plantGroup, type PlantKind } from './garden';
import { SPECIES, buildForest, rng } from './foliage';
import { compact, toon } from './legends';
import { heightAt } from './terrain';
import { Tex } from './textures';
import type { Collider } from './types';

// The visitor's own garden (我的心灵花园), beside the Field of Merit: a level walled lawn behind a moon gate. The wall
// is static and merged with the temple; what grows and stands inside is one arrangement (`GardenLayout`) that can be
// shown, changed and shown again. All trees of a garden are one forest, everything else is merged, so a full garden
// costs about twenty draw calls.

export const SANCT = { x: 80, z: 57.5, half: 11, level: 0.35, gate: 2.7, gateR: 1.3 };

export const PLANTS = ['bodhi', 'cherry', 'ginkgo', 'maple', 'bamboo', 'lotus', 'chrysanthemum', 'orchid', 'jasmine', 'peony'] as const;
export const DECORATIONS = ['lantern', 'stones', 'bench', 'pot', 'bridge', 'steps', 'water', 'fence', 'pavilion'] as const;
/** the garden's own ground features: one pond, and lengths of pathway */
export const GROUNDS = ['pond', 'path'] as const;
/** given, not chosen: the lantern of a thirty-day journey */
export const KEEPSAKES = ['milestone'] as const;
export type SancKind = (typeof PLANTS)[number] | (typeof DECORATIONS)[number] | (typeof GROUNDS)[number] | (typeof KEEPSAKES)[number];
export const KINDS: SancKind[] = [...PLANTS, ...DECORATIONS, ...GROUNDS, ...KEEPSAKES];
export const isPlant = (k: string) => (PLANTS as readonly string[]).includes(k);
const isTree = (k: string) => k === 'bodhi' || k === 'cherry' || k === 'ginkgo' || k === 'maple';

/** One thing in a garden: kind, place (metres east and south of the garden's centre), turn (radians), day it was placed. */
export interface GardenItem { k: SancKind; x: number; z: number; r: number; d: string }
export interface GardenLayout { v: 1; items: GardenItem[] }
export const MAX_ITEMS = 48;

/** The first day of each visual stage. These are stages of this virtual garden, not real growing times. */
export const STAGE_DAYS = [1, 7, 30, 90, 180, 365];
/** `elapsed` whole days since planting; the day of planting is day 1 */
export const stageAt = (elapsed: number) => { const day = Math.max(1, elapsed + 1); let s = 0; STAGE_DAYS.forEach((d, i) => { if (day >= d) s = i; }); return s; };

// ------------------------------------------------------------------------------------------------- places and overlaps
const POND_R = 2.1;
interface Shape { /** ground it covers: circles [along x, along z, radius] before turning */ foot: [number, number, number][]; /** how tall and wide it is to a fingertip */ h: number; pick: number; solid?: boolean }
const line = (n: number, step: number, r: number, along: 'x' | 'z' = 'x') => Array.from({ length: n }, (_, i) => { const v = (i - (n - 1) / 2) * step; return (along === 'x' ? [v, 0, r] : [0, v, r]) as [number, number, number]; });
export const SHAPES: Record<SancKind, Shape> = {
  bodhi: { foot: [[0, 0, 1.1]], h: 4.4, pick: 1.1 }, cherry: { foot: [[0, 0, 1]], h: 3.4, pick: 1 }, ginkgo: { foot: [[0, 0, 0.9]], h: 4, pick: 0.9 }, maple: { foot: [[0, 0, 0.9]], h: 3, pick: 0.9 },
  bamboo: { foot: [[0, 0, 0.8]], h: 3.6, pick: 0.8 }, lotus: { foot: [[0, 0, 0.45]], h: 0.6, pick: 0.5 },
  chrysanthemum: { foot: [[0, 0, 0.6]], h: 0.7, pick: 0.65 }, orchid: { foot: [[0, 0, 0.6]], h: 0.8, pick: 0.65 }, jasmine: { foot: [[0, 0, 0.6]], h: 1.1, pick: 0.65 }, peony: { foot: [[0, 0, 0.6]], h: 0.8, pick: 0.65 },
  lantern: { foot: [[0, 0, 0.45]], h: 1.9, pick: 0.45, solid: true }, stones: { foot: [[0, 0, 0.75]], h: 0.8, pick: 0.8, solid: true }, bench: { foot: line(3, 0.75, 0.42), h: 0.6, pick: 0.75, solid: true },
  pot: { foot: [[0, 0, 0.35]], h: 0.8, pick: 0.4, solid: true }, bridge: { foot: line(5, 1.05, 0.72, 'z'), h: 0.9, pick: 1.4 }, steps: { foot: line(5, 0.72, 0.36), h: 0.08, pick: 1.4 },
  water: { foot: [[0, 0, 0.75]], h: 0.9, pick: 0.75, solid: true }, fence: { foot: line(9, 0.36, 0.2), h: 0.9, pick: 1, solid: true }, pavilion: { foot: [[0, 0, 2.15]], h: 3.6, pick: 1.8 },
  pond: { foot: [[0, 0, POND_R + 0.2]], h: 0.12, pick: 2 }, path: { foot: line(5, 1, 0.55), h: 0.08, pick: 1.6 }, milestone: { foot: [[0, 0, 0.45]], h: 1.6, pick: 0.45, solid: true },
};
/** turn a local point the way three.js turns an object about y */
const turned = (x: number, z: number, r: number): [number, number] => [x * Math.cos(r) + z * Math.sin(r), -x * Math.sin(r) + z * Math.cos(r)];
export const footprint = (i: { k: SancKind; x: number; z: number; r: number }) => SHAPES[i.k].foot.map(([fx, fz, fr]) => { const [x, z] = turned(fx, fz, i.r); return [i.x + x, i.z + z, fr] as [number, number, number]; });
const near = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
/** a bridge spans the pond when it is centred over it: both of its ends then stand on land */
const spans = (b: GardenItem, pond: GardenItem) => near(b, pond) < 0.45;
/** what lies in or over a pond and moves with it */
export const inPond = (i: GardenItem, pond: GardenItem) => i !== pond && ((i.k === 'lotus' && near(i, pond) < POND_R) || (i.k === 'bridge' && spans(i, pond)));

export type Refusal = 'edge' | 'gate' | 'overlap' | 'needsPond' | 'pond' | null;
/** why this thing cannot stand here among the others (null: it can) */
export function refusal(it: GardenItem, others: GardenItem[]): Refusal {
  const foot = footprint(it), lim = SANCT.half - 0.45, pond = others.find((o) => o.k === 'pond');
  if (foot.some(([x, z, r]) => Math.abs(x) + r > lim || Math.abs(z) + r > lim)) return 'edge';
  // the way in stays open: only things laid flat on the ground may lie there
  if (it.k !== 'path' && it.k !== 'steps' && foot.some(([x, z, r]) => Math.hypot(x + SANCT.half, z - SANCT.gate) < 2.3 + r)) return 'gate';
  if (it.k === 'lotus' && !(pond && near(it, pond) < POND_R - 0.55)) return 'needsPond';
  for (const o of others) {
    if (o.k === 'pond' && it.k === 'lotus') continue;
    if (o.k === 'pond' && it.k === 'bridge' && spans(it, o)) continue;
    if (it.k === 'pond' && inPond(o, it)) continue;
    for (const [ax, az, ar] of foot) for (const [bx, bz, br] of footprint(o)) if (Math.hypot(ax - bx, az - bz) < ar + br - 0.02) return o.k === 'pond' || it.k === 'pond' ? 'pond' : 'overlap';
  }
  return null;
}
/** the nearest free place to a wanted one (null when the garden has no room for it) */
export function freeSpot(it: GardenItem, others: GardenItem[]): GardenItem | null {
  const pond = others.find((o) => o.k === 'pond');
  if (it.k === 'lotus' && pond) it = { ...it, x: pond.x, z: pond.z };
  if (it.k === 'bridge' && pond) for (let q = 0; q < 8; q++) { const c = { ...it, x: pond.x, z: pond.z, r: (q * Math.PI) / 8 }; if (!refusal(c, others)) return c; }
  for (let r = 0; r <= 16; r += 0.4) { const n = r ? Math.ceil(r * 8) : 1; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, c = { ...it, x: it.x + Math.cos(a) * r, z: it.z + Math.sin(a) * r }; if (!refusal(c, others)) return c; } }
  return null;
}

/** A garden as one short line of text (about 14 letters a thing), for sharing and for the family room. */
const EPOCH = Date.parse('2026-01-01T00:00:00Z');
export const pack = (l: GardenLayout) => 'g1;' + l.items.map((i) => [KINDS.indexOf(i.k), Math.round(i.x * 100), Math.round(i.z * 100), Math.round(i.r * 100), Math.round((Date.parse(i.d + 'T00:00:00Z') - EPOCH) / 864e5)].map((n) => n.toString(36)).join(',')).join(';');
export function unpack(s: unknown): GardenLayout | null {
  if (typeof s !== 'string' || !/^g1;[-0-9a-z,;]*$/.test(s) || s.length > 4000) return null;
  return clean({ v: 1, items: s.slice(3).split(';').filter(Boolean).map((p) => { const [k, x, z, r, d] = p.split(',').map((n) => parseInt(n, 36)); return { k: KINDS[k], x: x / 100, z: z / 100, r: r / 100, d: Number.isFinite(d) && Math.abs(d) < 40000 ? new Date(EPOCH + d * 864e5).toISOString().slice(0, 10) : '' }; }) });
}
/** a layout from storage or from someone else, with anything unreadable left out */
export function clean(v: unknown): GardenLayout | null {
  const o = v as GardenLayout | null; if (!o || typeof o !== 'object' || !Array.isArray(o.items)) return null;
  const lim = SANCT.half, ok = (i: GardenItem) => !!i && KINDS.includes(i.k) && [i.x, i.z, i.r].every(Number.isFinite) && Math.abs(i.x) <= lim && Math.abs(i.z) <= lim && /^\d{4}-\d{2}-\d{2}$/.test(i.d) && Number.isFinite(Date.parse(i.d));
  return { v: 1, items: o.items.filter(ok).slice(0, MAX_ITEMS).map(({ k, x, z, r, d }) => ({ k, x, z, r, d })) };
}

/** The first garden: a young Bodhi tree, a small lotus pond, three plants, a stone bench and a pathway. */
export function starter(today: string, weekAgo: string): GardenLayout {
  const i = (k: SancKind, x: number, z: number, r = 0, d = today): GardenItem => ({ k, x, z, r, d });
  return { v: 1, items: [i('path', -7.6, 2.7), i('path', -2.45, 2.7), i('pond', 3.6, -1.4), i('lotus', 4.6, -2.35), i('bodhi', -2.6, -4.2, 0.4, weekAgo), i('bench', 3.4, 2.3, Math.PI), i('chrysanthemum', -5.4, 5.4), i('orchid', -3.4, 5.9, 0.6), i('peony', -1.4, 5.4, 1.1)] };
}

// ------------------------------------------------------------------------------------------------- models
const { part, stem, seg, leaf, flower, bud, C } = PLANT_PARTS;
const GLOW = new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffb050, emissiveIntensity: 0.2, roughness: 0.7 });
const T = {
  white: toon(0xfffaf0, 0.2), wall: toon(0xf3ecdc, 0.34), culm: toon(0x7aa348, 0.08), culmDark: toon(0x5f8a3c, 0.06), pale: toon(0xcfc8b8, 0.04), slab: toon(0xb9b2a4, 0.04), slabDark: toon(0xa29b8d, 0.04), moss: toon(0x6f9450, 0.05),
  glaze: toon(0x3f6f8c, 0.08), glazeRim: toon(0x5f8fa8, 0.08), rail: toon(0xa8392a, 0.08), deck: toon(0x9a6a42, 0.05), pond: toon(0x3c8290, 0.16), pondDeep: toon(0x2f6c7c, 0.12), wood: toon(0x8a6440, 0.05), gold: toon(0xe9b83e, 0.22), petal: toon(0xf6b2c8, 0.2),
};
const cyl = (rt: number, rb: number, h: number, n = 10) => new THREE.CylinderGeometry(rt, rb, h, n);
const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const BALL = new THREE.SphereGeometry(1, 8, 6), ROCK = new THREE.DodecahedronGeometry(1, 0);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type Maker = (g: THREE.Group, stage: number, R: () => number) => void;

const flowerBed = (kind: PlantKind): Maker => (g, st) => {
  g.add(part(BALL, C.soilDark, 0, 0, 0, 0.56, 0.055, 0.56));
  const put = (s: number, k: number, x = 0, z = 0, a = 0) => { const p = plantGroup(kind, s, 11 + a); p.position.set(x, 0.03, z); p.scale.setScalar(k); p.rotation.y = a; g.add(p); };
  put([1, 2, 3, 4, 4, 4][st], [0.62, 0.72, 0.8, 0.86, 0.9, 0.92][st]);
  if (st >= 4) put(4, 0.62, 0.22, 0.16, 2);
  if (st >= 5) { put(4, 0.66, -0.24, 0.12, 4); put(4, 0.6, 0.02, -0.26, 5); }
};
const bamboo: Maker = (g, st, R) => {
  g.add(part(BALL, C.soilDark, 0, 0, 0, 0.62, 0.05, 0.62));
  const n = [2, 3, 5, 7, 9, 12][st], h = [0.35, 0.8, 1.6, 2.5, 3.1, 3.6][st];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + R() * 0.4, r = 0.1 + 0.42 * Math.sqrt(i / n), hh = h * (0.72 + R() * 0.28), x = Math.sin(a) * r, z = Math.cos(a) * r, th = 0.018 + st * 0.005;
    const top = stem(g, x, z, hh, th, Math.sin(a) * hh * 0.07, Math.cos(a) * hh * 0.07, i % 3 ? T.culm : T.culmDark);
    for (let k = 1; k < 5; k++) { const p = V(x, 0, z).lerp(top, k / 5); g.add(part(cyl(1, 1, 0.02, 6), T.culmDark, p.x, p.y, p.z, th * 1.35, 1, th * 1.35)); }
    const L = 0.16 + st * 0.05;
    for (let k = 0; k < 4 + st * 2; k++) leaf(g, V(x, 0, z).lerp(top, 0.45 + 0.55 * ((k + 1) / (4 + st * 2))), k * 2.1 + a, L * (0.8 + R() * 0.5), 0.05 + st * 0.006, -0.15 + R() * 0.7, k % 3 ? C.leaf : C.leafDark);
  }
};
const jasmine: Maker = (g, st, R) => {
  g.add(part(BALL, C.soilDark, 0, 0, 0, 0.5, 0.05, 0.5));
  const h = [0.16, 0.3, 0.5, 0.72, 0.9, 1.05][st], n = [3, 6, 10, 15, 20, 26][st];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + R() * 0.3, f = (i + 0.5) / n, w = 0.08 + st * 0.075, hh = h * (0.45 + 0.55 * f), lx = Math.sin(a) * w * (1.25 - f * 0.7), lz = Math.cos(a) * w * (1.25 - f * 0.7);
    const top = stem(g, lx * 0.2, lz * 0.2, hh, 0.009, lx, lz, i % 3 ? C.stem : C.bark);
    for (let k = 0; k < 4; k++) leaf(g, V(lx * 0.2, 0, lz * 0.2).lerp(top, 0.4 + k * 0.2), a + k * 1.9, 0.09 + st * 0.012, 0.042, 0.2 + R() * 0.4, k % 2 ? C.leaf : C.leafDark);
    if (st === 2 && i % 2) bud(g, top, 0.028, T.white);
    if (st >= 3) flower(g, top.clone().setY(top.y + 0.02), 5, 0.075, 0.034, 0.85, T.white, C.mumIn, 0.014, a);
    if (st >= 4 && i % 2) flower(g, V(lx * 0.2, 0, lz * 0.2).lerp(top, 0.7).add(V(lx * 0.3, 0.05, lz * 0.3)), 5, 0.065, 0.03, 0.8, T.white, C.mumIn, 0.012, a);
  }
};
/** on the pond: leaves lie on the water, blossoms stand above it (local y = 0 is the ground, water is at WATER_Y) */
const WATER_Y = 0.07;
const lotus: Maker = (g, st, R) => {
  const pads = [1, 3, 4, 5, 7, 8][st];
  for (let i = 0; i < pads; i++) {
    const a = i * 2.4 + R(), r = i ? 0.16 + R() * 0.26 : 0, s = 0.09 + Math.min(st, 4) * 0.028 + R() * 0.02, up = st >= 3 && i % 3 === 2, y = up ? 0.26 + R() * 0.12 : WATER_Y + 0.02;
    if (up) stem(g, Math.sin(a) * r, Math.cos(a) * r, y, 0.011);
    g.add(part(new THREE.ConeGeometry(1, 1, 9), i % 2 ? C.leafDark : C.leaf, Math.sin(a) * r, y + 0.006, Math.cos(a) * r, s, up ? -0.05 : 0.014, s, up ? 0.2 : 0, a));
  }
  const bloom = (x: number, z: number, h: number, k: number, open: boolean) => {
    const top = stem(g, x, z, h, 0.012, 0.02, 0.02); if (!open) { bud(g, top, 0.06, C.lotusTip); return; }
    flower(g, top, 9, 0.17 * k, 0.075 * k, 0.6, C.lotus, C.gold, 0.045 * k); flower(g, top.clone().setY(top.y + 0.02), 7, 0.13 * k, 0.055 * k, 0.25, C.lotusTip, undefined, 0, 0.4);
  };
  if (st === 2) bloom(0.06, -0.04, 0.34, 1, false);
  if (st >= 3) bloom(0.06, -0.04, 0.42, 1, true);
  if (st >= 4) bloom(-0.22, 0.16, 0.36, 0.9, true);
  if (st >= 5) { bloom(0.26, 0.2, 0.3, 0.8, true); bloom(-0.1, -0.27, 0.5, 1, false); }
};
const rock = (g: THREE.Group, x: number, z: number, sx: number, sy: number, sz: number, a: number, mat = T.pale) => g.add(part(ROCK, mat, x, sy * 0.42, z, sx, sy, sz, 0, a, 0));
const lanternModel = (g: THREE.Group, k: number, body: THREE.Material, roof: THREE.Material) => {
  g.add(part(cyl(0.4, 0.46, 0.2, 6), body, 0, 0.1 * k, 0, k, k, k), part(cyl(0.13, 0.16, 0.85, 8), body, 0, 0.62 * k, 0, k, k, k), part(cyl(0.33, 0.24, 0.14, 6), body, 0, 1.1 * k, 0, k, k, k),
    part(cyl(0.22, 0.22, 0.36, 6), GLOW, 0, 1.35 * k, 0, k, k, k), part(new THREE.ConeGeometry(0.47, 0.32, 6), roof, 0, 1.68 * k, 0, k, k, k), part(BALL, roof, 0, 1.88 * k, 0, 0.075 * k, 0.09 * k, 0.075 * k));
};
const MODELS: Record<Exclude<SancKind, 'bodhi' | 'cherry' | 'ginkgo' | 'maple'>, Maker> = {
  bamboo, lotus, jasmine, chrysanthemum: flowerBed('chrysanthemum'), orchid: flowerBed('orchid'), peony: flowerBed('peony'),
  lantern: (g) => lanternModel(g, 1, M.stonePlain, M.stonePlain),
  milestone: (g) => { lanternModel(g, 0.82, T.gold, T.gold); for (let i = 0; i < 10; i++) leaf(g, V(0, 0.02, 0), (i / 10) * Math.PI * 2, 0.42, 0.12, 0.3, i % 2 ? T.petal : C.lotus); },
  stones: (g) => { rock(g, -0.12, 0.05, 0.46, 0.62, 0.36, 0.4); rock(g, 0.38, -0.12, 0.28, 0.32, 0.26, 1.2, T.slab); rock(g, 0.18, 0.4, 0.2, 0.18, 0.22, 2.1, T.slabDark); g.add(part(BALL, T.moss, -0.2, 0.02, 0.36, 0.3, 0.05, 0.2), part(BALL, T.moss, -0.1, 0.55, 0.05, 0.22, 0.05, 0.18)); },
  bench: (g) => { g.add(part(box(2, 0.13, 0.56), M.stonePlain, 0, 0.47, 0)); for (const x of [-0.72, 0.72]) g.add(part(box(0.2, 0.41, 0.46), M.stonePlain, x, 0.205, 0)); },
  pot: (g, _s, R) => { g.add(part(cyl(0.27, 0.19, 0.36, 14), T.glaze, 0, 0.18, 0), part(new THREE.TorusGeometry(0.27, 0.03, 6, 16), T.glazeRim, 0, 0.36, 0, 1, 1, 1, Math.PI / 2), part(cyl(0.25, 0.25, 0.02, 12), C.soilDark, 0, 0.345, 0));
    for (let i = 0; i < 9; i++) { const a = i * 2.4, top = stem(g, 0, 0, 0.34 + 0.18 + R() * 0.16, 0.008, Math.sin(a) * 0.17, Math.cos(a) * 0.17); leaf(g, top.clone().multiplyScalar(0.8), a + 1, 0.12, 0.05, 0.3); flower(g, top, 6, 0.07, 0.035, 0.8, i % 2 ? C.peonyIn : C.mum, C.gold, 0.02, a); } },
  bridge: (g) => { // a low arch along z: its ends rest on the ground, its deck clears the water
    const L = 5.5, n = 14, y = (f: number) => 0.06 + Math.sin(f * Math.PI) * 0.42;
    for (let i = 0; i < n; i++) { const f0 = i / n, f1 = (i + 1) / n, a = Math.atan2(y(f1) - y(f0), L / n); g.add(part(box(1.3, 0.07, L / n + 0.03), i % 2 ? T.deck : T.wood, 0, (y(f0) + y(f1)) / 2, (f0 + f1 - 1) * L / 2, 1, 1, 1, -a)); }
    for (const s of [-0.66, 0.66]) {
      let last: THREE.Vector3 | null = null;
      for (let i = 0; i <= 6; i++) { const f = 0.04 + (i / 6) * 0.92, p = V(s, y(f) + 0.5, (f - 0.5) * L); g.add(part(box(0.09, 0.56, 0.09), T.rail, p.x, p.y - 0.25, p.z), part(BALL, T.gold, p.x, p.y + 0.06, p.z, 0.055, 0.06, 0.055)); if (last) seg(g, last, p, 0.035, T.rail); last = p; }
    } },
  steps: (g, _s, R) => { for (let i = 0; i < 5; i++) g.add(part(cyl(0.33, 0.35, 0.09, 9), i % 2 ? T.slab : T.pale, (i - 2) * 0.72, 0.035, (i % 2 ? 0.07 : -0.07), 1, 1, 0.86 + R() * 0.1, 0, R() * 3)); },
  water: (g) => { // a stone basin fed by a bamboo spout
    g.add(part(cyl(0.46, 0.4, 0.46, 9), M.stonePlain, 0, 0.23, 0), part(cyl(0.34, 0.34, 0.02, 14), T.pond, 0, 0.455, 0), part(new THREE.TorusGeometry(0.4, 0.06, 6, 14), M.stonePlain, 0, 0.45, 0, 1, 1, 1, Math.PI / 2));
    g.add(part(cyl(0.045, 0.05, 0.95, 8), T.culm, -0.55, 0.47, 0)); seg(g, V(-0.6, 0.86, 0), V(-0.02, 0.74, 0), 0.035, T.culm); seg(g, V(-0.02, 0.72, 0), V(0.02, 0.46, 0), 0.012, toon(0xcdeaf2, 0.3));
    rock(g, 0.5, 0.35, 0.2, 0.2, 0.17, 1, T.slab); rock(g, -0.42, 0.42, 0.15, 0.14, 0.14, 2, T.slabDark); g.add(part(BALL, T.moss, 0.1, 0.02, 0.55, 0.3, 0.05, 0.14)); },
  fence: (g) => { for (let i = 0; i < 9; i++) g.add(part(box(0.1, 0.72 + (i % 4 === 0 ? 0.14 : 0), 0.05), T.wood, (i - 4) * 0.37, 0.36 + (i % 4 === 0 ? 0.07 : 0), 0)); for (const y of [0.26, 0.58]) g.add(part(box(3.06, 0.07, 0.05), T.deck, 0, y, -0.045)); },
  pavilion: (g) => { const p = BUILDERS.pavilion({ r: 2.4, sides: 6, tea: true }).group; p.scale.setScalar(PAV); g.add(p); },
  pond: (g, _s, R) => {
    g.add(part(cyl(POND_R, POND_R, 0.05, 30), T.pondDeep, 0, 0.02, 0), part(cyl(POND_R - 0.12, POND_R - 0.12, 0.02, 30), T.pond, 0, WATER_Y - 0.01, 0));
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, r = POND_R + (R() - 0.5) * 0.08; g.add(part(ROCK, [T.pale, T.slab, T.slabDark][i % 3], Math.sin(a) * r, 0.05, Math.cos(a) * r, 0.24 + R() * 0.08, 0.13 + R() * 0.05, 0.2, 0, a + R(), 0)); }
    for (let i = 0; i < 9; i++) { const a = 2.2 + i * 0.09, r = POND_R + 0.02; stem(g, Math.sin(a) * r, Math.cos(a) * r, 0.4 + R() * 0.3, 0.012, (R() - 0.5) * 0.1, (R() - 0.5) * 0.1, i % 2 ? C.stem : C.leafDark); }
  },
  path: (g, _s, R) => { for (let i = 0; i < 10; i++) for (const s of [-1, 1]) g.add(part(box(0.47 - R() * 0.04, 0.07, 0.5), [T.pale, T.slab, T.slabDark][Math.floor(R() * 3)], (i - 4.5) * 0.51, 0.02, s * 0.27 + (R() - 0.5) * 0.03, 1, 1, 1, 0, (R() - 0.5) * 0.05)); },
};
const PAV = 0.68;
/** a garden tree at its best: blossom on the cherry, gold on the ginkgo, red on the maple, whatever the temple's season */
const TREE: Record<string, { size: number; season: 'spring' | 'summer' | 'autumn' }> = { bodhi: { size: 0.5, season: 'summer' }, cherry: { size: 0.62, season: 'spring' }, ginkgo: { size: 0.58, season: 'autumn' }, maple: { size: 0.62, season: 'autumn' } };
const TREE_GROWN = [0.17, 0.3, 0.48, 0.68, 0.85, 1];
const treeSpot = (k: string, st: number, x: number, z: number, r: number) => ({ sp: k, x, z, s: TREE[k].size * TREE_GROWN[st], detail: [0.4, 0.55, 0.8, 1, 1.2, 1.4][st], rot: r, season: TREE[k].season });
const seedOf = (i: GardenItem) => Math.abs(Math.round(i.x * 131 + i.z * 977)) + 3;

/** One thing on its own, standing at its group's origin (previews, pictures in the catalogue, the planting animation). */
export function single(it: GardenItem, stage: number): THREE.Group {
  const g = new THREE.Group();
  if (isTree(it.k)) {
    const f = buildForest([treeSpot(it.k, stage, SANCT.x, SANCT.z, it.r)], 'summer', seedOf(it)).group;
    f.position.set(-SANCT.x, -heightAt(SANCT.x, SANCT.z), -SANCT.z); g.add(f);
  } else { const b = new THREE.Group(); MODELS[it.k as keyof typeof MODELS](b, stage, rng(seedOf(it))); b.rotation.y = it.r; g.add(b); compact(g); }
  return g;
}
const discard = (o: THREE.Object3D) => o.traverse((m) => { const x = m as THREE.InstancedMesh; x.geometry?.dispose(); if (x.isInstancedMesh) x.dispose(); });

// ------------------------------------------------------------------------------------------------- the garden in the temple
export interface Floor { x: number; z: number; hw: number; hd: number; rot: number; h: number }
export class Sanctuary {
  group = new THREE.Group();
  colliders: Collider[] = [];
  floors: Floor[] = [];
  private body: THREE.Object3D[] = [];
  private ghost: { g: THREE.Group; mats: THREE.Material[]; ok: boolean | null } | null = null;
  private ring: THREE.Mesh;
  private drops: THREE.InstancedMesh;
  private dew: THREE.InstancedMesh;
  private pour: { at: [number, number][]; until: number } | null = null;
  private growing: { g: THREE.Group; t: number; done: () => void } | null = null;
  private shown: GardenItem[] = [];

  constructor() {
    const dyn = (o: THREE.Mesh) => { o.visible = false; o.castShadow = false; this.group.add(o); return o; };
    this.ring = dyn(new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })));
    this.drops = dyn(new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0.85 }), 120)) as THREE.InstancedMesh;
    this.dew = dyn(new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.028), new THREE.MeshBasicMaterial({ color: 0xe8fbff }), MAX_ITEMS * 5)) as THREE.InstancedMesh;
    this.drops.frustumCulled = this.dew.frustumCulled = false;
  }
  private y(x: number, z: number) { return heightAt(SANCT.x + x, SANCT.z + z); }

  /** build an arrangement; what is in `skip` is left out (it is being moved or is still being planted) */
  show(items: GardenItem[], stage: (i: GardenItem) => number, skip?: Set<GardenItem>) {
    for (const b of this.body) { b.removeFromParent(); discard(b); }
    this.body = []; this.shown = items.filter((i) => !skip?.has(i));
    const list = this.shown, trees = list.filter((i) => isTree(i.k)), rest = new THREE.Group();
    if (trees.length) { const f = buildForest(trees.map((i) => treeSpot(i.k, stage(i), SANCT.x + i.x, SANCT.z + i.z, i.r)), 'summer', 21).group; this.body.push(f); this.group.add(f); }
    for (const i of list) {
      if (isTree(i.k)) continue;
      const g = new THREE.Group(); MODELS[i.k as keyof typeof MODELS](g, isPlant(i.k) ? stage(i) : 0, rng(seedOf(i)));
      g.position.set(SANCT.x + i.x, this.y(i.x, i.z), SANCT.z + i.z); g.rotation.y = i.r; rest.add(g);
    }
    compact(rest); this.body.push(rest); this.group.add(rest);
    this.solids(stage);
  }

  /** what a visitor cannot walk through, and what they can walk up on */
  private solids(stage: (i: GardenItem) => number) {
    this.colliders = []; this.floors = [];
    const circle = (x: number, z: number, r: number) => this.colliders.push({ x: SANCT.x + x, z: SANCT.z + z, r });
    const bridge = (p: GardenItem) => this.shown.find((i) => i.k === 'bridge' && spans(i, p));
    for (const i of this.shown) {
      const at = (x: number, z: number) => { const [a, b] = turned(x, z, i.r); return [i.x + a, i.z + b] as const; }, top = this.y(i.x, i.z);
      if (isTree(i.k)) circle(i.x, i.z, 0.14 + 0.05 * stage(i));
      else if (i.k === 'bamboo') circle(i.x, i.z, 0.3 + stage(i) * 0.06);
      else if (i.k === 'pond') {
        const b = bridge(i); if (!b) { circle(i.x, i.z, POND_R); continue; }
        // the bank, and the water on both sides of the bridge, stay closed; the bridge itself is open
        for (let r = 0.5; r <= POND_R - 0.2; r += 0.4) for (let a = 0; a < 24; a++) { const x = Math.sin((a / 24) * 6.283) * r, z = Math.cos((a / 24) * 6.283) * r, [lx] = turned(x, z, -b.r); if (Math.abs(lx) > 1.02) circle(i.x + x, i.z + z, 0.3); }
      } else if (i.k === 'bridge') {
        for (const s of [-1, 1]) { const [x, z] = at(s * 0.78, 0); this.colliders.push({ x: SANCT.x + x, z: SANCT.z + z, hw: 0.06, hd: 2.55, rot: i.r }); }
        for (let k = 0; k < 7; k++) { const f = (k + 0.5) / 7, [x, z] = at(0, (f - 0.5) * 5.5); this.floors.push({ x: SANCT.x + x, z: SANCT.z + z, hw: 0.7, hd: 0.42, rot: i.r, h: top + 0.1 + Math.sin(f * Math.PI) * 0.42 }); }
      } else if (i.k === 'bench') this.colliders.push({ x: SANCT.x + i.x, z: SANCT.z + i.z, hw: 1, hd: 0.3, rot: i.r });
      else if (i.k === 'fence') this.colliders.push({ x: SANCT.x + i.x, z: SANCT.z + i.z, hw: 1.55, hd: 0.08, rot: i.r });
      else if (i.k === 'pavilion') {
        for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2, [x, z] = at(Math.cos(a) * 2.4 * PAV, Math.sin(a) * 2.4 * PAV); circle(x, z, 0.16); }
        circle(i.x, i.z, 0.62); this.floors.push({ x: SANCT.x + i.x, z: SANCT.z + i.z, hw: 1.95, hd: 1.95, rot: i.r, h: top + 0.5 * PAV });
      } else if (SHAPES[i.k].solid) circle(i.x, i.z, SHAPES[i.k].foot[0][2] * 0.85);
    }
  }

  /** the thing under a line of sight (null: only grass) */
  pick(ray: THREE.Ray, stage: (i: GardenItem) => number): GardenItem | null {
    let best: GardenItem | null = null, bd = Infinity; const hit = new THREE.Vector3(), box = new THREE.Box3();
    for (const i of this.shown) {
      const s = SHAPES[i.k], grown = isTree(i.k) ? TREE_GROWN[stage(i)] : 1, y = this.y(i.x, i.z), foot = footprint(i), h = Math.max(0.1, s.h * grown);
      // long things are tested part by part, so that a tap beside a bench does not choose it
      for (const [x, z, r] of foot) {
        const w = foot.length > 1 || i.k === 'pond' ? r : Math.max(0.45, s.pick * grown);
        box.min.set(SANCT.x + x - w, y, SANCT.z + z - w); box.max.set(SANCT.x + x + w, y + h, SANCT.z + z + w);
        if (!ray.intersectBox(box, hit)) continue;
        const d = hit.distanceTo(ray.origin) + (h < 0.15 ? 0.4 : 0); if (d < bd) { bd = d; best = i; }
      }
    }
    return best;
  }

  // ---- the see-through preview
  /** show a preview of a thing (built once, then only moved); null takes it away */
  preview(it: GardenItem | null, stage = 0, ok = true) {
    if (this.ghost) { this.ghost.g.removeFromParent(); discard(this.ghost.g); this.ghost.mats.forEach((m) => m.dispose()); this.ghost = null; }
    if (!it) return;
    const g = single(it, stage), mats: THREE.Material[] = [], seen = new Map<THREE.Material, THREE.Material>();
    g.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return; const src = m.material as THREE.MeshLambertMaterial;
      if (!seen.has(src)) { const c = src.clone(); c.onBeforeCompile = src.onBeforeCompile; c.customProgramCacheKey = src.customProgramCacheKey; c.transparent = true; c.opacity = 0.74; if (c.alphaTest) c.alphaTest = 0.25; seen.set(src, c); mats.push(c); }
      m.material = seen.get(src)!; m.castShadow = false; m.renderOrder = 3;
    });
    const f = SHAPES[it.k].foot, R = Math.max(...f.map(([x, z, r]) => Math.hypot(x, z) + r));
    const disc = new THREE.MeshBasicMaterial({ color: 0x57c46a, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }); mats.push(disc);
    const patch = new THREE.Group(); patch.name = 'patch';
    if (f.length === 1) patch.add(new THREE.Mesh(new THREE.CircleGeometry(R, 32).rotateX(-Math.PI / 2), disc));
    else { const xs = f.map((c) => c[0]), zs = f.map((c) => c[1]), r = f[0][2]; patch.add(new THREE.Mesh(new THREE.PlaneGeometry(Math.max(...xs) - Math.min(...xs) + 2 * r, Math.max(...zs) - Math.min(...zs) + 2 * r).rotateX(-Math.PI / 2), disc)); }
    patch.children.forEach((m) => { m.position.y = 0.1; m.renderOrder = 2; }); patch.rotation.y = it.r; g.add(patch);
    this.ghost = { g, mats, ok: null }; this.group.add(g); this.movePreview(it, ok);
  }
  movePreview(it: GardenItem, ok: boolean) {
    const p = this.ghost; if (!p) return;
    p.g.position.set(SANCT.x + it.x, this.y(it.x, it.z), SANCT.z + it.z);
    if (p.ok === ok) return; p.ok = ok;
    for (const m of p.mats as THREE.MeshLambertMaterial[]) {
      if ((m as unknown as THREE.MeshBasicMaterial).isMeshBasicMaterial) { m.color.set(ok ? 0x57c46a : 0xe0412f); continue; }
      m.color.set(ok ? 0xb8ffb8 : 0xff6a58);
      if (m.emissive && !(m as unknown as THREE.MeshToonMaterial).isMeshToonMaterial) { m.emissive.set(ok ? 0x1f5a28 : 0x7a150c); m.emissiveIntensity = 0.7; }
    }
  }
  /** true when a line of sight meets the preview's own height (a tree is taken by its crown) */
  pickPreview(ray: THREE.Ray) { const p = this.ghost; if (!p) return false; const q = p.g.position, b = new THREE.Box3(new THREE.Vector3(q.x - 0.5, q.y, q.z - 0.5), new THREE.Vector3(q.x + 0.5, q.y + 1.2, q.z + 0.5)); return ray.intersectsBox(b); }
  previewState() { return this.ghost ? { ok: this.ghost.ok, colour: '#' + (this.ghost.mats[0] as THREE.MeshLambertMaterial).color.getHexString() } : null; }

  mark(it: GardenItem | null) { this.ring.visible = !!it; if (!it) return; const r = Math.max(...SHAPES[it.k].foot.map(([x, z, q]) => Math.hypot(x, z) + q)) + 0.1; this.ring.position.set(SANCT.x + it.x, this.y(it.x, it.z) + 0.12, SANCT.z + it.z); this.ring.scale.setScalar(r); }

  /** the short planting animation: the thing rises out of the ground, then joins the garden */
  plant(it: GardenItem, stage: number, done: () => void) {
    const g = single(it, stage); g.position.set(SANCT.x + it.x, this.y(it.x, it.z), SANCT.z + it.z); g.scale.setScalar(0.05); this.group.add(g);
    this.growing = { g, t: 0, done };
  }
  busy() { return !!this.growing; }
  /** end the planting at once (the garden is being changed or left) */
  settle() { const w = this.growing; if (!w) return; this.growing = null; w.g.removeFromParent(); discard(w.g); w.done(); }

  water(seconds: number, now: number) { this.pour = { at: this.shown.filter((i) => isPlant(i.k)).slice(0, 20).map((i) => [i.x, i.z]), until: now + seconds }; }
  /** drops of dew on every plant for the rest of the day it was watered */
  wet(on: boolean) {
    const plants = on ? this.shown.filter((i) => isPlant(i.k)) : [], m = new THREE.Matrix4(); let n = 0;
    for (const i of plants) for (let k = 0; k < 5; k++) { const a = k * 1.26 + i.x, r = 0.28 + (k % 3) * 0.1; m.makeTranslation(SANCT.x + i.x + Math.sin(a) * r, this.y(i.x, i.z) + 0.12 + (k % 2) * 0.12, SANCT.z + i.z + Math.cos(a) * r); this.dew.setMatrixAt(n++, m); }
    this.dew.count = n; this.dew.visible = n > 0; this.dew.instanceMatrix.needsUpdate = true;
  }

  frame(now: number, dt: number, night: number) {
    GLOW.emissiveIntensity = 0.25 + night * 2.4;
    if (this.ring.visible) (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.65 + Math.sin(now * 4) * 0.25;
    const w = this.growing;
    if (w) {
      w.t += dt; const f = Math.min(1, w.t / 1.3), s = f < 1 ? 1 - Math.pow(1 - f, 3) * Math.cos(f * 5) : 1; // rises, sways a little past its size, settles
      w.g.scale.set(s, s * (0.9 + 0.1 * f), s); if (f >= 1) this.settle();
    }
    const p = this.pour; this.drops.visible = !!p && now < p.until && p.at.length > 0; if (p && now >= p.until) this.pour = null;
    if (p && this.drops.visible) {
      const m = new THREE.Matrix4(), n = Math.min(120, p.at.length * 6); this.drops.count = n;
      for (let i = 0; i < n; i++) { const [x, z] = p.at[i % p.at.length], a = i * 2.4, f = (now * 1.3 + i * 0.37) % 1; m.makeTranslation(SANCT.x + x + Math.sin(a) * 0.3, this.y(x, z) + 1.4 * (1 - f * f) + 0.05, SANCT.z + z + Math.cos(a) * 0.3); this.drops.setMatrixAt(i, m); }
      this.drops.instanceMatrix.needsUpdate = true;
    }
  }
}

/** Pictures for the catalogue, taken of the models themselves in a small scene of their own. */
export class Portraits {
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
  private rt: THREE.WebGLRenderTarget | null = null;
  private done = new Map<string, string>();
  constructor(private renderer: THREE.WebGLRenderer) {
    const sun = new THREE.DirectionalLight(0xfff4e0, 2.3); sun.position.set(3, 6, 5);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x9a8f78, 1.7), sun);
  }
  have(k: SancKind) { return this.done.get(k); }
  take(k: SancKind): string {
    const old = this.done.get(k); if (old) return old;
    const N = 176, r = this.renderer, rt = (this.rt ??= new THREE.WebGLRenderTarget(N, N, { samples: 4 }));
    const long = SHAPES[k].foot.length > 1, g = single({ k, x: 0, z: 0, r: long ? (k === 'bridge' ? 1.0 : 0.5) : 0.3, d: '2026-01-01' }, 4); this.scene.add(g);
    // frame the thing itself: leaf cards are drawn by the graphics card, so trees use their known size
    let c = new THREE.Vector3(), R = 1;
    if (isTree(k)) { const s = SPECIES[k], q = TREE[k].size * TREE_GROWN[4], top = (s.trunk + s.ry * (s.lift + 1)) * q; c.set(0, top * 0.52, 0); R = Math.max(top * 0.54, s.rx * q); } else { const b = new THREE.Box3().setFromObject(g), sp = b.getBoundingSphere(new THREE.Sphere()); c = sp.center; R = sp.radius * 0.86; }
    const d = R / Math.sin(THREE.MathUtils.degToRad(15)) * 1.02, low = SHAPES[k].h < 0.2 || k === 'lotus'; this.cam.position.copy(c).add(new THREE.Vector3(0.25, low ? 0.85 : 0.36, 1).normalize().multiplyScalar(d)); this.cam.lookAt(c);
    const was = { rt: r.getRenderTarget(), c: r.getClearColor(new THREE.Color()), a: r.getClearAlpha(), sh: r.shadowMap.autoUpdate };
    r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.setClearColor(0xffffff, 0); r.clear(); r.render(this.scene, this.cam);
    const px = new Uint8Array(N * N * 4); r.readRenderTargetPixels(rt, 0, 0, N, N, px);
    r.setRenderTarget(was.rt); r.setClearColor(was.c, was.a); r.shadowMap.autoUpdate = was.sh;
    g.removeFromParent(); discard(g);
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d')!, im = x.createImageData(N, N);
    // the target holds linear light; the page wants sRGB, the right way up
    const srgb = (v: number) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
    for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) { const s = ((N - 1 - y) * N + i) * 4, t = (y * N + i) * 4, a = px[s + 3] / 255; for (let q = 0; q < 3; q++) im.data[t + q] = srgb(Math.min(1, a > 0 ? px[s + q] / 255 / a : 0)); im.data[t + 3] = px[s + 3]; }
    x.putImageData(im, 0, 0); const url = cv.toDataURL('image/png'); this.done.set(k, url); return url;
  }
  release() { this.rt?.dispose(); this.rt = null; }
}

// ------------------------------------------------------------------------------------------------- the enclosure (static)
/** White wall with a dark tiled cap, a moon gate (月洞门) on the side of the Field of Merit, and a gravel border. */
function sanctuary(): Built {
  const g = new THREE.Group(), colliders: Collider[] = [], { x: cx, z: cz, half: H, gate, gateR: GR } = SANCT, h = 1.55;
  const wall = (ax: number, az: number, bx: number, bz: number) => {
    const len = Math.hypot(bx - ax, bz - az), along = Math.abs(bx - ax) > Math.abs(bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2, y = heightAt(cx, cz);
    const b = (w: number, hh: number, t: number, m: THREE.Material, yy: number) => g.add(part(along ? box(w, hh, t) : box(t, hh, w), m, cx + mx, y + yy, cz + mz));
    b(len, h + 0.5, 0.32, T.wall, h / 2 - 0.25); b(len, 0.8, 0.4, M.stonePlain, -0.15); b(len + 0.3, 0.14, 0.78, M.roofDark, h + 0.05); b(len + 0.3, 0.14, 0.34, M.roofDark, h + 0.17);
    colliders.push({ x: cx + mx, z: cz + mz, hw: along ? len / 2 : 0.25, hd: along ? 0.25 : len / 2 });
  };
  const w = 1.75; // half width of the gate's own wall
  wall(-H, -H, H, -H); wall(-H, H, H, H); wall(H, -H, H, H); wall(-H, -H, -H, gate - w); wall(-H, gate + w, -H, H);
  // the gate wall: taller, with a round opening cut through it and a stone ring around the opening
  const y = heightAt(cx - H, cz + gate), top = 3.05, cy = GR - 0.12;
  const s = new THREE.Shape(); s.moveTo(-w, -0.4); s.lineTo(w, -0.4); s.lineTo(w, top); s.lineTo(-w, top); s.closePath();
  const hole = new THREE.Path(); hole.absarc(0, cy, GR, 0, Math.PI * 2, true); s.holes.push(hole);
  const slab = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: false, curveSegments: 28 }); slab.translate(0, 0, -0.21); slab.rotateY(Math.PI / 2);
  g.add(part(slab, T.wall, cx - H, y, cz + gate));
  g.add(part(new THREE.TorusGeometry(GR + 0.04, 0.09, 8, 40), M.stonePlain, cx - H - 0.2, y + cy, cz + gate, 1, 1, 1, 0, Math.PI / 2), part(new THREE.TorusGeometry(GR + 0.04, 0.09, 8, 40), M.stonePlain, cx - H + 0.2, y + cy, cz + gate, 1, 1, 1, 0, Math.PI / 2));
  for (const q of [-1, 1]) g.add(part(box(0.62, 0.09, w * 2 + 0.7), M.roofDark, cx - H + q * 0.27, y + top + 0.1, cz + gate, 1, 1, 1, 0, 0, -q * 0.42));
  g.add(part(box(0.16, 0.14, w * 2 + 0.8), M.roofDark, cx - H, y + top + 0.25, cz + gate), part(box(1.1, 0.12, GR * 1.5), M.stone, cx - H, y - 0.02, cz + gate));
  for (const q of [-1, 1]) colliders.push({ x: cx - H, z: cz + gate + q * (w + GR - 0.32) / 2, hw: 0.28, hd: (w - GR + 0.32) / 2 });
  // its name, on both sides
  const plq = new THREE.MeshStandardMaterial({ map: Tex.plaque('心灵花园'), roughness: 0.6 }); plq.name = 'sanctuaryPlaque';
  for (const q of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.36), plq); p.position.set(cx - H + q * 0.225, y + top - 0.24, cz + gate); p.rotation.y = (q * Math.PI) / 2; g.add(p); }
  // gravel along the foot of the wall, and flat stones from the Field of Merit to the gate
  const e = H - 0.42; for (const [x, z, a, b] of [[0, -e, 2 * H - 0.4, 0.5], [0, e, 2 * H - 0.4, 0.5], [e, 0, 0.5, 2 * H - 0.4], [-e, 0, 0.5, 2 * H - 0.4]]) g.add(part(box(a, 0.05, b), C.sand, cx + x, heightAt(cx + x, cz + z) + 0.005, cz + z));
  for (let k = 0; k < 4; k++) { const x = cx - H - 0.75 - k * 0.72, z = cz + gate + (k % 2 ? 0.1 : -0.1); g.add(part(cyl(0.32, 0.34, 0.1, 9), T.slab, x, heightAt(x, z) + 0.02, z, 1, 1, 0.9, 0, k)); }
  return { group: g, colliders };
}
export const SANCTUARY_BUILDERS = { sanctuary };
