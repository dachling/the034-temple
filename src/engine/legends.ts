import * as THREE from 'three';
import type { Built } from './architecture';
import { makeRoof } from './architecture';
import { POOL_WATER } from './water';
import { Tex } from './textures';
import { heightAt } from './terrain';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Guanyin-themed builders in a soft, cel-shaded "storybook anime" style:
// Thousand-Armed Guanyin, the Golden Boy (Sudhana) and Jade Girl (Longnü) as cute
// chibi figures, the white dragon that circles the temple, pairs of Buddhist animals,
// legend corners and lotus decorations. All geometry is procedural and original.

type P = Record<string, any>;

// ---------------------------------------------------------------------------
// Toon materials (shared per colour so static batching can merge them)
// ---------------------------------------------------------------------------
const GRADIENT = (() => {
  const t = new THREE.DataTexture(new Uint8Array([110, 110, 110, 255, 185, 185, 185, 255, 255, 255, 255, 255]), 3, 1);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
})();
const toonCache = new Map<string, THREE.MeshToonMaterial>();
/** Cel-shaded material. `glow` adds a little emissive so the colour still reads at night. */
export function toon(color: number, glow = 0.08, extra: THREE.MeshToonMaterialParameters = {}) {
  const key = `${color}|${glow}|${JSON.stringify(extra)}`;
  let m = toonCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, gradientMap: GRADIENT, emissive: color, emissiveIntensity: glow, ...extra });
    if (!m.map && !m.transparent) m.userData.vc = glow;
    toonCache.set(key, m);
  }
  return m;
}
const basicCache = new Map<number, THREE.MeshBasicMaterial>();
const basic = (color: number) => { let m = basicCache.get(color); if (!m) { m = new THREE.MeshBasicMaterial({ color }); m.userData.vc = 2; basicCache.set(color, m); } return m; };

// ---------------------------------------------------------------------------
// Vertex-coloured toon: every cel-shaded colour (and every unlit eye/detail colour)
// becomes per-vertex data on ONE shared material, so a figure made of 20 colours is
// a single draw call. aGlow carries the per-part glow; 2.0 marks an unlit part.
// ---------------------------------------------------------------------------
const vcCache = new Map<string, THREE.MeshToonMaterial>();
export function vcMaterial(side: THREE.Side, own = false) {
  const key = String(side);
  if (!own && vcCache.has(key)) return vcCache.get(key)!;
  const m = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: GRADIENT, vertexColors: true, emissive: 0xffffff, emissiveIntensity: 1, side });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('vec3 totalEmissiveRadiance = emissive;', 'float vcUnlit = step(1.5, vGlow);\nvec3 totalEmissiveRadiance = emissive * vColor.rgb * mix(vGlow, 1.0, vcUnlit);')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.0 - vcUnlit;');
  };
  m.customProgramCacheKey = () => 'toonvc';
  if (!own) vcCache.set(key, m);
  return m;
}
/** If `mat` can be folded into the shared vertex-colour material, add the colour data to `g` and return that material. */
export function vcPrep(mat: THREE.Material, g: THREE.BufferGeometry, own?: Map<string, THREE.MeshToonMaterial>): THREE.Material | null {
  const glow = mat.userData.vc as number | undefined;
  if (glow === undefined || !g.attributes.normal) return null;
  const c = (mat as THREE.MeshBasicMaterial).color;
  const n = g.attributes.position.count;
  const cols = new Float32Array(n * 3), gl = new Float32Array(n).fill(glow);
  for (let i = 0; i < n; i++) { cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.setAttribute('aGlow', new THREE.BufferAttribute(gl, 1));
  if (own) { const k = String(mat.side); if (!own.has(k)) own.set(k, vcMaterial(mat.side, true)); return own.get(k)!; }
  return vcMaterial(mat.side);
}
/** Where the viewer is (set by the world each frame) so animals can turn to look. */
export const VIEWER = new THREE.Vector3();
const GOLD = new THREE.MeshStandardMaterial({ color: 0xe2b04a, metalness: 0.75, roughness: 0.3, emissive: 0x4a3000, emissiveIntensity: 0.6 });
const GLOW_GOLD = new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffb43c, emissiveIntensity: 0.9, metalness: 0.3, roughness: 0.4, side: THREE.DoubleSide });
const STONE = toon(0xa9a49a, 0.05);

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
}
const sph = (r: number, mat: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, seg = 14) => { const m = mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 4)), mat, x, y, z); m.scale.set(sx, sy, sz); return m; };
const cap = (r: number, len: number, mat: THREE.Material, x = 0, y = 0, z = 0) => mesh(new THREE.CapsuleGeometry(r, len, 4, 10), mat, x, y, z);
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 14) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);

/** Big glossy anime eye: white, coloured iris, pupil and two highlights. Faces +z. */
export function animeEye(size: number, iris: number) {
  const g = new THREE.Group();
  g.add(sph(size, basic(0xffffff), 0, 0, 0, 0.82, 1.12, 0.35));
  g.add(sph(size * 0.78, basic(iris), 0, -size * 0.06, size * 0.12, 0.82, 1.05, 0.32));
  g.add(sph(size * 0.42, basic(0x1a1420), 0, -size * 0.06, size * 0.2, 0.82, 1.05, 0.3));
  g.add(sph(size * 0.22, basic(0xffffff), size * 0.22, size * 0.3, size * 0.26, 1, 1, 0.4, 8));
  g.add(sph(size * 0.1, basic(0xffffff), -size * 0.2, -size * 0.32, size * 0.26, 1, 1, 0.4, 6));
  return g;
}
/** Simple dot eye with a highlight, for small animals. */
function dotEye(size: number) {
  const g = new THREE.Group();
  g.add(sph(size, basic(0x1b1612)));
  g.add(sph(size * 0.38, basic(0xffffff), size * 0.35, size * 0.4, size * 0.75, 1, 1, 1, 6));
  return g;
}
const BLUSH = new THREE.MeshBasicMaterial({ color: 0xff9aa8, transparent: true, opacity: 0.55, depthWrite: false });

// ---------------------------------------------------------------------------
// Batching for animated figures: parts that never move relative to each other
// are merged per material, so a cute figure costs a handful of draw calls.
// ---------------------------------------------------------------------------
/** Flag a node that the update loop moves, hides or recolours on its own. */
export function anim<T extends THREE.Object3D>(o: T): T { o.userData.anim = true; return o; }
/** Merge every rigid piece into its nearest animated ancestor (or the root). */
export function compact(root: THREE.Object3D, opts: { ownMaterials?: boolean } = {}) {
  root.updateMatrixWorld(true);
  const rigid = (o: THREE.Object3D) => o === root || !!o.userData.anim;
  const buckets = new Map<string, { host: THREE.Object3D; mat: THREE.Material; geos: THREE.BufferGeometry[]; shadow: boolean; parts: THREE.Mesh[]; flat: boolean }>();
  const inv = new THREE.Matrix4();
  const own = opts.ownMaterials ? new Map<string, THREE.MeshToonMaterial>() : undefined;
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as any).isInstancedMesh || rigid(m) || Array.isArray(m.material)) return;
    let host = m.parent!; while (!rigid(host)) host = host.parent!;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(inv.copy(host.matrixWorld).invert().multiply(m.matrixWorld));
    g.morphAttributes = {};
    const src = m.material as THREE.Material;
    const mat = vcPrep(src, g, own) ?? src;
    const key = host.uuid + '|' + mat.uuid + '|' + Object.keys(g.attributes).sort().join(',');
    let b = buckets.get(key);
    if (!b) buckets.set(key, (b = { host, mat, geos: [], shadow: false, parts: [], flat: true }));
    b.geos.push(g); b.parts.push(m); b.shadow ||= m.castShadow;
    // eyes, blush and other flat details need no shadow pass of their own
    b.flat &&= !!(src as THREE.MeshBasicMaterial).isMeshBasicMaterial || src.transparent;
  });
  const made: THREE.Material[] = [];
  for (const b of buckets.values()) {
    if (b.parts.length < 2 && b.mat === b.parts[0].material) continue;
    const merged = mergeGeometries(b.geos, false);
    if (!merged) continue;
    b.parts.forEach((m) => m.removeFromParent());
    const flat = b.flat;
    if (!made.includes(b.mat)) made.push(b.mat);
    const out = new THREE.Mesh(merged, b.mat); out.castShadow = b.shadow && !flat; out.receiveShadow = !flat;
    b.host.add(out);
  }
  // tiny parts (hands, feet, noses, claws) cast shadows too small to see
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.castShadow) return;
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    if (m.geometry.boundingSphere!.radius * m.matrixWorld.getMaxScaleOnAxis() < 0.13) m.castShadow = false;
  });
  return made;
}

// ---------------------------------------------------------------------------
// Kawaii details shared by the animals: glossy eyes, blink lids, fur tufts
// ---------------------------------------------------------------------------
/** Big glossy animal eye: dark base, warm iris glow, two catchlights and a sparkle. Faces +z. */
function kawaiiEye(size: number, iris = 0x6a3e22) {
  const g = new THREE.Group();
  g.add(sph(size, basic(0x1d1410), 0, 0, 0, 0.9, 1.05, 0.5));
  g.add(sph(size * 0.62, basic(iris), 0, -size * 0.3, size * 0.2, 0.95, 0.55, 0.4, 10));
  g.add(sph(size * 0.36, basic(0xffffff), size * 0.28, size * 0.36, size * 0.38, 1, 1, 0.4, 8));
  g.add(sph(size * 0.16, basic(0xffffff), -size * 0.3, -size * 0.28, size * 0.4, 1, 1, 0.4, 6));
  g.add(sph(size * 0.08, basic(0xffffff), size * 0.42, -size * 0.1, size * 0.42, 1, 1, 0.4, 6));
  return g;
}
/** Fur tuft: a fan of small soft cones pointing along `dir`. */
function tuft(mat: THREE.Material, r: number, len: number, n: number, x: number, y: number, z: number, dir: THREE.Vector3, spread = 0.6) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const up = new THREE.Vector3(0, 1, 0), d = dir.clone().normalize();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const side = new THREE.Vector3(Math.cos(a), Math.sin(a) * 0.6, Math.sin(a)).multiplyScalar(spread * 0.5);
    const v = d.clone().add(side).normalize();
    const c = mesh(new THREE.ConeGeometry(r, len, 5), mat);
    c.quaternion.setFromUnitVectors(up, v); c.position.copy(v).multiplyScalar(len * 0.35); c.castShadow = false;
    g.add(c);
  }
  return g;
}
/** A fringe of tufts around a sphere's equator (cheek fluff, chest ruff, mane). */
function ruff(mat: THREE.Material, R: number, n: number, x: number, y: number, z: number, tilt = 0, len = R * 0.55, r = R * 0.22) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.x = tilt;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, v = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const c = mesh(new THREE.ConeGeometry(r, len, 5), mat);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().add(new THREE.Vector3(0, -0.25, 0)).normalize());
    c.position.copy(v).multiplyScalar(R * 0.85); c.castShadow = false; g.add(c);
  }
  return g;
}
/** Eyelids for blinking: hidden most of the time, shown for a fraction of a second. */
function lids(mat: THREE.Material, size: number, spots: [number, number, number, number][]) {
  const g = anim(new THREE.Group());
  for (const [x, y, z, ry] of spots) {
    const l = sph(size * 1.08, mat, x, y, z + size * 0.08, 0.95, 1.1, 0.55); l.rotation.y = ry; g.add(l);
    const lash = mesh(new THREE.TorusGeometry(size * 0.7, size * 0.09, 4, 10, Math.PI), basic(0x2a1a14), x, y - size * 0.15, z + size * 0.62);
    lash.rotation.set(0, ry, Math.PI); g.add(lash);
  }
  g.visible = false;
  return g;
}

// ---------------------------------------------------------------------------
// Chibi figures (Golden Boy, Jade Girl, legend characters)
// ---------------------------------------------------------------------------
export interface ChibiOpts {
  skin?: number; hair?: number; outfit: number; trim: number; iris?: number;
  hairStyle: 'buns' | 'long' | 'bob' | 'crown';
  prop?: 'pearl' | 'basket' | 'palms' | 'scroll';
  ribbon?: number;
}
/** A cute standing chibi figure about 1.55 m tall, facing +z. Returns the group and any glowing prop. */
export function chibi(o: ChibiOpts) {
  const g = new THREE.Group();
  const skin = toon(o.skin ?? 0xffe0c8, 0.12), hair = toon(o.hair ?? 0x2a1d1a, 0.06), outfit = toon(o.outfit, 0.1), trim = toon(o.trim, 0.12);
  // feet & legs
  for (const sx of [-1, 1]) { g.add(cap(0.075, 0.12, skin, sx * 0.1, 0.14, 0)); g.add(sph(0.085, trim, sx * 0.1, 0.05, 0.04, 1, 0.6, 1.4)); }
  // robe / skirt and body
  g.add(cyl(0.2, 0.36, 0.5, outfit, 0, 0.46, 0, 18));
  g.add(cyl(0.17, 0.21, 0.28, outfit, 0, 0.82, 0, 16));
  g.add(cyl(0.215, 0.215, 0.07, trim, 0, 0.7, 0, 16)); // sash
  g.add(sph(0.16, trim, 0, 0.84, 0.1, 1, 1.05, 0.45)); // bib / collar
  // arms with joined palms or holding a prop in front
  for (const sx of [-1, 1]) {
    const arm = cap(0.06, 0.22, outfit, sx * 0.2, 0.83, 0.1); arm.rotation.set(-1.0, 0, sx * 0.55); g.add(arm);
  }
  g.add(sph(0.075, skin, 0, 0.8, 0.27, 1.2, 1.1, 0.8));
  let glow: THREE.Mesh | null = null;
  if (o.prop === 'pearl') {
    glow = anim(mesh(new THREE.SphereGeometry(0.1, 16, 12), new THREE.MeshStandardMaterial({ color: 0xf4fbff, emissive: 0xbfe6ff, emissiveIntensity: 1.6, roughness: 0.15 }), 0, 0.74, 0.36));
    g.add(glow);
  } else if (o.prop === 'basket') {
    g.add(cyl(0.16, 0.12, 0.16, toon(0xc9a064, 0.08), 0.24, 0.62, 0.22, 12));
    g.add(sph(0.06, toon(0xff7a3a, 0.15), 0.24, 0.72, 0.22, 2.2, 0.8, 0.8));
  } else if (o.prop === 'scroll') {
    const sc = cyl(0.035, 0.035, 0.34, toon(0xf3e6c4, 0.1), 0, 0.85, 0.3, 8); sc.rotation.z = Math.PI / 2; g.add(sc);
  }
  // head: big, round, slightly squashed
  const hy = 1.18;
  g.add(sph(0.36, skin, 0, hy, 0, 1.06, 0.96, 0.98, 22));
  for (const sx of [-1, 1]) {
    const e = animeEye(0.085, o.iris ?? 0x6b4a2e); e.position.set(sx * 0.13, hy - 0.03, 0.315); e.rotation.y = sx * 0.18; g.add(e);
    const b = mesh(new THREE.CircleGeometry(0.06, 14), BLUSH, sx * 0.22, hy - 0.13, 0.3); b.rotation.y = sx * 0.45; b.castShadow = false; g.add(b);
  }
  g.add(sph(0.022, basic(0xd0606e), 0, hy - 0.17, 0.345, 1.8, 0.8, 0.6, 8));
  // hair
  const cap0 = mesh(new THREE.SphereGeometry(0.385, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, 0, hy + 0.02, -0.02);
  cap0.rotation.x = -0.3; g.add(cap0);
  for (let i = 0; i < 6; i++) { const a = -0.75 + i * 0.3; g.add(sph(0.1, hair, Math.sin(a) * 0.3, hy + 0.2 - Math.abs(a) * 0.06, Math.cos(a) * 0.29, 1, 0.8, 0.6, 8)); }
  for (const sx of [-1, 1]) g.add(cap(0.06, 0.22, hair, sx * 0.33, hy - 0.12, 0.05));
  if (o.hairStyle === 'buns') {
    for (const sx of [-1, 1]) { g.add(sph(0.14, hair, sx * 0.25, hy + 0.36, -0.02)); g.add(cyl(0.15, 0.15, 0.04, toon(o.ribbon ?? 0xd83a3a, 0.2), sx * 0.25, hy + 0.27, -0.02, 14)); }
  } else if (o.hairStyle === 'long') {
    g.add(sph(0.3, hair, 0, hy - 0.25, -0.2, 1.15, 1.5, 0.6));
    for (const sx of [-1, 1]) g.add(sph(0.12, hair, sx * 0.2, hy + 0.34, -0.1));
    if (o.ribbon) { const r = mesh(new THREE.TorusGeometry(0.42, 0.025, 6, 30, Math.PI * 1.3), toon(o.ribbon, 0.25), 0, 0.85, -0.05); r.rotation.set(Math.PI / 2, 0, -0.35); g.add(r); }
  } else if (o.hairStyle === 'crown') {
    g.add(sph(0.3, hair, 0, hy - 0.2, -0.18, 1.1, 1.3, 0.6));
    for (let i = 0; i < 5; i++) { const a = -0.6 + i * 0.3; g.add(mesh(new THREE.ConeGeometry(0.04, 0.14, 6), GOLD, Math.sin(a) * 0.27, hy + 0.36, Math.cos(a) * 0.2)); }
  }
  return { group: g, glow };
}

function lotusSeat(radius: number, color = 0xf6b8c8) {
  const g = new THREE.Group();
  const petal = new THREE.SphereGeometry(radius * 0.32, 10, 8); petal.scale(1, 0.55, 0.45);
  const mat = toon(color, 0.25);
  for (let ring = 0; ring < 2; ring++) {
    const n = 12 - ring * 3;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.25;
      const m = mesh(petal, ring ? toon(0xfde3ea, 0.25) : mat, Math.cos(a) * radius * (0.95 - ring * 0.25), radius * (0.18 + ring * 0.12), Math.sin(a) * radius * (0.95 - ring * 0.25));
      m.rotation.y = -a; m.rotation.z = 0.55; g.add(m);
    }
  }
  g.add(cyl(radius * 0.75, radius * 0.8, radius * 0.22, toon(0x7ea86a, 0.08), 0, radius * 0.11, 0, 16));
  return g;
}

function attendant(p: P): Built {
  const g = new THREE.Group();
  g.add(lotusSeat(0.75));
  const isGirl = p.kind === 'longnu';
  const c = chibi(isGirl
    ? { outfit: 0xf7f1ff, trim: 0x7fc6d8, hairStyle: 'long', prop: 'pearl', ribbon: 0x9fd8ea, iris: 0x3d8fb0 }
    : { outfit: 0xd8423a, trim: 0xf2c14e, hairStyle: 'buns', prop: 'palms', ribbon: 0x3a8f5c, iris: 0x7a4a26 });
  c.group.position.y = 0.3; g.add(anim(c.group));
  const glow = c.glow;
  compact(g);
  return {
    group: g, colliders: [{ x: 0, z: 0, r: 0.8 }],
    update: (t) => {
      c.group.position.y = 0.3 + Math.sin(t * 1.4 + (isGirl ? 1 : 0)) * 0.03;
      if (glow) (glow.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.3 + Math.sin(t * 2.2) * 0.4;
    },
  };
}

// ---------------------------------------------------------------------------
// Thousand-Armed, Thousand-Eyed Guanyin (千手千眼观音)
// One original figure blending three looks: the eleven-headed crown tower and the
// wing-like fans of arms of a Himalayan bronze; the sweet smiling face, red-and-blue
// robe, jewelled crown and golden clouds of a storybook Guanyin; and the tall silver
// aureole of tiny hands, the crystal held at the heart and the lotus-on-clouds base of
// a gilded altar statue. All geometry is procedural.
// ---------------------------------------------------------------------------
/** A small open hand: palm facing +z, fingers along +y. One geometry, for instancing. */
/** An open hand. `lite` builds a ~6x lighter version for the hundreds of tiny halo hands, where caps and roundness are invisible. */
function openHandGeo(size = 1, lite = false) {
  const parts: THREE.BufferGeometry[] = [];
  const palm = lite ? new THREE.SphereGeometry(0.1, 6, 4) : new THREE.SphereGeometry(0.1, 8, 6); palm.scale(0.82, 0.95, 0.36); parts.push(palm);
  [0.1, 0.125, 0.12, 0.095].forEach((len, i) => {
    const f = lite ? new THREE.CylinderGeometry(0.019, 0.019, len + 0.03, 3, 1, true) : new THREE.CapsuleGeometry(0.019, len, 2, 5);
    f.translate(0, 0.075 + len / 2, 0); f.rotateZ((1.5 - i) * 0.09); f.translate(-0.054 + i * 0.036, 0, 0);
    parts.push(f);
  });
  const th = lite ? new THREE.CylinderGeometry(0.021, 0.021, 0.1, 3, 1, true) : new THREE.CapsuleGeometry(0.021, 0.075, 2, 5); th.translate(0, 0.05, 0); th.rotateZ(0.95); th.translate(-0.07, -0.03, 0.01);
  parts.push(th);
  const out = mergeGeometries(parts, false)!;
  out.scale(size, size, size);
  return out;
}
const v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
function tubeMesh(pts: number[][], r: number, mat: THREE.Material, closed = false, seg = 48) {
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v3), closed, 'centripetal'), seg, r, 6, closed), mat);
}
/** Points on an upright ellipse (in the xy plane) centred at (0, cy, z). */
function ellipsePts(a: number, b: number, cy: number, z: number, n = 72) {
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [Math.cos(t) * a, cy + Math.sin(t) * b, z]; });
}

function thousandArmGuanyin(p: P): Built {
  const s = p.scale ?? 1;
  const g = new THREE.Group();
  const gilt = new THREE.MeshStandardMaterial({ color: 0xe8bb5e, metalness: 0.72, roughness: 0.3, emissive: 0x6a4512, emissiveIntensity: 0.7 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xf9e2b8, metalness: 0.2, roughness: 0.45, emissive: 0x8a6634, emissiveIntensity: 0.68 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xe6e9f0, metalness: 0.7, roughness: 0.3, emissive: 0x5c606a, emissiveIntensity: 0.5, side: THREE.DoubleSide });
  const red = toon(0xc7342b, 0.14), redD = toon(0xc7342b, 0.14, { side: THREE.DoubleSide });
  const blue = toon(0x3e7eaa, 0.14), teal = toon(0x58b4ad, 0.18), hair = toon(0x1d1a24, 0.06), lacquer = toon(0x2b1813, 0.05);
  const cloud = toon(0xf1c45c, 0.24), orange = toon(0xf08a3a, 0.2), ink = basic(0x3a2416);

  // --- base: lacquered plinth with a gold-framed 千手觀音 plaque, golden clouds, double lotus
  g.add(mesh(new THREE.BoxGeometry(3.4, 0.34, 2.5), lacquer, 0, 0.17, 0));
  for (const y of [0.03, 0.34]) g.add(mesh(new THREE.BoxGeometry(3.48, 0.06, 2.58), GOLD, 0, y, 0));
  const plaque = mesh(new THREE.PlaneGeometry(1.25, 0.3), new THREE.MeshBasicMaterial({ map: Tex.plaque('千手觀音') }), 0, 0.18, 1.256);
  plaque.castShadow = false; g.add(plaque);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, r = 1.22 + (i % 2) * 0.14;
    g.add(sph(0.3 - (i % 2) * 0.07, cloud, Math.cos(a) * r, 0.5 + (i % 3) * 0.05, Math.sin(a) * r * 0.78, 1.25, 0.6, 1, 12));
  }
  for (const [x, z, rz] of [[-0.75, 1.02, 0.4], [0, 1.16, -0.2], [0.75, 1.02, 2.6], [-1.25, 0.55, 1.4], [1.25, 0.55, -1.1]]) {
    const curl = mesh(new THREE.TorusGeometry(0.15, 0.034, 6, 18, Math.PI * 1.55), GOLD, x, 0.56, z); curl.rotation.z = rz; g.add(curl);
  }
  const under = new THREE.SphereGeometry(0.4, 10, 8); under.scale(1, 0.5, 0.42);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26; const m = mesh(under, toon(0xf3cf7a, 0.22), Math.cos(a) * 0.98, 0.7, Math.sin(a) * 0.98); m.rotation.y = -a; m.rotation.z = -0.35; m.scale.setScalar(0.85); g.add(m); }
  const lotus = lotusSeat(1.18); lotus.position.y = 0.64; g.add(lotus);

  // --- body: blue under-robe, open red over-robe with gold borders (feet stand at FY)
  const FY = 1.05;
  const prof = (k: number, from = 0) => [[0.6, 0], [0.57, 0.22], [0.5, 1.1], [0.41, 1.7], [0.47, 2.1], [0.53, 2.42], [0.36, 2.62], [0.14, 2.72]]
    .slice(from).map(([x, y]) => new THREE.Vector2(x * k, y));
  const inner = mesh(new THREE.LatheGeometry([new THREE.Vector2(0.001, 0), ...prof(1), new THREE.Vector2(0.001, 2.73)], 28), blue, 0, FY, 0);
  inner.scale.z = 0.72; g.add(inner);
  const OPEN = 0.42;
  const coatPts = [new THREE.Vector2(0.64, 0.14), ...prof(1.07, 1).slice(0, 6)];
  const coat = mesh(new THREE.LatheGeometry(coatPts, 30, OPEN, Math.PI * 2 - OPEN * 2), redD, 0, FY, 0); coat.scale.z = 0.72; g.add(coat);
  for (const sx of [-1, 1]) {
    const phi = sx * OPEN;
    g.add(tubeMesh(coatPts.map((v) => [Math.sin(phi) * v.x * 1.01, FY + v.y, Math.cos(phi) * v.x * 0.72 * 1.01]), 0.03, GOLD, false, 24));
  }
  const hem = mesh(new THREE.TorusGeometry(0.665, 0.035, 6, 36), GOLD, 0, FY + 0.15, 0); hem.rotation.x = Math.PI / 2; hem.scale.set(1, 0.72, 1); g.add(hem);
  const sash = mesh(new THREE.TorusGeometry(0.455, 0.05, 6, 32), GOLD, 0, FY + 1.7, 0); sash.rotation.x = Math.PI / 2; sash.scale.set(1, 0.72, 1); g.add(sash);
  g.add(sph(0.075, red, 0, FY + 1.7, 0.34, 1, 1, 0.5, 10));
  for (const sx of [-1, 1]) { const t = cap(0.028, 0.75, GOLD, sx * 0.07, FY + 1.25, 0.4); t.rotation.z = sx * 0.05; t.rotation.x = 0.05; g.add(t); }
  for (const sx of [-1, 1]) g.add(sph(0.11, gilt, sx * 0.17, FY + 0.06, 0.42, 0.8, 0.45, 1.3, 10)); // toes under the hem
  // jewelled chains (yingluo): a necklace and a long loop to the knees
  g.add(tubeMesh([[-0.33, FY + 2.5, 0.2], [-0.2, FY + 2.25, 0.36], [0, FY + 2.15, 0.39], [0.2, FY + 2.25, 0.36], [0.33, FY + 2.5, 0.2]], 0.028, GOLD, false, 24));
  g.add(tubeMesh([[-0.38, FY + 2.35, 0.24], [-0.42, FY + 1.6, 0.36], [-0.25, FY + 0.95, 0.43], [0, FY + 0.78, 0.47], [0.25, FY + 0.95, 0.43], [0.42, FY + 1.6, 0.36], [0.38, FY + 2.35, 0.24]], 0.02, GOLD, false, 40));
  g.add(sph(0.06, red, 0, FY + 2.12, 0.42, 1, 1.2, 0.6, 10));
  g.add(sph(0.055, teal, 0, FY + 0.74, 0.5, 1, 1.3, 0.6, 10));
  g.add(cyl(0.13, 0.15, 0.3, skin, 0, FY + 2.75, 0, 12)); // neck
  // embroidery: a crossed gold collar, gold flowers on the red robe, gold cloud rings on the blue panel
  for (const sx of [-1, 1]) g.add(tubeMesh([[sx * 0.2, FY + 2.66, 0.12], [sx * 0.12, FY + 2.45, 0.33], [-sx * 0.04, FY + 2.2, 0.39]], 0.035, GOLD, false, 12));
  const rAt = (y: number) => { const pr = prof(1.07); for (let i = 1; i < pr.length; i++) if (y <= pr[i].y) { const a = pr[i - 1], b = pr[i]; return a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x); } return 0.4; };
  for (const [phi, y] of [[0.75, 0.45], [1.15, 0.85], [0.8, 1.25], [1.3, 0.3], [1.0, 1.95], [1.4, 1.45], [0.7, 2.2]]) {
    for (const sx of [-1, 1]) {
      const r = rAt(y) + 0.008, a = sx * phi;
      const fl = new THREE.Group(); fl.position.set(Math.sin(a) * r, FY + y, Math.cos(a) * r * 0.72); fl.rotation.y = a * 0.85; g.add(fl);
      fl.add(sph(0.03, GOLD, 0, 0, 0, 1, 1, 0.4, 8));
      for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2; fl.add(sph(0.032, GOLD, Math.cos(t) * 0.05, Math.sin(t) * 0.05, -0.005, 1, 1, 0.35, 6)); }
    }
  }
  for (const y of [0.35, 0.62]) { const rr = mesh(new THREE.TorusGeometry(0.07, 0.016, 6, 16), GOLD, 0, FY + y, 0.6 * (1 - y * 0.08) * 0.72 + 0.02); g.add(rr); }

  // --- head: a sweet smiling face (closed crescent eyes, rosy cheeks)
  const hy = FY + 3.15;
  g.add(sph(0.41, skin, 0, hy, 0, 1, 1.06, 0.96, 26));
  for (const sx of [-1, 1]) {
    const eye = mesh(new THREE.TorusGeometry(0.068, 0.015, 6, 16, Math.PI), ink, sx * 0.145, hy - 0.01, 0.37); eye.rotation.y = sx * 0.32; g.add(eye);
    const brow = mesh(new THREE.TorusGeometry(0.09, 0.008, 4, 14, Math.PI), ink, sx * 0.15, hy + 0.13, 0.36); brow.rotation.y = sx * 0.32; brow.scale.y = 0.45; g.add(brow);
    const b = mesh(new THREE.CircleGeometry(0.075, 16), BLUSH, sx * 0.22, hy - 0.11, 0.33); b.rotation.y = sx * 0.55; b.castShadow = false; g.add(b);
    g.add(sph(0.085, skin, sx * 0.41, hy - 0.1, 0, 0.5, 1.9, 0.7, 10)); // long ear lobes
    // earring: gold ring, red bead, teal tassel
    const ring = mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 14), GOLD, sx * 0.43, hy - 0.3, 0.02); ring.rotation.y = Math.PI / 2; g.add(ring);
    g.add(sph(0.035, red, sx * 0.43, hy - 0.37, 0.02, 1, 1, 1, 8));
    const tas = mesh(new THREE.ConeGeometry(0.035, 0.16, 8), teal, sx * 0.43, hy - 0.47, 0.02); tas.rotation.x = Math.PI; g.add(tas);
  }
  g.add(sph(0.032, basic(0xd8443c), 0, hy + 0.2, 0.395, 1, 1, 0.5, 8)); // urna
  g.add(sph(0.04, skin, 0, hy - 0.07, 0.4, 0.9, 1, 0.7, 8)); // nose
  const smile = mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI), basic(0xb4443c), 0, hy - 0.19, 0.38); smile.rotation.z = Math.PI; smile.scale.y = 0.7; g.add(smile);
  // black hair: a cap leaving the forehead clear, and long locks over the shoulders
  const hcap = mesh(new THREE.SphereGeometry(0.435, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.45), hair, 0, hy + 0.02, -0.03); hcap.rotation.x = -0.4; g.add(hcap);
  g.add(sph(0.36, hair, 0, hy - 0.12, -0.2, 1.1, 1.15, 0.7, 16));
  for (const sx of [-1, 1]) {
    g.add(tubeMesh([[sx * 0.36, hy + 0.05, 0.02], [sx * 0.44, hy - 0.4, 0.06], [sx * 0.45, FY + 2.42, 0.16], [sx * 0.39, FY + 2.05, 0.28]], 0.055, hair, false, 20));
    g.add(tubeMesh([[sx * 0.3, hy - 0.1, -0.25], [sx * 0.32, FY + 2.3, -0.36], [sx * 0.26, FY + 1.5, -0.4]], 0.09, hair, false, 16));
  }
  // jewelled crown: a gold band, leaf points, a red flower medallion and tasselled side discs
  const band = mesh(new THREE.TorusGeometry(0.405, 0.036, 6, 36), GOLD, 0, hy + 0.24, -0.02); band.rotation.x = Math.PI / 2 + 0.2; g.add(band);
  const leaf = new THREE.ConeGeometry(0.075, 0.24, 4); leaf.scale(1, 1, 0.35);
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.36, big = i === 3;
    const m = mesh(leaf, GOLD, Math.sin(a) * 0.4, hy + 0.36 + (big ? 0.07 : 0) - Math.abs(a) * 0.08, Math.cos(a) * 0.38 - 0.03);
    m.rotation.y = a; m.rotation.x = -0.25; if (big) m.scale.setScalar(1.55); g.add(m);
  }
  const med = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 16), red, 0, hy + 0.45, 0.4); med.rotation.x = Math.PI / 2 - 0.25; g.add(med);
  g.add(sph(0.035, GOLD, 0, hy + 0.455, 0.425, 1, 1, 0.6, 8));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.add(sph(0.03, orange, Math.cos(a) * 0.105, hy + 0.45 + Math.sin(a) * 0.105, 0.41, 1, 1, 0.6, 6)); }
  for (const sx of [-1, 1]) {
    const disc = mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 16), GOLD, sx * 0.36, hy + 0.36, 0.14); disc.rotation.y = sx * 0.9; g.add(disc);
    g.add(sph(0.032, red, sx * 0.36, hy + 0.36, 0.14, 1, 1, 1, 8));
    g.add(cap(0.012, 0.22, GOLD, sx * 0.44, hy + 0.14, 0.1));
    const t2 = mesh(new THREE.ConeGeometry(0.04, 0.18, 8), teal, sx * 0.44, hy - 0.06, 0.1); t2.rotation.x = Math.PI; g.add(t2);
  }
  // eleven faces stacked above: three tiers of three, a fierce face, and Amitabha on top
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.3, 1.25, 12), gilt, 0, hy + 1.12, -0.12));
  const tiers: [number, number, number][] = [[3, 0.66, 0.19], [3, 0.98, 0.165], [3, 1.26, 0.142], [1, 1.5, 0.13], [1, 1.72, 0.115]];
  for (const [n, dy, r] of tiers) {
    for (let i = 0; i < n; i++) {
      const a = n === 1 ? 0 : (i - 1) * 0.95, R = r * 1.2;
      const x = Math.sin(a) * R, z = Math.cos(a) * R - R - 0.02, y = hy + dy;
      const head = new THREE.Group(); head.position.set(x, y, z); head.rotation.y = a; g.add(head);
      head.add(sph(r, skin, 0, 0, 0, 1, 1.06, 0.95, 14));
      for (const ex of [-1, 1]) head.add(mesh(new THREE.TorusGeometry(r * 0.2, r * 0.05, 4, 10, Math.PI), ink, ex * r * 0.36, -r * 0.02, r * 0.9));
      head.add(sph(r * 0.08, basic(0xd8443c), 0, r * 0.45, r * 0.92, 1, 1, 0.5, 6));
      head.add(cyl(r * 0.98, r * 1.04, r * 0.36, GOLD, 0, r * 0.82, -r * 0.05, 12));
      for (const px of [-0.55, 0, 0.55]) { const pt = mesh(leaf, GOLD, px * r, r * 1.08, r * 0.72); pt.scale.setScalar(r * 2.6); pt.rotation.x = -0.2; head.add(pt); }
    }
  }
  g.add(sph(0.075, hair, 0, hy + 1.9, -0.02, 1, 1.15, 1, 10)); // Amitabha's topknot
  g.add(sph(0.045, GLOW_GOLD, 0, hy + 2.0, -0.02, 1, 1.2, 1, 8));

  // --- the main pair of hands joined at the heart, holding a clear crystal jewel
  for (const sx of [-1, 1]) {
    const up = tubeMesh([[sx * 0.5, FY + 2.42, -0.02], [sx * 0.58, FY + 2.12, 0.08], [sx * 0.46, FY + 1.92, 0.3], [sx * 0.12, FY + 2.02, 0.5]], 0.1, red, false, 20); g.add(up);
    const sleeve = mesh(new THREE.ConeGeometry(0.2, 0.62, 16, 1, true), redD, sx * 0.47, FY + 1.62, 0.26); g.add(sleeve);
    const cuff = mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 20), GOLD, sx * 0.47, FY + 1.31, 0.26); cuff.rotation.x = Math.PI / 2; g.add(cuff);
    g.add(cyl(0.075, 0.075, 0.05, GOLD, sx * 0.1, FY + 2.05, 0.52, 10));
    const palm = sph(0.1, skin, sx * 0.04, FY + 2.19, 0.56, 0.42, 1.18, 0.85, 12); palm.rotation.z = sx * 0.1; g.add(palm);
  }
  const crystal = anim(mesh(new THREE.IcosahedronGeometry(0.105, 1), new THREE.MeshStandardMaterial({ color: 0xeef8ff, emissive: 0x9ad6ff, emissiveIntensity: 1.2, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.88 }), 0, FY + 1.95, 0.67));
  crystal.castShadow = false; g.add(crystal);
  // the second pair rests at the waist, holding an alms bowl
  for (const sx of [-1, 1]) {
    g.add(tubeMesh([[sx * 0.46, FY + 1.58, 0.18], [sx * 0.36, FY + 1.42, 0.42], [sx * 0.14, FY + 1.36, 0.58]], 0.075, red, false, 12));
    g.add(sph(0.09, skin, sx * 0.1, FY + 1.33, 0.62, 1.1, 0.4, 1.2, 10));
  }
  const bowl = mesh(new THREE.SphereGeometry(0.16, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), GOLD, 0, FY + 1.5, 0.64); bowl.scale.y = 0.7; g.add(bowl);
  // long teal scarves floating down to the lotus, and a loop across the knees
  for (const sx of [-1, 1]) {
    g.add(tubeMesh([[sx * 0.3, FY + 2.56, -0.12], [sx * 0.62, FY + 2.3, 0.0], [sx * 0.72, FY + 1.6, 0.22], [sx * 0.8, FY + 0.95, 0.36], [sx * 1.0, FY + 0.45, 0.28], [sx * 1.12, FY + 0.08, 0.12]], 0.038, teal, false, 36));
  }
  g.add(tubeMesh([[-0.64, FY + 1.55, 0.26], [-0.45, FY + 0.95, 0.44], [0, FY + 0.62, 0.52], [0.45, FY + 0.95, 0.44], [0.64, FY + 1.55, 0.26]], 0.033, teal, false, 30));

  // --- round golden nimbus behind the heads
  const nimbus = mesh(new THREE.CircleGeometry(0.82, 40), gilt, 0, hy + 0.55, -0.48); nimbus.castShadow = false; g.add(nimbus);
  const nimRim = mesh(new THREE.TorusGeometry(0.84, 0.035, 6, 48), GLOW_GOLD, 0, hy + 0.55, -0.46); g.add(nimRim);

  // --- two wing-like fans of arms (four layers each), open golden hands with an eye in every palm
  const handGeo = openHandGeo(1.1);
  const armGeo = new THREE.CapsuleGeometry(0.042, 1, 3, 7); armGeo.rotateZ(Math.PI / 2); armGeo.translate(0.5, 0, 0);
  const braceGeo = new THREE.TorusGeometry(0.052, 0.014, 5, 12); braceGeo.rotateY(Math.PI / 2);
  const attrGeo = new THREE.OctahedronGeometry(0.07, 0);
  const layers: [number, number, number][] = [[13, 1.4, -0.47], [12, 1.2, -0.38], [11, 1.0, -0.29], [10, 0.82, -0.2]];
  const NF = layers.reduce((n, l) => n + l[0], 0) * 2;
  const fArms = new THREE.InstancedMesh(armGeo, gilt, NF), fBr = new THREE.InstancedMesh(braceGeo, GOLD, NF), fHands = new THREE.InstancedMesh(handGeo, gilt, NF);
  const fW = new THREE.InstancedMesh(new THREE.SphereGeometry(0.028, 8, 6).scale(1.4, 0.8, 0.4), basic(0xffffff), NF);
  const fP = new THREE.InstancedMesh(new THREE.SphereGeometry(0.016, 6, 5), basic(0x241a12), NF);
  const fAttr = new THREE.InstancedMesh(attrGeo, new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.35, emissive: 0x332200, emissiveIntensity: 0.45 }), NF);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), one = new THREE.Vector3(1, 1, 1), sc = new THREE.Vector3(), pos = new THREE.Vector3(), col = new THREE.Color();
  const attrCols = [0xffd34a, 0xf49ac1, 0x6fc29a, 0x6aa8e8, 0xffffff, 0xe8564a];
  let k = 0;
  for (const sx of [-1, 1]) {
    layers.forEach(([n, len, z], li) => {
      for (let i = 0; i < n; i++) {
        const t = (i + (li % 2) * 0.5) / (n - 0.5);
        const ang0 = -0.8 + t * 2.3; // from down-and-out to up-and-out, like a pair of wings
        const ang = sx > 0 ? ang0 : Math.PI - ang0;
        const L = len * (0.9 + 0.1 * Math.sin(t * Math.PI));
        const ox = sx * 0.4, oy = FY + 2.3 + li * 0.04;
        q.setFromAxisAngle(Z, ang);
        m4.compose(pos.set(ox, oy, z), q, sc.set(L, 1, 1)); fArms.setMatrixAt(k, m4);
        const cx = Math.cos(ang), cy = Math.sin(ang);
        m4.compose(pos.set(ox + cx * L * 0.88, oy + cy * L * 0.88, z), q, one); fBr.setMatrixAt(k, m4);
        q.setFromAxisAngle(Z, ang - Math.PI / 2);
        m4.compose(pos.set(ox + cx * (L + 0.03), oy + cy * (L + 0.03), z + 0.02), q, one); fHands.setMatrixAt(k, m4);
        m4.compose(pos.set(ox + cx * (L + 0.035), oy + cy * (L + 0.035), z + 0.055), q, one); fW.setMatrixAt(k, m4);
        m4.compose(pos.set(ox + cx * (L + 0.035), oy + cy * (L + 0.035), z + 0.068), q, one); fP.setMatrixAt(k, m4);
        m4.compose(pos.set(ox + cx * (L + 0.17), oy + cy * (L + 0.17), z + 0.09), q, (k % 3 === 0) ? one : sc.set(0, 0, 0)); fAttr.setMatrixAt(k, m4);
        fAttr.setColorAt(k, col.setHex(attrCols[k % attrCols.length]));
        k++;
      }
    });
  }
  fW.castShadow = fP.castShadow = false;
  g.add(fArms, fBr, fHands, fAttr, fW, fP);

  // --- the tall silver aureole: an oval of a thousand tiny silver hands
  // sized to stand under the hall ceiling (6.35 m) at scale 0.9
  const AC = FY + 2.6, AZ = -0.62, AX = 2.0, AY = 2.62;
  const aura = mesh(new THREE.CircleGeometry(1, 72), silver, 0, AC, AZ - 0.04); aura.scale.set(AX, AY, 1); aura.castShadow = false; g.add(aura);
  const inner2 = mesh(new THREE.CircleGeometry(1, 60), new THREE.MeshStandardMaterial({ color: 0xf0d58c, metalness: 0.5, roughness: 0.4, emissive: 0x7a5a1a, emissiveIntensity: 0.5 }), 0, AC, AZ - 0.02);
  inner2.scale.set(AX * 0.44, AY * 0.44, 1); inner2.castShadow = false; g.add(inner2);
  const rim = anim(tubeMesh(ellipsePts(AX + 0.04, AY + 0.04, AC, AZ), 0.065, GLOW_GOLD, true, 96)); g.add(rim);
  g.add(tubeMesh(ellipsePts(AX * 0.45, AY * 0.45, AC, AZ + 0.01), 0.03, GOLD, true, 72));
  const tiny = openHandGeo(0.74, true);
  const rings = [0.47, 0.535, 0.6, 0.665, 0.73, 0.795, 0.86, 0.925, 0.985];
  const perim = 2 * Math.PI * Math.sqrt((AX * AX + AY * AY) / 2), GAP = 0.13;
  const NT = rings.reduce((n, r) => n + Math.round((perim * r) / GAP), 0);
  const tHands = new THREE.InstancedMesh(tiny, silver, NT);
  let j = 0;
  rings.forEach((r, ri) => {
    const n = Math.round((perim * r) / GAP);
    for (let i = 0; i < n; i++) {
      const t = ((i + (ri % 2) * 0.5) / n) * Math.PI * 2;
      const x = Math.cos(t) * AX * r, y = AC + Math.sin(t) * AY * r;
      const nrm = Math.atan2(Math.sin(t) / AY, Math.cos(t) / AX);
      q.setFromAxisAngle(Z, nrm - Math.PI / 2 + Math.sin(i * 2.3) * 0.08);
      m4.compose(pos.set(x, y, AZ + ri * 0.006), q, one); tHands.setMatrixAt(j, m4);
      j++;
    }
  });
  tHands.castShadow = false; g.add(tHands);

  g.scale.setScalar(s);
  compact(g);
  return {
    group: g, colliders: [{ x: 0, z: 0, r: 2.1 * s }],
    update: (t) => {
      (rim.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.8 + Math.sin(t * 0.8) * 0.25;
      (crystal.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.0 + Math.sin(t * 1.6) * 0.35;
    },
  };
}

// ---------------------------------------------------------------------------
// The white dragon (the Dragon Girl in dragon form) circling the temple
// ---------------------------------------------------------------------------
/** A tapered, gently curved ribbon along +y with a white-to-blue gradient (mane hair). */
function strandGeo(len: number, w: number, bend = 0.25) {
  const g = new THREE.PlaneGeometry(w, len, 1, 6); g.translate(0, len / 2, 0);
  const pos = g.attributes.position, cols = new Float32Array(pos.count * 3);
  const root = new THREE.Color(0xf6faff), mid = new THREE.Color(0xb8dcff), tip = new THREE.Color(0x4f86e6), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const f = pos.getY(i) / len;
    pos.setX(i, pos.getX(i) * (1 - f * 0.85)); pos.setZ(i, -Math.sin(f * Math.PI * 0.5) * bend * len);
    if (f < 0.5) c.copy(root).lerp(mid, f * 2); else c.copy(mid).lerp(tip, (f - 0.5) * 2);
    cols.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return g;
}

function whiteDragon(p: P): Built {
  const pts: [number, number, number][] = p.points;
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z, y]) => new THREE.Vector3(x, y, z)), true, 'centripetal');
  const L = curve.getLength();
  const speed = p.speed ?? 7;
  const N = 64, SPACING = 0.72;
  const g = new THREE.Group(); g.userData.dynamic = true;
  // her own materials, so they can glow brighter at night
  const scaleM = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: GRADIENT, emissive: 0xeef4ff, emissiveIntensity: 0.2 });
  const bellyM = new THREE.MeshToonMaterial({ color: 0xf8ecd8, gradientMap: GRADIENT, emissive: 0xf8ecd8, emissiveIntensity: 0.22 });
  const ridgeM = new THREE.MeshBasicMaterial({ color: 0x8fd0ff });
  const hairM = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const horn = toon(0xf4e2b0, 0.3), mane = toon(0x9fc8f4, 0.35);
  const body = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 10), scaleM, N);
  const bellies = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6).scale(0.72, 0.5, 0.9), bellyM, N);
  const ridge = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6).scale(0.5, 0.35, 1.2), ridgeM, N);
  // mane on the first 92% of segments; one shared limit so the instance buffer always fits every strand
  // (a mismatch once drew 4 unfilled strands as a long white line down to the hall floor at the origin)
  const HAIRS = 4, HAIR_SEGS = Math.ceil(N * 0.92), nHair = HAIR_SEGS * HAIRS;
  const hair = new THREE.InstancedMesh(strandGeo(1, 0.42, 0.35), hairM, nHair);
  // pearly iridescence: a soft shift of lavender, aqua and blush along her length
  const iri = [0xf6f2ff, 0xeef9ff, 0xfff4f8, 0xf2fbff].map((c) => new THREE.Color(c));
  const tmp = new THREE.Color();
  for (let i = 0; i < N; i++) { const f = (i / N) * (iri.length - 1), k = Math.floor(f); body.setColorAt(i, tmp.copy(iri[k]).lerp(iri[Math.min(k + 1, iri.length - 1)], f - k)); }
  for (const m of [body, bellies, ridge, hair]) { m.frustumCulled = false; m.castShadow = false; g.add(m); }
  const radius = (i: number) => 0.6 * Math.pow(1 - i / N, 0.5) + 0.08 - (i < 4 ? 0.06 * (4 - i) : 0);
  // head: long and elegant, with cheek fur, antlers, whiskers and gentle eyes
  const head = anim(new THREE.Group()); g.add(head); g.userData.head = head;
  head.add(sph(0.52, scaleM, 0, 0.1, 0, 0.92, 0.78, 1.15, 20));
  head.add(sph(0.36, scaleM, 0, -0.02, 0.7, 0.8, 0.58, 1.45));
  head.add(sph(0.3, bellyM, 0, -0.22, 0.58, 0.85, 0.32, 1.4));
  head.add(sph(0.06, ridgeM, 0, 0.42, 0.45, 1, 0.6, 2.2, 8)); // glowing brow mark
  for (const sx of [-1, 1]) {
    head.add(sph(0.06, toon(0xffc4d0, 0.3), sx * 0.12, 0.04, 1.2, 1, 0.8, 0.6, 8)); // nostrils
    const e = animeEye(0.14, 0x3a9ad8); e.position.set(sx * 0.32, 0.24, 0.42); e.rotation.y = sx * 0.6; head.add(e);
    head.add(sph(0.11, mane, sx * 0.32, 0.4, 0.4, 1.7, 0.45, 0.8)); // brows
    blush(head, 0.07, sx * 0.36, 0.0, 0.6, sx * 0.6);
    // slender antlers with two tines
    const beam = cyl(0.04, 0.07, 0.95, horn, sx * 0.26, 0.78, -0.25, 8); beam.rotation.set(-0.75, 0, sx * -0.3); head.add(beam);
    const t1 = cyl(0.025, 0.04, 0.4, horn, sx * 0.42, 0.96, -0.12, 6); t1.rotation.set(0.2, 0, sx * -0.95); head.add(t1);
    const t2 = cyl(0.022, 0.036, 0.36, horn, sx * 0.36, 1.12, -0.5, 6); t2.rotation.set(-0.5, 0, sx * -1.1); head.add(t2);
    // flowing cheek fur and a mane that streams back from the head
    for (let k = 0; k < 7; k++) {
      const s = new THREE.Mesh(strandGeo(0.7 + k * 0.12, 0.2, 0.4), hairM);
      s.position.set(sx * 0.38, 0.05 + (k % 3) * 0.12, 0.25 - k * 0.12);
      s.rotation.set(-1.9 + (k % 2) * 0.25, sx * 0.25, sx * (0.9 + (k % 3) * 0.25)); head.add(s);
    }
  }
  for (let k = 0; k < 9; k++) {
    const s = new THREE.Mesh(strandGeo(1.1 + (k % 3) * 0.3, 0.24, 0.5), hairM);
    s.position.set((k - 4) * 0.08, 0.5, -0.2 - (k % 3) * 0.1); s.rotation.set(-1.75, 0, (k - 4) * 0.12); head.add(s);
  }
  // whiskers that sway
  const whiskers: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(sx * 0.4, -0.1, -0.2), new THREE.Vector3(sx * 1.0, 0.05, -0.8), new THREE.Vector3(sx * 1.5, -0.2, -1.6)]);
    const w = anim(mesh(new THREE.TubeGeometry(c, 16, 0.022, 5), horn, sx * 0.16, -0.02, 1.12)); w.castShadow = false; head.add(w); whiskers.push(w);
  }
  // four small legs with claws
  const legs: { o: THREE.Group; i: number; side: number }[] = [];
  for (const [i, side] of [[10, 1], [10, -1], [36, 1], [36, -1]] as [number, number][]) {
    const o = anim(new THREE.Group());
    o.add(cap(0.09, 0.42, scaleM, 0, -0.3, 0));
    o.add(tuft(mane, 0.05, 0.22, 5, 0, -0.15, -0.08, new THREE.Vector3(0, 0.3, -1), 0.8));
    for (let k = -1; k <= 1; k++) { const c = mesh(new THREE.ConeGeometry(0.035, 0.15, 5), horn, k * 0.06, -0.62, 0.06); c.rotation.x = 0.8; o.add(c); }
    g.add(o); legs.push({ o, i, side });
  }
  // a plume of hair at the tail tip
  const tail = anim(new THREE.Group()); g.add(tail);
  for (let k = 0; k < 9; k++) { const s = new THREE.Mesh(strandGeo(1.3 + (k % 3) * 0.25, 0.26, 0.2), hairM); s.rotation.set(-Math.PI / 2 - 0.15 + (k % 3) * 0.12, 0, (k - 4) * 0.22); tail.add(s); }
  // the luminous pearl she offers to Guanyin, flying just ahead
  const pearl = mesh(new THREE.SphereGeometry(0.42, 20, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xcfeeff, emissiveIntensity: 1.8, roughness: 0.1 }), 0, 0, 0);
  const pearlGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.soft(), color: 0xbfe6ff, transparent: true, depthWrite: false, opacity: 0.85 }));
  pearlGlow.scale.setScalar(2.6); pearl.add(pearlGlow); g.add(anim(pearl));
  // a trail of soft blue light motes
  const NM = 110;
  const moteGeo = new THREE.BufferGeometry(); const motePos = new Float32Array(NM * 3);
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteM = new THREE.PointsMaterial({ map: Tex.soft(), color: 0xa8dcff, size: 0.45, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
  const motes = new THREE.Points(moteGeo, moteM); motes.frustumCulled = false; g.add(motes);
  const moteSeed = Array.from({ length: NM }, (_, k) => [Math.sin(k * 12.9) * 0.5 + 0.5, Math.sin(k * 78.2) * 0.5 + 0.5, Math.sin(k * 37.7) * 0.5 + 0.5]);
  let label: THREE.Sprite | null = null;
  if (p.label) {
    label = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.label(p.label, 'rgba(235,245,255,0.92)', '#2a4a66'), transparent: true, depthTest: false }));
    label.scale.set(5, 0.94, 1); label.renderOrder = 10; g.add(label);
  }
  head.scale.setScalar(1.5); // a big, readable face from the ground
  const headVc = compact(g, { ownMaterials: true }).filter((m) => m !== scaleM && m !== bellyM && (m as THREE.MeshToonMaterial).isMeshToonMaterial) as THREE.MeshToonMaterial[];
  // high in the sky her shadow would be a faint smudge: skip the shadow pass
  g.traverse((o) => { o.castShadow = false; });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), upv = new THREE.Vector3(), pos = new THREE.Vector3(), tan = new THREE.Vector3(), sc = new THREE.Vector3();
  const look = new THREE.Matrix4(), fwd = new THREE.Vector3(), lat = new THREE.Vector3(), dir = new THREE.Vector3(), base = new THREE.Vector3();
  const nrm = new THREE.Vector3(), xAx = new THREE.Vector3(), basis = new THREE.Matrix4();
  const frameAt = (i: number, t: number) => {
    const u = (((t * speed - i * SPACING) / L) % 1 + 1) % 1;
    curve.getPointAt(u, pos); curve.getTangentAt(u, tan);
    side.crossVectors(tan, up).normalize(); upv.crossVectors(side, tan).normalize();
    const k = i / N, wave = t * 2.2 - i * 0.26;
    pos.addScaledVector(side, Math.sin(wave) * 1.0 * (0.25 + k)).addScaledVector(upv, Math.cos(wave * 0.8) * 0.8 * (0.25 + k));
    return pos;
  };
  const segPos: THREE.Vector3[] = Array.from({ length: N + 1 }, () => new THREE.Vector3());
  return {
    group: g, colliders: [],
    update: (t, _dt, night = 0) => {
      for (let i = 0; i <= N; i++) segPos[i].copy(frameAt(i, t));
      let h = 0;
      for (let i = 0; i < N; i++) {
        const a = segPos[i], b = segPos[i + 1];
        look.lookAt(a, b, up); q.setFromRotationMatrix(look); // +z points along her travel
        const r = radius(i);
        m4.compose(a, q, sc.set(r, r * 0.95, r * 1.45)); body.setMatrixAt(i, m4);
        m4.compose(base.copy(a).addScaledVector(up, -r * 0.3), q, sc.set(r, r, r * 1.35)); bellies.setMatrixAt(i, m4);
        lat.set(1, 0, 0).applyQuaternion(q); upv.set(0, 1, 0).applyQuaternion(q); fwd.set(0, 0, 1).applyQuaternion(q);
        m4.compose(base.copy(a).addScaledVector(upv, r * 0.88), q, sc.set(r * 0.32, r * 0.5, r * 0.9)); ridge.setMatrixAt(i, m4);
        if (i < HAIR_SEGS) {
          // mane hair streaming back and rippling in the wind of her flight
          const len = 0.8 + 1.5 * Math.pow(1 - i / N, 1.2) + (i < 6 ? 0.6 : 0);
          for (let k = 0; k < HAIRS; k++) {
            const spread = (k - 1.5) * 0.45, wv = Math.sin(t * 4 - i * 0.45 + k * 1.3);
            dir.copy(fwd).multiplyScalar(-0.9).addScaledVector(upv, 0.55 + wv * 0.2).addScaledVector(lat, spread + wv * 0.15).normalize();
            // ribbon faces sideways so the hair reads from below and from the side
            nrm.copy(lat).addScaledVector(upv, 0.4 * (k - 1.5));
            nrm.addScaledVector(dir, -nrm.dot(dir)).normalize();
            xAx.crossVectors(dir, nrm).normalize();
            q.setFromRotationMatrix(basis.makeBasis(xAx, dir, nrm));
            m4.compose(base.copy(a).addScaledVector(upv, r * 0.8).addScaledVector(lat, spread * r * 0.6), q, sc.set(r * 2.2 + 0.35, len, 1));
            hair.setMatrixAt(h++, m4);
          }
        }
      }
      hair.count = h;
      body.instanceMatrix.needsUpdate = bellies.instanceMatrix.needsUpdate = ridge.instanceMatrix.needsUpdate = hair.instanceMatrix.needsUpdate = true;
      // head looks where she flies
      look.lookAt(segPos[0], segPos[1], up); head.quaternion.setFromRotationMatrix(look);
      head.position.copy(segPos[0]).addScaledVector(fwd.set(0, 0, 1).applyQuaternion(head.quaternion), 0.75);
      head.rotateX(Math.sin(t * 1.3) * 0.08);
      whiskers.forEach((w, k) => { w.rotation.y = Math.sin(t * 2 + k * 1.7) * 0.25; w.rotation.x = Math.cos(t * 1.6 + k) * 0.15; });
      for (const l of legs) {
        const a = segPos[l.i], b = segPos[l.i + 1];
        look.lookAt(a, b, up); l.o.quaternion.setFromRotationMatrix(look);
        l.o.position.copy(a).addScaledVector(side.set(l.side, 0, 0).applyQuaternion(l.o.quaternion), radius(l.i) * 0.85);
        l.o.rotateX(Math.sin(t * 4 + l.i) * 0.5 - 0.3);
      }
      look.lookAt(segPos[N - 1], segPos[N - 2], up); tail.quaternion.setFromRotationMatrix(look); tail.position.copy(segPos[N - 1]);
      // light motes drift off her body and fade behind her
      for (let k = 0; k < NM; k++) {
        const [s0, s1, s2] = moteSeed[k], life = (t * (0.25 + s1 * 0.2) + s0) % 1;
        const idx = Math.min(N, Math.floor(s2 * N * 0.95 + life * 6));
        const pp = segPos[idx], spread = 0.4 + life * 1.6;
        motePos[k * 3] = pp.x + Math.sin(k * 3.1 + t * 0.7) * spread;
        motePos[k * 3 + 1] = pp.y + Math.cos(k * 1.7 + t * 0.5) * spread * 0.6 - life * 1.2;
        motePos[k * 3 + 2] = pp.z + Math.sin(k * 5.3 + t * 0.6) * spread;
      }
      moteGeo.attributes.position.needsUpdate = true;
      moteM.opacity = 0.45 + night * 0.5; moteM.size = 0.4 + night * 0.25;
      // she glows a little brighter after dark
      scaleM.emissiveIntensity = 0.2 + night * 0.4; bellyM.emissiveIntensity = 0.22 + night * 0.3;
      for (const m of headVc) m.emissiveIntensity = 1 + night * 1.2;
      // pearl leads the dragon in a small spiral
      const u = (((t * speed + 3.2) / L) % 1 + 1) % 1;
      curve.getPointAt(u, pearl.position);
      pearl.position.y += Math.sin(t * 2.2) * 0.6 + 0.4; pearl.position.x += Math.cos(t * 2.2) * 0.6;
      if (label) label.position.copy(segPos[0]).add(upv.set(0, 2.2, 0));
    },
    api: { headPos: () => head.position.toArray(), hair: () => hair.count },
  };
}

// ---------------------------------------------------------------------------
// Animal pairs (male and female)
// ---------------------------------------------------------------------------
interface Animal { o: THREE.Group; legs: THREE.Object3D[]; extra?: (t: number, moving: boolean) => void; lids?: THREE.Object3D; deco?: THREE.Object3D }
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const PINK = () => toon(0xf7b6c2, 0.2);
const blush = (o: THREE.Object3D, r: number, x: number, y: number, z: number, ry: number) => o.add(mesh(new THREE.CircleGeometry(r, 12), BLUSH, x, y, z).rotateY(ry));
/** A pair of kawaii eyes plus matching blink lids. */
function eyes(o: THREE.Group, lidMat: THREE.Material, size: number, x: number, y: number, z: number, turn: number, iris?: number) {
  const spots: [number, number, number, number][] = [];
  for (const sx of [-1, 1]) {
    const e = kawaiiEye(size, iris); e.position.set(sx * x, y, z); e.rotation.y = sx * turn; o.add(e);
    spots.push([sx * x, y, z, sx * turn]);
  }
  const l = lids(lidMat, size, spots); o.add(l);
  return l;
}

function quad(bodyR: number, bodyLen: number, legLen: number, mat: THREE.Material, legMat = mat, hoof?: THREE.Material): Animal {
  const o = new THREE.Group(); const legs: THREE.Object3D[] = [];
  o.add(sph(bodyR, mat, 0, legLen + bodyR * 0.8, 0, 1, 0.9, bodyLen));
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * bodyR * 0.55, legLen + bodyR * 0.3, sz * bodyR * bodyLen * 0.6);
    pivot.add(cap(bodyR * 0.22, legLen * 0.75, legMat, 0, -legLen * 0.5, 0));
    if (hoof) pivot.add(cyl(bodyR * 0.2, bodyR * 0.23, legLen * 0.12, hoof, 0, -legLen * 0.97, 0, 10));
    o.add(pivot); legs.push(pivot);
  }
  return { o, legs };
}

function peafowl(male: boolean): Animal {
  const o = new THREE.Group(); const legs: THREE.Object3D[] = [];
  const bodyC = toon(male ? 0x1f6fc2 : 0x9a8668), neckC = toon(male ? 0x2a86d8 : 0x5e9c7a, 0.14), wingC = toon(male ? 0xb8925e : 0x8a7458), white = toon(0xffffff, 0.25), belly = toon(male ? 0x16508e : 0xf2ead8);
  o.add(sph(0.26, bodyC, 0, 0.55, 0, 0.9, 0.85, 1.25));
  o.add(sph(0.2, belly, 0, 0.47, 0.12, 0.85, 0.7, 0.9));
  // barred wings folded on the sides
  for (const sx of [-1, 1]) {
    o.add(sph(0.2, wingC, sx * 0.17, 0.6, -0.05, 0.35, 0.7, 1.15));
    for (let k = 0; k < 4; k++) o.add(sph(0.05, toon(male ? 0x6a4a2a : 0x5a4a38), sx * 0.235, 0.66 - k * 0.07, -0.1 + k * 0.04, 0.25, 0.25, 1.6, 6));
  }
  // neck with a fluffy breast, head with white face stripes
  const neck = cap(0.085, 0.32, neckC, 0, 0.86, 0.2); neck.rotation.x = 0.35; o.add(neck);
  o.add(ruff(neckC, 0.12, 9, 0, 0.72, 0.18, 0.3, 0.07, 0.035));
  o.add(sph(0.13, neckC, 0, 1.1, 0.28));
  for (const sx of [-1, 1]) {
    o.add(sph(0.04, white, sx * 0.1, 1.16, 0.33, 0.3, 0.5, 1.4, 8));
    o.add(sph(0.035, white, sx * 0.1, 1.05, 0.33, 0.3, 0.45, 1.3, 8));
    blush(o, 0.025, sx * 0.1, 1.07, 0.38, sx * 0.6);
  }
  const lidsG = eyes(o, neckC, 0.038, 0.085, 1.11, 0.36, 0.55, 0x3a2a10);
  o.add(mesh(new THREE.ConeGeometry(0.03, 0.1, 6).rotateX(Math.PI / 2), toon(0xd9b46a), 0, 1.07, 0.43));
  // crest: a little crown of feather stalks
  for (let k = -2; k <= 2; k++) {
    const c = cyl(0.006, 0.008, 0.18, neckC, k * 0.025, 1.29, 0.26 - Math.abs(k) * 0.01, 4); c.rotation.z = k * 0.2; o.add(c);
    o.add(sph(0.026, toon(male ? 0x3ab0e8 : 0x8aa070, 0.25), k * 0.045, 1.38, 0.26, 0.8, 1.1, 0.6, 6));
  }
  for (const sx of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(sx * 0.09, 0.4, 0);
    l.add(cyl(0.02, 0.02, 0.4, toon(0x9a8a7a), 0, -0.2, 0, 5));
    for (let k = -1; k <= 1; k++) { const toe = cyl(0.008, 0.01, 0.1, toon(0x9a8a7a), k * 0.03, -0.4, 0.04, 4); toe.rotation.set(Math.PI / 2, 0, k * 0.4); l.add(toe); }
    o.add(l); legs.push(l);
  }
  if (!male) {
    // the peahen: a modest fan of brown tail feathers with pale tips
    for (let k = 0; k < 7; k++) { const a = -0.6 + k * 0.2; const f = sph(0.09, toon(0x7a6a52), Math.sin(a) * 0.12, 0.62 + Math.cos(a) * 0.06, -0.36, 0.5, 0.9, 1.8, 8); f.rotation.set(-0.6, 0, a); o.add(f); }
    return { o, legs, lids: lidsG };
  }
  // male: a long resting train dotted with eye-spots that lifts into a fan
  const spotGeo = new THREE.CircleGeometry(0.05, 10), ringGeo = new THREE.CircleGeometry(0.032, 10), dotGeo = new THREE.CircleGeometry(0.018, 8);
  const featherM = toon(0x3a9a5a, 0.16, { side: THREE.DoubleSide }), spotM = toon(0xe8c24a, 0.35, { side: THREE.DoubleSide }), tealM = toon(0x2ab0a8, 0.35, { side: THREE.DoubleSide }), dotM = toon(0x1c3fa0, 0.4, { side: THREE.DoubleSide });
  const train = anim(new THREE.Group()); o.add(train);
  train.add(sph(0.2, toon(0x2f8a4a), 0, 0.45, -0.75, 0.8, 0.25, 2.6));
  for (let k = 0; k < 14; k++) {
    const z = -0.4 - (k % 7) * 0.12, x = (Math.floor(k / 7) - 0.5) * 0.16 + (k % 2) * 0.04;
    for (const [geo, mat, dy] of [[spotGeo, spotM, 0], [ringGeo, tealM, 0.003], [dotGeo, dotM, 0.006]] as const) { const d = mesh(geo, mat, x, 0.5 + dy - (k % 7) * 0.012, z); d.rotation.x = -Math.PI / 2 + 0.15; train.add(d); }
  }
  const fan = anim(new THREE.Group()); fan.position.set(0, 0.6, -0.3); o.add(fan);
  const fGeo = new THREE.CircleGeometry(0.22, 12); fGeo.scale(0.6, 1, 1); fGeo.translate(0, 1.05, 0);
  const shaft = new THREE.CylinderGeometry(0.006, 0.01, 1.0, 4); shaft.translate(0, 0.5, -0.005);
  const s1 = new THREE.CircleGeometry(0.085, 12); s1.scale(0.85, 1, 1); s1.translate(0, 1.15, 0.01);
  const s2 = new THREE.CircleGeometry(0.058, 12); s2.translate(0, 1.15, 0.02);
  const s3 = new THREE.CircleGeometry(0.032, 10); s3.translate(0, 1.15, 0.03);
  for (let row = 0; row < 2; row++) {
    const n = row ? 21 : 29, R = row ? 0.78 : 1;
    for (let i = 0; i < n; i++) {
      const a = -1.5 + (i / (n - 1)) * 3.0;
      for (const [geo, mat] of [[fGeo, featherM], [shaft, featherM], [s1, spotM], [s2, tealM], [s3, dotM]] as const) {
        const m = mesh(geo, mat); m.rotation.z = a; m.scale.setScalar(R); m.position.z = row * 0.05; m.castShadow = false; fan.add(m);
      }
    }
  }
  fan.rotation.x = -0.25; fan.scale.setScalar(0.01); fan.visible = false;
  return {
    o, legs, lids: lidsG,
    extra: (t) => {
      // display the fan for 7 s out of every 22 s, with a little shimmy
      const c = (t % 22) / 7, open = c < 1 ? Math.sin(Math.min(1, c * 3) * Math.PI / 2) * (c > 0.85 ? (1 - c) / 0.15 : 1) : 0;
      fan.visible = open > 0.02; fan.scale.setScalar(Math.max(0.01, open)); train.visible = open < 0.5;
      fan.rotation.y = Math.sin(t * 1.5) * 0.08 * open; fan.rotation.z = Math.sin(t * 9) * 0.015 * open;
    },
  };
}

function elephant(male: boolean): Animal {
  const white = toon(0xf1f0f4, 0.12), shade = toon(0xdcdae4, 0.1), nail = toon(0xfff6e8, 0.2), pink = PINK(), gold = toon(0xf2c14e, 0.3), red = toon(0xc8302a, 0.15);
  const a = quad(0.75, 1.25, 0.75, white, white);
  const o = a.o;
  // round toes on every foot
  for (const l of a.legs) for (let k = -1; k <= 1; k++) l.add(sph(0.055, nail, k * 0.075, -0.72, 0.13, 1, 0.8, 0.6, 8));
  o.add(sph(0.58, white, 0, 1.78, 0.95, 1, 0.95, 0.95));
  o.add(sph(0.3, white, 0, 2.12, 0.9, 1.1, 0.6, 0.9)); // domed forehead
  for (const sx of [-1, 1]) {
    const ear = sph(0.46, white, sx * 0.58, 1.8, 0.72, 0.22, 1, 0.82); ear.rotation.y = sx * 0.3; o.add(ear);
    const inner = sph(0.34, pink, sx * 0.63, 1.8, 0.76, 0.1, 0.85, 0.66); inner.rotation.y = sx * 0.3; o.add(inner);
    for (let k = 0; k < 3; k++) o.add(sph(0.05, shade, sx * 0.48, 1.78 + (k - 1) * 0.12, 1.12, 0.4, 0.2, 0.4, 6)); // wrinkles
    blush(o, 0.09, sx * 0.34, 1.62, 1.4, sx * 0.5);
    const tusk = mesh(new THREE.ConeGeometry(0.06, male ? 0.55 : 0.25, 8), toon(0xfff8e6, 0.2), sx * 0.2, 1.45, 1.35); tusk.rotation.x = Math.PI / 2 + 0.6; o.add(tusk);
    if (!male) for (let k = 0; k < 3; k++) { const lash = cyl(0.008, 0.012, 0.08, basic(0x2a1a14), sx * (0.3 + k * 0.035), 2.0, 1.36, 4); lash.rotation.z = sx * (-0.5 - k * 0.3); o.add(lash); }
  }
  const lidsG = eyes(o, white, 0.09, 0.27, 1.88, 1.37, 0.4, 0x5a3a28);
  // trunk: tapering rings that curl at the tip
  const trunk = anim(new THREE.Group()); trunk.position.set(0, 1.6, 1.4); o.add(trunk);
  for (let k = 0; k < 8; k++) {
    const r = 0.16 - k * 0.013, y = -k * 0.13, z = k * 0.035 + (k > 5 ? (k - 5) * 0.08 : 0);
    trunk.add(sph(r, white, 0, y, z));
    if (k % 2) { const ring = mesh(new THREE.TorusGeometry(r * 0.95, 0.012, 4, 14), shade, 0, y, z); ring.rotation.x = Math.PI / 2; trunk.add(ring); }
  }
  trunk.add(sph(0.06, pink, 0, -0.95, 0.32, 1, 0.6, 1));
  // tail with a tuft
  const tail = cap(0.03, 0.4, white, 0, 1.2, -0.95); tail.rotation.x = -0.3; o.add(tail);
  o.add(tuft(toon(0x9a96a0), 0.035, 0.12, 6, 0, 0.98, -1.02, V3(0, -1, 0)));
  // gold forehead ornament with a red tassel
  o.add(sph(0.14, gold, 0, 2.1, 1.25, 1, 1.1, 0.3));
  o.add(sph(0.05, red, 0, 2.1, 1.3, 1, 1, 0.5, 8));
  o.add(cyl(0.02, 0.04, 0.16, red, 0, 1.94, 1.32, 6));
  // saddle cloth with a fringe; the male carries a lotus seat (as Samantabhadra's elephant does)
  o.add(mesh(new THREE.BoxGeometry(1.1, 0.06, 1.2), red, 0, 2.22, 0));
  o.add(mesh(new THREE.BoxGeometry(1.14, 0.04, 1.24), gold, 0, 2.26, 0));
  for (const sx of [-1, 1]) for (let k = 0; k < 7; k++) o.add(mesh(new THREE.ConeGeometry(0.03, 0.12, 5).rotateX(Math.PI), gold, sx * 0.57, 2.13, -0.5 + k * 0.17));
  if (male) { const s = lotusSeat(0.4); s.position.set(0, 2.28, 0); o.add(s); }
  if (!male) o.scale.setScalar(0.85);
  return { ...a, lids: lidsG, extra: (t) => { trunk.rotation.x = Math.sin(t * 1.2) * 0.25; trunk.rotation.z = Math.sin(t * 0.7) * 0.1; } };
}

function deer(male: boolean): Animal {
  const fur = toon(male ? 0xc98a4a : 0xd9a066, 0.1), light = toon(0xfff1dc, 0.15), dark = toon(0x3a2a20, 0.05), pink = PINK(), horn = toon(0xe8d4a8, 0.15);
  const a = quad(0.32, 1.5, 0.7, fur, fur, dark);
  const o = a.o;
  o.add(sph(0.26, light, 0, 0.92, 0.05, 0.85, 0.55, 1.2)); // pale belly
  const neck = cap(0.11, 0.35, fur, 0, 1.25, 0.45); neck.rotation.x = 0.5; o.add(neck);
  o.add(ruff(light, 0.14, 10, 0, 1.12, 0.5, 0.5, 0.11, 0.05)); // fluffy chest
  o.add(sph(0.22, fur, 0, 1.54, 0.6, 0.95, 0.92, 1.05));
  o.add(sph(0.12, light, 0, 1.46, 0.8, 0.95, 0.72, 0.9)); // muzzle
  o.add(sph(0.04, dark, 0, 1.5, 0.92, 1.2, 0.8, 0.8, 8)); // nose
  for (const sx of [-1, 1]) {
    const ear = sph(0.1, fur, sx * 0.22, 1.7, 0.52, 1.5, 0.55, 0.4); ear.rotation.z = sx * 0.4; o.add(ear);
    const inner = sph(0.07, pink, sx * 0.23, 1.7, 0.55, 1.3, 0.45, 0.3); inner.rotation.z = sx * 0.4; o.add(inner);
    blush(o, 0.035, sx * 0.13, 1.48, 0.8, sx * 0.5);
    if (male) {
      // branching antlers
      const b = cyl(0.025, 0.035, 0.5, horn, sx * 0.12, 1.92, 0.5, 6); b.rotation.z = sx * -0.35; o.add(b);
      for (const [dy, r, len] of [[0.02, 0.5, 0.2], [0.14, 1.1, 0.22], [0.24, 0.3, 0.16]] as const) { const t = cyl(0.016, 0.022, len, horn, sx * (0.19 + dy * 0.35), 1.86 + dy, 0.5 + (dy > 0.2 ? -0.04 : 0.03), 5); t.rotation.z = sx * -r; o.add(t); }
    } else {
      // a pink flower tucked behind her ear, and long lashes
      if (sx > 0) for (let k = 0; k < 5; k++) { const b = (k / 5) * Math.PI * 2; o.add(sph(0.03, toon(0xf6a8c4, 0.3), 0.3 + Math.cos(b) * 0.035, 1.76 + Math.sin(b) * 0.035, 0.5, 1, 1, 0.4, 6)); }
      for (let k = 0; k < 3; k++) { const lash = cyl(0.006, 0.009, 0.06, basic(0x2a1a14), sx * (0.15 + k * 0.025), 1.63, 0.74, 4); lash.rotation.z = sx * (-0.4 - k * 0.3); o.add(lash); }
    }
  }
  const lidsG = eyes(o, fur, 0.055, 0.12, 1.57, 0.72, 0.45, 0x4a2a18);
  // white spots along the back, a fluffy tail
  for (let i = 0; i < 12; i++) o.add(sph(0.032, light, Math.sin(i * 2.1) * 0.18, 1.04 + (i % 3) * 0.05, -0.38 + i * 0.07, 1, 0.5, 1, 6));
  o.add(tuft(light, 0.05, 0.14, 7, 0, 1.08, -0.5, V3(0, 0.6, -1)));
  if (!male) o.scale.setScalar(0.9);
  return { ...a, lids: lidsG };
}

function smallMammal(kind: 'mouse' | 'rabbit', male: boolean): Animal {
  const o = new THREE.Group(); const legs: THREE.Object3D[] = [];
  const rab = kind === 'rabbit';
  const fur = toon(rab ? (male ? 0xffffff : 0xf0dcc0) : (male ? 0xb8b0aa : 0xd2c8c0), 0.12), pink = PINK(), cream = toon(0xfff6ec, 0.18);
  const R = rab ? 0.22 : 0.15;
  o.add(sph(R, fur, 0, R, 0, 0.95, 0.9, 1.15));
  o.add(sph(R * 0.7, cream, 0, R * 0.95, R * 0.45, 0.85, 0.8, 0.7)); // tummy
  o.add(sph(R * 0.82, fur, 0, R * 1.75, R * 0.85)); // big round head
  o.add(ruff(fur, R * 0.75, 9, 0, R * 1.55, R * 0.85, 0.2, R * 0.28, R * 0.1)); // fluffy cheeks
  for (const sx of [-1, 1]) {
    if (rab) {
      const ear = sph(R * 0.24, fur, sx * R * 0.28, R * 2.85, R * 0.6, 0.8, 2.7, 0.5); ear.rotation.z = sx * 0.18; o.add(ear);
      const inn = sph(R * 0.14, pink, sx * R * 0.28, R * 2.85, R * 0.68, 0.8, 2.3, 0.3); inn.rotation.z = sx * 0.18; o.add(inn);
    } else {
      o.add(sph(R * 0.44, fur, sx * R * 0.58, R * 2.45, R * 0.68, 1, 1, 0.3));
      o.add(sph(R * 0.3, pink, sx * R * 0.58, R * 2.45, R * 0.75, 1, 1, 0.2));
    }
    blush(o, R * 0.13, sx * R * 0.52, R * 1.55, R * 1.5, sx * 0.4);
    // whiskers
    for (let k = -1; k <= 1; k++) { const w = cyl(0.003, 0.003, R * 0.7, basic(0x7a6a60), sx * R * 0.48, R * 1.6 + k * R * 0.07, R * 1.55, 3); w.rotation.z = Math.PI / 2 + k * 0.2; o.add(w); }
  }
  const lidsG = eyes(o, fur, R * 0.17, R * 0.32, R * 1.85, R * 1.5, 0.35, 0x3a2418);
  o.add(sph(R * 0.11, pink, 0, R * 1.62, R * 1.64)); // nose
  o.add(sph(R * 0.2, cream, 0, R * 1.5, R * 1.5, 1.2, 0.8, 0.6)); // muzzle
  // little paws in front of the tummy; the mouse holds a golden grain
  for (const sx of [-1, 1]) o.add(sph(R * 0.13, fur, sx * R * 0.25, R * 1.05, R * 1.0, 1, 0.8, 1));
  if (!rab) o.add(sph(R * 0.12, toon(0xf2c14e, 0.3), 0, R * 1.12, R * 1.12, 0.8, 1.2, 0.8));
  if (rab) o.add(tuft(cream, R * 0.12, R * 0.3, 8, 0, R * 0.95, -R * 1.1, V3(0, 0.2, -1), 1.2));
  else { const tl = mesh(new THREE.TorusGeometry(R * 0.9, R * 0.05, 5, 16, Math.PI * 1.2), pink, 0, R * 0.7, -R * 1.6); tl.rotation.y = Math.PI / 2; o.add(tl); }
  if (!male) { // a little red bow on the female
    for (const sx of [-1, 1]) o.add(sph(R * 0.17, toon(0xe0404e, 0.3), sx * R * 0.15 + R * 0.4, R * 2.45, R * 0.6, 1.2, 0.8, 0.5));
    o.add(sph(R * 0.07, toon(0xffd860, 0.3), R * 0.4, R * 2.45, R * 0.65));
  }
  for (const sx of [-1, 1]) { const l = new THREE.Group(); l.position.set(sx * R * 0.45, R * 0.3, R * 0.5); l.add(sph(R * 0.2, fur, 0, -R * 0.2, 0.05, 1, 0.7, 1.4)); o.add(l); legs.push(l); }
  return { o, legs, lids: lidsG };
}

function crane(male: boolean): Animal {
  const o = new THREE.Group(); const legs: THREE.Object3D[] = [];
  const white = toon(0xffffff, 0.15), black = toon(0x262626, 0.05), grey = toon(0xe6e8ee, 0.12);
  o.add(sph(0.3, white, 0, 1.05, 0, 0.85, 0.75, 1.3));
  // layered wing feathers ending in black tips, and a black tail plume
  for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) {
    const f = sph(0.12, k < 4 ? grey : black, sx * 0.2, 1.1 - k * 0.025, 0.1 - k * 0.09, 0.25, 0.4, 1.4, 8); f.rotation.y = sx * 0.2; o.add(f);
  }
  o.add(tuft(black, 0.06, 0.3, 7, 0, 1.0, -0.42, V3(0, -0.3, -1), 0.9));
  const neck = anim(new THREE.Group()); neck.position.set(0, 1.25, 0.25); o.add(neck);
  const nk = cap(0.05, 0.55, white, 0, 0.25, 0); nk.rotation.x = 0.3; neck.add(nk);
  neck.add(cap(0.052, 0.25, black, 0, 0.35, 0.05));
  neck.add(sph(0.11, white, 0, 0.58, 0.12));
  neck.add(sph(0.055, toon(0xe02a2a, 0.4), 0, 0.68, 0.11)); // red crown
  const lidsG = eyes(neck, white, 0.028, 0.065, 0.6, 0.19, 0.5, 0x5a3a20);
  for (const sx of [-1, 1]) blush(neck, 0.018, sx * 0.07, 0.55, 0.2, sx * 0.5);
  neck.add(mesh(new THREE.ConeGeometry(0.025, 0.26, 6).rotateX(Math.PI / 2), toon(0x8a9a5a), 0, 0.56, 0.32));
  for (const sx of [-1, 1]) { const l = new THREE.Group(); l.position.set(sx * 0.08, 0.85, 0); l.add(cyl(0.018, 0.018, 0.85, black, 0, -0.42, 0, 5)); o.add(l); legs.push(l); }
  if (!male) o.scale.setScalar(0.92);
  return { o, legs, lids: lidsG, extra: (t) => { neck.rotation.x = Math.sin(t * 0.9 + (male ? 0 : 2)) * 0.15; } };
}

function duck(male: boolean): Animal {
  const o = new THREE.Group();
  const body = toon(male ? 0xb5651d : 0x8a7f72, 0.12), headC = toon(male ? 0x2f6b4f : 0x8a7f72, 0.12), white = toon(0xffffff, 0.3);
  o.add(sph(0.18, body, 0, 0.05, 0, 0.9, 0.7, 1.3));
  o.add(sph(0.12, toon(male ? 0x5a3a8a : 0x9a9088, 0.12), 0, 0.1, 0.14, 0.85, 0.7, 0.6)); // breast
  o.add(sph(0.11, headC, 0, 0.22, 0.18));
  o.add(mesh(new THREE.ConeGeometry(0.03, 0.08, 6).rotateX(Math.PI / 2), toon(male ? 0xe0402a : 0x9a7060), 0, 0.2, 0.31));
  for (const sx of [-1, 1]) {
    o.add(sph(0.025, white, sx * 0.08, 0.27, 0.2, 1, 0.5, 2.2, 6));
    blush(o, 0.016, sx * 0.075, 0.19, 0.27, sx * 0.5);
    if (male) {
      // the drake's orange "sails" and side whiskers
      const sail = sph(0.075, toon(0xf08a2a, 0.25), sx * 0.1, 0.17, -0.05, 0.3, 1, 0.8); o.add(sail);
      o.add(tuft(toon(0xf0a040, 0.25), 0.015, 0.07, 5, sx * 0.09, 0.19, 0.2, V3(sx, -0.4, 0), 0.6));
    }
  }
  const lidsG = eyes(o, headC, 0.024, 0.065, 0.25, 0.26, 0.6, 0x4a2a14);
  o.add(tuft(male ? toon(0x6a3a9a, 0.2) : headC, 0.025, 0.12, 6, 0, 0.3, 0.1, V3(0, 0.2, -1), 0.5)); // crest
  o.add(sph(0.08, toon(male ? 0x5a3a8a : 0x7a7068, 0.1), 0, 0.27, 0.1, 1, 0.6, 1.4));
  return { o, legs: [], lids: lidsG };
}

function stoneLion(male: boolean): Animal {
  const o = new THREE.Group();
  const st = STONE, dark = toon(0x8f8a80, 0.04);
  o.add(mesh(new THREE.BoxGeometry(1.3, 0.8, 1.6), dark, 0, 0.4, 0));
  o.add(sph(0.45, st, 0, 1.25, -0.1, 0.95, 1.05, 1.1));
  o.add(sph(0.42, st, 0, 1.95, 0.25));
  // a carved mane of curls, two rings deep
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + ring * 0.26, r = 0.38 + ring * 0.1; o.add(sph(0.12, dark, Math.cos(a) * r, 1.95 + Math.sin(a) * r, 0.05 - ring * 0.08, 1, 1, 0.8, 8)); }
  for (const sx of [-1, 1]) {
    const e = dotEye(0.06); e.position.set(sx * 0.15, 2.05, 0.62); o.add(e);
    o.add(sph(0.08, st, sx * 0.15, 2.14, 0.6, 1.4, 0.5, 0.6, 8)); // heavy brows
    o.add(cap(0.11, 0.4, st, sx * 0.22, 1.05, 0.35));
  }
  o.add(sph(0.12, st, 0, 1.85, 0.65, 1.3, 0.8, 0.8));
  if (male) o.add(sph(0.2, toon(0x9a958c, 0.05), 0.28, 0.98, 0.62)); // embroidered ball under his paw
  else { const cub = sph(0.16, st, 0.3, 1.0, 0.62); o.add(cub); o.add(sph(0.12, st, 0.3, 1.2, 0.68)); } // cub under her paw
  return { o, legs: [] };
}

/** White nine-tailed spirit fox (九尾狐) with red-tipped tails. */
function spiritFox(male: boolean): Animal {
  const o = new THREE.Group(); const legs: THREE.Object3D[] = [];
  const white = toon(0xfbf8f4, 0.2), cream = toon(0xfff0e6, 0.2), red = toon(0xd8283a, 0.35), pink = PINK();
  o.add(sph(0.3, white, 0, 0.62, 0, 0.85, 0.8, 1.3));
  o.add(ruff(cream, 0.2, 12, 0, 0.72, 0.28, 0.6, 0.16, 0.07)); // chest ruff
  o.add(sph(0.27, white, 0, 1.05, 0.38)); // head
  o.add(ruff(white, 0.24, 10, 0, 0.96, 0.38, 0.1, 0.12, 0.06)); // cheek fluff
  o.add(sph(0.12, cream, 0, 0.98, 0.6, 1.1, 0.75, 1.1)); // muzzle
  o.add(sph(0.035, toon(0x3a2a2a, 0.05), 0, 1.02, 0.72, 1.2, 0.8, 0.8, 8)); // nose
  for (const sx of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.11, 0.32, 8), white, sx * 0.15, 1.35, 0.33); ear.rotation.z = sx * -0.25; o.add(ear);
    const inner = mesh(new THREE.ConeGeometry(0.065, 0.22, 8), pink, sx * 0.15, 1.33, 0.37); inner.rotation.z = sx * -0.25; o.add(inner);
    const tip = mesh(new THREE.ConeGeometry(0.05, 0.1, 8), red, sx * 0.19, 1.48, 0.33); tip.rotation.z = sx * -0.25; o.add(tip);
    blush(o, 0.04, sx * 0.16, 0.98, 0.6, sx * 0.5);
    // red eyeliner flicks
    const flick = sph(0.04, red, sx * 0.17, 1.1, 0.57, 1.4, 0.35, 0.4, 8); flick.rotation.z = sx * 0.5; o.add(flick);
  }
  // a red flame mark on the brow
  o.add(sph(0.035, red, 0, 1.2, 0.6, 0.8, 1.6, 0.4, 8));
  o.add(sph(0.02, red, 0, 1.26, 0.585, 0.8, 1.6, 0.4, 6));
  const lidsG = eyes(o, white, 0.055, 0.1, 1.08, 0.58, 0.45, male ? 0xb8862a : 0xc83a4a);
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const l = new THREE.Group(); l.position.set(sx * 0.13, 0.45, sz * 0.22);
    l.add(cap(0.06, 0.3, white, 0, -0.22, 0)); l.add(sph(0.07, cream, 0, -0.42, 0.03, 1, 0.6, 1.3));
    o.add(l); legs.push(l);
  }
  // nine tails fanning up behind, each fading to a red tip
  const tails = anim(new THREE.Group()); tails.position.set(0, 0.7, -0.38); o.add(tails);
  for (let i = 0; i < 9; i++) {
    const a = -1.2 + (i / 8) * 2.4, t = new THREE.Group(); t.rotation.set(-0.5 - Math.abs(a) * 0.2, 0, a); tails.add(t);
    for (let k = 0; k < 5; k++) t.add(sph(0.11 + Math.sin(k / 4 * Math.PI) * 0.05, k === 4 ? red : white, 0, k * 0.15, -k * 0.04, 1, 1.3, 1, 10));
    t.add(tuft(red, 0.05, 0.14, 5, 0, 0.72, -0.18, V3(0, 1, -0.2), 0.6));
  }
  if (!male) { o.scale.setScalar(0.9); for (const sx of [-1, 1]) o.add(sph(0.05, red, 0.18 + sx * 0.05, 1.3, 0.25, 1.2, 0.8, 0.5, 8)); }
  return { o, legs, lids: lidsG, extra: (t) => { tails.rotation.z = Math.sin(t * 1.1) * 0.12; tails.rotation.x = Math.sin(t * 0.8) * 0.08; } };
}

/** Red spider lilies (彼岸花) in a ring around the foxes' glade. */
function spiderLilies(n: number, r: number) {
  const g = new THREE.Group(); const red = toon(0xd8203a, 0.35), stem = toon(0x5a8a3a, 0.1);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.sin(i) * 0.3, rr = r * (0.8 + (i % 3) * 0.15), x = Math.cos(a) * rr, z = Math.sin(a) * rr, h = 0.45 + (i % 4) * 0.08;
    g.add(cyl(0.012, 0.015, h, stem, x, h / 2, z, 4));
    for (let k = 0; k < 6; k++) {
      const b = (k / 6) * Math.PI * 2;
      const petal = cap(0.012, 0.12, red, x + Math.cos(b) * 0.06, h + 0.02, z + Math.sin(b) * 0.06); petal.rotation.set(Math.sin(b) * 1.2, 0, -Math.cos(b) * 1.2); petal.castShadow = false; g.add(petal);
      const st = cyl(0.003, 0.003, 0.2, red, x + Math.cos(b) * 0.08, h + 0.1, z + Math.sin(b) * 0.08, 3); st.rotation.set(Math.sin(b) * 0.7, 0, -Math.cos(b) * 0.7); st.castShadow = false; g.add(st);
    }
  }
  return g;
}

/** Red panda pair: rusty fur, white face mask, ringed fluffy tail. */
function redPanda(male: boolean): Animal {
  const o = new THREE.Group(); const legs: THREE.Object3D[] = [];
  const rust = toon(0xc4562a, 0.14), cream = toon(0xfff4e6, 0.2), dark = toon(0x3a2018, 0.05), ring = toon(0xe8a060, 0.18);
  o.add(sph(0.24, rust, 0, 0.42, 0, 0.9, 0.85, 1.3));
  o.add(sph(0.2, dark, 0, 0.34, 0.05, 0.8, 0.6, 1.1)); // dark belly
  o.add(sph(0.22, rust, 0, 0.72, 0.3)); // head
  o.add(ruff(cream, 0.2, 10, 0, 0.64, 0.32, 0.15, 0.1, 0.05)); // white cheek fluff
  o.add(sph(0.1, cream, 0, 0.66, 0.48, 1.1, 0.8, 0.9)); // muzzle
  o.add(sph(0.03, dark, 0, 0.7, 0.57, 1.2, 0.8, 0.8, 8));
  for (const sx of [-1, 1]) {
    const ear = sph(0.08, rust, sx * 0.16, 0.92, 0.26, 1, 1.1, 0.5); o.add(ear);
    o.add(sph(0.06, cream, sx * 0.16, 0.92, 0.29, 1, 1.1, 0.3, 8));
    o.add(sph(0.045, cream, sx * 0.09, 0.84, 0.47, 1.2, 0.8, 0.4, 8)); // brow spots
    o.add(sph(0.05, toon(0x8a3a1a, 0.08), sx * 0.11, 0.66, 0.46, 0.6, 1.5, 0.5, 8)); // tear marks
    blush(o, 0.03, sx * 0.13, 0.67, 0.49, sx * 0.5);
  }
  const lidsG = eyes(o, rust, 0.04, 0.09, 0.76, 0.47, 0.4, 0x3a1a0a);
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const l = new THREE.Group(); l.position.set(sx * 0.12, 0.32, sz * 0.18);
    l.add(cap(0.065, 0.16, dark, 0, -0.16, 0)); o.add(l); legs.push(l);
  }
  // ringed tail
  const tail = anim(new THREE.Group()); tail.position.set(0, 0.42, -0.3); o.add(tail);
  for (let k = 0; k < 7; k++) tail.add(sph(0.1 + Math.sin(k / 6 * Math.PI) * 0.02, k % 2 ? ring : rust, 0, 0.04 * k, -0.08 * k, 1, 1, 1.1, 10));
  if (!male) { o.scale.setScalar(0.9); o.add(sph(0.04, toon(0x7ac0e8, 0.3), 0.14, 0.95, 0.3)); }
  return { o, legs, lids: lidsG, extra: (t) => { tail.rotation.y = Math.sin(t * 1.7) * 0.35; } };
}

const MAKERS: Record<string, (male: boolean) => Animal> = {
  peafowl, elephant, deer, crane, duck, lion: stoneLion, fox: spiritFox, redPanda,
  mouse: (m) => smallMammal('mouse', m), rabbit: (m) => smallMammal('rabbit', m),
};

function animalPair(p: P): Built {
  const kind: string = p.kind;
  const g = new THREE.Group();
  const pair = [MAKERS[kind](true), MAKERS[kind](false)];
  pair.forEach((a) => { g.add(anim(a.o)); a.legs.forEach(anim); });
  if (kind === 'fox') g.add(spiderLilies(16, (p.r ?? 2.5) + 1.6));
  compact(g);
  if (kind === 'lion') {
    // guardian statues stand apart, facing the approach
    const gap = p.gap ?? 15;
    pair[0].o.position.set(-gap / 2, 0, 0); pair[1].o.position.set(gap / 2, 0, 0); pair[1].o.scale.x = -1;
    return { group: g, colliders: [{ x: -gap / 2, z: 0, r: 0.9 }, { x: gap / 2, z: 0, r: 0.9 }] };
  }
  g.userData.dynamic = true; g.userData.lod = p.lod ?? 40;
  g.userData.pair = pair.map((a) => a.o); g.userData.animal = kind; g.userData.blink = pair.every((a) => !!a.lids);
  const r = p.r ?? 3, sp = p.speed ?? (kind === 'mouse' ? 0.6 : kind === 'rabbit' ? 0.35 : 0.12), y0 = p.waterY;
  const ph = Math.random() * 10;
  const blinkEvery = [3.1 + Math.random() * 2.5, 3.7 + Math.random() * 2.5];
  let lastT = 0;
  const place = (a: Animal, tt: number, lag: number, idx: number, dtReal: number) => {
    const u = tt * sp - lag;
    // a lazy wandering loop; animals pause now and then
    const pause = Math.sin(u * 0.7 + idx) > 0.55;
    const w = pause ? (a.o.userData.u ?? u) : u;
    a.o.userData.u = w;
    const x = Math.sin(w) * r + Math.sin(w * 2.3 + idx) * r * 0.25, z = Math.cos(w * 0.8) * r * 0.8 + (idx ? 0.6 : 0);
    const px = a.o.position.x, pz = a.o.position.z;
    const gx = x, gz = z;
    // the pair group is placed in the world without rotation, so local + group position = world
    const ground = y0 !== undefined ? y0 : heightAt(g.position.x + gx, g.position.z + gz) - g.position.y;
    const hop = kind === 'rabbit' && !pause ? Math.abs(Math.sin(tt * 7 + idx)) * 0.25 : 0;
    const breathe = Math.sin(tt * 2.2 + idx) * 0.012;
    a.o.position.set(gx, ground + hop + (y0 !== undefined ? Math.sin(tt * 1.5 + idx) * 0.02 : 0), gz);
    const moving = !pause && Math.hypot(gx - px, gz - pz) > 1e-4;
    let want: number | null = moving ? Math.atan2(gx - px, gz - pz) : null;
    if (!moving) {
      // resting animals turn to look at a visitor who comes close
      const vx = VIEWER.x - (g.position.x + gx), vz = VIEWER.z - (g.position.z + gz);
      if (Math.hypot(vx, vz) < 7) want = Math.atan2(vx, vz);
    }
    if (want !== null) { let d = want - a.o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); a.o.rotation.y += d * Math.min(1, dtReal * (moving ? 5 : 2.5)); }
    a.o.rotation.z = moving ? 0 : Math.sin(tt * 0.9 + idx * 2) * 0.03; // a curious head tilt while resting
    a.o.scale.y = (a.o.scale.x < 0 ? -a.o.scale.x : a.o.scale.x) * (1 + breathe);
    a.legs.forEach((l, k) => { l.rotation.x = moving ? Math.sin(tt * (kind === 'mouse' ? 16 : 6) + k * Math.PI) * 0.5 : 0; });
    if (a.lids) a.lids.visible = (tt % blinkEvery[idx]) < 0.14;
    a.extra?.(tt, moving);
  };
  return {
    group: g, colliders: [],
    update: (t) => {
      const dtReal = Math.min(1, Math.max(0, t - lastT)); lastT = t;
      const tt = t + ph;
      place(pair[0], tt, 0, 0, dtReal);
      place(pair[1], tt, kind === 'crane' ? Math.PI : 0.5, 1, dtReal);
      if (kind === 'crane') { // the pair circles each other in a slow dance
        pair[1].o.position.x = -pair[0].o.position.x;
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Legend corners: a painted story screen, a small roof and a vignette
// ---------------------------------------------------------------------------
const panelCache = new Map<string, THREE.Texture>();
function storyPanel(title: string, sub: string, icon: string, tint: string) {
  const key = title + icon;
  if (panelCache.has(key)) return panelCache.get(key)!;
  const c = document.createElement('canvas'); c.width = 512; c.height = 320;
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, 320); grd.addColorStop(0, '#fff8ea'); grd.addColorStop(1, tint);
  g.fillStyle = grd; g.fillRect(0, 0, 512, 320);
  // soft lotus pattern
  g.globalAlpha = 0.18; g.fillStyle = '#e86a8a';
  for (let i = 0; i < 9; i++) { const x = 40 + i * 55, y = 290; for (let k = -2; k <= 2; k++) { g.beginPath(); g.ellipse(x + k * 9, y - Math.abs(k) * -3, 7, 22, k * 0.35, 0, Math.PI * 2); g.fill(); } }
  g.globalAlpha = 1;
  g.strokeStyle = '#b8322a'; g.lineWidth = 12; g.strokeRect(6, 6, 500, 308);
  g.strokeStyle = '#d9a640'; g.lineWidth = 4; g.strokeRect(20, 20, 472, 280);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '120px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.fillText(icon, 256, 128);
  g.fillStyle = '#5a1a12'; g.font = 'bold 54px "Noto Serif CJK SC","Songti SC",serif'; g.fillText(title, 256, 232);
  g.fillStyle = '#7a4a2a'; g.font = '600 24px system-ui,sans-serif'; g.fillText(sub, 256, 276, 460);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  panelCache.set(key, t);
  return t;
}

const LEGEND_ART: Record<string, { icon: string; tint: string }> = {
  miaoshan: { icon: '🙏', tint: '#ffe0e8' }, longnu: { icon: '🐉', tint: '#e0f2ff' }, sudhana: { icon: '👣', tint: '#fff0c8' },
  fishbasket: { icon: '🧺', tint: '#e2f4e8' }, putuo: { icon: '⛵', tint: '#dceeff' }, willow: { icon: '🌿', tint: '#e8f6e0' },
};

function legendShrine(p: P): Built {
  const kind: string = p.kind;
  const g = new THREE.Group();
  const live: ((t: number) => void)[] = [];
  // platform with a low railing
  g.add(mesh(new THREE.BoxGeometry(6, 0.22, 5), STONE, 0, 0.11, 0));
  for (const x of [-2.8, 2.8]) for (const z of [-2.3, 0, 2.3]) if (!(z === 2.3 && Math.abs(x) < 3)) g.add(cyl(0.07, 0.07, 0.6, toon(0xb8322a, 0.08), x, 0.5, z, 6));
  // story screen with a little roof
  for (const x of [-2.2, 2.2]) g.add(cyl(0.12, 0.12, 3.2, toon(0x9b2d20, 0.08), x, 1.6, -1.9, 8));
  const art = LEGEND_ART[kind] ?? LEGEND_ART.miaoshan;
  const panel = mesh(new THREE.PlaneGeometry(4.2, 2.6), new THREE.MeshStandardMaterial({ map: storyPanel(p.title ?? '', p.sub ?? '', art.icon, art.tint), roughness: 0.7, emissive: 0xffffff, emissiveIntensity: 0.18, emissiveMap: storyPanel(p.title ?? '', p.sub ?? '', art.icon, art.tint) }), 0, 1.9, -1.88);
  g.add(panel);
  g.add(mesh(new THREE.BoxGeometry(4.5, 2.9, 0.12), toon(0x6b1f16, 0.05), 0, 1.9, -1.97));
  const roof = makeRoof(4.8, 0.9, 0.7, 0.4, 0.35); roof.position.set(0, 3.55, -1.9); g.add(roof);
  // vignette in front of the screen
  const v = new THREE.Group(); v.position.set(0, 0.22, -0.6); g.add(v);
  if (kind === 'miaoshan') {
    const c = chibi({ outfit: 0xf6a8c0, trim: 0xf2d27a, hairStyle: 'crown', prop: 'palms', iris: 0x7a4a26 }); v.add(c.group);
    const ring = anim(new THREE.Group()); ring.position.set(0, 1.2, -0.25); v.add(ring);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const h = sph(0.07, GOLD, Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0, 0.75, 1.25, 0.35, 8); h.rotation.z = a - Math.PI / 2; ring.add(h); ring.add(sph(0.022, basic(0x241a12), Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0.03, 1, 1, 1, 6)); }
    live.push((t) => { ring.rotation.z = t * 0.2; });
  } else if (kind === 'longnu') {
    const c = chibi({ outfit: 0xf7f1ff, trim: 0x7fc6d8, hairStyle: 'long', prop: 'pearl', ribbon: 0x9fd8ea, iris: 0x3d8fb0 }); v.add(c.group);
    const wave = mesh(new THREE.TorusGeometry(0.7, 0.08, 8, 30), toon(0x7ec8e8, 0.25), 0, 0.08, 0); wave.rotation.x = Math.PI / 2; v.add(wave);
    if (c.glow) live.push((t) => { c.glow!.position.y = 0.74 + Math.sin(t * 2) * 0.04; });
  } else if (kind === 'sudhana') {
    const c = chibi({ outfit: 0xd8423a, trim: 0xf2c14e, hairStyle: 'buns', prop: 'palms', ribbon: 0x3a8f5c }); c.group.position.set(-1.3, 0, 0.5); v.add(c.group);
    // fifty-three stepping stones spiralling to a lotus: the fifty-three visits
    const stoneGeo = new THREE.CylinderGeometry(0.09, 0.1, 0.04, 8);
    const stones = new THREE.InstancedMesh(stoneGeo, toon(0xd8d0c0, 0.1), 53); const m4 = new THREE.Matrix4();
    for (let i = 0; i < 53; i++) { const a = i * 0.42, rr = 1.45 - i * 0.024; m4.makeTranslation(0.6 + Math.cos(a) * rr * 0.75, 0.02, 0.4 + Math.sin(a) * rr * 0.55); stones.setMatrixAt(i, m4); }
    v.add(stones);
    const l = lotusSeat(0.3); l.position.set(0.6, 0.02, 0.4); v.add(l);
  } else if (kind === 'fishbasket') {
    const c = chibi({ outfit: 0xeef4f0, trim: 0x5aa07a, hairStyle: 'bob', prop: 'basket', iris: 0x3f6e4a }); v.add(c.group);
    const b = cyl(0.3, 0.22, 0.32, toon(0xc9a064, 0.08), 0.9, 0.16, 0.6, 14); v.add(b);
    const fish = anim(sph(0.1, toon(0xff8a3a, 0.2), 0.9, 0.36, 0.6, 2.4, 0.7, 0.7)); v.add(fish);
    live.push((t) => { fish.rotation.y = Math.sin(t * 3) * 0.4; });
  } else if (kind === 'putuo') {
    const water = mesh(new THREE.CircleGeometry(1.6, 32), new THREE.MeshStandardMaterial({ color: 0x4f9ab0, roughness: 0.1, transparent: true, opacity: 0.85 }), 0, 0.03, 0.4); water.rotation.x = -Math.PI / 2; v.add(water);
    const rock = sph(0.55, toon(0x8a8478, 0.04), 0, 0.25, 0.1, 1.2, 0.7, 1); v.add(rock);
    const gy = new THREE.Group(); gy.position.set(0, 0.62, 0.1); v.add(gy);
    gy.add(cyl(0.12, 0.2, 0.75, toon(0xffffff, 0.25), 0, 0.37, 0, 12)); gy.add(sph(0.11, toon(0xfff0e0, 0.2), 0, 0.84, 0)); gy.add(sph(0.13, toon(0xffffff, 0.25), 0, 0.88, -0.03, 1, 1.1, 1));
    const boat = anim(new THREE.Group()); v.add(boat);
    boat.add(sph(0.3, toon(0x8a5a32, 0.08), 0, 0.06, 0, 0.45, 0.25, 1.2));
    const mast = cyl(0.015, 0.015, 0.55, toon(0x6a4a2a), 0, 0.33, 0, 4); boat.add(mast);
    const sail = mesh(new THREE.PlaneGeometry(0.28, 0.36), toon(0xfff3d8, 0.2, { side: THREE.DoubleSide }), 0, 0.38, 0.02); sail.rotation.y = Math.PI / 2; boat.add(sail);
    live.push((t) => { boat.position.set(Math.cos(t * 0.25) * 1.1, Math.sin(t * 1.3) * 0.02, 0.4 + Math.sin(t * 0.25) * 1.0); boat.rotation.y = -t * 0.25; });
  } else if (kind === 'willow') {
    const vasePts = [[0.001, 0], [0.32, 0.04], [0.42, 0.35], [0.2, 0.8], [0.13, 1.15], [0.2, 1.25]].map(([x, y]) => new THREE.Vector2(x, y));
    v.add(mesh(new THREE.LatheGeometry(vasePts, 20), toon(0xf8fbff, 0.25), 0, 0.02, 0));
    const sprig = anim(new THREE.Group()); sprig.position.set(0, 1.25, 0); v.add(sprig);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * 0.25, 0.35, Math.sin(a) * 0.25), new THREE.Vector3(Math.cos(a) * 0.55, 0.2, Math.sin(a) * 0.55), new THREE.Vector3(Math.cos(a) * 0.7, -0.35, Math.sin(a) * 0.7)]);
      sprig.add(mesh(new THREE.TubeGeometry(c, 12, 0.012, 4), toon(0x5a8a3a), 0, 0, 0));
      for (let k = 1; k < 6; k++) { const pt = c.getPoint(k / 6); sprig.add(sph(0.035, toon(0x8acb5a, 0.2), pt.x, pt.y, pt.z, 0.5, 1.6, 0.5, 6)); }
    }
    const basin = cyl(0.55, 0.45, 0.22, STONE, 0, 0.11, 0.9, 18); v.add(basin);
    const drops: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) { const d = sph(0.035, new THREE.MeshStandardMaterial({ color: 0xcfefff, emissive: 0x9fd8ff, emissiveIntensity: 1.2 }), 0, 0, 0, 0.8, 1.3, 0.8, 8); v.add(anim(d)); drops.push(d); }
    live.push((t) => {
      sprig.rotation.y = Math.sin(t * 0.6) * 0.2;
      drops.forEach((d, i) => { const f = ((t * 0.7 + i / drops.length) % 1); const a = i * 1.1; d.position.set(Math.cos(a) * 0.5, 1.0 - f * 0.85, 0.5 + Math.sin(a) * 0.3); d.visible = f < 0.95; });
    });
  }
  if (live.length) { compact(g); g.userData.lod = 45; } // static corners are merged by the world instead
  return {
    group: g,
    colliders: [{ x: 0, z: -1.9, hw: 2.4, hd: 0.3 }, { x: 0, z: -0.6, r: 0.7 }],
    update: live.length ? (t) => live.forEach((f) => f(t)) : undefined,
  };
}

// ---------------------------------------------------------------------------
// Lotus decorations
// ---------------------------------------------------------------------------
function lotusFlower(color: number, s = 1) {
  const fl = new THREE.Group();
  const petal = new THREE.SphereGeometry(0.16 * s, 8, 6); petal.scale(0.6, 1.25, 0.4); petal.translate(0, 0.16 * s, 0);
  const mat = toon(color, 0.35);
  for (let ring = 0; ring < 2; ring++) for (let k = 0; k < 8; k++) { const pm = new THREE.Mesh(petal, ring ? toon(0xfff0f4, 0.35) : mat); pm.rotation.set(0.55 - ring * 0.3, (k / 8) * Math.PI * 2 + ring * 0.4, 0, 'YXZ'); if (ring) pm.scale.setScalar(0.75); fl.add(pm); }
  fl.add(sph(0.07 * s, toon(0xf2c94a, 0.5), 0, 0.12 * s, 0, 1, 0.6, 1, 8));
  return fl;
}

/** Blue-and-white glazed pots with lotus leaves and blooms (world-space points). */
function lotusPots(p: P): Built {
  const g = new THREE.Group(); const colliders: Built['colliders'] = [];
  const pot = [[0.001, 0], [0.42, 0.02], [0.55, 0.3], [0.5, 0.62], [0.56, 0.7]].map(([x, y]) => new THREE.Vector2(x, y));
  const potGeo = new THREE.LatheGeometry(pot, 18);
  const potMat = toon(0x2d5fa8, 0.08), rimMat = toon(0xf4f6fb, 0.15), leaf = toon(0x4f9a45, 0.12, { side: THREE.DoubleSide });
  const leafGeo = new THREE.CircleGeometry(0.32, 12, 0.3, Math.PI * 2 - 0.3); leafGeo.rotateX(-Math.PI / 2);
  const cols = [0xf6a3bd, 0xffffff, 0xf9c2d2];
  (p.points as [number, number][]).forEach(([x, z], i) => {
    const y = heightAt(x, z);
    const o = new THREE.Group(); o.position.set(x, y, z); g.add(o);
    o.add(mesh(potGeo, potMat)); o.add(cyl(0.57, 0.57, 0.06, rimMat, 0, 0.7, 0, 18));
    o.add(cyl(0.5, 0.5, 0.02, toon(0x3f7f8a, 0.1), 0, 0.66, 0, 16));
    for (let k = 0; k < 3; k++) { const l = mesh(leafGeo, leaf, Math.cos(k * 2.1) * 0.25, 0.72 + k * 0.08, Math.sin(k * 2.1) * 0.25); l.rotation.y = k; o.add(l); }
    const st = cyl(0.015, 0.015, 0.6, toon(0x4f8a3a), 0.05, 1.0, 0, 5); o.add(st);
    const f = lotusFlower(cols[i % cols.length]); f.position.set(0.05, 1.3, 0); o.add(f);
    colliders.push({ x, z, r: 0.6 });
  });
  return { group: g, colliders };
}

/** Lamp posts topped with glowing lotus lanterns: they keep the grounds lit at night (world-space points). */
function lotusLamps(p: P): Built {
  const g = new THREE.Group(); const colliders: Built['colliders'] = [];
  const glowMat = new THREE.MeshStandardMaterial({ color: 0xffd7e2, emissive: 0xffa8c0, emissiveIntensity: 1.4, roughness: 0.5 });
  const post = toon(0x6b1f16, 0.05);
  const petal = new THREE.SphereGeometry(0.14, 8, 6); petal.scale(0.6, 1.3, 0.4); petal.translate(0, 0.14, 0);
  (p.points as [number, number][]).forEach(([x, z]) => {
    const y = heightAt(x, z);
    const o = new THREE.Group(); o.position.set(x, y, z); g.add(o);
    o.add(cyl(0.06, 0.09, 2.0, post, 0, 1.0, 0, 8));
    o.add(cyl(0.18, 0.18, 0.06, GOLD, 0, 2.02, 0, 10));
    for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(petal, glowMat); m.position.y = 2.05; m.rotation.set(0.45, (k / 8) * Math.PI * 2, 0, 'YXZ'); o.add(m); }
    o.add(sph(0.11, glowMat, 0, 2.2, 0));
    colliders.push({ x, z, r: 0.25 });
  });
  return { group: g, colliders };
}

/** A shallow rectangular lotus pool edged in stone. */
function lotusPool(p: P): Built {
  const w = p.w ?? 8, d = p.d ?? 4;
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(w + 0.6, 0.35, d + 0.6), STONE, 0, 0.17, 0));
  const water = mesh(new THREE.PlaneGeometry(w, d), POOL_WATER, 0, 0.36, 0); water.rotation.x = -Math.PI / 2; g.add(water); // shared, rippling (water.ts)
  const leaf = toon(0x4f9a45, 0.12, { side: THREE.DoubleSide });
  const leafGeo = new THREE.CircleGeometry(0.4, 12, 0.3, Math.PI * 2 - 0.3); leafGeo.rotateX(-Math.PI / 2);
  const cols = [0xf6a3bd, 0xffffff, 0xf9c2d2, 0xf6a3bd];
  const n = Math.round(w * d * 0.55);
  for (let i = 0; i < n; i++) {
    const x = (((i * 0.618) % 1) - 0.5) * (w - 0.6), z = (((i * 0.382 + 0.17) % 1) - 0.5) * (d - 0.6);
    const l = mesh(leafGeo, leaf, x, 0.38, z); l.rotation.y = i * 1.3; l.scale.setScalar(0.6 + (i % 3) * 0.25); g.add(l);
    if (i % 3 === 0) { const f = lotusFlower(cols[i % 4], 1.1); f.position.set(x + 0.15, 0.42, z); g.add(f); }
  }
  return { group: g, colliders: [{ x: 0, z: 0, hw: w / 2 + 0.3, hd: d / 2 + 0.3 }] };
}

export const LEGEND_BUILDERS: Record<string, (p: P) => Built> = {
  thousandArmGuanyin, attendant, whiteDragon, animalPair, legendShrine, lotusPots, lotusLamps, lotusPool,
};
/** Builders authored in world coordinates. */
export const LEGEND_WORLD_SPACE = ['whiteDragon', 'lotusPots', 'lotusLamps'];
