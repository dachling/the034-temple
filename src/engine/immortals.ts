import * as THREE from 'three';
import { NameTag } from './avatar';
import { GLOSS, MATTE, cloth, fuse, headAt, headGeometry, hairShell, lift, paint, ribbon, spot, weld, type Ring } from './figure';
import { anim, compact } from './legends';
import { beast, type BeastKind } from './mounts';
import { PANTHEON, PANTHEON_STYLE, dress, type PantheonId } from './pantheon';
import { Tex } from './textures';

// Legendary guests of the temple who drift along the paths: the Eight Immortals (八仙) riding clouds, 嫦娥 on hers with
// the jade rabbit, 麻姑 on a deer, 寿星 on a crane and 财神 on his black tiger. Original storybook figures;
// each is told apart by the traditional emblem (暗八仙): gourd and crutch, palm-leaf fan, fish drum, sword, lotus,
// flower basket, flute, and court tablets. One figure is three or four draw calls: body, glossy parts, cloud.

export const GUESTS = ['tieguai', 'zhongli', 'guolao', 'dongbin', 'xiangu', 'caihe', 'xiangzi', 'guojiu', 'change', 'magu', 'shouxing', 'caishen', ...PANTHEON] as const;
export type GuestId = (typeof GUESTS)[number] | 'santa'; // santa hosts the Festive Corner at Christmas
/** the guests who roam the temple (Santa only visits the Festive Corner) */
export type RoamerId = Exclude<GuestId, 'santa'>;

export interface Style {
  robe: number; over: number; belt: number; skin: number; hair: number; cloud: number;
  mount?: 'deer' | 'crane' | 'tiger' | BeastKind; mountTint?: [number, number]; lady?: boolean; bushy?: boolean; seated?: boolean; stout?: number; eyes: 'open' | 'smile'; beard?: [length: number, width: number]; blush?: number;
  /** arm angles: shoulder x, shoulder z (+ = inward), elbow x, elbow inward turn */
  left: [number, number, number, number]; right: [number, number, number, number];
}
const STYLE: Record<GuestId, Style> = {
  ...PANTHEON_STYLE,
  tieguai: { robe: 0x7a5a3c, over: 0x3f3a36, belt: 0xc9a14a, skin: 0xa8744c, hair: 0x2a221e, cloud: 0xf3d9a8, eyes: 'open', beard: [0.2, 0.17], left: [-0.5, -0.1, -0.9, 0.2], right: [-0.55, -0.3, -0.75, 0] },
  zhongli: { robe: 0x3f7a58, over: 0x2c5a42, belt: 0xd8b04a, skin: 0xe0a87c, hair: 0x231c1a, cloud: 0xd6ecd2, seated: true, stout: 1.24, eyes: 'smile', beard: [0.26, 0.15], left: [-0.45, 0.25, -0.7, 0.4], right: [-0.75, -0.15, -1.35, 0.1] },
  guolao: { robe: 0xb98a4e, over: 0x7d5a34, belt: 0xe8dcc0, skin: 0xeab994, hair: 0xf2efe8, cloud: 0xf4ead0, seated: true, eyes: 'smile', beard: [0.42, 0.14], left: [-0.7, 0.2, -1.1, 0.45], right: [-0.6, 0.15, -1.15, 0.3] },
  dongbin: { robe: 0xe9edf2, over: 0x3e6ea8, belt: 0x22456e, skin: 0xf0c9a6, hair: 0x1c1818, cloud: 0xd3e4f6, eyes: 'open', beard: [0.2, 0.06], left: [-0.35, 0.15, -1.2, 0.5], right: [-0.7, -0.05, -1.5, 0.1] },
  xiangu: { robe: 0xf6c3cf, over: 0xd9718c, belt: 0x6fae8a, skin: 0xf7d6bd, hair: 0x201a1c, cloud: 0xfbdbe3, eyes: 'open', blush: 1, left: [-0.4, 0.35, -1.0, 0.5], right: [-0.75, 0.05, -1.35, 0.25] },
  caihe: { robe: 0x6fb0c8, over: 0x3c7d98, belt: 0xf0c24a, skin: 0xf5cfae, hair: 0x2b201c, cloud: 0xd5eff3, eyes: 'open', blush: 1, left: [-0.55, -0.15, -1.0, 0.1], right: [-0.2, -0.35, -0.35, 0] },
  xiangzi: { robe: 0xa98fc8, over: 0x6b4f94, belt: 0xf1d98a, skin: 0xf4cdac, hair: 0x1e1819, cloud: 0xe5daf4, eyes: 'smile', blush: 1, left: [-1.0, 0.1, -1.55, 0.55], right: [-1.0, -0.25, -1.55, 0.25] },
  guojiu: { robe: 0xb23030, over: 0x8a1f24, belt: 0xe8c76a, skin: 0xeebf98, hair: 0x1d1817, cloud: 0xf6d2c4, eyes: 'open', beard: [0.3, 0.09], left: [-0.7, 0.35, -1.2, 0.62], right: [-0.7, 0.35, -1.2, 0.62] },
  change: { robe: 0xf1f3fb, over: 0x9db4dc, belt: 0xd9c27a, skin: 0xf8dcc8, hair: 0x1b181d, cloud: 0xe4ecfb, eyes: 'open', blush: 1, left: [-0.65, 0.4, -1.0, 0.55], right: [-0.65, 0.4, -1.0, 0.55] },
  magu: { robe: 0xf7d9b8, over: 0x5fa48a, belt: 0xd9718c, skin: 0xf6d3b6, hair: 0x231b1a, cloud: 0xffffff, mount: 'deer', seated: true, eyes: 'open', blush: 1, left: [-0.7, 0.35, -1.0, 0.5], right: [-0.7, 0.35, -1.0, 0.5] },
  shouxing: { robe: 0xf0c65a, over: 0xd98a2e, belt: 0xb23a2e, skin: 0xf3c4a0, hair: 0xf6f4ee, cloud: 0xffffff, mount: 'crane', seated: true, stout: 1.08, eyes: 'smile', blush: 1, beard: [0.38, 0.15], left: [-0.7, 0.2, -1.1, 0.4], right: [-0.6, -0.25, -1.0, 0] },
  caishen: { robe: 0xc22f2a, over: 0x9a1f22, belt: 0xe8c25a, skin: 0xeab98e, hair: 0x1a1615, cloud: 0xffffff, mount: 'tiger', seated: true, stout: 1.14, eyes: 'open', beard: [0.3, 0.15], left: [-0.65, 0.3, -1.05, 0.5], right: [-0.65, -0.1, -1.4, 0.1] },
  santa: { robe: 0xc8282c, over: 0xc8282c, belt: 0x1d1a1a, skin: 0xf4c9a8, hair: 0xf8f7f3, cloud: 0xffffff, stout: 1.28, eyes: 'smile', blush: 1, beard: [0.34, 0.19], left: [-0.5, -0.25, -0.9, 0.05], right: [-0.4, -0.55, -2.0, -0.35] },
};

const BODY: Ring[] = [[0.555, 0.085, 0.08], [0.51, 0.125, 0.1], [0.46, 0.21, 0.14], [0.36, 0.226, 0.155], [0.22, 0.208, 0.158], [0.08, 0.21, 0.162], [-0.03, 0.225, 0.172]];
const SKIRT: Ring[] = [[0.03, 0.226, 0.175], [-0.2, 0.262, 0.21], [-0.5, 0.33, 0.29], [-0.7, 0.4, 0.37]];
/** seated: the robe spreads over crossed legs */
const LAP: Ring[] = [[0.06, 0.16, 0.13], [0.03, 0.3, 0.3], [-0.05, 0.44, 0.44], [-0.16, 0.47, 0.46]];
/** riding: the robe falls down both flanks */
const ASTRIDE: Ring[] = [[0.06, 0.16, 0.13], [0.03, 0.25, 0.22], [-0.06, 0.315, 0.28], [-0.34, 0.35, 0.27]];
const CLOUD = lift(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), 0.4);

type Tint = Parameters<typeof paint>[1];
type V3 = [number, number, number];
const tube = (pts: V3[], r: number, seg = 16, sides = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, sides);

function rideCloud(tint: number) {
  const g = anim(new THREE.Group());
  const pale = new THREE.Color(0xffffff), base = new THREE.Color(tint), edge = base.clone().multiplyScalar(0.72);
  // lumpy billows in an oval, thinning into a tail behind (−z)
  const puff = (x: number, y: number, z: number, r: number) => {
    const geo = new THREE.SphereGeometry(r, 12, 8); geo.scale(1.25, 0.62, 1.1); geo.translate(x, y, z);
    paint(geo, (_x, py, _z, c) => { const f = THREE.MathUtils.clamp((py - y) / (r * 0.62) * 0.5 + 0.5, 0, 1); c.copy(edge).lerp(base, Math.min(1, f * 1.8)).lerp(pale, Math.max(0, f - 0.45) * 1.5); });
    const m = new THREE.Mesh(geo, CLOUD); m.castShadow = true; g.add(m);
  };
  puff(0, -0.14, 0.02, 0.5); puff(-0.4, -0.16, 0.12, 0.3); puff(0.4, -0.16, 0.12, 0.3); puff(-0.22, -0.17, 0.42, 0.27); puff(0.24, -0.17, 0.4, 0.27); puff(0, -0.2, 0.56, 0.2);
  puff(-0.36, -0.15, -0.3, 0.32); puff(0.36, -0.15, -0.3, 0.32); puff(0.05, -0.16, -0.55, 0.3); puff(-0.1, -0.15, -0.88, 0.22); puff(0.06, -0.13, -1.16, 0.15); puff(-0.02, -0.11, -1.38, 0.09);
  // ruyi curls at the front and sides
  const curl = (x: number, y: number, z: number, s: number, dir: number, ry: number) => {
    const pts: V3[] = []; for (let i = 0; i <= 22; i++) { const t = i / 22, a = t * Math.PI * 3.1, r = 0.17 * (1 - t * 0.82); pts.push([dir * Math.cos(a) * r * s, Math.sin(a) * r * s, 0]); }
    const geo = tube(pts, 0.024 * s, 26, 5); const m = new THREE.Mesh(paint(geo, base.clone().lerp(new THREE.Color(0xe0b252), 0.45)), CLOUD); m.position.set(x, y, z); m.rotation.y = ry; g.add(m);
  };
  curl(-0.27, -0.12, 0.69, 0.95, 1, -0.35); curl(0.29, -0.12, 0.67, 0.95, -1, 0.35); curl(-0.76, -0.13, 0.12, 0.8, 1, -1.35); curl(0.76, -0.13, 0.12, 0.8, -1, 1.35);
  return g;
}

export interface Mount { g: THREE.Group; seat: number; /** leg pairs that swing in turn, or the two wings */ limbs: THREE.Group[]; wings: boolean }
/** The sacred animals. Each faces +z and moves in two or three merged pieces. */
export function animal(kind: 'deer' | 'crane' | 'tiger', tint?: [number, number]): Mount {
  const g = anim(new THREE.Group()), limbs = [anim(new THREE.Group()), anim(new THREE.Group())];
  const add = (p: THREE.Object3D, geo: THREE.BufferGeometry, t: Tint, x = 0, y = 0, z = 0, mat: THREE.Material = MATTE) => { const m = new THREE.Mesh(paint(geo, t), mat); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
  const ball = (p: THREE.Object3D, r: number, t: Tint, x: number, y: number, z: number, s: V3 = [1, 1, 1], mat: THREE.Material = MATTE) => { const m = add(p, new THREE.SphereGeometry(r, 14, 10), t, x, y, z, mat); m.scale.set(...s); return m; };
  const trunk = (rings: Ring[], t: Tint, y: number) => { const c = cloth(rings, { seg: 18, rows: 14 }); c.rotateX(Math.PI / 2); return add(g, c, t, 0, y, 0); };
  if (kind === 'crane') {
    const white = 0xf8f7f2, ink = 0x24252c, y = 0.0;
    trunk([[0.5, 0.05, 0.05], [0.34, 0.17, 0.15], [0.02, 0.24, 0.19], [-0.34, 0.17, 0.13], [-0.62, 0.04, 0.03]], white, y);
    add(g, tube([[0, 0.02, 0.42], [0, 0.12, 0.62], [0, 0.34, 0.68], [0, 0.52, 0.78], [0, 0.6, 0.9]], 0.05, 22, 8), (_x, py, _z, c) => { c.set(py > 0.1 && py < 0.42 ? ink : white); });
    ball(g, 0.075, white, 0, 0.61, 0.93, [0.85, 0.85, 1.1]); ball(g, 0.05, 0xd23a34, 0, 0.66, 0.92, [0.9, 0.5, 1.1]);
    const bill = add(g, new THREE.ConeGeometry(0.02, 0.24, 7), 0xb7a26a, 0, 0.585, 1.1); bill.rotation.x = Math.PI / 2 + 0.08;
    for (const sx of [-1, 1]) { ball(g, 0.012, 0x15101a, sx * 0.058, 0.625, 0.965, [1, 1, 1], GLOSS); add(g, tube([[sx * 0.06, -0.1, -0.4], [sx * 0.06, -0.14, -0.75], [sx * 0.05, -0.12, -1.12]], 0.016, 10, 5), 0x35353c); }
    for (let i = -2; i <= 2; i++) { const t = ball(g, 0.1, ink, i * 0.055, 0.0, -0.66, [0.4, 0.22, 1.9]); t.rotation.y = i * -0.14; } // dark plumes
    limbs.forEach((w, k) => { // broad wings with dark flight feathers
      const sx = k ? 1 : -1; w.position.set(sx * 0.17, 0.08, 0.08); g.add(w);
      for (let i = 0; i < 11; i++) { const u = i / 10, len = 0.42 + 0.3 * Math.sin(u * 2.4), f = new THREE.SphereGeometry(1, 8, 6); f.scale(0.075, 0.014, len / 2); f.translate(0, 0, -len / 2); f.rotateY(sx * -(0.05 + u * u * 0.95)); add(w, f, (_x, _y, z, c) => { c.set(white).lerp(new THREE.Color(ink), THREE.MathUtils.smoothstep(-z, len * (0.62 - u * 0.3), len * (0.75 - u * 0.25))); }, sx * (0.06 + u * 1.12), 0.04 * Math.sin(u * 3), 0.16 - u * 0.05); }
      add(w, tube([[0, 0, 0.1], [sx * 0.4, 0.05, 0.22], [sx * 0.85, 0.04, 0.16], [sx * 1.22, 0, 0.06]], 0.045, 16, 7), white);
    });
    return { g, seat: 0.3, limbs, wings: true };
  }
  const deer = kind === 'deer', legL = deer ? 0.62 : 0.46, y = legL + (deer ? 0.16 : 0.2);
  const coat = new THREE.Color(deer ? 0xc68d58 : tint?.[0] ?? 0x2a2a31), under = new THREE.Color(deer ? 0xf3e3c8 : tint ? 0xf6ead4 : 0x6d6a6c), stripe = new THREE.Color(tint?.[1] ?? 0xa58a52);
  // fawn with white spots; or black with dull-gold stripes
  const fur: Tint = (x, py, z, c) => {
    c.copy(coat); // in the trunk's own space: py up from its middle
    if (deer) { const s = Math.sin(z * 26 + Math.sin(x * 9)) * Math.sin(py * 34 + z * 7); if (py > 0.0 && s > 0.62) c.set(0xfff6e6); }
    else if (Math.sin(z * 21 + Math.abs(py) * 5 + Math.sin(py * 16) * 0.6) > 0.72 && py > -0.12) c.copy(stripe);
    c.lerp(under, THREE.MathUtils.smoothstep(-py, 0.1, 0.17));
  };
  const w = deer ? 0.185 : 0.23, body = cloth([[0.56, 0.05, 0.06], [0.46, w * 0.85, w * 0.95], [0.2, w, w * 1.02], [-0.18, w * 0.94, w * 0.94], [-0.42, w * 0.98, w * 1.02], [-0.56, 0.05, 0.06]], { seg: 28, rows: 32 }); body.rotateX(Math.PI / 2); add(g, body, fur, 0, y, 0);
  limbs.forEach((l, k) => { l.position.y = y - 0.05; g.add(l); for (const [sx, sz] of k ? [[1, 1], [-1, -1]] : [[-1, 1], [1, -1]]) {
    const r = deer ? 0.05 : 0.088, m = add(l, new THREE.CylinderGeometry(r * 1.45, r * (deer ? 0.6 : 0.9), legL * 0.98, 9, 3), coat, sx * w * 0.62, -legL * 0.46, sz * 0.38); m.rotation.x = sz * 0.03;
    ball(l, deer ? 0.042 : 0.1, deer ? 0x3a2a22 : 0x3a3a42, sx * w * 0.62, -legL * 0.95 + 0.0, sz * 0.38 + (deer ? 0.01 : 0.04), deer ? [0.9, 1, 1.1] : [0.95, 0.6, 1.25]);
  } });
  if (deer) {
    const neck = add(g, new THREE.CylinderGeometry(0.075, 0.13, 0.5, 12, 4), coat, 0, y + 0.27, 0.58); neck.rotation.x = 0.42; ball(g, 0.1, under, 0, y + 0.1, 0.55, [0.9, 1.5, 0.8]);
    const hy = y + 0.53, hz = 0.72; ball(g, 0.11, coat, 0, hy, hz, [0.92, 0.95, 1.15]); ball(g, 0.066, coat, 0, hy - 0.035, hz + 0.13, [0.85, 0.8, 1.35]); ball(g, 0.05, under, 0, hy - 0.07, hz + 0.12, [0.85, 0.6, 1.3]); ball(g, 0.022, 0x2a1c18, 0, hy - 0.02, hz + 0.215, [1.2, 0.8, 0.7], GLOSS);
    for (const sx of [-1, 1]) {
      ball(g, 0.023, 0x1c1210, sx * 0.083, hy + 0.02, hz + 0.06, [0.7, 1.1, 1], GLOSS); ball(g, 0.0065, 0xffffff, sx * 0.095, hy + 0.03, hz + 0.072, [1, 1, 1], GLOSS);
      const ear = ball(g, 0.075, coat, sx * 0.145, hy + 0.075, hz - 0.03, [0.95, 0.42, 0.3]); ear.rotation.z = sx * 0.35;
      const bone = 0xd9c39a; add(g, tube([[sx * 0.045, hy + 0.09, hz - 0.02], [sx * 0.13, hy + 0.24, hz - 0.08], [sx * 0.2, hy + 0.4, hz - 0.05], [sx * 0.17, hy + 0.55, hz + 0.02]], 0.014, 14, 6), bone); add(g, tube([[sx * 0.11, hy + 0.2, hz - 0.07], [sx * 0.09, hy + 0.3, hz + 0.05], [sx * 0.1, hy + 0.36, hz + 0.1]], 0.011, 8, 5), bone); add(g, tube([[sx * 0.195, hy + 0.38, hz - 0.055], [sx * 0.27, hy + 0.47, hz - 0.08], [sx * 0.29, hy + 0.55, hz - 0.06]], 0.01, 8, 5), bone);
    }
    ball(g, 0.055, 0xfff8ea, 0, y + 0.08, -0.6, [0.8, 1.3, 0.7]);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; ball(g, 0.026, [0xf27f9b, 0xffffff, 0xf5b84a][i % 3], Math.cos(a) * 0.125, y + 0.17 + Math.sin(a) * -0.05, 0.56 + Math.sin(a) * 0.12); } // flower garland
  } else {
    const hy = y + 0.2, hz = 0.68; ball(g, 0.2, coat, 0, y + 0.07, 0.48, [1, 0.95, 1.1]);
    ball(g, 0.225, (x, py, _z, c) => { c.copy(Math.abs(x) > 0.1 && Math.sin(py * 60) > 0.55 ? stripe : coat); }, 0, hy, hz, [1.08, 0.95, 0.9]);
    for (const sx of [-1, 1]) {
      ball(g, 0.075, coat, sx * 0.155, hy + 0.18, hz - 0.02, [1, 1, 0.55]); ball(g, 0.045, 0xb98a86, sx * 0.155, hy + 0.18, hz + 0.022, [1, 1, 0.4]);
      ball(g, 0.075, under, sx * 0.05, hy - 0.065, hz + 0.175, [1, 0.8, 0.8]); ball(g, 0.042, 0xf0b63a, sx * 0.098, hy + 0.04, hz + 0.178, [1, 1.05, 0.5], GLOSS); ball(g, 0.022, 0x100c0c, sx * 0.096, hy + 0.04, hz + 0.197, [0.8, 1.2, 0.5], GLOSS); ball(g, 0.008, 0xffffff, sx * 0.086, hy + 0.057, hz + 0.207, [1, 1, 1], GLOSS);
      const br = ball(g, 0.045, stripe, sx * 0.1, hy + 0.105, hz + 0.155, [1.1, 0.35, 0.5]); br.rotation.z = sx * -0.25;
      for (const k of [0, 1]) add(g, tube([[sx * 0.09, hy - 0.06 - k * 0.025, hz + 0.21], [sx * 0.18, hy - 0.05 - k * 0.04, hz + 0.22], [sx * 0.26, hy - 0.06 - k * 0.055, hz + 0.18]], 0.0035, 6, 4), 0xf4efe4);
    }
    ball(g, 0.032, 0xc98380, 0, hy - 0.018, hz + 0.225, [1.2, 0.8, 0.8], GLOSS); ball(g, 0.055, under, 0, hy - 0.125, hz + 0.15, [1.1, 0.6, 0.9]);
    const gold = 0xe0b252; for (const [dy, l] of [[0.155, 0.075], [0.125, 0.06], [0.095, 0.075]]) { const b = add(g, new THREE.BoxGeometry(l, 0.011, 0.012), gold, 0, hy + dy, hz + 0.198 - (dy - 0.09) * 0.55); b.rotation.x = -0.6; } const v = add(g, new THREE.BoxGeometry(0.011, 0.075, 0.012), gold, 0, hy + 0.125, hz + 0.182); v.rotation.x = -0.6; // 王
    add(g, tube([[0, y + 0.08, -0.54], [0, y + 0.0, -0.78], [0.05, y + 0.12, -0.98], [0.08, y + 0.36, -1.02], [0.03, y + 0.5, -0.94]], 0.042, 24, 8), (_x, py, z, c) => { c.copy(Math.sin((py - z) * 34) > 0.6 ? stripe : coat); });
    const collar = add(g, new THREE.TorusGeometry(0.2, 0.024, 7, 24), 0xc23a30, 0, y + 0.11, 0.54); collar.rotation.x = 0.35; ball(g, 0.04, gold, 0, y - 0.09, 0.66, [1, 1, 1], GLOSS);
  }
  // saddle cloth
  add(g, (() => { const c = cloth([[0.24, w * 1.0, w * 1.02], [-0.24, w * 0.98, w * 0.98]], { seg: 20, rows: 3, out: 0.02, gap: Math.PI * 0.42 }); c.rotateX(Math.PI / 2); return c; })(), deer ? 0xd9718c : 0xe0b252, 0, y, 0);
  return { g, seat: y + w * 0.95, limbs, wings: false };
}

export class Immortal extends NameTag {
  speed = 0;
  private body = anim(new THREE.Group());
  private head = anim(new THREE.Group());
  private cloud?: THREE.Group; mount?: Mount; ride?: { kind: string; tint: [number, number] }; private phase = 0;
  private base = 0.7; private seed: number;
  /** built = the figure exists; near = all its moving pieces, far = one coarse still mesh */
  built = false; private near = new THREE.Group(); private far?: THREE.Mesh;

  /** stand: on the ground, without cloud or animal (the Festive Corner). later: wait for build(), when someone comes near */
  constructor(public readonly id: GuestId, private title: string, private stand = false, later = false) {
    super();
    this.seed = GUESTS.indexOf(id as (typeof GUESTS)[number]) * 1.7;
    if (!later) this.build();
  }
  build() {
    const { id, stand } = this; this.built = true;
    const S: Style = stand ? { ...STYLE[id], mount: undefined, seated: false } : STYLE[id];
    const C = (n: number) => new THREE.Color(n), shade = (c: THREE.Color, k: number) => c.clone().multiplyScalar(k);
    const robe = C(S.robe), over = C(S.over), belt = C(S.belt), skin = C(S.skin), hair = C(S.hair);
    const gold = C(0xd9b04e), dark = C(0x1a1312), white = C(0xf6f3ec), jade = C(0x8fc7a4);
    const blush = skin.clone().lerp(C(0xe0604c), 0.45);
    const add = (p: THREE.Object3D, geo: THREE.BufferGeometry, tint: Tint | null, at: V3 = [0, 0, 0], mat: THREE.Material = MATTE) => {
      if (tint !== null) paint(geo, tint);
      const m = new THREE.Mesh(geo, mat); m.position.set(...at); m.castShadow = true; p.add(m); return m;
    };
    const ball = (p: THREE.Object3D, r: number, tint: Tint, at: V3, s: V3 = [1, 1, 1], mat: THREE.Material = MATTE, seg = 12) => { const m = add(p, new THREE.SphereGeometry(r, seg, Math.max(5, seg - 4)), tint, at, mat); m.scale.set(...s); return m; };
    const rod = (p: THREE.Object3D, a: V3, b: V3, r: number, tint: Tint, mat: THREE.Material = MATTE, r2 = r) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = add(p, new THREE.CylinderGeometry(r2, r, A.distanceTo(B), 8), tint, [0, 0, 0], mat);
      m.position.copy(A).lerp(B, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return m;
    };

    // ---- robe, sash and open over-gown
    const k = S.stout ?? 1, wide = (r: Ring[]): Ring[] => r.map(([y, a, b]) => [y, y < 0.48 ? a * k : a, y < 0.48 ? b * k : b]);
    const BD = wide(BODY), SK = S.mount ? ASTRIDE : S.seated ? wide(LAP) : id === 'santa' ? wide([[0.03, 0.226, 0.175], [-0.14, 0.25, 0.2], [-0.32, 0.275, 0.225]]) : SKIRT;
    this.mount = S.mount && (S.mount === 'deer' || S.mount === 'crane' || S.mount === 'tiger' ? animal(S.mount, S.mountTint) : beast(S.mount, ...(S.mountTint ?? [0xffffff, 0xd9b04e])));
    if (S.mount) this.ride = { kind: S.mount, tint: S.mountTint ?? [0xe0a050, 0x2a1c14] };
    this.base = this.mount ? this.mount.seat + 0.04 : S.seated ? 0.16 : 0.7;
    const chest = (x: number, y: number, out: number, p: THREE.Vector3) => {
      let i = 1; while (i < BD.length - 1 && y < BD[i][0]) i++;
      const a = BD[i - 1], b = BD[i], f = THREE.MathUtils.smoothstep((a[0] - y) / (a[0] - b[0]), 0, 1), rx = a[1] + (b[1] - a[1]) * f, rz = a[2] + (b[2] - a[2]) * f;
      const q = THREE.MathUtils.clamp(x / rx, -0.99, 0.99); return p.set(x + out * q, y, Math.sqrt(1 - q * q) * rz + out);
    };
    const bare = id === 'zhongli'; // the open-robed one with the round belly
    add(this.body, cloth(BD, { seg: 24, rows: 12 }), bare ? skin : robe);
    if (bare) { add(this.body, cloth(BD, { seg: 24, rows: 9, out: 0.016, gap: 0.55 }), robe); ball(this.body, 0.012, shade(blush, 0.6), [0, 0.14, 0.205]); }
    add(this.body, cloth(SK, { seg: 30, rows: 8, fold: S.seated ? 0.02 : 0.026 }), (_x, y, _z, c) => { c.copy(robe).multiplyScalar(1 + Math.min(0, y) * 0.3); });
    add(this.body, cloth(SK, { seg: 28, rows: 7, out: 0.024, gap: S.seated ? 0.95 : 0.5, fold: 0.026 }), over);
    add(this.body, cloth(BD, { seg: 24, rows: 8, out: 0.028, gap: bare ? 0.8 : 0.7, top: () => 0.5 }), over);
    if (!bare) {
      add(this.body, ribbon(chest, [[-0.1, 0.55], [-0.06, 0.47], [0, 0.38]], () => 0.045, 0.02), white);
      add(this.body, ribbon(chest, [[0.1, 0.55], [0.06, 0.47], [0, 0.375], [-0.09, 0.25]], () => 0.045, 0.024), white);
      add(this.body, ribbon(chest, [[0.075, 0.55], [0.036, 0.46], [-0.024, 0.36], [-0.1, 0.25]], () => 0.01, 0.029), belt);
    }
    add(this.body, cloth([[0.13, 0.213 * k, 0.166 * k], [0.05, 0.217 * k, 0.17 * k]], { seg: 24, rows: 1, out: 0.034 }), belt);
    if (id === 'santa') { // white fur, black boots and a gold buckle
      add(this.body, cloth([[-0.27, 0.352, 0.29], [-0.35, 0.358, 0.295]], { seg: 28, rows: 1, out: 0.03 }), white); add(this.body, ribbon(chest, [[0, 0.5], [0, 0.3], [0, 0.12]], () => 0.07, 0.034), white);
      for (const sx of [-1, 1]) { rod(this.body, [sx * 0.13, -0.62, 0.01], [sx * 0.13, -0.3, 0], 0.1, dark, GLOSS); ball(this.body, 0.115, dark, [sx * 0.135, -0.63, 0.07], [0.95, 0.6, 1.5], GLOSS); }
      add(this.body, new THREE.BoxGeometry(0.13, 0.11, 0.02), gold, [0, 0.09, 0.262], GLOSS); add(this.body, new THREE.BoxGeometry(0.075, 0.055, 0.022), belt, [0, 0.09, 0.264]);
    } else if (!S.seated) { // sash ends trail down the front
      add(this.body, tube([[0.02, 0.08, 0.21], [0.05, -0.1, 0.26], [0.035, -0.28, 0.3], [0.07, -0.44, 0.35]], 0.016, 12, 5), belt); add(this.body, tube([[-0.01, 0.08, 0.21], [-0.03, -0.08, 0.255], [-0.06, -0.22, 0.29], [-0.04, -0.34, 0.33]], 0.016, 12, 5), belt);
      ball(this.body, 0.032, belt, [0.005, 0.09, 0.212], [1.3, 0.9, 0.7]);
    }

    // ---- wide sleeves and hands, set in the pose that holds the emblem
    const hands: THREE.Group[] = [];
    ([[S.left, -1], [S.right, 1]] as const).forEach(([[sx, sz, ex, ez], side]) => {
      const sh = new THREE.Group(), el = new THREE.Group(), hand = new THREE.Group();
      sh.position.set(side * 0.2 * (1 + (k - 1) * 0.8), 0.43, 0); sh.rotation.set(sx, 0, -side * sz); this.body.add(sh);
      ball(sh, 0.09, over, [0, -0.01, 0]); add(sh, cloth([[0, 0.088, 0.088], [-0.22, 0.088, 0.088]], { seg: 12, rows: 2 }), over);
      el.position.y = -0.21; el.rotation.set(ex, 0, -side * ez); sh.add(el);
      ball(el, 0.086, over, [0, 0, 0]);
      add(el, cloth([[0, 0.085, 0.085], [-0.1, 0.1, 0.115], [-0.18, 0.12, 0.17]], { seg: 14, rows: 4 }), over); add(el, cloth([[-0.165, 0.122, 0.168], [-0.185, 0.125, 0.176]], { seg: 14, rows: 1 }), belt);
      add(el, cloth([[-0.05, 0.05, 0.05], [-0.19, 0.055, 0.06]], { seg: 10, rows: 1 }), white);
      ball(el, 0.044, skin, [0, -0.215, 0.004], [0.6, 1.4, 0.95]); ball(el, 0.015, skin, [0, -0.21, 0.045], [0.9, 2, 0.95], MATTE, 7);
      hand.position.y = -0.225; el.add(hand); hands.push(hand);
    });
    // props are built in the body's own space at the hand, so they can be placed upright
    this.body.updateMatrixWorld(true);
    const held = hands.map((h) => { const g = new THREE.Group(); g.position.copy(this.body.worldToLocal(h.getWorldPosition(new THREE.Vector3()))); this.body.add(g); return g; });
    const [L, R] = held; // left and right hand

    // ---- head
    this.head.position.y = 0.53; this.body.add(this.head);
    const face = new THREE.Group(); face.position.y = 0.262; face.scale.setScalar(0.9); this.head.add(face);
    add(this.head, cloth([[0.1, 0.075, 0.075], [-0.02, 0.082, 0.078]], { seg: 12, rows: 1 }), shade(skin, 0.93));
    add(face, headGeometry(skin, bare || id === 'shouxing' ? skin : hair, blush, 36, 24), null);
    if (!bare && id !== 'shouxing') add(face, hairShell(0.03), hair);
    for (const sx of [-1, 1]) {
      const ear = ball(face, 0.066, skin, [sx * 0.258, -0.02, -0.01], [0.42, bare || id === 'guolao' ? 1.3 : 1, 0.72]); ear.rotation.y = sx * -0.35;
      const e = sx * 0.355, y = 0.03;
      const lady = S.lady || id === 'xiangu' || id === 'change' || id === 'magu';
      if (S.eyes === 'smile') add(face, ribbon(headAt, [[e - sx * 0.14, y - 0.02], [e, y + 0.06], [e + sx * 0.15, y - 0.02]], (t) => 0.03 * (0.5 + 0.5 * Math.sin(Math.PI * t)), 0.006), dark);
      else {
        add(face, spot(headAt, e, y, 0.158, 0.1, 0.003, 0.5, 16), white, [0, 0, 0], GLOSS); add(face, spot(headAt, e, y + 0.002, 0.09, 0.094, 0.0055), 0x35200f, [0, 0, 0], GLOSS);
        add(face, spot(headAt, e, y + 0.002, 0.046, 0.05, 0.0075), 0x0c0807, [0, 0, 0], GLOSS); add(face, spot(headAt, e + 0.03, y + 0.04, 0.022, 0.023, 0.0095, 0, 8), 0xffffff, [0, 0, 0], GLOSS);
        add(face, ribbon(headAt, [[e - sx * 0.158, y - 0.004], [e - sx * 0.09, y + 0.076], [e, y + 0.102], [e + sx * 0.095, y + 0.08], [e + sx * (lady ? 0.2 : 0.168), y + (lady ? 0.03 : 0.004)]], () => 0.021, 0.009), dark);
      }
      const bushy = S.bushy || id === 'tieguai' || id === 'zhongli' || id === 'guolao' || id === 'shouxing' || id === 'caishen' || id === 'santa';
      add(face, ribbon(headAt, [[e - sx * 0.16, bushy ? 0.2 : 0.23], [e, 0.265], [e + sx * 0.2, bushy ? 0.2 : 0.23]], (t) => (bushy ? 0.085 : lady ? 0.028 : 0.045) * Math.sin(Math.PI * (0.18 + t * 0.74)), bushy ? 0.012 : 0.003), hair.clone().lerp(skin, 0.12));
      if (S.blush) add(face, spot(headAt, sx * 0.6, -0.27, 0.12, 0.08, 0.002), skin.clone().lerp(C(0xf08a86), 0.55));
      if (S.beard) add(face, ribbon(headAt, [[sx * 0.02, -0.345], [sx * 0.14, -0.375], [sx * 0.29, -0.52], [sx * 0.34, -0.72]], (t) => 0.085 * (1 - t * 0.75), 0.012), hair); // moustache
    }
    const lip = blush.clone().lerp(C(0xb8433f), S.blush && !S.beard ? 0.8 : 0.5);
    add(face, ribbon(headAt, [[-0.16, -0.44], [0, -0.5], [0.16, -0.44]], (t) => 0.075 * Math.sin(Math.PI * (0.06 + t * 0.88)), 0.003), lip);
    if (S.beard) {
      const [len, w] = S.beard;
      const strand = (x0: number, x1: number, l: number, z: number) => { // tapering lock from the chin
        const g = new THREE.CylinderGeometry(w * 0.62, 0.006, l, 12, 6); g.scale(1, 1, 0.5); g.translate(0, -l / 2, 0);
        const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = -p.getY(i) / l; p.setX(i, p.getX(i) + Math.sin(t * 5) * 0.012); p.setZ(i, p.getZ(i) + Math.sin(t * Math.PI * 0.8) * 0.05); }
        g.computeVertexNormals(); const m = add(face, g, (_x, y, _z, c) => { c.copy(hair).multiplyScalar(1 + (y / l) * 0.18); }, [x0, -0.17, z]); m.rotation.z = x1;
      };
      strand(0, 0, len + 0.08, 0.19); strand(-w * 0.55, -0.16, len * 0.8, 0.175); strand(w * 0.55, 0.16, len * 0.8, 0.175);
      if (S.bushy || id === 'tieguai' || bare || id === 'guolao' || id === 'shouxing' || id === 'caishen' || id === 'santa') for (const sx of [-1, 1]) add(face, ribbon(headAt, [[sx * 1.18, 0.0], [sx * 1.0, -0.4], [sx * 0.62, -0.78], [sx * 0.2, -0.95]], () => 0.24, 0.014), hair); // full jaw
    }

    // ---- hair, hats and emblems
    if (id === 'tieguai') {
      for (let i = 0; i < 15; i++) { const a = -2.4 + (i / 14) * 4.8 + Math.PI; const m = add(face, new THREE.ConeGeometry(0.055, 0.24, 6), hair, [Math.sin(a) * 0.235, -0.06 - (i % 3) * 0.03, Math.cos(a) * 0.24]); m.rotation.set(Math.PI + Math.cos(a) * -0.25, 0, Math.sin(a) * 0.35); }
      const band = add(face, new THREE.TorusGeometry(0.262, 0.014, 6, 30), gold, [0, 0.13, 0], GLOSS); band.rotation.x = Math.PI / 2 - 0.1;
      rod(R, [0.05, -0.62, 0.02], [0.02, 0.34, 0], 0.02, 0x4a3424, MATTE, 0.024); rod(R, [-0.1, 0.35, 0], [0.13, 0.33, 0], 0.024, 0x4a3424); // iron crutch
      this.gourd(ball, rod, L, 0xc88a3a);
    } else if (id === 'zhongli') {
      for (const sx of [-1, 1]) { ball(face, 0.085, hair, [sx * 0.15, 0.25, -0.03]); const r = add(face, new THREE.TorusGeometry(0.052, 0.014, 5, 12), 0xc8443a, [sx * 0.125, 0.205, -0.025]); r.rotation.set(Math.PI / 2, sx * 0.5, 0); }
      const fan = new THREE.Group(); fan.rotation.set(-0.25, -0.35, -0.25); R.add(fan); // palm-leaf fan
      rod(fan, [0, -0.1, 0], [0, 0.14, 0], 0.012, 0x8a6236);
      const leaf = new THREE.CircleGeometry(0.2, 26); { const p = leaf.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x * 1.12, y * (y > 0 ? 1.15 : 0.85), Math.cos(Math.atan2(x, y + 0.2) * 16) * 0.008 * Math.hypot(x, y + 0.2) * 4); } leaf.computeVertexNormals(); }
      add(fan, leaf, (x, y, _z, c) => { c.set(0xdcc07c).multiplyScalar(0.86 + 0.14 * Math.cos(Math.atan2(x, y + 0.2) * 22)); }, [0, 0.29, 0]);
      const rim = add(fan, new THREE.TorusGeometry(0.2, 0.008, 5, 30), 0x9a5a34, [0, 0.292, 0]); rim.scale.set(1.12, 1.02, 1);
    } else if (id === 'guolao') {
      ball(face, 0.2, 0x5b4630, [0, 0.19, -0.02], [1.32, 0.78, 1.36]); add(face, cloth([[0.2, 0.225, 0.225], [0.13, 0.262, 0.265]], { seg: 22, rows: 1, out: 0.012 }), 0x46351f); ball(face, 0.026, jade, [0, 0.165, 0.278], [1, 1, 0.5], GLOSS);
      const d = new THREE.Group(); d.position.set(0.02, 0.02, 0.06); d.rotation.z = -0.62; L.add(d); // fish drum: a bamboo tube with two clappers
      rod(d, [0, -0.2, 0], [0, 0.34, 0], 0.05, 0xc9a45c); for (const y of [-0.19, -0.02, 0.15, 0.33]) rod(d, [0, y, 0], [0, y + 0.018, 0], 0.056, 0x8e6a34); rod(d, [0, 0.34, 0], [0, 0.352, 0], 0.052, 0xf0e2c4);
      rod(R, [-0.02, -0.12, 0.02], [0.02, 0.3, 0.05], 0.009, 0x7a5228); rod(R, [0.01, -0.12, 0.03], [0.09, 0.29, 0.06], 0.009, 0x7a5228);
    } else if (id === 'dongbin') {
      ball(face, 0.16, over, [0, 0.235, -0.02], [1.25, 0.7, 1.2]); const flap = add(face, new THREE.BoxGeometry(0.3, 0.018, 0.27, 6, 1, 4), over, [0, 0.33, -0.02]); flap.rotation.x = -0.22; add(face, cloth([[0.205, 0.225, 0.225], [0.14, 0.255, 0.258]], { seg: 22, rows: 1, out: 0.034 }), belt); ball(face, 0.024, jade, [0, 0.175, 0.29], [1, 1.2, 0.5], GLOSS); // 纯阳巾
      for (const sx of [-1, 1]) add(face, tube([[sx * 0.09, 0.2, -0.24], [sx * 0.13, 0.02, -0.32], [sx * 0.11, -0.2, -0.33], [sx * 0.16, -0.38, -0.38]], 0.017, 12, 5), belt);
      const s = new THREE.Group(); s.position.set(0.02, 0.24, -0.25); s.rotation.z = -0.62; this.body.add(s); // the sword on his back
      rod(s, [0, -0.44, 0], [0, 0.3, 0], 0.03, 0x25364a); rod(s, [0, 0.29, 0], [0, 0.32, 0], 0.036, gold, GLOSS); add(s, new THREE.BoxGeometry(0.15, 0.03, 0.05), gold, [0, 0.335, 0], GLOSS); rod(s, [0, 0.34, 0], [0, 0.5, 0], 0.019, 0x7a2c22); ball(s, 0.032, gold, [0, 0.515, 0], [1, 1, 1], GLOSS); add(s, tube([[0, 0.52, 0], [0.06, 0.48, -0.02], [0.09, 0.36, -0.03], [0.08, 0.24, -0.03]], 0.012, 10, 5), 0xc23a30);
      rod(R, [0, -0.1, 0.02], [-0.02, 0.2, -0.0], 0.011, 0x5a3420); for (let i = 0; i < 7; i++) add(R, tube([[-0.02, 0.2, 0], [0.05 + i * 0.006, 0.25, 0.02 * (i - 3)], [0.13 + (i % 3) * 0.015, 0.12, 0.022 * (i - 3)], [0.14 + (i % 2) * 0.03, -0.08 - (i % 3) * 0.03, 0.02 * (i - 3)]], 0.011, 10, 4), white); // horsetail whisk
    } else if (id === 'xiangu') {
      ball(face, 0.11, hair, [0, 0.33, -0.05], [1.1, 1.05, 1]); for (const sx of [-1, 1]) { const o = add(face, new THREE.TorusGeometry(0.085, 0.03, 7, 18), hair, [sx * 0.14, 0.32, -0.05]); o.rotation.y = sx * 0.4; add(face, tube([[sx * 0.24, 0.08, 0.05], [sx * 0.262, -0.1, 0.05], [sx * 0.25, -0.27, 0.07]], 0.021, 10, 6), hair); }
      for (const [x, y, z, r, c] of [[0, 0.285, 0.15, 0.036, 0xf27f9b], [-0.09, 0.265, 0.155, 0.024, 0xffffff], [0.09, 0.265, 0.155, 0.024, 0xffffff]] as const) for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ball(face, r * 0.6, c, [x + Math.cos(a) * r, y + Math.sin(a) * r, z], [1, 1, 0.6], MATTE, 7); }
      rod(face, [-0.3, 0.36, -0.05], [0.3, 0.3, -0.05], 0.007, gold, GLOSS); ball(face, 0.02, 0xf4f0e6, [0.3, 0.3, -0.05], [1, 1, 1], GLOSS, 8); ball(face, 0.02, 0xf4f0e6, [-0.3, 0.36, -0.05], [1, 1, 1], GLOSS, 8);
      add(R, tube([[0.02, -0.34, -0.04], [0, -0.05, 0.01], [0.03, 0.2, 0.02], [0.0, 0.4, 0.05]], 0.011, 16, 6), 0x5b9a5e); this.lotus(add, R, [0, 0.42, 0.05]); // lotus on a long stem
      const pad = add(R, new THREE.SphereGeometry(0.12, 16, 5, 0, Math.PI * 2, 0, 1.0), 0x4f9460, [0.11, 0.12, 0.03]); pad.scale.y = -0.5;
      add(this.body, tube([[-0.5, -0.12, -0.12], [-0.4, 0.2, -0.2], [-0.2, 0.44, -0.2], [0, 0.5, -0.2], [0.2, 0.44, -0.2], [0.42, 0.18, -0.22], [0.56, -0.2, -0.1]], 0.02, 30, 5), jade); // floating scarf
    } else if (id === 'caihe') {
      for (const sx of [-1, 1]) { ball(face, 0.088, hair, [sx * 0.19, 0.24, -0.02]); const r = add(face, new THREE.TorusGeometry(0.055, 0.015, 5, 12), 0xf0c24a, [sx * 0.16, 0.2, -0.015]); r.rotation.set(Math.PI / 2, sx * 0.6, 0); }
      const b = new THREE.Group(); b.position.set(0, -0.2, 0.07); L.add(b); // flower basket
      add(b, cloth([[0.05, 0.13, 0.13], [-0.06, 0.12, 0.12], [-0.12, 0.08, 0.08]], { seg: 18, rows: 4 }), (x, y, z, c) => { c.set(0xb9853f).multiplyScalar(((Math.floor((Math.atan2(x, z) + 4) * 5.7) + Math.floor((y + 1) * 34)) & 1) ? 1.12 : 0.8); }); ball(b, 0.12, 0x5c8a4a, [0, 0.03, 0], [1, 0.45, 1]);
      const h = add(b, new THREE.TorusGeometry(0.125, 0.011, 6, 20, Math.PI), 0x9a6a30, [0, 0.05, 0]); h.scale.y = 1.35;
      const pet = [0xf2738c, 0xffd35c, 0xffffff, 0xf59a4a, 0xc78be0, 0xf2738c, 0xffd35c]; pet.forEach((c, i) => { const a = (i / 6) * Math.PI * 2, r = i === 6 ? 0 : 0.082, x = Math.cos(a) * r, z = Math.sin(a) * r; for (let j = 0; j < 5; j++) { const q = (j / 5) * Math.PI * 2; ball(b, 0.02, c, [x + Math.cos(q) * 0.027, 0.09 + (i === 6 ? 0.025 : 0), z + Math.sin(q) * 0.027], [1, 0.7, 1], MATTE, 6); } ball(b, 0.015, 0xffe08a, [x, 0.103 + (i === 6 ? 0.025 : 0), z], [1, 1, 1], MATTE, 6); });
      ball(this.body, 0.06, skin, [0.13, -0.68, 0.4], [0.8, 0.55, 1.5]); // one bare foot
    } else if (id === 'xiangzi') {
      ball(face, 0.09, hair, [0, 0.33, -0.03], [1, 1.1, 1]); const r = add(face, new THREE.TorusGeometry(0.062, 0.016, 6, 16), gold, [0, 0.285, -0.03], GLOSS); r.rotation.x = Math.PI / 2; rod(face, [-0.14, 0.34, -0.03], [0.14, 0.34, -0.03], 0.008, jade, GLOSS);
      for (const sx of [-1, 1]) add(face, tube([[sx * 0.235, 0.06, -0.06], [sx * 0.262, -0.15, -0.05], [sx * 0.22, -0.36, 0.02]], 0.026, 10, 6), hair);
      // jade flute, held across to the right of the mouth
      const y = 0.53 + 0.262 - 0.13; rod(this.body, [-0.17, y + 0.012, 0.28], [0.46, y - 0.05, 0.2], 0.015, 0x6fb08a, GLOSS); for (let i = 0; i < 6; i++) ball(this.body, 0.006, dark, [0.1 + i * 0.05, y - 0.0 - i * 0.005, 0.262 - i * 0.0055], [1, 1, 1], MATTE, 5);
      add(this.body, tube([[0.45, y - 0.05, 0.2], [0.47, y - 0.13, 0.2], [0.455, y - 0.24, 0.2]], 0.012, 8, 5), 0xc8443a);
    } else if (id === 'change') {
      // high looped moon hair, silver hairpins, the jade rabbit in her arms and a full moon behind her
      ball(face, 0.1, hair, [0, 0.31, -0.04], [1.1, 0.9, 1]); for (const sx of [-1, 1]) { const o = add(face, new THREE.TorusGeometry(0.1, 0.027, 7, 20), hair, [sx * 0.085, 0.43, -0.05]); o.scale.set(0.72, 1.25, 1); o.rotation.z = sx * -0.3; add(face, tube([[sx * 0.24, 0.08, 0.04], [sx * 0.265, -0.12, 0.04], [sx * 0.25, -0.36, 0.07], [sx * 0.27, -0.55, 0.12]], 0.021, 12, 6), hair); }
      const silver = 0xdfe6f2; add(face, new THREE.TorusGeometry(0.05, 0.009, 6, 18, Math.PI * 1.35), 0xf6e6a8, [0, 0.29, 0.14], GLOSS).rotation.z = Math.PI * 0.83; for (const sx of [-1, 1]) { rod(face, [sx * 0.1, 0.27, 0.08], [sx * 0.27, 0.31, 0.06], 0.006, silver, GLOSS); for (let i = 0; i < 3; i++) ball(face, 0.011, silver, [sx * 0.27, 0.28 - i * 0.032, 0.06], [1, 1, 1], GLOSS, 7); }
      const moon = add(this.body, new THREE.CircleGeometry(0.56, 40), (x, y, _z, c) => { c.set(0xffefb8).lerp(new THREE.Color(0xe6c878), 0.35 + 0.35 * Math.sin(x * 9 + 1) * Math.sin(y * 8)); }, [0, 0.74, -0.34], CLOUD); moon.castShadow = false; const ring = add(this.body, new THREE.TorusGeometry(0.565, 0.012, 6, 44), gold, [0, 0.74, -0.34], GLOSS); ring.castShadow = false;
      const r: V3 = [0, (L.position.y + R.position.y) / 2 + 0.06, Math.max(L.position.z, R.position.z) + 0.03]; ball(this.body, 0.095, white, r, [1.15, 0.95, 1]); ball(this.body, 0.07, white, [r[0] + 0.05, r[1] + 0.105, r[2] + 0.035]);
      for (const sx of [-1, 1]) { const e = ball(this.body, 0.052, white, [r[0] + 0.05 + sx * 0.026, r[1] + 0.2, r[2] + 0.015], [0.36, 1.3, 0.28]); e.rotation.z = sx * -0.14; const q = ball(this.body, 0.036, 0xf4b8c0, [r[0] + 0.05 + sx * 0.026, r[1] + 0.2, r[2] + 0.027], [0.3, 1.3, 0.2]); q.rotation.z = sx * -0.14; ball(this.body, 0.0105, 0xb02a3c, [r[0] + 0.05 + sx * 0.03, r[1] + 0.115, r[2] + 0.099], [1, 1.1, 0.7], GLOSS, 7); } ball(this.body, 0.0075, 0xf08a98, [r[0] + 0.05, r[1] + 0.094, r[2] + 0.106], [1.2, 0.8, 0.8], MATTE, 6);
      add(this.body, tube([[-0.62, -0.1, -0.2], [-0.5, 0.25, -0.28], [-0.24, 0.44, -0.21], [0, 0.49, -0.2], [0.24, 0.44, -0.21], [0.52, 0.22, -0.3], [0.68, -0.16, -0.18]], 0.022, 30, 5), 0xc7d6f2);
    } else if (id === 'magu') {
      for (const sx of [-1, 1]) { ball(face, 0.09, hair, [sx * 0.12, 0.29, -0.04], [1, 1.15, 1]); ball(face, 0.022, 0xf27f9b, [sx * 0.17, 0.22, 0.09]); add(face, tube([[sx * 0.24, 0.06, 0.02], [sx * 0.262, -0.14, 0.03], [sx * 0.24, -0.34, 0.07]], 0.021, 10, 6), hair); }
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ball(face, 0.026, 0xf7a8b8, [Math.cos(a) * 0.036, 0.275 + Math.sin(a) * 0.036, 0.13], [1, 1, 0.6], MATTE, 7); } ball(face, 0.016, 0xffe08a, [0, 0.275, 0.145], [1, 1, 1], MATTE, 7);
      const y = (L.position.y + R.position.y) / 2, z = Math.max(L.position.z, R.position.z) + 0.03; add(this.body, new THREE.CylinderGeometry(0.17, 0.13, 0.03, 24), jade, [0, y + 0.035, z], GLOSS); // peaches of longevity on a jade dish
      for (const [x, dy, dz] of [[-0.075, 0.105, 0.02], [0.075, 0.105, 0.02], [0, 0.105, -0.06], [0, 0.205, 0]]) { const p = add(this.body, new THREE.SphereGeometry(0.068, 14, 10), (_x, py, _z, c) => { c.set(0xf9dc9c).lerp(new THREE.Color(0xef6f7f), THREE.MathUtils.clamp(0.5 + py * 9, 0, 1)); }, [x, y + dy, z + dz]); add(this.body, new THREE.ConeGeometry(0.026, 0.05, 8), 0xef6f7f, [x, y + dy + 0.075, z + dz]); p.scale.y = 1.05; const lf = ball(this.body, 0.045, 0x5d9b57, [x + 0.05, y + dy - 0.035, z + dz + 0.035], [1, 0.25, 0.5], MATTE, 8); lf.rotation.z = 0.4; }
    } else if (id === 'shouxing') {
      ball(face, 0.243, skin, [0, 0.13, 0.004], [1, 1.36, 1], MATTE, 24); for (const y of [0.2, 0.245]) add(face, tube([[-0.07, y, 0.236 - (y - 0.2) * 0.35], [0, y + 0.012, 0.246 - (y - 0.2) * 0.35], [0.07, y, 0.236 - (y - 0.2) * 0.35]], 0.0045, 10, 4), shade(blush, 0.8)); // the great domed brow
      for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) ball(face, 0.055, hair, [sx * (0.236 - i * 0.012), 0.04 - i * 0.05, -0.08 - i * 0.03], [0.6, 1, 1]);
      rod(R, [0.03, -0.62, 0.02], [0, 0.42, 0], 0.017, 0x7a4e2a); add(R, tube([[0, 0.42, 0], [0.01, 0.56, 0.0], [0.09, 0.6, 0.0], [0.12, 0.52, 0.0], [0.07, 0.49, 0]], 0.02, 18, 7), 0x7a4e2a); rod(R, [0.09, 0.5, 0], [0.1, 0.4, 0], 0.005, 0xb23a2e); ball(R, 0.045, 0xc88a3a, [0.1, 0.3, 0], [1, 0.95, 1], GLOSS); ball(R, 0.03, 0xc88a3a, [0.1, 0.365, 0], [1, 1, 1], GLOSS); // dragon-head staff with a gourd
      add(L, new THREE.SphereGeometry(0.095, 16, 12), (_x, py, _z, c) => { c.set(0xf9dc9c).lerp(new THREE.Color(0xef6f7f), THREE.MathUtils.clamp(0.5 + py * 7, 0, 1)); }, [0.02, 0.09, 0.05]); add(L, new THREE.ConeGeometry(0.036, 0.07, 9), 0xef6f7f, [0.02, 0.195, 0.05]); for (const sx of [-1, 1]) { const lf = ball(L, 0.06, 0x5d9b57, [0.02 + sx * 0.07, 0.03, 0.08], [1, 0.25, 0.5], MATTE, 8); lf.rotation.z = sx * 0.5; }
    } else if (id === 'santa') {
      const red = 0xc8282c; add(face, cloth([[0.17, 0.262, 0.265], [0.075, 0.282, 0.287]], { seg: 26, rows: 2, out: 0.03 }), white); ball(face, 0.21, red, [0, 0.17, -0.02], [1.3, 0.85, 1.3]);
      const hat = new THREE.ConeGeometry(0.235, 0.56, 20, 8), p = hat.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + 0.28) / 0.56; p.setX(i, p.getX(i) + t * t * 0.27); p.setY(i, p.getY(i) - t * t * t * 0.16); } hat.computeVertexNormals(); add(face, hat, red, [0, 0.5, -0.03]); ball(face, 0.075, white, [0.29, 0.6, -0.03]);
      const bag = ball(L, 0.17, 0x7a5230, [-0.08, -0.2, 0.05], [1, 1.15, 0.9]); bag.rotation.z = 0.15; ball(L, 0.055, 0x7a5230, [-0.05, 0.02, 0.05]); rod(L, [-0.055, -0.03, 0.05], [-0.05, -0.005, 0.05], 0.045, gold); // sack of presents; the other hand waves
    } else if (id === 'caishen') {
      const red = 0xb0262a; ball(face, 0.21, red, [0, 0.17, -0.02], [1.36, 0.94, 1.36]); ball(face, 0.14, red, [0, 0.36, -0.06], [1.15, 0.9, 0.95]); const rim = add(face, new THREE.TorusGeometry(0.262, 0.018, 7, 32), gold, [0, 0.12, -0.015], GLOSS); rim.rotation.x = Math.PI / 2 - 0.12; ball(face, 0.04, jade, [0, 0.21, 0.26], [1, 1.2, 0.5], GLOSS); ball(face, 0.03, gold, [0, 0.47, -0.06], [1, 1, 1], GLOSS);
      for (const sx of [-1, 1]) { const w = ball(face, 0.1, gold, [sx * 0.37, 0.21, -0.12], [1.25, 0.5, 0.14], GLOSS); w.rotation.z = sx * 0.35; rod(face, [sx * 0.2, 0.17, -0.12], [sx * 0.3, 0.19, -0.12], 0.012, gold, GLOSS); }
      add(this.body, cloth([[0.52, 0.15, 0.12], [0.44, 0.26, 0.19]], { seg: 24, rows: 2, out: 0.03 }), gold); ball(this.body, 0.075, gold, [0, 0.27, 0.205], [1, 1, 0.25], GLOSS); ball(this.body, 0.045, red, [0, 0.27, 0.216], [1, 1, 0.25]);
      const ingot = add(L, new THREE.SphereGeometry(0.085, 18, 12), 0xf0c040, [0.04, 0.09, 0.05], GLOSS); ingot.scale.set(1.0, 0.85, 0.85); const boat = new THREE.SphereGeometry(0.15, 22, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); { const p = boat.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) * 0.6 + (x / 0.15) ** 2 * 0.075); p.setZ(i, p.getZ(i) * 0.62); } boat.computeVertexNormals(); } add(L, boat, 0xe0a92c, [0.04, 0.085, 0.05], GLOSS); // gold ingot (元宝)
      add(R, tube([[0.02, -0.16, 0.02], [0, 0.04, 0.05], [0.0, 0.22, 0.03], [0.0, 0.34, 0.07]], 0.018, 18, 7), jade, [0, 0, 0], GLOSS); ball(R, 0.075, jade, [0, 0.37, 0.1], [1.2, 0.8, 0.4], GLOSS); ball(R, 0.03, 0xd23a34, [0, 0.375, 0.128], [1, 1, 0.5], GLOSS); // ruyi
    } else if ((PANTHEON as readonly string[]).includes(id)) {
      dress(id as PantheonId, { body: this.body, face, L, R, k, hair, skin, over, belt, seated: !!S.seated, add, ball, rod, tube, gourd: (at, c) => this.gourd(ball, rod, at, c), lotus: (at, p) => this.lotus(add, at, p) });
    } else {
      // court official: black gauze hat with two wings, jade belt, and the pair of tablets
      const ink = 0x1c1a1d; ball(face, 0.21, ink, [0, 0.17, -0.02], [1.34, 0.9, 1.34]); ball(face, 0.14, ink, [0, 0.31, -0.08], [1.2, 0.85, 0.95]);
      for (const sx of [-1, 1]) { rod(face, [sx * 0.18, 0.19, -0.18], [sx * 0.3, 0.2, -0.18], 0.008, ink); const w = ball(face, 0.1, ink, [sx * 0.41, 0.205, -0.18], [1.3, 0.42, 0.12]); w.rotation.z = sx * 0.12; }
      ball(face, 0.026, jade, [0, 0.19, 0.236], [1, 1.2, 0.5], GLOSS); for (let i = -2; i <= 2; i++) ball(this.body, 0.026, jade, [i * 0.07, 0.09, 0.212 - Math.abs(i) * 0.014], [1, 0.9, 0.4], GLOSS, 8);
      add(this.body, new THREE.BoxGeometry(0.17, 0.17, 0.012), over, [0, 0.27, 0.196]); add(this.body, new THREE.BoxGeometry(0.15, 0.15, 0.014), gold, [0, 0.27, 0.197]); ball(this.body, 0.05, white, [0, 0.27, 0.2], [1.1, 0.8, 0.18]);
      const mid: V3 = [0, (L.position.y + R.position.y) / 2 + 0.12, Math.max(L.position.z, R.position.z) + 0.035]; for (const sx of [-1, 1]) { const b = add(this.body, new THREE.BoxGeometry(0.062, 0.36, 0.014), 0xe6efe0, [mid[0] + sx * 0.035, mid[1], mid[2] + sx * 0.008], GLOSS); b.rotation.z = -sx * 0.12; } add(this.body, tube([[0, mid[1] - 0.17, mid[2]], [0.02, mid[1] - 0.28, mid[2] + 0.01], [0, mid[1] - 0.38, mid[2]]], 0.01, 8, 5), 0xe0b252);
    }

    const near = this.near; if (this.mount) near.add(this.mount.g); else if (!stand) near.add((this.cloud = rideCloud(S.cloud)));
    near.add(this.body);
    compact(near); near.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry = weld(m.geometry); });
    if (!stand) { this.body.position.y = this.base; this.far = new THREE.Mesh(fuse(near), MATTE); this.far.visible = false; this.root.add(this.far); }
    this.root.add(near);
    // one shadow each: the largest piece casts it
    const parts: THREE.Mesh[] = []; near.traverse((o) => { if ((o as THREE.Mesh).isMesh) parts.push(o as THREE.Mesh); });
    parts.sort((a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count).forEach((m, i) => (m.castShadow = i === 0));
    this.setName(this.title);
  }
  /** far away: one still mesh, a single draw call and no shadow */
  setFar(v: boolean) { if (this.far) { this.far.visible = v; this.near.visible = !v; } }
  get isFar() { return !!this.far?.visible; }

  private gourd(ball: (p: THREE.Object3D, r: number, t: Tint, at: V3, s?: V3, m?: THREE.Material) => THREE.Mesh, rod: (p: THREE.Object3D, a: V3, b: V3, r: number, t: Tint, m?: THREE.Material, r2?: number) => THREE.Mesh, at: THREE.Object3D, c: number) {
    ball(at, 0.1, c, [0, 0.07, 0.05], [1, 0.95, 1], GLOSS); ball(at, 0.066, c, [0, 0.2, 0.05], [1, 1, 1], GLOSS); rod(at, [0, 0.13, 0.05], [0, 0.16, 0.05], 0.05, 0xc23a30); rod(at, [0, 0.255, 0.05], [0.01, 0.3, 0.05], 0.016, 0x6a4a26, MATTE, 0.02);
    // a wisp of blessing rises from it
    [[0.03, 0.36, 0.03], [-0.02, 0.43, 0.04], [0.04, 0.51, 0.052]].forEach(([x, y, r]) => ball(at, r, 0xfff3d6, [x, y, 0.05], [1.2, 0.8, 1]));
  }

  private lotus(add: (p: THREE.Object3D, g: THREE.BufferGeometry, t: Tint | null, at?: V3, m?: THREE.Material) => THREE.Mesh, at: THREE.Object3D, [x, y, z]: V3) {
    for (const [n, tilt, len] of [[8, 1.05, 0.15], [7, 0.6, 0.15], [5, 0.22, 0.13]]) for (let i = 0; i < n; i++) {
      const p = new THREE.SphereGeometry(1, 8, 6); p.scale(0.042, len / 2, 0.014); p.translate(0, len / 2, 0); p.rotateX(tilt); p.rotateY((i / n) * Math.PI * 2 + tilt);
      add(at, p, (px, py, pz, c) => { c.set(0xfff0f3).lerp(new THREE.Color(0xf07f9e), THREE.MathUtils.clamp(Math.hypot(px, py, pz) / len, 0, 1) ** 1.5); }, [x, y, z]);
    }
    add(at, new THREE.CylinderGeometry(0.032, 0.02, 0.04, 10), 0xe9c84e, [x, y + 0.04, z]);
  }

  setName(name: string) { this.title = name; if (this.built) this.tag(`✦ ${name}`, 'rgba(226,238,252,0.94)', this.base + 1.42); }

  update(dt: number, now: number) {
    if (!this.built) return;
    const t = now + this.seed;
    if (this.isFar) { this.tick(now); this.far!.position.y = Math.sin(t * 0.9) * 0.025; return; }
    this.head.rotation.set(Math.sin(t * 0.7) * 0.03, Math.sin(t * 0.35) * 0.22 * (this.id === 'xiangzi' ? 0.1 : 1), 0);
    this.tick(now);
    if (this.mount) {
      const { g, limbs: [a, b], wings } = this.mount;
      this.phase += dt * (wings ? 2.4 : this.speed * 4.4);
      const s = Math.sin(this.phase);
      if (wings) { a.rotation.z = -0.1 - s * 0.34; b.rotation.z = 0.1 + s * 0.34; g.position.y = Math.cos(this.phase) * 0.05; }
      else { a.rotation.x = s * 0.42; b.rotation.x = -s * 0.42; g.position.y = Math.abs(Math.cos(this.phase)) * 0.02; }
      this.body.position.y = this.base + g.position.y;
      return;
    }
    this.body.position.y = this.base + Math.sin(t * 0.9) * 0.025;
    const cloud = this.cloud;
    if (!cloud) { this.body.position.y = this.base; this.body.rotation.set(0, 0, Math.sin(t * 0.9) * 0.02); return; }
    cloud.position.y = Math.sin(t * 0.9 - 0.35) * 0.03; cloud.rotation.z = Math.sin(t * 0.6) * 0.03;
    this.body.rotation.set(this.speed > 0.1 ? 0.05 : 0, 0, Math.sin(t * 0.6 + 0.4) * 0.025);
  }
}
