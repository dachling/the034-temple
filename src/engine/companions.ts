import * as THREE from 'three';
import { buildPet, iconTexture, type PetDef, type Rig } from './pets';
import { PalBrain, STILL, type PalWorld } from './pal-brain';
import type { PoseId } from './types';

// Phase 5: animal companions. A visitor may adopt a small temple kitten, puppy or rabbit that walks with them:
// it trots behind at the visitor's shoulder, sits when they stop, lies down beside them while they
// meditate or pray, and shows hearts when patted. Other visitors in the room see each other's companions
// (the companion id travels in the avatar look, validated by the server against this list).
// Your own companion has a mind and real animal poses (pal-brain.ts, pal-poses.ts); other visitors' keep the light
// follow in this file. The bodies are the temple cats' and puppies' rigs (pets.ts): merged, vertex-coloured. Your own companion is
// drawn in full (about 20 draw calls with its shadow); of other visitors', the nearest one is full detail
// (no shadow) and up to five more are one-mesh silhouettes, so a busy room adds at most about 35 calls.

// new animals are added at the end: the ids are saved on visitors' devices and checked by the server
export const COMPANION_IDS = ['cat0', 'cat1', 'cat2', 'dog0', 'dog1', 'dog2', 'cat3', 'dog3', 'rabbit0'] as const;
export type CompanionId = (typeof COMPANION_IDS)[number];
export const isCompanionId = (s: unknown): s is CompanionId => typeof s === 'string' && (COMPANION_IDS as readonly string[]).includes(s);

type Coat = Pick<PetDef, 'kind' | 'fur' | 'mark' | 'light' | 'markings' | 'ears' | 'tail' | 'collar' | 'iris' | 'size'>;
export const COATS: Record<CompanionId, Coat> = {
  cat0: { kind: 'cat', fur: 0xf2a65a, mark: 0xc9702e, light: 0xfff3e2, markings: 'tabby', ears: 'pointy', tail: 'long', collar: 0xd8443a, size: 0.82 },
  cat1: { kind: 'cat', fur: 0x34302e, light: 0xfaf7f2, markings: 'tuxedo', ears: 'pointy', tail: 'long', collar: 0x3a86d8, iris: 0xe0b23a, size: 0.82 },
  cat2: { kind: 'cat', fur: 0xfbf6ee, mark: 0xe08a3a, light: 0xffffff, markings: 'calico', ears: 'pointy', tail: 'long', collar: 0xf08aa8, iris: 0x4a9ad8, size: 0.82 },
  dog0: { kind: 'puppy', fur: 0xd98a40, light: 0xfff1dc, markings: 'maro', ears: 'pointy', tail: 'curl', collar: 0xc8323a, size: 0.8 },
  dog1: { kind: 'puppy', fur: 0xf4e4c4, mark: 0xd6b07e, light: 0xfffaf0, markings: 'none', ears: 'floppy', tail: 'puff', collar: 0x3e9a5a, size: 0.8 },
  dog2: { kind: 'puppy', fur: 0x3b3431, mark: 0x231d1b, light: 0xf7f1ea, markings: 'none', ears: 'floppy', tail: 'curl', collar: 0xe2b13c, size: 0.8 },
  cat3: { kind: 'cat', fur: 0xffffff, mark: 0xf3ece2, light: 0xffffff, markings: 'none', ears: 'pointy', tail: 'long', collar: 0xe0566a, iris: 0x3f94dc, size: 0.82 },
  dog3: { kind: 'puppy', fur: 0xeab45c, mark: 0xc98a3a, light: 0xfff0cf, markings: 'none', ears: 'floppy', tail: 'plume', collar: 0x3a78c8, size: 0.82 },
  rabbit0: { kind: 'rabbit', fur: 0xfffdfa, mark: 0xe9ded4, light: 0xffffff, collar: 0x6a9ad8, size: 0.86 },
};

/** Where a companion's owner is and what they are doing (the visitor or a peer). */
export interface Owner { pos: THREE.Vector3; yaw: number; speed: number; pose: PoseId; visible: boolean }

interface Pal {
  cid: CompanionId; rig: Rig; mine: boolean;
  pos: THREE.Vector3; yaw: number; moving: boolean; still: number; placed: boolean;
  happyUntil: number; nextIcon: number; blink: number;
  /** your own companion's mind */
  brain?: PalBrain;
}
interface Floater { s: THREE.Sprite; t0: number; x: number; y: number; z: number }

export class Companions {
  group = new THREE.Group();
  private pals = new Map<string, Pal>();
  private floaters: Floater[] = [];
  private heart = iconTexture('heart');
  private now = 0;
  /** at most this many other visitors' companions are drawn (the nearest), so a busy room stays light */
  maxPeers = 6;
  peerR = 22;
  /** of those, this many within fullR metres get full detail (about 6–9 draw calls each; a silhouette is 1) */
  maxFull = 1;
  fullR = 9;

  /** where animals may walk; without it (tests, tours) your own companion uses the light follow too */
  constructor(private world?: PalWorld) {
    this.group.name = 'companions';
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.heart, transparent: true, depthWrite: false }));
      s.visible = false; s.scale.setScalar(0.14); this.group.add(s);
      this.floaters.push({ s, t0: -99, x: 0, y: 0, z: 0 });
    }
  }

  /** Give an owner ('me' or a peer id) a companion, change it, or (null) let it go. */
  set(owner: string, cid: string | null | undefined, mine = false) {
    const old = this.pals.get(owner);
    const want = isCompanionId(cid) ? cid : null;
    if (old && old.cid === want) return;
    if (old) { this.group.remove(old.rig.root); if (old.brain) this.group.remove(old.brain.toy); this.pals.delete(owner); }
    if (!want) return;
    const c = COATS[want];
    const rig = buildPet({ id: 'companion-' + want, personality: 'playful', name: { en: '' }, route: [[0, 0]], rests: [1], speed: 1, ...c }, mine && !!this.world);
    rig.root.name = 'companion'; rig.root.userData.owner = owner;
    rig.full.visible = true; rig.low.visible = false; rig.root.visible = false;
    // only your own companion casts a shadow (each shadow is one more draw call)
    if (!mine) rig.root.traverse((o) => { o.castShadow = false; });
    this.group.add(rig.root);
    const pal: Pal = { cid: want, rig, mine, pos: new THREE.Vector3(), yaw: 0, moving: false, still: 0, placed: false, happyUntil: 0, nextIcon: 0, blink: 3 + Math.random() };
    this.pals.set(owner, pal);
    if (mine && this.world) {
      const b = pal.brain = new PalBrain(rig, c.kind, pal.pos, this.world, c.size ?? 1);
      b.onHeart = () => { pal.happyUntil = this.now + 0.7; this.icon(pal.pos, (rig.headY + 0.3) * (c.size ?? 1)); };
      this.group.add(b.toy);
    }
  }
  get(owner: string) { return this.pals.get(owner)?.cid ?? null; }
  /** the mind of this visitor's own companion */
  get mine() { return this.pals.get('me')?.brain ?? null; }
  clearPeers() { for (const k of [...this.pals.keys()]) if (k !== 'me') this.set(k, null); }

  /** Pat: the companion bounces (puppy) or purrs (kitten) with hearts for a few seconds. */
  react(owner: string) { const p = this.pals.get(owner); if (p) { p.happyUntil = this.now + 4; p.nextIcon = this.now; p.brain?.petted(); } }

  update(now: number, dt: number, cam: THREE.Vector3, owners: Map<string, Owner>) {
    this.now = now;
    // the nearest other visitors' companions only, seen from the camera or from the visitor, whichever is nearer (zooming out must not hide a friend's)
    const me = owners.get('me')?.pos, far = (k: string) => { const q = owners.get(k)!.pos; return Math.min(q.distanceTo(cam), me ? q.distanceTo(me) : Infinity); };
    const peers = [...this.pals.entries()].filter(([k, p]) => !p.mine && owners.has(k))
      .map(([k]) => [k, far(k)] as const).filter(([, d]) => d < this.peerR)
      .sort((a, b) => a[1] - b[1]).slice(0, this.maxPeers).map(([k]) => k);
    const drawn = new Set(peers);
    // full detail for your own and the two nearest within a few metres; the rest as a one-mesh silhouette
    const near = new Set(peers.filter((k) => far(k) < this.fullR).slice(0, this.maxFull));
    for (const [k, p] of this.pals) {
      const o = owners.get(k);
      const show = !!o && o.visible && (p.mine || drawn.has(k));
      p.rig.root.visible = show;
      const full = p.mine || near.has(k);
      if (p.rig.full.visible !== full) { p.rig.full.visible = full; p.rig.low.visible = !full; }
      if (!o) continue;
      if (p.brain) {
        p.still = STILL.has(o.pose) && o.speed < 0.2 ? p.still + dt : 0;
        p.brain.step(o, now, dt, p.still); p.moving = p.brain.moving; p.yaw = p.brain.yaw;
        p.rig.root.position.copy(p.pos); p.rig.root.rotation.y = p.yaw;
        if (show) p.brain.animate(now, dt);
        continue;
      }
      this.step(p, o, now, dt, show && full);
      // hearts show for every drawn companion, the simple far silhouettes too
      if (show && !full && now < p.happyUntil && now >= p.nextIcon) { p.nextIcon = now + 0.5; this.icon(p.pos, (p.rig.headY + 0.3) * (COATS[p.cid].size ?? 1)); }
    }
    for (const f of this.floaters) {
      const a = (now - f.t0) / 1.6;
      if (a < 0 || a > 1) { f.s.visible = false; continue; }
      f.s.position.set(f.x + Math.sin(a * 6) * 0.04, f.y + a * 0.5, f.z);
      (f.s.material as THREE.SpriteMaterial).opacity = a < 0.15 ? a / 0.15 : 1 - Math.max(0, (a - 0.6) / 0.4);
    }
  }

  private step(p: Pal, o: Owner, now: number, dt: number, show: boolean) {
    const fx = Math.sin(o.yaw), fz = Math.cos(o.yaw);   // owner's forward
    const rx = fz, rz = -fx;                             // owner's left-hand side (seen from behind)
    const settle = STILL.has(o.pose) && o.speed < 0.2;
    p.still = settle ? p.still + dt : 0;
    // trot half a step behind the shoulder; settle level with the owner's knee when they sit or pray
    const tx = settle ? o.pos.x + rx * 0.75 + fx * 0.15 : o.pos.x + rx * 0.6 - fx * 0.75;
    const tz = settle ? o.pos.z + rz * 0.75 + fz * 0.15 : o.pos.z + rz * 0.6 - fz * 0.75;
    let dx = tx - p.pos.x, dz = tz - p.pos.z; const d = Math.hypot(dx, dz);
    if (!p.placed || d > 9) { p.pos.set(tx, o.pos.y, tz); p.placed = true; dx = dz = 0; }
    const prevX = p.pos.x, prevZ = p.pos.z;
    if (d > 0.12) {
      const sp = Math.min(d, Math.min(7.5, Math.max(1.2, d * 2.4)) * dt);
      p.pos.x += (dx / d) * sp; p.pos.z += (dz / d) * sp;
    }
    p.pos.y += (o.pos.y - p.pos.y) * Math.min(1, dt * 10);
    const step = Math.hypot(p.pos.x - prevX, p.pos.z - prevZ);
    p.moving = step > 0.4 * dt;
    const r = p.rig;
    r.root.position.copy(p.pos);
    // facing: where it walks; when settled, the way its owner faces; otherwise glance up at the owner
    let want = p.yaw;
    if (p.moving) want = Math.atan2(p.pos.x - prevX, p.pos.z - prevZ);
    else if (settle) want = o.yaw;
    else want = Math.atan2(o.pos.x - p.pos.x, o.pos.z - p.pos.z);
    let dy = want - p.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); p.yaw += dy * Math.min(1, dt * (p.moving ? 8 : 3));
    r.root.rotation.y = p.yaw;
    if (!show) return;
    // ---- animation
    const t = now, cat = COATS[p.cid].kind === 'cat', rabbit = COATS[p.cid].kind === 'rabbit';
    const happy = now < p.happyUntil;
    const lying = settle && p.still > 2.5 && !happy;           // lies down beside a meditating owner
    const sleepy = lying && (o.pose === 'meditate' || o.pose === 'sit') && p.still > 6;
    const stride = cat ? 12 : rabbit ? 7.5 : 13;
    const swing = p.moving ? Math.sin(t * stride) * 0.65 : 0;
    r.legsA.rotation.x = swing; r.legsB.rotation.x = -swing;
    const crouch = lying ? 1 : !p.moving ? 0.35 : 0;          // sits when its owner stops
    r.legsA.scale.y = r.legsB.scale.y = 1 - crouch * 0.7;
    let bodyY = -crouch * 0.09 + (p.moving ? Math.abs(Math.sin(t * stride)) * (rabbit ? 0.09 : 0.02) : 0);
    if (r.ears) for (const [i, e] of r.ears.entries()) e.rotation.set(lying || happy ? -1.1 : p.moving ? -0.55 : -0.1, 0, (i ? 1 : -1) * 0.16);
    r.body.scale.set(1, 1 + Math.sin(t * (sleepy ? 1.5 : 2.6)) * (sleepy ? 0.03 : 0.015), 1);
    let hx = sleepy ? 0.35 : 0, hz = sleepy ? 0.15 : 0, hy = 0;
    if (!p.moving && !settle) hx = -0.25;                       // looks up at its person
    let wag = cat ? Math.sin(t * 1.6) * 0.3 : Math.sin(t * (p.moving ? 9 : 4)) * (p.moving ? 0.45 : 0.3);
    if (sleepy) wag = Math.sin(t * 0.8) * 0.08;
    let lids = sleepy;
    if (happy) {
      if (cat || rabbit) { lids = true; hz = Math.sin(t * 1.3) * 0.25; hx = -0.15; wag = Math.sin(t * 2.2) * 0.5; }
      else { bodyY += Math.abs(Math.sin(t * 8)) * 0.06; wag = Math.sin(t * 24) * 0.7; lids = Math.sin(t * 4) > 0.2; hz = Math.sin(t * 4) * 0.15; }
      if (now >= p.nextIcon) { p.nextIcon = now + 0.5; this.icon(p.pos, (r.headY + 0.3) * (COATS[p.cid].size ?? 1)); }
    }
    r.body.position.set(0, bodyY, 0);
    r.head.rotation.set(hx, hy, hz);
    if (cat) r.tail.rotation.set(0.15, wag * 0.6, wag); else r.tail.rotation.set(0, wag, 0);
    if (r.tongue) r.tongue.visible = !cat && (happy || (!p.moving && !settle));
    r.lids.visible = lids || (t % p.blink) < 0.13;
  }

  private icon(at: THREE.Vector3, up: number) {
    const f = this.floaters.find((x) => this.now - x.t0 > 1.6) ?? this.floaters[0];
    f.t0 = this.now; f.x = at.x + (Math.random() - 0.5) * 0.2; f.y = at.y + up; f.z = at.z + (Math.random() - 0.5) * 0.2; f.s.visible = true;
  }

  /** every companion there is, for the animal spirits */
  each() { return [...this.pals.entries()].map(([owner, p]) => ({ owner, cid: p.cid, root: p.rig.root })); }

  /** for tests */
  info() {
    return [...this.pals.entries()].map(([owner, p]) => ({ owner, cid: p.cid, x: +p.pos.x.toFixed(2), z: +p.pos.z.toFixed(2), visible: p.rig.root.visible, moving: p.moving, still: +p.still.toFixed(1), happy: this.now < p.happyUntil, ...(p.brain?.info() ?? {}) }));
  }
  hearts() { return this.floaters.filter((f) => f.s.visible).length; }
  tris(owner = 'me') { return this.pals.get(owner)?.rig.tris ?? 0; }
}
