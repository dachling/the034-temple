import * as THREE from 'three';
import { childBones, childGeometry, type BoneId, type Look } from './child';
import { lift } from './figure';
import { Tex } from './textures';

// Animal spirits (owner, 2026-12-26): from time to time every living animal of the temple glows, becomes a figure of
// light, and stands there for a while as a small human who keeps its ears, tail or wings; then it turns back.
//  - When each animal changes is a pure function of the shared clock, so all visitors see the same one change.
//  - Only the few nearest are drawn changed (`slots`); a child is one draw call and nothing is added for the rest.
//  - The changes are slow swells of light. Nothing flashes.

export const SPIRIT_LEN = 26;
const IN = 2, CROSS = 1.5, SET = 1.4; // the animal turns to light, light becomes a child, the child becomes solid
export interface Soul {
  id: string; look: Look; tint: number;
  /** the child's height in metres; seen within `range` metres */
  size: number; range: number;
  /** walk: on the ground; fly: along a path in the air; hover: upright in the air; float: on water; beside: next to a rider whose animal goes on as a spirit */
  mode: 'walk' | 'fly' | 'hover' | 'float' | 'beside';
  /** where the animal is now; false when it is not to be seen */
  read(o: Spot): boolean;
  /** beside a rider who flies */
  air?: boolean;
  /** the animal's own meshes, to be shown as light */
  body?: () => THREE.Object3D | null;
  /** an animal drawn in a shared mesh: its shape, and a switch to leave it out there */
  shape?: () => THREE.BufferGeometry; hide?: (on: boolean) => void; colour?: THREE.Color | null;
}
export interface Spot { p: THREE.Vector3; q: THREE.Quaternion; yaw: number; scale: number }

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const ss = THREE.MathUtils.smoothstep;
/** seconds since animal `id` last began to change, and how many times it has done so */
export function turn(id: string, t: number) { const per = 150 + 110 * hash(id), x = t / per + hash(id + '#'); return { age: (x - Math.floor(x)) * per, n: Math.floor(x) }; }
/** how much of the animal and of the child is there (alpha) and how much of each is light, at `age` seconds */
export function form(age: number) {
  const f = Math.min(age, SPIRIT_LEN - age);
  if (f <= 0) return { animal: 1, glow: 0, child: 0, light: 1 };
  return { animal: 1 - ss(f, IN, IN + CROSS), glow: ss(f, 0, IN), child: ss(f, IN, IN + CROSS), light: 1 - ss(f, IN + CROSS, IN + CROSS + SET) };
}

interface U { uSp: { value: number }; uFade: { value: number }; uTint: { value: THREE.Color } }
/** the same material, able to turn to light and to fade */
function spirited<T extends THREE.Material>(src: T, u: U): T {
  const m = src.clone() as T, before = src.onBeforeCompile, key = src.customProgramCacheKey?.() ?? '', flat = (m as unknown as THREE.MeshBasicMaterial).isMeshBasicMaterial;
  m.transparent = true; m.depthWrite = true; m.forceSinglePass = true;
  m.onBeforeCompile = (s, r) => {
    before?.call(src, s, r); Object.assign(s.uniforms, u);
    s.fragmentShader = 'uniform float uSp, uFade; uniform vec3 uTint;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `{ float rim = ${flat ? '0.5' : 'pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 1.5)'};
      outgoingLight = mix(outgoingLight, uTint * (0.62 + 0.62 * rim) + vec3(0.07 * rim), uSp); diffuseColor.a *= mix(1.0, 0.42 + 0.55 * rim, uSp) * uFade; }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => key + (flat ? '|spiritF' : '|spirit'); return m;
}
const newU = (): U => ({ uSp: { value: 0 }, uFade: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) } });

type Act = 'wave' | 'twirl' | 'hop' | 'bow' | 'clap' | 'sway' | 'palms';
const ACTS: Act[] = ['wave', 'twirl', 'palms', 'hop', 'sway', 'clap', 'bow'];
const SPARKS = 34;

class Slot {
  soul: Soul | null = null; start = 0; since = 0; n = 0; age = 0; dist = 0; said = false; chimed = 0;
  readonly at = new THREE.Vector3(); readonly spot: Spot = { p: new THREE.Vector3(), q: new THREE.Quaternion(), yaw: 0, scale: 1 };
  readonly child: THREE.SkinnedMesh; readonly rig = childBones(); readonly hold = new THREE.Group(); readonly cu = newU(); readonly au = newU(); readonly ghost: THREE.Mesh;
  yaw = 0; speed = 0; phase = 0; readonly last = new THREE.Vector3(); swapped: [THREE.Mesh, THREE.Material | THREE.Material[]][] = []; private readonly made = new Map<THREE.Material, THREE.Material>();
  constructor(readonly i: number, skin: THREE.Material, wild: THREE.Material) {
    const g = childGeometry(FIRST); this.child = new THREE.SkinnedMesh(g, spirited(skin, this.cu)); this.child.add(this.rig.bone.root); this.child.bind(this.rig.skeleton, new THREE.Matrix4()); this.child.frustumCulled = false; this.child.renderOrder = 3; this.child.name = 'spirit-child'; this.hold.add(this.child); this.hold.visible = false; this.hold.name = 'spirit' + i;
    this.ghost = new THREE.Mesh(g, spirited(wild, this.au)); this.ghost.visible = false; this.ghost.frustumCulled = false; this.ghost.renderOrder = 2;
  }
  as(m: THREE.Material) { let q = this.made.get(m); if (!q) { if (this.made.size > 60) { this.made.forEach((k) => k.dispose()); this.made.clear(); } this.made.set(m, (q = spirited(m, this.au))); } return q; }
}
const FIRST: Look = { hair: 0xffffff, robe: 0xffffff, trim: 0xffffff };

export class Spirits {
  group = new THREE.Group();
  slots: Slot[] = [];
  /** everyone who can change; `sources` are asked again now and then, because guests and companions come and go */
  souls: Soul[] = []; sources: (() => Soul[])[] = [];
  onBubble?: (n: number) => string; onChime?: (at: THREE.Vector3, rising: boolean) => void;
  private asked = new Map<string, number>(); private refreshed = -99; private dust: THREE.Points; private bubble: THREE.Sprite | null = null; private bubbleSlot: Slot | null = null; private bubbleUntil = 0; private quietUntil = 0;
  private v = new THREE.Vector3(); private spot: Spot = { p: new THREE.Vector3(), q: new THREE.Quaternion(), yaw: 0, scale: 1 };

  constructor(count: number) {
    this.group.name = 'spirits';
    const skin = lift(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), 0.24), wild = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, color: new THREE.Color(1.25, 1.25, 1.25) });
    for (let i = 0; i < count; i++) { const s = new Slot(i, skin, wild); this.slots.push(s); this.group.add(s.hold, s.ghost); }
    const n = count * (SPARKS + 1), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(n), 1));
    this.dust = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: Tex.soft() }, h: { value: 700 } },
      vertexShader: 'attribute vec3 tint; attribute float size; uniform float h; varying vec3 c; void main(){ c = tint; vec4 q = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = size <= 0.0 ? 0.0 : min(420.0, size * h / max(0.4, -q.z)); if (size <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }',
      fragmentShader: 'uniform sampler2D map; varying vec3 c; void main(){ float a = texture2D(map, gl_PointCoord).a; gl_FragColor = vec4(c * a, a); }' }));
    this.dust.frustumCulled = false; this.dust.renderOrder = 4; this.dust.visible = false; this.group.add(this.dust);
  }

  /** ask the nearest animals to change now ("Watch the animal spirits"); returns how many will */
  call(t: number, eye: THREE.Vector3) {
    this.refresh(t, true); const near = this.souls.filter((s) => s.read(this.spot)).map((s) => { s.read(this.spot); return { s, d: this.spot.p.distanceTo(eye) / s.range }; }).filter((q) => q.d < 1).sort((a, b) => a.d - b.d).slice(0, this.slots.length);
    near.forEach(({ s }, i) => { if (!this.slots.some((k) => k.soul === s)) this.asked.set(s.id, t + 0.6 + i * 0.7); }); return near.length;
  }
  private refresh(t: number, now = false) { if (!now && t - this.refreshed < 2 && t >= this.refreshed) return; this.refreshed = t; this.souls = this.sources.flatMap((f) => f()); }
  private ageOf(s: Soul, t: number) { const a = this.asked.get(s.id); if (a !== undefined) { if (t - a < SPIRIT_LEN + 1) return { age: t - a, n: Math.floor(a) }; if (turn(s.id, t).age < SPIRIT_LEN) return { age: SPIRIT_LEN + 1, n: -1 }; /* its own turn is half over: wait for the next */ this.asked.delete(s.id); } return turn(s.id, t); }

  private take(s: Soul, k: Slot, age: number, n: number, now: number) {
    k.soul = s; k.n = n; k.since = now; k.said = false; k.chimed = 0; s.read(k.spot); k.last.copy(k.spot.p); k.yaw = k.spot.yaw; k.speed = 0; k.age = age;
    k.cu.uTint.value.set(s.tint); const c = k.cu.uTint.value, m = Math.max(c.r, c.g, c.b); c.setRGB(m * (c.r / m) ** 1.8, m * (c.g / m) ** 1.8, m * (c.b / m) ** 1.8); k.au.uTint.value.copy(c); // deep enough to show against snow and paving
    k.rig.bone.wingL.scale.setScalar(s.mode === 'fly' ? 1.75 : 1); k.rig.bone.wingR.scale.copy(k.rig.bone.wingL.scale); k.child.geometry = childGeometry(s.look); k.hold.scale.setScalar(s.size);
    s.hide?.(true); if (s.shape) { k.ghost.geometry = s.shape(); (k.ghost.material as THREE.MeshLambertMaterial).color.setScalar(1.25); if (s.colour) (k.ghost.material as THREE.MeshLambertMaterial).color.multiply(s.colour); }
    s.body?.()?.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (Array.isArray(m.material) ? m.material : [m.material]).some((q) => (q as THREE.ShaderMaterial).isShaderMaterial)) return; k.swapped.push([m, m.material]); m.material = Array.isArray(m.material) ? m.material.map((q) => k.as(q)) : k.as(m.material); });
  }
  private drop(k: Slot) {
    for (const [m, own] of k.swapped) m.material = own; k.swapped.length = 0; k.soul?.hide?.(false); k.soul = null; k.hold.visible = k.ghost.visible = false;
    if (this.bubbleSlot === k) this.hush();
  }
  private hush() { if (this.bubble) { this.bubble.removeFromParent(); this.bubble.material.map?.dispose(); this.bubble.material.dispose(); this.bubble = null; } this.bubbleSlot = null; }
  /** everything back to its animal form (setting switched off) */
  clear() { this.slots.forEach((k) => k.soul && this.drop(k)); this.dust.visible = false; this.asked.clear(); }

  update(t: number, now: number, dt: number, o: { eye: THREE.Vector3; me: THREE.Vector3; calm: boolean; height: number; fov: number }) {
    this.refresh(t);
    for (const k of this.slots) { // finished, gone, or too far away
      if (!k.soul) continue; const { age, n } = this.ageOf(k.soul, t);
      if (age >= SPIRIT_LEN || age < 0 || n !== k.n || !k.soul.read(k.spot) || k.spot.p.distanceTo(o.eye) > k.soul.range * 1.15) this.drop(k); else k.age = age;
    }
    const free = this.slots.filter((k) => !k.soul);
    if (free.length) {
      const due: { s: Soul; age: number; n: number; d: number }[] = [];
      for (const s of this.souls) { const { age, n } = this.ageOf(s, t); if (age < 0 || age > SPIRIT_LEN - 5 || this.slots.some((k) => k.soul?.id === s.id) || !s.read(this.spot)) continue; const d = this.spot.p.distanceTo(o.eye); if (d < s.range) due.push({ s, age, n, d: (d / s.range) * (this.asked.has(s.id) ? 0.01 : 1) }); }
      due.sort((a, b) => a.d - b.d); for (const q of due.slice(0, free.length)) this.take(q.s, free.shift()!, q.age, q.n, now);
    }
    const P = this.dust.geometry.attributes.position as THREE.BufferAttribute, C = this.dust.geometry.attributes.tint as THREE.BufferAttribute, Z = this.dust.geometry.attributes.size as THREE.BufferAttribute; let any = false;
    for (const k of this.slots) {
      const base = k.i * (SPARKS + 1), s = k.soul; if (!s) { for (let j = 0; j <= SPARKS; j++) Z.setX(base + j, 0); continue; }
      this.step(k, s, t, now, dt, o); any = true;
      // sparks climb in a slow spiral while the shape is light
      const f = form(k.age), shine = Math.max(f.glow * f.animal, f.child * f.light), c = k.cu.uTint.value, H = s.size * 1.15;
      for (let j = 0; j < SPARKS; j++) {
        const u = ((now * (o.calm ? 0.12 : 0.3) + j / SPARKS + (j % 5) * 0.13) % 1 + 1) % 1, a = j * 2.4 + (o.calm ? 0 : now * 1.1) + u * 4, r = s.size * (0.3 + 0.16 * Math.sin(j * 1.7 + u * 3)) * (1 - u * 0.35), w = shine * Math.sin(Math.PI * u);
        P.setXYZ(base + j, k.at.x + Math.sin(a) * r, k.at.y + u * H, k.at.z + Math.cos(a) * r); C.setXYZ(base + j, c.r * w, c.g * w, c.b * w); Z.setX(base + j, w > 0.01 ? s.size * (0.05 + (j % 3) * 0.022) : 0);
      }
      P.setXYZ(base + SPARKS, k.at.x, k.at.y + H * 0.45, k.at.z); C.setXYZ(base + SPARKS, c.r * shine * 0.3, c.g * shine * 0.3, c.b * shine * 0.3); Z.setX(base + SPARKS, shine > 0.01 ? s.size * 2.3 : 0);
    }
    this.dust.visible = any; if (any) { P.needsUpdate = C.needsUpdate = Z.needsUpdate = true; (this.dust.material as THREE.ShaderMaterial).uniforms.h.value = o.height / (2 * Math.tan((o.fov * Math.PI) / 360)); }
    if (this.bubble && this.bubbleSlot) { this.bubble.position.copy(this.bubbleSlot.at); this.bubble.position.y += this.bubbleSlot.soul!.size * 1.2 + 0.3; if (now > this.bubbleUntil) this.hush(); }
  }

  private step(k: Slot, s: Soul, t: number, now: number, dt: number, o: { eye: THREE.Vector3; me: THREE.Vector3; calm: boolean }) {
    const f = form(k.age), beside = s.mode === 'beside', joined = ss(now - k.since, 0, 1.2), q = k.spot;
    // a visitor who arrives half-way sees the child form out of light too
    const child = f.child * (k.age > IN + 1 ? joined : 1), light = k.age > IN + 1 ? Math.max(f.light, 1 - ss(now - k.since, 0.6, 1.8)) : f.light;
    k.au.uSp.value = beside ? f.glow * 0.9 : f.glow; k.au.uFade.value = beside ? 1 : f.animal;
    for (const [m] of k.swapped) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => { x.visible = beside || f.animal > 0.02; });
    k.ghost.visible = !!s.shape && f.animal > 0.02; if (k.ghost.visible) { k.ghost.position.copy(q.p); k.ghost.quaternion.copy(q.q); k.ghost.scale.setScalar(q.scale); }
    // where the child is: in the animal's place, or a step to the side of a rider
    k.at.copy(q.p); if (beside) { k.at.x += Math.cos(q.yaw) * 1.45; k.at.z -= Math.sin(q.yaw) * 1.45; }
    const step = Math.hypot(k.at.x - k.last.x, k.at.z - k.last.z), v = dt > 0 ? Math.min(step / dt, 12) : 0; k.last.copy(k.at); k.speed += (v - k.speed) * Math.min(1, dt * 5); k.phase += dt * (3 + Math.min(k.speed, 3) * 5 / Math.max(0.5, s.size));
    k.hold.visible = child > 0.01; k.cu.uFade.value = child; k.cu.uSp.value = light; k.child.castShadow = s.size < 3 && child > 0.9 && light < 0.5; k.dist = k.at.distanceTo(o.me);
    if (k.chimed === 0 && k.age > IN && k.age < IN + CROSS && k.dist < 14) { k.chimed = 1; this.onChime?.(k.at, true); } if (k.chimed < 2 && k.age > SPIRIT_LEN - IN - CROSS && k.dist < 14) { k.chimed = 2; this.onChime?.(k.at, false); }
    if (!k.hold.visible) return;
    const air = s.mode === 'fly' || !!s.air, moving = k.speed > 0.12 && !air, near = k.dist < 7;
    let want = q.yaw; if (!moving && !air && near) want = Math.atan2(o.me.x - k.at.x, o.me.z - k.at.z); let d = want - k.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); k.yaw += d * Math.min(1, dt * 5);
    k.hold.position.copy(k.at); k.hold.rotation.set(0, k.yaw, 0);
    this.pose(k, s, now, air, moving, o.calm, near);
    if (!k.said && near && !this.bubble && now > this.quietUntil && k.age > 6.5 && k.age < 16 && light < 0.05 && this.onBubble) {
      k.said = true; const map = Tex.bubble(this.onBubble(Math.floor(hash(s.id + k.n) * 1e6))), b = (this.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true }))); b.scale.set(1.9, ((map.image as HTMLCanvasElement).height / 200) * (1.9 / 2.56), 1); b.renderOrder = 11; this.group.add(b); this.bubbleSlot = k; this.bubbleUntil = now + 6; this.quietUntil = now + 14;
    }
  }

  private pose(k: Slot, s: Soul, now: number, air: boolean, moving: boolean, calm: boolean, near: boolean) {
    const b = k.rig.bone, r = k.rig.rest, R = (n: BoneId, x: number, y = 0, z = 0) => b[n].rotation.set(x, y, z), t = now + k.i * 3.1, breathe = Math.sin(t * 2.2);
    for (const n of ['root', 'body', 'head'] as const) { b[n].position.copy(r[n]); b[n].rotation.set(0, 0, 0); }
    b.body.position.y += breathe * 0.003; R('head', 0, Math.sin(t * 0.6) * 0.16, Math.sin(t * 0.9) * 0.05); R('armL', 0, 0, 0.2 + breathe * 0.02); R('armR', 0, 0, -0.2 - breathe * 0.02); R('legL', 0); R('legR', 0);
    const hop = s.mode === 'hover', wing = calm ? 0.2 * Math.sin(t * 1.5) : Math.sin(t * (s.look.wings === 'bird' ? (air ? 6 : 2.2) : 13)) * (air || hop ? 0.55 : 0.22); R('wingL', 0, -0.25 - wing, 0); R('wingR', 0, 0.25 + wing, 0);
    R('tail', Math.sin(t * 1.9) * 0.08, Math.sin(t * (near ? 5 : 2.4)) * (near ? 0.4 : 0.2), 0); const tw = Math.max(0, Math.sin(t * 0.8) - 0.9) * 3; R('earL', 0, 0, tw * Math.sin(t * 18) * 0.6); R('earR', 0, 0, -tw * Math.sin(t * 18 + 1) * 0.6);
    if (air) { // flying: leaning into the wind, arms wide, legs trailing
      const lean = 1.05 + Math.sin(t * 0.7) * 0.08; b.root.position.set(0, 0.5, 0); R('root', lean, 0, Math.sin(t * 0.5) * 0.12); R('head', -0.75, Math.sin(t * 0.5) * 0.3, 0); R('armL', -0.5, 0, 1.6 + breathe * 0.12); R('armR', -0.5, 0, -1.6 - breathe * 0.12); const kick = calm ? 0 : Math.sin(t * 3) * 0.2; R('legL', 0.12 + kick); R('legR', 0.12 - kick); return;
    }
    if (hop) b.root.position.y += 0.05 + Math.sin(t * 2.1) * 0.05; if (s.mode === 'float') { b.root.position.y += 0.02 + Math.sin(t * 1.4) * 0.012; b.root.rotation.z = Math.sin(t * 1.1) * 0.035; }
    if (moving) { const w = Math.sin(k.phase), A = Math.min(0.75, 0.25 + k.speed * 0.4); R('legL', w * A); R('legR', -w * A); R('armL', -w * A * 0.8, 0, 0.22); R('armR', w * A * 0.8, 0, -0.22); b.root.position.y += Math.abs(Math.cos(k.phase)) * 0.018; R('body', 0.06, w * 0.08, 0); return; }
    // standing: a few small things to do, one after another
    const local = Math.max(0, k.age - 5), act = ACTS[(Math.floor(local / 4) + k.n + Math.floor(hash(s.id) * 7)) % ACTS.length], u = (local % 4) / 4, e = ss(u, 0, 0.18) * (1 - ss(u, 0.82, 1)), w = Math.sin(t * (calm ? 3 : 7)), first = local < 4 && near ? 'wave' : act;
    if (first === 'wave') { R('armR', 0, 0, -0.2 - e * (2.35 + w * 0.28)); b.body.rotation.z = -e * 0.05; b.head.rotation.z = e * 0.14; }
    if (first === 'palms') { R('armL', -1.25 * e, 0.55 * e, 0.2 - e * 0.5); R('armR', -1.25 * e, -0.55 * e, -0.2 + e * 0.5); b.head.rotation.x = e * 0.22; b.body.rotation.x = e * 0.1; }
    if (first === 'bow') { const y = Math.sin(Math.PI * Math.min(1, u * 1.15)); b.body.rotation.x = y * 0.75; b.head.rotation.x = y * 0.25; R('armL', -0.9 * y, 0.3 * y, 0.2); R('armR', -0.9 * y, -0.3 * y, -0.2); }
    if (first === 'twirl') { if (!calm) b.root.rotation.y = ss(u, 0.12, 0.88) * Math.PI * 4; R('armL', 0, 0, 0.2 + e * 1.35); R('armR', 0, 0, -0.2 - e * 1.35); }
    if (first === 'hop') { const j = calm ? 0 : Math.abs(Math.sin(u * Math.PI * 5)) * e; b.root.position.y += j * 0.13; R('armL', 0, 0, 0.2 + e * 2.2); R('armR', 0, 0, -0.2 - e * 2.2); R('legL', j * 0.4); R('legR', -j * 0.3); }
    if (first === 'clap') { const c = 0.42 + (calm ? 0 : w * 0.2); R('armL', -1.35 * e, e * c, 0.2 - e * 0.35); R('armR', -1.35 * e, -e * c, -0.2 + e * 0.35); b.head.rotation.z = w * 0.05 * e; }
    if (first === 'sway') { const z = Math.sin(t * (calm ? 1.2 : 2.8)) * e; b.body.rotation.z = z * 0.14; b.head.rotation.z = -z * 0.16; R('armL', 0, 0, 0.2 + e * (0.9 + z * 0.6)); R('armR', 0, 0, -0.2 - e * (0.9 - z * 0.6)); b.root.position.x += z * 0.02; }
  }

  /** for tests */
  info() { return this.slots.filter((k) => k.soul).map((k) => ({ id: k.soul!.id, mode: k.soul!.mode, age: +k.age.toFixed(1), ...form(k.age), shown: k.hold.visible, d: +k.dist.toFixed(1), at: k.at.toArray().map((v) => +v.toFixed(2)) })); }
}
