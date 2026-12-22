import * as THREE from 'three';
import { M, type Built } from './architecture';
import { heightAt } from './terrain';
import type { Collider } from './types';

// Phase 4: hidden places. Small, cheap models tucked away around the grounds (see temples/*/hidden.ts).
// Everything here is static and uses the shared materials in `M`, so the world's merge folds it into
// draw calls that already exist; only the carved inscription brings its own (texture) material.

interface Place { id: string; kind: string; pos: [number, number]; y?: number; base?: [number, number]; rot?: number }

function part(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const ball = (r: number, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
const dome = (r: number, w = 10) => new THREE.SphereGeometry(r, w, 5, 0, Math.PI * 2, 0, Math.PI / 2);
const can = (rt: number, rb: number, h: number, seg = 10) => new THREE.CylinderGeometry(rt, rb, h, seg);
const blk = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

/** An old seated stone Buddha, patched with moss, on a low round stone, with a stone halo. ~1.8 m tall. */
function mossBuddha(g: THREE.Group): Collider[] {
  g.add(part(can(0.75, 0.85, 0.3, 10), M.stonePlain, 0, 0.15));
  g.add(part(ball(0.55, 10, 5), M.stonePlain, 0, 0.45, 0.08, 1.2, 0.42, 0.9)); // crossed legs
  g.add(part(can(0.2, 0.36, 0.72, 10), M.stonePlain, 0, 0.86, 0, 1.15, 1, 0.75)); // robed body, broad at the base
  g.add(part(ball(0.22, 10, 5), M.stonePlain, 0, 1.18, 0, 1.55, 0.5, 0.85)); // rounded shoulders
  for (const s of [-1, 1]) g.add(part(can(0.075, 0.095, 0.52, 6), M.stonePlain, s * 0.3, 0.88, 0.1, 1, 1, 1, 0.35, 0, s * 0.32)); // arms
  g.add(part(ball(0.13, 8, 5), M.stonePlain, 0, 0.62, 0.3, 1.5, 0.5, 0.9)); // hands resting in the lap
  g.add(part(can(0.07, 0.08, 0.12, 6), M.stonePlain, 0, 1.3, 0)); // neck
  g.add(part(ball(0.18, 10, 6), M.stonePlain, 0, 1.5, 0.02, 0.95, 1.1, 0.95)); // head
  g.add(part(ball(0.08, 8, 5), M.stonePlain, 0, 1.69, 0)); // ushnisha
  for (const s of [-1, 1]) g.add(part(blk(0.05, 0.2, 0.06), M.stonePlain, s * 0.17, 1.45, 0.02)); // long ear lobes
  g.add(part(can(0.42, 0.42, 0.06, 12), M.stonePlain, 0, 1.38, -0.2, 1, 1, 1, Math.PI / 2)); // stone halo behind the head
  // moss patches lying on the stone (head, shoulders, base), and a few stones around him
  for (const [x, y, z, s] of [[-0.22, 1.25, 0, 0.16], [0.2, 1.22, -0.04, 0.13], [0.04, 1.66, -0.04, 0.12], [-0.5, 0.31, 0.3, 0.2], [0.55, 0.31, -0.2, 0.22], [0.1, 0.32, -0.55, 0.2]])
    g.add(part(ball(s, 8, 4), M.green, x, y, z, 1.2, 0.28, 1.1));
  const rockGeo = new THREE.DodecahedronGeometry(0.4, 0);
  for (const [x, z, s] of [[-1.1, 0.2, 0.9], [1.05, -0.3, 1.1], [0.6, 0.9, 0.6], [-0.7, -0.9, 0.8]]) g.add(part(rockGeo, M.stonePlain, x, 0.12, z, s, s * 0.7, s, x, z, 0));
  return [{ x: 0, z: 0, r: 0.85 }];
}

/** A tiny stone shrine at the edge of the waterfall's pool, with a small figure and a candle. */
function fallShrine(g: THREE.Group): Collider[] {
  g.add(part(blk(1.1, 0.35, 0.8), M.stone, 0, 0.17));
  g.add(part(blk(0.95, 0.9, 0.7), M.stonePlain, 0, 0.8));
  g.add(part(blk(0.6, 0.6, 0.1), M.red, 0, 0.82, 0.31)); // the niche
  g.add(part(ball(0.12, 8, 6), M.white, 0, 0.72, 0.38, 1, 1.3, 0.8)); // small figure
  g.add(part(ball(0.07, 8, 6), M.white, 0, 0.93, 0.38));
  g.add(part(new THREE.ConeGeometry(0.85, 0.5, 4), M.roofDark, 0, 1.5, 0, 1, 1, 0.85, 0, Math.PI / 4, 0));
  g.add(part(can(0.035, 0.035, 0.16, 6), M.white, 0.36, 0.43, 0.3));
  return [{ x: 0, z: 0, r: 0.65 }];
}

/**
 * Vertical red inscription 南无阿弥陀佛 for the carved rock. The six characters are a baked image
 * (public/tex/namo-amituofo.png, drawn once in Noto Serif SC, SIL OFL), so devices without a Chinese
 * font still see them (KI-21). Until it loads the face shows the plain stone colour.
 */
export const INSCRIPTION_URL = `${import.meta.env.BASE_URL}tex/namo-amituofo.png`;
function inscription() {
  const m = new THREE.MeshStandardMaterial({ color: 0x9d988e, roughness: 1 });
  m.name = 'inscription';
  new THREE.TextureLoader().load(INSCRIPTION_URL, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    m.map = t; m.color.set(0xffffff); m.needsUpdate = true;
  });
  return m;
}

/** A boulder beside the mountain steps with Amitabha's name cut into its face. */
function carvedRock(g: THREE.Group): Collider[] {
  g.add(part(blk(1.3, 2.0, 0.8), M.stonePlain, 0, 0.9, 0, 1, 1, 1, 0.04, 0, 0.03));
  const rockGeo = new THREE.DodecahedronGeometry(0.6, 0);
  for (const [x, y, z, s] of [[-0.7, 0.4, -0.2, 1], [0.75, 0.35, -0.1, 0.9], [0.2, 1.8, -0.25, 0.85], [-0.4, 1.5, -0.3, 0.7]]) g.add(part(rockGeo, M.stonePlain, x, y, z, s, s * 0.9, s * 0.8, x, y, z));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 1.68), inscription());
  face.position.set(0.02, 1.0, 0.415); face.rotation.set(0.04, 0, 0.03); face.receiveShadow = true;
  g.add(face);
  return [{ x: 0, z: 0, r: 1.0 }];
}

/** A swallows' nest on the bell tower's corner beam, with two chicks peeping out. */
function nest(g: THREE.Group): Collider[] {
  g.add(part(dome(0.26, 10), M.wood, 0, 0.16, 0, 1, 0.75, 1, Math.PI)); // bowl (dome turned upside down)
  // woven rim: two rings of twigs
  for (const [r, y] of [[0.24, 0.15], [0.2, 0.08]]) g.add(part(new THREE.TorusGeometry(r, 0.045, 3, 10), M.wood, 0, y, 0, 1, 1, 1, Math.PI / 2, 0, r * 4));
  g.add(part(ball(0.075, 8, 6), M.roofDark, -0.07, 0.24, 0.02));
  g.add(part(ball(0.07, 8, 6), M.roofDark, 0.08, 0.23, -0.03));
  g.add(part(ball(0.045, 6, 4), M.white, -0.07, 0.2, 0.08));
  g.add(part(ball(0.04, 6, 4), M.white, 0.08, 0.2, 0.04));
  return [];
}

/** A weathered stone turtle carrying a small stele, half hidden among the willows. */
function turtle(g: THREE.Group): Collider[] {
  g.add(part(blk(1.7, 0.2, 2.1), M.stone, 0, 0.1));
  g.add(part(dome(0.7, 10), M.stonePlain, 0, 0.2, 0, 1, 0.65, 1.25));
  g.add(part(ball(0.2, 10, 7), M.stonePlain, 0, 0.42, 1.0, 1, 0.85, 1.3)); // head
  for (const [x, z] of [[-0.55, 0.6], [0.55, 0.6], [-0.55, -0.6], [0.55, -0.6]]) g.add(part(ball(0.17, 8, 5), M.stonePlain, x, 0.26, z, 1.2, 0.6, 1.4));
  g.add(part(blk(0.55, 0.9, 0.14), M.stonePlain, 0, 1.0, -0.05)); // stele
  g.add(part(blk(0.68, 0.14, 0.22), M.stonePlain, 0, 1.5, -0.05));
  g.add(part(ball(0.16, 8, 5), M.green, -0.3, 0.55, -0.4, 1.3, 0.4, 1.2)); // moss
  return [{ x: 0, z: 0, r: 0.95 }];
}

/** A pilgrim's straw sandals, staff and bundle left by the summit lookout. */
function sandals(g: THREE.Group): Collider[] {
  // the summit slope is steep, so everything sits a little high to stay clear of the coarse ground mesh
  for (const [x, a] of [[-0.14, 0.12], [0.16, -0.18]]) {
    const s = new THREE.Group(); s.position.set(x, 0.09, 0); s.rotation.y = a; g.add(s);
    s.add(part(blk(0.13, 0.035, 0.3), M.plaster));
    s.add(part(blk(0.14, 0.02, 0.04), M.wood, 0, 0.03, 0.06)); // straw thong
    s.add(part(blk(0.02, 0.03, 0.1), M.wood, 0, 0.03, 0.1));
  }
  g.add(part(can(0.035, 0.04, 1.7, 6), M.wood, 0.6, 0.16, -0.1, 1, 1, 1, Math.PI / 2, 0, 0.35)); // staff lying down
  g.add(part(ball(0.2, 8, 6), M.red, -0.55, 0.22, -0.2, 1.2, 0.8, 1)); // cloth bundle
  return [];
}

/** The temple's first well: stone ring, wooden frame with a little roof, rope and bucket. */
function well(g: THREE.Group): Collider[] {
  g.add(part(can(0.78, 0.82, 0.75, 12), M.stone, 0, 0.37));
  g.add(part(can(0.6, 0.6, 0.02, 12), M.roofDark, 0, 0.74));
  for (const x of [-0.85, 0.85]) g.add(part(blk(0.12, 1.9, 0.12), M.wood, x, 0.95));
  g.add(part(can(0.06, 0.06, 1.85, 8), M.wood, 0, 1.6, 0, 1, 1, 1, 0, 0, Math.PI / 2));
  for (const s of [-1, 1]) g.add(part(blk(2.1, 0.06, 0.75), M.roofDark, 0, 2.05, s * 0.3, 1, 1, 1, s * 0.5, 0, 0));
  g.add(part(can(0.012, 0.012, 0.7, 4), M.wood, 0.2, 1.25));
  g.add(part(can(0.15, 0.12, 0.22, 10), M.wood, 0.2, 0.86));
  return [{ x: 0, z: 0, r: 0.95 }];
}

const MODELS: Record<string, (g: THREE.Group) => Collider[]> = { mossBuddha, fallShrine, carvedRock, nest, turtle, sandals, well };

/** World-space builder: every hidden place in one static group (merged with the rest of the temple). */
export function hiddenPlaces(p: { places?: Place[] }): Built {
  const group = new THREE.Group();
  const colliders: Collider[] = [];
  for (const pl of p.places ?? []) {
    const make = MODELS[pl.kind]; if (!make) continue;
    const g = new THREE.Group(); g.name = 'hidden:' + pl.id;
    const [x, z] = pl.pos, rot = pl.rot ?? 0;
    // y is measured from the ground at `base` (the structure it sits on) or, by default, sits on the ground
    g.position.set(x, pl.base ? heightAt(pl.base[0], pl.base[1]) + (pl.y ?? 0) : pl.y ?? heightAt(x, z), z); g.rotation.y = rot;
    for (const c of make(g)) colliders.push({ ...c, x: x + c.x, z: z + c.z });
    group.add(g);
  }
  return { group, colliders };
}

export const HIDDEN_BUILDERS = { hiddenPlaces };
