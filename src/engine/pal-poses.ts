import * as THREE from 'three';
import type { PetKind, Rig } from './pets';

// How a kitten, a puppy and a rabbit hold themselves. Every pose is a small set of numbers (body, head, tail, ears and
// four legs) written for four-legged bodies: nothing here comes from the human walk. A leg marked "planted" is
// lengthened or bent until its paw is on the ground, whatever the body is doing, so a sitting animal's front legs stay
// straight and a stretching one's paws do not sink into the floor.

export type PalPose =
  | 'stand' | 'sit' | 'look' | 'lie' | 'sleep' | 'stretch' | 'groom' | 'sniff' | 'petted' | 'eat' | 'drink' | 'greet'
  | 'walk' | 'run' | 'hop' | 'stalk' | 'pounce' | 'bat' | 'bow' | 'roll' | 'upright' | 'binky' | 'nudge';

/** PLANT: the paw stays on the ground; any other number is the leg's length (1 = straight). */
const PLANT = 0;
interface Frame {
  y: number; z: number; pitch: number; roll: number; yaw: number;
  hx: number; hy: number; hz: number; hdy: number; hdz: number;
  tx: number; ty: number; tz: number;
  /** how far the ears lie back (rabbit), 0 = up, and how far they open to the sides */
  ear: number; splay: number;
  sq: number;
  legs: [a: number, k: number][];
}
const frame = (o: Partial<Frame> = {}): Frame => ({ y: 0, z: 0, pitch: 0, roll: 0, yaw: 0, hx: 0, hy: 0, hz: 0, hdy: 0, hdz: 0, tx: 0, ty: 0, tz: 0, ear: 0.12, splay: 0.16, sq: 1, legs: [[0, PLANT], [0, PLANT], [0, PLANT], [0, PLANT]], ...o });
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const ease = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };

/** seconds of one hop, and the share of it spent in the air */
export const HOP = { slow: 0.46, fast: 0.36, air: 0.68 };

function figure(pose: PalPose, kind: PetKind, t: number, k: number, stride: number): { f: Frame; shut: boolean; tongue: boolean } {
  const cat = kind === 'cat', dog = kind === 'puppy', rab = kind === 'rabbit';
  const breathe = 1 + sin(t * 2.6) * 0.015;
  let f = frame({ sq: breathe }), shut = false, tongue = false;
  const idleTail = () => { if (cat) { f.tx = 0.15; f.ty = sin(t * 1.6) * 0.18; f.tz = sin(t * 1.6) * 0.3; } else if (dog) f.ty = sin(t * 5) * 0.32; };
  const sitting = () => {
    f.pitch = rab ? -0.22 : -0.5; f.y = rab ? -0.03 : -0.062;
    f.legs = rab ? [[0, PLANT], [0, PLANT], [0, 0.72], [0, 0.72]] : [[0, PLANT], [0, PLANT], [-1.35, 0.85], [-1.35, 0.85]];
    f.hx = rab ? 0.2 : 0.42;
  };
  idleTail();
  switch (pose) {
    case 'stand': break;
    case 'sit': sitting(); f.hy = sin(t * 0.6) * 0.3; if (rab) f.splay = 0.2 + sin(t * 0.9) * 0.05; if (cat) { f.tx = -0.75; f.ty = 0; } break;
    case 'look': // sits and looks up at its person, head a little to one side
      sitting(); f.hx -= rab ? 0.42 : 0.62; f.hz = sin(t * 0.9) * 0.2; tongue = dog; f.ear = 0; break;
    case 'lie':
      f.y = rab ? -0.035 : -0.08; f.legs = rab ? [[-1.1, 0.8], [-1.1, 0.8], [0, 0.66], [0, 0.66]] : [[-1.42, 0.95], [-1.42, 0.95], [-1.2, 0.62], [-1.2, 0.62]];
      f.hdy = rab ? -0.03 : -0.02; f.hy = sin(t * 0.5) * 0.25; f.ear = rab ? 0.75 : 0; if (cat) { f.tz = -1.15 + sin(t) * 0.1; f.ty = -0.2; f.tx = 0; } break;
    case 'sleep':
      f.y = rab ? -0.045 : -0.085; f.legs = rab ? [[-1.1, 0.7], [-1.1, 0.7], [0, 0.6], [0, 0.6]] : [[-1.42, 0.8], [-1.42, 0.8], [-1.2, 0.6], [-1.2, 0.6]];
      f.sq = 1 + sin(t * 1.5) * 0.035; shut = true;
      if (cat) { f.hdy = -0.12; f.hdz = 0.01; f.hy = 0.55; f.hz = 0.3; f.hx = 0.18; f.yaw = 0.25; f.tx = 0; f.tz = -1.35; f.ty = -0.42; } // curled, tail round
      else if (dog) { f.hdy = -0.135; f.hdz = 0.05; f.hx = 0.08; f.hz = 0.1; f.ty = sin(t * 0.8) * 0.06; }              // chin on its paws
      else { f.hdy = -0.075; f.hdz = -0.005; f.hx = 0.12; f.ear = 1.35; f.splay = 0.05; }                             // a loaf with folded ears
      break;
    case 'stretch': {
      // first the front paws reach out with the rump high; then it leans forward and draws out a back leg
      const a = ease(k / 0.6) * (1 - ease((k - 1.7) / 0.4)), b = ease((k - 2) / 0.5);
      f.pitch = 0.34 * a - 0.12 * b; f.y = -0.035 * a; f.z = -0.05 * a + 0.05 * b; f.hx = -0.55 * a - 0.2 * b; f.hdy = -0.02 * a;
      f.legs = [[-1.05 * a + 0.12 * b, PLANT], [-1.05 * a + 0.12 * b, PLANT], [0.15 * a - 0.1 * b, PLANT], [0.15 * a + 1.05 * b, PLANT]];
      shut = a > 0.6 || b > 0.6; f.ear = 0.9 * a + 0.12; if (cat) { f.tx = -0.2 * a; f.tz = sin(t * 2) * 0.1; } break;
    }
    case 'groom':
      sitting();
      if (cat) { f.legs[0] = [-2.05, 1.05 + sin(t * 7) * 0.08]; f.hx = 0.78 + sin(t * 7) * 0.12; f.hy = 0.28; f.hz = -0.12; shut = true; }          // licks a paw
      else if (dog) { f.roll = 0.2; f.legs[3] = [-1.9 + sin(t * 26) * 0.28, 1.15]; f.hz = -0.32; f.hx = 0.5 + sin(t * 26) * 0.03; shut = true; }       // scratches behind an ear
      else { f.pitch = -0.72; f.y = -0.02; f.legs = [[-2.0 + sin(t * 9) * 0.22, 1.1], [-2.0 + sin(t * 9) * 0.22, 1.1], [0, 0.72], [0, 0.72]]; f.hx = 0.95 + sin(t * 9) * 0.1; shut = true; f.ear = 0.7; } // washes its face
      break;
    case 'sniff':
      f.pitch = 0.1; f.hdy = -0.1; f.hdz = 0.05; f.hx = 0.42 + sin(t * 9) * 0.05; f.hy = sin(t * 1.7) * 0.4;
      if (cat) { f.tx = 0.05; f.tz = sin(t * 2) * 0.15; } f.legs[0] = [-0.25, PLANT]; break;
    case 'petted':
      if (cat) { sitting(); f.hx = 0.05; f.roll = sin(t * 1.5) * 0.09; f.hz = sin(t * 1.5) * 0.28; f.hy = sin(t * 0.75) * 0.3; f.sq = 1 + sin(t * 60) * 0.006; f.tz = sin(t * 2.2) * 0.4; shut = true; } // purrs, pushes its head into the hand
      else if (dog) { sitting(); f.roll = 0.12 + sin(t * 3) * 0.05; f.hx = 0.1; f.hz = 0.2 + sin(t * 3) * 0.1; f.ty = sin(t * 22) * 0.7; f.yaw = sin(t * 22) * 0.05; tongue = true; shut = sin(t * 2.2) > 0.1; }
      else { f.y = -0.05; f.legs = [[-1.15, 0.7], [-1.15, 0.7], [0, 0.55], [0, 0.55]]; f.hdy = -0.05; f.hx = 0.02 + sin(t * 1.6) * 0.03; f.ear = 1.3; f.splay = 0.1; f.sq = 1 + sin(t * 34) * 0.006; shut = true; } // melts flat, teeth purring
      break;
    case 'eat':
      f.pitch = rab ? 0.12 : 0.22; f.y = -0.015; f.hdy = rab ? -0.1 : -0.15; f.hdz = rab ? 0.045 : 0.05; f.hx = (rab ? 0.38 : 0.5) + sin(t * (rab ? 16 : 9)) * (rab ? 0.03 : 0.07);
      f.legs[0] = [-0.35, PLANT]; f.legs[1] = [-0.35, PLANT]; if (dog) f.ty = sin(t * 14) * 0.5; if (cat) f.tz = sin(t * 1.2) * 0.2; f.ear = 0.3; break;
    case 'drink':
      f.pitch = rab ? 0.12 : 0.22; f.y = -0.02; f.hdy = rab ? -0.1 : -0.155; f.hdz = rab ? 0.045 : 0.05; f.hx = (rab ? 0.42 : 0.56) + sin(t * 17) * 0.025;
      f.legs[0] = [-0.35, PLANT]; f.legs[1] = [-0.35, PLANT]; tongue = dog; shut = true; f.ear = 0.45; break;
    case 'greet':
      if (cat) { f.tx = 0.35; f.tz = sin(t * 5) * 0.12; f.yaw = sin(t * 2.2) * 0.35; f.roll = sin(t * 2.2) * 0.1; f.hx = -0.3; f.hz = sin(t * 2.2) * 0.3; shut = sin(t * 1.4) > 0; }
      else if (dog) { const j = Math.abs(sin(t * 7)); f.y = j * 0.07; f.pitch = -0.16 * j; f.ty = sin(t * 24) * 0.75; f.yaw = sin(t * 24) * 0.07; f.hx = -0.25; tongue = true; }
      else { const u = (k % 1.1) / 1.1; f.y = u < 0.4 ? sin((u / 0.4) * PI) * 0.1 : 0; f.hx = -0.25; f.ear = 0; f.splay = 0.25; }
      break;
    case 'walk': { // four beats: each paw in its own quarter of the step
      const w = stride * 2 * PI, amp = 0.5;
      f.legs = [0, 0.5, 0.75, 0.25].map((o) => { const p = w + o * 2 * PI; return [sin(p) * amp, 1 - Math.max(0, cos(p)) * 0.24] as [number, number]; });
      f.y = Math.abs(sin(w)) * 0.008; f.roll = sin(w) * 0.035; f.yaw = sin(w) * 0.04; f.hx = sin(w * 2) * 0.04;
      if (cat) { f.tx = 0.25; f.tz = sin(w) * 0.12; } else f.ty = sin(t * 9) * 0.4; break;
    }
    case 'run': { // a bound: front pair and back pair in turn, the back arching between them
      const w = stride * 2 * PI, s = sin(w), c = cos(w);
      f.legs = [[-s * 0.95, 1 - Math.max(0, c) * 0.25], [-sin(w - 0.35) * 0.95, 1 - Math.max(0, c) * 0.25], [s * 0.95, 1], [sin(w - 0.35) * 0.95, 1]];
      f.y = 0.02 + Math.max(0, s) * 0.055; f.pitch = c * 0.17; f.hx = -c * 0.14 - 0.05; f.sq = 1 - s * 0.04;
      if (cat) { f.tx = -0.7; f.tz = 0; } else { f.ty = sin(t * 10) * 0.25; tongue = true; } break;
    }
    case 'hop': { // rabbit: the big back feet push, the body flies, the front paws land first
      const u = stride % 1, a = u / HOP.air, up = u < HOP.air ? sin(a * PI) : 0, v = u < HOP.air ? cos(a * PI) : 0, crouch = u < HOP.air ? 0 : sin(((u - HOP.air) / (1 - HOP.air)) * PI);
      f.y = up * 0.13 - crouch * 0.03; f.pitch = -v * 0.34; f.hx = v * 0.22; f.ear = 0.35 + v * 0.45 + up * 0.25; f.sq = 1 + up * 0.05 - crouch * 0.08;
      f.legs = u < HOP.air ? [[-0.3 - ease(a) * 0.55, 0.85], [-0.3 - ease(a) * 0.55, 0.85], [1.25 - ease(a) * 1.9, 1], [1.25 - ease(a) * 1.9, 1]] : [[0, PLANT], [0, PLANT], [0, PLANT], [0, PLANT]];
      break;
    }
    case 'stalk': // flat to the ground, hips wiggling before the spring
      f.y = -0.06; f.pitch = 0.1; f.legs = [[-0.7, PLANT], [-0.7, PLANT], [-0.5, PLANT], [-0.5, PLANT]]; f.yaw = sin(t * 15) * 0.09 * ease(k - 0.4); f.hx = -0.12; f.tz = sin(t * 6) * 0.35; f.tx = -0.9; break;
    case 'pounce': { const u = Math.min(1, k / 0.5); f.y = sin(u * PI) * 0.2; f.pitch = -0.5 + u * 0.9; f.legs = [[-1.35, 1.1], [-1.35, 1.1], [0.9 - u, 1], [0.9 - u, 1]]; f.hx = 0.2; f.tx = -0.5; break; }
    case 'bat': { // sits back and taps the yarn with one paw, then the other
      sitting(); f.pitch = -0.3; f.y = -0.045; f.hx = 0.5; const s = sin(t * 7); f.legs[0] = s > 0 ? [-1.25 * s, 1.1] : [0, PLANT]; f.legs[1] = s < 0 ? [1.25 * s, 1.1] : [0, PLANT]; f.hy = s * 0.15; f.tz = sin(t * 4) * 0.4; break;
    }
    case 'bow': // a play bow: elbows down, tail up and going
      f.pitch = 0.36; f.y = -0.045 + Math.abs(sin(t * 6)) * 0.012; f.z = -0.03; f.legs = [[-1.2, PLANT], [-1.2, PLANT], [0.12, PLANT], [0.12, PLANT]]; f.hx = -0.62; f.ty = sin(t * 20) * 0.65; f.hz = sin(t * 2) * 0.12; tongue = true; break;
    case 'roll': { // over on its back, paws in the air, wriggling
      const on = ease(k / 0.7) * (1 - ease((k - 3.1) / 0.7)), w = sin(t * 5) * 0.28 * on;
      f.roll = on * 2.75 + w; f.y = -0.04 * on - 0.03; f.hdy = -0.17 * on; f.hdz = 0.05 * on; f.hx = -0.1; f.hz = -w; shut = on > 0.8 && sin(t * 1.3) > 0; tongue = dog;
      const l = (o: number): [number, number] => [-0.5 + sin(t * 5 + o) * 0.35, 0.8]; f.legs = [l(0), l(2), l(3), l(5)]; f.ty = sin(t * 9) * 0.4; break;
    }
    case 'upright': // a rabbit stands on its back feet to see further
      f.pitch = -1.12 * ease(k / 0.4); f.y = 0.035 * ease(k / 0.4); f.legs = [[-0.95, 0.75], [-0.95, 0.75], [0, 0.95], [0, 0.95]]; f.hx = 0.95 * ease(k / 0.4); f.hy = sin(t * 1.4) * 0.45; f.ear = -0.05; f.splay = 0.1; break;
    case 'binky': { // a joyful leap with a twist and a kick
      const u = Math.min(1, k / 0.62); f.y = sin(u * PI) * 0.34; f.roll = sin(u * 2 * PI) * 0.55; f.yaw = sin(u * PI) * 0.75; f.hy = -sin(u * PI) * 0.6; f.pitch = -cos(u * PI) * 0.35;
      f.legs = u < 1 ? [[-0.7, 0.85], [-0.7, 0.85], [1.3 * sin(u * PI), 1.05], [0.8 * sin(u * PI), 1.05]] : [[0, PLANT], [0, PLANT], [0, PLANT], [0, PLANT]]; f.ear = 0.5; f.splay = 0.4; break;
    }
    case 'nudge': { // picks the toy up with its teeth and flicks it
      const u = (k % 0.9) / 0.9, up = u > 0.55 ? sin(((u - 0.55) / 0.45) * PI) : 0; f.hdy = -0.09 * (1 - up); f.hdz = 0.05; f.hx = 0.45 * (1 - up) - 0.55 * up; f.pitch = 0.1 - 0.2 * up; f.ear = 0.3 + up * 0.4; break;
    }
  }
  return { f, shut, tongue };
}

const E = new THREE.Euler(), V = new THREE.Vector3(), C = new THREE.Vector3();

/** Puts a rig (built with four legs) into its poses, easing from one to the next. */
export class Poser {
  pose: PalPose = 'stand';
  private k = 0;
  private from: number[] = [];
  private shown: number[] = [];
  private mix = 1;
  private readonly hips: THREE.Vector3[];
  constructor(private r: Rig, private kind: PetKind) { this.hips = r.legs!.map((l) => l.position.clone()); }
  /** seconds in this pose */
  get time() { return this.k; }

  set(p: PalPose, again = false) { if (p === this.pose && !again) return; this.pose = p; this.k = 0; this.mix = 0; this.from = this.shown.slice(); }

  apply(t: number, dt: number, stride: number, blink: boolean) {
    const r = this.r; this.k += dt; this.mix = Math.min(1, this.mix + dt / (this.pose === 'pounce' || this.pose === 'binky' ? 0.1 : 0.28));
    const { f, shut, tongue } = figure(this.pose, this.kind, t, this.k, stride);
    // the body turns about its own middle, not about the ground under it
    const c = r.hip! + 0.075; E.set(f.pitch, f.yaw, f.roll); C.set(0, c, 0);
    V.copy(C).applyEuler(E); const px = -V.x, py = c - V.y + f.y, pz = -V.z + f.z;
    const v = [px, py, pz, f.pitch, f.yaw, f.roll, f.hx, f.hy, f.hz, f.hdy, f.hdz, f.tx, f.ty, f.tz, f.ear, f.splay, f.sq];
    f.legs.forEach(([a, k], i) => {
      let len = k;
      if (k === PLANT) { V.copy(this.hips[i]).applyEuler(E); len = THREE.MathUtils.clamp((V.y + py) / (r.hip! * Math.max(0.35, cos(a))), 0.3, 1.9); }
      v.push(a - f.pitch, len);
    });
    const w = ease(this.mix);
    if (w < 1 && this.from.length === v.length) for (let i = 0; i < v.length; i++) v[i] = this.from[i] + (v[i] - this.from[i]) * w;
    this.shown = v;
    r.body.position.set(v[0], v[1], v[2]); r.body.rotation.set(v[3], v[4], v[5]); r.body.scale.set(1, v[16], 1);
    r.head.rotation.set(v[6], v[7], v[8]); r.head.position.set(0, this.headY + v[9], this.headZ + v[10]);
    r.tail.rotation.set(v[11], v[12], v[13]);
    r.ears?.forEach((e, i) => e.rotation.set(-v[14] + (i ? sin(t * 1.9) * 0.04 : 0), 0, (i ? 1 : -1) * v[15]));
    r.legs!.forEach((l, i) => { l.rotation.x = v[17 + i * 2]; l.scale.y = v[18 + i * 2]; });
    if (r.nose) { const s = 1 + Math.max(0, sin(t * 21)) * 0.18 * (this.pose === 'sleep' ? 0.3 : 1); r.nose.scale.set(s, 2 - s, 1); }
    r.lids.visible = shut || blink; if (r.tongue) r.tongue.visible = tongue;
  }
  private headY = 0; private headZ = 0;
  /** remember where the head sits on the body */
  rest() { this.headY = this.r.head.position.y; this.headZ = this.r.head.position.z; return this; }
}
