import * as THREE from 'three';
import { anim, compact, toon } from './legends';
import type { Localised, Quality, Vec2 } from './types';

// Temple cats and puppies: small chibi companions with names and personalities.
// Each one walks a short route on the shared server clock, so every visitor sees it in the
// same place. Visitors can pet or feed one; it reacts (purr / wag, hearts) and the act is
// shared over the network. Built for a larger population later:
//  - every animal is a handful of merged, vertex-coloured meshes (one shared material),
//    so a full-detail animal costs ~6 draw calls and ~2.5k triangles;
//  - distance LOD: full detail near, a ~150-triangle silhouette further out, hidden beyond;
//  - hidden animals skip all animation work (only their schedule position is computed).

export type PetKind = 'cat' | 'puppy' | 'rabbit';
export type Personality = 'sleepy' | 'curious' | 'shy' | 'playful';
export type PetReaction = 'pet' | 'feed';

export interface PetDef {
  id: string;
  kind: PetKind;
  personality: Personality;
  name: Localised;
  /** main fur colour, markings colour, and the light colour of chest / muzzle / socks */
  fur: number; mark?: number; light?: number;
  markings?: 'tabby' | 'tuxedo' | 'calico' | 'none' | 'maro';
  ears?: 'pointy' | 'floppy';
  tail?: 'long' | 'curl' | 'puff' | 'plume';
  collar: number;
  iris?: number;
  /** a loop of waypoints, with a rest (seconds) at each one */
  route: Vec2[];
  rests: number[];
  /** walking speed, m/s */
  speed: number;
  size?: number;
}

export interface PetsOptions { quality: Quality; groundY: (x: number, z: number) => number }

// ---------------------------------------------------------------------------
// Shared-clock schedule (pure maths: the same answer on every visitor's device)
// ---------------------------------------------------------------------------
export interface PetPlace { x: number; z: number; yaw: number; moving: boolean; restLeft: number; restT: number }
function schedule(def: PetDef) {
  const legs: { ax: number; az: number; bx: number; bz: number; rest: number; walk: number; yaw: number }[] = [];
  let total = 0;
  const r = def.route;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length];
    const walk = Math.hypot(b[0] - a[0], b[1] - a[1]) / def.speed;
    const prev = r[(i - 1 + r.length) % r.length];
    // while resting, keep facing the way it arrived
    const yaw = Math.atan2(a[0] - prev[0], a[1] - prev[1]);
    legs.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], rest: def.rests[i] ?? 4, walk, yaw });
    total += (def.rests[i] ?? 4) + walk;
  }
  // a per-animal offset so animals on similar loops are not in step
  let h = 0; for (const ch of def.id) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return { legs, total: Math.max(1, total), offset: h };
}
/** Where an animal is at server time tSec (seconds). */
export function placeAt(def: PetDef, tSec: number, sch = schedule(def)): PetPlace {
  let u = (tSec + sch.offset) % sch.total; if (u < 0) u += sch.total;
  for (const l of sch.legs) {
    if (u < l.rest) return { x: l.ax, z: l.az, yaw: l.yaw, moving: false, restLeft: l.rest - u, restT: u };
    u -= l.rest;
    if (u < l.walk) {
      const f = u / l.walk;
      return { x: l.ax + (l.bx - l.ax) * f, z: l.az + (l.bz - l.az) * f, yaw: Math.atan2(l.bx - l.ax, l.bz - l.az), moving: true, restLeft: 0, restT: 0 };
    }
    u -= l.walk;
  }
  const l = sch.legs[0];
  return { x: l.ax, z: l.az, yaw: l.yaw, moving: false, restLeft: 0, restT: 0 };
}

// ---------------------------------------------------------------------------
// Geometry helpers (low segment counts: these are small and seen up close only)
// ---------------------------------------------------------------------------
const unlitCache = new Map<number, THREE.MeshBasicMaterial>();
/** Unlit colour (eyes, nose): folded into the shared vertex-colour material by compact(). */
const unlit = (c: number) => { let m = unlitCache.get(c); if (!m) { m = new THREE.MeshBasicMaterial({ color: c }); m.userData.vc = 2; unlitCache.set(c, m); } return m; };
const sphGeo = new Map<number, THREE.SphereGeometry>();
const unitSphere = (seg: number) => { let g = sphGeo.get(seg); if (!g) { g = new THREE.SphereGeometry(1, seg, Math.max(4, Math.round(seg * 0.7))); sphGeo.set(seg, g); } return g; };
function sp(r: number, mat: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, seg = 10, shadow = false) {
  const m = new THREE.Mesh(unitSphere(seg), mat); m.position.set(x, y, z); m.scale.set(r * sx, r * sy, r * sz); m.castShadow = shadow; return m;
}
function cone(r: number, h: number, mat: THREE.Material, x: number, y: number, z: number, rz = 0, rx = 0, seg = 6) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); return m;
}
function capsule(r: number, len: number, mat: THREE.Material, x: number, y: number, z: number) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 2, 7), mat); m.position.set(x, y, z); return m;
}
function stick(r: number, len: number, mat: THREE.Material, x: number, y: number, z: number, rz: number, ry = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 3), mat); m.position.set(x, y, z); m.rotation.set(0, ry, rz); return m;
}

/** Big glossy kawaii eye facing +z: dark base, coloured lower iris and two catchlights. */
function eye(o: THREE.Object3D, s: number, x: number, y: number, z: number, ry: number, iris: number) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; o.add(g);
  g.add(sp(s, unlit(0x1d1410), 0, 0, 0, 0.85, 1.05, 0.5, 10));
  g.add(sp(s * 0.62, unlit(iris), 0, -s * 0.32, s * 0.2, 0.95, 0.55, 0.4, 8));
  g.add(sp(s * 0.36, unlit(0xffffff), s * 0.28, s * 0.36, s * 0.38, 1, 1, 0.4, 6));
  g.add(sp(s * 0.16, unlit(0xffffff), -s * 0.3, -s * 0.28, s * 0.4, 1, 1, 0.4, 5));
}
/** Closed eyes: a fur-coloured lid over each eye with a dark smiling arc ("^ ^"). */
function closedEyes(fur: THREE.Material, s: number, spots: [number, number, number, number][]) {
  const g = anim(new THREE.Group());
  for (const [x, y, z, ry] of spots) {
    const l = sp(s * 1.1, fur, x, y, z + s * 0.08, 0.92, 1.12, 0.55, 8); l.rotation.y = ry; g.add(l);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(s * 0.62, s * 0.13, 3, 8, Math.PI), unlit(0x2a1a14));
    arc.position.set(x, y - s * 0.2, z + s * 0.62); arc.rotation.set(0, ry, 0); g.add(arc);
  }
  g.visible = false;
  return g;
}

export interface Rig {
  root: THREE.Group; full: THREE.Group; low: THREE.Object3D;
  body: THREE.Group; head: THREE.Group; tail: THREE.Group; legsA: THREE.Group; legsB: THREE.Group;
  lids: THREE.Object3D; tongue?: THREE.Object3D; bowl: THREE.Group; food: THREE.Object3D;
  headY: number; tris: number; lowTris: number;
  /** a visitor's own companion only: four legs that move on their own (front left, front right, back left, back
   *  right), so it can really sit, lie, stretch and wash; hip gives the pivot's height */
  legs?: THREE.Group[]; hip?: number;
  /** water in the bowl (own companion), the rabbit's two ears and its nose */
  water?: THREE.Object3D; ears?: THREE.Group[]; nose?: THREE.Object3D;
}

/** The little red bowl: food for this kind of animal, and (own companion) water that takes its place. */
function buildBowl(root: THREE.Group, kind: PetKind, z: number, withWater: boolean) {
  const bowl = anim(new THREE.Group()); bowl.position.set(0, 0, z); root.add(bowl);
  const bowlM = toon(0xd84a3a, 0.2), rim = toon(0xf6efe2, 0.2);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.065, 0.05, 12, 1, true), bowlM); b.position.y = 0.025; bowl.add(b);
  const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.01, 12), bowlM); bt.position.y = 0.005; bowl.add(bt);
  const rr = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.008, 3, 14), rim); rr.position.y = 0.05; rr.rotation.x = Math.PI / 2; bowl.add(rr);
  const food = anim(new THREE.Group()); food.position.y = 0.045; bowl.add(food);
  if (kind === 'cat') { // a little fish
    food.add(sp(0.04, toon(0x9ab8c8, 0.2), 0, 0.005, 0, 1.6, 0.6, 0.7, 7));
    food.add(cone(0.025, 0.04, toon(0x9ab8c8, 0.2), -0.075, 0.005, 0, Math.PI / 2, 0, 4));
  } else if (kind === 'rabbit') { // fresh leaves and a slice of carrot
    const leaf = toon(0x6fb04a, 0.2);
    for (let k = 0; k < 5; k++) { const l = sp(0.034, leaf, Math.cos(k * 1.26) * 0.035, 0.012 + (k % 2) * 0.01, Math.sin(k * 1.26) * 0.035, 1.3, 0.35, 0.8, 6); l.rotation.y = -k * 1.26; food.add(l); }
    food.add(sp(0.024, toon(0xf08a3a, 0.2), 0, 0.03, 0, 1, 0.5, 1, 7));
  } else { // a bone-shaped biscuit
    const bis = toon(0xd9a45a, 0.2);
    food.add(capsule(0.016, 0.07, bis, 0, 0.01, 0).rotateZ(Math.PI / 2));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) food.add(sp(0.018, bis, sx * 0.05, 0.01, sz * 0.014, 1, 1, 1, 5));
  }
  bowl.visible = false;
  if (!withWater) return { bowl, food };
  const water = anim(new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.084, 0.006, 14), toon(0x8fd0ea, 0.45)));
  water.position.y = 0.04; water.visible = false; bowl.add(water);
  return { bowl, food, water };
}
const triCount = (o: THREE.Object3D) => { let n = 0; o.traverse((m) => { const g = (m as THREE.Mesh).geometry; if ((m as THREE.Mesh).isMesh && g) n += (g.index ? g.index.count : g.attributes.position.count) / 3; }); return Math.round(n); };

/**
 * A white rabbit, drawn from scratch: a pear-shaped body with a high round rump, big back feet, small front paws,
 * a cotton tail and two long ears that move on their own. Faces +z, about 0.6 m to the tips of its ears.
 */
function buildRabbit(def: PetDef, four: boolean): Rig {
  const furM = toon(def.fur, 0.16), lightM = toon(def.light ?? 0xffffff, 0.2), shade = toon(def.mark ?? 0xeadfd6, 0.12);
  const pink = toon(0xf7b3bf, 0.25), collarM = toon(def.collar, 0.25), gold = toon(0xf2c14e, 0.35), iris = def.iris ?? 0xa8485a;
  const root = new THREE.Group(), full = anim(new THREE.Group()), body = anim(new THREE.Group()); root.add(full); full.add(body);
  const legY = 0.11;
  // ---- body: round rump, narrower chest, a fluffy bib and a cotton tail
  body.add(sp(0.155, furM, 0, legY + 0.075, -0.075, 1, 0.94, 1.1, 14, true));
  body.add(sp(0.118, furM, 0, legY + 0.055, 0.065, 0.98, 0.95, 1.1, 12));
  body.add(sp(0.082, lightM, 0, legY + 0.075, 0.13, 1.05, 0.95, 0.7, 9));
  const tail = anim(new THREE.Group()); tail.position.set(0, legY + 0.1, -0.235); body.add(tail);
  tail.add(sp(0.056, lightM, 0, 0, 0, 1, 1, 0.9, 9), sp(0.03, lightM, 0, 0.035, -0.02, 1, 1, 1, 6));
  const col = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.014, 4, 14), collarM); col.position.set(0, legY + 0.135, 0.105); col.rotation.x = Math.PI / 2 - 0.45; body.add(col);
  body.add(sp(0.021, gold, 0, legY + 0.095, 0.195, 1, 1, 1, 7));
  body.add(sp(0.08, furM, 0, legY + 0.15, 0.1, 1, 1, 1, 9)); // neck
  // ---- legs: slim front paws; behind, a round thigh and a long flat foot
  const legsA = anim(new THREE.Group()), legsB = anim(new THREE.Group()); body.add(legsA, legsB);
  legsA.position.set(0, legY, 0.09); legsB.position.set(0, legY, -0.08);
  const legs: THREE.Group[] = [];
  for (const [front, sx] of [[true, 1], [true, -1], [false, 1], [false, -1]] as const) {
    let g = front ? legsA : legsB; const x = sx * (front ? 0.052 : 0.098);
    if (four) { g = anim(new THREE.Group()); g.position.set(x, legY, front ? 0.09 : -0.08); body.add(g); legs.push(g); }
    const ox = four ? 0 : x;
    if (front) { g.add(capsule(0.028, 0.05, furM, ox, -0.048, 0)); g.add(sp(0.033, lightM, ox, -0.088, 0.012, 1, 0.68, 1.3, 7)); }
    else { g.add(sp(0.078, furM, ox, -0.012, -0.01, 0.62, 1, 1.12, 9)); g.add(sp(0.04, lightM, ox, -0.086, 0.045, 0.95, 0.6, 2.05, 8)); }
  }
  // ---- head: rounder and softer than a cat's, eyes wide apart
  const H = 0.142, headY = legY + 0.165;
  const head = anim(new THREE.Group()); head.position.set(0, headY, 0.125); body.add(head);
  head.add(sp(H, furM, 0, H * 0.6, 0, 1.02, 0.98, 1.04, 14, true));
  for (const sx of [-1, 1]) {
    head.add(sp(H * 0.42, furM, sx * H * 0.6, H * 0.3, H * 0.4, 1, 0.85, 0.85, 8));      // cheeks
    head.add(sp(H * 0.24, lightM, sx * H * 0.17, H * 0.25, H * 0.9, 1, 0.86, 0.7, 8));    // the two halves of the muzzle
    head.add(sp(H * 0.14, pink, sx * H * 0.6, H * 0.34, H * 0.74, 1.15, 0.7, 0.3, 6));     // blush
    for (const k of [-1, 1]) head.add(stick(0.0028, H * 0.75, unlit(0xa89a90), sx * H * 0.6, H * (0.27 + k * 0.05), H * 0.88, Math.PI / 2 + k * 0.14 * sx, sx * 0.25));
  }
  for (const dx of [-0.35, 0.35]) head.add(sp(H * 0.055, unlit(0xffffff), dx * H * 0.18, H * 0.05, H * 0.98, 0.9, 1.3, 0.5, 5)); // two small front teeth
  const nose = anim(new THREE.Group()); nose.position.set(0, H * 0.4, H * 1.05); head.add(nose);
  nose.add(sp(H * 0.095, toon(0xf08fa2, 0.25), 0, 0, 0, 1.35, 0.85, 0.7, 7));
  const es = H * 0.24, ex = H * 0.5, ey = H * 0.68, ez = H * 0.84, ery = 0.5;
  for (const sx of [-1, 1]) eye(head, es, sx * ex, ey, ez, sx * ery, iris);
  const lids = closedEyes(furM, es, [[-ex, ey, ez, -ery], [ex, ey, ez, ery]]); head.add(lids);
  const ears: THREE.Group[] = [];
  for (const sx of [1, -1]) {
    const e = anim(new THREE.Group()); e.position.set(sx * H * 0.42, H * 1.42, -H * 0.12); e.rotation.order = 'XZY'; head.add(e); ears.push(e);
    e.add(sp(0.042, furM, 0, 0.115, 0, 0.98, 3.1, 0.62, 10));
    e.add(sp(0.028, pink, 0, 0.112, 0.013, 0.95, 3.5, 0.6, 8));
    e.add(sp(0.028, furM, 0, 0.012, 0, 1.1, 1.1, 0.9, 7));
  }
  const b = buildBowl(root, 'rabbit', four ? 0.39 : 0.34, four);
  const low = anim(new THREE.Group()); root.add(low);
  low.add(sp(0.155, furM, 0, legY + 0.06, -0.05, 1, 1.05, 1.25, 6), sp(H, furM, 0, headY + H * 0.6, 0.125, 1.02, 0.98, 1.04, 6), sp(0.05, shade, 0, legY + 0.1, -0.24, 1, 1, 1, 5));
  for (const sx of [-1, 1]) low.add(sp(0.042, furM, sx * H * 0.5, headY + H * 1.42 + 0.11, 0.1, 1, 3, 0.6, 5));
  low.visible = false;
  root.scale.setScalar(def.size ?? 1); compact(root);
  return { root, full, low, body, head, tail, legsA, legsB, lids, ...b, ears, nose, headY: headY + 0.1, tris: triCount(full) + triCount(b.bowl), lowTris: triCount(low), ...(four ? { legs, hip: legY } : {}) };
}

/** Build one animal facing +z, about 0.6 m tall. `four`: legs that move one by one (a visitor's own companion). */
export function buildPet(def: PetDef, four = false): Rig {
  if (def.kind === 'rabbit') return buildRabbit(def, four);
  const cat = def.kind === 'cat';
  const furM = toon(def.fur, 0.12), lightM = toon(def.light ?? 0xfff6ec, 0.16), markM = toon(def.mark ?? def.fur, 0.1);
  const pink = toon(0xf7a8b8, 0.22), collarM = toon(def.collar, 0.25), gold = toon(0xf2c14e, 0.35);
  const iris = def.iris ?? (cat ? 0x5aa83a : 0x6a3e22);
  const root = new THREE.Group();
  const full = anim(new THREE.Group()); root.add(full);
  const body = anim(new THREE.Group()); full.add(body);
  const R = cat ? 0.16 : 0.18; // body radius
  const legY = cat ? 0.15 : 0.16;
  // ---- body: a round bean with a pale chest
  body.add(sp(R, furM, 0, legY + R * 0.45, -0.02, 1, 0.88, 1.28, 12, true));
  body.add(sp(R * 0.72, lightM, 0, legY + R * 0.32, R * 0.5, 0.9, 0.85, 0.7, 10));
  if (def.markings === 'tabby') for (let k = 0; k < 4; k++) body.add(sp(R * 0.5, markM, 0, legY + R * 1.12, -0.12 + k * 0.07, 1.05, 0.2, 0.22, 8));
  if (def.markings === 'calico') { body.add(sp(R * 0.55, markM, R * 0.55, legY + R * 0.75, -0.08, 0.6, 0.7, 0.9, 8)); body.add(sp(R * 0.45, toon(0x2a2420, 0.08), -R * 0.5, legY + R * 0.85, -0.14, 0.6, 0.6, 0.8, 8)); }
  if (def.markings === 'maro') body.add(sp(R * 0.75, lightM, 0, legY + R * 0.1, 0.0, 0.85, 0.5, 1.1, 8)); // shiba cream underside
  // collar with a little gold bell
  const col = new THREE.Mesh(new THREE.TorusGeometry(R * 0.62, 0.018, 4, 14), collarM);
  col.position.set(0, legY + R * 1.0, R * 0.78); col.rotation.x = Math.PI / 2 - 0.5; body.add(col);
  body.add(sp(0.025, gold, 0, legY + R * 0.72, R * 1.15, 1, 1, 1, 7));
  if (four) { // your own companion tilts its head right back: a neck inside the collar, and a bib that shows when it sits up
    body.add(sp(R * 0.67, furM, 0, legY + R * 1.02, R * 0.78, 1, 1, 1, 10));
    body.add(sp(R * 0.62, lightM, 0, legY + R * 0.5, R * 0.8, 0.95, 1.02, 0.72, 10));
  }
  // ---- legs: diagonal pairs swing together (two animated nodes instead of four)
  const legsA = anim(new THREE.Group()), legsB = anim(new THREE.Group());
  legsA.position.y = legsB.position.y = legY; body.add(legsA, legsB);
  const lr = cat ? 0.042 : 0.052;
  const socks = def.markings === 'tuxedo' || def.markings === 'calico' || def.kind === 'puppy' ? lightM : furM;
  const legs: THREE.Group[] = [];
  // in the order front left, front right, back left, back right
  for (const [pair, sx, sz] of [[legsB, 1, 1], [legsA, -1, 1], [legsA, 1, -1], [legsB, -1, -1]] as const) {
    let g: THREE.Group = pair, x = sx * R * 0.48, z = sz * R * 0.72;
    if (four) { g = anim(new THREE.Group()); g.position.set(x, legY, z); body.add(g); legs.push(g); x = z = 0; }
    g.add(capsule(lr, legY * (four ? 0.35 : 0.45), furM, x, -legY * (four ? 0.4 : 0.5), z));
    g.add(sp(lr * 1.15, socks, x, -legY + lr * 0.75, z + 0.012, 1, 0.75, 1.25, 7));
  }
  // ---- tail
  const tail = anim(new THREE.Group()); tail.position.set(0, legY + R * 0.7, -R * 1.2); body.add(tail);
  if (def.tail === 'curl') {
    const tor = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.04, 6, 10, Math.PI * 1.55), furM);
    tor.position.set(0, 0.1, -0.02); tor.rotation.set(0, Math.PI / 2, -0.4); tail.add(tor);
    tail.add(sp(0.042, lightM, 0, 0.17, 0.05, 1, 1, 1, 7));
  } else if (def.tail === 'plume') { // a golden puppy's feathery tail
    for (let k = 0; k < 6; k++) { const a = k / 5; tail.add(sp(0.036 + Math.sin(a * 2.6) * 0.024, k > 3 ? lightM : furM, 0, a * 0.2, -0.02 - a * 0.1 + a * a * 0.09, 0.9, 1.15, 1, 8)); }
  } else if (def.tail === 'puff') {
    tail.add(sp(0.075, furM, 0, 0.06, -0.03, 1, 1, 1, 9));
    tail.add(sp(0.05, lightM, 0, 0.1, -0.06, 1, 1, 1, 7));
  } else {
    for (let k = 0; k < 6; k++) {
      const a = k / 5, ringed = def.markings === 'tabby' && k % 2 === 1;
      tail.add(sp(0.036 - a * 0.006, ringed ? markM : k === 5 && def.markings === 'tuxedo' ? lightM : furM, 0, a * 0.24 + Math.sin(a * 2.2) * 0.02, -a * 0.1 + a * a * 0.12, 1, 1.35, 1, 7));
    }
  }
  // ---- head
  const headY = legY + R * 1.45;
  const head = anim(new THREE.Group()); head.position.set(0, headY, R * 0.75); body.add(head);
  const H = cat ? 0.17 : 0.18;
  head.add(sp(H, furM, 0, H * 0.55, 0, 1.12, 0.95, 0.98, 12, true));
  // cheek fluff and face mask
  for (const sx of [-1, 1]) head.add(sp(H * 0.42, def.markings === 'tuxedo' ? lightM : furM, sx * H * 0.78, H * 0.25, H * 0.2, 1, 0.75, 0.8, 8));
  if (def.markings === 'tuxedo') head.add(sp(H * 0.6, lightM, 0, H * 0.18, H * 0.48, 1.15, 0.7, 0.6, 9));
  if (def.markings === 'tabby') for (const dx of [-0.035, 0, 0.035]) head.add(sp(H * 0.12, markM, dx, H * 1.3, H * 0.6, 0.45, 1.6, 0.35, 6));
  if (def.markings === 'calico') head.add(sp(H * 0.5, markM, H * 0.45, H * 1.05, H * 0.35, 0.8, 0.7, 0.6, 8));
  // muzzle
  const muzM = cat ? lightM : toon(def.light ?? 0xfff2e0, 0.16);
  if (cat) for (const sx of [-1, 1]) head.add(sp(H * 0.22, muzM, sx * H * 0.17, H * 0.22, H * 0.86, 1, 0.82, 0.7, 7));
  else head.add(sp(H * 0.42, muzM, 0, H * 0.22, H * 0.78, 1.1, 0.78, 0.82, 9));
  head.add(sp(cat ? H * 0.08 : H * 0.12, cat ? pink : unlit(0x231a18), 0, H * (cat ? 0.34 : 0.4), H * (cat ? 1.0 : 1.12), 1.3, 0.85, 0.8, 6));
  // mouth: a tiny "w"
  for (const sx of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(H * 0.06, H * 0.014, 3, 6, Math.PI), unlit(0x3a2420));
    m.position.set(sx * H * 0.06, H * (cat ? 0.2 : 0.16), H * (cat ? 1.0 : 1.12)); m.rotation.z = Math.PI; head.add(m);
  }
  // blush
  for (const sx of [-1, 1]) head.add(sp(H * 0.13, pink, sx * H * 0.55, H * 0.3, H * 0.8, 1.2, 0.7, 0.3, 6));
  // ears
  for (const sx of [-1, 1]) {
    if (def.ears === 'floppy') {
      // soft floppy ears in the darker marking colour, so they read against the head
      const e = sp(H * 0.46, markM, sx * H * 1.0, H * 0.58, -H * 0.02, 0.45, 1.1, 0.75, 8);
      e.rotation.z = sx * 0.5; head.add(e);
    } else {
      head.add(cone(H * 0.36, H * 0.62, def.markings === 'calico' && sx > 0 ? markM : furM, sx * H * 0.6, H * 1.32, -H * 0.05, sx * -0.38));
      head.add(cone(H * 0.22, H * 0.4, pink, sx * H * 0.6, H * 1.27, H * 0.04, sx * -0.38));
    }
  }
  // shiba "maro" eyebrow dots
  if (def.markings === 'maro') for (const sx of [-1, 1]) head.add(sp(H * 0.09, lightM, sx * H * 0.38, H * 0.95, H * 0.88, 1.3, 0.8, 0.4, 6));
  // eyes
  const es = cat ? H * 0.24 : H * 0.22, ex = H * 0.4, ey = H * 0.6, ez = H * 0.86, ery = 0.38;
  for (const sx of [-1, 1]) eye(head, es, sx * ex, ey, ez, sx * ery, iris);
  const lids = closedEyes(furM, es, [[-ex, ey, ez, -ery], [ex, ey, ez, ery]]); head.add(lids);
  // whiskers (cats)
  if (cat) for (const sx of [-1, 1]) for (const k of [-1, 1]) head.add(stick(0.003, H * 0.7, unlit(0x8a7a70), sx * H * 0.6, H * (0.26 + k * 0.05), H * 0.86, Math.PI / 2 + k * 0.14 * sx, sx * 0.25));
  // tongue (puppies show it when happy)
  let tongue: THREE.Object3D | undefined;
  if (!cat) { tongue = anim(sp(H * 0.1, toon(0xf27a8a, 0.25), 0, H * 0.06, H * 1.04, 1, 0.5, 1.2, 6)); tongue.visible = false; head.add(tongue); }
  // ---- food bowl, shown only while eating
  const b = buildBowl(root, def.kind, four ? 0.41 : 0.36, four);
  // ---- far LOD: a soft silhouette in the main colours (one small mesh)
  const low = anim(new THREE.Group()); root.add(low);
  low.add(sp(R, furM, 0, legY + R * 0.3, -0.02, 1, 1.05, 1.28, 6));
  low.add(sp(H, furM, 0, headY + H * 0.55, R * 0.75, 1.12, 0.95, 0.98, 6));
  low.add(sp(H * 0.4, lightM, 0, headY + H * 0.25, R * 0.75 + H * 0.7, 1.1, 0.8, 0.8, 5));
  if (def.ears !== 'floppy') for (const sx of [-1, 1]) low.add(cone(H * 0.36, H * 0.62, furM, sx * H * 0.6, headY + H * 1.32, R * 0.75, sx * -0.38, 0, 4));
  low.visible = false;
  const s = def.size ?? 1; root.scale.setScalar(s);
  compact(root);
  return { root, full, low, body, head, tail, legsA, legsB, lids, tongue, ...b, headY, tris: triCount(full) + triCount(b.bowl), lowTris: triCount(low), ...(four ? { legs, hip: legY } : {}) };
}

// ---------------------------------------------------------------------------
// Floating hearts / "z" / note sprites (a small shared pool)
// ---------------------------------------------------------------------------
export function iconTexture(kind: 'heart' | 'z') {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!;
  if (kind === 'heart') {
    g.beginPath(); g.moveTo(32, 56);
    g.bezierCurveTo(4, 36, 6, 10, 22, 10); g.bezierCurveTo(28, 10, 32, 16, 32, 20);
    g.bezierCurveTo(32, 16, 36, 10, 42, 10); g.bezierCurveTo(58, 10, 60, 36, 32, 56); g.closePath();
    g.fillStyle = '#ff6f91'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#ffffff'; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(21, 22, 5, 7, -0.5, 0, Math.PI * 2); g.fill();
  } else {
    g.font = 'bold 48px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.strokeText('z', 32, 34); g.fillStyle = '#6a7fd0'; g.fillText('z', 32, 34);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

interface Floater { s: THREE.Sprite; t0: number; life: number; x: number; y: number; z: number; drift: number }

// ---------------------------------------------------------------------------
// Runtime
// ---------------------------------------------------------------------------
export interface PetState {
  def: PetDef; rig: Rig; sch: ReturnType<typeof schedule>;
  pos: THREE.Vector3; yaw: number; moving: boolean; lod: 'full' | 'low' | 'hidden';
  react: PetReaction | null; reactT: number; reactUntil: number; reactFrom: THREE.Vector3;
  hold: THREE.Vector3 | null; holdBlend: number; nextIcon: number; trustUntil: number; nextZ: number;
  blinkEvery: number;
}

export class Pets {
  group = new THREE.Group();
  list: PetState[] = [];
  /** called when an animal makes a sound near the viewer */
  onSound?: (kind: 'purr' | 'yip' | 'munch', pos: THREE.Vector3) => void;
  private floaters: Floater[] = [];
  private tex = { heart: iconTexture('heart'), z: iconTexture('z') };
  private now = 0;
  private readonly fullR: number; private readonly lowR: number;

  constructor(defs: PetDef[], private opts: PetsOptions) {
    this.group.name = 'pets';
    this.fullR = opts.quality === 'low' ? 16 : 26;
    this.lowR = opts.quality === 'low' ? 40 : 60;
    defs.forEach((def, i) => {
      const rig = buildPet(def);
      rig.root.userData.pet = def.id;
      this.group.add(rig.root);
      this.list.push({
        def, rig, sch: schedule(def), pos: new THREE.Vector3(def.route[0][0], 0, def.route[0][1]), yaw: 0, moving: false, lod: 'hidden',
        react: null, reactT: 0, reactUntil: 0, reactFrom: new THREE.Vector3(), hold: null, holdBlend: 0, nextIcon: 0, trustUntil: 0, nextZ: 0,
        blinkEvery: 3.2 + (i % 4) * 0.55,
      });
    });
    for (let i = 0; i < 14; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.heart, transparent: true, depthWrite: false }));
      s.visible = false; s.scale.setScalar(0.16); this.group.add(s);
      this.floaters.push({ s, t0: -99, life: 0, x: 0, y: 0, z: 0, drift: 0 });
    }
  }

  /** Where animal i is at a given server time (seconds): the same on every device. */
  placeAt(i: number, tSec: number) { const p = this.list[i]; return placeAt(p.def, tSec, p.sch); }

  /** Index of the nearest animal within maxD metres of (x, z), or -1. */
  nearest(x: number, z: number, maxD: number) {
    let best = -1, bd = maxD;
    this.list.forEach((p, i) => { const d = Math.hypot(p.pos.x - x, p.pos.z - z); if (d < bd) { bd = d; best = i; } });
    return best;
  }

  /** Start a reaction: purr / wag with hearts for a pet, eat from a little bowl for food. */
  react(i: number, kind: PetReaction, from: THREE.Vector3) {
    const p = this.list[i]; if (!p) return;
    p.react = kind; p.reactT = this.now; p.reactUntil = Infinity; // its time starts with the next picture, so a slow device misses nothing
    p.reactFrom.copy(from); p.trustUntil = this.now + 90; p.nextIcon = this.now;
    if (!p.hold) p.hold = p.pos.clone();
    if (kind === 'feed') { p.rig.food.scale.setScalar(1); }
    if (p.lod !== 'hidden') this.onSound?.(kind === 'feed' ? 'munch' : p.def.kind === 'cat' ? 'purr' : 'yip', p.pos);
  }

  /** Triangles in one full-detail animal and in all of them (for budgets and tests). */
  triangles() { return { perAnimal: this.list.map((p) => p.rig.tris), lowPerAnimal: this.list.map((p) => p.rig.lowTris), total: this.list.reduce((s, p) => s + p.rig.tris, 0) }; }

  private icon(kind: 'heart' | 'z', at: THREE.Vector3, up: number) {
    const f = this.floaters.find((x) => this.now - x.t0 > x.life) ?? this.floaters[0];
    f.t0 = this.now; f.life = kind === 'z' ? 2.6 : 1.6; f.x = at.x + (Math.random() - 0.5) * 0.25; f.y = at.y + up; f.z = at.z + (Math.random() - 0.5) * 0.25; f.drift = (Math.random() - 0.5) * 0.3;
    (f.s.material as THREE.SpriteMaterial).map = this.tex[kind]; f.s.visible = true;
  }

  update(tSec: number, now: number, dt: number, cam: THREE.Vector3, player: THREE.Vector3) {
    this.now = now;
    for (const p of this.list) this.step(p, tSec, now, dt, cam, player);
    for (const f of this.floaters) {
      const a = (now - f.t0) / f.life;
      if (a > 1 || a < 0) { f.s.visible = false; continue; }
      f.s.position.set(f.x + Math.sin(a * 6) * 0.05 + f.drift * a, f.y + a * 0.55, f.z);
      (f.s.material as THREE.SpriteMaterial).opacity = a < 0.15 ? a / 0.15 : 1 - Math.max(0, (a - 0.6) / 0.4);
      f.s.scale.setScalar(0.12 + Math.min(1, a * 4) * 0.06);
    }
  }

  private step(p: PetState, tSec: number, now: number, dt: number, cam: THREE.Vector3, player: THREE.Vector3) {
    const r = p.rig, def = p.def, cat = def.kind === 'cat';
    const place = placeAt(def, tSec, p.sch);
    if (p.react && p.reactUntil === Infinity) { p.reactT = now; p.reactUntil = now + (p.react === 'feed' ? 6 : 4.2); }
    const reacting = p.react !== null && now < p.reactUntil;
    if (p.react && !reacting) { p.react = null; p.holdBlend = 0; }
    // while reacting the animal stays put; afterwards it trots back onto its shared route
    let x = place.x, z = place.z, moving = place.moving;
    if (reacting && p.hold) { x = p.hold.x; z = p.hold.z; moving = false; }
    else if (p.hold) {
      p.holdBlend = Math.min(1, p.holdBlend + dt * 0.7);
      x = p.hold.x + (place.x - p.hold.x) * p.holdBlend; z = p.hold.z + (place.z - p.hold.z) * p.holdBlend;
      moving = moving || Math.hypot(place.x - p.hold.x, place.z - p.hold.z) * (1 - p.holdBlend) > 0.05;
      if (p.holdBlend >= 1) p.hold = null;
    }
    const prevX = p.pos.x, prevZ = p.pos.z;
    p.pos.set(x, this.opts.groundY(x, z), z);
    p.moving = moving;
    r.root.position.copy(p.pos);
    // level of detail
    // whichever is nearer, the camera or the visitor: zooming out must not simplify the animal beside them
    const d = Math.min(Math.hypot(cam.x - x, cam.z - z), Math.hypot(player.x - x, player.z - z));
    const lod = d < this.fullR ? 'full' : d < this.lowR ? 'low' : 'hidden';
    if (lod !== p.lod) {
      p.lod = lod; r.root.visible = lod !== 'hidden'; r.full.visible = lod === 'full'; r.low.visible = lod === 'low';
      if (lod !== 'full') r.bowl.visible = false;
    }
    if (lod === 'hidden') return;
    // facing: along the path when walking; towards a nearby visitor (or the one who petted it) when resting
    const toPx = player.x - x, toPz = player.z - z, pd = Math.hypot(toPx, toPz);
    const lookR = def.personality === 'curious' ? 9 : def.personality === 'shy' ? 6 : 5;
    let want = moving ? (Math.hypot(x - prevX, z - prevZ) > 1e-4 ? Math.atan2(x - prevX, z - prevZ) : place.yaw) : place.yaw;
    if (reacting) want = Math.atan2(p.reactFrom.x - x, p.reactFrom.z - z);
    else if (!moving && pd < lookR) want = def.personality === 'shy' && now > p.trustUntil && pd < 3.5 ? Math.atan2(toPx, toPz) + 0.9 : Math.atan2(toPx, toPz);
    let dy = want - p.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); p.yaw += dy * Math.min(1, dt * (moving ? 6 : 3));
    r.root.rotation.y = p.yaw;
    if (lod !== 'full') return;
    // ---- animation (full detail only)
    const t = now;
    const resting = !moving && !reacting;
    const sleeping = resting && def.personality === 'sleepy' && place.restT > 2 && place.restLeft > 1.5 && pd > 2.2;
    const shyHide = resting && def.personality === 'shy' && now > p.trustUntil && pd < 3.5;
    // playful animals chase their tail now and then while resting (on the shared clock, so everyone sees it)
    const spinPhase = def.personality === 'playful' && resting ? (place.restT % 6) / 1.3 : 9;
    const stride = cat ? 11 : 12;
    const swing = moving ? Math.sin(t * stride) * 0.6 : 0;
    r.legsA.rotation.x = swing; r.legsB.rotation.x = -swing;
    const crouch = sleeping ? 1 : shyHide ? 0.5 : 0;
    r.legsA.scale.y = r.legsB.scale.y = 1 - crouch * 0.7;
    let bodyY = -crouch * 0.09 + (moving ? Math.abs(Math.sin(t * stride)) * 0.018 : 0);
    let bodyX = 0;
    const breathe = 1 + Math.sin(t * (sleeping ? 1.6 : 2.6)) * (sleeping ? 0.03 : 0.015);
    r.body.scale.set(1, breathe, 1);
    r.body.rotation.y = spinPhase < 1 ? spinPhase * Math.PI * 2 : 0;
    // head: look at the visitor, curious tilt, sleepy droop, shy duck
    let hx = 0, hy = 0, hz = 0;
    if (!moving && pd < lookR && !sleeping) {
      let rel = Math.atan2(toPx, toPz) - p.yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      hy = THREE.MathUtils.clamp(rel, -0.7, 0.7);
      hx = -THREE.MathUtils.clamp((cam.y - p.pos.y - 0.4) / Math.max(1, pd), -0.1, 0.35) * 0.6;
    }
    if (def.personality === 'curious' && resting) hz = Math.sin(t * 0.9) * 0.22;
    if (sleeping) { hx = 0.35; hy = 0; hz = 0.15; }
    if (shyHide) { hx = 0.25; hz = -0.1; }
    // tail
    let wag = cat ? Math.sin(t * 1.6) * 0.3 : Math.sin(t * (pd < 6 || moving ? 9 : 3)) * (pd < 6 || moving ? 0.45 : 0.2);
    if (sleeping) wag = Math.sin(t * 0.8) * 0.08;
    // reactions
    let lidsClosed = sleeping;
    if (reacting) {
      const k = now - p.reactT;
      if (p.react === 'pet') {
        if (cat) { lidsClosed = true; bodyX = Math.sin(t * 70) * 0.004; hz = Math.sin(t * 1.3) * 0.25; hx = -0.1; wag = Math.sin(t * 2.2) * 0.5; }
        else { bodyY += Math.abs(Math.sin(t * 8)) * 0.06; wag = Math.sin(t * 24) * 0.7; lidsClosed = Math.sin(t * 4) > 0.2; hz = Math.sin(t * 4) * 0.15; }
        if (now >= p.nextIcon) { p.nextIcon = now + 0.55; this.icon('heart', p.pos, (r.headY + 0.3) * (def.size ?? 1)); }
      } else {
        r.bowl.visible = k < 5.6;
        hx = k < 0.6 ? k / 0.6 * 0.55 : 0.55 + Math.sin(t * 9) * 0.12; hy = 0;
        r.food.scale.setScalar(Math.max(0.05, 1 - k / 5));
        wag = cat ? Math.sin(t * 3) * 0.4 : Math.sin(t * 20) * 0.6;
        if (now >= p.nextIcon && k > 4) { p.nextIcon = now + 0.6; this.icon('heart', p.pos, (r.headY + 0.3) * (def.size ?? 1)); }
      }
    } else r.bowl.visible = false;
    if (sleeping && now >= p.nextZ) { p.nextZ = now + 1.1; this.icon('z', p.pos, (r.headY + 0.2) * (def.size ?? 1)); }
    r.body.position.set(bodyX, bodyY, 0);
    r.head.rotation.set(hx, hy, hz);
    if (cat) r.tail.rotation.set(0.15 + (lidsClosed && !sleeping ? -0.3 : 0), wag * 0.6, wag);
    else r.tail.rotation.set(0, wag, 0);
    if (r.tongue) r.tongue.visible = !cat && (reacting || (resting && def.personality === 'playful' && pd < 6));
    r.lids.visible = lidsClosed || (t % p.blinkEvery) < 0.13;
  }

  /** Summary for tests and debugging. */
  info() {
    return this.list.map((p) => ({ id: p.def.id, kind: p.def.kind, personality: p.def.personality, x: +p.pos.x.toFixed(2), z: +p.pos.z.toFixed(2), lod: p.lod, react: p.react, moving: p.moving }));
  }
  hearts() { return this.floaters.filter((f) => f.s.visible && (f.s.material as THREE.SpriteMaterial).map === this.tex.heart).length; }
}
