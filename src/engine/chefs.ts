import * as THREE from 'three';
import type { Built } from './architecture';
import { Tex } from './textures';
import { type Ring } from './figure';
import { B, FA, SH, SKIRT, TH, UA, skinned, solve, type Stance } from './fighter';
import { HEM, INK, PLAIN, Sculptor, col, drape, hand, head, type Tint, type V3 } from './statue';

// 素食堂 the two duelling chefs of the vegetarian dining hall (owner, 2026-12-27, with five pictures): one in a white tunic
// with an orange sash, a ladle and a wok; one stout, in black and red with a tall white hat, a wok spatula and a pot lid.
// They cook, spring to the middle for a friendly bout, and go back to their stoves. Costumes and manner only: both faces are
// original designs, not likenesses of anyone. No knives, nobody is hurt, and every dish is vegetarian.
// Both chefs read one shared timeline, so a strike and the block that meets it always fall together.

type Names = Record<string, string>;
const N = (zs: string, zt: string, en: string, ms: string, ko: string, ja: string): Names => ({ 'zh-Hans': zs, 'zh-Hant': zt, en, ms, ko, ja });
/** one key pose of one chef. h hips · t [turn, lean, tilt] · lf rf feet · lh rh hands from mid-chest · b which way the right-hand
 *  tool points · l which way the left-hand tool points, and lu where its open side faces · x place along the stage (his own side positive)
 *  y whole-body spin · face 0 towards the guests, 1 towards the other chef · k how busily he stirs */
interface Pose extends Stance { x: number; y: number; face: number }
interface Beat { s: number; a?: Partial<Pose>; b?: Partial<Pose>; snap?: boolean; fx?: 'hit' | 'flare' | 'toss' | 'swap' | 'bun' }
interface Act { id: string; name: Names; beats: Beat[] }

const HOME = 3.05, MEET = 0.74; // metres from the middle: at the stove, and in a bout
const COOK: Pose = { h: [0, 0.86, 0], t: [0, 0.1, 0], lf: [0.17, 0, 0.04], rf: [-0.17, 0, -0.04], lh: [0.17, -0.12, 0.4], rh: [-0.2, -0.02, 0.36], b: [0.35, -0.42, 0.8], l: [0.02, -0.04, 1], lu: [0, 1, 0], hd: [0, 0.2], x: HOME, y: 0, face: 0, k: 1 };
const COOK_B: Pose = { ...COOK, rh: [-0.13, 0.14, 0.24], b: [0.22, -0.62, 0.72] }; // his wok stands on the stove, so he stirs from higher up
const GUARD: Partial<Pose> = { h: [0, 0.74, -0.04], t: [0.1, 0.06, 0], lf: [0.16, 0, 0.32], rf: [-0.18, 0, -0.26], lh: [0.18, 0.0, 0.32], rh: [-0.28, 0.14, 0.1], b: [0.1, 0.85, 0.5], l: [0, 0.75, 0.65], lu: [0, 0.65, -0.75], hd: [0, 0], x: MEET + 0.16, y: 0, face: 1, k: 0 };
const STRIKE: Partial<Pose> = { h: [0, 0.68, 0.14], t: [0.45, 0.16, 0], lf: [0.16, 0, 0.44], rf: [-0.18, 0, -0.42], rh: [-0.06, 0.02, 0.46], b: [0.3, 0.88, 0.3], x: MEET }; // the two tools cross upright between them
const PRESS: Partial<Pose> = { ...STRIKE, rh: [-0.02, 0.1, 0.44], b: [0.2, 0.45, 0.85] }; // straight onto the other's lid or wok
const WIND: Partial<Pose> = { h: [0, 0.76, -0.1], t: [-0.45, -0.08, 0], rh: [-0.34, 0.38, -0.02], b: [-0.2, 0.95, -0.35] };
const LOW: Partial<Pose> = { h: [0, 0.68, 0.12], t: [0.4, 0.28, 0], rh: [-0.06, -0.16, 0.46], b: [0.45, -0.8, 0.3], x: MEET };
const COVER: Partial<Pose> = { h: [0, 0.66, -0.12], t: [-0.25, -0.12, 0], lh: [0.08, 0.14, 0.44], l: [0, 0.95, 0.3], lu: [0, 0.3, -0.95], rh: [-0.34, 0.0, -0.02], b: [-0.4, 0.4, -0.6] };
const DUCK: Partial<Pose> = { h: [0, 0.42, -0.06], t: [0, 0.42, 0], lf: [0.26, 0, 0.16], rf: [-0.26, 0, -0.14], hd: [0, -0.3], lh: [0.2, 0.1, 0.34], rh: [-0.32, -0.06, 0.1] };
const LEAP: Partial<Pose> = { h: [0, 1.32, 0.06], lf: [0.12, 0.92, 0.24], rf: [-0.14, 0.62, -0.36], t: [0.2, 0.05, 0], rh: [-0.1, 0.62, 0.3], b: [0.1, 0.75, 0.6], lh: [0.42, 0.06, 0.02] };
const LAND: Partial<Pose> = { h: [0, 0.6, 0], lf: [0.24, 0, 0.16], rf: [-0.24, 0, -0.12], t: [0, 0.2, 0], rh: [-0.34, 0.06, 0.14] };
const run = (to: Partial<Pose>, s = 0.8): Beat[] => [{ s: s * 0.4, a: { ...to, x: 2.0, face: 1, k: 0, h: [0, 0.8, 0.05], lf: [0.12, 0.3, 0.3], rf: [-0.12, 0, -0.32], t: [0.2, 0.2, 0] }, b: { ...to, x: 2.0, face: 1, k: 0, h: [0, 0.8, 0.05], lf: [0.12, 0, -0.32], rf: [-0.12, 0.3, 0.3], t: [-0.2, 0.2, 0] } }, { s: s * 0.6, a: to, b: to }];
const back: Beat[] = [{ s: 0.5, a: { x: 1.9, face: 0.5, h: [0, 0.82, 0], lf: [0.13, 0, -0.26], rf: [-0.13, 0.22, 0.24], t: [0, 0.05, 0], k: 0 }, b: { x: 1.9, face: 0.5, h: [0, 0.82, 0], lf: [0.13, 0.22, 0.24], rf: [-0.13, 0, -0.26], t: [0, 0.05, 0], k: 0 } }, { s: 0.7, a: COOK, b: COOK_B }];

const ACTS: Act[] = [
  { id: 'fire', name: N('烈火抛锅', '烈火拋鍋', 'Roaring-fire wok toss', 'Lambungan kuali berapi', '불꽃 웍 돌리기', '烈火の鍋振り'), beats: [{ s: 0.6, a: COOK, b: COOK_B }, { s: 1.6 }, { s: 0.35, a: { lh: [0.17, -0.24, 0.42], l: [0.02, -0.3, 1], k: 0 } }, { s: 0.25, a: { lh: [0.17, 0.12, 0.42], l: [0.02, 0.3, 1], hd: [0, -0.35], t: [0, -0.04, 0] }, snap: true, fx: 'toss' }, { s: 0.75, a: { rh: [-0.5, 0.2, 0.1], b: [-0.8, 0.6, 0.1] } }, { s: 0.3, a: COOK, fx: 'flare' }, { s: 1.6 }] },
  { id: 'cross', name: N('勺铲相交', '勺鏟相交', 'Ladle meets spatula', 'Senduk bertemu sudip', '국자와 뒤집개의 만남', '玉杓子とへらの交わり'), beats: [...run(GUARD), { s: 0.45, a: WIND, b: WIND }, { s: 0.2, a: STRIKE, b: STRIKE, snap: true, fx: 'hit' }, { s: 0.35 }, { s: 0.35, a: { ...WIND, rh: [-0.34, -0.2, 0], b: [-0.4, -0.6, -0.3] }, b: { ...WIND, rh: [-0.34, -0.2, 0], b: [-0.4, -0.6, -0.3] } }, { s: 0.2, a: LOW, b: LOW, snap: true, fx: 'hit' }, { s: 0.3 }, { s: 0.35, a: WIND, b: WIND }, { s: 0.2, a: STRIKE, b: STRIKE, snap: true, fx: 'hit' }, { s: 0.9, a: { t: [0.5, 0.26, 0] }, b: { t: [0.5, 0.26, 0] } }, { s: 0.4, a: GUARD, b: GUARD }, ...back] },
  { id: 'rain', name: N('天女散菜', '天女散菜', 'A rain of vegetables', 'Hujan sayur-sayuran', '채소 비 내리기', '野菜の花吹雪'), beats: [{ s: 0.5, a: COOK, b: COOK_B }, { s: 1.2 }, { s: 0.35, a: { lh: [0.2, -0.24, 0.38], t: [0.2, 0.18, 0], k: 0 }, b: { t: [0.2, 0.18, 0], rh: [-0.24, -0.24, 0.38], k: 0 } }, { s: 0.25, a: { lh: [0.26, 0.24, 0.36], l: [0.3, 0.6, 0.8], t: [0.3, -0.06, 0], face: 0.4 }, b: { rh: [-0.16, 0.36, 0.36], b: [0.3, 0.8, 0.5], t: [0.3, -0.06, 0], face: 0.4 }, snap: true, fx: 'swap' }, { s: 1.2, a: { hd: [0.2, -0.35] }, b: { hd: [0.2, -0.35] } }, { s: 0.5, a: COOK, b: COOK_B, fx: 'flare' }, { s: 1.4 }] },
  { id: 'lid', name: N('铁盖挡勺', '鐵蓋擋勺', 'The pot lid stops the ladle', 'Tudung periuk menahan senduk', '솥뚜껑으로 국자 막기', '鍋ぶたで玉杓子を受ける'), beats: [...run(GUARD), { s: 0.4, a: WIND, b: COVER }, { s: 0.18, a: PRESS, b: { x: MEET + 0.1 }, snap: true, fx: 'hit' }, { s: 0.3 }, { s: 0.32, a: { ...WIND, rh: [-0.3, -0.1, -0.02], b: [-0.7, 0.2, -0.4] }, b: { x: MEET + 0.16 } }, { s: 0.18, a: { ...PRESS, b: [0.4, 0.2, 0.9] }, b: { x: MEET + 0.1 }, snap: true, fx: 'hit' }, { s: 0.35 }, { s: 0.4, a: { ...COVER, x: MEET + 0.16 }, b: { ...WIND, lh: [0.24, -0.1, 0.24] } }, { s: 0.18, a: { x: MEET + 0.1 }, b: PRESS, snap: true, fx: 'hit' }, { s: 0.7 }, { s: 0.4, a: GUARD, b: GUARD }, ...back] },
  { id: 'stir', name: N('八宝翻炒', '八寶翻炒', 'Eight-treasure stir-fry', 'Tumis lapan khazanah', '팔보 볶음', '八宝炒め'), beats: [{ s: 0.5, a: { ...COOK, k: 1.7 }, b: { ...COOK_B, k: 1.7 } }, { s: 2.2, a: { t: [0.15, 0.2, 0] }, b: { t: [-0.15, 0.2, 0] } }, { s: 0.3, b: { lh: [0.42, 0.3, 0.2], l: [0.5, 0.8, 0.1], lu: [-0.6, 0.4, 0], hd: [0, -0.1] }, fx: 'flare' }, { s: 1.5 }, { s: 0.5, a: COOK, b: COOK_B }] },
  { id: 'spin', name: N('旋风飞勺', '旋風飛勺', 'Whirlwind ladle', 'Senduk puting beliung', '회오리 국자', '旋風玉杓子'), beats: [...run(GUARD), { s: 0.4, a: { ...WIND, t: [-0.7, 0, 0] }, b: { t: [0, -0.05, 0] } }, { s: 0.55, a: { y: 6.2832, h: [0, 0.8, 0], rh: [-0.3, 0.26, 0.42], b: [-0.3, 0.2, 1], t: [0.2, 0, 0] }, b: DUCK }, { s: 0.35, b: { h: [0, 0.46, 0], hd: [0, 0] } }, { s: 0.45, a: DUCK, b: { ...GUARD, ...WIND, t: [-0.7, 0, 0] } }, { s: 0.55, b: { y: 6.2832, h: [0, 0.8, 0], rh: [-0.3, 0.26, 0.42], b: [-0.3, 0.2, 1], t: [0.2, 0, 0] } }, { s: 0.35, a: { ...GUARD, y: 6.2832 }, b: { ...WIND } }, { s: 0.3, a: WIND }, { s: 0.2, a: STRIKE, b: STRIKE, snap: true, fx: 'hit' }, { s: 0.7 }, { s: 0.4, a: GUARD, b: GUARD }, ...back] },
  { id: 'bun', name: N('双龙抢包', '雙龍搶包', 'Two dragons chase one bun', 'Dua naga berebut sebiji pau', '두 용의 만두 다툼', '双竜、饅頭を争う'), beats: [...run(GUARD), { s: 0.4, a: DUCK, b: DUCK, fx: 'bun' }, { s: 0.42, a: { ...LEAP, x: MEET - 0.04 }, b: { ...LEAP, x: MEET - 0.04 } }, { s: 0.4, a: LAND, b: LAND, fx: 'hit' }, { s: 0.5 }, { s: 0.4, a: GUARD, b: GUARD }, { s: 0.35, a: WIND, b: COVER }, { s: 0.18, a: PRESS, b: { x: MEET + 0.1 }, snap: true, fx: 'hit' }, { s: 0.6 }, ...back] },
  { id: 'harmony', name: N('以和为贵', '以和為貴', 'Harmony is the best seasoning', 'Keharmonian ialah perasa terbaik', '화합이 으뜸 양념', '和こそ最高の味'), beats: [...run({ ...GUARD, h: [0, 0.86, 0], lf: [0.13, 0, 0.02], rf: [-0.13, 0, 0], x: 0.95 }, 1.4), { s: 0.7, a: { t: [0, 0, 0], lh: [0.08, -0.04, 0.34], rh: [-0.08, -0.02, 0.32], b: [0.2, 1, 0.1], l: [0.3, 0.9, 0.2], lu: [0, 0.1, -1] }, b: { t: [0, 0, 0], lh: [0.08, -0.04, 0.34], rh: [-0.08, -0.02, 0.32], b: [0.2, 1, 0.1], l: [0.3, 0.9, 0.2], lu: [0, 0.1, -1] } }, { s: 0.9, a: { t: [0, 0.62, 0], hd: [0, 0.2] }, b: { t: [0, 0.62, 0], hd: [0, 0.2] } }, { s: 0.6 }, { s: 0.8, a: { t: [0, 0, 0], hd: [0, 0], face: 0.15 }, b: { t: [0, 0, 0], hd: [0, 0], face: 0.15 } }, { s: 1.2 }, ...back] },
];

// ---- the two bodies --------------------------------------------------------------------------------------------------
const STEEL = 0x9aa1a8, IRON = 0x34343a;
function build(white: boolean) {
  const s = new Sculptor(); s.shine = 0.04;
  const jacket = white ? 0xf3eee0 : 0x1d1b22, shade = white ? 0xdcd3be : 0x2b2831, trim = white ? 0xe9e2cf : 0xb3202a, skin = white ? 0xe0ac86 : 0xe6b48f, sash = white ? 0xc9702a : 0xb3202a, trouser = white ? 0xe8e1d0 : 0x26242c, fat = white ? 0 : 1, w = (r: number, d = 0.045) => r + d * fat;
  const cloth: Tint = (x, y, z, c) => { c.set(jacket).lerp(col(shade), 0.5 + 0.5 * Math.sin(x * 21 + y * 13 + z * 17)); };
  const T: Ring[] = [[0.5, 0.07, 0.075], [0.45, 0.17, 0.105], [0.38, w(0.212, 0.02), w(0.13, 0.02)], [0.22, w(0.196), w(0.142, 0.06)], [0.06, w(0.176, 0.075), w(0.132, 0.095)], [-0.1, w(0.186, 0.075), w(0.142, 0.09)]];
  s.id = B.chest; s.add(drape(T, { seg: 30, rows: 12, fold: white ? 0.008 : 0.004, n: 7 }), cloth); s.limb([[0, 0.44, 0], [0, 0.58, 0.012]], [w(0.06, 0.012), w(0.054, 0.012)], skin, {}, 3, 11);
  if (white) { s.ring(0.066, 0.016, trim, [0, 0.505, 0.008], [Math.PI / 2, 0, 0], { gloss: 0 }, 20); for (let i = 0; i < 5; i++) { const y = 0.41 - i * 0.085, z = 0.128 + (i ? 0.02 : 0); s.limb([[-0.05, y, z], [0, y + 0.004, z + 0.008], [0.05, y, z]], [0.006, 0.009, 0.006], 0xd2c6a8, {}, 6, 5); s.ball(0.011, 0xd2c6a8, [0.012, y, z + 0.012]); } }
  else { // double-breasted black jacket, red piping, a white apron and a neckerchief
    for (const e of [-1, 1]) { for (let i = 0; i < 4; i++) s.ball(0.014, 0xd9a441, [e * 0.075, 0.36 - i * 0.075, 0.15 + i * 0.022], [1, 1, 0.6], { gloss: 1 }); s.limb([[e * 0.06, 0.49, 0.06], [e * 0.13, 0.38, 0.132], [e * 0.125, 0.2, 0.188], [e * 0.12, 0.06, 0.212]], [0.009, 0.01, 0.01, 0.009], trim, {}, 14, 5); }
    s.ring(0.082, 0.022, 0xf6f2e8, [0, 0.5, 0.012], [Math.PI / 2 + 0.12, 0, 0], { gloss: 0 }, 20); for (const e of [-1, 1]) s.limb([[0, 0.47, 0.1], [e * 0.03, 0.42, 0.142], [e * 0.045, 0.35, 0.166]], [0.016, 0.026, 0.008], 0xf6f2e8, {}, 7, 6);
  }
  s.id = B.hips; s.add(drape([[0.14, w(0.19, 0.08), w(0.144, 0.098)], [0.0, w(0.202, 0.075), w(0.157, 0.09)]], { seg: 28, rows: 3, out: 0.008 }), sash, white ? {} : { kind: HEM, uv: [1.2, 0.8] }); s.ball(0.15, trouser, [0, -0.02, 0], [1.15 + 0.35 * fat, 0.8, 0.9 + 0.35 * fat]);
  if (white) s.ball(0.036, sash, [0.12, 0.06, 0.135], [1.2, 1, 0.8]);
  s.id = B.tails; if (white) for (const e of [0, 1]) s.limb([[0.12 + e * 0.02, 0.05, 0.14], [0.15 + e * 0.05, -0.16, 0.18], [0.13 + e * 0.08, -0.42, 0.18]], [0.02, 0.032, 0.034], sash, {}, 9, 6, 1);
  // white tunic: a long skirt split in front; the other chef: a long white apron. Weights are shared so both swing with the legs
  s.id = SKIRT; if (white) { const K: Ring[] = [[0.03, 0.198, 0.152], [-0.1, 0.215, 0.17], [-0.66, 0.33, 0.29]]; s.add(drape(K, { a0: 0.16, a1: Math.PI * 2 - 0.16, seg: 50, rows: 13, fold: 0.03, n: 9 }), cloth); }
  else { const K: Ring[] = [[0.03, 0.276, 0.25], [-0.12, 0.282, 0.262], [-0.6, 0.3, 0.29]]; s.add(drape(K, { a0: -1.45, a1: 1.45, seg: 34, rows: 12, fold: 0.012, n: 9 }), 0xf6f2e8, { kind: PLAIN }); }
  for (const [e, u, f, th, sh] of [[1, B.uaL, B.faL, B.thL, B.shL], [-1, B.uaR, B.faR, B.thR, B.shR]]) {
    const k = 1 + 0.16 * fat;
    s.id = u; s.ball(0.088 * k, cloth, [-e * 0.012, -0.016, 0], [1.05, 0.9, 1.02], {}, 14); s.limb([[0, 0, 0], [0, -UA * 0.6, 0], [0, -UA, 0]], [0.09 * k, 0.08 * k, 0.074 * k], cloth, { fold: 0.05 }, 8, 14); s.ball(0.075 * k, cloth, [0, -UA, 0], [1, 1, 1], {}, 12);
    s.id = f; s.limb([[0, 0, 0], [0, -FA * 0.4, 0], [0, -FA * 0.72, 0]], [0.074 * k, 0.068 * k, 0.064 * k], cloth, { fold: 0.05 }, 8, 13); s.limb([[0, -FA * 0.6, 0], [0, -FA * 0.78, 0]], [0.071 * k, 0.073 * k], trim, {}, 2, 13); s.limb([[0, -FA * 0.4, 0], [0, -FA, 0]], [0.044, 0.033], skin, {}, 5, 9); hand(s, [0, -FA, 0], [0, -1, 0], [-e, 0, 0], 'hold', -e, skin, 1.06);
    s.id = th; s.ball(0.105 * k, trouser, [0, 0, 0], [1, 1, 1], {}, 12); s.limb([[0, 0, 0], [0, -TH * 0.5, 0], [0, -TH, 0]], [0.103 * k, 0.092 * k, 0.078 * k], trouser, { fold: 0.05 }, 9, 14); s.ball(0.079 * k, trouser, [0, -TH, 0], [1, 1, 1], {}, 12);
    s.id = sh; s.limb([[0, 0, 0], [0, -SH * 0.5, 0], [0, -SH * 0.94, 0]], [0.077 * k, 0.072 * k, 0.066 * k], trouser, { fold: 0.04 }, 8, 13); s.ball(0.054, 0x1f1d24, [0, -SH - 0.015, 0.05], [0.9, 0.66, 2], {}, 12); s.ball(0.05, 0xe9e4d8, [0, -SH - 0.036, 0.05], [1, 0.34, 2.18], {}, 11);
  }
  s.id = B.head; s.put([0, 0.165, 0.03], 0, 0.86, () => {
    if (white) { // swept-back hair turned silver at the front
      head(s, { skin, hair: 0x3a3a40, brow: 0x2b2826, bushy: 0.35, age: 0.12, eyes: 'open', smile: 0.15, fat: -0.25 });
      for (let i = 0; i < 34; i++) { const u = ((i % 12) / 11 - 0.5) * 2, r = Math.floor(i / 12), x = u * 0.118, c = 0.86 + 0.14 * ((i * 7) % 5) / 4, tone: Tint = (_x, _y, z, q) => { q.set(0x5d5d66).lerp(col(0xd6d6da), THREE.MathUtils.clamp((z + 0.04) * 6, 0, 0.85)).multiplyScalar(c); }; s.limb([[x * 0.95, 0.118 - Math.abs(u) * 0.045 + r * 0.02, 0.112 - Math.abs(u) * 0.055 - r * 0.045], [x * 1.08, 0.186 - Math.abs(u) * 0.045 + r * 0.004, 0.058 - Math.abs(u) * 0.02 - r * 0.045], [x * 1.1, 0.15 - Math.abs(u) * 0.05 - r * 0.02, -0.07 - r * 0.03], [x * 0.95, 0.0 - r * 0.03, -0.142]], [0.018, 0.03, 0.032, 0.012], tone, {}, 10, 7); }
      for (const e of [-1, 1]) for (let i = 0; i < 3; i++) s.limb([[e * 0.118, 0.1, 0.045 - i * 0.03], [e * 0.137, 0.045, 0.03 - i * 0.035], [e * 0.128, -0.035, 0.012 - i * 0.036]], [0.016, 0.018, 0.004], 0x5d5d66, {}, 7, 6);
    } else { // round and merry, small round glasses, the tall pleated hat
      head(s, { skin, hair: 0x201c1c, brow: 0x201c1c, bushy: 0.6, age: 0.25, eyes: 'open', smile: 0.7, fat: 1 });
      for (const e of [-1, 1]) { s.ring(0.034, 0.0036, 0x8a6a2c, [e * 0.054, 0.012, 0.152], [0, e * 0.3, 0], {}, 18); s.limb([[e * 0.086, 0.014, 0.142], [e * 0.125, 0.014, 0.06], [e * 0.132, 0.012, 0]], [0.003, 0.003, 0.003], 0x8a6a2c, {}, 5, 4); } s.limb([[-0.02, 0.014, 0.16], [0, 0.02, 0.166], [0.02, 0.014, 0.16]], [0.003, 0.003, 0.003], 0x8a6a2c, {}, 4, 4);
      const hat: Tint = (x, y, z, c) => { c.set(0xfbf8f0).multiplyScalar(0.9 + 0.1 * Math.cos(Math.atan2(x, z) * 22) * (y > 0.09 ? 1 : 0)); }; s.put([0, 0.062, -0.012], [-0.08, 0, 0], 1, () => { s.lathe([[0.146, 0.0], [0.15, 0.02], [0.15, 0.09]], 0xfbf8f0, { scale: [0.98, 1, 1.08] }, 30); s.add(drape([[0.42, 0.2, 0.212], [0.36, 0.212, 0.224], [0.2, 0.168, 0.18], [0.09, 0.146, 0.156]], { seg: 66, rows: 9 }), hat); s.lathe([[0.001, 0.455], [0.1, 0.452], [0.17, 0.44], [0.2, 0.42]], 0xf4f0e6, { scale: [1, 1, 1.06] }, 26); s.ring(0.149, 0.007, 0xb3202a, [0, 0.012, 0], [Math.PI / 2, 0, 0], { gloss: 0, scale: [0.98, 1.08, 1] }, 28); });
    }
  });
  // tools: gripped at the origin, business end at +y; the open side of wok, ladle and lid faces +z
  const bowl = (r: number, deep: number, at: V3, t: Tint, gloss: number) => s.lathe([[0.001, 0], [r * 0.45, deep * 0.1], [r * 0.8, deep * 0.45], [r, deep], [r * 1.03, deep], [r * 0.82, deep * 0.36], [r * 0.45, -deep * 0.02], [0.001, -deep * 0.1]], t, { at, rot: [Math.PI / 2, 0, 0], gloss }, 26);
  if (white) {
    s.id = B.right; s.rod([0, -0.12, 0], [0, 0.4, 0], 0.011, 0x6a4426, { gloss: 0.3 }, 0.009); s.rod([0, 0.36, 0], [0, 0.46, -0.004], 0.007, STEEL, { gloss: 1 }); bowl(0.078, 0.06, [0, 0.52, -0.04], 0xb9782f, 1);
    s.id = B.left; s.rod([0, -0.08, 0.05], [0, 0.17, 0.05], 0.015, 0x6a4426, { gloss: 0.3 }); bowl(0.215, 0.1, [0, 0.38, -0.05], IRON, 0.7); s.ring(0.216, 0.006, STEEL, [0, 0.38, 0.05], [0, 0, 0], {}, 32);
  } else {
    s.id = B.right; s.rod([0, -0.12, 0], [0, 0.36, 0], 0.012, 0x4a2c18, { gloss: 0.3 }, 0.009); s.rod([0, 0.33, 0], [0, 0.45, 0], 0.008, STEEL, { gloss: 1 }); s.add(new THREE.BoxGeometry(0.115, 0.15, 0.008), STEEL, { at: [0, 0.52, 0], gloss: 1 }); for (const e of [-1, 1]) s.add(new THREE.BoxGeometry(0.008, 0.12, 0.03), STEEL, { at: [e * 0.056, 0.5, 0.012], gloss: 1 });
    s.id = B.left; s.lathe([[0.001, 0.0], [0.05, 0.004], [0.14, 0.03], [0.2, 0.066], [0.212, 0.07]], 0x8d5f35, { at: [0, 0.03, -0.09], rot: [Math.PI / 2, 0, 0], gloss: 0.3 }, 28); s.ring(0.207, 0.011, 0x4a2c18, [0, 0.03, -0.022], [0, 0, 0], { gloss: 0.3 }, 30); s.rod([-0.05, 0.03, -0.02], [0.05, 0.03, -0.02], 0.013, 0x4a2c18, { gloss: 0.3 });
  }
  return skinned(s, white ? 'chefWhite' : 'chefTallHat');
}
// ---- the kitchen: a low stage, two counters with white stoves, and the vegetarian ingredients (one still mesh) -----------
const STAGE = 0.16, CZ = 0.74, TOP = 0.86; // stage height; the counters' line in front of the chefs; counter height
const STOVE: V3 = [HOME, STAGE + TOP + 0.2, 0.74];
function kitchen() {
  const s = new Sculptor(), y0 = STAGE + TOP + 0.03, box = (w: number, h: number, d: number, t: Tint, at: V3, gloss = 0.1) => s.add(new THREE.BoxGeometry(w, h, d), t, { at, gloss }), plate = (x: number, z: number, r = 0.15) => s.lathe([[0.001, 0.008], [r * 0.6, 0.008], [r, 0.03], [r * 0.98, 0.022], [r * 0.5, 0]], 0xf8f4ea, { at: [x, y0, z], gloss: 0.8 }, 20);
  box(9.6, STAGE, 2.1, 0x7d2a1d, [0, STAGE / 2, 0]); box(9.64, 0.03, 0.03, 0xd9a441, [0, STAGE - 0.02, 1.05], 0.8);
  for (const e of [-1, 1]) {
    const X = e * HOME; box(2.5, TOP - 0.02, 0.56, 0x8a2c1e, [X, STAGE + TOP / 2, CZ]); box(2.62, 0.05, 0.68, 0xa9764a, [X, STAGE + TOP + 0.005, CZ], 0.35); for (let i = 0; i < 5; i++) box(0.42, 0.5, 0.012, 0xa23a26, [X - 1 + i * 0.5, STAGE + 0.44, CZ + 0.285]); box(2.5, 0.03, 0.012, 0xd9a441, [X, STAGE + 0.74, CZ + 0.286], 0.8);
    s.lathe([[0.001, 0.19], [0.13, 0.19], [0.165, 0.2], [0.2, 0.19], [0.185, 0.12], [0.15, 0.02], [0.155, 0]], 0xf4f1e8, { at: [X, y0, CZ], gloss: 0.6 }, 26); s.ball(0.12, 0xff8a2a, [X, y0 + 0.17, CZ], [1, 0.35, 1], { gloss: 1 });
    if (e > 0) s.lathe([[0.001, 0.0], [0.11, 0.012], [0.19, 0.06], [0.23, 0.115], [0.236, 0.115], [0.195, 0.05], [0.11, 0], [0.001, -0.012]], IRON, { at: [X, y0 + 0.2, CZ], gloss: 0.7 }, 26); // the tall-hat chef's wok stands on his stove
    // towards the middle: greens and tofu; towards the wall: mushrooms, buns and sauces
    plate(X - e * 0.45, CZ + 0.08); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.02 + (i % 3) * 0.035; s.limb([[X - e * 0.45 + Math.sin(a) * r, y0 + 0.02, CZ + 0.08 + Math.cos(a) * r], [X - e * 0.45 + Math.sin(a) * (r + 0.05), y0 + 0.07, CZ + 0.08 + Math.cos(a) * (r + 0.05)]], [0.014, 0.004], 0xe6efd2, {}, 3, 5); s.ball(0.045, i % 2 ? 0x3f8f3a : 0x57a845, [X - e * 0.45 + Math.sin(a) * (r + 0.05), y0 + 0.075, CZ + 0.08 + Math.cos(a) * (r + 0.05)], [1, 0.4, 1.3], {}, 7); }
    plate(X - e * 0.86, CZ + 0.08); for (let i = 0; i < 7; i++) box(0.07, 0.055, 0.07, 0xfaf4e2, [X - e * 0.86 + ((i % 3) - 1) * 0.078 * (i > 5 ? 0 : 1), y0 + 0.045 + (i > 5 ? 0.057 : 0), CZ + 0.045 + (Math.floor(i / 3) % 2) * 0.078], 0.4);
    plate(X + e * 0.43, CZ + 0.08); for (let i = 0; i < 6; i++) { const a = i * 1.05, q: V3 = [X + e * 0.43 + Math.sin(a) * 0.075, y0 + 0.02, CZ + 0.08 + Math.cos(a) * 0.075]; s.rod(q, [q[0], q[1] + 0.045, q[2]], 0.014, 0xf0e6d0, { gloss: 0 }); s.ball(0.038, i % 2 ? 0x8a5a34 : 0x6d4526, [q[0], q[1] + 0.052, q[2]], [1, 0.62, 1], {}, 9); }
    if (e < 0) { plate(X + e * 0.86, CZ + 0.06, 0.17); for (const [bx, by, bz] of [[-0.07, 0, 0.04], [0.07, 0, 0.04], [0, 0, -0.07], [0, 0.075, 0.01]]) s.ball(0.062, 0xf7ecd2, [X + e * 0.86 + bx, y0 + 0.055 + by, CZ + 0.06 + bz], [1, 0.8, 1], {}, 12); }
    else { plate(X + e * 0.86, CZ + 0.06, 0.17); for (let i = 0; i < 4; i++) s.limb([[X + e * 0.75, y0 + 0.045 + (i > 2 ? 0.045 : 0), CZ + (i % 3) * 0.055], [X + e * 0.96, y0 + 0.045 + (i > 2 ? 0.045 : 0), CZ + (i % 3) * 0.055]], [0.027, 0.02, 0.006], 0xe8772a, {}, 6, 8); }
    for (let i = 0; i < 4; i++) { const x = X + (i - 1.5) * 0.17 + (i > 1 ? 0.16 : -0.16); s.lathe([[0.001, 0], [0.035, 0.004], [0.055, 0.045], [0.05, 0.045], [0.001, 0.035]], 0xf1f4f2, { at: [x, y0, CZ + 0.26], gloss: 0.9 }, 14); s.ball(0.044, [0x6a2f1a, 0xb5321f, 0xd8a640, 0x3a6b2c][i], [x, y0 + 0.036, CZ + 0.26], [1, 0.14, 1], { gloss: 0.8 }, 10); }
  }
  // finished dishes on a small round table by the wall, between the two of them: shared by everyone afterwards
  const m = s.mesh('chefKitchen'); m.castShadow = true; return m;
}

// ---- motion ----------------------------------------------------------------------------------------------------------
const VK = ['h', 't', 'lf', 'rf', 'lh', 'rh', 'b', 'l', 'lu'] as const, SK = ['x', 'y', 'face', 'k'] as const;
const copy = (p: Pose): Pose => { const o = { ...p }; for (const q of VK) o[q] = [...p[q]] as V3; o.hd = [...p.hd]; return o; };
const mix = (o: Pose, A: Pose, C: Pose, u: number) => { for (const q of VK) for (let i = 0; i < 3; i++) o[q][i] = A[q][i] + (C[q][i] - A[q][i]) * u; for (const i of [0, 1]) o.hd[i] = A.hd[i] + (C.hd[i] - A.hd[i]) * u; for (const q of SK) o[q] = A[q] + (C[q] - A[q]) * u; };
/** every act as poses for both chefs, with the time each is reached; what a beat leaves out stays as it was */
const TRACKS = ACTS.map((act) => { let a = copy(COOK), b = copy(COOK_B), t = 0; const steps = act.beats.map((k) => { a = copy({ ...a, ...k.a }); b = copy({ ...b, ...k.b }); t += k.s; return { a, b, at: t, s: k.s, snap: !!k.snap, fx: k.fx }; }); return { steps, len: t }; });
const STARTS = TRACKS.map((_, i) => TRACKS.slice(0, i).reduce((n, q) => n + q.len, 0)), ROUND = STARTS[STARTS.length - 1] + TRACKS[TRACKS.length - 1].len;

export function duellingChefs(p: Record<string, any>): Built {
  const g = new THREE.Group(); g.userData.lod = p.lod ?? 34; g.userData.dynamic = true; g.add(kitchen());
  const calmQ = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const chefs = [-1, 1].map((side) => { const { mesh, bones } = build(side < 0), root = new THREE.Group(); root.add(mesh); root.position.set(side * HOME, STAGE, 0); g.add(root); return { side, mesh, bones, root, cur: copy(COOK), from: copy(COOK), tip0: new THREE.Vector3(), tip1: new THREE.Vector3(), wok: new THREE.Vector3(), swing: 0 }; });
  // flames under both woks and one that leaps up in the white chef's wok: three pairs of crossed sheets in one draw
  const NF = 3, sheet = new THREE.PlaneGeometry(1, 1, 1, 1); sheet.translate(0, 0.5, 0); const s2 = sheet.clone().rotateY(Math.PI / 2), fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute([...sheet.attributes.position.array, ...s2.attributes.position.array], 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute([...sheet.attributes.uv.array, ...s2.attributes.uv.array], 2)); fg.setIndex([...sheet.index!.array, ...[...s2.index!.array].map((i) => i + 4)]);
  const fire = new THREE.InstancedMesh(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 q; varying float n; void main(){ q = uv; n = instanceMatrix[3].x; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 q; varying float n; uniform float t; void main(){ float y = q.y, w = 0.09 * sin(y * 7.0 - t * 5.0 + n * 3.0) * y + 0.05 * sin(y * 15.0 - t * 8.0 + n); float x = abs(q.x - 0.5 + w) * 2.0; float edge = 0.8 * pow(max(0.0, 1.0 - y), 0.7) * (0.35 + 0.65 * smoothstep(0.0, 0.22, y)); float a = smoothstep(edge, edge * 0.35, x) * smoothstep(1.0, 0.7, y); vec3 c = mix(vec3(1.0, 0.78, 0.28), vec3(0.95, 0.28, 0.05), clamp(x / max(edge, 0.01) * 0.6 + y * 0.6, 0.0, 1.0)); gl_FragColor = vec4(c * a * 0.85, a); }' }), NF); fire.name = 'chefFire'; fire.frustumCulled = false; g.add(fire);
  // flying food: seven pieces for each wok, and the bun
  const NV = 15, veg = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0x2a2010 }), NV); [0x57a845, 0xe8772a, 0xfaf4e2, 0x8a5a34, 0x3f8f3a, 0xd23a2a, 0xf0c84a].forEach((c, i) => { veg.setColorAt(i, new THREE.Color(c)); veg.setColorAt(i + 7, new THREE.Color(c)); }); veg.setColorAt(14, new THREE.Color(0xfaf0d8)); veg.name = 'chefFood'; veg.frustumCulled = false; g.add(veg);
  // ribbons behind the ladle (fire) and the spatula (jade)
  const NT = 20, tp = new Float32Array(NT * 12), ta = new Float32Array(NT * 4), tc = new Float32Array(NT * 12), tg = new THREE.BufferGeometry(); for (let i = 0; i < NT * 4; i++) tc.set(i < NT * 2 ? [1, 0.5, 0.14] : [0.35, 0.85, 0.6], i * 3);
  tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('a', new THREE.BufferAttribute(ta, 1)); tg.setAttribute('c', new THREE.BufferAttribute(tc, 3)); tg.setIndex([0, 1].flatMap((k) => Array.from({ length: NT - 1 }, (_, i) => { const o = k * NT * 2 + i * 2; return [o, o + 1, o + 2, o + 1, o + 3, o + 2]; }).flat()));
  const trail = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute float a; attribute vec3 c; varying vec4 v; void main(){ v = vec4(c, a); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec4 v; void main(){ gl_FragColor = vec4(v.rgb * v.a, v.a); }' })); trail.frustumCulled = false; g.add(trail);
  // a soft ring of light where the tools meet
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 q; void main(){ q = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 q; uniform float k; void main(){ float r = length(q), a = atan(q.y, q.x); float e = smoothstep(0.16, 0.0, abs(r - 0.72)) * (0.5 + 0.5 * pow(abs(sin(a * 5.0)), 3.0)) + 0.5 * smoothstep(0.5, 0.0, r); gl_FragColor = vec4(vec3(1.0, 0.82, 0.45) * e * k * 0.7, e * k); }' })); ring.visible = false; g.add(ring);
  let tag: THREE.Sprite | null = null, tagText = '';

  const V = () => new THREE.Vector3(), q0 = new THREE.Quaternion(), m = new THREE.Matrix4(), e0 = new THREE.Euler(), a = V(), size = V();
  type Chef = (typeof chefs)[number];
  const pose = (w: Chef, t: number, dt: number) => {
    const P = w.cur; w.root.position.x = w.side * P.x; w.root.rotation.y = -w.side * P.face * Math.PI / 2 + P.y; w.root.updateMatrix(); solve(w, P, t, dt, w.side > 0 ? 1.7 : 0);
    w.tip0.set(0, 0.38, 0).applyMatrix4(w.bones[B.right].matrix).applyMatrix4(w.root.matrix); w.tip1.set(0, 0.58, 0).applyMatrix4(w.bones[B.right].matrix).applyMatrix4(w.root.matrix); w.wok.set(0, w.side < 0 ? 0.38 : 0.03, 0).applyMatrix4(w.bones[B.left].matrix).applyMatrix4(w.root.matrix);
  };
  const ease = (u: number, snap: boolean) => (snap ? 1 - Math.pow(1 - u, 4) : u * u * (3 - 2 * u));
  let clock = 0, act = 0, lastAct = -1, lastStep = -1, now0 = -1, force = -1, forceAt = 0, hitAt = -9, flareAt = -9, foodAt = -9, bunAt = -9, food: 'toss' | 'swap' = 'toss', hits = 0;
  const stoveA = V().set(-STOVE[0], STOVE[1] + 0.06, STOVE[2]), stoveB = V().set(STOVE[0], STOVE[1] + 0.08, STOVE[2]);
  const at = (t: number, dt: number) => {
    const calm = calmQ.matches; let local: number;
    // asked for less motion: they only cook, slowly
    if (force >= 0) { act = force; local = clock - forceAt; if (local > TRACKS[act].len) local = TRACKS[act].len; } else if (calm) { act = 4; local = 1; } else { const w = t % ROUND; act = STARTS.findIndex((s, i) => w < s + TRACKS[i].len); if (act < 0) act = 0; local = w - STARTS[act]; }
    const steps = TRACKS[act].steps; if (act !== lastAct) { for (const w of chefs) { mix(w.from, w.cur, w.cur, 1); w.from.y = 0; } lastAct = act; lastStep = -1; }
    let i = steps.findIndex((q) => local < q.at); const done = i < 0; if (done) i = steps.length - 1; const q = steps[i], u = done ? 1 : THREE.MathUtils.clamp(1 - (q.at - local) / q.s, 0, 1);
    for (const w of chefs) { const to = w.side < 0 ? q.a : q.b, A = i ? (w.side < 0 ? steps[i - 1].a : steps[i - 1].b) : w.from; mix(w.cur, A, to, ease(u, q.snap)); if (Math.max(A.h[1], to.h[1]) > 1.1) w.cur.h[1] = A.h[1] + (to.h[1] - A.h[1]) * (to.h[1] > A.h[1] ? Math.sin((u * Math.PI) / 2) : 1 - Math.cos((u * Math.PI) / 2)); if (calm) w.cur.k = 0.5; pose(w, calm ? t * 0.4 : t, dt); }
    // what happens at the end of a step (steps skipped by a long frame are caught up)
    for (let j = Math.max(0, lastStep); lastStep >= 0 && j < (done ? steps.length : i); j++) { const f = steps[j].fx; if (!f || calm) continue; if (f === 'hit') { hitAt = clock; hits++; ring.position.copy(chefs[0].tip1).add(chefs[1].tip1).multiplyScalar(0.5); ring.position.x *= 0.5; ring.position.z += 0.12; } else if (f === 'flare') flareAt = clock; else if (f === 'bun') bunAt = clock; else { foodAt = clock; food = f; if (f === 'toss') flareAt = clock; } } lastStep = done ? steps.length : i;
    const hk = (clock - hitAt) / 0.45; ring.visible = hk >= 0 && hk < 1; if (ring.visible) { ring.scale.setScalar(0.25 + 0.6 * Math.sqrt(hk)); (ring.material as THREE.ShaderMaterial).uniforms.k.value = (1 - hk) * Math.min(1, hk * 8); }
    // fire: both stoves always, and a tall one that swells and sinks over a second and a half
    (fire.material as THREE.ShaderMaterial).uniforms.t.value = calm ? t * 0.4 : t; const fl = (clock - flareAt) / 1.6, big = fl >= 0 && fl < 1 ? Math.sin(Math.PI * Math.sqrt(fl)) : 0; q0.identity();
    a.copy(stoveA); a.y -= 0.12; m.compose(a, q0, size.set(0.36, 0.24, 0.36)); fire.setMatrixAt(0, m); a.copy(stoveB); a.y -= 0.14; m.compose(a, q0, size.set(0.5, 0.2, 0.5)); fire.setMatrixAt(1, m); a.copy(ACTS[act].id === 'stir' ? stoveB : chefs[0].wok); m.compose(a, q0, size.set(0.42 * big + 0.001, 1.05 * big + 0.001, 0.42 * big + 0.001)); fire.setMatrixAt(2, m); fire.instanceMatrix.needsUpdate = true;
    // food: up and back into the same wok, or across the stage into the other one
    const fk = (clock - foodAt) / (food === 'swap' ? 1.35 : 1.05); for (let j = 0; j < NV - 1; j++) { const mine = j < 7, n = j % 7, from = mine ? chefs[0].wok : stoveB, to = food === 'swap' ? (mine ? stoveB : chefs[0].wok) : from, fly = fk >= 0 && fk < 1 && (food === 'swap' || mine), o = n * 2.4, r = 0.05 + (n % 3) * 0.035; if (fly) { const v = THREE.MathUtils.clamp(fk * 1.15 - n * 0.02, 0, 1); a.lerpVectors(from, to, v); a.y += (food === 'swap' ? 1.15 + n * 0.09 : 0.65 + n * 0.09) * 4 * v * (1 - v); a.z += (food === 'swap' ? (mine ? 0.16 : -0.16) * Math.sin(Math.PI * v) : 0); } else a.copy(from); a.x += Math.sin(o) * r; a.z += Math.cos(o) * r; q0.setFromEuler(e0.set(fly ? clock * 7 + o : o, o, fly ? clock * 5 : 0)); m.compose(a, q0, food === 'swap' && fly ? size.set(0.052, 0.028, 0.04) : size.set(0.034, 0.018, 0.026)); veg.setMatrixAt(j, m); }
    const bk = (clock - bunAt) / 1.15, bun = bk >= 0 && bk < 1; a.set(0, STAGE + 1.2 + 1.25 * 4 * bk * (1 - bk), 0.02); m.compose(a, q0.setFromEuler(e0.set(bk * 5, 0, bk * 3)), bun ? size.set(0.085, 0.068, 0.085) : size.setScalar(0.0001)); veg.setMatrixAt(NV - 1, m); veg.instanceMatrix.needsUpdate = true;
    // ribbons
    chefs.forEach((w, n) => { const o = n * NT * 6, oa = n * NT * 2; tp.copyWithin(o + 6, o, o + (NT - 1) * 6); tp.set([...w.tip0.toArray(), ...w.tip1.toArray()], o); const sp = Math.hypot(tp[o + 3] - tp[o + 9], tp[o + 4] - tp[o + 10], tp[o + 5] - tp[o + 11]) / Math.max(dt, 0.004); ta.copyWithin(oa + 2, oa, oa + (NT - 1) * 2); ta[oa] = 0; ta[oa + 1] = calm || sp > 60 ? 0 : THREE.MathUtils.clamp((sp - 2.5) / 7, 0, 1) * 0.6; for (let j = 2; j < NT * 2; j++) ta[oa + j] *= 0.87; }); tg.attributes.position.needsUpdate = true; tg.attributes.a.needsUpdate = true; trail.visible = ta.some((v) => v > 0.01);
  };
  const say = (text: string) => { if (text === tagText) return; tagText = text; if (tag) { g.remove(tag); tag.material.map?.dispose(); tag.material.dispose(); tag = null; } if (!text) return; tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.label(text, 'rgba(58,34,20,0.9)', '#ffe9b8'), depthTest: true, depthWrite: false, transparent: true })); tag.scale.set(2.2, 0.41, 1); tag.position.set(0, 2.72, 0.3); tag.renderOrder = 10; g.add(tag); };
  at(0, 0.016);
  return {
    group: g, colliders: [{ x: 0, z: 0, hw: 4.8, hd: 1.05 }],
    update: (t) => { if (!g.visible) return; const step = now0 < 0 ? 0.016 : Math.min(0.1, Math.max(0, t - now0)); now0 = t; clock += step; at(clock, step); },
    api: {
      now: () => ({ act, name: ACTS[act].name, hits }), names: () => ACTS.map((q) => q.name), ids: () => ACTS.map((q) => q.id), lens: () => TRACKS.map((q) => q.len), tag: say,
      /** show one act from `sec` seconds in (tests and pictures); -1 goes back to the round */
      show: (i: number, sec = 0) => { force = i; forceAt = clock - sec; if (i >= 0) { for (const w of chefs) { const c0 = w.side < 0 ? COOK : COOK_B; mix(w.from, c0, c0, 1); }; lastAct = i; lastStep = -1; at(clock, 0.0001); } },
      /** for checks: feet and tool tips above the stage, and how far apart the two stand */
      see: () => ({ feet: chefs.flatMap((w) => [B.shL, B.shR].map((i) => a.set(0, -SH, 0).applyMatrix4(w.bones[i].matrix).y)), tips: chefs.map((w) => w.tip1.toArray()), apart: chefs[1].root.position.x - chefs[0].root.position.x }),
    },
  };
}
