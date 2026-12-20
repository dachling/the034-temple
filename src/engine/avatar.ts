import * as THREE from 'three';
import type { AvatarLook, PoseId } from './types';
import { Tex } from './textures';
import { anim, compact, toon } from './legends';

const BLUSH = new THREE.MeshBasicMaterial({ color: 0xff9aa8, transparent: true, opacity: 0.55, depthWrite: false });

// Procedural, original "chibi" avatar with a lightweight joint hierarchy.
// Poses are target joint angles; the avatar blends towards them each frame and
// layers cyclic motion (walk cycle, tapping, bead counting) on top.

interface PoseT {
  hipY: number; torso: number; head: number;
  lShX: number; lShZ: number; rShX: number; rShZ: number; lEl: number; rEl: number;
  lLeg: number; rLeg: number; lKnee: number; rKnee: number; legSpread: number; rootX: number;
}
const BASE: PoseT = { hipY: 0, torso: 0, head: 0, lShX: 0, lShZ: 0.12, rShX: 0, rShZ: -0.12, lEl: 0, rEl: 0, lLeg: 0, rLeg: 0, lKnee: 0, rKnee: 0, legSpread: 0, rootX: 0 };
const palms = { lShX: -1.05, rShX: -1.05, lShZ: -0.55, rShZ: 0.55, lEl: -1.25, rEl: -1.25 };
const sitLegs = { hipY: -0.62, lLeg: -1.45, rLeg: -1.45, lKnee: 2.3, rKnee: 2.3, legSpread: 0.8 };
const kneelLegs = { hipY: -0.42, lLeg: 0.05, rLeg: 0.05, lKnee: 1.6, rKnee: 1.6 };

export const POSES: Record<PoseId, Partial<PoseT>> = {
  idle: {},
  walk: {},
  greet: { ...palms, torso: 0.35, head: 0.2 },
  palms: { ...palms },
  bow: { ...palms, torso: 0.9, head: 0.3 },
  sit: { ...sitLegs, lShX: -0.5, rShX: -0.5, lEl: -0.6, rEl: -0.6 },
  meditate: { ...sitLegs, lShX: -0.35, rShX: -0.35, lShZ: -0.15, rShZ: 0.15, lEl: -1.3, rEl: -1.3, head: 0.12 },
  kneel: { ...kneelLegs, ...palms },
  prostrate: { ...kneelLegs, torso: 1.25, head: 0.2, lShX: -2.6, rShX: -2.6, lShZ: 0.1, rShZ: -0.1, lEl: 0, rEl: 0 },
  incense: { ...palms, lShX: -1.6, rShX: -1.6, lEl: -1.1, rEl: -1.1, torso: 0.15 },
  beads: { lShX: -0.9, rShX: -0.9, lShZ: -0.4, rShZ: 0.4, lEl: -1.1, rEl: -1.0, head: 0.25 },
  tea: { ...sitLegs, rShX: -0.8, rEl: -1.9, lShX: -0.6, lEl: -1.2 },
  bell: { lShX: -1.2, rShX: -1.2, lEl: -0.3, rEl: -0.3, torso: 0.1 },
  woodfish: { ...sitLegs, lShX: -0.7, lEl: -0.9, rShX: -0.9, rEl: -0.7, lShZ: -0.3 },
  read: { ...sitLegs, lShX: -0.9, rShX: -0.9, lEl: -1.2, rEl: -1.2, lShZ: -0.25, rShZ: 0.25, head: 0.35 },
};

const SKIN = 0xf2c9a4;
const HIP = 0.48, HIPK = HIP / 0.72; // poses were authored for the taller figure
const IRIS = [0x6a4028, 0x3a72c8, 0x3a8a5a, 0xb07a2a, 0x4a3a5a, 0x2f5f9a];
const MOUTH = new THREE.MeshBasicMaterial({ color: 0xc0505c });
const LASH = new THREE.MeshBasicMaterial({ color: 0x3a2420 });
const WHITE = new THREE.MeshBasicMaterial({ color: 0xffffff });
const PUPIL = new THREE.MeshBasicMaterial({ color: 0x15101a });
MOUTH.userData.vc = LASH.userData.vc = WHITE.userData.vc = PUPIL.userData.vc = 2; // fold into the shared unlit colours
const irisMats = new Map<number, THREE.MeshBasicMaterial>();
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** Big round baby eye: white, a large coloured iris, pupil, two catchlights and an upper lid line. Faces +z. */
function babyEye(iris: number) {
  let im = irisMats.get(iris);
  if (!im) { im = new THREE.MeshBasicMaterial({ color: iris }); im.userData.vc = 2; irisMats.set(iris, im); }
  const light = new THREE.MeshBasicMaterial({ color: new THREE.Color(iris).offsetHSL(0, 0, 0.18) }); light.userData.vc = 2;
  const g = new THREE.Group();
  const s = (r: number, m: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); };
  s(0.115, WHITE, 0, 0, 0, 0.88, 1.05, 0.42);
  s(0.09, im, 0, -0.008, 0.018, 0.9, 1.0, 0.4);
  s(0.06, light, 0, -0.035, 0.026, 0.9, 0.6, 0.4);
  s(0.05, PUPIL, 0, -0.004, 0.032, 0.9, 1.0, 0.4);
  s(0.032, WHITE, 0.034, 0.042, 0.045, 1, 1, 0.4);
  s(0.014, WHITE, -0.03, -0.045, 0.045, 1, 1, 0.4);
  const lid = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.016, 4, 14, Math.PI * 0.9), LASH); lid.position.set(0, 0.004, 0.02); lid.rotation.z = Math.PI * 0.05; g.add(lid);
  return g;
}

const HAIR_STYLES = ['tuft', 'curly', 'buns', 'bob', 'sidePony', 'fringe', 'topknot', 'pigtails'] as const;
type Add = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x?: number, y?: number, z?: number) => THREE.Mesh;
type Ball = (p: THREE.Object3D, r: number, m: THREE.Material, x: number, y: number, z: number, sx?: number, sy?: number, sz?: number, seg?: number) => THREE.Mesh;
/** Eight original toddler hairstyles. The head is a 0.5 m sphere centred at y 0.42. */
function hairStyle(style: typeof HAIR_STYLES[number], head: THREE.Object3D, hm: THREE.Material, accent: THREE.Material, add: Add, ball: Ball) {
  const cap = (theta = 0.5, tilt = -0.38) => { const c = add(head, new THREE.SphereGeometry(0.525, 26, 14, 0, Math.PI * 2, 0, Math.PI * theta), hm, 0, 0.44, -0.02); c.rotation.x = tilt; return c; };
  const bangs = (n: number, r: number, drop: number) => { for (let i = 0; i < n; i++) { const a = -0.95 + (i / (n - 1)) * 1.9; ball(head, r, hm, Math.sin(a) * 0.4, 0.74 - Math.abs(a) * 0.1 - drop, Math.cos(a) * 0.3, 1, 0.8, 0.65, 10); } };
  if (style === 'tuft') {
    // a soft fuzz cap and one springy curl on top
    cap(0.38, -0.25);
    for (let k = 0; k < 4; k++) { const c = add(head, new THREE.ConeGeometry(0.06 - k * 0.01, 0.22, 7), hm, -0.02 + k * 0.03, 0.98 + k * 0.03, 0.12 - k * 0.04); c.rotation.set(-0.3 - k * 0.25, 0, -0.3 + k * 0.35); }
    const curl = add(head, new THREE.TorusGeometry(0.05, 0.018, 5, 12, Math.PI * 1.4), hm, 0.08, 1.1, 0.02); curl.rotation.y = Math.PI / 2;
  } else if (style === 'curly') {
    cap(0.48);
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, rr = 0.3 + (i % 3) * 0.08; ball(head, 0.1, hm, Math.cos(a) * rr, 0.82 + Math.sin(i) * 0.06, Math.sin(a) * rr - 0.04, 1, 1, 1, 8); }
  } else if (style === 'buns') {
    cap(0.5); bangs(6, 0.1, 0.04);
    for (const sx of [-1, 1]) { ball(head, 0.16, hm, sx * 0.3, 0.9, -0.06); ball(head, 0.05, accent, sx * 0.2, 0.86, 0.06, 1.4, 0.8, 0.8, 8); }
  } else if (style === 'bob') {
    cap(0.55); bangs(7, 0.11, 0.06);
    for (const sx of [-1, 1]) add(head, new THREE.CapsuleGeometry(0.12, 0.28, 4, 10), hm, sx * 0.42, 0.34, -0.06);
    ball(head, 0.4, hm, 0, 0.36, -0.2, 1.15, 1.05, 0.75);
  } else if (style === 'sidePony') {
    cap(0.52); bangs(6, 0.1, 0.04);
    ball(head, 0.06, accent, 0.42, 0.62, -0.18);
    for (let k = 0; k < 4; k++) ball(head, 0.13 - k * 0.018, hm, 0.5 + k * 0.05, 0.52 - k * 0.14, -0.24 - k * 0.03);
  } else if (style === 'fringe') {
    cap(0.53); bangs(9, 0.09, 0.08);
    ball(head, 0.06, accent, -0.32, 0.72, 0.28, 1.4, 0.8, 0.6, 8); // a hair clip
  } else if (style === 'topknot') {
    cap(0.5);
    ball(head, 0.15, hm, 0, 1.02, -0.04);
    const ring = add(head, new THREE.TorusGeometry(0.11, 0.03, 6, 14), accent, 0, 0.92, -0.03); ring.rotation.x = Math.PI / 2;
  } else {
    // pigtails tied low behind the ears
    cap(0.52); bangs(6, 0.1, 0.04);
    for (const sx of [-1, 1]) {
      ball(head, 0.05, accent, sx * 0.44, 0.38, -0.14);
      for (let k = 0; k < 3; k++) ball(head, 0.1 - k * 0.015, hm, sx * (0.5 + k * 0.04), 0.28 - k * 0.12, -0.16);
    }
  }
}

export class Avatar {
  root = new THREE.Group();
  private hips = new THREE.Group();
  private torso = new THREE.Group();
  private head = new THREE.Group();
  private lSh = new THREE.Group(); private rSh = new THREE.Group();
  private lEl = new THREE.Group(); private rEl = new THREE.Group();
  private lLeg = new THREE.Group(); private rLeg = new THREE.Group();
  private lKnee = new THREE.Group(); private rKnee = new THREE.Group();
  private label?: THREE.Sprite;
  private bubble?: THREE.Sprite; private bubbleUntil = 0;
  private props = new THREE.Group();
  private beads: THREE.Mesh;
  private lids: THREE.Group;
  private blinkEvery = 3.5;
  private cur: PoseT = { ...BASE };
  pose: PoseId = 'idle';
  speed = 0;        // world units / s, drives walk cycle
  private phase = 0;
  private actionPulse = 0;
  readonly isNpc: boolean;

  constructor(public look: AvatarLook, name: string, opts: { self?: boolean; npc?: boolean } = {}) {
    this.isNpc = !!opts.npc;
    // Original chubby "temple baby" look: a head about half the body height, big round
    // eyes, round cheeks and soft toon shading. Each visitor gets a stable hairstyle and
    // eye colour picked from their name, so friends recognise each other.
    const robe = toon(look.robe, 0.1);
    const sash = toon(look.sash, 0.12);
    const skin = toon(look.skin || SKIN, 0.14);
    const cheek = toon(new THREE.Color(look.skin || SKIN).offsetHSL(0, 0.05, 0.02).getHex(), 0.16);
    const seed = hash(name + look.robe + look.sash);
    const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
    };
    const ball = (parent: THREE.Object3D, r: number, mat: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, seg = 14) => {
      const m = add(parent, new THREE.SphereGeometry(r, seg, Math.max(6, seg - 4)), mat, x, y, z); m.scale.set(sx, sy, sz); return m;
    };
    this.root.add(this.hips);
    this.hips.position.y = HIP;
    // short chubby legs with soft little shoes
    for (const [leg, knee, sx] of [[this.lLeg, this.lKnee, -1], [this.rLeg, this.rKnee, 1]] as const) {
      leg.position.set(sx * 0.13, 0.02, 0); this.hips.add(leg);
      add(leg, new THREE.CapsuleGeometry(0.125, 0.08, 4, 10), robe, 0, -0.1, 0);
      knee.position.set(0, -0.22, 0); leg.add(knee);
      add(knee, new THREE.CapsuleGeometry(0.105, 0.06, 4, 10), skin, 0, -0.07, 0);
      ball(knee, 0.12, sash, 0, -0.19, 0.05, 0.92, 0.62, 1.35);
      ball(knee, 0.05, toon(0xffffff, 0.2), 0, -0.15, 0.17, 1, 0.6, 0.5, 8);
    }
    // round tummy in a little robe, sash band and collar trim
    this.hips.add(this.torso);
    ball(this.torso, 0.34, robe, 0, 0.27, 0, 1, 1.02, 0.9, 20);
    const band = add(this.torso, new THREE.CylinderGeometry(0.335, 0.335, 0.1, 20, 1, true), sash, 0, 0.2, 0); band.scale.z = 0.92;
    const collar = add(this.torso, new THREE.TorusGeometry(0.17, 0.045, 6, 18), sash, 0, 0.55, 0.02); collar.rotation.x = Math.PI / 2;
    ball(this.torso, 0.05, sash, 0.12, 0.2, 0.31, 1, 1, 0.6, 8); // sash knot
    if (!look.hair) { // monks: a kasaya draped over one shoulder
      const k = add(this.torso, new THREE.CylinderGeometry(0.345, 0.35, 0.5, 18, 1, true, Math.PI * 0.05, Math.PI * 0.7), sash, 0, 0.3, 0); k.scale.z = 0.92; k.rotation.z = 0.35;
    }
    // the big round head
    this.head.position.y = 0.58; this.torso.add(this.head);
    ball(this.head, 0.5, skin, 0, 0.42, 0, 1.04, 0.98, 0.98, 28);
    for (const sx of [-1, 1]) {
      ball(this.head, 0.15, skin, sx * 0.23, 0.22, 0.3, 1, 0.8, 0.72); // chubby cheeks
      const bl = new THREE.Mesh(new THREE.CircleGeometry(0.07, 14), BLUSH); bl.position.set(sx * 0.26, 0.23, 0.425); bl.rotation.y = sx * 0.55; this.head.add(bl);
      ball(this.head, 0.09, skin, sx * 0.5, 0.36, 0.0, 0.55, 1, 0.8); // ears
      ball(this.head, 0.055, cheek, sx * 0.53, 0.36, 0.02, 0.4, 0.8, 0.6, 8);
    }
    // big round eyes with a soft upper-lid line, two catchlights and a sparkle
    const iris = IRIS[seed % IRIS.length];
    const eyeSpots: [number, number, number, number][] = [];
    for (const sx of [-1, 1]) {
      const e = babyEye(iris); e.position.set(sx * 0.19, 0.38, 0.43); e.rotation.y = sx * 0.32; this.head.add(e);
      eyeSpots.push([sx * 0.19, 0.38, 0.43, sx * 0.32]);
    }
    ball(this.head, 0.045, cheek, 0, 0.28, 0.49, 1.2, 0.85, 0.8, 10); // button nose
    const smile = add(this.head, new THREE.TorusGeometry(0.055, 0.013, 5, 14, Math.PI), MOUTH, 0, 0.18, 0.47); smile.rotation.z = Math.PI;
    // blink lids (also closed while bowing and meditating)
    this.lids = anim(new THREE.Group()); this.head.add(this.lids);
    for (const [x, y, z, ry] of eyeSpots) {
      const l = ball(this.lids, 0.125, skin, x, y + 0.01, z + 0.012, 0.85, 1.12, 0.5); l.rotation.y = ry;
      const lash = add(this.lids, new THREE.TorusGeometry(0.075, 0.014, 4, 12, Math.PI), LASH, x, y - 0.02, z + 0.07); lash.rotation.set(0, ry, Math.PI);
    }
    this.lids.visible = false;
    if (look.hair) {
      const hc = new THREE.Color(look.hair); const hsl = { h: 0, s: 0, l: 0 }; hc.getHSL(hsl);
      const hm = toon(hc.setHSL(hsl.h, Math.max(0.3, hsl.s), Math.max(0.22, hsl.l)).getHex(), 0.14);
      for (const sx of [-1, 1]) { const b = add(this.head, new THREE.TorusGeometry(0.06, 0.014, 4, 10, Math.PI * 0.8), hm, sx * 0.19, 0.55, 0.43); b.rotation.set(0, sx * 0.3, Math.PI * 0.6); } // brows
      hairStyle(HAIR_STYLES[(seed >> 3) % HAIR_STYLES.length], this.head, hm, toon(look.sash, 0.3), add, ball);
    } else {
      // monks: a smooth shaven head with a soft sheen
      add(this.head, new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 }), -0.16, 0.78, 0.22);
    }
    // short chubby arms with mitten hands
    for (const [sh, el, sx] of [[this.lSh, this.lEl, -1], [this.rSh, this.rEl, 1]] as const) {
      sh.position.set(sx * 0.33, 0.44, 0); this.torso.add(sh);
      add(sh, new THREE.CapsuleGeometry(0.095, 0.08, 4, 10), robe, 0, -0.09, 0);
      el.position.set(0, -0.19, 0); sh.add(el);
      add(el, new THREE.CapsuleGeometry(0.085, 0.04, 4, 10), robe, 0, -0.05, 0);
      ball(el, 0.09, skin, 0, -0.16, 0.01, 1, 1, 0.9);
      ball(el, 0.035, skin, sx * -0.06, -0.13, 0.05); // thumb
    }
    // prayer beads (mala) — hidden unless counting
    this.beads = add(this.lEl, new THREE.TorusGeometry(0.11, 0.025, 6, 18), new THREE.MeshStandardMaterial({ color: 0x5b3420, roughness: 0.4 }), 0.02, -0.22, 0.04);
    this.beads.visible = false;
    this.root.add(this.props);
    this.blinkEvery = 2.8 + (seed % 17) / 6;
    // merge the pieces that move together (fewer draw calls with many visitors)
    [this.hips, this.torso, this.head, this.lSh, this.rSh, this.lEl, this.rEl, this.lLeg, this.rLeg, this.lKnee, this.rKnee, this.props, this.beads].forEach(anim);
    compact(this.root);
    this.setName(name, opts);
  }

  setName(name: string, opts: { self?: boolean; npc?: boolean } = {}) {
    if (this.label) { this.root.remove(this.label); this.label.material.map?.dispose(); this.label.material.dispose(); }
    const text = opts.npc ? `AI · ${name}` : opts.self ? `● ${name}` : name;
    const bg = opts.npc ? 'rgba(215,232,255,0.92)' : opts.self ? 'rgba(255,236,200,0.95)' : 'rgba(255,255,255,0.9)';
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.label(text, bg), depthTest: false, transparent: true }));
    s.scale.set(2.2, 0.41, 1); s.position.y = 2.45; s.renderOrder = 10;
    this.label = s; this.root.add(s);
  }

  say(text: string, now: number, secs = 4) {
    if (this.bubble) { this.root.remove(this.bubble); this.bubble.material.map?.dispose(); }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.label(text, 'rgba(255,250,235,0.97)', '#5a3b12'), depthTest: false, transparent: true }));
    s.scale.set(2.6, 0.49, 1); s.position.y = 2.95; s.renderOrder = 11;
    this.bubble = s; this.root.add(s); this.bubbleUntil = now + secs;
  }

  showLabel(v: boolean) { if (this.label) this.label.visible = v; }

  /** Short one-shot motion used for strikes (bell, wooden fish, bead advance). */
  pulse() { this.actionPulse = 1; }

  setPose(p: PoseId) {
    if (p === this.pose) return;
    this.pose = p;
    this.beads.visible = p === 'beads';
    this.props.clear();
    if (p === 'incense') {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 4), new THREE.MeshStandardMaterial({ color: 0xb33a2a }));
      stick.position.set(0, -0.26, 0.05); this.lEl.add(stick); this.props.userData.tmp = stick;
    } else if (this.props.userData.tmp) { (this.props.userData.tmp as THREE.Object3D).removeFromParent(); this.props.userData.tmp = null; }
    if (p === 'woodfish') {
      const fish = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshStandardMaterial({ color: 0x8a4a22, roughness: 0.4 }));
      fish.scale.set(1.2, 0.85, 1); fish.position.set(0, 0.06, 0.45); this.props.add(fish);
    }
    if (p === 'tea') {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.08, 10), new THREE.MeshStandardMaterial({ color: 0xf6f2ea }));
      cup.position.set(0, -0.22, 0.05); this.rEl.add(cup); this.props.userData.tmp = cup;
    }
    if (p === 'read') {
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.26), new THREE.MeshStandardMaterial({ color: 0xf3e6c4 }));
      book.position.set(0, 0.25, 0.42); book.rotation.x = -0.5; this.props.add(book);
    }
  }

  update(dt: number, now: number) {
    const target: PoseT = { ...BASE, ...POSES[this.pose] };
    const moving = this.speed > 0.2;
    if (moving) {
      this.phase += dt * this.speed * 3.2;
      const s = Math.sin(this.phase);
      // bouncy toddler waddle: big bob, arms swinging wide
      Object.assign(target, { lLeg: s * 0.7, rLeg: -s * 0.7, lKnee: Math.max(0, -s) * 0.6, rKnee: Math.max(0, s) * 0.6, lShX: -s * 0.6, rShX: s * 0.6, lShZ: 0.3, rShZ: -0.3, hipY: Math.abs(Math.cos(this.phase)) * 0.09 });
    } else if (this.pose === 'idle') {
      target.torso = Math.sin(now * 1.3) * 0.02;
      target.head = Math.sin(now * 0.7) * 0.05;
    }
    // layered cyclic motion
    if (this.pose === 'meditate') target.torso = Math.sin(now * 0.8) * 0.02;
    if (this.pose === 'beads') target.lEl += Math.sin(now * 3) * 0.05;
    this.actionPulse = Math.max(0, this.actionPulse - dt * 3);
    const pz = Math.sin(this.actionPulse * Math.PI);
    if (this.pose === 'woodfish') target.rShX -= pz * 0.5;
    if (this.pose === 'bell') { target.lShX -= pz * 0.4; target.rShX -= pz * 0.4; target.torso += pz * 0.2; }
    if (this.pose === 'beads') target.lEl -= pz * 0.25;
    const k = 1 - Math.exp(-dt * 8);
    for (const key of Object.keys(target) as (keyof PoseT)[]) this.cur[key] += (target[key] - this.cur[key]) * k;
    const c = this.cur;
    this.hips.position.y = HIP + c.hipY * HIPK;
    this.hips.rotation.z = moving ? Math.sin(this.phase) * 0.09 : 0;
    this.torso.rotation.x = c.torso;
    this.head.rotation.x = c.head;
    this.head.rotation.z = moving ? -Math.sin(this.phase) * 0.06 : Math.sin(now * 0.9) * 0.03;
    // blink every few seconds; eyes rest closed while bowing or meditating
    const closed = this.pose === 'bow' || this.pose === 'meditate' || this.pose === 'prostrate';
    this.lids.visible = closed || (now % this.blinkEvery) < 0.13;
    this.lSh.rotation.set(c.lShX, 0, c.lShZ); this.rSh.rotation.set(c.rShX, 0, c.rShZ);
    this.lEl.rotation.x = c.lEl; this.rEl.rotation.x = c.rEl;
    this.lLeg.rotation.set(c.lLeg, 0, -c.legSpread * 0.4); this.rLeg.rotation.set(c.rLeg, 0, c.legSpread * 0.4);
    this.lLeg.rotation.y = -c.legSpread * 0.6; this.rLeg.rotation.y = c.legSpread * 0.6;
    this.lKnee.rotation.x = c.lKnee; this.rKnee.rotation.x = c.rKnee;
    if (this.bubble && now > this.bubbleUntil) { this.root.remove(this.bubble); this.bubble = undefined; }
  }

  dispose() {
    this.root.traverse((o) => {
      if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
    });
    this.root.removeFromParent();
  }
}

export const ROBES: AvatarLook[] = [
  { kind: 'monk', robe: 0xb9b4a8, sash: 0xd8a84a, skin: SKIN, hair: 0 },
  { kind: 'monk', robe: 0x8f9a8a, sash: 0x9b5a2c, skin: 0xe8b98f, hair: 0 },
  { kind: 'monk', robe: 0xc98b3a, sash: 0x8e3b23, skin: 0xd9a57c, hair: 0 },
  { kind: 'visitor', robe: 0x5e7fa6, sash: 0xe9e2d0, skin: SKIN, hair: 0x2a1f18 },
  { kind: 'visitor', robe: 0xe8e0cf, sash: 0x7a9a7c, skin: 0xc8946c, hair: 0x1c1410 },
  { kind: 'visitor', robe: 0x9a6a8c, sash: 0xf0d9a0, skin: 0xf0d0b4, hair: 0x5a3a22 },
];
