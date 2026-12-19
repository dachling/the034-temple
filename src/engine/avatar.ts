import * as THREE from 'three';
import type { AvatarLook, PoseId } from './types';
import { Tex } from './textures';
import { anim, animeEye, compact, toon } from './legends';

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
  private cur: PoseT = { ...BASE };
  pose: PoseId = 'idle';
  speed = 0;        // world units / s, drives walk cycle
  private phase = 0;
  private actionPulse = 0;
  readonly isNpc: boolean;

  constructor(public look: AvatarLook, name: string, opts: { self?: boolean; npc?: boolean } = {}) {
    this.isNpc = !!opts.npc;
    // cel-shaded "storybook anime" look: soft toon shading, big head, big glossy eyes
    const robe = toon(look.robe, 0.1);
    const sash = toon(look.sash, 0.12);
    const skin = toon(look.skin || SKIN, 0.12);
    const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
    };
    this.root.add(this.hips);
    this.hips.position.y = 0.72;
    // legs
    for (const [leg, knee, sx] of [[this.lLeg, this.lKnee, -1], [this.rLeg, this.rKnee, 1]] as const) {
      leg.position.set(sx * 0.15, 0, 0); this.hips.add(leg);
      add(leg, new THREE.CapsuleGeometry(0.11, 0.2, 4, 8), robe, 0, -0.18, 0);
      knee.position.set(0, -0.36, 0); leg.add(knee);
      add(knee, new THREE.CapsuleGeometry(0.1, 0.18, 4, 8), robe, 0, -0.16, 0);
      add(knee, new THREE.SphereGeometry(0.11, 10, 8), toon(0xf4efe6, 0.12), 0, -0.32, 0.05).scale.set(0.9, 0.6, 1.4);
    }
    // torso: robe body + diagonal sash
    this.hips.add(this.torso);
    const body = add(this.torso, new THREE.CylinderGeometry(0.26, 0.36, 0.62, 14), robe, 0, 0.3, 0);
    body.scale.z = 0.8;
    const sashM = add(this.torso, new THREE.CylinderGeometry(0.27, 0.37, 0.5, 14, 1, true, Math.PI * 0.05, Math.PI * 0.75), sash, 0, 0.3, 0);
    sashM.scale.z = 0.82;
    // head: big and round (chibi proportions)
    this.head.position.y = 0.6; this.torso.add(this.head);
    add(this.head, new THREE.SphereGeometry(0.42, 24, 18), skin, 0, 0.3, 0).scale.set(1.05, 0.97, 1);
    const iris = look.hair ? 0x5a3a22 : 0x4a3a2a;
    for (const sx of [-1, 1]) {
      const e = animeEye(0.095, iris); e.position.set(sx * 0.15, 0.27, 0.37); e.rotation.y = sx * 0.2; this.head.add(e);
      const blush = new THREE.Mesh(new THREE.CircleGeometry(0.065, 14), BLUSH); blush.position.set(sx * 0.25, 0.15, 0.345); blush.rotation.y = sx * 0.45; this.head.add(blush);
    }
    add(this.head, new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd0606e }), 0, 0.11, 0.405).scale.set(1.8, 0.8, 0.6);
    if (look.hair) {
      // anime hair: never pure black, so the shading and shape still read
      const hc = new THREE.Color(look.hair); const hsl = { h: 0, s: 0, l: 0 }; hc.getHSL(hsl);
      const hm = toon(hc.setHSL(hsl.h, Math.max(0.3, hsl.s), Math.max(0.2, hsl.l)).getHex(), 0.14);
      const hair = add(this.head, new THREE.SphereGeometry(0.445, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), hm, 0, 0.32, -0.02);
      hair.rotation.x = -0.3;
      // fluffy bangs and side locks
      for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; add(this.head, new THREE.SphereGeometry(0.11, 10, 8), hm, Math.sin(a) * 0.34, 0.55 - Math.abs(a) * 0.08, Math.cos(a) * 0.33).scale.set(1, 0.85, 0.6); }
      for (const sx of [-1, 1]) add(this.head, new THREE.CapsuleGeometry(0.07, 0.26, 4, 8), hm, sx * 0.38, 0.16, 0.06);
      add(this.head, new THREE.SphereGeometry(0.33, 16, 12), hm, 0, 0.22, -0.2).scale.set(1.12, 1.05, 0.7);
      // a hair clip highlight
      add(this.head, new THREE.SphereGeometry(0.05, 8, 6), toon(look.sash, 0.3), 0.3, 0.52, 0.2);
    } else {
      // monks: shaven head with a soft sheen
      add(this.head, new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }), -0.12, 0.62, 0.2);
    }
    // arms
    for (const [sh, el, sx] of [[this.lSh, this.lEl, -1], [this.rSh, this.rEl, 1]] as const) {
      sh.position.set(sx * 0.33, 0.52, 0); this.torso.add(sh);
      add(sh, new THREE.CapsuleGeometry(0.09, 0.16, 4, 8), robe, 0, -0.13, 0);
      el.position.set(0, -0.27, 0); sh.add(el);
      add(el, new THREE.CapsuleGeometry(0.08, 0.12, 4, 8), robe, 0, -0.1, 0);
      add(el, new THREE.SphereGeometry(0.075, 10, 8), skin, 0, -0.24, 0);
    }
    // prayer beads (mala) — hidden unless counting
    this.beads = add(this.lEl, new THREE.TorusGeometry(0.11, 0.025, 6, 18), new THREE.MeshStandardMaterial({ color: 0x5b3420, roughness: 0.4 }), 0.02, -0.3, 0.04);
    this.beads.visible = false;
    this.root.add(this.props);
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
      stick.position.set(0, -0.35, 0.05); this.lEl.add(stick); this.props.userData.tmp = stick;
    } else if (this.props.userData.tmp) { (this.props.userData.tmp as THREE.Object3D).removeFromParent(); this.props.userData.tmp = null; }
    if (p === 'woodfish') {
      const fish = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshStandardMaterial({ color: 0x8a4a22, roughness: 0.4 }));
      fish.scale.set(1.2, 0.85, 1); fish.position.set(0, 0.06, 0.45); this.props.add(fish);
    }
    if (p === 'tea') {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.08, 10), new THREE.MeshStandardMaterial({ color: 0xf6f2ea }));
      cup.position.set(0, -0.3, 0.05); this.rEl.add(cup); this.props.userData.tmp = cup;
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
      Object.assign(target, { lLeg: s * 0.6, rLeg: -s * 0.6, lKnee: Math.max(0, -s) * 0.7, rKnee: Math.max(0, s) * 0.7, lShX: -s * 0.5, rShX: s * 0.5, hipY: Math.abs(Math.cos(this.phase)) * 0.04 });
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
    this.hips.position.y = 0.72 + c.hipY;
    this.torso.rotation.x = c.torso;
    this.head.rotation.x = c.head;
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
