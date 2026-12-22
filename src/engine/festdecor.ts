import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Quality } from './types';
import type { DecorKind } from '../temples/the034/festivals';
import { FEST_SPOTS } from '../temples/the034/festivals';

/**
 * Festival decorations. Only the active festival's set is ever built, and it is removed when the
 * festival ends. Draw calls stay low: every repeated item is one InstancedMesh, the props of one set are
 * merged into one mesh, all sets share a handful of materials, and nothing casts shadows (no shadow-pass
 * draw calls). Original geometry, built in code.
 */
export interface DecorCtx { quality: Quality; groundY: (x: number, z: number) => number }
export interface FestDecor {
  kind: DecorKind;
  group: THREE.Group;
  update: (t: number, dt: number, night: number) => void;
  dispose: () => void;
  /** hooks the festival practices use to change the scene */
  api: {
    /** Vesak: show or hide the stream of water poured over the infant Buddha */
    pour?: (on: boolean) => void;
    /** Ullambana: set a new lantern on the water at x, z */
    launch?: (x: number, z: number) => void;
    /** Medicine Buddha: how many of the seven lamps are lit */
    light?: (n: number) => void;
    /** Laba, Guanyin days, Lantern Festival: add one offering (bowl, flowers, lantern) */
    offer?: () => void;
  };
  /** instances shown by name, for the tests */
  counts: () => Record<string, number>;
}

// ---------------------------------------------------------------------------------------------
// shared materials (created once, never disposed: a festival can return the same visit via setDate)
// ---------------------------------------------------------------------------------------------
let MAT: ReturnType<typeof makeMats> | null = null;
function makeMats() {
  // glowing paper and glass: vertex/instance colour also tints the glow, so a red lantern glows red at night
  const glow = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: 0xffffff, emissiveIntensity: 0.22 });
  glow.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )\n totalEmissiveRadiance *= vColor.rgb;\n#endif');
  };
  glow.customProgramCacheKey = () => 'festGlow';
  return {
    glow,
    solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.15 }),
    cord: new THREE.LineBasicMaterial({ color: 0x2a1d14 }),
    water: new THREE.MeshStandardMaterial({ color: 0xbfe6ff, roughness: 0.05, transparent: true, opacity: 0.55, depthWrite: false }),
    steam: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false }),
    paper: null as THREE.MeshStandardMaterial | null,
  };
}
const mats = () => (MAT ??= makeMats());

// ---------------------------------------------------------------------------------------------
// geometry helpers
// ---------------------------------------------------------------------------------------------
const C = new THREE.Color();
/** give a geometry a flat vertex colour (no uvs, non-indexed, so geometries merge cleanly) */
function paint(g: THREE.BufferGeometry, hex: number, k = 1) {
  const ng = g.index ? g.toNonIndexed() : g;
  ng.deleteAttribute('uv');
  C.set(hex).multiplyScalar(k);
  const a = new Float32Array(ng.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) { a[i] = C.r; a[i + 1] = C.g; a[i + 2] = C.b; }
  ng.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return ng;
}
const merge = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs)!;
const cylG = (rt: number, rb: number, h: number, seg: number, x = 0, y = 0, z = 0) => new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y, z);
const boxG = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/** red palace lantern (宫灯 style ellipsoid) with gold caps and a tassel; origin at the hanging point */
function palaceLantern(body = 0xd8262a) {
  const b = new THREE.SphereGeometry(0.42, 14, 10); b.scale(1, 0.82, 1); b.translate(0, -0.5, 0);
  return merge([
    paint(b, body), paint(cylG(0.2, 0.22, 0.09, 12, 0, -0.12, 0), 0xe0b04a), paint(cylG(0.22, 0.2, 0.09, 12, 0, -0.88, 0), 0xe0b04a),
    paint(new THREE.ConeGeometry(0.07, 0.36, 6).rotateX(Math.PI).translate(0, -1.1, 0), 0xe0b04a),
  ]);
}
/** round lantern, body white so instance colours tint it */
function roundLantern() {
  const b = new THREE.SphereGeometry(0.34, 12, 9); b.translate(0, -0.42, 0);
  return merge([paint(b, 0xffffff), paint(cylG(0.12, 0.12, 0.06, 8, 0, -0.06, 0), 0x6b4a2a), paint(cylG(0.03, 0.03, 0.26, 4, 0, -0.9, 0), 0xc8302a)]);
}
/** a lotus lamp: two rings of petals around a candle; base: a square paper raft for floating */
function lotusLamp(petal = 0xf6a8c2, inner = 0xfff0f4, raft = false) {
  const parts: THREE.BufferGeometry[] = [];
  for (let ring = 0; ring < 2; ring++) for (let k = 0; k < 8; k++) {
    const p = new THREE.SphereGeometry(0.11, 5, 4); p.scale(0.6, 1.35, 0.3); p.translate(0, 0.13, 0);
    p.rotateX(ring ? 0.32 : 0.78); p.rotateY((k / 8) * Math.PI * 2 + ring * 0.4);
    parts.push(paint(p, ring ? inner : petal));
  }
  parts.push(paint(cylG(0.035, 0.035, 0.12, 6, 0, 0.12, 0), 0xfff4d0), paint(new THREE.ConeGeometry(0.03, 0.08, 6).translate(0, 0.22, 0), 0xffc040, 1.6));
  if (raft) parts.push(paint(boxG(0.44, 0.06, 0.44, 0, 0.01, 0), 0xc8302a), paint(boxG(0.3, 0.02, 0.3, 0, 0.05, 0), 0xf2c230));
  return merge(parts);
}
/** a pole with an arm reaching toward +x; the lantern hangs from (armLen, h - 0.15) */
function armPole(h: number, armLen: number) {
  return merge([paint(cylG(0.06, 0.08, h, 6, 0, h / 2, 0), 0x6b3a22), paint(boxG(armLen + 0.1, 0.07, 0.07, armLen / 2, h - 0.1, 0), 0x6b3a22), paint(cylG(0.16, 0.2, 0.18, 6, 0, 0.09, 0), 0x8d8a82)]);
}

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), SV = new THREE.Vector3();
function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, items: { x: number; y: number; z: number; ry?: number; s?: number; c?: number }[], name: string, extra = 0) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length + extra));
  m.name = name; m.castShadow = false; m.receiveShadow = false;
  items.forEach((it, i) => {
    Q.setFromAxisAngle(UP, it.ry ?? 0); V.set(it.x, it.y, it.z); SV.setScalar(it.s ?? 1);
    m.setMatrixAt(i, M4.compose(V, Q, SV));
    if (it.c !== undefined) m.setColorAt(i, C.set(it.c));
  });
  m.count = items.length;
  m.instanceMatrix.needsUpdate = true;
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.computeBoundingSphere();
  return m;
}
/** add one more instance (count must stay within the capacity) */
function pushInstance(m: THREE.InstancedMesh, x: number, y: number, z: number, ry = 0, s = 1, c?: number) {
  if (m.count >= m.instanceMatrix.count) return false;
  Q.setFromAxisAngle(UP, ry); V.set(x, y, z); SV.setScalar(s);
  m.setMatrixAt(m.count, M4.compose(V, Q, SV));
  if (c !== undefined && m.instanceColor) { m.setColorAt(m.count, C.set(c)); m.instanceColor.needsUpdate = true; }
  m.count++; m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere();
  return true;
}
/** all hanging cords as one line-segment draw call */
function cords(pairs: [THREE.Vector3, THREE.Vector3][]) {
  const g = new THREE.BufferGeometry().setFromPoints(pairs.flat());
  const l = new THREE.LineSegments(g, mats().cord); l.name = 'cords'; return l;
}

// ---------------------------------------------------------------------------------------------
// couplets: drawn on one canvas, mapped onto boards (one draw call for all boards)
// ---------------------------------------------------------------------------------------------
// Original couplet: 上联 "春临灵山花自笑" (spring comes to Lingshan, the flowers smile of themselves),
// 下联 "福满人间岁平安" (blessings fill the world, peace through the year); 福 on the outer pillars.
const COUPLET_R = '春临灵山花自笑', COUPLET_L = '福满人间岁平安';
function coupletTexture() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 1024;
  const g = cv.getContext('2d')!;
  const serif = '"Noto Serif SC","Songti SC","SimSun","Kaiti SC",serif';
  // left half: right couplet; middle quarter: left couplet; last quarter: 福 diamond
  const strip = (x: number, text: string) => {
    g.fillStyle = '#b3141b'; g.fillRect(x, 0, 128, 1024);
    g.strokeStyle = '#e8c25a'; g.lineWidth = 6; g.strokeRect(x + 8, 8, 112, 1008);
    g.fillStyle = '#f3cf63'; g.font = `700 104px ${serif}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    [...text].forEach((ch, i) => g.fillText(ch, x + 64, 80 + i * 124));
  };
  strip(0, COUPLET_R); strip(128, COUPLET_L);
  g.fillStyle = '#b3141b'; g.fillRect(256, 0, 256, 256);
  g.strokeStyle = '#e8c25a'; g.lineWidth = 8; g.strokeRect(266, 10, 236, 236);
  g.fillStyle = '#f3cf63'; g.font = `700 170px ${serif}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.save(); g.translate(384, 132); g.rotate(-Math.PI / 4); g.fillText('福', 0, 0); g.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
/** a plane facing +z with uvs from the atlas rect [u0,v0,u1,v1] */
function board(w: number, h: number, uv: [number, number, number, number]) {
  const p = new THREE.PlaneGeometry(w, h);
  const a = p.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + a.getX(i) * (uv[2] - uv[0]), uv[1] + a.getY(i) * (uv[3] - uv[1]));
  return p;
}

// ---------------------------------------------------------------------------------------------
// the sets
// ---------------------------------------------------------------------------------------------
/** where the central-path lantern poles stand: both sides of the main axis, clear of stone lanterns and the burner */
const PATH_Z = [54, 50, 40, 34, 22, 16];
const MAIN_HALL_EAVES: [number, number][] = [[-8, 9.4], [-4.2, 9.4], [4.2, 9.4], [8, 9.4]];
const GATE_BAYS: [number, number][] = [[-3.33, 62], [3.33, 62]];
const MAHAVIRA_EAVES: [number, number][] = [[-8.5, -26.4], [-4.5, -26.4], [4.5, -26.4], [8.5, -26.4]];
const GUANYIN_EAVES: [number, number][] = [[-24.6, -4.6], [-24.6, -1.6], [-24.6, 1.6], [-24.6, 4.6]];

export function buildFestDecor(kind: DecorKind, ctx: DecorCtx): FestDecor {
  const M = mats();
  const g = new THREE.Group(); g.name = 'festDecor:' + kind;
  const gy = ctx.groundY;
  const q = ctx.quality;
  const updaters: ((t: number, dt: number) => void)[] = [];
  const api: FestDecor['api'] = {};
  const named: Record<string, THREE.InstancedMesh> = {};
  const add = (o: THREE.Object3D) => { o.traverse((c) => { (c as THREE.Mesh).castShadow = false; (c as THREE.Mesh).receiveShadow = false; }); g.add(o); return o; };
  const addInst = (m: THREE.InstancedMesh) => { named[m.name] = m; return add(m) as THREE.InstancedMesh; };
  const cordPairs: [THREE.Vector3, THREE.Vector3][] = [];

  /** lanterns hanging from fixed points (eaves, beams): top = where the cord starts */
  const hang = (spots: [number, number][], top: number, drop: number, list: { x: number; y: number; z: number; c?: number }[], c?: number) => {
    for (const [x, z] of spots) {
      const base = gy(x, z);
      list.push({ x, y: base + top - drop, z, c });
      cordPairs.push([new THREE.Vector3(x, base + top, z), new THREE.Vector3(x, base + top - drop, z)]);
    }
  };
  /** arm poles along the central path, arms reaching over the path edge; returns lantern hanging points */
  const pathPoles = (zs: number[], h = 3.4, arm = 0.7, xOff = 3.0) => {
    const poles: { x: number; y: number; z: number; ry: number }[] = [], tips: { x: number; y: number; z: number }[] = [];
    for (const z of zs) for (const side of [-1, 1]) {
      const x = side * xOff, y = gy(x, z);
      poles.push({ x, y, z, ry: side > 0 ? Math.PI : 0 }); // arm points toward the path centre
      const tx = x - side * arm, ty = y + h - 0.15;
      tips.push({ x: tx, y: ty - 0.35, z });
      cordPairs.push([new THREE.Vector3(tx, ty, z), new THREE.Vector3(tx, ty - 0.35, z)]);
    }
    addInst(instanced(armPole(h, arm), M.solid, poles, 'poles'));
    return tips;
  };
  /** ground lotus lamps on a short stake */
  const groundLamps = (pts: [number, number][], petal: number, inner: number, name = 'lotusLamps', extra = 0, s = 1.25) => {
    const items = pts.map(([x, z], i) => ({ x, y: gy(x, z) + 0.02, z, ry: i * 1.3, s }));
    return addInst(instanced(lotusLamp(petal, inner), M.glow, items, name, extra));
  };
  const along = (a: [number, number], b: [number, number], step: number, off: number) => {
    const out: [number, number][] = []; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.max(1, Math.round(L / step));
    const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
    for (let i = 0; i <= n; i++) { const t = i / n; for (const s of [-1, 1]) out.push([a[0] + (b[0] - a[0]) * t + nx * off * s, a[1] + (b[1] - a[1]) * t + nz * off * s]); }
    return out;
  };
  const lite = q === 'low';

  switch (kind) {
    case 'newYear': {
      const lanterns: { x: number; y: number; z: number }[] = pathPoles(PATH_Z);
      hang(GATE_BAYS, 5.25, 0.55, lanterns); hang(MAIN_HALL_EAVES, 5.5, 0.6, lanterns);
      addInst(instanced(palaceLantern(), M.glow, lanterns, 'lanterns'));
      // couplets on the central gate pillars and 福 on the outer ones (front face, toward arriving visitors)
      M.paper ??= new THREE.MeshStandardMaterial({ map: coupletTexture(), roughness: 0.7 });
      const gz = 62 + 0.39, b0 = gy(0, 62);
      const boards = merge([
        board(0.52, 3.1, [0, 0, 0.25, 1]).translate(1.667, b0 + 2.3, gz),
        board(0.52, 3.1, [0.25, 0, 0.5, 1]).translate(-1.667, b0 + 2.3, gz),
        board(0.8, 0.8, [0.5, 0.75, 1, 1]).translate(5, b0 + 2.5, gz),
        board(0.8, 0.8, [0.5, 0.75, 1, 1]).translate(-5, b0 + 2.5, gz),
      ]);
      const m = new THREE.Mesh(boards, M.paper); m.name = 'couplets'; add(m);
      break;
    }
    case 'lanterns': {
      const tips = pathPoles(PATH_Z);
      const red = tips.filter((_, i) => i % 2 === 0), round = tips.filter((_, i) => i % 2 === 1);
      hang(GATE_BAYS, 5.25, 0.55, red);
      addInst(instanced(palaceLantern(), M.glow, red, 'lanterns'));
      addInst(instanced(roundLantern(), M.glow, round.map((r, i) => ({ ...r, c: [0xffd36b, 0xff9a5a, 0xf6a8c2, 0xfff2c8][i % 4] })), 'roundLanterns'));
      // a ring of lotus lamps around the wish tree; the practice adds lit ones at the visitor's feet
      const ring: [number, number][] = [];
      const n = lite ? 8 : 14;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; ring.push([-27 + Math.cos(a) * 4.6, 47 + Math.sin(a) * 4.6]); }
      const lamps = groundLamps(ring, 0xf6a8c2, 0xfff0f4, 'lotusLamps', 3);
      let k = 0;
      api.offer = () => { const a = 1.2 + k * 0.5; k++; pushInstance(lamps, -27 + Math.cos(a) * 3.4, gy(-27, 50) + 0.02, 47 + Math.sin(a) * 3.4, a, 1.5); };
      break;
    }
    case 'guanyin': {
      const pts = [...along([-23.2, -5], [-23.2, 5], 2, 0).filter((_, i) => i % 2 === 0), ...along([-27.4, 14.4], [-24.6, 5], 2.4, 1.7)];
      groundLamps(pts, 0xf4f2ee, 0xfffbe8);
      const hangers: { x: number; y: number; z: number; c?: number }[] = [];
      hang(GUANYIN_EAVES, 4.7, 0.55, hangers, 0xfff6e4);
      addInst(instanced(roundLantern(), M.glow, hangers, 'roundLanterns'));
      // the practice lays two lotus flowers before the Guanyin altar
      const flowers = addInst(instanced(lotusLamp(0xf7b9cf, 0xffffff), M.glow, [], 'offerings', 2));
      api.offer = () => { for (const z of [-1.1, 1.1]) pushInstance(flowers, -32.35, gy(-32.35, z) + 0.02, z, z, 1.4); };
      break;
    }
    case 'vesak': {
      // lotus lanterns line the central path; Buddhist-flag bunting crosses it
      const pts: [number, number][] = [];
      for (let z = 56; z >= 13; z -= lite ? 4 : 2.5) if (Math.abs(z - 28) > 5) pts.push([-2.55, z], [2.55, z]);
      groundLamps(pts, 0xf6a8c2, 0xfff0f4);
      const flagZ = [52, 40, 20], poles: { x: number; y: number; z: number }[] = [], flags: { x: number; y: number; z: number; ry: number; c: number }[] = [];
      const FLAG = [0x2f5fb3, 0xf2c230, 0xc8302a, 0xf7f3ea, 0xe8822a]; // the international Buddhist flag colours
      for (const z of flagZ) {
        for (const x of [-4.2, 4.2]) poles.push({ x, y: gy(x, z), z });
        const y0 = gy(0, z) + 4.1;
        cordPairs.push([new THREE.Vector3(-4.2, y0 + 0.1, z), new THREE.Vector3(0, y0 - 0.35, z)], [new THREE.Vector3(0, y0 - 0.35, z), new THREE.Vector3(4.2, y0 + 0.1, z)]);
        for (let i = 0; i < 15; i++) { const x = -3.9 + i * (7.8 / 14); flags.push({ x, y: y0 - 0.35 * (1 - Math.abs(x) / 4.2) - 0.02, z, ry: 0, c: FLAG[i % 5] }); }
      }
      addInst(instanced(paint(cylG(0.06, 0.08, 4.4, 6, 0, 2.2, 0), 0x6b3a22), M.solid, poles, 'poles'));
      const pennant = paint(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.17, 0, 0), new THREE.Vector3(0.17, 0, 0), new THREE.Vector3(0, -0.42, 0)]).toNonIndexed(), 0xffffff);
      const fm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
      const flagMesh = addInst(instanced(pennant, fm, flags, 'flags'));
      flagMesh.userData.ownMat = fm;
      // the bathing basin: a stone basin on a stand, a lotus pedestal and the infant Buddha, one hand raised
      const [bx, bz] = FEST_SPOTS.bathing, by = gy(bx, bz);
      const baby: THREE.BufferGeometry[] = [
        paint(cylG(0.5, 0.42, 0.75, 14, 0, 0.375, 0), 0x8d8a82), paint(cylG(0.82, 0.62, 0.32, 18, 0, 0.9, 0), 0x9a968c),
        paint(cylG(0.74, 0.74, 0.04, 18, 0, 1.04, 0), 0x7fc4dc),
        paint(cylG(0.2, 0.26, 0.12, 12, 0, 1.12, 0), 0xe6b450),
        // the infant Buddha: right hand pointing to the sky, left hand to the earth
        paint(cylG(0.08, 0.13, 0.38, 10, 0, 1.37, 0), 0xe6b450), paint(new THREE.SphereGeometry(0.1, 12, 10).translate(0, 1.66, 0), 0xe6b450),
        paint(new THREE.SphereGeometry(0.045, 8, 6).translate(0, 1.76, 0), 0xe6b450),
        paint(cylG(0.032, 0.032, 0.32, 6).rotateZ(-0.12).translate(0.12, 1.66, 0), 0xe6b450),
        paint(cylG(0.032, 0.032, 0.26, 6).rotateZ(0.65).translate(-0.17, 1.4, 0.02), 0xe6b450),
        // a ladle resting on the rim
        paint(cylG(0.012, 0.012, 0.8, 4, 0, 0, 0).rotateZ(Math.PI / 2.6).translate(0.55, 1.22, 0.3), 0x8a5a32), paint(cylG(0.07, 0.05, 0.07, 8, 0.86, 1.08, 0.3), 0x8a5a32),
      ];
      const basin = new THREE.Mesh(merge(baby), M.solid); basin.name = 'bathingBasin'; basin.position.set(bx, by, bz); add(basin);
      const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.42, 6), M.water); stream.position.set(bx + 0.1, by + 1.92, bz + 0.12); stream.visible = false; stream.name = 'pour'; add(stream);
      api.pour = (on) => { stream.visible = on; };
      break;
    }
    case 'river': {
      const n = q === 'low' ? 12 : q === 'medium' ? 24 : 32;
      const raft = lotusLamp(0xf6a8c2, 0xfff4d8, true);
      const items = Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0 }));
      const boats = addInst(instanced(raft, M.glow, items, 'riverLanterns', 6));
      boats.frustumCulled = false; // they drift; the pond is small, so culling them would save nothing
      const [px, pz] = [-62, 30];
      const drift = items.map((_, i) => ({ r: 3 + ((i * 37) % 60) / 10, a: i * 2.39996, w: 0.02 + ((i * 13) % 7) * 0.004, x: 0, z: 0, born: -1, fx: 0, fz: 0 }));
      const bank: [number, number][] = [];
      for (let i = 0; i < (lite ? 6 : 10); i++) { const a = 0.6 + (i / 10) * Math.PI * 1.6; bank.push([px + Math.cos(a) * 12.6, pz + Math.sin(a) * 12.6]); }
      groundLamps(bank, 0xfff4d8, 0xffffff, 'bankLamps');
      let clock = 0;
      api.launch = (x, z) => {
        if (boats.count >= boats.instanceMatrix.count) return;
        const a = Math.atan2(z - pz, x - px);
        drift.push({ r: 6.5, a, w: 0.03, x, z, born: clock, fx: x, fz: z });
        boats.count++;
      };
      updaters.push((t) => {
        clock = t;
        for (let i = 0; i < boats.count; i++) {
          const d = drift[i];
          d.a += d.w * 0.016;
          let x = px + Math.cos(d.a) * d.r, z = pz + Math.sin(d.a) * d.r;
          if (d.born >= 0) { // a newly set lantern glides from the bank out to its circle over 12 s
            const f = Math.min(1, (t - d.born) / 12), e = f * f * (3 - 2 * f);
            x = d.fx + (x - d.fx) * e; z = d.fz + (z - d.fz) * e;
          }
          Q.setFromAxisAngle(UP, d.a * 2 + i); V.set(x, -0.17 + Math.sin(t * 1.3 + i) * 0.015, z);
          boats.setMatrixAt(i, M4.compose(V, Q, SV.setScalar(1.7)));
        }
        boats.instanceMatrix.needsUpdate = true;
      });
      break;
    }
    case 'moon': {
      // round lanterns on poles along the path to the pond and around the tea pavilion
      const route: [number, number][] = [[-45, 30], [-52, 24], [-58, 18]];
      const poles: { x: number; y: number; z: number; ry: number }[] = [], tips: { x: number; y: number; z: number; c: number }[] = [];
      const COL = [0xffe08a, 0xfff4d6, 0xffb46a, 0xf6a8c2];
      const ARM = 0.6, H = 3;
      /** a pole at x, z whose arm reaches toward (ux, uz) */
      const pole = (x: number, z: number, ux: number, uz: number) => {
        const y = gy(x, z);
        poles.push({ x, y, z, ry: Math.atan2(-uz, ux) }); // local +x arm turned to face (ux, uz)
        const tx = x + ux * ARM, tz = z + uz * ARM, ty = y + H - 0.15;
        tips.push({ x: tx, y: ty - 0.3, z: tz, c: COL[tips.length % 4] });
        cordPairs.push([new THREE.Vector3(tx, ty, tz), new THREE.Vector3(tx, ty - 0.3, tz)]);
      };
      for (let i = 0; i < route.length - 1; i++) {
        const [ax, az] = route[i], [bx, bz] = route[i + 1], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L;
        const n = Math.max(1, Math.round(L / 4.5));
        for (let k = i ? 1 : 0; k <= n; k++) for (const sd of [-1, 1]) pole(ax + (bx - ax) * (k / n) + nx * 1.9 * sd, az + (bz - az) * (k / n) + nz * 1.9 * sd, -nx * sd, -nz * sd);
      }
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; pole(-60 + Math.cos(a) * 4.8, 12 + Math.sin(a) * 4.8, -Math.cos(a), -Math.sin(a)); }
      addInst(instanced(armPole(H, ARM), M.solid, poles, 'poles'));
      addInst(instanced(roundLantern(), M.glow, tips, 'roundLanterns'));
      // the mooncake table: a low table, a plate of mooncakes, a teapot and two cups
      const [tx, tz] = FEST_SPOTS.mooncakes, ty = gy(tx, tz);
      const parts: THREE.BufferGeometry[] = [paint(boxG(1.3, 0.06, 0.8, 0, 0.5, 0), 0x7a4a2a)];
      for (const [lx, lz] of [[-0.58, -0.33], [0.58, -0.33], [-0.58, 0.33], [0.58, 0.33]]) parts.push(paint(boxG(0.06, 0.5, 0.06, lx, 0.25, lz), 0x6a3e22));
      parts.push(paint(cylG(0.3, 0.26, 0.03, 16, -0.25, 0.545, 0), 0xf4f0e6));
      for (const [cx, cz, cy] of [[-0.36, -0.08, 0.59], [-0.14, -0.08, 0.59], [-0.25, 0.12, 0.59], [-0.25, 0.01, 0.65]]) parts.push(paint(cylG(0.1, 0.1, 0.06, 12, cx, cy, cz), 0xc8893a));
      parts.push(paint(new THREE.SphereGeometry(0.12, 10, 8).scale(1, 0.8, 1).translate(0.3, 0.62, -0.05), 0x5a7a68), paint(cylG(0.02, 0.03, 0.12, 5, 0.43, 0.64, -0.05).rotateZ(-0.9), 0x5a7a68));
      for (const cx of [0.22, 0.42]) parts.push(paint(cylG(0.04, 0.03, 0.05, 8, cx, 0.555, 0.22), 0xf4f0e6));
      const table = new THREE.Mesh(merge(parts), M.solid); table.name = 'mooncakes'; table.position.set(tx, ty, tz); table.rotation.y = 0.4; add(table);
      break;
    }
    case 'medicine': {
      // seven lapis lamps on a three-step stand before the altar (1 + 2 + 4)
      const [lx, lz] = FEST_SPOTS.lamps, ly = gy(lx, lz);
      const stand = new THREE.Mesh(merge([paint(boxG(1.7, 0.3, 0.42, 0, 0.15, 0.12), 0x6a3e22), paint(boxG(1.0, 0.25, 0.32, 0, 0.42, 0.02), 0x6a3e22), paint(boxG(0.4, 0.22, 0.26, 0, 0.66, -0.05), 0x6a3e22)]), M.solid);
      stand.position.set(lx, ly, lz); stand.name = 'lampStand'; add(stand);
      const spots = [[0, 0.77, -0.05], [-0.25, 0.55, 0.02], [0.25, 0.55, 0.02], [-0.6, 0.3, 0.12], [-0.2, 0.3, 0.12], [0.2, 0.3, 0.12], [0.6, 0.3, 0.12]];
      const cup = merge([paint(cylG(0.1, 0.065, 0.13, 10, 0, 0.065, 0), 0x2b56b8)]);
      addInst(instanced(cup, M.glow, spots.map(([x, y, z]) => ({ x: lx + x, y: ly + y, z: lz + z })), 'lamps'));
      const flame = paint(new THREE.ConeGeometry(0.035, 0.12, 6).translate(0, 0.19, 0), 0xffc35a, 1.8);
      const flames = addInst(instanced(flame, M.glow, spots.map(([x, y, z]) => ({ x: lx + x, y: ly + y, z: lz + z })), 'flames'));
      flames.count = 0;
      api.light = (n) => { flames.count = Math.max(0, Math.min(7, n)); };
      const hangers: { x: number; y: number; z: number; c?: number }[] = [];
      hang(MAHAVIRA_EAVES, 7.0, 0.65, hangers, 0x6f9be8);
      addInst(instanced(roundLantern(), M.glow, hangers, 'roundLanterns'));
      break;
    }
    case 'amitabha': {
      const pts = along([0, -12.4], [0, -24.2], 2.4, 1.9);
      for (const z of [10, 13]) pts.push([-2.4, z], [2.4, z]);
      groundLamps(pts, 0xf2c45a, 0xfff0b8);
      const hangers: { x: number; y: number; z: number; c?: number }[] = [];
      hang(MAHAVIRA_EAVES, 7.0, 0.65, hangers, 0xffd36b);
      addInst(instanced(roundLantern(), M.glow, hangers, 'roundLanterns'));
      break;
    }
    case 'laba': {
      const [cx, cz] = FEST_SPOTS.porridge, cy = gy(cx, cz);
      const pot = merge([
        paint(boxG(1.5, 0.5, 1.5, 0, 0.25, 0), 0x8a5038), // brick stove
        paint(cylG(0.72, 0.5, 0.6, 18, 0, 0.8, 0), 0x5b4a36), paint(new THREE.TorusGeometry(0.72, 0.05, 6, 20).rotateX(Math.PI / 2).translate(0, 1.1, 0), 0x6d5434),
        paint(cylG(0.68, 0.68, 0.02, 18, 0, 1.03, 0), 0xc9a46a), // the porridge
        paint(cylG(0.015, 0.015, 1.0, 4, 0, 0, 0).rotateZ(0.7).translate(0.3, 1.35, 0.1), 0x8a5a32),
      ]);
      const potM = new THREE.Mesh(pot, M.solid); potM.position.set(cx, cy, cz); potM.scale.setScalar(1.3); potM.name = 'porridgePot'; add(potM);
      // a low table of bowls beside it; each offering adds one
      const tableX = cx + 1.5, tableZ = cz + 0.3;
      const tbl = new THREE.Mesh(merge([paint(boxG(1.2, 0.05, 0.6, 0, 0.6, 0), 0x7a4a2a), ...[[-0.52, -0.24], [0.52, -0.24], [-0.52, 0.24], [0.52, 0.24]].map(([x, z]) => paint(boxG(0.05, 0.6, 0.05, x, 0.3, z), 0x6a3e22))]), M.solid);
      tbl.position.set(tableX, gy(tableX, tableZ), tableZ); tbl.name = 'bowlTable'; add(tbl);
      const bowl = merge([paint(new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.7, 1).translate(0, 0.07, 0), 0xf1ece0), paint(cylG(0.088, 0.088, 0.01, 10, 0, 0.065, 0), 0xb98a52)]);
      const spots: [number, number][] = [];
      for (let i = 0; i < 10; i++) spots.push([-0.45 + (i % 5) * 0.225, (i < 5 ? -0.13 : 0.13)]);
      const ty = gy(tableX, tableZ) + 0.625;
      const bowls = addInst(instanced(bowl, M.solid, spots.slice(0, 6).map(([x, z]) => ({ x: tableX + x, y: ty, z: tableZ + z })), 'bowls', 4));
      api.offer = () => { const s = spots[bowls.count]; if (s) pushInstance(bowls, tableX + s[0], ty, tableZ + s[1]); };
      // steam from the pot: a few soft puffs rising
      const puffs = addInst(instanced(new THREE.SphereGeometry(0.16, 8, 6), M.steam, Array.from({ length: lite ? 3 : 5 }, () => ({ x: cx, y: cy + 1.2, z: cz })), 'steam'));
      puffs.frustumCulled = false;
      updaters.push((t) => {
        for (let i = 0; i < puffs.count; i++) {
          const f = (t * 0.25 + i / puffs.count) % 1;
          V.set(cx + Math.sin(i * 2 + t * 0.4) * 0.2 * f, cy + 1.5 + f * 1.8, cz + Math.cos(i * 3) * 0.15 * f); SV.setScalar(0.6 + f * 1.4);
          puffs.setMatrixAt(i, M4.compose(V, Q.identity(), SV));
        }
        puffs.instanceMatrix.needsUpdate = true;
      });
      break;
    }
  }
  if (cordPairs.length) add(cords(cordPairs));

  const lit = [M.glow];
  return {
    kind, group: g, api,
    update: (t, dt, night) => {
      // paper glows softly by day and clearly after dark (the material is shared, so one write serves all)
      for (const m of lit) m.emissiveIntensity = 0.22 + night * 1.1;
      for (const u of updaters) u(t, dt);
    },
    counts: () => Object.fromEntries(Object.entries(named).map(([k, m]) => [k, m.count])),
    dispose: () => {
      g.removeFromParent();
      g.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (o.userData.ownMat) (o.userData.ownMat as THREE.Material).dispose();
        if ((m as unknown as THREE.InstancedMesh).isInstancedMesh) (m as unknown as THREE.InstancedMesh).dispose();
      });
    },
  };
}
