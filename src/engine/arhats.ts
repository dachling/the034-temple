import * as THREE from 'three';
import { animal } from './immortals';
import { type Ring } from './figure';
import { BROCADE, GOLD, HEM, INK, PATCH, PLAIN, Sculptor, WHITE, arm, borrow, col, drape, head, khakkhara, lotus, rock, type Arm, type Face, type Tint, type V3 } from './statue';

// 十八罗汉 the eighteen arhats of the Arhat Hall (owner, 2026-12-26, with five reference pictures): each has his own face,
// pose and emblem as in the popular Chinese set (坐鹿, 欢喜, 举钵 …), painted like temple statues in brocade robes on dark rock.
// Original figures. All eighteen are one mesh; each point knows whose it is, so the counted arhat can still light up.

export const ARHATS = ['joy', 'bowl', 'pagoda', 'still', 'heart', 'reach', 'deer', 'lion', 'dragon', 'tiger', 'river', 'elephant', 'think', 'ear', 'sack', 'banana', 'brows', 'gate'] as const;
export type ArhatId = (typeof ARHATS)[number];

type Seat = 'cross' | 'relaxed' | 'stand' | 'step' | 'ride';
export interface Look {
  seat: Seat; robe: number; under: number; hem?: number; kind?: number; /** over: across the left shoulder, right arm bare. open: open down the chest */ wrap: 'over' | 'open';
  face: Face; tilt?: V3; fat?: number; right: Arm; left: Arm; bareLeft?: boolean; bareRight?: boolean; /** a bodhisattva's smooth chest */ smooth?: boolean;
}
const REST_R: Arm = { elbow: [-0.36, 0.3, 0.08], wrist: [-0.36, 0.17, 0.3], dir: [0, -0.35, 1], palm: [0, -1, -0.3], grip: 'rest' };
const REST_L: Arm = { elbow: [0.36, 0.3, 0.08], wrist: [0.36, 0.17, 0.3], dir: [0, -0.35, 1], palm: [0, -1, -0.3], grip: 'rest' };
const TAN = 0xd99a6c, FAIR = 0xe9b48c, BROWN = 0xb06a45, ROSE = 0xe3a07c, GREY = 0x6b7076, OLD = 0xefeae0;

const LOOKS: Record<ArhatId, Look> = {
  // 欢喜: laughing, palms together before the chest
  joy: { seat: 'stand', robe: 0x7d2224, under: 0xb5832f, wrap: 'open', face: { skin: FAIR, hair: GREY, laugh: true, smile: 1, eyes: 'closed', fat: 0.5, age: 0.5 }, tilt: [-0.06, 0, 0.06], right: { elbow: [-0.33, 0.26, 0.16], wrist: [-0.045, 0.33, 0.33], dir: [0.12, 1, 0.12], palm: [1, 0, 0], grip: 'open' }, left: { elbow: [0.33, 0.26, 0.16], wrist: [0.045, 0.33, 0.33], dir: [-0.12, 1, 0.12], palm: [-1, 0, 0], grip: 'open' } },
  // 举钵: both arms raise the alms bowl to heaven
  bowl: { seat: 'stand', robe: 0x555f2c, under: 0xb8452c, wrap: 'over', bareLeft: true, face: { skin: TAN, hair: GREY, age: 0.55, bushy: 0.5, smile: 0.4, eyes: 'open' }, tilt: [-0.3, 0, 0], right: { elbow: [-0.37, 0.78, 0.08], wrist: [-0.15, 1.08, 0.12], dir: [0.35, 1, 0], palm: [0.6, 0.8, 0], grip: 'open' }, left: { elbow: [0.37, 0.78, 0.08], wrist: [0.15, 1.08, 0.12], dir: [-0.35, 1, 0], palm: [-0.6, 0.8, 0], grip: 'open' } },
  // 托塔: the pagoda stands on his left palm
  pagoda: { seat: 'stand', robe: 0xb0651f, under: 0x24544f, wrap: 'open', face: { skin: BROWN, hair: 0x33302f, age: 0.45, beard: 'short', bushy: 0.6, smile: -0.1 }, tilt: [0.06, 0.28, 0], right: { elbow: [-0.35, 0.27, 0.1], wrist: [-0.1, 0.36, 0.3], dir: [0.5, 0.85, 0.1], palm: [0.9, 0, -0.3], grip: 'mudra' }, left: { elbow: [0.38, 0.27, 0.12], wrist: [0.27, 0.34, 0.35], dir: [-0.1, -0.05, 1], palm: [0, 1, 0], grip: 'open' } },
  // 静坐: still as a mountain, hands in the lap
  still: { seat: 'cross', robe: 0xb98a22, under: 0x5a5528, wrap: 'open', face: { skin: ROSE, hair: GREY, age: 0.6, eyes: 'closed', smile: 0.1, fat: -0.4 }, right: { elbow: [-0.35, 0.27, 0.12], wrist: [-0.12, 0.165, 0.36], dir: [1, 0, 0.12], palm: [0, 1, 0], grip: 'open' }, left: { elbow: [0.35, 0.27, 0.12], wrist: [0.12, 0.19, 0.36], dir: [-1, 0, 0.12], palm: [0, 1, 0], grip: 'open' } },
  // 开心: he opens his robe to show the Buddha in his heart
  heart: { seat: 'cross', robe: 0xa04c18, under: 0x6d2522, wrap: 'open', face: { skin: TAN, hair: GREY, age: 0.35, smile: 0.8, eyes: 'open', fat: 0.2 }, tilt: [0.06, 0, 0], right: { elbow: [-0.42, 0.34, 0.12], wrist: [-0.24, 0.36, 0.3], dir: [0.55, 0.3, 0.2], palm: [0, 0, -1], grip: 'hold' }, left: { elbow: [0.42, 0.34, 0.12], wrist: [0.24, 0.36, 0.3], dir: [-0.55, 0.3, 0.2], palm: [0, 0, -1], grip: 'hold' } },
  // 探手: waking from meditation, he stretches both arms and lifts a knee
  reach: { seat: 'step', robe: 0x2c6a64, under: 0x5a3f78, wrap: 'over', bareLeft: true, face: { skin: ROSE, hair: GREY, age: 0.4, laugh: true, smile: 0.3, eyes: 'closed' }, tilt: [-0.22, 0, 0.12], right: { elbow: [-0.44, 0.8, 0.0], wrist: [-0.3, 1.1, 0.03], dir: [0.45, 1, 0], palm: [0, 0.4, 1], grip: 'rest' }, left: { elbow: [0.44, 0.8, 0.0], wrist: [0.3, 1.1, 0.03], dir: [-0.45, 1, 0], palm: [0, 0.4, 1], grip: 'rest' } },
  // 坐鹿: he rode a deer back to the palace to teach the king
  deer: { seat: 'ride', robe: 0x24626a, under: 0x94702a, wrap: 'open', face: { skin: FAIR, hair: 0xbdbab4, brow: OLD, age: 0.8, beard: 'long', smile: 0.4, bushy: 0.4 }, right: { elbow: [-0.38, 0.3, 0.12], wrist: [-0.33, 0.52, 0.3], dir: [0, 1, 0.1], palm: [0.15, 0, 1], grip: 'mudra' }, left: { elbow: [0.32, 0.28, 0.16], wrist: [0.12, 0.2, 0.42], dir: [-0.3, -0.1, 1], palm: [0, -1, 0], grip: 'rest' } },
  // 笑狮: a lion cub plays at his side
  lion: { seat: 'relaxed', robe: 0x2f6848, under: 0x9a4022, wrap: 'open', face: { skin: TAN, hair: 0x4a4644, laugh: true, smile: 1, age: 0.35, bushy: 0.5, fat: 0.3 }, tilt: [0.08, 0.3, -0.08], right: { ...REST_R }, left: { elbow: [0.42, 0.3, 0.12], wrist: [0.5, 0.2, 0.32], dir: [0.3, -0.4, 1], palm: [0, -1, -0.2], grip: 'rest' } },
  // 降龙: he returned the lost sutras by taming the dragon; the pearl is in his raised hand
  dragon: { seat: 'relaxed', robe: 0x8a3322, under: 0x274d6e, kind: PATCH, wrap: 'over', face: { skin: BROWN, hair: 0x2a2422, age: 0.5, beard: 'curly', beardColour: 0x2a2220, bushy: 1, smile: -0.5, earring: true }, tilt: [-0.08, -0.35, 0], right: { elbow: [-0.45, 0.62, 0.1], wrist: [-0.43, 0.94, 0.17], dir: [0, 1, 0.15], palm: [0, 0.75, 0.6], grip: 'rest' }, left: { ...REST_L, grip: 'fist' } },
  // 伏虎: he shared his food with the tiger until it followed him
  tiger: { seat: 'relaxed', robe: 0x3b6a3a, under: 0xae5c22, kind: PATCH, wrap: 'over', face: { skin: TAN, hair: 0x35302e, age: 0.35, bushy: 0.9, smile: 0.2, beard: 'short', earring: true }, tilt: [0.05, 0.3, 0], right: { elbow: [-0.44, 0.6, 0.08], wrist: [-0.36, 0.9, 0.16], dir: [0.1, 1, 0.1], palm: [0.5, 0, 1], grip: 'hold' }, left: { elbow: [0.4, 0.3, 0.14], wrist: [0.44, 0.22, 0.36], dir: [0.15, -0.35, 1], palm: [0, -1, -0.2], grip: 'rest' } },
  // 过江: he carried the teaching across the sea by boat
  river: { seat: 'stand', robe: 0x2d5678, under: 0xa8925a, wrap: 'open', face: { skin: TAN, hair: GREY, age: 0.45, smile: 0.4, fat: -0.3 }, tilt: [0, -0.2, 0], right: { elbow: [-0.4, 0.42, 0.12], wrist: [-0.36, 0.55, 0.32], dir: [0.5, 0.35, 0.6], palm: [0.7, 0, -0.5], grip: 'hold' }, left: { elbow: [0.36, 0.24, 0.12], wrist: [-0.2, 0.22, 0.34], dir: [-0.8, 0.1, 0.2], palm: [0, 0, -1], grip: 'hold' } },
  // 骑象: scripture in hand, on the elephant that carries the Dharma
  elephant: { seat: 'ride', robe: 0x5c3068, under: 0xb0812f, wrap: 'open', face: { skin: ROSE, hair: GREY, age: 0.5, smile: 0.2, eyes: 'half', beard: 'short' }, tilt: [0.12, -0.12, 0], right: { elbow: [-0.36, 0.28, 0.14], wrist: [-0.13, 0.3, 0.38], dir: [0.5, 0.4, 0.7], palm: [0.2, 0.9, -0.3], grip: 'hold' }, left: { elbow: [0.38, 0.3, 0.12], wrist: [0.32, 0.5, 0.3], dir: [0, 1, 0.1], palm: [-0.15, 0, 1], grip: 'mudra' } },
  // 沉思: cheek on hand, deep in thought
  think: { seat: 'relaxed', robe: 0x862f30, under: 0x33665f, wrap: 'open', face: { skin: FAIR, hair: GREY, age: 0.4, eyes: 'half', smile: 0.05 }, tilt: [0.16, -0.2, 0.24], right: { elbow: [-0.33, 0.24, 0.3], wrist: [-0.185, 0.6, 0.2], dir: [0.12, 1, -0.05], palm: [1, 0.1, -0.2], grip: 'rest' }, left: { ...REST_L, wrist: [0.18, 0.18, 0.36], dir: [-1, 0, 0.2], palm: [0, -1, 0] } },
  // 挖耳: clearing the ear, so as to hear only what is good
  ear: { seat: 'cross', robe: 0x584680, under: 0xb4985a, wrap: 'over', face: { skin: TAN, hair: GREY, age: 0.55, eyes: 'closed', smile: 0.7, fat: -0.2 }, tilt: [0.02, 0.1, -0.2], right: { elbow: [-0.42, 0.52, 0.12], wrist: [-0.27, 0.74, 0.12], dir: [0.35, 0.8, -0.35], palm: [1, 0, 0], grip: 'mudra' }, left: { ...REST_L } },
  // 布袋: the round laughing one with his cloth sack
  sack: { seat: 'relaxed', robe: 0x932848, under: 0x2f6b48, wrap: 'open', fat: 1, face: { skin: FAIR, hair: GREY, laugh: true, smile: 1, eyes: 'closed', fat: 1, age: 0.3 }, tilt: [-0.08, 0, 0], right: { elbow: [-0.45, 0.28, 0.12], wrist: [-0.4, 0.2, 0.36], dir: [0.3, -0.1, 1], palm: [0, -0.9, 0.2], grip: 'hold' }, left: { elbow: [0.47, 0.36, 0.0], wrist: [0.4, 0.62, 0.1], dir: [0, 0.7, -0.6], palm: [-0.5, 0, 0.8], grip: 'fist' } },
  // 芭蕉: he sat beneath the plantain leaves
  banana: { seat: 'cross', robe: 0x927a3a, under: 0x586638, wrap: 'over', face: { skin: TAN, hair: GREY, age: 0.3, smile: 0.3, eyes: 'half' }, right: { elbow: [-0.4, 0.3, 0.12], wrist: [-0.32, 0.54, 0.3], dir: [0, 1, 0.1], palm: [0.2, 0, 1], grip: 'open' }, left: { elbow: [0.35, 0.27, 0.12], wrist: [0.08, 0.18, 0.37], dir: [-1, 0, 0.15], palm: [0, 1, 0], grip: 'open' } },
  // 长眉: born with long white eyebrows; the eldest
  brows: { seat: 'stand', robe: 0x54809c, under: 0xcfc6b0, wrap: 'open', face: { skin: ROSE, hair: 0xd8d5ce, brow: OLD, bushy: 1, age: 1, beard: 'long', smile: 0.5, eyes: 'half', fat: -0.5 }, tilt: [0.1, 0, 0], right: { elbow: [-0.38, 0.34, 0.1], wrist: [-0.36, 0.44, 0.32], dir: [0.35, 0.2, 0.9], palm: [0.8, 0, -0.4], grip: 'hold' }, left: { elbow: [0.36, 0.28, 0.12], wrist: [0.17, 0.3, 0.33], dir: [-0.8, 0.5, 0.1], palm: [0, 0, -1], grip: 'rest' } },
  // 看门: the watchful doorkeeper with his ringed staff
  gate: { seat: 'stand', robe: 0x9c2c1e, under: 0xb88c38, kind: PATCH, wrap: 'over', face: { skin: TAN, hair: 0x35302e, age: 0.25, bushy: 0.7, smile: -0.2, fat: 0.1 }, right: { elbow: [-0.42, 0.34, 0.1], wrist: [-0.4, 0.48, 0.3], dir: [0.35, 0.2, 0.9], palm: [0.8, 0, -0.4], grip: 'hold' }, left: { elbow: [0.35, 0.3, 0.14], wrist: [0.06, 0.4, 0.31], dir: [-0.2, 1, 0.1], palm: [-1, 0, 0], grip: 'open' } },
};

/** one monk, hips at the origin and facing +z, dressed and posed */
export function monk(s: Sculptor, L: Look) {
  const f = L.fat ?? 0, kind = L.kind ?? BROCADE, hem = L.hem ?? 0x5a2a1c, skin = L.face.skin, flesh: Tint = (_x, y, z, c) => { c.set(skin).multiplyScalar(0.95 + 0.07 * Math.sin(y * 40) * (z > 0 ? 1 - f : 0)); };
  const T: Ring[] = [[0.66, 0.066, 0.068], [0.6, 0.15, 0.1], [0.54, 0.235, 0.135], [0.42, 0.235 + f * 0.05, 0.155 + f * 0.05], [0.24, 0.205 + f * 0.16, 0.145 + f * 0.17], [0.08, 0.225 + f * 0.13, 0.17 + f * 0.13], [-0.04, 0.24 + f * 0.08, 0.18 + f * 0.08]];
  s.add(drape(T, { seg: 22, rows: 10 }), flesh, { gloss: 0.2 }); s.limb([[0, 0.6, -0.005], [0, 0.74, 0.012]], [0.07, 0.062], skin, { gloss: 0.2 }, 3, 12);
  for (const e of [-1, 1]) { s.ball(0.075, skin, [e * 0.095, 0.47, 0.1 + f * 0.03], [1.15, 0.72 + f * 0.25, 0.5 + f * 0.3], { gloss: 0.2 }); if (!L.smooth) s.ball(0.0085, 0x8a4a3a, [e * 0.115, 0.452 - f * 0.02, 0.137 + f * 0.062], [1, 1, 0.5], {}, 6); s.limb([[e * 0.02, 0.572, 0.094], [e * 0.1, 0.588, 0.086], [e * 0.17, 0.594, 0.045]], [0.004, 0.0105, 0.003], skin, { gloss: 0.2 }, 6, 6); if (L.face.fat !== undefined && L.face.fat < 0) for (let i = 0; i < 3; i++) s.limb([[e * 0.035, 0.4 - i * 0.045, 0.142], [e * 0.09, 0.385 - i * 0.045, 0.131], [e * 0.145, 0.36 - i * 0.045, 0.1]], [0.002, 0.007, 0.002], skin, {}, 6, 5); }
  if (f > 0) { s.ball(0.27, flesh, [0, 0.2, 0.13], [1.12, 0.94, 0.86], { gloss: 0.3 }, 20); s.ball(0.016, 0x8a4a3a, [0, 0.17, 0.36], [1, 0.7, 0.4], {}, 8); }
  // the robe over the trunk
  const sm = THREE.MathUtils.smoothstep;
  if (L.wrap === 'over') { // from the left shoulder, under the bare right arm
    const top = (a: number) => 0.4 + 0.2 * Math.sin(a) + (Math.sin(a) > 0.55 ? 0.03 : 0); s.add(drape(T, { seg: 34, rows: 9, out: 0.022, fold: 0.012, n: 7, top }), L.robe, { kind }); s.add(drape(T, { seg: 40, rows: 2, out: 0.031, top, bottom: (a) => top(a) - 0.05 }), hem, { kind: HEM });
    s.limb([[0.2, 0.62, -0.05], [0.235, 0.6, 0.05], [0.2, 0.42, 0.17], [0.1, 0.24, 0.2 + f * 0.1]], [0.05, 0.06, 0.05, 0.035], L.robe, { kind }, 12, 8, 1); s.ring(0.034, 0.008, GOLD, [0.17, 0.47, 0.205], [0.15, 0.35, 0]);
  } else {
    const gap = 0.52 + f * 0.65, edge = (y: number) => gap + 0.25 * sm(y, 0.3, 0.6);
    for (const [out, c, k, g0] of [[0.012, L.under, PLAIN, -0.14], [0.026, L.robe, kind, 0]] as [number, number, number, number][]) s.add(drape(T, { a0: gap + g0, a1: Math.PI * 2 - gap - g0, seg: 34, rows: 11, out, fold: 0.01, n: 8 }), c, { kind: k });
    for (const e of [-1, 1]) { s.add(drape(T, { a0: e * gap, a1: e * (gap + 0.24), seg: 4, rows: 12, out: 0.035 }), hem, { kind: HEM }); } void edge;
  }
  if (!f) { s.add(drape([[0.17, 0.215, 0.155], [0.1, 0.225, 0.168]], { seg: 28, rows: 2, out: 0.04 }), L.under, { kind: HEM }); s.limb([[0.03, 0.13, 0.215], [0.05, 0.02, 0.25], [0.035, -0.08, 0.27]], [0.014, 0.016, 0.012], GOLD, { gloss: 0.5 }, 6, 6); }
  arm(s, -1, [-0.245, 0.535, 0], L.right, skin, L.bareRight || L.wrap === 'over' ? null : L.robe, kind, L.under); arm(s, 1, [0.245, 0.535, 0], L.left, skin, L.bareLeft ? null : L.robe, kind, L.under);
  s.put([0, 0.835, 0.035], L.tilt ?? 0, 1, () => head(s, L.face));
  // ---- legs
  const thigh = (pts: V3[], r: number[], c = L.robe, k = kind) => s.limb(pts, r, c, { kind: k, fold: 0.04 }, 15, 14), foot = (at: V3, dir: V3) => { const y = Math.atan2(dir[0], dir[2]), x = -Math.asin(dir[1] / Math.hypot(...dir)); s.put(at, [x, y, 0], 1, () => { s.ball(0.052, skin, [0, 0, 0.05], [0.85, 0.62, 1.75], { gloss: 0.2 }); s.ball(0.044, skin, [0, 0.022, -0.02], [0.85, 1, 1], { gloss: 0.2 }); for (let i = 0; i < 5; i++) s.ball(0.0155 - i * 0.0014, skin, [(i - 2) * 0.0175, -0.008, 0.137 - Math.abs(i - 1) * 0.007], [0.9, 0.9, 1.2], { gloss: 0.2 }, 6); }); };
  const hemOf = (r: Ring[], o: Parameters<typeof drape>[1], c: number, k: number) => { s.add(drape(r, o), c, { kind: k }); const n = r.length, b = r[n - 1], y = b[0]; s.add(drape(r, { ...o, rows: 2, out: (o?.out ?? 0) + 0.007, top: () => y + 0.055, from: 0 }), hem, { kind: HEM }); };
  if (L.seat === 'cross' || L.seat === 'relaxed') {
    s.ball(0.3, L.robe, [0, 0.02, 0.02], [1.1, 0.42, 0.95], { kind }, 16);
    thigh([[-0.1, 0.06, 0], [-0.3, 0.08, 0.14], [-0.44, 0.045, 0.27], [-0.24, 0.05, 0.4], [0.04, 0.06, 0.43]], [0.14, 0.145, 0.118, 0.1, 0.058]); foot([0.08, 0.075, 0.42], [0.9, 0.12, -0.15]);
    if (L.seat === 'cross') { thigh([[0.1, 0.06, 0], [0.3, 0.08, 0.14], [0.44, 0.045, 0.27], [0.24, 0.02, 0.41], [-0.05, -0.005, 0.43]], [0.14, 0.145, 0.118, 0.1, 0.05]); foot([-0.13, 0.115, 0.36], [-0.85, 0.2, -0.25]); }
    else { thigh([[0.1, 0.06, 0], [0.2, 0.1, 0.2], [0.235, 0.09, 0.4], [0.235, -0.12, 0.52], [0.225, -0.28, 0.55]], [0.14, 0.14, 0.11, 0.105, 0.115]); s.limb([[0.226, -0.25, 0.545], [0.225, -0.285, 0.551]], [0.119, 0.121], hem, { kind: HEM }, 2, 12); s.limb([[0.23, -0.2, 0.53], [0.222, -0.4, 0.555]], [0.055, 0.042], skin, { gloss: 0.2 }, 4, 9); foot([0.222, -0.44, 0.56], [0.12, -0.02, 1]); }
    // the skirt spreads over the rock and hangs in folds
    hemOf([[0.05, 0.36, 0.36], [-0.04, 0.5, 0.51], [-0.22, 0.52, 0.56]], { a0: -2.0, a1: L.seat === 'cross' ? 2.0 : 0.3, seg: 40, rows: 6, fold: 0.03, n: 11, bottom: (a) => -0.2 - 0.05 * Math.sin(a * 3 + 1) }, L.under, PLAIN);
    hemOf([[0.07, 0.34, 0.28], [-0.03, 0.51, 0.46], [-0.17, 0.57, 0.5]], { a0: 0.75, a1: Math.PI * 2 - 0.75, seg: 44, rows: 5, fold: 0.022, n: 10, out: 0.015 }, L.robe, kind);
  } else if (L.seat === 'stand' || L.seat === 'step') {
    const lift = L.seat === 'step';
    hemOf([[0.1, 0.222, 0.168], [-0.05, 0.245, 0.195], [-0.38, 0.235, 0.2], [lift ? -0.5 : -0.71, 0.265, 0.235]], { seg: 38, rows: 7, fold: 0.022, n: 9 }, L.under, PLAIN);
    const g0 = L.wrap === 'over' ? -0.5 : 0.42, robe: Ring[] = [[0.12, 0.225, 0.17], [-0.05, 0.262, 0.212], [-0.35, 0.265, 0.225], [lift ? -0.42 : -0.58, 0.3, 0.262]]; // the outer robe is shorter and open in front
    hemOf(robe, { a0: g0, a1: Math.PI * 2 - Math.abs(g0) - (L.wrap === 'over' ? 0.6 : 0), seg: 38, rows: 7, fold: 0.024, n: 8, out: 0.018, bottom: (a) => (lift ? -0.4 : -0.55) - 0.05 * Math.cos(a) }, L.robe, kind); s.add(drape(robe, { a0: g0, a1: g0 + 0.2, seg: 4, rows: 12, out: 0.032 }), hem, { kind: HEM }); if (L.wrap !== 'over') s.add(drape(robe, { a0: -g0, a1: -g0 - 0.2, seg: 4, rows: 12, out: 0.032 }), hem, { kind: HEM });
    s.limb([[-0.1, -0.4, 0.02], [-0.1, -0.73, 0.02]], [0.07, 0.045], skin, { gloss: 0.2 }, 4, 9); foot([-0.105, -0.76, 0.03], [-0.18, 0, 1]);
    if (lift) { thigh([[0.1, 0.0, 0.05], [0.22, 0.08, 0.22], [0.3, 0.08, 0.34], [0.26, -0.1, 0.36], [0.2, -0.22, 0.33]], [0.13, 0.12, 0.095, 0.09, 0.1], L.under, PLAIN); s.limb([[0.22, -0.18, 0.34], [0.17, -0.33, 0.29]], [0.05, 0.04], skin, { gloss: 0.2 }, 4, 9); foot([0.16, -0.36, 0.29], [0.1, -0.35, 1]); }
    else { s.limb([[0.1, -0.4, 0.02], [0.1, -0.73, 0.02]], [0.07, 0.045], skin, { gloss: 0.2 }, 4, 9); foot([0.105, -0.76, 0.05], [0.18, 0, 1]); }
  } else {
    for (const e of [-1, 1]) { thigh([[e * 0.09, 0.04, 0], [e * 0.25, 0.05, 0.12], [e * 0.36, -0.02, 0.22], [e * 0.38, -0.2, 0.18], [e * 0.36, -0.33, 0.14]], [0.14, 0.135, 0.105, 0.1, 0.108]); s.limb([[e * 0.36, -0.31, 0.142], [e * 0.36, -0.34, 0.138]], [0.111, 0.113], hem, { kind: HEM }, 2, 12); s.limb([[e * 0.365, -0.25, 0.16], [e * 0.36, -0.43, 0.12]], [0.05, 0.04], skin, { gloss: 0.2 }, 4, 9); foot([e * 0.36, -0.46, 0.12], [e * 0.25, -0.15, 1]); }
    hemOf([[0.08, 0.24, 0.2], [0, 0.32, 0.3], [-0.16, 0.37, 0.37]], { a0: 1.15, a1: Math.PI * 2 - 1.15, seg: 32, rows: 6, fold: 0.02, n: 9 }, L.robe, kind);
  }
}

// ---- companions and emblems ----------------------------------------------------------------------------------------
function elephant(s: Sculptor) { // back at y = 0.62, facing +z
  const hide: Tint = (x, y, z, c) => { c.set(0xeceae4).multiplyScalar(0.92 + 0.06 * Math.sin(y * 50 + x * 20) + 0.03 * Math.sin(z * 60)); }, pink = 0xe9b9ae;
  s.ball(0.33, hide, [0, 0.42, -0.08], [0.95, 0.82, 1.5], {}, 22); for (const [x, z] of [[-1, 0.2], [1, 0.2], [-1, -0.38], [1, -0.38]]) { s.limb([[x * 0.17, 0.35, z], [x * 0.18, 0.14, z + 0.01], [x * 0.18, 0.01, z]], [0.125, 0.092, 0.1], hide, {}, 8, 12); for (const k of [-1, 0, 1]) s.ball(0.02, 0xd8c9b0, [x * 0.18 + k * 0.045, 0.02, z + 0.085], [1, 0.8, 0.7], {}, 6); }
  s.ball(0.21, hide, [0, 0.56, 0.42], [0.98, 1, 0.95], {}, 18); s.limb([[0, 0.54, 0.56], [0, 0.4, 0.7], [0.01, 0.2, 0.74], [0.05, 0.08, 0.8], [0.1, 0.12, 0.88]], [0.1, 0.082, 0.058, 0.045, 0.036], (_x, y, z, c) => { c.set(0xeceae4).multiplyScalar(0.9 + 0.09 * Math.sin((y - z) * 75)); }, {}, 22, 10);
  for (const e of [-1, 1]) { s.add(new THREE.SphereGeometry(0.2, 12, 9), hide, { at: [e * 0.28, 0.54, 0.34], scale: [0.72, 1.05, 0.16], rot: [0, e * 0.55, e * -0.12] }); s.add(new THREE.SphereGeometry(0.16, 10, 8), pink, { at: [e * 0.288, 0.53, 0.365], scale: [0.66, 1, 0.12], rot: [0, e * 0.55, e * -0.12] }); s.limb([[e * 0.085, 0.42, 0.56], [e * 0.12, 0.34, 0.7], [e * 0.11, 0.38, 0.83]], [0.028, 0.022, 0.005], WHITE, { gloss: 0.8 }, 8, 7); s.ball(0.021, INK, [e * 0.145, 0.61, 0.56], [0.7, 1, 0.8], { gloss: 1 }, 8); s.limb([[e * 0.09, 0.67, 0.585], [e * 0.15, 0.655, 0.57], [e * 0.18, 0.62, 0.53]], [0.008, 0.012, 0.005], 0xb9b4aa, {}, 6, 5); }
  s.ball(0.07, GOLD, [0, 0.72, 0.555], [0.8, 0.9, 0.35], { gloss: 1 }); s.ball(0.03, 0xc23a30, [0, 0.725, 0.58], [1, 1, 0.6], { gloss: 1 });
  const cl = drape([[0.33, 0.345, 0.3], [-0.33, 0.345, 0.3]], { a0: -1.75, a1: 1.75, seg: 24, rows: 6 }); cl.rotateX(-Math.PI / 2); s.add(cl, 0xa8322c, { kind: BROCADE, at: [0, 0.4, -0.1] }); for (const z of [-0.33, 0.33]) { const b = drape([[0.03, 0.352, 0.307], [-0.03, 0.352, 0.307]], { a0: -1.75, a1: 1.75, seg: 24, rows: 1 }); b.rotateX(-Math.PI / 2); s.add(b, 0x5a2a1c, { kind: HEM, at: [0, 0.4, -0.1 + z] }); }
}
/** the head of a big cat, facing +z round the origin: broad muzzle, brow ridge, small bright eyes */
function catHead(s: Sculptor, fur: Tint, pale: number, eye: number) {
  s.ball(0.1, fur, [0, 0.01, 0], [1.02, 0.92, 1], {}, 18); s.ball(0.062, fur, [0, -0.01, 0.075], [0.82, 0.72, 1.05], {}, 14); s.ball(0.04, pale, [0, -0.062, 0.095], [1.15, 0.62, 1.1], {}, 12); s.ball(0.03, 0x7a2a24, [0, -0.045, 0.118], [1.05, 0.4, 0.9], {}, 10); s.ball(0.0165, 0x5a2a24, [0, 0.012, 0.142], [1.35, 0.85, 0.7], { gloss: 0.8 }, 9);
  for (const e of [-1, 1]) { s.ball(0.031, pale, [e * 0.026, -0.018, 0.118], [1, 0.82, 0.95], {}, 11); s.limb([[e * 0.016, 0.052, 0.1], [e * 0.045, 0.062, 0.088], [e * 0.07, 0.045, 0.068]], [0.008, 0.012, 0.006], fur, {}, 6, 7); s.ball(0.0125, eye, [e * 0.043, 0.036, 0.088], [1.1, 0.8, 0.6], { gloss: 1 }, 9); s.ball(0.0062, INK, [e * 0.044, 0.036, 0.0965], [0.8, 1, 0.5], { gloss: 1 }, 7); s.ball(0.03, fur, [e * 0.072, 0.088, -0.012], [0.95, 1.05, 0.45], {}, 10); s.ball(0.019, pale, [e * 0.071, 0.086, 0.001], [0.9, 1, 0.3], {}, 8); s.ball(0.045, fur, [e * 0.062, -0.022, 0.03], [0.7, 0.9, 0.9], {}, 9); s.add(new THREE.ConeGeometry(0.0055, 0.024, 5), WHITE, { at: [e * 0.024, -0.047, 0.137], rot: [Math.PI, 0, 0], gloss: 1 }); }
}
function catPaw(s: Sculptor, fur: Tint, at: V3) { s.ball(0.04, fur, at, [1, 0.62, 1.3], {}, 11); for (const k of [-1, 0, 1]) s.ball(0.0155, fur, [at[0] + k * 0.021, at[1] - 0.004, at[2] + 0.044], [0.9, 0.85, 1], {}, 7); }
function cub(s: Sculptor) { // a sitting lion, about 0.5 m, facing +z
  const fur: Tint = (x, y, z, c) => { c.set(0xb98234).multiplyScalar(0.9 + 0.08 * Math.sin(y * 60 + x * 30) + 0.04 * Math.sin(z * 70)); }, pale = 0xdcc08a;
  s.limb([[0, 0.09, -0.13], [0, 0.17, -0.07], [0, 0.28, 0.02], [0, 0.35, 0.04]], [0.1, 0.12, 0.105, 0.08], fur, {}, 12, 14); s.ball(0.075, pale, [0, 0.21, 0.055], [0.85, 1.25, 0.7], {}, 12);
  for (const e of [-1, 1]) { s.limb([[e * 0.075, 0.26, 0.03], [e * 0.085, 0.14, 0.08], [e * 0.082, 0.03, 0.095]], [0.052, 0.037, 0.032], fur, {}, 9, 10); catPaw(s, fur, [e * 0.082, 0.024, 0.115]); s.ball(0.085, fur, [e * 0.095, 0.095, -0.1], [0.75, 1.05, 1.15], {}, 13); catPaw(s, fur, [e * 0.13, 0.024, 0.01]); }
  s.put([0, 0.42, 0.075], [0.06, 0, 0], 1.05, () => catHead(s, fur, pale, 0xd9a030));
  for (let r = 0; r < 4; r++) for (let i = 0; i < 17; i++) { const a = ((i + r * 0.5) / 17) * Math.PI * 2, R0 = 0.098 + r * 0.012, z = 0.07 - r * 0.042, d = 0.075 + r * 0.012, low = Math.cos(a) < 0 ? 1.25 : 1; s.limb([[Math.sin(a) * R0, 0.425 + Math.cos(a) * R0, z], [Math.sin(a + 0.16) * (R0 + d * 0.6), 0.425 + Math.cos(a + 0.16) * (R0 + d * 0.6), z - 0.025], [Math.sin(a + 0.05) * (R0 + d), 0.425 + Math.cos(a + 0.05) * (R0 + d) * low - 0.02, z - 0.055]], [0.02, 0.023, 0.003], (i + r) % 2 ? 0x5f3216 : 0x7d441c, {}, 5, 5); } // the mane, lock by lock
  s.limb([[0, 0.06, -0.2], [0.12, 0.05, -0.26], [0.2, 0.09, -0.16], [0.2, 0.17, -0.12]], [0.02, 0.018, 0.015, 0.013], fur, {}, 12, 7); s.ball(0.032, 0x5f3216, [0.2, 0.2, -0.115], [1, 1.5, 1], {}, 9);
}
function tiger(s: Sculptor) { // sits at his knee and looks up, about 0.55 m
  const stripe = (f: (x: number, y: number, z: number) => number): Tint => (x, y, z, c) => { const k = f(x, y, z); c.set(k > 0.55 ? 0x22130c : 0xc4722a).multiplyScalar(0.92 + 0.06 * Math.sin(y * 70)); if (z > 0.03 && Math.abs(x) < 0.045 && k <= 0.55) c.set(0xe2cba0); }, body = stripe((x, y, z) => Math.sin(y * 78 + Math.abs(x) * 26 + Math.sin(z * 21) * 1.4)), leg = stripe((_x, y, z) => Math.sin(y * 92 + z * 14) - 0.12), pale = 0xe2cba0;
  s.limb([[0, 0.1, -0.15], [0, 0.19, -0.09], [0, 0.31, 0.0], [0, 0.4, 0.03]], [0.105, 0.128, 0.112, 0.082], body, {}, 30, 20);
  for (const e of [-1, 1]) { s.limb([[e * 0.078, 0.29, 0.02], [e * 0.088, 0.15, 0.075], [e * 0.084, 0.03, 0.09]], [0.056, 0.04, 0.034], leg, {}, 20, 11); catPaw(s, pale, [e * 0.084, 0.024, 0.112]); s.ball(0.092, leg, [e * 0.1, 0.1, -0.11], [0.75, 1.08, 1.15], {}, 20); catPaw(s, pale, [e * 0.14, 0.024, 0.005]); }
  s.put([0, 0.465, 0.06], [-0.16, -0.25, 0], 1.2, () => { catHead(s, stripe((x, y, z) => (y > 0.03 ? Math.sin(Math.abs(x) * 95 + y * 45 - 0.4) : Math.sin(y * 120 + Math.abs(x) * 55)) * (Math.abs(x) > 0.052 || y > 0.062 ? 1 : 0) - (z > 0.1 ? 1 : 0)), pale, 0xe0b030); for (const e of [-1, 1]) { s.ball(0.02, pale, [e * 0.043, 0.062, 0.075], [1, 0.5, 0.5], {}, 8); for (let i = 0; i < 4; i++) s.limb([[e * 0.075, -0.015 - i * 0.02, 0.035], [e * 0.108, -0.03 - i * 0.022, 0.018], [e * 0.115, -0.055 - i * 0.02, -0.002]], [0.017, 0.013, 0.002], i % 2 ? pale : 0xc4722a, {}, 5, 6); for (const k of [-1, 0, 1]) s.limb([[e * 0.04, -0.02 + k * 0.006, 0.135], [e * 0.085, -0.02 + k * 0.012, 0.14], [e * 0.125, -0.035 + k * 0.02, 0.125]], [0.0014, 0.0012, 0.0006], WHITE, {}, 5, 4); } });
  s.limb([[0, 0.06, -0.23], [-0.13, 0.05, -0.27], [-0.24, 0.06, -0.14], [-0.25, 0.16, -0.08], [-0.2, 0.22, -0.08]], [0.024, 0.024, 0.022, 0.02, 0.012], stripe((x, y, z) => Math.sin((x + z + y) * 95)), {}, 34, 8);
}
/** a dragon's head round the origin, looking along +z */
export function dragonHead(s: Sculptor, sc: Tint, pale: Tint, fire: Tint) {
  s.ball(0.15, sc, [0, 0.02, 0], [0.95, 0.85, 1.1], { gloss: 0.5 }); s.ball(0.1, sc, [0, 0, 0.2], [0.95, 0.55, 1.5], { gloss: 0.5 }); s.ball(0.085, pale, [0, -0.085, 0.15], [0.9, 0.4, 1.5]); s.ball(0.055, 0xb8322a, [0, -0.05, 0.2], [0.9, 0.35, 1.7]); s.ball(0.06, pale, [0, 0.03, 0.33], [1.25, 0.7, 0.7]);
  for (const e of [-1, 1]) { s.ball(0.042, WHITE, [e * 0.09, 0.085, 0.1], [0.8, 1, 0.9], { gloss: 1 }); s.ball(0.022, INK, [e * 0.108, 0.088, 0.125], [0.8, 1, 0.8], { gloss: 1 }, 8); s.limb([[e * 0.06, 0.14, -0.02], [e * 0.13, 0.3, -0.14], [e * 0.11, 0.44, -0.2]], [0.026, 0.02, 0.005], GOLD, { gloss: 0.7 }, 9, 7); s.limb([[e * 0.12, 0.24, -0.11], [e * 0.2, 0.32, -0.12], [e * 0.22, 0.4, -0.1]], [0.016, 0.012, 0.004], GOLD, { gloss: 0.7 }, 6, 6); s.limb([[e * 0.05, 0.03, 0.34], [e * 0.2, 0.06, 0.36], [e * 0.3, -0.05, 0.22]], [0.01, 0.008, 0.002], GOLD, {}, 10, 5); for (let i = 0; i < 4; i++) s.limb([[e * 0.11, 0.05 - i * 0.045, -0.03], [e * 0.23, 0.05 - i * 0.07, -0.14], [e * 0.24, 0.1 - i * 0.08, -0.3]], [0.03, 0.03, 0.003], fire, {}, 7, 6); s.add(new THREE.ConeGeometry(0.013, 0.05, 5), WHITE, { at: [e * 0.055, -0.045, 0.3], rot: [Math.PI, 0, 0], gloss: 1 }); }
  for (const k of [-1, 0, 1]) s.limb([[k * 0.03, -0.11, 0.2], [k * 0.045, -0.2, 0.2], [k * 0.05, -0.28, 0.12]], [0.022, 0.018, 0.002], fire, {}, 6, 6);
}
function dragon(s: Sculptor) { // coils round the seat and rears up beside his raised hand
  const a = col(0x2f7f96), b = col(0x1c4f6a), pale = col(0xf0dca4), fire = 0xd9622a, sc: Tint = (x, y, z, c) => { const k = Math.sin((x + z) * 95) * Math.sin(y * 85 + (x - z) * 40); c.copy(k > 0.1 ? a : b); };
  const P: V3[] = [[0.62, 0.1, 0.3], [0.56, 0.12, 0.62], [0.05, 0.1, 0.78], [-0.46, 0.14, 0.62], [-0.68, 0.3, 0.16], [-0.6, 0.62, -0.3], [-0.28, 0.98, -0.42], [-0.36, 1.42, -0.32], [-0.68, 1.6, -0.12], [-0.74, 1.5, 0.12]], R = [0.02, 0.05, 0.075, 0.09, 0.1, 0.105, 0.1, 0.09, 0.08, 0.085];
  s.limb(P, R, sc, { gloss: 0.5 }, 72, 10); s.limb(P.map(([x, y, z], i) => [x + (i > 5 ? 0.02 : 0), y - 0.022, z + (i > 5 ? 0.02 : 0)] as V3), R.map((r) => r * 0.93), pale, {}, 60, 8);
  const cv = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))); for (let i = 2; i < 40; i++) { const p = cv.getPointAt(i / 41); s.add(new THREE.ConeGeometry(0.022, 0.09, 4), fire, { at: [p.x, p.y + 0.055 + 0.055 * Math.min(1, i / 16), p.z], rot: [0.2, 0, 0.3] }); }
  s.put([-0.75, 1.47, 0.2], [0.25, 0.5, 0], 0.62, () => dragonHead(s, sc, pale, fire));
  for (const [x, y, z, e] of [[-0.42, 0.16, 0.6, 1], [-0.5, 0.86, -0.28, -1]] as [number, number, number, number][]) { s.limb([[x, y, z], [x - 0.12, y - 0.02, z + 0.08 * e], [x - 0.13, y - 0.13, z + 0.12 * e]], [0.05, 0.04, 0.03], sc, { gloss: 0.5 }, 7, 8); for (const k of [-1, 0, 1]) s.limb([[x - 0.13, y - 0.12, z + 0.12 * e], [x - 0.13 + k * 0.035, y - 0.15, z + 0.17 * e], [x - 0.13 + k * 0.045, y - 0.18, z + 0.175 * e]], [0.014, 0.011, 0.002], GOLD, { gloss: 1 }, 5, 5); }
}
function littlePagoda(s: Sculptor) { // 0.5 m, on y = 0
  s.lathe([[0.001, 0], [0.085, 0], [0.085, 0.02], [0.07, 0.03]], GOLD, { gloss: 1 }, 8); for (let i = 0; i < 6; i++) { const y = 0.03 + i * 0.062, r = 0.06 - i * 0.0065; s.rod([0, y, 0], [0, y + 0.042, 0], r, i % 2 ? 0xc89030 : GOLD, { gloss: 0.8 }, r * 0.96, 8); s.lathe([[r * 0.9, y + 0.056], [r * 1.25, y + 0.045], [r * 1.72, y + 0.036], [r * 1.6, y + 0.032]], 0xb8762a, { gloss: 1 }, 8); for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2; s.ball(0.0085, INK, [Math.sin(a) * r * 0.95, y + 0.02, Math.cos(a) * r * 0.95], [1, 1.5, 1], {}, 5); } }
  s.rod([0, 0.4, 0], [0, 0.49, 0], 0.01, GOLD, { gloss: 1 }, 0.003); for (let i = 0; i < 4; i++) s.ring(0.02 - i * 0.003, 0.004, GOLD, [0, 0.415 + i * 0.015, 0], [Math.PI / 2, 0, 0], {}, 10);
}
function plantain(s: Sculptor, root: V3, tip: V3, bend: number, w: number) { // one broad banana leaf from its stalk
  const A = new THREE.Vector3(...root), B = new THREE.Vector3(...tip), mid = A.clone().lerp(B, 0.6).add(new THREE.Vector3(0, bend, -0.05)), cv = new THREE.QuadraticBezierCurve3(A, mid, B), pos: number[] = [], cs: number[] = [], ix: number[] = [], p = new THREE.Vector3(), t = new THREE.Vector3(), side = new THREE.Vector3(), c = new THREE.Color(), n = 18;
  for (let i = 0; i <= n; i++) { const u = i / n; cv.getPoint(u, p); cv.getTangent(u, t); side.set(t.y, -t.x, 0).normalize(); if (side.lengthSq() < 0.1) side.set(1, 0, 0); const half = u < 0.18 ? 0.006 : w * Math.pow(Math.sin(Math.PI * Math.min(1, (u - 0.18) / 0.82 * 0.93 + 0.05)), 0.6); for (let k = -3; k <= 3; k++) { const e = k / 3; pos.push(p.x + side.x * half * e, p.y + side.y * half * e, p.z + 0.05 * half * 6 * Math.abs(e) + (k % 2 ? 0.006 : 0) + 0.012 * Math.sin(i * 2.4) * Math.abs(e)); c.set(k === 0 ? 0xd8e08a : 0x4f9a48).multiplyScalar(k === 0 ? 1 : 0.86 + 0.2 * (i % 2)); cs.push(c.r, c.g, c.b); } if (i < n) for (let k = 0; k < 6; k++) { const q = i * 7 + k; ix.push(q, q + 7, q + 1, q + 7, q + 8, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); g.setIndex(ix); g.computeVertexNormals(); s.add(g, null, { gloss: 0.3 }); s.limb([root, [mid.x, mid.y - 0.05, mid.z], tip], [0.018, 0.012, 0.002], 0xb8c46a, {}, 10, 6);
}
function tinyBuddha(s: Sculptor) { // golden, about 0.17 m, sitting on y = 0
  const g = { gloss: 1 }; lotus(s, 0.055, 10, (t, c) => c.set(0xe9b84a).lerp(col(0xfff0b8), t), 1, 0.7); s.ball(0.055, GOLD, [0, 0.03, 0.01], [1.15, 0.42, 0.85], g); s.limb([[0, 0.03, 0], [0, 0.075, 0], [0, 0.105, 0]], [0.04, 0.036, 0.018], GOLD, g, 5, 9); s.ball(0.024, 0xf0c866, [0, 0.13, 0.004], [0.92, 1.1, 0.95], g); s.ball(0.013, 0x2f3a6a, [0, 0.158, 0], [1, 0.8, 1], {}); s.ring(0.05, 0.004, 0xfff0b0, [0, 0.125, -0.02]); s.ring(0.085, 0.005, 0xffe08a, [0, 0.08, -0.024]); for (const e of [-1, 1]) s.limb([[e * 0.034, 0.09, 0], [e * 0.045, 0.06, 0.015], [e * 0.012, 0.045, 0.04]], [0.012, 0.012, 0.009], GOLD, g, 6, 6);
}

/** the whole statue number i on the platform (y = 0), facing +z */
function statue(s: Sculptor, id: ArhatId) {
  const L = LOOKS[id], ROCK = 0.44, at = (y: number, more: () => void = () => {}, z = -0.12, x = 0) => s.put([x, y, z], 0, 1, () => { monk(s, L); more(); }), standAt = 0.9;
  const base = (seed: number, r = 0.52) => s.put([0, 0.12, 0], 0, 1, () => rock(s, r, 0.12, seed));
  switch (id) {
    case 'joy': base(1, 0.42); at(standAt); break;
    case 'bowl': base(2, 0.42); at(standAt, () => { s.lathe([[0.001, 0], [0.07, 0.004], [0.14, 0.05], [0.165, 0.11], [0.155, 0.14], [0.14, 0.14], [0.135, 0.09], [0.001, 0.03]], 0x3a2c26, { gloss: 0.9, at: [0, 1.165, 0.12] }, 24); s.ring(0.152, 0.008, GOLD, [0, 1.305, 0.12], [Math.PI / 2, 0, 0], {}, 26); }); break;
    case 'pagoda': base(3, 0.42); at(standAt, () => s.put([0.265, 0.362, 0.435], 0, 1.05, () => littlePagoda(s))); break;
    case 'still': s.put([0, ROCK, 0], 0, 1, () => rock(s, 0.46, ROCK, 4, undefined, 0.74)); at(ROCK + 0.05); break;
    case 'heart': s.put([0, ROCK, 0], 0, 1, () => rock(s, 0.46, ROCK, 5, undefined, 0.74)); at(ROCK + 0.05, () => { s.put([0, 0.3, 0.2], 0, 1.25, () => tinyBuddha(s)); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; s.rod([Math.sin(a) * 0.145, 0.4 + Math.cos(a) * 0.145, 0.165], [Math.sin(a) * 0.18, 0.4 + Math.cos(a) * 0.18, 0.165], 0.004, GOLD, { gloss: 1 }, 0.001, 5); } }); break;
    case 'reach': base(6, 0.42); at(standAt); break;
    case 'deer': s.put([0, 0, -0.06], 0, 0.86, () => { borrow(s, animal('deer').g, (c) => { c.lerp(col(0xf6f2e8), c.r > c.b * 1.25 && c.r > 0.25 ? 0.72 : 0); }); }); s.put([0, 0.75, -0.12], 0, 0.88, () => monk(s, L)); break;
    case 'lion': s.put([-0.16, ROCK, 0], 0, 1, () => rock(s, 0.46, ROCK, 8, undefined, 0.74)); at(ROCK + 0.05, undefined, -0.12, -0.16); s.put([0.5, 0, 0.32], -0.35, 1.08, () => cub(s)); break;
    case 'dragon': s.put([0, ROCK, 0], 0, 1, () => rock(s, 0.46, ROCK, 9, undefined, 0.74)); at(ROCK + 0.05, () => { s.ball(0.056, 0xfff4d8, [-0.43, 1.105, 0.25], [1, 1, 1], { gloss: 1 }, 16); for (let i = 0; i < 5; i++) s.limb([[-0.43 + Math.cos(i * 1.26) * 0.04, 1.13, 0.25 + Math.sin(i * 1.26) * 0.04], [-0.43 + Math.cos(i * 1.26) * 0.06, 1.18, 0.25 + Math.sin(i * 1.26) * 0.06], [-0.43 + Math.cos(i * 1.26 + 0.5) * 0.025, 1.25, 0.25 + Math.sin(i * 1.26 + 0.5) * 0.025]], [0.014, 0.012, 0.001], 0xf0702a, {}, 6, 5); }); dragon(s); break;
    case 'tiger': s.put([-0.2, ROCK, 0], 0, 1, () => rock(s, 0.46, ROCK, 10, undefined, 0.74)); at(ROCK + 0.05, () => s.ring(0.09, 0.013, GOLD, [-0.345, 1.07, 0.2], [0, 0.5, 0]), -0.12, -0.2); s.put([0.45, 0, 0.36], 0.3, 1.1, () => tiger(s)); break;
    case 'river': { // a sampan on curling water
      const sea = drape([[0.02, 0.05, 0.03], [0.0, 0.82, 0.5]], { seg: 40, rows: 5, fold: 0.03, n: 13 }); s.add(sea, (x, _y, z, c) => { c.set(0x3f8fb0).lerp(col(0xeaf7f8), Math.sin(x * 26 + Math.sin(z * 20) * 2) > 0.72 ? 0.85 : 0); }, { gloss: 0.9 }); for (let i = 0; i < 9; i++) s.ring(0.06, 0.012, 0xeaf6f6, [-0.72 + i * 0.18, 0.045, 0.42 - Math.abs(i - 4) * 0.045], [0, 0, 0], { gloss: 0.4 }, 12);
      const hull: number[] = [], ix: number[] = []; for (let i = 0; i <= 16; i++) for (let k = 0; k <= 8; k++) { const u = i / 8 - 1, a = (k / 8 - 0.5) * Math.PI, w = 0.24 * Math.sqrt(Math.max(0, 1 - u * u * 0.92)); hull.push(u * 0.82, 0.24 + u * u * 0.17 - Math.cos(a) * 0.17, Math.sin(a) * w); if (i < 16 && k < 8) { const q = i * 9 + k; ix.push(q, q + 9, q + 1, q + 9, q + 10, q + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(hull, 3)); g.setIndex(ix); g.computeVertexNormals(); s.add(g, (_x, y, _z, c) => { c.set(0x8a5a30).multiplyScalar(0.8 + 0.25 * Math.sin(y * 130)); });
      for (const e of [-1, 1]) s.limb([[-0.82, 0.42, 0], [-0.45, 0.3, e * 0.2], [0, 0.245, e * 0.243], [0.45, 0.3, e * 0.2], [0.82, 0.42, 0]], [0.016, 0.02, 0.02, 0.02, 0.016], 0x5f3a1e, {}, 20, 6); s.add(new THREE.BoxGeometry(1.0, 0.02, 0.36), 0x9c6c3c, { at: [0, 0.16, 0] });
      s.put([0.05, 0.93, -0.02], 0, 0.94, () => { monk(s, L); s.rod([-0.62, -0.78, 0.5], [-0.12, 1.05, 0.33], 0.014, 0x7a4e28); s.add(new THREE.SphereGeometry(1, 10, 7), 0x7a4e28, { at: [-0.65, -0.86, 0.51], scale: [0.055, 0.15, 0.016], rot: [0, 0, -0.27] }); s.add(new THREE.BoxGeometry(0.26, 0.3, 0.13), 0x8a5a2c, { kind: PATCH, at: [0, 0.42, -0.26] }); for (let i = 0; i < 4; i++) s.rod([-0.1 + i * 0.066, 0.5, -0.26], [-0.1 + i * 0.066, 0.66 + (i % 2) * 0.03, -0.26], 0.026, i % 2 ? 0xe9d9a8 : 0xc9a14a, { gloss: 0.1 }); }); break; }
    case 'elephant': s.put([0, 0, -0.06], 0, 1, () => elephant(s)); s.put([0, 0.76, -0.12], 0, 0.86, () => { monk(s, L); s.put([-0.03, 0.42, 0.42], [-0.9, 0.1, 0], 1, () => { s.add(new THREE.BoxGeometry(0.2, 0.012, 0.13), 0xf6ecd0); s.add(new THREE.BoxGeometry(0.21, 0.01, 0.14), 0x2f4f8a, { at: [0, -0.01, 0] }); for (let i = -4; i <= 4; i++) s.add(new THREE.BoxGeometry(0.006, 0.003, 0.1), INK, { at: [i * 0.021, 0.007, 0] }); }); }); break;
    case 'think': s.put([0, ROCK, 0], 0, 1, () => rock(s, 0.46, ROCK, 13, undefined, 0.74)); at(ROCK + 0.05); break;
    case 'ear': s.put([0, ROCK, 0], 0, 1, () => rock(s, 0.46, ROCK, 14, undefined, 0.74)); at(ROCK + 0.05, () => { s.rod([-0.235, 0.85, 0.07], [-0.13, 0.845, 0.045], 0.004, GOLD, { gloss: 1 }); s.ball(0.008, GOLD, [-0.235, 0.85, 0.07], [1, 1, 1], { gloss: 1 }, 6); }); break;
    case 'sack': s.put([0, ROCK, 0], 0, 1, () => rock(s, 0.46, ROCK, 15, undefined, 0.74)); at(ROCK + 0.05, () => { const cloth = 0xe6d9b4; s.ball(0.3, (x, y, z, c) => { c.set(cloth).multiplyScalar(0.92 + 0.08 * Math.sin(x * 30 + y * 22 + z * 14)); }, [0.38, 0.28, -0.3], [1.05, 1.1, 0.85], {}, 18); s.limb([[0.4, 0.55, -0.2], [0.41, 0.64, -0.04], [0.4, 0.7, 0.1], [0.41, 0.755, 0.15], [0.42, 0.775, 0.18]], [0.12, 0.05, 0.036, 0.055, 0.012], cloth, {}, 9, 10); s.ring(0.045, 0.012, 0xb8322a, [0.405, 0.67, 0.02], [1.0, 0, 0]); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; s.ball(0.017, 0x6a2a1a, [-0.38 + Math.sin(a) * 0.075, 0.1 + Math.cos(a) * 0.1, 0.45 + Math.sin(a) * 0.02], [1, 1, 1], { gloss: 1 }, 7); } }); break;
    case 'banana': s.put([0, ROCK, 0], 0, 1, () => rock(s, 0.46, ROCK, 16, undefined, 0.74)); s.limb([[0.3, 0.1, -0.42], [0.28, 0.6, -0.46], [0.24, 0.95, -0.46]], [0.075, 0.06, 0.035], (_x, y, _z, c) => { c.set(0x9aa85a).multiplyScalar(0.85 + 0.15 * Math.sin(y * 70)); }, {}, 10, 9); for (const [t, b, w] of [[[-0.62, 1.38, -0.2], 0.55, 0.17], [[-0.14, 1.9, -0.34], 0.25, 0.18], [[0.4, 1.86, -0.3], 0.3, 0.17], [[0.74, 1.3, -0.12], 0.6, 0.15], [[0.68, 0.72, 0.0], 0.55, 0.12]] as [V3, number, number][]) plantain(s, [0.24, 0.9, -0.46], t, b, w); at(ROCK + 0.05); break;
    case 'brows': base(17, 0.44); at(standAt, () => { const wh: Tint = (_x, y, _z, c) => { c.set(OLD).multiplyScalar(0.92 + 0.08 * Math.sin(y * 80)); }; for (const e of [-1, 1]) for (let i = 0; i < 3; i++) s.limb([[e * (0.07 + i * 0.017), 0.915, 0.165 - i * 0.012], [e * (0.135 + i * 0.012), 0.87, 0.175 - i * 0.012], [e * (0.15 + i * 0.01), 0.68, 0.19], [e * (0.14 + i * 0.012), 0.44 + i * 0.04, 0.235], [e * (0.135 + i * 0.01), 0.27 + i * 0.06, 0.25]], [0.007, 0.0115, 0.0105, 0.008, 0.001], wh, {}, 16, 6); s.limb([[-0.4, -0.78, 0.42], [-0.35, -0.2, 0.41], [-0.38, 0.45, 0.4], [-0.35, 1.0, 0.39], [-0.42, 1.2, 0.4], [-0.52, 1.17, 0.42], [-0.5, 1.05, 0.42]], [0.022, 0.019, 0.021, 0.022, 0.026, 0.022, 0.01], (_x, y, _z, c) => { c.set(0x6f4a2a).multiplyScalar(0.8 + 0.25 * Math.sin(y * 38)); }, {}, 30, 8); s.ball(0.036, 0x7a5230, [-0.365, 0.72, 0.4], [1, 0.8, 1]); s.limb([[-0.4, 1.12, 0.41], [-0.4, 0.98, 0.45]], [0.003, 0.003], 0xb8322a, {}, 3, 5); s.ball(0.046, 0xc98a3a, [-0.4, 0.9, 0.45], [1, 1, 1], { gloss: 0.6 }); s.ball(0.03, 0xc98a3a, [-0.4, 0.955, 0.45], [1, 1, 1], { gloss: 0.6 }); }); break;
    case 'gate': base(18, 0.44); at(standAt, () => khakkhara(s, [-0.4, -0.78, 0.38], [-0.4, 0.95, 0.38], 1.15)); break;
  }
}

export interface Stand { x: number; z: number; yaw: number }
/** all the statues as one mesh, standing on a platform top at height y */
export function sculptArhats(spots: Stand[], y: number) {
  const s = new Sculptor(); ARHATS.forEach((id, i) => { s.id = i; const p = spots[i]; s.put([p.x, y, p.z], p.yaw, 0.98, () => statue(s, id)); });
  return { mesh: s.mesh('arhats'), light: (i: number) => s.light(i) };
}
