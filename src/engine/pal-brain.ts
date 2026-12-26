import * as THREE from 'three';
import { anim, compact, toon } from './legends';
import { PathGrid } from './pathfind';
import { HOP, Poser, type PalPose } from './pal-poses';
import type { PetKind, Rig } from './pets';
import type { Collider, PoseId } from './types';

// The mind of a visitor's own companion. It lives from one short plan to the next: a plan is a list of steps, and a
// step is something to do for a while, or somewhere to go and then something to do. With no plan it keeps its person
// company: it follows when they walk, stops when they stop, and after a while finds small things to do by itself.
// It has no hunger, no health and no sadness: nothing here gets worse while the visitor is away.

/** what the companion is doing: one of the fifteen things every companion can do, or its own kind's habits */
export type PalAct =
  | 'walk' | 'run' | 'sit' | 'lie' | 'stretch' | 'sleep' | 'look' | 'approach' | 'follow' | 'play' | 'pet' | 'eat' | 'drink' | 'explore' | 'return'
  | 'groom' | 'roll' | 'stand' | 'binky' | 'nibble' | 'fetch' | 'bow' | 'greet';
export interface PalWorld { collide: (x: number, z: number, r?: number) => [number, number]; groundY: (x: number, z: number) => number; colliders: Collider[]; radius: number }
export interface PalOwner { pos: THREE.Vector3; yaw: number; speed: number; pose: PoseId }
/** the visitor's own garden, when they are in it: where the companion likes to rest */
export interface PalGarden { rest: { x: number; z: number; yaw?: number } | null }
interface P2 { x: number; z: number }
type Tag = 'idle' | 'settle' | 'greet' | 'care' | 'play';
interface Step { act: PalAct; pose: PalPose; secs: number; to?: () => P2 | null; near?: number; fast?: boolean; face?: () => P2 | null; start?: () => void; tick?: (k: number, dt: number) => void; end?: () => void }

/** the animal's own width when it walks */
export const PAL_R = 0.22;
/** poses in which the visitor stays in one place, so the companion settles down beside them */
export const STILL: ReadonlySet<PoseId> = new Set<PoseId>(['sit', 'kneel', 'bow', 'prostrate', 'palms', 'meditate', 'incense', 'beads', 'tea', 'bell', 'woodfish', 'read']);
const dist = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);

export class PalBrain {
  yaw = 0;
  moving = false;
  /** 'Stay' was chosen: it waits where it is (until Follow Me, or the next visit) */
  staying = false;
  /** every act so far, with how often: what the tests and the menu read */
  seen: Partial<Record<PalAct, number>> = {};
  poser: Poser;
  toy: THREE.Group;
  /** hearts, sounds and the visitor's hand are drawn by the owner of this object */
  onHeart?: () => void;
  onThrow?: () => void;
  onToy?: () => void;
  private plan: Step[] = [];
  private tag: Tag | null = null;
  private k = 0;
  private there = false;
  private act: PalAct = 'sit';
  private speed = 0;
  private stride = 0;
  private following = false;
  private quiet = 0;
  private next = 0;
  private nextHeart = 0;
  private placed = false;
  private grid: PathGrid | null = null;
  private gridKey = '';
  private gridAt = -9;
  private path: P2[] = [];
  private pathTo: P2 | null = null;
  private pathAt = -9;
  private stuck = 0;
  private garden: PalGarden | null = null;
  private vel = new THREE.Vector3();
  private toyOn = false;
  private held = false;
  private toyLeft = 0;
  private now = 0;
  private last: P2 = { x: 0, z: 0 };
  private blink = 3.4;
  private o!: PalOwner;

  constructor(private rig: Rig, private kind: PetKind, public pos: THREE.Vector3, private w: PalWorld, private size: number) {
    this.poser = new Poser(rig, kind).rest();
    this.toy = makeToy(kind); this.toy.visible = false;
  }

  // ------------------------------------------------------------------ what the visitor asks
  /** stop and wait for the visitor to come close (before a pat or a meal) */
  hold() { this.run('care', [{ act: 'look', pose: 'look', secs: 14, face: this.me }]); }
  petted(secs = 3.4) {
    this.run('care', [
      { act: 'approach', pose: 'look', secs: 0, to: () => this.closer(0.56), near: 0.06, face: this.me }, // right up to the visitor's hand
      { act: 'pet', pose: 'petted', secs, face: this.me, tick: () => this.hearts(0.5) },
      ...(this.kind === 'puppy' ? [{ act: 'roll', pose: 'roll', secs: 3.9 } as Step] : [{ act: 'greet', pose: 'greet', secs: 1.6, face: this.me, tick: () => this.hearts(0.6) } as Step]),
    ]);
  }
  /** a small bowl of food, then fresh water, then thanks */
  fed() {
    const r = this.rig, close = () => { r.bowl.visible = false; if (r.water) r.water.visible = false; r.food.visible = true; };
    this.run('care', [
      // room for the bowl between the two of them, then face to face
      { act: 'approach', pose: 'look', secs: 0.5, to: () => { const d = dist(this.pos, this.o.pos); return d > 0.9 && d < 1.15 ? this.pos : this.beside(1); }, near: 0.08, face: this.me },
      { act: 'eat', pose: 'eat', secs: 4.4, face: this.me, start: () => { r.bowl.visible = true; r.food.visible = true; r.food.scale.setScalar(1); if (r.water) r.water.visible = false; this.mark(this.kind === 'rabbit' ? 'nibble' : 'eat'); }, tick: (k) => r.food.scale.setScalar(Math.max(0.05, 1 - k / 4.4)) },
      { act: 'drink', pose: 'drink', secs: 3, face: this.me, start: () => { r.food.visible = false; if (r.water) r.water.visible = true; }, end: close },
      { act: 'look', pose: 'look', secs: 1.2, face: this.me, tick: () => this.hearts(0.6) },
    ], close);
  }
  play() {
    this.toyOn = true; this.held = false; this.toy.visible = true; this.toy.scale.setScalar(1); this.toyLeft = 1;
    // in the visitor's hand until it is thrown
    const o = this.o; if (o) this.toy.position.set(o.pos.x + Math.sin(o.yaw) * 0.35, o.pos.y + 0.5, o.pos.z + Math.cos(o.yaw) * 0.35); this.vel.set(0, 0, 0); this.held = true; this.carrier = 'hand';
    const toy = () => this.toy.position, me = this.me;
    const steps: Step[] = [];
    const chase: Step = { act: 'play', pose: 'stand', secs: 0, to: toy, near: 0.34, fast: true };
    if (this.kind === 'puppy') for (let i = 0; i < 2; i++) steps.push(
      { act: 'bow', pose: 'bow', secs: 1.3, face: me, end: () => this.throwToy(2.8) }, chase,
      { act: 'fetch', pose: 'sniff', secs: 0.35, face: toy, end: () => { this.held = true; this.carrier = 'mouth'; } },
      { act: 'fetch', pose: 'bow', secs: 0.3, to: () => this.beside(0.75), near: 0.3, fast: true, face: me, end: () => { this.held = false; this.vel.set(0, 0, 0); } });
    if (this.kind === 'cat') steps.push(
      { act: 'look', pose: 'look', secs: 0.7, face: me, end: () => this.throwToy(1.7) },
      { act: 'play', pose: 'stalk', secs: 1.5, face: toy }, chase,
      { act: 'play', pose: 'pounce', secs: 0.5, face: toy, end: () => this.tap(0.5) }, { ...chase, near: 0.3 },
      { act: 'play', pose: 'bat', secs: 2.2, face: toy, tick: this.every(0.45, () => this.tap(0.22)), end: () => this.tap(1.7) }, chase,
      { act: 'play', pose: 'bat', secs: 1.6, face: toy, tick: this.every(0.45, () => this.tap(0.15)) },
      { act: 'roll', pose: 'roll', secs: 3.9 });
    if (this.kind === 'rabbit') steps.push(
      { act: 'look', pose: 'look', secs: 0.7, face: me, end: () => this.throwToy(1.5) }, chase,
      { act: 'play', pose: 'nudge', secs: 1.8, face: toy, tick: this.every(0.9, () => this.tap(0.75, 1.5), 0.6) }, chase,
      { act: 'play', pose: 'nudge', secs: 0.9, face: toy, tick: this.every(0.9, () => this.tap(0.3, 1.2), 0.6) },
      { act: 'binky', pose: 'binky', secs: 0.75 }, { act: 'binky', pose: 'binky', secs: 0.75 }, { act: 'stand', pose: 'upright', secs: 2 });
    steps.push({ act: 'greet', pose: 'greet', secs: 1.4, to: () => this.beside(0.95), near: 0.25, face: me, tick: () => this.hearts(0.5) });
    this.run('play', steps, () => { this.toyOn = false; this.held = false; });
  }
  playing() { return this.tag === 'play'; }
  /** Follow Me */
  call() { this.staying = false; this.greet(false); }
  stay() { this.staying = true; this.following = false; this.drop(); this.run('idle', [{ act: 'sit', pose: 'sit', secs: 6, face: this.me }]); }
  /** look up, come over and be glad; `front`: stop ahead and to one side, where the visitor can see it */
  greet(front = false) {
    const goal = () => { if (!front) return this.beside(0.95); const o = this.o; for (const a of [0.8, -0.8, 1.2, -1.2]) { const p = { x: o.pos.x + Math.sin(o.yaw + a) * 1.2, z: o.pos.z + Math.cos(o.yaw + a) * 1.2 }; if (this.free(p) && this.sees(p, o.pos)) return p; } return this.beside(0.95); };
    this.run('greet', [
      { act: 'look', pose: 'look', secs: 0.9, face: this.me },
      { act: 'approach', pose: 'look', secs: 0.2, to: goal, near: 0.2, fast: true, face: this.me },
      { act: 'greet', pose: 'greet', secs: 2.4, face: this.me, tick: () => this.hearts(0.55) },
      ...(this.kind === 'rabbit' ? [{ act: 'binky', pose: 'binky', secs: 0.75 } as Step] : []),
      { act: 'look', pose: 'look', secs: 3, face: this.me },
    ]);
  }
  /** the visitor came into (or left) their garden */
  setGarden(g: PalGarden | null) {
    const came = !!g && !this.garden; this.garden = g;
    if (!came || this.staying || this.tag === 'care' || this.tag === 'play' || !this.o) return;
    // it was in the garden all along: waiting at its resting place, or a few steps away
    const o = this.o.pos, spots = [...(g!.rest && dist(g!.rest, o) < 9 ? [g!.rest] : []), ...[0, 0.8, -0.8, 1.6, -1.6, 2.6, -2.6].flatMap((a) => [3.2, 2.2].map((d) => ({ x: o.x + Math.sin(this.o.yaw + a) * d, z: o.z + Math.cos(this.o.yaw + a) * d })))];
    const s = spots.find((p) => dist(p, o) > 1.4 && this.free(p));
    if (s) { this.pos.set(s.x, this.w.groundY(s.x, s.z), s.z); this.placed = true; this.path = []; this.poser.set('lie'); }
    this.greet(false); this.plan.unshift({ act: 'lie', pose: 'lie', secs: 0.8 }); this.begin();
  }
  /** do one of the things it does by itself now, without waiting for it */
  idle(act: PalAct) { const s = this.habit(act); if (s) this.run('idle', s); }

  // ------------------------------------------------------------------ plans
  private me = () => ({ x: this.o.pos.x, z: this.o.pos.z });
  private finish: (() => void) | null = null;
  private run(tag: Tag, steps: Step[], done?: () => void) { this.drop(); this.tag = tag; this.plan = steps; this.finish = done ?? null; this.following = false; this.begin(); }
  private drop() { const f = this.finish; this.finish = null; this.plan = []; this.tag = null; f?.(); }
  private begin() { this.k = 0; this.there = false; this.path = []; this.pathTo = null; const s = this.plan[0]; if (!s) return; if (!s.to) this.arrive(s); }
  private arrive(s: Step) { this.there = true; this.k = 0; this.mark(s.act); this.poser.set(s.pose, s.pose === 'binky' || s.pose === 'pounce'); s.start?.(); }
  private mark(a: PalAct) { this.act = a; this.seen[a] = (this.seen[a] ?? 0) + 1; }
  private every(s: number, fn: () => void, first = s * 0.5) { let at = first; return (k: number) => { if (k < at - s) at = first; if (k >= at) { at += s; fn(); } }; }
  private hearts(gap: number) { if (this.now >= this.nextHeart || this.nextHeart > this.now + 2) { this.nextHeart = this.now + gap; this.onHeart?.(); } }

  /** its habits, one after another, while its person stands about */
  private habit(a: PalAct): Step[] | null {
    const me = this.me, one = (pose: PalPose, secs: number, face = false): Step[] => [{ act: a, pose, secs, ...(face ? { face: me } : {}) }];
    switch (a) {
      case 'look': return one('look', 5, true);
      case 'sit': return one('sit', 5);
      case 'groom': return one('groom', this.kind === 'puppy' ? 2.4 : 5);
      case 'lie': return one('lie', 7);
      case 'sleep': return [{ act: 'lie', pose: 'lie', secs: 1.5 }, { act: 'sleep', pose: 'sleep', secs: 16 }];
      case 'stretch': return one('stretch', 3.2);
      case 'roll': return one('roll', 3.9);
      case 'stand': return one('upright', 3.4);
      case 'nibble': return one('eat', 3.2);
      case 'bow': return one('bow', 2, true);
      case 'binky': return one('binky', 0.75);
      case 'explore': {
        const s = this.curious(); if (!s) return null;
        return [{ act: 'explore', pose: 'sniff', secs: 3, to: () => s.at, near: 0.2, face: () => s.look }, ...this.home()];
      }
      case 'return': return this.home();
      case 'approach': return [{ act: 'approach', pose: 'look', secs: 3, to: () => this.beside(0.95), near: 0.2, face: me }];
      default: return null;
    }
  }
  private home(): Step[] {
    const g = this.garden?.rest, at = !this.staying && g && dist(g, this.o.pos) < 9 ? g : null;
    return [{ act: 'return', pose: 'lie', secs: 4, to: () => at ?? this.beside(0.95), near: 0.2, ...(at ? {} : { face: this.me }) }];
  }
  private order(): PalAct[] {
    if (this.staying) return this.kind === 'rabbit' ? ['look', 'groom', 'lie', 'stand', 'sleep', 'stretch'] : ['look', 'groom', 'lie', 'sleep', 'stretch'];
    return this.kind === 'cat' ? ['look', 'sit', 'groom', 'lie', 'explore', 'stretch', 'sleep', 'stretch']
      : this.kind === 'puppy' ? ['look', 'sit', 'groom', 'explore', 'roll', 'lie', 'stretch', 'sleep', 'bow']
        : ['look', 'groom', 'stand', 'explore', 'nibble', 'binky', 'lie', 'stretch', 'sleep'];
  }
  /** something small nearby worth a sniff: the edge of a tree, a lantern, a pot; or just a patch of ground */
  private curious(): { at: P2; look: P2 } | null {
    const o = this.o.pos, p = this.pos;
    const near = this.w.colliders.filter((c) => (c.r ? c.r < 1.3 : Math.max(c.hw ?? 9, c.hd ?? 9) < 1.6) && Math.hypot(c.x - o.x, c.z - o.z) < 3.4)
      .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    for (const c of near.slice(0, 5)) {
      const d = Math.hypot(p.x - c.x, p.z - c.z) || 1, out = (c.r ?? Math.hypot(c.hw!, c.hd!)) + 0.55, at = { x: c.x + ((p.x - c.x) / d) * out, z: c.z + ((p.z - c.z) / d) * out };
      if (dist(at, o) < 3 && this.free(at) && this.sees(at)) return { at, look: { x: c.x, z: c.z } };
    }
    for (let i = 0; i < 8; i++) {
      const a = this.now * 1.7 + i * 0.785, at = { x: o.x + Math.sin(a) * 2, z: o.z + Math.cos(a) * 2 };
      if (this.free(at) && this.sees(at)) return { at, look: { x: at.x + Math.sin(a), z: at.z + Math.cos(a) } };
    }
    return null;
  }

  // ------------------------------------------------------------------ the ground
  private free(p: P2, r = PAL_R + 0.05) { const [x, z] = this.w.collide(p.x, p.z, r); return Math.hypot(x - p.x, z - p.z) < 0.02; }
  private map() { // paths are found on a copy of the temple's plan, made again when something was built or moved
    if (Math.abs(this.now - this.gridAt) > 2 || !this.grid) {
      this.gridAt = this.now; let s = 0; for (const c of this.w.colliders) s += c.x * 3 + c.z * 7 + (c.r ?? 0) + (c.hw ?? 0);
      const key = this.w.colliders.length + ':' + s.toFixed(2);
      if (key !== this.gridKey) { this.gridKey = key; this.grid = new PathGrid(this.w.colliders, this.w.radius); }
    }
    return this.grid!;
  }
  /** a straight walk to p meets nothing: checked every 15 cm with the animal's own width */
  private sees(p: P2, from: P2 = this.pos) {
    const d = dist(from, p), n = Math.ceil(d / 0.15);
    for (let i = 1; i < n; i++) if (!this.free({ x: from.x + ((p.x - from.x) * i) / n, z: from.z + ((p.z - from.z) * i) / n }, PAL_R)) return false;
    return true;
  }
  /** the nearest free place at this distance from the visitor, on the animal's own side: never round to the other side */
  private beside(d: number): P2 {
    const o = this.o.pos, a0 = Math.atan2(this.pos.x - o.x, this.pos.z - o.z);
    for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, 2.8]) { const p = { x: o.x + Math.sin(a0 + da) * d, z: o.z + Math.cos(a0 + da) * d }; if (this.free(p) && this.sees(p, o)) return p; }
    const [x, z] = this.w.collide(o.x, o.z, PAL_R + 0.05); return { x, z };
  }
  /** the same, but it never backs away when it is already near enough */
  private closer(d: number): P2 { return dist(this.pos, this.o.pos) < d + 0.15 ? this.pos : this.beside(d); }
  private shoulder(): P2 { // half a step behind the shoulder, in the open
    const o = this.o, fx = Math.sin(o.yaw), fz = Math.cos(o.yaw), side = (this.pos.x - o.pos.x) * fz - (this.pos.z - o.pos.z) * fx >= 0 ? 1 : -1;
    for (const s of [side, -side]) { const p = { x: o.pos.x + fz * 0.65 * s - fx * 0.6, z: o.pos.z - fx * 0.65 * s - fz * 0.6 }; if (this.free(p) && this.sees(p, o.pos)) return p; }
    const p = { x: o.pos.x - fx * 0.95, z: o.pos.z - fz * 0.95 }; return this.free(p) ? p : { x: o.pos.x, z: o.pos.z };
  }
  /** put it down beside the visitor: at the start, and when they have travelled across the temple */
  private place() {
    const o = this.o, a = o.yaw;
    const spots = [a + 2.2, a - 2.2, a + 1.5, a - 1.5, a + 3.1, a + 0.7, a - 0.7, a].map((x) => ({ x: o.pos.x + Math.sin(x) * 1, z: o.pos.z + Math.cos(x) * 1 }));
    const p = spots.find((s) => this.free(s) && this.sees(s, o.pos)) ?? this.beside(0.6);
    this.pos.set(p.x, this.w.groundY(p.x, p.z), p.z); this.yaw = Math.atan2(o.pos.x - p.x, o.pos.z - p.z); this.placed = true; this.path = []; this.pathTo = null; this.stuck = 0; this.speed = 0;
  }

  /** walk, run or hop towards a place; true when it is there */
  private go(to: P2, near: number, top: number, dt: number): boolean {
    const d = dist(this.pos, to); if (d <= near) { this.path = []; this.pathTo = null; return true; }
    let aim = to;
    if (!this.sees(to)) {
      if (!this.pathTo || dist(this.pathTo, to) > 0.8 || Math.abs(this.now - this.pathAt) > 3) { this.path = this.map().find(this.pos.x, this.pos.z, to.x, to.z) ?? []; this.pathTo = { ...to }; this.pathAt = this.now; }
      while (this.path.length > 1 && (dist(this.pos, this.path[0]) < 0.3 || this.sees(this.path[1]))) this.path.shift();
      if (this.path.length) aim = this.path[0];
    } else { this.path = []; this.pathTo = null; }
    const a = dist(this.pos, aim), want = Math.min(top, Math.max(0.5, (d - near) * 2.6 + 0.3));
    this.speed += (want - this.speed) * Math.min(1, dt * 6);
    let v = this.speed;
    if (this.kind === 'rabbit') v *= this.stride % 1 < HOP.air ? 1 / HOP.air : 0.03; // a rabbit only travels while it is in the air
    const s = Math.min(a, v * dt), x = this.pos.x + ((aim.x - this.pos.x) / (a || 1)) * s, z = this.pos.z + ((aim.z - this.pos.z) / (a || 1)) * s;
    const [cx, cz] = this.w.collide(x, z, PAL_R), got = Math.hypot(cx - this.pos.x, cz - this.pos.z);
    this.turn(Math.atan2(aim.x - this.pos.x, aim.z - this.pos.z), dt, 9);
    this.pos.x = cx; this.pos.z = cz; this.moving = true;
    const avg = Math.max(0.3, this.speed); this.stuck = got < avg * dt * 0.15 && (this.kind !== 'rabbit' || this.stride % 1 < HOP.air) ? this.stuck + dt : Math.max(0, this.stuck - dt * 2);
    return false;
  }
  private turn(want: number, dt: number, rate: number) { let d = want - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * rate); }

  // ------------------------------------------------------------------ every frame
  /** still: how long the visitor has been sitting or praying */
  step(o: PalOwner, now: number, dt: number, still: number) {
    this.o = o; this.now = now; this.moving = false;
    const seen = dist(this.last, o.pos) / Math.max(dt, 1e-3); this.last = { x: o.pos.x, z: o.pos.z };
    const walking = o.speed > 0.3 || (seen > 0.4 && seen < 12);
    let d = dist(this.pos, o.pos);
    if (!this.placed || (d > 9 && !this.staying) || (this.stuck > 2.5 && !this.staying)) { if (this.tag === 'play' || this.placed) this.drop(); this.place(); d = dist(this.pos, o.pos); }
    const inGarden = !!this.garden?.rest;
    // the visitor walks on: leave what it was doing by itself, and after a longer way a game or a meal too
    if (!this.staying && this.tag) {
      const leash = this.tag === 'idle' || this.tag === 'settle' ? (walking ? 1.3 : inGarden ? 7 : 3.4) : this.tag === 'greet' ? 6 : 5.5;
      if (d > leash) this.drop();
      else if (this.tag === 'settle' && !still) this.drop();
    }
    if (still > 0.3 && !this.tag && !this.staying) this.settle(o);
    if (this.staying && still === 0 && !this.tag) this.wait();

    const s = this.plan[0];
    if (s) {
      if (!this.there) {
        const to = s.to!();
        if (!to || this.go(to, s.near ?? 0.2, s.fast ? 3.4 : this.kind === 'rabbit' ? 1.1 : 0.95, dt) || (this.stuck > 1.5)) { this.stuck = 0; this.arrive(s); }
        else if (this.act !== s.act) this.mark(s.act);
      } else {
        this.k += dt; s.tick?.(this.k, dt);
        const f = s.face?.(); if (f) this.turn(Math.atan2(f.x - this.pos.x, f.z - this.pos.z), dt, 5);
        if (this.plan[0] === s && this.k >= s.secs) { this.plan.shift(); s.end?.(); if (this.plan.length) this.begin(); else this.drop(); }
      }
      this.quiet = 0;
    } else if (!this.staying) this.keepUp(o, d, walking, dt);
    // how it moves is an act of its own: a walk, a run
    const gait: 'still' | 'walk' | 'run' = !this.moving ? 'still' : this.speed > 1.7 ? 'run' : 'walk';
    if (gait !== 'still') {
      this.poser.set(this.kind === 'rabbit' ? 'hop' : gait);
      this.stride += this.kind === 'rabbit' ? dt / (gait === 'run' ? HOP.fast : HOP.slow) : dt * (gait === 'run' ? 1.5 + this.speed * 0.34 : 0.75 + this.speed * 0.85);
    } else { this.speed = 0; if (this.kind === 'rabbit') this.stride = 0; }
    if (gait !== this.gait) { this.gait = gait; if (gait !== 'still') this.seen[gait] = (this.seen[gait] ?? 0) + 1; }
    this.pos.y += (this.w.groundY(this.pos.x, this.pos.z) - this.pos.y) * Math.min(1, dt * 14);
    this.moveToy(dt);
  }
  gait: 'still' | 'walk' | 'run' = 'still';

  /** follow with a comfortable distance; stand still when the visitor does, however they turn */
  private keepUp(o: PalOwner, d: number, walking: boolean, dt: number) {
    const want = walking ? d > 0.95 : d > 1.55;
    if (!this.following && want) { this.following = true; this.mark('follow'); this.next = 0; }
    if (this.following) {
      const to = walking ? this.shoulder() : this.beside(1);
      const there = this.go(to, walking ? 0.12 : 0.15, Math.max(walking ? o.speed * 1.15 : 0, Math.min(5.4, 0.9 + d * 1.25)), dt);
      if (!walking && (there || (d < 1.15 && this.sees(o.pos)))) { this.following = false; this.moving = false; this.mark('sit'); this.poser.set('look'); this.quiet = 0; }
      if (this.following && !this.moving) this.poser.set('stand');
      return;
    }
    if (walking) { this.quiet = 0; return; }
    this.turn(Math.atan2(o.pos.x - this.pos.x, o.pos.z - this.pos.z), dt, 4);
    this.quiet += dt; if (this.poser.pose === 'stand') this.poser.set('look');
    if (this.quiet > 2.5) this.wait();
  }
  /** the next small thing it does by itself */
  private wait() { const l = this.order(), a = l[this.next++ % l.length]; const s = this.habit(a) ?? this.habit('sit')!; this.run('idle', s); }
  /** the visitor sits or prays: come to their knee, sit, lie down, and doze while they meditate */
  private settle(o: PalOwner) {
    const nap = o.pose === 'meditate' || o.pose === 'sit' || o.pose === 'read';
    const knee = () => { const fx = Math.sin(o.yaw), fz = Math.cos(o.yaw); for (const s of [1, -1]) { const p = { x: o.pos.x + fz * 0.78 * s + fx * 0.15, z: o.pos.z - fx * 0.78 * s + fz * 0.15 }; if (this.free(p) && this.sees(p, o.pos)) return p; } return this.beside(0.9); };
    const ahead = () => ({ x: this.pos.x + Math.sin(o.yaw) * 4, z: this.pos.z + Math.cos(o.yaw) * 4 });
    const at = knee();
    this.run('settle', [{ act: 'sit', pose: 'sit', secs: 2.5, to: () => at, near: 0.2, face: ahead }, { act: 'lie', pose: 'lie', secs: nap ? 4 : 1e9, face: ahead }, ...(nap ? [{ act: 'sleep', pose: 'sleep', secs: 1e9 } as Step] : [])]);
  }

  animate(now: number, dt: number) { this.poser.apply(now, dt, this.stride, now % this.blink < 0.13); }

  // ------------------------------------------------------------------ the toy
  private carrier: 'hand' | 'mouth' = 'hand';
  private throwToy(far: number) {
    const o = this.o; this.held = false;
    let to: P2 = this.beside(0.8);
    out: for (const d of [far, far * 0.7, 1.1]) for (const a of [0, 0.5, -0.5, 1, -1, 1.7, -1.7, 2.6]) { const p = { x: o.pos.x + Math.sin(o.yaw + a) * d, z: o.pos.z + Math.cos(o.yaw + a) * d }; if (this.free(p, 0.4) && this.sees(p, o.pos)) { to = p; break out; } }
    const p = this.toy.position; p.set(o.pos.x + Math.sin(o.yaw) * 0.3, o.pos.y + 0.55, o.pos.z + Math.cos(o.yaw) * 0.3);
    const T = 0.62; this.vel.set((to.x - p.x) / (T * 1.35), 2.1, (to.z - p.z) / (T * 1.35)); this.onThrow?.();
  }
  /** a push away from the animal */
  private tap(v: number, up = 0.5) { const p = this.toy.position, a = Math.atan2(p.x - this.pos.x, p.z - this.pos.z) + Math.sin(this.now * 5) * 0.7; this.vel.set(Math.sin(a) * v, up * Math.min(1, v + 0.3), Math.cos(a) * v); this.onToy?.(); }
  private moveToy(dt: number) {
    const m = this.toy, p = m.position, r = 0.065;
    if (!this.toyOn) { if (m.visible) { this.toyLeft -= dt * 1.5; m.scale.setScalar(Math.max(0.01, this.toyLeft)); if (this.toyLeft <= 0) m.visible = false; } return; }
    if (this.held) {
      const o = this.o;
      if (this.carrier === 'hand') p.set(o.pos.x + Math.sin(o.yaw) * 0.3 - Math.cos(o.yaw) * 0.12, o.pos.y + 0.55, o.pos.z + Math.cos(o.yaw) * 0.3 + Math.sin(o.yaw) * 0.12);
      else { V.set(0, 0.02, 0.24); this.rig.head.localToWorld(V); p.copy(V); }
      return;
    }
    const v = this.vel; v.y -= 9 * dt; p.addScaledVector(v, dt);
    const g = this.w.groundY(p.x, p.z) + r;
    if (p.y < g) { p.y = g; if (v.y < -0.5) v.y *= -0.38; else v.y = 0; const k = Math.max(0, 1 - dt * 2.6); v.x *= k; v.z *= k; }
    const [x, z] = this.w.collide(p.x, p.z, r + 0.05); if (x !== p.x || z !== p.z) { p.x = x; p.z = z; v.x *= -0.3; v.z *= -0.3; }
    const sp = Math.hypot(v.x, v.z); if (sp > 0.02) { m.rotation.y = Math.atan2(v.x, v.z); m.children[0].rotation.x += (sp / r) * dt * (this.kind === 'rabbit' ? 0.35 : 1); }
  }

  info() { return { state: this.act, pose: this.poser.pose, gait: this.gait, staying: this.staying, plan: this.tag, seen: { ...this.seen }, toy: this.toy.visible ? { x: +this.toy.position.x.toFixed(2), y: +this.toy.position.y.toFixed(2), z: +this.toy.position.z.toFixed(2) } : null, path: this.path.length }; }
}
const V = new THREE.Vector3();

/** a ball of yarn, a red ball with a gold band, or a soft carrot: one mesh each */
function makeToy(kind: PetKind) {
  const g = new THREE.Group(), i = anim(new THREE.Group()); g.add(i);
  const ball = (r: number, m: THREE.Material, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), m); b.position.set(x, y, z); i.add(b); return b; };
  const ring = (r: number, w: number, m: THREE.Material, x: number, y: number) => { const b = new THREE.Mesh(new THREE.TorusGeometry(r, w, 4, 16), m); b.rotation.set(x, y, 0); i.add(b); };
  if (kind === 'cat') { const a = toon(0xe8708a, 0.2), b = toon(0xf49aae, 0.25); ball(0.062, a); for (const [x, y] of [[0, 0], [0.7, 0.4], [1.3, 1], [0.4, 1.6], [1.9, 0.2], [1.5, 2.2]]) ring(0.061, 0.007, b, x, y); }
  else if (kind === 'puppy') { ball(0.064, toon(0xd8443a, 0.2)); ring(0.063, 0.011, toon(0xf2c14e, 0.3), 0, 0); ring(0.063, 0.011, toon(0xf2c14e, 0.3), Math.PI / 2, 0); }
  else { const o = toon(0xf08a3a, 0.2), l = toon(0x6fb04a, 0.2); const c = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.17, 9), o); c.rotation.z = Math.PI / 2; i.add(c); ball(0.036, o, -0.082).scale.set(0.5, 1, 1); for (const a of [-0.5, 0, 0.5]) { const s = ball(0.014, l, -0.12, a * 0.05, a * 0.04); s.scale.set(2.6, 0.8, 0.8); s.rotation.z = -a; } }
  g.name = 'companion-toy'; compact(g); g.traverse((m) => { m.castShadow = false; });
  return g;
}
