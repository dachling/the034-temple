import * as THREE from 'three';
import type { Built } from './architecture';
import { Tex } from './textures';
import { type Ring } from './figure';
import { B, FA, SH, SKIRT, TH, UA, skinned, solve, type Body, type Stance } from './fighter';
import { Sculptor, col, drape, hand, head, type Tint, type V3 } from './statue';

// 竹林论剑 the swordsmen of the bamboo forest (owner, 2026-12-27, who asked for the mood of two well-known film scenes): an old
// master and a young swordswoman trade stances on bending bamboo, then four guardians in green slide down the stalks and plant
// a ring of poles round them. Original people, costumes, moves and names; wooden swords, nobody is touched, and all bow at the end.
// Everything follows one timeline worked out from the clock alone; only the spring of the bamboo is simulated.

type Names = Record<string, string>;
const N = (zs: string, zt: string, en: string, ms: string, ko: string, ja: string): Names => ({ 'zh-Hans': zs, 'zh-Hant': zt, en, ms, ko, ja });
const { smoothstep, clamp, lerp } = THREE.MathUtils;

// ---- the bamboo they fight on -------------------------------------------------------------------------------------------
const H = 9.6, STALKS: [number, number][] = [[-2.5, 0.3], [2.5, 0.3], [-1.3, -2.4], [1.5, -2.3], [-4.3, -0.9], [4.3, -0.9], [-3.3, -3.9], [3.5, -3.8]];
/** where a stalk bent by (bx, bz) at its tip passes height y */
const along = (i: number, y: number, bend: Float32Array, o: THREE.Vector3) => { const f = Math.pow(clamp(y / H, 0, 1), 1.8), bx = bend[i * 2], bz = bend[i * 2 + 1]; return o.set(STALKS[i][0] + bx * f, y - (bx * bx + bz * bz) * f * 0.055, STALKS[i][1] + bz * f); };

// ---- stances ------------------------------------------------------------------------------------------------------------
const STAND: Stance = { h: [0, 0.88, 0], t: [0, 0, 0], lf: [0.12, 0, 0.03], rf: [-0.12, 0, -0.03], lh: [0.24, -0.3, 0.12], rh: [-0.28, -0.24, 0.12], b: [-0.15, -0.75, 0.6], l: [0, 1, 0], lu: [0, 0, 1], hd: [0, 0], k: 0 };
const st = (o: Partial<Stance>): Stance => ({ ...STAND, ...o });
const PERCH = st({ h: [0.02, 0.84, 0], rf: [0, 0, 0], lf: [0.1, 0.44, 0.12], t: [0.25, 0.02, -0.06], rh: [-0.5, 0.16, 0.14], b: [-0.7, 0.45, 0.6], lh: [0.5, 0.24, 0.06] });
const POINT = st({ h: [0, 0.76, 0.04], rf: [0, 0, 0], lf: [0.1, 0.5, -0.3], t: [0.5, 0.14, 0], rh: [-0.04, 0.12, 0.52], b: [0, 0.08, 1], lh: [0.42, 0.3, -0.2] });
const COIL = st({ h: [0, 0.5, -0.06], rf: [-0.02, 0, 0.03], lf: [0.05, 0.02, -0.05], t: [-0.4, 0.42, 0], rh: [-0.3, 0.02, 0.2], b: [-0.2, 0.9, -0.3], lh: [0.3, 0.02, 0.3], hd: [0, -0.3] });
const GLIDE = st({ h: [0, 0.95, 0], t: [0.2, 0.85, 0], lf: [0.09, 0.5, -0.62], rf: [-0.09, 0.78, -0.5], rh: [-0.1, 0.34, 0.42], b: [0.1, 0.55, 0.85], lh: [0.5, 0.1, -0.12], hd: [0, -0.6] });
const SWEEPDOWN = st({ h: [0, 0.98, 0], t: [0, -0.1, 0], lf: [0.1, 0.32, 0.18], rf: [-0.08, 0.04, -0.12], rh: [-0.56, 0.3, 0], b: [-0.85, 0.5, 0], lh: [0.56, 0.3, 0], hd: [0, 0.25] });
const CROUCH = st({ h: [0, 0.52, 0], t: [0, 0.3, 0], lf: [0.24, 0, 0.2], rf: [-0.24, 0, -0.14], rh: [-0.42, 0, 0.1], b: [-0.7, 0.3, -0.5], lh: [0.24, 0.1, 0.34], hd: [0, -0.2] });
const READY = st({ h: [0, 0.74, -0.03], t: [0.3, 0.05, 0], lf: [0.18, 0, 0.3], rf: [-0.2, 0, -0.26], rh: [-0.3, 0.24, 0.06], b: [0.12, 0.35, 0.95], lh: [0.12, 0.08, 0.44] });
const LUNGE = st({ h: [0, 0.64, 0.16], t: [0.5, 0.2, 0], lf: [0.16, 0, 0.52], rf: [-0.18, 0, -0.48], rh: [-0.04, 0.04, 0.54], b: [0.05, 0.06, 1], lh: [0.46, 0.26, -0.26] });
const PARRY = st({ h: [0, 0.7, -0.08], t: [-0.3, -0.06, 0], lf: [0.18, 0, 0.26], rf: [-0.22, 0, -0.3], rh: [0.02, 0.16, 0.42], b: [0.35, 0.95, 0.1], lh: [0.36, 0.02, 0.08] });
const SPIN = st({ h: [0, 0.8, 0], t: [0.2, 0, 0], lf: [0.12, 0, 0.1], rf: [-0.1, 0.24, -0.16], rh: [-0.56, 0.14, 0.12], b: [-1, 0.08, 0.1], lh: [0.56, 0.14, 0.1] });
const SALUTE = st({ rh: [-0.06, 0, 0.34], b: [0.25, 1, 0.1], lh: [0.06, 0, 0.36] }), BOW = st({ ...SALUTE, t: [0, 0.62, 0], hd: [0, 0.2] });
// the guardians: the long bamboo staff is in the right hand
const CLING = st({ h: [0, 0.8, 0.06], lf: [0.05, 0.36, 0.3], rf: [-0.05, 0.1, 0.3], lh: [0.03, 0.3, 0.32], rh: [-0.34, 0.0, 0.16], b: [-0.12, 1, -0.1], t: [0, 0.06, 0], hd: [0, 0.25] });
const SLIDE = st({ ...CLING, h: [0, 0.68, 0.0], lf: [0.05, 0.5, 0.3], rf: [-0.05, 0.3, 0.3], rh: [-0.46, 0.34, 0], b: [-0.6, 0.8, 0], hd: [0, 0.4] });
const HURL = st({ ...CLING, rh: [-0.14, 0.42, 0.44], b: [0.05, 0.4, 0.9], t: [0.3, 0.2, 0] }), COCK = st({ ...CLING, rh: [-0.42, 0.44, -0.16], b: [0.05, 0.2, 1], t: [-0.4, -0.06, 0] });
const STAFF = st({ h: [0, 0.7, 0], t: [0.35, 0.06, 0], lf: [0.2, 0, 0.28], rf: [-0.22, 0, -0.26], rh: [-0.2, -0.04, 0.2], b: [0.1, 0.14, 1], lh: [0.14, -0.02, 0.5] });
const JAB = st({ ...STAFF, h: [0, 0.62, 0.14], t: [0.5, 0.2, 0], lf: [0.18, 0, 0.5], rf: [-0.2, 0, -0.46], rh: [-0.08, 0.0, 0.42], lh: [0.12, 0.02, 0.56] });
const REEL = st({ h: [0, 0.62, -0.2], t: [0, -0.35, 0], lf: [0.2, 0, 0.3], rf: [-0.2, 0, -0.3], rh: [-0.4, 0.3, 0.1], b: [-0.6, 0.8, 0], lh: [0.42, 0.3, 0.1] });

// ---- the story ----------------------------------------------------------------------------------------------------------
/** a place: on stalk s at height y, or on the ground (g); guardians use their own stalk (s: -1) and ring of radius r */
interface Place { s?: number; y?: number; g?: [number, number]; r?: number }
type Look = 'other' | 'in' | 'out' | 'front';
interface Part { at: Place; p: Stance; look: Look; /** extra turns */ y: number }
interface Step { s: number; a?: Partial<Part>; c?: Partial<Part>; g?: Partial<Part>; arc?: [number, number, number]; snap?: boolean; hit?: boolean; act?: string; /** pull a stalk's tip */ pull?: Record<number, [number, number]> }
const on = (s: number, y: number): Place => ({ s, y }), gr = (x: number, z: number): Place => ({ g: [x, z] });
const UP = 5.0, MINE = (y: number): Place => ({ s: -1, y }), RINGR = (r: number): Place => ({ r });
const NAMES: Record<string, Names> = {
  tips: N('竹梢论剑', '竹梢論劍', 'Swords on the bamboo tips', 'Bertarung di pucuk buluh', '댓잎 끝의 검', '竹の梢の剣'),
  change: N('凌空换竹', '凌空換竹', 'Changing stalks in mid-air', 'Bertukar buluh di udara', '허공에서 대를 바꾸다', '宙で竹を替える'),
  bend: N('弯竹蓄势', '彎竹蓄勢', 'The bent bamboo gathers its strength', 'Buluh melentur menghimpun tenaga', '휘어 힘을 모으는 대', 'しなう竹、力をためる'),
  leaf: N('落叶无声', '落葉無聲', 'Down like a falling leaf', 'Turun bagai daun gugur', '낙엽처럼 소리 없이', '落ち葉のごとく'),
  green: N('绿竹天降', '綠竹天降', 'Green guardians from above', 'Pengawal hijau dari atas', '위에서 내려온 푸른 수호자', '天より降る緑の守り手'),
  ring: N('修竹成阵', '修竹成陣', 'The ring of bamboo', 'Lingkaran buluh', '대나무 진', '竹の陣'),
  open: N('心定阵开', '心定陣開', 'A still mind opens the ring', 'Minda tenang membuka lingkaran', '마음이 고요하니 진이 열리다', '心しずまり陣ひらく'),
  touch: N('点到为止', '點到為止', 'Stop before the touch, and bow', 'Berhenti sebelum menyentuh, lalu tunduk', '닿기 전에 멈추고 절하다', '寸止め、そして一礼'),
};
const STORY: Step[] = [
  { act: 'tips', s: 1.2, a: { at: on(0, UP), p: PERCH, look: 'other', y: 0 }, c: { at: on(1, UP), p: PERCH, look: 'other', y: 0 }, g: { at: MINE(4.2), p: CLING, look: 'in', y: 0 } },
  { s: 2.4 }, { s: 0.8, a: { p: POINT } }, { s: 0.8, c: { p: POINT } }, { s: 1.3 }, { s: 0.5, a: { p: COIL }, c: { p: COIL } },
  { act: 'change', s: 0.62, a: { at: gr(-0.55, 0.45), p: GLIDE }, c: { at: gr(0.55, -0.2), p: GLIDE }, arc: [0, 0, 0], hit: true }, // meets high over the clearing (see `lift`)
  { s: 0.62, a: { at: on(1, UP + 0.3), p: PERCH }, c: { at: on(0, UP + 0.3), p: PERCH } }, { s: 1.6 }, { s: 0.45, a: { p: COIL }, c: { p: COIL } },
  { s: 0.6, a: { at: gr(0.5, -0.9), p: GLIDE }, c: { at: gr(-0.5, -0.3), p: GLIDE }, hit: true }, { s: 0.6, a: { at: on(3, UP), p: PERCH }, c: { at: on(2, UP), p: PERCH } }, { s: 1.4 },
  { act: 'bend', s: 0.9, a: { at: on(0, UP - 0.2), p: PERCH }, arc: [1.4, 0, 0] }, { s: 1.6, a: { p: COIL }, c: { p: POINT }, pull: { 0: [-4.6, 1.2] } }, { s: 1.2, pull: { 0: [-5.4, 1.4] } },
  { s: 0.75, a: { at: gr(-0.6, -1.4), p: { ...GLIDE }, y: 6.2832 }, c: { p: PARRY }, hit: true }, { s: 0.7, a: { at: on(3, UP + 0.2), p: PERCH, y: 6.2832 }, c: { at: on(1, UP), p: PERCH }, arc: [0.6, 1.2, 0] }, { s: 1.5 },
  { act: 'leaf', s: 2.0, a: { at: gr(-0.85, 0.5), p: SWEEPDOWN, y: 6.2832 * 2 }, c: { at: gr(0.85, 0.5), p: SWEEPDOWN, y: -6.2832 }, arc: [0.5, 0.5, 0] }, { s: 0.35, a: { p: CROUCH }, c: { p: CROUCH } }, { s: 0.7, a: { p: READY }, c: { p: READY } },
  { s: 0.25, a: { p: LUNGE }, c: { p: PARRY }, snap: true, hit: true }, { s: 0.5 }, { s: 0.35, a: { p: PARRY }, c: { p: READY } }, { s: 0.25, c: { p: LUNGE }, snap: true, hit: true }, { s: 0.5 }, { s: 0.5, a: { p: READY }, c: { p: READY } }, { s: 0.6 },
  { act: 'green', s: 0.8, a: { at: gr(-0.3, 0.1), look: 'out' }, c: { at: gr(0.3, 0.1), look: 'out' }, g: { p: SLIDE } }, { s: 1.0, g: { at: MINE(2.6) } }, { s: 0.7, g: { p: COCK } },
  { act: 'ring', s: 0.35, g: { p: HURL }, snap: true }, { s: 1.5, a: { p: PARRY }, c: { p: PARRY } }, { s: 0.7, g: { at: MINE(0.02), p: SLIDE } }, { s: 0.6, g: { at: RINGR(3.0), p: STAFF }, arc: [0, 0, 0.5] }, { s: 0.7 },
  { s: 0.25, g: { at: RINGR(2.75), p: JAB }, a: { p: PARRY }, c: { p: PARRY }, snap: true, hit: true }, { s: 0.6, g: { at: RINGR(3.0), p: STAFF }, a: { y: 3.1416 * 4, p: READY }, c: { y: 0, p: READY } }, { s: 0.25, g: { at: RINGR(2.75), p: JAB }, a: { p: PARRY }, c: { p: PARRY }, snap: true, hit: true }, { s: 0.6, g: { at: RINGR(3.0), p: STAFF } },
  { act: 'open', s: 1.5, a: { p: st({ h: [0, 0.84, 0], rh: [-0.1, -0.1, 0.34], b: [0, 1, 0.05], lh: [0.1, 0.0, 0.32] }) }, c: { p: st({ h: [0, 0.84, 0], rh: [-0.1, -0.1, 0.34], b: [0, 1, 0.05], lh: [0.1, 0.0, 0.32] }) } }, { s: 1.0 },
  { s: 0.9, a: { p: SPIN, y: 3.1416 * 6 }, c: { p: SPIN, y: 6.2832 }, g: { at: RINGR(3.5), p: REEL }, hit: true }, { s: 0.8, a: { p: READY }, c: { p: READY }, g: { at: RINGR(3.3), p: STAFF } }, { s: 0.6 },
  { act: 'touch', s: 0.9, a: { at: gr(-0.95, 0.7), look: 'other', p: SALUTE }, c: { at: gr(0.95, 0.7), look: 'other', p: SALUTE }, g: { p: { ...SALUTE, b: [0.1, 1, 0.05] } } }, { s: 1.0, a: { p: BOW }, c: { p: BOW }, g: { p: { ...BOW, b: [0.1, 1, 0.05] } } }, { s: 0.7 }, { s: 0.9, a: { p: SALUTE }, c: { p: SALUTE }, g: { p: { ...SALUTE, b: [0.1, 1, 0.05] } } }, { s: 1.0 },
  { s: 0.4, a: { p: COIL }, c: { p: COIL }, g: { p: { ...COIL, b: [0.1, 1, 0] } } }, { s: 1.0, a: { at: on(0, UP), p: PERCH }, c: { at: on(1, UP), p: PERCH }, g: { at: MINE(4.2), p: CLING, look: 'in' }, arc: [1.2, 1.2, 1.0] },
];
interface Whole { at: number; s: number; a: Part; c: Part; g: Part; arc: V3; snap: boolean; hit: boolean; pull: Record<number, [number, number]>; act: string }
const LINE: Whole[] = (() => {
  let a: Part = { at: on(0, UP), p: PERCH, look: 'other', y: 0 }, c: Part = { ...a, at: on(1, UP) }, g: Part = { at: MINE(4.2), p: CLING, look: 'in', y: 0 }, t = 0, act = 'tips';
  return STORY.map((q) => { a = { ...a, ...q.a }; c = { ...c, ...q.c }; g = { ...g, ...q.g }; t += q.s; act = q.act ?? act; return { at: t, s: q.s, a, c, g, arc: q.arc ?? [0, 0, 0], snap: !!q.snap, hit: !!q.hit, pull: q.pull ?? {}, act }; });
})();
const ROUND = LINE[LINE.length - 1].at, IDS = Object.keys(NAMES), begins = (id: string) => { const i = LINE.findIndex((q) => q.act === id); return LINE[i].at - LINE[i].s; };
const HITS = LINE.filter((q) => q.hit).map((q) => q.at), RING_AT = begins('ring') + 0.2, OPEN_AT = begins('open') + 2.75, MID = [LINE.findIndex((q) => q.act === 'change'), LINE.findIndex((q) => q.act === 'change') + 4, LINE.findIndex((q) => q.act === 'bend') + 3];

// ---- the people ---------------------------------------------------------------------------------------------------------
type Role = 'elder' | 'maiden' | 'guard';
function person(role: Role): Body {
  const s = new Sculptor(); s.shine = 0.04; const old = role === 'elder', girl = role === 'maiden', guard = role === 'guard';
  const robe = old ? 0xe9edf0 : girl ? 0xf4e9ea : 0x5f9c57, robe2 = old ? 0xc6d2da : girl ? 0xe4c9cf : 0x47814a, trim = old ? 0x4f7793 : girl ? 0xb45a72 : 0x9fbf5a, sash = old ? 0x3d6480 : girl ? 0xa84660 : 0x23402c, under = guard ? 0x3b6247 : 0xf6f3ec, skin = old ? 0xdba985 : girl ? 0xf0c8aa : 0xd8a67f, slim = girl ? 0.92 : 1;
  const cloth: Tint = (x, y, z, c) => { c.set(robe).lerp(col(robe2), 0.45 + 0.45 * Math.sin(x * 19 + y * 11 + z * 15)); };
  const T: Ring[] = [[0.5, 0.066, 0.072], [0.45, 0.165 * slim, 0.1], [0.38, 0.21 * slim, 0.128 * slim], [0.22, 0.19 * slim, 0.14 * slim], [0.06, 0.166 * slim, 0.126 * slim], [-0.1, 0.182 * slim, 0.14 * slim]];
  s.id = B.chest; s.add(drape(T, { seg: 28, rows: 12, fold: 0.008, n: 7 }), cloth); s.limb([[0, 0.44, 0], [0, 0.58, 0.012]], [0.058 * slim, 0.05 * slim], skin, {}, 3, 11); s.add(drape(T, { a0: -0.45, a1: 0.45, seg: 8, rows: 6, out: 0.004, bottom: (a) => 0.32 + 0.2 * Math.abs(a) }), under);
  for (const e of [-1, 1]) s.limb([[e * 0.072, 0.5, 0.05], [e * 0.096, 0.42, 0.118], [e * 0.04, 0.28, 0.15 * (girl ? 0.96 : 1)], [-0.05, 0.12, 0.146 * slim]], [0.02, 0.025, 0.025, 0.022], trim, {}, 12, 6);
  s.id = B.hips; s.add(drape([[0.15, 0.176 * slim, 0.136 * slim], [0.0, 0.192 * slim, 0.15 * slim]], { seg: 28, rows: 3, out: 0.008 }), sash); s.ball(0.15, under, [0, -0.02, 0], [1.1 * slim, 0.8, 0.86 * slim]); s.ball(0.03, sash, [0.05, 0.07, 0.155 * slim], [1.2, 1, 0.8]);
  s.id = B.tails; for (const e of [0, 1]) s.limb([[0.05 + e * 0.02, 0.05, 0.16], [0.07 + e * 0.05, -0.18, 0.2], [0.05 + e * 0.08, -0.46, 0.2]], [0.016, 0.026, 0.03], sash, {}, 9, 6);
  s.id = SKIRT; const len = guard ? -0.44 : -0.7, K: Ring[] = [[0.04, 0.19 * slim, 0.148 * slim], [-0.1, 0.21, 0.168], [len, guard ? 0.29 : 0.35, guard ? 0.26 : 0.31]]; s.add(drape(K, { a0: 0.12, a1: Math.PI * 2 - 0.12, seg: 50, rows: 13, fold: 0.032, n: 9 }), cloth); s.add(drape(K, { a0: 0.12, a1: Math.PI * 2 - 0.12, seg: 50, rows: 2, out: 0.005, fold: 0.032, n: 9, top: () => len + 0.035 }), trim);
  const wide = guard ? 0 : 1;
  for (const [e, u, f, th, sh] of [[1, B.uaL, B.faL, B.thL, B.shL], [-1, B.uaR, B.faR, B.thR, B.shR]]) {
    s.id = u; s.ball(0.084, cloth, [-e * 0.012, -0.016, 0], [1.05, 0.9, 1.02], {}, 14); s.limb([[0, 0, 0], [0, -UA * 0.6, 0], [0, -UA, 0]], [0.086, 0.078, 0.076], cloth, { fold: 0.05 }, 8, 14); s.ball(0.077, cloth, [0, -UA, 0], [1, 1, 1], {}, 12);
    s.id = f; if (wide) { s.limb([[0, 0, 0], [0, -FA * 0.45, 0], [0, -FA * 0.8, 0]], [0.076, 0.098, 0.128], cloth, { fold: 0.05 }, 8, 14); s.limb([[0, -FA * 0.76, 0], [0, -FA * 0.84, 0]], [0.13, 0.133], trim, {}, 2, 14); s.limb([[0, -FA * 0.3, -0.04], [0, -FA * 0.7, -0.13], [0, -FA * 0.9, -0.26]], [0.07, 0.095, 0.03], cloth, { fold: 0.05 }, 7, 10); s.limb([[0, -FA * 0.3, 0], [0, -FA, 0]], [0.044, 0.03], skin, {}, 5, 9); }
    else { s.limb([[0, 0, 0], [0, -FA * 0.45, 0], [0, -FA * 0.86, 0]], [0.072, 0.056, 0.044], cloth, { fold: 0.04 }, 8, 12); for (let i = 0; i < 4; i++) s.ring(0.054 - i * 0.003, 0.005, trim, [0, -FA * (0.5 + i * 0.1), 0], [Math.PI / 2 + (i % 2 ? 0.25 : -0.25), 0, 0], { gloss: 0 }, 12); s.limb([[0, -FA * 0.8, 0], [0, -FA, 0]], [0.036, 0.031], skin, {}, 3, 9); }
    hand(s, [0, -FA, 0], [0, -1, 0], [-e, 0, 0], e > 0 ? (guard ? 'hold' : 'point') : 'hold', -e, skin, girl ? 0.92 : 1.02);
    s.id = th; s.ball(0.1 * slim, under, [0, 0, 0], [1, 1, 1], {}, 12); s.limb([[0, 0, 0], [0, -TH * 0.5, 0], [0, -TH, 0]], [0.098 * slim, 0.088 * slim, 0.074], under, { fold: 0.05 }, 9, 13); s.ball(0.075, under, [0, -TH, 0], [1, 1, 1], {}, 12);
    s.id = sh; s.limb([[0, 0, 0], [0, -SH * 0.4, 0], [0, -SH * 0.66, 0]], [0.073, 0.07, 0.056], under, { fold: 0.04 }, 8, 12); s.limb([[0, -SH * 0.5, 0], [0, -SH, 0]], [0.06, 0.045], guard ? 0x23402c : 0xd9d5cb, {}, 6, 10); s.ball(0.052, guard ? 0x1d2a20 : old ? 0x2c3a48 : 0x8c3f55, [0, -SH - 0.015, 0.05], [0.84, 0.62, 1.9], {}, 12); s.ball(0.048, 0xe9e4d8, [0, -SH - 0.035, 0.05], [0.95, 0.33, 2.1], {}, 11);
  }
  s.id = B.head; s.put([0, 0.165, 0.03], 0, girl ? 0.8 : 0.86, () => {
    const hair = old ? 0xb9bcc0 : 0x1c1716, strand: Tint = (x, y, z, c) => { c.set(hair).multiplyScalar(0.86 + 0.2 * Math.abs(Math.sin(x * 60 + z * 40 + y * 9))); };
    head(s, { skin, hair, brow: old ? 0xa3a5a8 : 0x211b19, bushy: old ? 0.6 : 0.05, age: old ? 0.75 : 0, eyes: 'open', smile: old ? 0.25 : 0.12, fat: old ? -0.3 : girl ? 0.1 : 0, beard: old ? 'long' : undefined, beardColour: 0xc9ccd0, serene: girl, lip: girl ? 0xc4606a : undefined });
    // hair close to the scalp, open over the face, drawn up into a knot
    s.add(drape([[0.183, 0.012, 0.014], [0.165, 0.07, 0.08], [0.125, 0.112, 0.132], [0.06, 0.137, 0.16], [-0.02, 0.137, 0.162], [-0.1, 0.112, 0.135]], { a0: 0.86, a1: Math.PI * 2 - 0.86, seg: 40, rows: 14 }), strand); s.add(drape([[0.183, 0.012, 0.014], [0.165, 0.07, 0.085], [0.13, 0.108, 0.134], [0.098, 0.125, 0.152]], { a0: -0.9, a1: 0.9, seg: 20, rows: 7, bottom: (q) => 0.098 - 0.02 * Math.abs(q) }), strand);
    if (guard) { s.lathe([[0.001, 0.2], [0.07, 0.186], [0.118, 0.142], [0.148, 0.085], [0.152, 0.055]], 0x2c5f3a, { scale: [0.95, 1, 1.1], at: [0, 0.004, -0.006], rot: [-0.12, 0, 0] }, 26); s.ring(0.146, 0.009, 0x9fbf5a, [0, 0.062, -0.004], [Math.PI / 2 - 0.12, 0, 0], { gloss: 0, scale: [0.95, 1.1, 1] }, 28); for (const e of [-1, 1]) s.limb([[e * 0.02, 0.05, -0.165], [e * 0.05, -0.06, -0.2], [e * 0.08, -0.2, -0.19]], [0.012, 0.022, 0.018], 0x2c5f3a, {}, 7, 5); }
    else { s.ball(0.05, strand, [0, 0.215, -0.045], [1, 0.95, 1], {}, 12); s.ring(0.036, 0.009, old ? 0x4f7793 : 0xd9a441, [0, 0.182, -0.04], [Math.PI / 2, 0, 0], {}, 16); s.rod([-0.085, 0.212, -0.045], [0.085, 0.222, -0.045], 0.006, old ? 0x7a5a38 : 0xd9a441, { gloss: 0.6 }); }
    if (girl) { for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; s.limb([[u * 0.1, 0.02, -0.14 + u * u * 0.05], [u * 0.12, -0.14, -0.185 + u * u * 0.05], [u * 0.11, -0.34, -0.2 + u * u * 0.03], [u * 0.07, -0.56 + u * u * 0.08, -0.17]], [0.026, 0.034, 0.03, 0.004], strand, {}, 10, 6); } for (const e of [-1, 1]) s.limb([[e * 0.112, 0.08, 0.07], [e * 0.13, -0.03, 0.055], [e * 0.122, -0.17, 0.05]], [0.012, 0.011, 0.003], strand, {}, 8, 5); }
  });
  s.id = B.right; if (guard) { s.rod([0, -0.75, 0], [0, 1.0, 0], 0.017, 0x7fa04a, { gloss: 0.5 }, 0.015); for (let i = 0; i < 6; i++) s.ring(0.0175, 0.003, 0x55752f, [0, -0.6 + i * 0.29, 0], [Math.PI / 2, 0, 0], { gloss: 0.3 }, 10); }
  else { const wood = old ? 0x8a5a34 : 0xa8743f; s.rod([0, -0.1, 0], [0, 0.07, 0], 0.013, 0x3a2418, { gloss: 0.3 }); s.add(new THREE.BoxGeometry(0.1, 0.022, 0.03), trim, { at: [0, 0.08, 0], gloss: 0.6 }); s.add(new THREE.CylinderGeometry(0.012, 0.022, 0.76, 4), wood, { at: [0, 0.47, 0], scale: [1, 1, 0.36], gloss: 0.5 }); s.ball(0.018, trim, [0, -0.115, 0]); for (let i = 0; i < 5; i++) s.limb([[0, -0.12, 0], [0.012 * (i - 2), -0.19, 0.008], [0.018 * (i - 2), -0.3, 0]], [0.005, 0.005, 0.002], trim, {}, 4, 4); } // wooden practice swords with a tassel
  return skinned(s, 'bamboo-' + role);
}

const mixS = (o: Stance, A: Stance, C: Stance, u: number) => { for (const q of ['h', 't', 'lf', 'rf', 'lh', 'rh', 'b', 'l', 'lu'] as const) for (let i = 0; i < 3; i++) o[q][i] = lerp(A[q][i], C[q][i], u); o.hd[0] = lerp(A.hd[0], C.hd[0], u); o.hd[1] = lerp(A.hd[1], C.hd[1], u); o.k = lerp(A.k, C.k, u); };
const fresh = (): Stance => ({ h: [0, 0, 0], t: [0, 0, 0], lf: [0, 0, 0], rf: [0, 0, 0], lh: [0, 0, 0], rh: [0, 0, 0], b: [0, 1, 0], l: [0, 1, 0], lu: [0, 0, 1], hd: [0, 0], k: 0 });

export function bambooDuel(p: Record<string, any>): Built {
  const g = new THREE.Group(); g.userData.lod = p.lod ?? 46; g.userData.dynamic = true; const calmQ = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false }, NS = STALKS.length;
  // eight tall stalks that bend under a foot: one draw, bent in the shader exactly as `along` says
  const parts: number[][] = [[], [], []], idx: number[] = [], RR = 7, RY = 30, c0 = new THREE.Color();
  for (let j = 0; j <= RY; j++) { const y = (j / RY) * H, r = lerp(0.085, 0.03, y / H) * (j % 3 === 0 ? 1.13 : 1); for (let i = 0; i <= RR; i++) { const a = (i / RR) * Math.PI * 2; parts[0].push(Math.sin(a) * r, y, Math.cos(a) * r); parts[1].push(Math.sin(a), 0, Math.cos(a)); c0.set(j % 3 === 0 ? 0xb9c98a : 0x6f9a3f).lerp(col(0x9db658), (y / H) * 0.5); parts[2].push(c0.r, c0.g, c0.b); if (j < RY && i < RR) { const q = j * (RR + 1) + i, w = q + RR + 1; idx.push(q, q + 1, w, q + 1, w + 1, w); } } }
  for (let i = 0; i < 70; i++) { const y = 5.6 + ((i * 0.618) % 1) * 3.9, a = i * 2.4, L = 0.42 + (i % 4) * 0.09, d = 0.1 + (i % 5) * 0.13, sx = Math.sin(a), cz = Math.cos(a), W = 0.045, n = parts[0].length / 3, yy = y - 0.05, green = [0x4f8a3a, 0x6aa344, 0x3f7632][i % 3]; for (const [k, w, dy] of [[0, 0, 0], [0.45, W, -0.06], [0.45, -W, -0.06], [1, 0, -0.3]]) { parts[0].push(sx * (d + L * k) + cz * w, yy + dy, cz * (d + L * k) - sx * w); parts[1].push(0, 1, 0); c0.set(green).multiplyScalar(1.08 - k * 0.2); parts[2].push(c0.r, c0.g, c0.b); } idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(parts[0], 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(parts[1], 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(parts[2], 3)); sg.setIndex(idx);
  const bend = new Float32Array(NS * 2), vel = new Float32Array(NS * 2), bendA = new THREE.InstancedBufferAttribute(bend, 2); bendA.setUsage(THREE.DynamicDrawUsage); sg.setAttribute('bend', bendA);
  const sm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, emissive: 0x18290f }); sm.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 bend;').replace('#include <begin_vertex>', `#include <begin_vertex>\n  { float f = pow(clamp(position.y / ${H.toFixed(1)}, 0.0, 1.0), 1.8); transformed.xz += bend * f; transformed.y -= dot(bend, bend) * f * 0.055; }`); }; sm.customProgramCacheKey = () => 'bendybamboo';
  const stalks = new THREE.InstancedMesh(sg, sm, NS), m = new THREE.Matrix4(); STALKS.forEach(([x, z], i) => stalks.setMatrixAt(i, m.makeTranslation(x, 0, z))); stalks.frustumCulled = false; stalks.name = 'bendingBamboo'; g.add(stalks);
  // people: the four guardians share one body
  const mk = (body: Body, idx: number, role: 'a' | 'c' | 'g') => { const root = new THREE.Group(); root.add(body.mesh); g.add(root); return { ...body, root, idx, role, cur: fresh(), yaw: 0, tip0: new THREE.Vector3(), tip1: new THREE.Vector3() }; };
  const guard0 = person('guard'), twin = (): Body => { const bones = guard0.bones.map(() => new THREE.Bone()), mesh = new THREE.SkinnedMesh(guard0.mesh.geometry, guard0.mesh.material); bones.forEach((b) => { b.matrixAutoUpdate = false; mesh.add(b); }); mesh.bind(new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), new THREE.Matrix4()); mesh.name = guard0.mesh.name; mesh.frustumCulled = false; mesh.castShadow = true; return { mesh, bones }; };
  const A = mk(person('elder'), 0, 'a'), C = mk(person('maiden'), 1, 'c'), G = [guard0, twin(), twin(), twin()].map((b, i) => mk(b, i, 'g')), ALL = [A, C, ...G]; type Man = typeof A;
  // the ring of poles
  const NP = 12, pg = new THREE.CylinderGeometry(0.032, 0.038, 3.1, 7, 1); pg.translate(0, 1.55, 0); const poles = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: 0x86a84c, roughness: 0.5 }), NP); poles.frustumCulled = false; poles.castShadow = true; poles.name = 'bambooRing'; g.add(poles);
  // leaves that fall all the time and swirl when the swords meet
  const NL = 46, lg = new THREE.CircleGeometry(0.075, 6); lg.scale(1, 0.26, 1); lg.rotateX(-Math.PI / 2); const leaves = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), NL); for (let i = 0; i < NL; i++) leaves.setColorAt(i, col([0x7fae45, 0xa9b84a, 0x5d8f3a, 0xc9b24a][i % 4])); leaves.frustumCulled = false; leaves.name = 'bambooLeaves'; g.add(leaves);
  // ribbons of air behind the two swords
  const NT = 22, tp = new Float32Array(NT * 12), ta = new Float32Array(NT * 4), tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('a', new THREE.BufferAttribute(ta, 1)); tg.setIndex([0, 1].flatMap((k) => Array.from({ length: NT - 1 }, (_, i) => { const o = k * NT * 2 + i * 2; return [o, o + 1, o + 2, o + 1, o + 3, o + 2]; }).flat()));
  const trail = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute float a; varying float v; void main(){ v = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float v; void main(){ gl_FragColor = vec4(vec3(0.72, 0.92, 0.8) * v, v); }' })); trail.frustumCulled = false; g.add(trail);
  let tag: THREE.Sprite | null = null, tagText = '', clock = 0, now0 = -1, force = -1, step = 0, w0 = 0;

  const V = () => new THREE.Vector3(), P0 = V(), P1 = V(), Q = V(), q0 = new THREE.Quaternion(), e0 = new THREE.Euler(), size = V(), up = new THREE.Vector3(0, 1, 0), dir = V();
  const homeOf = (i: number) => 4 + i;
  /** where a place is just now; guardians hang on the outer side of their stalk */
  const spot = (w: Man, a: Place, o: THREE.Vector3) => { if (a.s !== undefined) { const i = a.s < 0 ? homeOf(w.idx) : a.s; along(i, a.y!, bend, o); if (w.role === 'g') { const d = Math.hypot(o.x, o.z) || 1; o.x += (o.x / d) * 0.3; o.z += (o.z / d) * 0.3; } } else if (a.r !== undefined) { const t = [[-1, 0.55], [1, 0.55], [-0.8, -0.75], [0.8, -0.75]][w.idx], d = Math.hypot(t[0], t[1]); o.set((t[0] / d) * a.r, 0, (t[1] / d) * a.r); } else o.set(a.g![0], 0, a.g![1]); return o; };
  const facing = (w: Man, look: Look, at: THREE.Vector3, other: THREE.Vector3) => look === 'front' ? 0 : look === 'other' ? Math.atan2(other.x - at.x, other.z - at.z) : look === 'in' ? Math.atan2(-at.x, -at.z) : w.role === 'a' ? -Math.PI / 2 - 0.35 : Math.PI / 2 + 0.35;
  const turnTo = (a: number, b: number, u: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * u; };
  const ends = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; // a from, a to, c from, c to
  const at = (t: number, dt: number) => {
    const calm = calmQ.matches, w = calm ? begins('touch') + 0.9 : t % ROUND; w0 = w; let i = LINE.findIndex((q) => w < q.at); if (i < 0) i = LINE.length - 1; step = i; const q = LINE[i], pr = LINE[(i + LINE.length - 1) % LINE.length], raw = clamp(1 - (q.at - w) / q.s, 0, 1), u = q.snap ? 1 - Math.pow(1 - raw, 4) : raw * raw * (3 - 2 * raw);
    // the bamboo: weight pulls each stalk outwards, and it springs back when the foot leaves
    for (let k = 0; k < NS; k++) { const [x, z] = STALKS[k], d = Math.hypot(x, z) || 1; let load = 0.12; for (const [pt, was] of [[q.a, pr.a], [q.c, pr.c]]) if (pt.at.s === k && (raw > 0.8 || was.at.s === k)) load += 1.15; if (k >= 4 && q.g.at.s === -1) load += 0.12 + 0.05 * (q.g.at.y ?? 0); const pull = q.pull[k], tx = pull ? pull[0] : (x / d) * load + 0.12 * Math.sin(t * 0.9 + k * 1.7), tz = pull ? pull[1] : (z / d) * load + 0.1 * Math.cos(t * 0.8 + k); for (const [o, target] of [[k * 2, tx], [k * 2 + 1, tz]]) { const h = Math.min(dt, 0.04); vel[o] += ((target - bend[o]) * (pull ? 9 : 34) - vel[o] * 3.4) * h; bend[o] += vel[o] * h; } } bendA.needsUpdate = true;
    spot(A, pr.a.at, ends[0]); spot(A, q.a.at, ends[1]); spot(C, pr.c.at, ends[2]); spot(C, q.c.at, ends[3]);
    // the three meetings in mid-air happen high above the clearing, not on the ground below it
    const lift = (n: number) => { const k = (n + LINE.length) % LINE.length; return MID.includes(k) ? UP + 1.1 : 0; }; ends[0].y += pr.a.at.g ? lift(i - 1) : 0; ends[1].y += q.a.at.g ? lift(i) : 0; ends[2].y += pr.c.at.g ? lift(i - 1) : 0; ends[3].y += q.c.at.g ? lift(i) : 0;
    const pa = P0.lerpVectors(ends[0], ends[1], u).clone(), pc = P1.lerpVectors(ends[2], ends[3], u).clone(), hop = 4 * raw * (1 - raw); pa.y += q.arc[0] * hop; pc.y += q.arc[1] * hop;
    for (const v of ALL) {
      const now = v.role === 'a' ? q.a : v.role === 'c' ? q.c : q.g, was = v.role === 'a' ? pr.a : v.role === 'c' ? pr.c : pr.g; if (v === A) v.root.position.copy(pa); else if (v === C) v.root.position.copy(pc); else { spot(v, was.at, Q); spot(v, now.at, P0); v.root.position.lerpVectors(Q, P0, u); v.root.position.y += q.arc[2] * hop; }
      const other = v === A ? pc : pa, f0 = facing(v, was.look, v.root.position, other), f1 = facing(v, now.look, v.root.position, other), y0 = i ? was.y : 0; v.yaw = turnTo(f0, f1, u) + lerp(y0, now.y, raw); v.root.rotation.y = v.yaw; mixS(v.cur, was.p, now.p, u); v.root.updateMatrix(); solve(v, v.cur, t + v.idx * 1.3, dt, v.idx * 1.7);
      if (v.role !== 'g') { v.tip0.set(0, 0.3, 0).applyMatrix4(v.bones[B.right].matrix).applyMatrix4(v.root.matrix); v.tip1.set(0, 0.85, 0).applyMatrix4(v.bones[B.right].matrix).applyMatrix4(v.root.matrix); }
    }
    // poles: thrown in from above one after another, planted leaning together, and thrown wide when the ring opens
    for (let k = 0; k < NP; k++) { const a = (k / NP) * Math.PI * 2 + 0.26, inn = clamp((w - RING_AT - (k * 5 % NP) * 0.09) / 0.55, 0, 1), out = clamp((w - OPEN_AT) / 1.1, 0, 1), r = lerp(4.6, 1.75, inn) + out * 2.6, lean = lerp(0.9, 0.3, inn) - out * 1.6; Q.set(Math.sin(a) * r, lerp(3.6, -0.1, inn * inn) + Math.sin(out * Math.PI) * 1.1, Math.cos(a) * r); dir.set(-Math.sin(a) * lean, 1, -Math.cos(a) * lean).normalize(); q0.setFromUnitVectors(up, dir); const s = inn <= 0 || out >= 1 || calm ? 0.0001 : Math.min(1, inn * 5) * (1 - smoothstep(out, 0.7, 1)); m.compose(Q, q0, size.set(s, s, s)); poles.setMatrixAt(k, m); } poles.instanceMatrix.needsUpdate = true;
    // leaves
    let since = 9; for (const h of HITS) if (w >= h) since = Math.min(since, w - h); const gust = calm ? 0 : Math.max(0, 1 - since / 2.2) * smoothstep(since, 0, 0.15); for (let k = 0; k < NL; k++) { const sp = 0.055 + (k % 7) * 0.008, v = (t * sp * (calm ? 0.5 : 1) + k * 0.618) % 1, a = k * 2.4 + v * 5 + gust * 1.1, r = 0.8 + ((k * 0.37) % 1) * 4.2 + gust * 0.5; Q.set(Math.sin(a) * r + 0.25 * Math.sin(t * 1.4 + k), (1 - v) * 7.4 + 0.03 + gust * 0.35 * (1 - v), Math.cos(a) * r - 0.6); q0.setFromEuler(e0.set(Math.sin(t * 2 + k) * 0.8, t * 0.8 + k, Math.cos(t * 1.7 + k) * 0.8)); const s = Math.min(1, v * 12, (1 - v) * 12); m.compose(Q, q0, size.set(s, s, s)); leaves.setMatrixAt(k, m); } leaves.instanceMatrix.needsUpdate = true;
    [A, C].forEach((v, n) => { const o = n * NT * 6, oa = n * NT * 2; tp.copyWithin(o + 6, o, o + (NT - 1) * 6); tp.set([...v.tip0.toArray(), ...v.tip1.toArray()], o); const sp = Math.hypot(tp[o + 3] - tp[o + 9], tp[o + 4] - tp[o + 10], tp[o + 5] - tp[o + 11]) / Math.max(dt, 0.004); ta.copyWithin(oa + 2, oa, oa + (NT - 1) * 2); ta[oa] = 0; ta[oa + 1] = calm || sp > 70 ? 0 : clamp((sp - 3) / 9, 0, 1) * 0.42; for (let j = 2; j < NT * 2; j++) ta[oa + j] *= 0.88; }); tg.attributes.position.needsUpdate = true; tg.attributes.a.needsUpdate = true; trail.visible = ta.some((v) => v > 0.01);
  };
  const say = (text: string) => { if (text === tagText) return; tagText = text; if (tag) { g.remove(tag); tag.material.map?.dispose(); tag.material.dispose(); tag = null; } if (!text) return; tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.label(text, 'rgba(30,52,34,0.9)', '#eaf6d4'), depthTest: false, transparent: true })); tag.scale.set(2.9, 0.54, 1); tag.position.set(0, 3.6, 0.6); tag.renderOrder = 10; g.add(tag); };
  at(0, 0.016);
  return {
    group: g, colliders: STALKS.map(([x, z]) => ({ x, z, hw: 0.16, hd: 0.16 })).concat([{ x: 0, z: -0.2, hw: 1.9, hd: 1.5 }]),
    update: (t) => { if (!g.visible) return; const d = now0 < 0 ? 0.016 : Math.min(0.1, Math.max(0, t - now0)); now0 = t; if (force < 0) clock += d; at(clock, d); },
    api: {
      now: () => ({ act: IDS.indexOf(LINE[step].act), name: NAMES[LINE[step].act] }), names: () => IDS.map((q) => NAMES[q]), ids: () => IDS, starts: () => IDS.map(begins), round: () => ROUND, tag: say,
      /** hold the story at `sec` seconds (tests and pictures), the bamboo settled; -1 lets it run on */
      show: (sec: number) => { force = sec; if (sec >= 0) { clock = sec; for (let k = 0; k < 90; k++) at(clock, 0.03); } },
      see: () => ({ at: w0, people: ALL.map((v) => ({ role: v.role, y: v.root.position.y, x: v.root.position.x, z: v.root.position.z, low: Math.min(...[B.shL, B.shR].map((i) => Q.set(0, -SH, 0).applyMatrix4(v.bones[i].matrix).y + v.root.position.y)) })), bend: Math.max(...Array.from({ length: NS }, (_, k) => Math.hypot(bend[k * 2], bend[k * 2 + 1]))) }),
    },
  };
}
