import * as THREE from 'three';
import type { Built } from './architecture';
import { makeRoof } from './architecture';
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
  if (!m) { m = new THREE.MeshToonMaterial({ color, gradientMap: GRADIENT, emissive: color, emissiveIntensity: glow, ...extra }); toonCache.set(key, m); }
  return m;
}
const basicCache = new Map<number, THREE.MeshBasicMaterial>();
const basic = (color: number) => { let m = basicCache.get(color); if (!m) { m = new THREE.MeshBasicMaterial({ color }); basicCache.set(color, m); } return m; };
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
export function compact(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const rigid = (o: THREE.Object3D) => o === root || !!o.userData.anim;
  const buckets = new Map<string, { host: THREE.Object3D; mat: THREE.Material; geos: THREE.BufferGeometry[]; shadow: boolean; parts: THREE.Mesh[] }>();
  const inv = new THREE.Matrix4();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as any).isInstancedMesh || rigid(m) || Array.isArray(m.material)) return;
    let host = m.parent!; while (!rigid(host)) host = host.parent!;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(inv.copy(host.matrixWorld).invert().multiply(m.matrixWorld));
    g.morphAttributes = {};
    const key = host.uuid + '|' + (m.material as THREE.Material).uuid + '|' + Object.keys(g.attributes).sort().join(',');
    let b = buckets.get(key);
    if (!b) buckets.set(key, (b = { host, mat: m.material as THREE.Material, geos: [], shadow: false, parts: [] }));
    b.geos.push(g); b.parts.push(m); b.shadow ||= m.castShadow;
  });
  for (const b of buckets.values()) {
    if (b.parts.length < 2) continue;
    const merged = mergeGeometries(b.geos, false);
    if (!merged) continue;
    b.parts.forEach((m) => m.removeFromParent());
    // eyes, blush and other flat details need no shadow pass of their own
    const flat = (b.mat as THREE.MeshBasicMaterial).isMeshBasicMaterial || b.mat.transparent;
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
// ---------------------------------------------------------------------------
function thousandArmGuanyin(p: P): Built {
  const s = p.scale ?? 1;
  const g = new THREE.Group();
  const skinGold = new THREE.MeshStandardMaterial({ color: 0xf4cf86, metalness: 0.45, roughness: 0.38, emissive: 0x9a6a20, emissiveIntensity: 0.6 });
  const robe = new THREE.MeshStandardMaterial({ color: 0xfaf3e4, roughness: 0.5, emissive: 0x3a3428, emissiveIntensity: 0.35 });
  // octagonal base and a great pink lotus
  g.add(cyl(2.0, 2.2, 0.5, STONE, 0, 0.25, 0, 8));
  const lotus = lotusSeat(1.7); lotus.position.y = 0.5; g.add(lotus);
  // standing robed body
  const prof = [[0.001, 0], [0.85, 0], [0.7, 0.9], [0.58, 2.0], [0.66, 2.55], [0.45, 2.95], [0.2, 3.05], [0.001, 3.06]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = mesh(new THREE.LatheGeometry(prof, 28), robe, 0, 1.0, 0); body.scale.z = 0.72; g.add(body);
  const shawl = mesh(new THREE.TorusGeometry(0.62, 0.09, 8, 28), GOLD, 0, 3.45, 0.02); shawl.rotation.x = Math.PI / 2; shawl.scale.set(1, 0.75, 1); g.add(shawl);
  for (const sx of [-1, 1]) { const r = cap(0.06, 1.9, GOLD, sx * 0.62, 2.35, 0.25); r.rotation.z = sx * 0.08; g.add(r); } // hanging scarves
  // main pair of hands joined at the heart
  for (const sx of [-1, 1]) { const a = cap(0.11, 0.7, robe, sx * 0.32, 3.45, 0.32); a.rotation.set(-1.15, 0, sx * 0.9); g.add(a); }
  g.add(sph(0.14, skinGold, 0, 3.4, 0.62, 0.8, 1.4, 0.7));
  // head with a gentle face
  const hy = 4.38;
  g.add(sph(0.42, skinGold, 0, hy, 0, 1, 1.08, 0.95, 24));
  for (const sx of [-1, 1]) {
    const lid = mesh(new THREE.TorusGeometry(0.075, 0.016, 6, 14, Math.PI), basic(0x6a4410), sx * 0.15, hy + 0.02, 0.38); lid.rotation.z = Math.PI; g.add(lid);
    const ear = sph(0.09, skinGold, sx * 0.42, hy - 0.08, 0, 0.5, 1.9, 0.7); g.add(ear);
  }
  g.add(sph(0.035, basic(0xd8544a), 0, hy + 0.22, 0.4, 1, 1, 0.5, 8)); // urna
  g.add(sph(0.03, basic(0xb85a4a), 0, hy - 0.2, 0.39, 2, 0.7, 0.6, 8));
  // eleven faces: tiers of small heads crowned by Amitabha
  const tiers: [number, number, number][] = [[3, 0.7, 0.19], [3, 1.02, 0.16], [3, 1.3, 0.13], [1, 1.52, 0.12], [1, 1.74, 0.11]];
  for (const [n, dy, r] of tiers) {
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? 0 : (i - 1) * r * 2.1;
      g.add(sph(r, skinGold, x, hy + dy, -0.02 - Math.abs(x) * 0.4, 1, 1.05, 0.95, 14));
      g.add(cyl(r * 0.95, r * 1.05, r * 0.45, GOLD, x, hy + dy + r * 0.85, -0.02 - Math.abs(x) * 0.4, 10));
    }
  }
  const topHalo = mesh(new THREE.RingGeometry(0.13, 0.19, 24), GLOW_GOLD, 0, hy + 1.76, -0.14); g.add(topHalo);
  // forty great arms fanned behind, each hand holding an attribute
  const halo = new THREE.Group(); halo.position.set(0, 3.95, -0.32); g.add(halo);
  const armGeo = new THREE.CapsuleGeometry(0.065, 0.95, 3, 8); armGeo.rotateZ(Math.PI / 2); armGeo.translate(0.62, 0, 0);
  const handGeo = new THREE.SphereGeometry(0.11, 10, 8); handGeo.scale(1, 0.62, 0.42);
  const attrGeo = new THREE.OctahedronGeometry(0.1, 0);
  const NA = 40;
  const arms = new THREE.InstancedMesh(armGeo, robe, NA), hands = new THREE.InstancedMesh(handGeo, skinGold, NA), attrs = new THREE.InstancedMesh(attrGeo, new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.3, emissive: 0x332200, emissiveIntensity: 0.4 }), NA);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
  const attrCols = [0xffd34a, 0xf49ac1, 0x6fc29a, 0x6aa8e8, 0xffffff, 0xe8564a];
  for (let i = 0; i < NA; i++) {
    const side = i % 2 ? 1 : -1, k = Math.floor(i / 2);
    const ang = side > 0 ? -1.15 + (k / 19) * 2.75 : Math.PI + 1.15 - (k / 19) * 2.75;
    q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), ang);
    m4.compose(new THREE.Vector3(side * 0.32, 0.15, 0), q, one); arms.setMatrixAt(i, m4);
    const hx = side * 0.32 + Math.cos(ang) * 1.17, hy2 = 0.15 + Math.sin(ang) * 1.17;
    m4.compose(new THREE.Vector3(hx, hy2, 0.05), q, one); hands.setMatrixAt(i, m4);
    m4.compose(new THREE.Vector3(hx + Math.cos(ang) * 0.16, hy2 + Math.sin(ang) * 0.16, 0.08), q, one); attrs.setMatrixAt(i, m4);
    attrs.setColorAt(i, col.setHex(attrCols[i % attrCols.length]));
  }
  halo.add(arms, hands, attrs);
  // the thousand hands: rings of small open hands, each with an eye in its palm
  const aura = mesh(new THREE.CircleGeometry(2.85, 48), new THREE.MeshStandardMaterial({ color: 0xd9a441, emissive: 0x8a5a10, emissiveIntensity: 0.55, metalness: 0.5, roughness: 0.45, side: THREE.DoubleSide }), 0, 0.15, -0.12);
  aura.castShadow = false; halo.add(aura);
  const rim = mesh(new THREE.TorusGeometry(2.88, 0.07, 8, 64), GLOW_GOLD, 0, 0.15, -0.1); halo.add(rim);
  const rings: THREE.Group[] = [];
  const palmGeo = new THREE.SphereGeometry(0.09, 8, 6); palmGeo.scale(0.75, 1.25, 0.3);
  const eyeW = new THREE.SphereGeometry(0.034, 8, 6); eyeW.scale(1.3, 0.8, 0.4);
  const eyeP = new THREE.SphereGeometry(0.018, 6, 5);
  for (const [R, n] of [[1.75, 44], [2.18, 56], [2.6, 68]] as const) {
    const ring = anim(new THREE.Group()); ring.position.set(0, 0.15, -0.02);
    const palms = new THREE.InstancedMesh(palmGeo, skinGold, n), whites = new THREE.InstancedMesh(eyeW, basic(0xffffff), n), pupils = new THREE.InstancedMesh(eyeP, basic(0x241a12), n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), a - Math.PI / 2);
      const x = Math.cos(a) * R, y = Math.sin(a) * R;
      m4.compose(new THREE.Vector3(x, y, 0), q, one); palms.setMatrixAt(i, m4);
      m4.compose(new THREE.Vector3(x, y, 0.03), q, one); whites.setMatrixAt(i, m4);
      m4.compose(new THREE.Vector3(x, y, 0.045), q, one); pupils.setMatrixAt(i, m4);
    }
    ring.add(palms, whites, pupils); halo.add(ring); rings.push(ring);
  }
  anim(rim);
  g.scale.setScalar(s);
  compact(g);
  return {
    group: g, colliders: [{ x: 0, z: 0, r: 2.1 * s }],
    update: (t) => {
      rings.forEach((r, i) => { r.rotation.z = t * 0.03 * (i % 2 ? -1 : 1); });
      (rim.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.8 + Math.sin(t * 0.8) * 0.25;
    },
  };
}

// ---------------------------------------------------------------------------
// The white dragon (the Dragon Girl in dragon form) circling the temple
// ---------------------------------------------------------------------------
function whiteDragon(p: P): Built {
  const pts: [number, number, number][] = p.points;
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z, y]) => new THREE.Vector3(x, y, z)), true, 'centripetal');
  const L = curve.getLength();
  const speed = p.speed ?? 7;
  const N = 46, SPACING = 0.78;
  const g = new THREE.Group(); g.userData.dynamic = true;
  const scale = toon(0xf4f7ff, 0.18), belly = toon(0xf6e6c0, 0.22), mane = toon(0x9fbfee, 0.3), horn = toon(0xf0c860, 0.3);
  const bodyGeo = new THREE.SphereGeometry(1, 14, 10);
  const body = new THREE.InstancedMesh(bodyGeo, scale, N); body.frustumCulled = false;
  const finGeo = new THREE.ConeGeometry(0.22, 0.75, 5); finGeo.translate(0, 0.3, 0); finGeo.rotateX(-0.6);
  const fins = new THREE.InstancedMesh(finGeo, mane, N); fins.frustumCulled = false;
  const bellyGeo = new THREE.SphereGeometry(1, 10, 6); bellyGeo.scale(0.75, 0.55, 0.9);
  const bellies = new THREE.InstancedMesh(bellyGeo, belly, N); bellies.frustumCulled = false;
  g.add(body, fins, bellies);
  const radius = (i: number) => 0.84 * Math.pow(1 - i / N, 0.55) + 0.1 + (i < 3 ? -0.08 * (3 - i) : 0);
  // head
  const head = anim(new THREE.Group()); g.add(head);
  head.add(sph(0.72, scale, 0, 0.08, 0, 1, 0.86, 1.15, 20));
  head.add(sph(0.5, scale, 0, -0.06, 0.78, 0.92, 0.62, 1.05));
  head.add(sph(0.42, belly, 0, -0.3, 0.62, 0.9, 0.35, 1.1));
  for (const sx of [-1, 1]) {
    head.add(sph(0.08, toon(0xffc4d0, 0.3), sx * 0.18, 0.08, 1.24, 1, 0.8, 0.6, 8)); // nostrils
    const e = animeEye(0.2, 0x48a6c8); e.position.set(sx * 0.42, 0.28, 0.48); e.rotation.y = sx * 0.62; head.add(e);
    const brow = sph(0.12, mane, sx * 0.4, 0.52, 0.42, 1.6, 0.5, 0.8); head.add(brow);
    // antlers: a beam with two tines
    const beam = cyl(0.05, 0.08, 1.0, horn, sx * 0.32, 0.9, -0.25, 8); beam.rotation.set(-0.6, 0, sx * -0.35); head.add(beam);
    const t1 = cyl(0.03, 0.05, 0.45, horn, sx * 0.5, 1.12, -0.05, 6); t1.rotation.set(0.3, 0, sx * -0.9); head.add(t1);
    const t2 = cyl(0.03, 0.045, 0.4, horn, sx * 0.42, 1.32, -0.42, 6); t2.rotation.set(-0.4, 0, sx * -1.1); head.add(t2);
    // flowing mane tufts
    for (let k = 0; k < 4; k++) head.add(sph(0.16 - k * 0.02, mane, sx * (0.45 + k * 0.04), 0.2 - k * 0.12, -0.45 - k * 0.22, 0.6, 0.6, 1.4, 8));
  }
  // whiskers that sway
  const whiskers: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(sx * 0.4, -0.1, -0.2), new THREE.Vector3(sx * 0.9, 0.05, -0.7), new THREE.Vector3(sx * 1.3, -0.15, -1.3)]);
    const w = anim(mesh(new THREE.TubeGeometry(c, 16, 0.025, 5), horn, sx * 0.2, 0.0, 1.15)); w.castShadow = false; head.add(w); whiskers.push(w);
  }
  // four small legs with claws
  const legs: { o: THREE.Group; i: number; side: number }[] = [];
  for (const [i, side] of [[8, 1], [8, -1], [30, 1], [30, -1]] as [number, number][]) {
    const o = anim(new THREE.Group());
    const leg = cap(0.1, 0.5, scale, 0, -0.35, 0); o.add(leg);
    for (let k = -1; k <= 1; k++) { const c = mesh(new THREE.ConeGeometry(0.04, 0.16, 5), horn, k * 0.07, -0.72, 0.06); c.rotation.x = 0.8; o.add(c); }
    g.add(o); legs.push({ o, i, side });
  }
  // tail tuft
  const tail = anim(new THREE.Group()); g.add(tail);
  for (let k = 0; k < 5; k++) { const c = mesh(new THREE.ConeGeometry(0.16, 0.9, 6), mane, (k - 2) * 0.12, 0, -0.4); c.rotation.x = -Math.PI / 2 - 0.2; c.rotation.z = (k - 2) * 0.25; tail.add(c); }
  // the luminous pearl she offers to Guanyin, flying just ahead
  const pearl = mesh(new THREE.SphereGeometry(0.42, 20, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xcfeeff, emissiveIntensity: 1.8, roughness: 0.1 }), 0, 0, 0);
  const pearlGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.soft(), color: 0xbfe6ff, transparent: true, depthWrite: false, opacity: 0.85 }));
  pearlGlow.scale.setScalar(2.6); pearl.add(pearlGlow); g.add(anim(pearl));
  let label: THREE.Sprite | null = null;
  if (p.label) {
    label = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.label(p.label, 'rgba(235,245,255,0.92)', '#2a4a66'), transparent: true, depthTest: false }));
    label.scale.set(5, 0.94, 1); label.renderOrder = 10; g.add(label);
  }
  compact(g);
  // high in the sky her shadow would be a faint smudge: skip the shadow pass
  g.traverse((o) => { o.castShadow = false; });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), upv = new THREE.Vector3(), pos = new THREE.Vector3(), tan = new THREE.Vector3(), sc = new THREE.Vector3();
  const look = new THREE.Matrix4();
  const frameAt = (i: number, t: number) => {
    const u = (((t * speed - i * SPACING) / L) % 1 + 1) % 1;
    curve.getPointAt(u, pos); curve.getTangentAt(u, tan);
    side.crossVectors(tan, up).normalize(); upv.crossVectors(side, tan).normalize();
    const k = i / N, wave = t * 2.4 - i * 0.32;
    pos.addScaledVector(side, Math.sin(wave) * 0.9 * (0.3 + k)).addScaledVector(upv, Math.cos(wave * 0.8) * 0.7 * (0.3 + k));
    return pos;
  };
  const segPos: THREE.Vector3[] = Array.from({ length: N + 1 }, () => new THREE.Vector3());
  return {
    group: g, colliders: [],
    update: (t) => {
      for (let i = 0; i <= N; i++) segPos[i].copy(frameAt(i, t));
      for (let i = 0; i < N; i++) {
        const a = segPos[i], b = segPos[i + 1];
        look.lookAt(b, a, up); q.setFromRotationMatrix(look);
        const r = radius(i);
        m4.compose(a, q, sc.set(r, r, r * 1.35)); body.setMatrixAt(i, m4);
        m4.compose(a, q, sc.set(r * 0.9, r * 1.1, r)); fins.setMatrixAt(i, m4);
        m4.compose(tan.copy(a).addScaledVector(upv.set(0, -1, 0), r * 0.28), q, sc.set(r, r, r * 1.3)); bellies.setMatrixAt(i, m4);
      }
      body.instanceMatrix.needsUpdate = fins.instanceMatrix.needsUpdate = bellies.instanceMatrix.needsUpdate = true;
      // head looks along the body, slightly bobbing
      look.lookAt(segPos[1], segPos[0], up); head.quaternion.setFromRotationMatrix(look);
      head.position.copy(segPos[0]).addScaledVector(tan.set(0, 0, 1).applyQuaternion(head.quaternion), 0.55);
      whiskers.forEach((w, k) => { w.rotation.y = Math.sin(t * 2 + k * 1.7) * 0.25; w.rotation.x = Math.cos(t * 1.6 + k) * 0.15; });
      for (const l of legs) {
        const a = segPos[l.i], b = segPos[l.i + 1];
        look.lookAt(b, a, up); l.o.quaternion.setFromRotationMatrix(look);
        l.o.position.copy(a).addScaledVector(side.set(l.side, 0, 0).applyQuaternion(l.o.quaternion), radius(l.i) * 0.85);
        l.o.rotateX(Math.sin(t * 4 + l.i) * 0.5 - 0.3);
      }
      look.lookAt(segPos[N], segPos[N - 1], up); tail.quaternion.setFromRotationMatrix(look); tail.position.copy(segPos[N - 1]);
      // pearl leads the dragon in a small spiral
      const u = (((t * speed + 3.2) / L) % 1 + 1) % 1;
      curve.getPointAt(u, pearl.position);
      pearl.position.y += Math.sin(t * 2.2) * 0.6 + 0.4; pearl.position.x += Math.cos(t * 2.2) * 0.6;
      if (label) label.position.copy(segPos[0]).add(upv.set(0, 2.2, 0));
    },
    api: { headPos: () => head.position.toArray() },
  };
}

// ---------------------------------------------------------------------------
// Animal pairs (male and female)
// ---------------------------------------------------------------------------
interface Animal { o: THREE.Group; legs: THREE.Object3D[]; extra?: (t: number, moving: boolean) => void }

function quad(bodyR: number, bodyLen: number, legLen: number, mat: THREE.Material, legMat = mat): Animal {
  const o = new THREE.Group(); const legs: THREE.Object3D[] = [];
  o.add(sph(bodyR, mat, 0, legLen + bodyR * 0.8, 0, 1, 0.9, bodyLen));
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * bodyR * 0.55, legLen + bodyR * 0.3, sz * bodyR * bodyLen * 0.6);
    pivot.add(cap(bodyR * 0.22, legLen * 0.75, legMat, 0, -legLen * 0.5, 0)); o.add(pivot); legs.push(pivot);
  }
  return { o, legs };
}

function peafowl(male: boolean): Animal {
  const o = new THREE.Group(); const legs: THREE.Object3D[] = [];
  const bodyC = male ? 0x1f6fc2 : 0x9a8668, neckC = male ? 0x2a86d8 : 0x5e8c6a;
  o.add(sph(0.26, toon(bodyC), 0, 0.55, 0, 0.9, 0.85, 1.25));
  const neck = cap(0.08, 0.32, toon(neckC), 0, 0.86, 0.2); neck.rotation.x = 0.35; o.add(neck);
  o.add(sph(0.12, toon(neckC), 0, 1.08, 0.28));
  for (const sx of [-1, 1]) { const e = dotEye(0.03); e.position.set(sx * 0.08, 1.1, 0.34); o.add(e); }
  o.add(mesh(new THREE.ConeGeometry(0.03, 0.1, 6).rotateX(Math.PI / 2), toon(0xd9b46a), 0, 1.06, 0.42));
  for (let k = -1; k <= 1; k++) { const c = cyl(0.008, 0.008, 0.16, toon(neckC), k * 0.035, 1.25, 0.26, 4); c.rotation.z = k * 0.3; o.add(c); o.add(sph(0.025, toon(male ? 0x3ab0e8 : 0x8aa070, 0.2), k * 0.06, 1.33, 0.26, 1, 1, 1, 6)); }
  for (const sx of [-1, 1]) { const l = new THREE.Group(); l.position.set(sx * 0.09, 0.4, 0); l.add(cyl(0.02, 0.02, 0.4, toon(0x9a8a7a), 0, -0.2, 0, 5)); o.add(l); legs.push(l); }
  if (!male) { const tail = sph(0.18, toon(0x7a6a52), 0, 0.55, -0.35, 0.7, 0.4, 1.2); o.add(tail); return { o, legs }; }
  // male: long train that lifts into a fan of eye-spot feathers
  const train = anim(sph(0.2, toon(0x2f8a4a), 0, 0.45, -0.75, 0.8, 0.25, 2.6)); o.add(train);
  const fan = anim(new THREE.Group()); fan.position.set(0, 0.6, -0.3); o.add(fan);
  const fGeo = new THREE.CircleGeometry(0.22, 10); fGeo.scale(0.6, 1, 1); fGeo.translate(0, 1.05, 0);
  const spot = new THREE.CircleGeometry(0.075, 10); spot.translate(0, 1.15, 0.01);
  const dot = new THREE.CircleGeometry(0.035, 8); dot.translate(0, 1.15, 0.02);
  const featherM = toon(0x3a9a5a, 0.15, { side: THREE.DoubleSide }), spotM = toon(0xe8c24a, 0.35, { side: THREE.DoubleSide }), dotM = toon(0x1c3fa0, 0.35, { side: THREE.DoubleSide });
  for (let i = 0; i < 25; i++) {
    const a = -1.45 + (i / 24) * 2.9;
    for (const [geo, mat] of [[fGeo, featherM], [spot, spotM], [dot, dotM]] as const) { const m = mesh(geo, mat); m.rotation.z = a; m.castShadow = false; fan.add(m); }
  }
  fan.rotation.x = -0.25; fan.scale.setScalar(0.01); fan.visible = false;
  return {
    o, legs,
    extra: (t) => {
      // display the fan for 7 s out of every 22 s
      const c = (t % 22) / 7, open = c < 1 ? Math.sin(Math.min(1, c * 3) * Math.PI / 2) * (c > 0.85 ? (1 - c) / 0.15 : 1) : 0;
      fan.visible = open > 0.02; fan.scale.setScalar(Math.max(0.01, open)); train.visible = open < 0.5;
      fan.rotation.y = Math.sin(t * 1.5) * 0.08 * open;
    },
  };
}

function elephant(male: boolean): Animal {
  const white = toon(0xf1f0f4, 0.12);
  const a = quad(0.75, 1.25, 0.75, white);
  const o = a.o;
  o.add(sph(0.52, white, 0, 1.75, 0.95, 1, 0.95, 0.95));
  for (const sx of [-1, 1]) {
    const ear = sph(0.42, white, sx * 0.52, 1.8, 0.75, 0.25, 1, 0.8); o.add(ear);
    const inner = sph(0.3, toon(0xf6c6cf, 0.15), sx * 0.58, 1.8, 0.76, 0.12, 0.85, 0.65); o.add(inner);
    const e = dotEye(0.07); e.position.set(sx * 0.27, 1.85, 1.35); o.add(e);
    o.add(mesh(new THREE.CircleGeometry(0.08, 12), BLUSH, sx * 0.33, 1.65, 1.36).rotateY(sx * 0.5));
    const tusk = mesh(new THREE.ConeGeometry(0.06, male ? 0.55 : 0.25, 8), toon(0xfff8e6, 0.2), sx * 0.2, 1.45, 1.35); tusk.rotation.x = Math.PI / 2 + 0.6; o.add(tusk);
  }
  const trunk = anim(new THREE.Group()); trunk.position.set(0, 1.6, 1.35); o.add(trunk);
  for (let k = 0; k < 5; k++) trunk.add(sph(0.16 - k * 0.018, white, 0, -k * 0.2, k * 0.05));
  // saddle cloth; the male carries a small lotus seat (as Samantabhadra's elephant does)
  o.add(mesh(new THREE.BoxGeometry(1.1, 0.06, 1.2), toon(0xc8302a, 0.15), 0, 2.22, 0));
  o.add(mesh(new THREE.BoxGeometry(1.14, 0.04, 1.24), toon(0xf2c14e, 0.25), 0, 2.26, 0));
  if (male) { const s = lotusSeat(0.4); s.position.set(0, 2.28, 0); o.add(s); }
  if (!male) o.scale.setScalar(0.85);
  return { ...a, extra: (t) => { trunk.rotation.x = Math.sin(t * 1.2) * 0.25; } };
}

function deer(male: boolean): Animal {
  const fur = toon(male ? 0xc98a4a : 0xd9a066, 0.1), light = toon(0xfff1dc, 0.15);
  const a = quad(0.32, 1.5, 0.7, fur);
  const o = a.o;
  const neck = cap(0.11, 0.35, fur, 0, 1.25, 0.45); neck.rotation.x = 0.5; o.add(neck);
  o.add(sph(0.2, fur, 0, 1.52, 0.6, 0.9, 0.9, 1.15));
  o.add(sph(0.1, light, 0, 1.46, 0.8, 0.9, 0.7, 0.9));
  for (const sx of [-1, 1]) {
    const e = dotEye(0.045); e.position.set(sx * 0.11, 1.57, 0.74); o.add(e);
    const ear = sph(0.09, fur, sx * 0.2, 1.68, 0.52, 1.4, 0.5, 0.4); ear.rotation.z = sx * 0.4; o.add(ear);
    if (male) {
      const b = cyl(0.025, 0.035, 0.5, toon(0xe8d4a8, 0.15), sx * 0.12, 1.92, 0.5, 6); b.rotation.z = sx * -0.35; o.add(b);
      for (const [dy, r] of [[0.08, 0.6], [0.2, 1.0]] as const) { const t = cyl(0.02, 0.025, 0.22, toon(0xe8d4a8, 0.15), sx * (0.2 + dy * 0.4), 1.9 + dy, 0.5, 5); t.rotation.z = sx * -r; o.add(t); }
    }
  }
  for (let i = 0; i < 7; i++) o.add(sph(0.035, light, Math.sin(i * 2.1) * 0.16, 1.06 + (i % 2) * 0.08, -0.3 + i * 0.1, 1, 0.5, 1, 6));
  o.add(sph(0.08, light, 0, 1.08, -0.48));
  if (!male) o.scale.setScalar(0.9);
  return a;
}

function smallMammal(kind: 'mouse' | 'rabbit', male: boolean): Animal {
  const o = new THREE.Group(); const legs: THREE.Object3D[] = [];
  const rab = kind === 'rabbit';
  const fur = toon(rab ? (male ? 0xffffff : 0xf0dcc0) : (male ? 0xb8b0aa : 0xd2c8c0), 0.12), pink = toon(0xf7b6c2, 0.2);
  const R = rab ? 0.22 : 0.13;
  o.add(sph(R, fur, 0, R, 0, 0.95, 0.9, 1.2));
  o.add(sph(R * 0.75, fur, 0, R * 1.65, R * 0.9));
  for (const sx of [-1, 1]) {
    const e = dotEye(R * 0.14); e.position.set(sx * R * 0.3, R * 1.75, R * 1.5); o.add(e);
    if (rab) { const ear = sph(R * 0.22, fur, sx * R * 0.25, R * 2.7, R * 0.7, 0.8, 2.6, 0.5); ear.rotation.z = sx * 0.15; o.add(ear); o.add(sph(R * 0.13, pink, sx * R * 0.25, R * 2.7, R * 0.78, 0.8, 2.2, 0.3)); }
    else { o.add(sph(R * 0.38, fur, sx * R * 0.5, R * 2.3, R * 0.75, 1, 1, 0.3)); o.add(sph(R * 0.26, pink, sx * R * 0.5, R * 2.3, R * 0.82, 1, 1, 0.2)); }
    o.add(mesh(new THREE.CircleGeometry(R * 0.12, 10), BLUSH, sx * R * 0.5, R * 1.5, R * 1.42).rotateY(sx * 0.4));
  }
  o.add(sph(R * 0.1, pink, 0, R * 1.6, R * 1.62));
  if (rab) o.add(sph(R * 0.3, fur, 0, R * 0.9, -R * 1.15));
  else { const tl = mesh(new THREE.TorusGeometry(R * 0.9, R * 0.06, 5, 16, Math.PI * 1.2), pink, 0, R * 0.7, -R * 1.6); tl.rotation.y = Math.PI / 2; o.add(tl); }
  if (!male) { // a little red bow on the female
    for (const sx of [-1, 1]) o.add(sph(R * 0.16, toon(0xe0404e, 0.3), sx * R * 0.14 + R * 0.35, R * 2.35, R * 0.6, 1.2, 0.8, 0.5));
  }
  for (const sx of [-1, 1]) { const l = new THREE.Group(); l.position.set(sx * R * 0.45, R * 0.3, R * 0.5); l.add(sph(R * 0.18, fur, 0, -R * 0.2, 0.05)); o.add(l); legs.push(l); }
  return { o, legs };
}

function crane(male: boolean): Animal {
  const o = new THREE.Group(); const legs: THREE.Object3D[] = [];
  const white = toon(0xffffff, 0.15), black = toon(0x262626, 0.05);
  o.add(sph(0.3, white, 0, 1.05, 0, 0.85, 0.75, 1.3));
  o.add(sph(0.22, black, 0, 1.0, -0.38, 0.8, 0.5, 0.9));
  const neck = anim(cap(0.05, 0.6, white, 0, 1.45, 0.25)); neck.rotation.x = 0.3; o.add(neck);
  o.add(sph(0.1, white, 0, 1.82, 0.36));
  o.add(sph(0.05, toon(0xe02a2a, 0.35), 0, 1.92, 0.36));
  for (const sx of [-1, 1]) { const e = dotEye(0.022); e.position.set(sx * 0.06, 1.84, 0.42); o.add(e); }
  o.add(mesh(new THREE.ConeGeometry(0.025, 0.26, 6).rotateX(Math.PI / 2), toon(0x8a9a5a), 0, 1.8, 0.56));
  for (const sx of [-1, 1]) { const l = new THREE.Group(); l.position.set(sx * 0.08, 0.85, 0); l.add(cyl(0.018, 0.018, 0.85, black, 0, -0.42, 0, 5)); o.add(l); legs.push(l); }
  if (!male) o.scale.setScalar(0.92);
  return { o, legs, extra: (t) => { neck.rotation.x = 0.3 + Math.sin(t * 0.9 + (male ? 0 : 2)) * 0.15; } };
}

function duck(male: boolean): Animal {
  const o = new THREE.Group();
  o.add(sph(0.18, toon(male ? 0xb5651d : 0x8a7f72, 0.12), 0, 0.05, 0, 0.9, 0.7, 1.3));
  o.add(sph(0.11, toon(male ? 0x2f6b4f : 0x8a7f72, 0.12), 0, 0.22, 0.18));
  o.add(mesh(new THREE.ConeGeometry(0.03, 0.08, 6).rotateX(Math.PI / 2), toon(male ? 0xe0402a : 0x9a7060), 0, 0.2, 0.31));
  for (const sx of [-1, 1]) {
    const e = dotEye(0.02); e.position.set(sx * 0.06, 0.25, 0.25); o.add(e);
    o.add(sph(0.025, toon(0xffffff, 0.3), sx * 0.08, 0.27, 0.2, 1, 0.5, 2.2, 6));
    if (male) { const sail = sph(0.07, toon(0xf08a2a, 0.25), sx * 0.1, 0.17, -0.05, 0.3, 1, 0.8); o.add(sail); }
  }
  o.add(sph(0.08, toon(male ? 0x5a3a8a : 0x7a7068, 0.1), 0, 0.27, 0.1, 1, 0.6, 1.4));
  return { o, legs: [] };
}

function stoneLion(male: boolean): Animal {
  const o = new THREE.Group();
  const st = STONE, dark = toon(0x8f8a80, 0.04);
  o.add(mesh(new THREE.BoxGeometry(1.3, 0.8, 1.6), dark, 0, 0.4, 0));
  o.add(sph(0.45, st, 0, 1.25, -0.1, 0.95, 1.05, 1.1));
  o.add(sph(0.42, st, 0, 1.95, 0.25));
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; o.add(sph(0.14, dark, Math.cos(a) * 0.38, 1.95 + Math.sin(a) * 0.38, 0.05, 1, 1, 0.8, 8)); }
  for (const sx of [-1, 1]) {
    const e = dotEye(0.06); e.position.set(sx * 0.15, 2.05, 0.62); o.add(e);
    o.add(cap(0.11, 0.4, st, sx * 0.22, 1.05, 0.35));
  }
  o.add(sph(0.12, st, 0, 1.85, 0.65, 1.3, 0.8, 0.8));
  if (male) o.add(sph(0.2, toon(0x9a958c, 0.05), 0.28, 0.98, 0.62)); // embroidered ball under his paw
  else { const cub = sph(0.16, st, 0.3, 1.0, 0.62); o.add(cub); o.add(sph(0.12, st, 0.3, 1.2, 0.68)); } // cub under her paw
  return { o, legs: [] };
}

function animalPair(p: P): Built {
  const kind: string = p.kind;
  const make = (male: boolean): Animal => kind === 'peafowl' ? peafowl(male) : kind === 'elephant' ? elephant(male) : kind === 'deer' ? deer(male)
    : kind === 'mouse' ? smallMammal('mouse', male) : kind === 'rabbit' ? smallMammal('rabbit', male) : kind === 'crane' ? crane(male) : kind === 'duck' ? duck(male) : stoneLion(male);
  const g = new THREE.Group();
  const pair = [make(true), make(false)];
  pair.forEach((a) => { g.add(anim(a.o)); a.legs.forEach(anim); });
  compact(g);
  if (kind === 'lion') {
    // guardian statues stand apart, facing the approach
    const gap = p.gap ?? 15;
    pair[0].o.position.set(-gap / 2, 0, 0); pair[1].o.position.set(gap / 2, 0, 0); pair[1].o.scale.x = -1;
    return { group: g, colliders: [{ x: -gap / 2, z: 0, r: 0.9 }, { x: gap / 2, z: 0, r: 0.9 }] };
  }
  g.userData.dynamic = true; g.userData.lod = p.lod ?? 40;
  const r = p.r ?? 3, sp = p.speed ?? (kind === 'mouse' ? 0.6 : kind === 'rabbit' ? 0.35 : 0.12), y0 = p.waterY;
  const ph = Math.random() * 10;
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
    a.o.position.set(gx, ground + hop + (y0 !== undefined ? Math.sin(tt * 1.5 + idx) * 0.02 : 0), gz);
    const moving = !pause && Math.hypot(gx - px, gz - pz) > 1e-4;
    if (moving) { const want = Math.atan2(gx - px, gz - pz); let d = want - a.o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); a.o.rotation.y += d * Math.min(1, dtReal * 5); }
    a.legs.forEach((l, k) => { l.rotation.x = moving ? Math.sin(tt * (kind === 'mouse' ? 16 : 6) + k * Math.PI) * 0.5 : 0; });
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
  const water = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: 0x3f8a96, roughness: 0.08, metalness: 0.2 }), 0, 0.36, 0); water.rotation.x = -Math.PI / 2; g.add(water);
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
