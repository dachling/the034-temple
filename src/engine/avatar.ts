import * as THREE from 'three';
import type { AvatarLook, PoseId } from './types';
import { Tex } from './textures';
import { anim, compact } from './legends';
import { GLOSS, MATTE, cloth, girth, headAt, headGeometry, paint, ribbon, spot, type Ring } from './figure';

// Procedural, original novice monk (沙弥) with a lightweight joint hierarchy: a child's proportions, shaven head,
// crossed grey robe, dark open vest and long wooden beads (look chosen by the owner, 2026-12-26).
// Poses are target joint angles; the avatar blends towards them each frame and
// layers cyclic motion (walk cycle, tapping, bead counting) on top.

interface PoseT {
  hipY: number; torso: number; head: number;
  lShX: number; lShZ: number; rShX: number; rShZ: number; lEl: number; rEl: number;
  lLeg: number; rLeg: number; lKnee: number; rKnee: number; legSpread: number; rootX: number;
  /** forearms turned in towards each other */ elIn: number;
}
const BASE: PoseT = { hipY: 0, torso: 0, head: 0, lShX: 0, lShZ: 0.12, rShX: 0, rShZ: -0.12, lEl: 0, rEl: 0, lLeg: 0, rLeg: 0, lKnee: 0, rKnee: 0, legSpread: 0, rootX: 0, elIn: 0 };
const palms = { lShX: -0.72, rShX: -0.72, lShZ: -0.42, rShZ: 0.42, lEl: -1.72, rEl: -1.72, elIn: 0.68 };
const sitLegs = { hipY: -0.62, lLeg: -1.45, rLeg: -1.45, lKnee: 2.3, rKnee: 2.3, legSpread: 0.8 };
const kneelLegs = { hipY: -0.42, lLeg: 0.05, rLeg: 0.05, lKnee: 1.6, rKnee: 1.6 };

export const POSES: Record<PoseId, Partial<PoseT>> = {
  idle: {},
  walk: {},
  greet: { ...palms, torso: 0.35, head: 0.2 },
  palms: { ...palms },
  bow: { ...palms, torso: 0.9, head: 0.3 },
  sit: { ...sitLegs, lShX: -0.5, rShX: -0.5, lEl: -0.6, rEl: -0.6 },
  meditate: { ...sitLegs, lShX: -0.35, rShX: -0.35, lShZ: -0.15, rShZ: 0.15, lEl: -0.95, rEl: -0.95, elIn: 0.6, head: 0.12 },
  kneel: { ...kneelLegs, ...palms },
  prostrate: { ...kneelLegs, torso: 1.25, head: 0.2, lShX: -2.6, rShX: -2.6, lShZ: 0.1, rShZ: -0.1, lEl: 0, rEl: 0, elIn: 0 },
  incense: { ...palms, lShX: -1.6, rShX: -1.6, lEl: -0.95, rEl: -0.95, torso: 0.15 },
  beads: { lShX: -0.9, rShX: -0.9, lShZ: -0.4, rShZ: 0.4, lEl: -1.1, rEl: -1.0, elIn: 0.3, head: 0.25 },
  tea: { ...sitLegs, rShX: -0.8, rEl: -1.9, lShX: -0.6, lEl: -1.2 },
  bell: { lShX: -1.2, rShX: -1.2, lEl: -0.3, rEl: -0.3, torso: 0.1 },
  woodfish: { ...sitLegs, lShX: -0.7, lEl: -0.9, rShX: -0.9, rEl: -0.7, lShZ: -0.3 },
  read: { ...sitLegs, lShX: -0.9, rShX: -0.9, lEl: -1.2, rEl: -1.2, lShZ: -0.25, rShZ: 0.25, head: 0.35 },
};

const SKIN = 0xeec3a0;
const HIP = 0.745, THIGH = 0.33;
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** The body under the robe, from the neck down to the hips, and the robe's skirt below it. */
const BODY: Ring[] = [[0.555, 0.085, 0.08], [0.51, 0.125, 0.1], [0.46, 0.205, 0.135], [0.38, 0.222, 0.15], [0.24, 0.212, 0.158], [0.1, 0.214, 0.162], [-0.03, 0.222, 0.168]];
const LAP: Ring[] = [[0.05, 0.1, 0.08], [0.028, 0.224, 0.17]];
const SKIRT: Ring[] = [[0.03, 0.224, 0.17], [-0.12, 0.236, 0.182], [-0.42, 0.268, 0.22]];
/** Chest surface: x across, y up, measured at the front. */
const chestAt = (x: number, y: number, out: number, p: THREE.Vector3) => {
  const [rx, rz] = girth(BODY, y), k = THREE.MathUtils.clamp(x / rx, -0.99, 0.99);
  return p.set(x + out * k, y, Math.sqrt(1 - k * k) * rz + out);
};
const MALA = 0x6e2a1e;

/** A figure with a floating name and a speech bubble. */
export class NameTag {
  root = new THREE.Group();
  private label?: THREE.Sprite;
  private bubble?: THREE.Sprite; private bubbleUntil = 0; private top = 2.2;

  protected tag(text: string, bg: string, y: number) {
    if (this.label) { this.root.remove(this.label); this.label.material.map?.dispose(); this.label.material.dispose(); }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.label(text, bg), depthTest: false, transparent: true }));
    s.scale.set(2.2, 0.41, 1); s.position.y = this.top = y; s.renderOrder = 10;
    this.label = s; this.root.add(s);
  }

  /** long: wrap the words over as many lines as they need */
  say(text: string, now: number, secs = 4, long = false) {
    if (this.bubble) { this.root.remove(this.bubble); this.bubble.material.map?.dispose(); this.bubble.material.dispose(); }
    const map = long ? Tex.bubble(text) : Tex.label(text, 'rgba(255,250,235,0.97)', '#5a3b12'), h = long ? (map.image as HTMLCanvasElement).height / 200 : 0.49;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true }));
    s.scale.set(long ? 2.56 : 2.6, h, 1); s.position.y = this.top + 0.235 + h / 2; s.renderOrder = 11;
    this.bubble = s; this.root.add(s); this.bubbleUntil = now + secs;
  }

  showLabel(v: boolean) { if (this.label) this.label.visible = v; }

  protected tick(now: number) { if (this.bubble && now > this.bubbleUntil) { this.root.remove(this.bubble); this.bubble = undefined; } }
}

export class Avatar extends NameTag {
  private hips = new THREE.Group();
  private torso = new THREE.Group();
  private skirt = new THREE.Group();
  private head = new THREE.Group();
  private lSh = new THREE.Group(); private rSh = new THREE.Group();
  private lEl = new THREE.Group(); private rEl = new THREE.Group();
  private lLeg = new THREE.Group(); private rLeg = new THREE.Group();
  private lKnee = new THREE.Group(); private rKnee = new THREE.Group();
  private props = new THREE.Group();
  private beads: THREE.Mesh;
  private lids: THREE.Group;
  private blinkEvery = 3.5;
  private cur: PoseT = { ...BASE };
  pose: PoseId = 'idle';
  speed = 0;        // world units / s, drives walk cycle
  private phase = 0;
  private actionPulse = 0;

  constructor(public look: AvatarLook, name: string, opts: { self?: boolean; npc?: boolean } = {}) {
    super();
    const monk = !!opts.npc; // the resident monks wear a kasaya over one shoulder; visitors wear the open vest
    const robe = new THREE.Color(look.robe), sash = new THREE.Color(look.sash), skin = new THREE.Color(look.skin || SKIN);
    const shade = (c: THREE.Color, k: number) => c.clone().multiplyScalar(k);
    const stubble = skin.clone().lerp(new THREE.Color(0x272524), 0.78), blush = skin.clone().lerp(new THREE.Color(0xe0705c), 0.45);
    const dark = new THREE.Color(0x1a1312), white = new THREE.Color(0xf4f1ea);
    const seed = hash(name + look.robe + look.sash);
    const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, tint: Parameters<typeof paint>[1] | null, x = 0, y = 0, z = 0, mat: THREE.Material = MATTE) => {
      if (tint !== null) paint(geo, tint);
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
    };
    const ball = (parent: THREE.Object3D, r: number, tint: THREE.Color | number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, seg = 12, mat: THREE.Material = MATTE) => {
      const m = add(parent, new THREE.SphereGeometry(r, seg, Math.max(5, seg - 4)), tint, x, y, z, mat); m.scale.set(sx, sy, sz); return m;
    };
    this.root.add(this.hips); this.hips.position.y = HIP;

    // loose trousers, white socks and black cloth shoes
    const trouser = shade(robe, 0.86);
    for (const [leg, knee, sx] of [[this.lLeg, this.lKnee, -1], [this.rLeg, this.rKnee, 1]] as const) {
      leg.position.set(sx * 0.1, 0, 0); this.hips.add(leg);
      add(leg, new THREE.CapsuleGeometry(0.092, 0.2, 3, 10), trouser, 0, -0.17, 0);
      knee.position.set(0, -THIGH, 0); leg.add(knee);
      add(knee, cloth([[0.06, 0.088, 0.088], [-0.1, 0.092, 0.092], [-0.25, 0.066, 0.066]], { seg: 10, rows: 4 }), trouser);
      add(knee, cloth([[-0.23, 0.052, 0.052], [-0.33, 0.05, 0.054]], { seg: 9, rows: 1 }), white);
      ball(knee, 0.075, dark, 0, -0.345, 0.045, 0.86, 0.6, 1.5);
    }

    // the robe: body, and a skirt that sways when walking and pools round the lap when seated
    this.hips.add(this.torso, this.skirt);
    add(this.torso, cloth(BODY, { seg: 22, rows: 12 }), robe);
    add(this.skirt, cloth(SKIRT, { seg: 28, rows: 5, fold: 0.012 }), (_x, y, _z, c) => { c.copy(robe).multiplyScalar(1 + y * 0.35); });
    add(this.skirt, cloth(LAP, { seg: 20, rows: 1 }), robe); // closes the top when the skirt spreads
    // white under-collar, then the lapels: one passes over the other and runs down to the side
    add(this.torso, ribbon(chestAt, [[-0.088, 0.55], [-0.045, 0.485], [0.004, 0.425]], () => 0.036, 0.018), white);
    add(this.torso, ribbon(chestAt, [[0.088, 0.55], [0.045, 0.485], [-0.004, 0.425]], () => 0.036, 0.02), white);
    const trim = shade(robe, 1.16), seam = shade(robe, 0.62);
    add(this.torso, ribbon(chestAt, [[-0.112, 0.55], [-0.07, 0.47], [-0.015, 0.395]], () => 0.052, 0.024), trim);
    add(this.torso, ribbon(chestAt, [[0.112, 0.55], [0.07, 0.47], [0.0, 0.375], [-0.08, 0.265], [-0.135, 0.19]], (t) => 0.052 * (1 - 0.25 * t * t), 0.029), trim);
    add(this.torso, ribbon(chestAt, [[0.078, 0.55], [0.041, 0.455], [-0.028, 0.35], [-0.1, 0.247], [-0.142, 0.182]], () => 0.007, 0.034), seam);
    if (monk) {
      const top = (a: number) => 0.33 + 0.17 * Math.sin(a); // over the left shoulder, under the right arm
      add(this.torso, cloth(BODY, { seg: 26, rows: 7, out: 0.034, top, bottom: () => -0.03 }), sash);
      add(this.torso, cloth(BODY, { seg: 26, rows: 1, out: 0.039, top, bottom: (a) => top(a) - 0.035 }), shade(sash, 0.72));
      add(this.skirt, cloth(SKIRT, { seg: 28, rows: 4, out: 0.02, fold: 0.012, bottom: () => -0.33 }), sash);
      add(this.skirt, cloth(LAP, { seg: 20, rows: 1, out: 0.02 }), sash);
    } else {
      // the open vest
      add(this.torso, cloth(BODY, { seg: 22, rows: 8, out: 0.03, gap: 0.72, top: (a) => 0.5 - 0.02 * Math.cos(a) }), sash);
      add(this.skirt, cloth(SKIRT, { seg: 26, rows: 4, out: 0.026, gap: 0.72, fold: 0.012, bottom: () => -0.37 }), sash);
      add(this.skirt, cloth(LAP, { seg: 20, rows: 1, out: 0.026, gap: 1.15 }), sash);
    }

    // long wooden beads: round the neck and down past the waist
    const loop = new THREE.CatmullRomCurve3((
      [[0, 0.545, -0.11], [-0.118, 0.55, -0.02], [-0.13, 0.475, 0.142], [-0.132, 0.3, 0.168], [-0.115, 0.12, 0.186], [-0.06, 0.0, 0.205], [0, -0.03, 0.212], [0.06, 0.0, 0.205], [0.115, 0.12, 0.186], [0.132, 0.3, 0.168], [0.13, 0.475, 0.142], [0.118, 0.55, -0.02]]
    ).map(([x, y, z]) => new THREE.Vector3(x, y, z)), true);
    const n = Math.round(loop.getLength() / 0.0335), wood = new THREE.Color(MALA);
    for (let i = 0; i < n; i++) { const p = loop.getPointAt(i / n); add(this.torso, new THREE.SphereGeometry(0.0178, 7, 5), shade(wood, 0.88 + ((i * 7) % 5) * 0.07), p.x, p.y, p.z, GLOSS); }

    // ---- head
    this.head.position.y = 0.53; this.torso.add(this.head);
    const face = new THREE.Group(); face.position.y = 0.262; face.scale.setScalar(0.9); this.head.add(face);
    add(this.head, cloth([[0.1, 0.075, 0.075], [-0.02, 0.082, 0.078]], { seg: 12, rows: 1 }), shade(skin, 0.93));
    add(face, headGeometry(skin, stubble, blush), null);
    for (const sx of [-1, 1]) {
      const ear = ball(face, 0.07, skin, sx * 0.258, -0.02, -0.01, 0.42, 1, 0.72); ear.rotation.y = sx * -0.35;
      const inner = ball(face, 0.046, skin.clone().lerp(blush, 0.6).multiplyScalar(0.86), sx * 0.274, -0.015, 0.008, 0.3, 0.95, 0.62, 8); inner.rotation.y = sx * -0.35;
      // dark almond eyes: white, iris, pupil, a catchlight and the upper lash line
      const e = sx * 0.355, y = 0.03;
      add(face, spot(headAt, e, y, 0.158, 0.106, 0.003, 0.5), white, 0, 0, 0, GLOSS);
      add(face, spot(headAt, e - sx * 0.006, y + 0.002, 0.092, 0.099, 0.0055), [0x3a2115, 0x2c1a12, 0x4a2c1a][seed % 3], 0, 0, 0, GLOSS);
      add(face, spot(headAt, e - sx * 0.006, y + 0.002, 0.048, 0.052, 0.0075), 0x0c0807, 0, 0, 0, GLOSS);
      add(face, spot(headAt, e + 0.03, y + 0.04, 0.022, 0.023, 0.0095, 0, 8), 0xffffff, 0, 0, 0, GLOSS);
      const lash: [number, number][] = [[e - sx * 0.158, y - 0.004], [e - sx * 0.09, y + 0.08], [e, y + 0.108], [e + sx * 0.095, y + 0.084], [e + sx * 0.168, y + 0.004]];
      add(face, ribbon(headAt, lash, (t) => 0.021 * (0.5 + t * 0.4), 0.009), dark);
      add(face, ribbon(headAt, lash.map(([a, b]) => [a, b + 0.04]), () => 0.009, 0.003), shade(blush, 0.72));
      // soft brows
      const arch = 0.012 * (seed % 3);
      add(face, ribbon(headAt, [[e - sx * 0.15, 0.238], [e, 0.256 + arch], [e + sx * 0.18, 0.228]], (t) => 0.042 * Math.sin(Math.PI * (0.2 + t * 0.72)), 0.003), stubble.clone().lerp(dark, 0.25));
      ball(face, 0.007, shade(blush, 0.55), sx * 0.019, -0.076, 0.276, 1.2, 0.7, 0.6, 6); // nostrils
    }
    // a small closed smile; the one in sunglasses smirks
    const up = look.shades ? 0.02 : 0, lip = blush.clone().lerp(new THREE.Color(0xb8433f), 0.5);
    add(face, ribbon(headAt, [[-0.18, -0.442], [-0.085, -0.49], [0, -0.499], [0.085, -0.49 + up * 0.5], [0.18, -0.442 + up]], (t) => 0.082 * Math.sin(Math.PI * (0.06 + t * 0.88)), 0.002), lip);
    add(face, ribbon(headAt, [[-0.21, -0.415], [-0.085, -0.478], [0, -0.487], [0.085, -0.478 + up * 0.5], [0.21, -0.415 + up]], () => 0.012, 0.0055), shade(lip, 0.45));
    if (look.shades) {
      // little round sunglasses, slid down the nose so the eyes peep over the top
      const gold = new THREE.Color(0xc9a35a);
      for (const sx of [-1, 1]) {
        const g = new THREE.Group(); g.position.set(sx * 0.092, -0.052, 0.283); g.rotation.set(0.1, sx * 0.2, 0); face.add(g);
        const lens = add(g, new THREE.SphereGeometry(0.056, 18, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0x2a1210, 0, 0, 0, GLOSS); lens.rotation.x = Math.PI / 2; lens.scale.y = 0.16;
        add(g, new THREE.TorusGeometry(0.057, 0.0052, 5, 22), gold, 0, 0, 0, GLOSS);
        const from = new THREE.Vector3(sx * 0.148, -0.046, 0.27), to = new THREE.Vector3(sx * 0.258, 0.012, 0.0);
        const arm = add(face, new THREE.CylinderGeometry(0.0045, 0.0045, from.distanceTo(to), 5), gold, 0, 0, 0, GLOSS);
        arm.position.copy(from).lerp(to, 0.5); arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
      }
      const bridge = add(face, new THREE.TorusGeometry(0.038, 0.0048, 5, 10, Math.PI), gold, 0, -0.048, 0.296, GLOSS); bridge.scale.y = 0.6;
    }
    // lids: closed while blinking, bowing and meditating
    this.lids = anim(new THREE.Group()); face.add(this.lids);
    for (const sx of [-1, 1]) {
      const e = sx * 0.355;
      add(this.lids, spot(headAt, e, 0.03, 0.18, 0.128, 0.0125, 0.3), skin);
      add(this.lids, ribbon(headAt, [[e - sx * 0.14, -0.005], [e, -0.042], [e + sx * 0.15, -0.005]], () => 0.018, 0.015), dark);
    }
    this.lids.visible = false;

    // wide sleeves, the vest's shoulder flaps and small hands
    for (const [sh, el, sx] of [[this.lSh, this.lEl, -1], [this.rSh, this.rEl, 1]] as const) {
      sh.position.set(sx * 0.2, 0.43, 0); this.torso.add(sh);
      ball(sh, 0.082, robe, 0, -0.012, 0, 1, 1, 1, 10);
      add(sh, cloth([[0.0, 0.08, 0.08], [-0.12, 0.08, 0.078], [-0.23, 0.078, 0.078]], { seg: 12, rows: 3 }), robe);
      if (!monk) add(sh, cloth([[0.082, 0.02, 0.03], [0.05, 0.078, 0.082], [-0.01, 0.104, 0.104], [-0.075, 0.122, 0.116]], { seg: 14, rows: 5 }), sash);
      el.position.set(0, -0.21, 0); sh.add(el);
      ball(el, 0.078, robe, 0, 0, 0, 1, 1, 1, 10);
      add(el, cloth([[0.0, 0.077, 0.077], [-0.17, 0.092, 0.1]], { seg: 12, rows: 3 }), robe);
      add(el, cloth([[-0.155, 0.094, 0.102], [-0.175, 0.094, 0.102]], { seg: 12, rows: 1 }), trim);
      ball(el, 0.045, skin, 0, -0.205, 0.004, 0.55, 1.5, 0.95);
      const thumb = ball(el, 0.015, skin, 0, -0.2, 0.046, 0.9, 2.1, 0.95, 7); thumb.rotation.x = -0.35;
    }
    // prayer beads (mala) — hidden unless counting
    this.beads = add(this.lEl, new THREE.TorusGeometry(0.085, 0.017, 6, 18), MALA, 0.02, -0.27, 0.03, GLOSS);
    this.beads.visible = false;
    this.root.add(this.props);
    this.blinkEvery = 2.8 + (seed % 17) / 6;
    // merge the pieces that move together (fewer draw calls with many visitors)
    [this.hips, this.torso, this.skirt, this.head, this.lSh, this.rSh, this.lEl, this.rEl, this.lLeg, this.rLeg, this.lKnee, this.rKnee, this.props, this.beads].forEach(anim);
    compact(this.root);
    this.setName(name, opts);
  }

  setName(name: string, opts: { self?: boolean; npc?: boolean } = {}) {
    this.tag(opts.npc ? `AI · ${name}` : opts.self ? `● ${name}` : name, opts.npc ? 'rgba(215,232,255,0.92)' : opts.self ? 'rgba(255,236,200,0.95)' : 'rgba(255,255,255,0.9)', 2.2);
  }

  /** Short one-shot motion used for strikes (bell, wooden fish, bead advance). */
  pulse() { this.actionPulse = 1; }
  /** the right hand strokes ('pet') or tosses ('throw') something in front: petting and playing with a companion */
  reach: '' | 'pet' | 'throw' = '';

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
    if (this.reach && !moving) {
      target.torso += 0.42; target.head += 0.1; target.rShZ = 0.08;
      if (this.reach === 'pet') { target.rShX = -1.0 + Math.sin(now * 3.6) * 0.2; target.rEl = -0.12 + Math.sin(now * 3.6 + 1) * 0.12; }
      else { target.torso = 0.1; target.rShX = -1.9; target.rEl = -0.3; }
    }
    this.actionPulse = Math.max(0, this.actionPulse - dt * 3);
    const pz = Math.sin(this.actionPulse * Math.PI);
    if (this.pose === 'woodfish') target.rShX -= pz * 0.5;
    if (this.pose === 'bell') { target.lShX -= pz * 0.4; target.rShX -= pz * 0.4; target.torso += pz * 0.2; }
    if (this.pose === 'beads') target.lEl -= pz * 0.25;
    const k = 1 - Math.exp(-dt * 8);
    for (const key of Object.keys(target) as (keyof PoseT)[]) this.cur[key] += (target[key] - this.cur[key]) * k;
    const c = this.cur;
    this.hips.position.y = HIP + c.hipY;
    const lap = THREE.MathUtils.clamp(-c.hipY / 0.62, 0, 1);
    this.skirt.scale.set(1 + lap * 0.4, 1 - lap * 0.72, 1 + lap * 0.75);
    this.skirt.position.z = lap * 0.07;
    this.skirt.rotation.x = moving ? Math.sin(this.phase * 2) * 0.05 : 0;
    this.hips.rotation.z = moving ? Math.sin(this.phase) * 0.09 : 0;
    this.torso.rotation.x = c.torso;
    this.head.rotation.x = c.head;
    this.head.rotation.z = moving ? -Math.sin(this.phase) * 0.06 : Math.sin(now * 0.9) * 0.03;
    // blink every few seconds; eyes rest closed while bowing or meditating
    const closed = this.pose === 'bow' || this.pose === 'meditate' || this.pose === 'prostrate';
    this.lids.visible = closed || (now % this.blinkEvery) < 0.13;
    // a hanging arm swings outward when the left turns by −z, so the hands meet in front for 合掌
    this.lSh.rotation.set(c.lShX, 0, -c.lShZ); this.rSh.rotation.set(c.rShX, 0, -c.rShZ);
    this.lEl.rotation.set(c.lEl, 0, c.elIn); this.rEl.rotation.set(c.rEl, 0, -c.elIn);
    this.lLeg.rotation.set(c.lLeg, 0, -c.legSpread * 0.4); this.rLeg.rotation.set(c.rLeg, 0, c.legSpread * 0.4);
    this.lLeg.rotation.y = -c.legSpread * 0.6; this.rLeg.rotation.y = c.legSpread * 0.6;
    this.lKnee.rotation.x = c.lKnee; this.rKnee.rotation.x = c.rKnee;
    this.tick(now);
  }

  dispose() {
    this.root.traverse((o) => {
      if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
    });
    this.root.removeFromParent();
  }
}

/** Six novices. The first two are the pair the owner chose: grey robe and black vest, with and without sunglasses. */
export const ROBES: AvatarLook[] = [
  { kind: 'monk', robe: 0x8b8e8c, sash: 0x1b1a1e, skin: SKIN, hair: 0 },
  { kind: 'monk', robe: 0x969791, sash: 0x1b1a1e, skin: 0xe6b48e, hair: 0, shades: true },
  { kind: 'monk', robe: 0x8a6a4c, sash: 0x35211a, skin: 0xd9a57c, hair: 0 },
  { kind: 'monk', robe: 0xc48a3c, sash: 0x5c211b, skin: SKIN, hair: 0 },
  { kind: 'monk', robe: 0x6c8096, sash: 0x1c2636, skin: 0xb98058, hair: 0, shades: true },
  { kind: 'monk', robe: 0xcdc3ae, sash: 0x4b5243, skin: 0xf0d0b4, hair: 0 },
];
