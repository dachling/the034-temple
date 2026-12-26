// How each legendary guest makes up its mind. No AI service: a guest's walk, pauses and choices are worked out from the
// shared clock alone, so every visitor in the temple sees the same guest do the same thing at the same moment.

export type Act = 'spell' | 'blessing' | 'thought';
/** an act begins when the guest comes to rest and lasts this long, in seconds */
export const ACT = 7;
export interface Moment { /** metres walked */ dist: number; /** walking speed now */ speed: number; /** which pause this is */ n: number; /** seconds since that pause's act began (negative: not yet) */ since: number; act: Act; /** 0–1, for choosing the words */ pick: number }

export const hash = (a: number, b: number) => { let h = Math.imul((a + 11) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 7, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
/** some guests are quick and restless, some take their time: 22 to 48 seconds between acts */
export const temper = (i: number) => 22 + 26 * hash(i, -5);
/** what guest i does at pause n: its own spell a little under half the time, otherwise a blessing or a kind thought */
export const choice = (i: number, n: number): Act => { const r = hash(i, n); return r < 0.46 ? 'spell' : r < 0.75 ? 'blessing' : 'thought'; };

const EASE = 0.95;
/** The walk slows almost to a stop once in every period, then picks up again; over time the pace is exactly v. */
export function mind(i: number, seconds: number, v: number): Moment {
  const P = temper(i), w = (Math.PI * 2) / P, t = seconds + i * 7.31, n = Math.round(t / P), rest = t - n * P;
  return { dist: v * (seconds - (EASE / w) * Math.sin(w * rest)), speed: v * (1 - EASE * Math.cos(w * rest)), n, since: rest + ACT / 2, act: choice(i, n), pick: hash(i + 101, n) };
}
