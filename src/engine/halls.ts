import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M, makeRoof, type Built } from './architecture';
import { sculptArhats } from './arhats';
import { SACRED_BUILDERS } from './sacred';
import { sweeperMonk } from './sweeper';
import { guandi } from './guandi';
import { duellingChefs } from './chefs';
import { bambooDuel } from './bambooduel';
import { shennong } from './shennong';
import { butterflies } from './butterflies';
import { lotusPond } from './lotuspond';

// WD-05 halls: the figures and furnishings that make each new hall recognisable.
// The halls themselves are ordinary 'hall' structures (architecture.ts). Everything here draws with the shared
// materials in M, so the world's static merge folds it into buckets that already exist: the new buildings add
// triangles but almost no draw calls. Only three things stay live (each merged to a few meshes): the drum and its
// mallets (it can be struck), and the arhats (one mesh for all eighteen, in which the counted one can glow).

type P = Record<string, any>;

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
const box = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 12) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
const sph = (r: number, mat: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, ws = 10, hs = 7) => {
  const m = mesh(new THREE.SphereGeometry(r, ws, hs), mat, x, y, z); m.scale.set(sx, sy, sz); return m;
};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** A tapered cylinder from a to b (arms, staffs, mallets). */
function limb(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, mat: THREE.Material, seg = 8) {
  const len = a.distanceTo(b);
  const m = mesh(new THREE.CylinderGeometry(rb, ra, len, seg), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}
const lathe = (pts: number[][], seg: number, mat: THREE.Material, x = 0, y = 0, z = 0) =>
  mesh(new THREE.LatheGeometry(pts.map(([px, py]) => new THREE.Vector2(px, py)), seg), mat, x, y, z);

/** Merge a live group's fixed children by material (kept in the group's space), so a live object costs a few draws. */
function mergeChildren(g: THREE.Group) {
  const buckets = new Map<THREE.Material, THREE.Mesh[]>();
  for (const o of [...g.children]) {
    const m = o as THREE.Mesh;
    if (!m.isMesh || Array.isArray(m.material)) continue;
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

// ---------------------------------------------------------------------------------------------------------------
// 十八罗汉 the eighteen arhats (sculpted in arhats.ts) on a low platform along the back and side walls of their hall, each
// with a small name plaque. api.highlight(i) lights the i-th arhat in walking order (left wall front to back, back wall
// left to right, right wall back to front) for the counting walk.
// ---------------------------------------------------------------------------------------------------------------
/** eighteen plaques on one picture: one draw call */
function plaques(names: string[], spots: { x: number; z: number; yaw: number }[]) {
  const c = document.createElement('canvas'), W = 256, H = 64; c.width = W * 3; c.height = H * 6; const x = c.getContext('2d')!;
  const pos: number[] = [], uv: number[] = [], ix: number[] = [];
  names.forEach((n, i) => {
    const cx = (i % 3) * W, cy = Math.floor(i / 3) * H, sp = spots[i], sn = Math.sin(sp.yaw), cs = Math.cos(sp.yaw), k = i * 4;
    x.fillStyle = '#2a1510'; x.fillRect(cx, cy, W, H); x.strokeStyle = '#d9a441'; x.lineWidth = 4; x.strokeRect(cx + 5, cy + 5, W - 10, H - 10); x.fillStyle = '#f0c866'; x.font = '600 36px "Noto Serif SC","Songti SC","SimSun",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, cx + W / 2, cy + H / 2 + 2);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const u = a * 0.32, f = 0.79; pos.push(sp.x + u * cs + f * sn, 0.27 + b * 0.08, sp.z - u * sn + f * cs); uv.push((cx + (a + 1) * W / 2) / c.width, 1 - (cy + (1 - b) * H / 2) / c.height); }
    ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t }));
}
function arhats(p: P): Built {
  const w = p.w ?? 14, d = p.d ?? 10, n = p.perWall ?? 6;
  const g = new THREE.Group();
  // walking order: left wall (-x) front to back, back wall left to right, right wall (+x) back to front
  const spots: { x: number; z: number; yaw: number }[] = [];
  const zs = (k: number) => d / 2 - 1.4 - (k * (d - 2.9)) / (n - 1);
  for (let k = 0; k < n; k++) spots.push({ x: -w / 2 + 0.95, z: zs(k), yaw: Math.PI / 2 });
  for (let k = 0; k < n; k++) spots.push({ x: -w / 2 + 2.2 + (k * (w - 4.4)) / (n - 1), z: -d / 2 + 0.95, yaw: 0 });
  for (let k = n - 1; k >= 0; k--) spots.push({ x: w / 2 - 0.95, z: zs(k), yaw: -Math.PI / 2 });
  // the low platform they sit on: one merged mesh in the shared dark red lacquer, with a wooden top
  const plat = new THREE.Group();
  plat.add(box(w - 0.6, 0.45, 1.5, M.darkRed, 0, 0.225, -d / 2 + 0.95), box(w - 0.6, 0.05, 1.56, M.wood, 0, 0.47, -d / 2 + 0.95));
  for (const s of [-1, 1]) plat.add(box(1.5, 0.45, d - 2.2, M.darkRed, s * (w / 2 - 0.95), 0.225, 0.45), box(1.56, 0.05, d - 2.2, M.wood, s * (w / 2 - 0.95), 0.47, 0.45));
  mergeChildren(plat); g.add(plat);
  const { mesh: statues, light } = sculptArhats(spots, 0.5); g.add(statues);
  const names = (p.names ?? []) as Record<string, string>[]; if (names.length === spots.length) g.add(plaques(names.map((n) => n['zh-Hans']), spots));
  g.userData.arhats = spots.length; g.userData.lod = p.lod ?? 42; // seen only from inside and near the open doors
  let on = -1;
  return {
    group: g,
    colliders: [{ x: 0, z: -d / 2 + 0.95, hw: w / 2 - 0.3, hd: 0.8 }, ...[-1, 1].map((s) => ({ x: s * (w / 2 - 0.95), z: 0.45, hw: 0.8, hd: (d - 2.2) / 2 }))],
    api: {
      count: () => spots.length,
      /** light the i-th arhat (walking order), dimming the one before; -1 clears */
      highlight: (i: number) => { on = i >= 0 && i < spots.length ? i : -1; light(on); return on; },
      /** his name in every language */
      name: (i: number) => names[i],
      lit: () => on,
      /** world [x, z] of the i-th arhat, or of the spot `off` metres in front of it (where a visitor stands to bow) */
      spot: (i: number, off = 0): [number, number] => {
        const sp = spots[Math.max(0, Math.min(spots.length - 1, i))];
        const v = g.localToWorld(V(sp.x + Math.sin(sp.yaw) * off, 0, sp.z + Math.cos(sp.yaw) * off));
        return [+v.x.toFixed(2), +v.z.toFixed(2)];
      },
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// 鼓楼 Drum Tower: the bell tower's partner, built to the same plan (four red columns, painted beam bands, a hipped
// roof on a stone platform). The frame and drum stand are static; the drum and its two mallets are the live 'drum'.
// ---------------------------------------------------------------------------------------------------------------
function drumTower(): Built {
  const g = new THREE.Group();
  const s = 3.4, h = 5.5;
  g.add(box(s * 2 + 2, 0.8, s * 2 + 2, M.stone, 0, 0.4, 0));
  for (const x of [-s, s]) for (const z of [-s, s]) {
    g.add(cyl(0.3, 0.33, h, M.red, x, 0.8 + h / 2, z, 10));
    g.add(cyl(0.45, 0.45, 0.25, M.stonePlain, x, 0.92, z, 10));
  }
  // low railings between the columns, open on the west (the side the drum is struck from)
  for (const [x, z, rw, rot] of [[0, -s, s * 2, 0], [0, s, s * 2, 0], [s, 0, s * 2, Math.PI / 2]] as const) {
    const r = new THREE.Group();
    r.add(box(rw - 0.6, 0.08, 0.1, M.darkRed, 0, 1.75, 0), box(rw - 0.6, 0.06, 0.08, M.darkRed, 0, 1.15, 0));
    for (let k = 1; k < 6; k++) r.add(box(0.06, 0.9, 0.06, M.darkRed, -rw / 2 + (k * rw) / 6, 1.3, 0));
    r.position.set(x, 0, z); r.rotation.y = rot; g.add(r);
  }
  g.add(box(s * 2 + 0.6, 0.35, s * 2 + 0.6, M.green, 0, h + 0.8, 0));
  g.add(box(s * 2 + 0.8, 0.2, s * 2 + 0.8, M.blue, 0, h + 1.07, 0));
  g.add(box(s * 2 + 1.0, 0.18, s * 2 + 1.0, M.red, 0, h + 1.25, 0));
  const roof = makeRoof(s * 2, s * 2, 2.6, 1.8, 1.0);
  roof.position.y = h + 1.4;
  g.add(roof);
  // the drum stand: four splayed legs and two cradle rails (the drum's axis runs along x)
  for (const lx of [-0.55, 0.55]) for (const lz of [-0.75, 0.75]) g.add(limb(V(lx * 1.3, 0.8, lz * 1.25), V(lx, 1.55, lz), 0.07, 0.06, M.darkRed, 6));
  for (const lz of [-0.75, 0.75]) g.add(box(1.4, 0.1, 0.1, M.darkRed, 0, 1.55, lz));
  g.userData.drumTower = true;
  return {
    group: g,
    colliders: [{ x: 0, z: 0, r: 1.25 }, ...[-s, s].flatMap((x) => [-s, s].map((z) => ({ x, z, r: 0.45 }))),
      { x: 0, z: -s, hw: s - 0.3, hd: 0.15 }, { x: 0, z: s, hw: s - 0.3, hd: 0.15 }, { x: s, z: 0, hw: 0.15, hd: s - 0.3 }],
    floors: [{ x: 0, z: 0, hw: s + 1, hd: s + 1, rot: 0, h: 0.8 }],
  };
}

/** The great drum (法鼓) itself: red barrel, pale hide heads with rows of gold studs; two mallets that swing. */
function drum(): Built {
  const g = new THREE.Group();
  const R = 0.85, L = 1.3, y = 2.35;
  const body = new THREE.Group();
  const barrel = lathe([[R * 0.92, -L / 2], [R * 1.04, -L / 4], [R * 1.08, 0], [R * 1.04, L / 4], [R * 0.92, L / 2]], 24, M.red);
  barrel.rotation.z = Math.PI / 2; body.add(barrel);
  for (const s of [-1, 1]) {
    const head = cyl(R * 0.92, R * 0.92, 0.04, M.candle, s * (L / 2), 0, 0, 24); head.rotation.z = Math.PI / 2; body.add(head);
    // the row of gold studs that nails the hide, as one beaded ring (a low-poly torus reads as studs at this size)
    const studs = mesh(new THREE.TorusGeometry(R * 0.93, 0.035, 4, 36), M.gold, s * (L / 2 - 0.02), 0, 0); studs.rotation.y = Math.PI / 2; body.add(studs);
  }
  for (const s of [-1, 1]) { const hoop = mesh(new THREE.TorusGeometry(R * 1.06, 0.035, 6, 24), M.gold, s * L * 0.3, 0, 0); hoop.rotation.y = Math.PI / 2; body.add(hoop); }
  mergeChildren(body);
  body.position.y = y; g.add(body);
  // two mallets, resting crossed on a hook at the near (west, -x) side; each swings down to strike
  const mallets: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group();
    // the two mallets cross in front of the hide, their knobbed heads resting just off it
    piv.position.set(-L / 2 - 0.41, y + 0.75, s * 0.62);
    piv.add(limb(V(0, 0, 0), V(0.38, -0.78, -s * 0.55), 0.03, 0.035, M.wood, 6));
    piv.add(sph(0.07, M.darkRed, 0.4, -0.82, -s * 0.58, 1, 1, 1, 8, 6));
    mergeChildren(piv);
    g.add(piv); mallets.push(piv);
  }
  let hit = 0, n = 0, side = 0;
  return {
    group: g,
    colliders: [],
    update: (_t, dt) => {
      hit = Math.max(0, hit - dt * 2.6);
      const k = Math.sin(Math.min(1, hit) * Math.PI);
      mallets.forEach((m, i) => (m.rotation.z = -0.35 + (i === side ? 0.35 * k : 0)));
      body.scale.set(1, 1 + k * 0.025, 1 + k * 0.025);
    },
    api: { strike: () => { hit = 1; side = n % 2; n++; return n; }, strikes: () => n },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Furnishings for the tea house, the vegetarian dining hall and the guest hall. Origin = hall centre at floor
// level, facing +z (the doorway). w and d are the hall's inner width and depth.
// ---------------------------------------------------------------------------------------------------------------
function teaSet(g: THREE.Group, x: number, y: number, z: number) {
  g.add(box(0.5, 0.03, 0.32, M.wood, x, y + 0.015, z)); // tray
  g.add(sph(0.1, M.bark, x - 0.1, y + 0.1, z, 1.1, 0.85, 1.1, 10, 7)); // clay pot
  g.add(cyl(0.035, 0.05, 0.03, M.bark, x - 0.1, y + 0.19, z, 8));
  const spout = limb(V(x - 0.02, y + 0.09, z), V(x + 0.06, y + 0.15, z), 0.022, 0.012, M.bark, 6); g.add(spout);
  for (let i = 0; i < 4; i++) g.add(cyl(0.032, 0.024, 0.045, M.white, x + 0.06 + (i % 2) * 0.09, y + 0.05, z - 0.07 + Math.floor(i / 2) * 0.14, 8));
}
function chair(g: THREE.Group, x: number, z: number, yaw: number, y0 = 0) {
  const c = new THREE.Group();
  c.add(box(0.6, 0.06, 0.55, M.darkRed, 0, 0.48, 0));
  for (const sx of [-0.26, 0.26]) for (const sz of [-0.23, 0.23]) c.add(box(0.05, 0.48, 0.05, M.darkRed, sx, 0.24, sz));
  c.add(box(0.6, 0.6, 0.05, M.darkRed, 0, 0.8, -0.25), box(0.05, 0.25, 0.5, M.darkRed, -0.28, 0.62, 0), box(0.05, 0.25, 0.5, M.darkRed, 0.28, 0.62, 0));
  c.position.set(x, y0, z); c.rotation.y = yaw; g.add(c);
}
function furnishing(p: P): Built {
  const w = p.w ?? 10, d = p.d ?? 8, kind = p.kind as 'tea' | 'dining' | 'guest';
  const g = new THREE.Group();
  const colliders: Built['colliders'] = [];
  if (kind === 'tea') {
    // a tea counter with jars and a kettle on a brazier along the back wall
    g.add(box(w * 0.55, 0.9, 0.6, M.darkRed, 0, 0.45, -d / 2 + 0.6), box(w * 0.55 + 0.1, 0.05, 0.66, M.wood, 0, 0.92, -d / 2 + 0.6));
    for (let i = 0; i < 6; i++) g.add(cyl(0.12, 0.1, 0.26, i % 2 ? M.green : M.white, -w * 0.22 + i * (w * 0.088), 1.08, -d / 2 + 0.55, 10));
    g.add(cyl(0.2, 0.24, 0.35, M.bronze, w * 0.32, 0.18, -d / 2 + 0.8, 10), sph(0.17, M.bronze, w * 0.32, 0.5, -d / 2 + 0.8, 1, 0.8, 1));
    // a long shelf of tea bowls above, and a plain hanging scroll
    g.add(box(w * 0.5, 0.05, 0.3, M.wood, 0, 2.2, -d / 2 + 0.35));
    for (let i = 0; i < 8; i++) g.add(cyl(0.08, 0.05, 0.07, i % 3 ? M.white : M.green, -w * 0.22 + i * (w * 0.063), 2.26, -d / 2 + 0.35, 8));
    g.add(box(0.8, 1.6, 0.02, M.paper, -w * 0.36, 1.9, -d / 2 + 0.2), box(0.9, 0.05, 0.05, M.wood, -w * 0.36, 2.72, -d / 2 + 0.2));
    // three low tables, each with a tea set and four floor cushions
    for (const [tx, tz] of [[-w * 0.24, 0.6], [w * 0.24, 0.6], [0, -d * 0.12]]) {
      g.add(box(1.0, 0.06, 1.0, M.wood, tx, 0.34, tz), box(0.8, 0.31, 0.8, M.darkRed, tx, 0.155, tz));
      teaSet(g, tx, 0.37, tz);
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2; g.add(box(0.55, 0.1, 0.55, M.blue, tx + Math.cos(a) * 0.95, 0.05, tz + Math.sin(a) * 0.95)); }
      colliders.push({ x: tx, z: tz, hw: 0.5, hd: 0.5 });
    }
    colliders.push({ x: 0, z: -d / 2 + 0.6, hw: w * 0.28, hd: 0.35 });
  } else if (kind === 'dining') {
    // 五观堂: three long tables across the hall, benches on both sides, a bowl, a small dish and chopsticks at
    // every place, and the abbot's table at the side, facing in (the back of the hall is the chefs' stage, chefs.ts)
    const bowl = new THREE.LatheGeometry([[0.001, 0], [0.05, 0.004], [0.09, 0.04], [0.1, 0.08]].map(([x, y]) => new THREE.Vector2(x, y)), 10);
    const dish = new THREE.CylinderGeometry(0.07, 0.05, 0.025, 10);
    const tl = w * 0.62, per = 6;
    for (const tz of [-d * 0.12, d * 0.12 + 0.9]) {
      g.add(box(tl, 0.06, 0.75, M.wood, 0, 0.76, tz));
      for (const lx of [-tl / 2 + 0.2, tl / 2 - 0.2]) g.add(box(0.08, 0.73, 0.6, M.darkRed, lx, 0.365, tz));
      for (const s of [-1, 1]) {
        g.add(box(tl, 0.06, 0.32, M.darkRed, 0, 0.45, tz + s * 0.72));
        for (const lx of [-tl / 2 + 0.3, tl / 2 - 0.3]) g.add(box(0.06, 0.42, 0.26, M.darkRed, lx, 0.21, tz + s * 0.72));
        for (let k = 0; k < per; k++) {
          const x = -tl / 2 + 0.6 + (k * (tl - 1.2)) / (per - 1), z = tz + s * 0.2;
          g.add(mesh(bowl, M.white, x - 0.08, 0.79, z), cyl(0.085, 0.085, 0.01, M.candle, x - 0.08, 0.855, z, 8)); // a bowl of rice
          g.add(mesh(dish, M.green, x + 0.12, 0.8, z));
          const ch = box(0.012, 0.012, 0.24, M.bark, x + 0.27, 0.8, z); g.add(ch);
        }
      }
      colliders.push({ x: 0, z: tz, hw: tl / 2, hd: 1.0 });
    }
    const ax = -w / 2 + 1.25, az = 1.2;
    g.add(box(0.7, 0.8, 1.7, M.darkRed, ax, 0.4, az), box(0.75, 0.05, 1.8, M.wood, ax, 0.82, az));
    g.add(mesh(bowl, M.white, ax, 0.85, az));
    chair(g, ax - 0.65, az, Math.PI / 2);
    // a plain board of the five contemplations on the back wall, and a wooden fish board (梆) by the door
    g.add(box(3.4, 0.9, 0.04, M.paper, 0, 2.95, -d / 2 + 0.17), box(3.6, 1.06, 0.03, M.darkRed, 0, 2.95, -d / 2 + 0.16));
    const fish = new THREE.Group();
    fish.add(sph(0.35, M.wood, 0, 0, 0, 2.2, 0.7, 0.35, 12, 8), mesh(new THREE.ConeGeometry(0.3, 0.4, 8), M.wood, -0.86, 0, 0));
    fish.children[1].rotation.z = Math.PI / 2;
    fish.position.set(w / 2 - 1.4, 2.6, d / 2 - 0.4); g.add(fish);
    colliders.push({ x: ax - 0.25, z: az, hw: 0.65, hd: 0.9 });
  } else {
    // 客堂: the guest master's desk with the guest register, brush and ink stone; chairs and tea tables for guests
    g.add(box(2.6, 0.85, 0.7, M.darkRed, 0, 0.425, -d * 0.18), box(2.7, 0.05, 0.78, M.wood, 0, 0.87, -d * 0.18));
    g.add(box(0.5, 0.04, 0.36, M.paper, -0.3, 0.91, -d * 0.18 + 0.05), box(0.52, 0.03, 0.38, M.blue, -0.3, 0.89, -d * 0.18 + 0.05));
    g.add(box(0.18, 0.03, 0.26, M.roofDark, 0.45, 0.9, -d * 0.18), limb(V(0.7, 0.92, -d * 0.18), V(0.72, 1.12, -d * 0.18 - 0.02), 0.008, 0.012, M.bark, 5));
    teaSet(g, 0.95, 0.895, -d * 0.18 + 0.05);
    chair(g, 0, -d * 0.18 - 0.75, 0);
    for (const s of [-1, 1]) {
      for (const cz of [-0.2, 1.6]) chair(g, s * (w / 2 - 1.0), cz, -s * Math.PI / 2);
      g.add(box(0.55, 0.62, 0.55, M.darkRed, s * (w / 2 - 1.0), 0.31, 0.7), box(0.6, 0.04, 0.6, M.wood, s * (w / 2 - 1.0), 0.64, 0.7));
      teaSet(g, s * (w / 2 - 1.0), 0.66, 0.7);
      colliders.push({ x: s * (w / 2 - 1.0), z: 0.7, hw: 0.4, hd: 1.4 });
    }
    // a folding screen of plain paper panels behind the desk, and potted plants by the door
    for (let k = 0; k < 4; k++) {
      const pnl = box(0.9, 2.0, 0.04, M.paper, -1.35 + k * 0.9, 1.1, -d / 2 + 0.6); pnl.rotation.y = (k % 2 ? 1 : -1) * 0.18; g.add(pnl);
      g.add(box(0.94, 0.06, 0.06, M.darkRed, -1.35 + k * 0.9, 2.12, -d / 2 + 0.6));
    }
    for (const s of [-1, 1]) g.add(cyl(0.22, 0.17, 0.4, M.bark, s * (w / 2 - 0.6), 0.2, d / 2 - 0.6, 10), sph(0.35, M.green, s * (w / 2 - 0.6), 0.75, d / 2 - 0.6, 1, 1.2, 1, 9, 7));
    colliders.push({ x: 0, z: -d * 0.18, hw: 1.35, hd: 0.4 });
  }
  g.userData.furnishing = kind;
  return { group: g, colliders };
}

export const HALL_BUILDERS: Record<string, (p: P) => Built> = { ...SACRED_BUILDERS, sweeperMonk, duellingChefs, bambooDuel, shennong, butterflies, pond: lotusPond, guandi, arhats, drumTower, drum, furnishing };
