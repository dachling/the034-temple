import * as THREE from 'three';
import { M, type Built } from './architecture';

// ---------------------------------------------------------------------------
// 大雄宝殿 Main Buddha Hall: the three Buddhas on their lotus dais.
// Original design: Shakyamuni in the centre (earth-touching hand), Amitabha to the west holding a lotus in
// meditation, the Medicine Buddha to the east with his lapis medicine jar. Every part is static, so the
// world's merge folds the whole triad into a handful of draw calls.
// ---------------------------------------------------------------------------
type P = Record<string, any>;
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
// no environment map in this scene, so a fully metallic gold reads brown: keep it half-metal with a warm glow
const GOLD = M.gilt;
const ROBE = std({ color: 0xc8902e, metalness: 0.4, roughness: 0.45, emissive: 0x4a2c04, emissiveIntensity: 0.5 });
const HAIR = std({ color: 0x2a3a66, roughness: 0.6 });
const LINE = std({ color: 0x5a3a14, roughness: 0.7 });
const ROSE = std({ color: 0xf0b9a8, metalness: 0.25, roughness: 0.45, emissive: 0x4a2418, emissiveIntensity: 0.4 });
const AURA = std({ color: 0xffd98a, emissive: 0xffb43c, emissiveIntensity: 0.55, metalness: 0.3, roughness: 0.4, side: THREE.DoubleSide });
const AURA_IN = std({ color: 0xb4452e, emissive: 0x3a0c04, emissiveIntensity: 0.5, roughness: 0.6, side: THREE.DoubleSide });
const LAPIS = std({ color: 0x2b55a8, roughness: 0.25, metalness: 0.2 });

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
}
const box = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 16) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
const sph = (r: number, mat: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, ws = 12, hs = 8) => {
  const m = mesh(new THREE.SphereGeometry(r, ws, hs), mat, x, y, z); m.scale.set(sx, sy, sz); return m;
};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** A capsule from a to b (arms). */
function limb(a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material) {
  const len = a.distanceTo(b);
  const m = mesh(new THREE.CapsuleGeometry(r, Math.max(0.01, len - r), 3, 10), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}
/** A thin arc (closed eye, brow, smile) on the face plane. up = arc bulges upwards. */
function arc(r: number, x: number, y: number, z: number, up: boolean, t = 0.012) {
  const m = mesh(new THREE.TorusGeometry(r, t, 4, 10, Math.PI * 0.8), LINE, x, y, z);
  m.rotation.z = up ? Math.PI * 0.1 : Math.PI * 1.1;
  return m;
}

const petalGeo = (() => { const g = new THREE.SphereGeometry(0.42, 6, 4); g.scale(1, 0.6, 0.42); return g; })();

/** Lotus throne: octagonal base, gold band, two rings of upturned petals. Seat top at y = 1.0. */
function lotusThrone(inner: THREE.Material) {
  const g = new THREE.Group();
  g.add(cyl(1.35, 1.5, 0.35, M.darkRed, 0, 0.175, 0, 8));
  g.add(cyl(1.4, 1.4, 0.06, GOLD, 0, 0.36, 0, 8));
  g.add(cyl(1.15, 0.95, 0.5, GOLD, 0, 0.62, 0, 16));
  for (const [n, r, y, tilt, mat] of [[16, 1.22, 0.62, 0.55, inner], [12, 0.98, 0.86, 0.3, GOLD]] as const) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (n === 12 ? 0.26 : 0);
      const p = mesh(petalGeo, mat, Math.cos(a) * r, y, Math.sin(a) * r);
      p.rotation.y = -a; p.rotation.z = tilt; g.add(p);
    }
  }
  return g;
}

/** A seated Buddha (about 4.1 m tall with the throne at scale 1), facing +z. */
function buddhaFigure(kind: 'shakyamuni' | 'amitabha' | 'bhaisajya') {
  const g = new THREE.Group();
  g.add(lotusThrone(kind === 'amitabha' ? ROSE : GOLD));
  // crossed legs under the robe
  g.add(sph(1.0, ROBE, 0, 1.22, 0.25, 1.25, 0.36, 0.78, 14, 8));
  // body
  const prof = [[0.001, 0], [0.8, 0.02], [0.78, 0.5], [0.72, 0.95], [0.82, 1.3], [0.62, 1.55], [0.3, 1.66], [0.18, 1.7], [0.001, 1.72]].map(([x, y]) => new THREE.Vector2(x, y));
  const torso = mesh(new THREE.LatheGeometry(prof, 18), GOLD, 0, 1.25, 0); torso.scale.z = 0.68; g.add(torso);
  // robe: draped over the left shoulder, crossing the chest to the right hip; hem over the shins
  const sash = box(0.22, 1.85, 0.1, ROBE, 0.08, 2.08, 0.5); sash.rotation.z = 0.5; sash.rotation.x = -0.1; g.add(sash);
  g.add(sph(0.82, ROBE, -0.5, 2.65, 0, 0.42, 0.32, 0.5, 12, 6)); // left shoulder covered
  const hem = mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.22, 18, 1, true, -Math.PI * 0.45, Math.PI * 0.9), ROBE, 0, 1.12, 0.32); hem.scale.z = 0.62; g.add(hem);
  // neck and head
  g.add(cyl(0.19, 0.23, 0.32, GOLD, 0, 3.02, 0.02, 12));
  g.add(sph(0.5, GOLD, 0, 3.44, 0.02, 0.92, 1.08, 0.95, 16, 12));
  // hair of tight curls (lapis blue) and the ushnisha with its jewel
  const hair = mesh(new THREE.SphereGeometry(0.505, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.36), HAIR, 0, 3.45, 0.0); hair.scale.set(0.94, 1.08, 0.97); g.add(hair);
  g.add(sph(0.29, HAIR, 0, 3.94, -0.02, 1, 0.9, 1, 12, 8));
  g.add(sph(0.06, M.red, 0, 3.9, 0.25));
  // a serene face: downcast eyes, brows, urna, nose, faint smile, long ear lobes
  for (const s of [-1, 1]) {
    g.add(arc(0.085, s * 0.165, 3.46, 0.45, false));
    g.add(arc(0.13, s * 0.175, 3.56, 0.44, true, 0.01));
    const ear = sph(0.1, GOLD, s * 0.46, 3.32, 0.0, 0.45, 2.2, 0.7, 8, 6); g.add(ear);
  }
  g.add(sph(0.032, AURA, 0, 3.57, 0.49));
  const nose = mesh(new THREE.ConeGeometry(0.05, 0.16, 6), GOLD, 0, 3.38, 0.48); nose.rotation.x = 0.35; g.add(nose);
  g.add(arc(0.05, 0, 3.27, 0.47, false, 0.01));
  // arms and hands
  const hand = (x: number, y: number, z: number, rx = 0, rz = 0) => { const h = sph(0.15, GOLD, x, y, z, 1, 0.55, 1.25, 10, 6); h.rotation.set(rx, 0, rz); return h; };
  const shoulderL = V(-0.72, 2.72, 0), shoulderR = V(0.72, 2.72, 0);
  const elbowL = V(-0.88, 1.98, 0.28), elbowR = V(0.88, 1.98, 0.3);
  g.add(limb(shoulderL, elbowL, 0.17, ROBE), limb(shoulderR, elbowR, 0.16, GOLD));
  const lapL = V(-0.16, 1.62, 0.66), lapR = V(0.16, 1.66, 0.64);
  g.add(limb(elbowL, lapL, 0.14, ROBE), hand(lapL.x, lapL.y, lapL.z));
  if (kind === 'shakyamuni') {
    // right hand reaches down over the knee to touch the earth
    const knee = V(0.98, 1.28, 0.86);
    g.add(limb(elbowR, knee, 0.13, GOLD), hand(knee.x, knee.y - 0.05, knee.z + 0.04, 0, 0).rotateX(Math.PI / 2));
  } else if (kind === 'amitabha') {
    // both hands in the lap holding a small pink lotus
    g.add(limb(elbowR, lapR, 0.13, GOLD), hand(lapR.x, lapR.y + 0.04, lapR.z));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pe = sph(0.07, ROSE, Math.cos(a) * 0.08, 1.8, 0.66 + Math.sin(a) * 0.08, 1, 0.6, 0.5, 6, 4); pe.rotation.y = -a; pe.rotation.z = 0.5; g.add(pe);
    }
    g.add(sph(0.05, GOLD, 0, 1.83, 0.66));
  } else {
    // medicine jar of lapis in the left hand; the right rests on the knee, palm open, with a healing fruit
    g.add(mesh(new THREE.LatheGeometry([[0.001, 0], [0.12, 0.01], [0.16, 0.1], [0.12, 0.22], [0.06, 0.26], [0.08, 0.32], [0.001, 0.33]].map(([x, y]) => new THREE.Vector2(x, y)), 12), LAPIS, -0.12, 1.66, 0.66));
    const kneeR = V(0.95, 1.4, 0.84);
    g.add(limb(elbowR, kneeR, 0.13, GOLD), hand(kneeR.x, kneeR.y, kneeR.z, -0.4, 0));
    g.add(sph(0.07, M.green, kneeR.x, kneeR.y + 0.1, kneeR.z + 0.05));
  }
  return g;
}

/** Flame-shaped mandorla with a body halo and a head halo, standing behind a Buddha (faces +z). */
function mandorla(s: number) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  const W = 1.8, H = 4.6;
  shape.moveTo(0, 0);
  shape.bezierCurveTo(W * 1.1, 0.2, W * 1.15, H * 0.55, W * 0.55, H * 0.82);
  shape.quadraticCurveTo(W * 0.2, H * 0.92, 0, H);
  shape.quadraticCurveTo(-W * 0.2, H * 0.92, -W * 0.55, H * 0.82);
  shape.bezierCurveTo(-W * 1.15, H * 0.55, -W * 1.1, 0.2, 0, 0);
  const outer = mesh(new THREE.ShapeGeometry(shape, 8), AURA, 0, 0.9, 0); g.add(outer);
  const inner = mesh(new THREE.ShapeGeometry(shape, 8), AURA_IN, 0, 1.15, 0.03); inner.scale.set(0.82, 0.86, 1); g.add(inner);
  g.add(mesh(new THREE.CircleGeometry(1.0, 28), AURA, 0, 2.15, 0.06));
  g.add(mesh(new THREE.RingGeometry(0.62, 0.74, 28), AURA, 0, 3.45, 0.08));
  g.add(mesh(new THREE.CircleGeometry(0.62, 28), ROSE, 0, 3.45, 0.07));
  // a ring of small flame jewels along the edge
  const pts = shape.getSpacedPoints(26);
  for (let i = 1; i < pts.length - 1; i += 2) g.add(mesh(new THREE.ConeGeometry(0.09, 0.3, 5), AURA, pts[i].x * 1.0, 0.9 + pts[i].y, 0.02));
  g.scale.setScalar(s);
  return g;
}

/**
 * The whole altar platform. Params: spacing between Buddhas, scale (centre) and sideScale, width/depth of the dais.
 * Origin = centre of the dais front edge at floor level; Buddhas face +z.
 */
function buddhaTriad(p: P): Built {
  const sp = p.spacing ?? 5, s = p.scale ?? 1.05, ss = p.sideScale ?? 0.92;
  const W = p.w ?? 15.5, D = p.d ?? 3.8, H = 1.0;
  const g = new THREE.Group();
  // Sumeru dais: white-stone plinth, red waist with gold panels, white top slab, a row of lotus petals on the lip
  g.add(box(W, 0.25, D, M.white, 0, 0.125, -D / 2));
  g.add(box(W - 0.5, 0.5, D - 0.4, M.darkRed, 0, 0.5, -D / 2));
  for (let i = 0; i < 7; i++) g.add(box((W - 1.5) / 7 - 0.35, 0.3, 0.04, GOLD, -W / 2 + 0.75 + (i + 0.5) * ((W - 1.5) / 7), 0.5, -0.2 + 0.02));
  g.add(box(W, 0.25, D, M.white, 0, 0.875, -D / 2));
  const lip = new THREE.SphereGeometry(0.2, 5, 3); lip.scale(1, 0.5, 0.6);
  for (let i = 0; i < 20; i++) { const m = mesh(lip, GOLD, -W / 2 + 0.3 + i * ((W - 0.6) / 19), 1.02, -0.06); m.rotation.x = -0.5; g.add(m); }
  // dark red backdrop with a gold frame so the statues stand out
  const bz = -D - 0.05;
  g.add(box(W + 0.4, 6.2, 0.14, M.darkRed, 0, 3.1, bz));
  g.add(box(W + 0.6, 0.16, 0.2, GOLD, 0, 6.2, bz + 0.02));
  for (const x of [-(W / 2 + 0.25), W / 2 + 0.25]) g.add(box(0.18, 6.2, 0.2, GOLD, x, 3.1, bz + 0.02));
  const kinds = [['amitabha', -sp, ss], ['shakyamuni', 0, s], ['bhaisajya', sp, ss]] as const;
  for (const [kind, x, sc] of kinds) {
    const fig = buddhaFigure(kind); fig.scale.setScalar(sc); fig.position.set(x, H, -D / 2 + 0.15);
    g.add(fig);
    const mn = mandorla(sc); mn.position.set(x, H, -D / 2 - 0.95 * sc); g.add(mn);
  }
  // eternal lamps (lotus oil lamps) at the dais corners
  const lamp = M.interiorLamp;
  for (const x of [-W / 2 + 0.5, W / 2 - 0.5]) {
    g.add(cyl(0.08, 0.14, 1.1, GOLD, x, 1.55, -0.45, 8));
    g.add(cyl(0.26, 0.12, 0.16, GOLD, x, 2.15, -0.45, 10));
    g.add(sph(0.12, lamp, x, 2.3, -0.45, 1, 1.5, 1, 8, 6));
  }
  // kneeling cushions for visitors in front of the offering table
  const cush = M.red;
  for (const x of [-2.4, 0, 2.4]) g.add(cyl(0.5, 0.55, 0.22, cush, x, 0.11, p.cushionZ ?? 3.4, 16));
  g.userData.buddhas = kinds.map(([k]) => k);
  g.name = 'buddhaTriad';
  return { group: g, colliders: [{ x: 0, z: -D / 2, hw: W / 2, hd: D / 2 + 0.1 }] };
}

export const MAINHALL_BUILDERS: Record<string, (p: P) => Built> = { buddhaTriad };
