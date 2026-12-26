import * as THREE from 'three';
import type { RoamerId } from './immortals';

// The legendary guests' spells: harmless light, water, wind and flowers. All of them share one cloud of points, so any
// number of spells costs one draw call. A spell is a movement and a shape; no two guests have the same pair.

const MOVE = { spiral: 0, fountain: 1, rain: 2, whirl: 3, burst: 4, ring: 5, bolt: 6, drift: 7, ripple: 8, beam: 9, stream: 10 } as const;
const SHAPE = { spark: 0, star: 1, petal: 2, flame: 3, drop: 4, coin: 5, heart: 6, leaf: 7, note: 8, puff: 9, moon: 10, streak: 11, taiji: 12, bubble: 13, gem: 14, page: 15 } as const;
type Spell = [keyof typeof MOVE, keyof typeof SHAPE, number, number, number, 1?]; // movement, shape, two colours, size, rainbow

export const SPELLS: Record<RoamerId, Spell> = {
  tieguai: ['spiral', 'puff', 0xfff0c8, 0xf0c070, 0.34], zhongli: ['whirl', 'puff', 0xe8f6f0, 0x9fd8c8, 0.34], guolao: ['whirl', 'spark', 0xffe9a8, 0xd0a8f0, 0.16], dongbin: ['stream', 'streak', 0xdff0ff, 0x6fb4ff, 0.42],
  xiangu: ['drift', 'petal', 0xffd0de, 0xf07fa4, 0.24], caihe: ['fountain', 'petal', 0xffc85a, 0xf0609a, 0.2, 1], xiangzi: ['spiral', 'note', 0x5fd0b0, 0x4f8fe0, 0.28], guojiu: ['ripple', 'spark', 0xd8f4e4, 0x6fc89a, 0.17],
  change: ['drift', 'moon', 0xfffbe0, 0xb8c8ff, 0.24], magu: ['spiral', 'petal', 0xffe0e4, 0xf590a0, 0.22], shouxing: ['ring', 'star', 0xfff0a8, 0xf0b040, 0.28], caishen: ['rain', 'coin', 0xffdc6a, 0xe8a828, 0.24],
  wukong: ['burst', 'star', 0xffe05a, 0xf08a2a, 0.28], nezha: ['ring', 'flame', 0xffd84a, 0xf04a20, 0.34], erlang: ['beam', 'streak', 0xffffff, 0x9fd0ff, 0.42], leigong: ['ripple', 'streak', 0xc8d4ff, 0x6a78f0, 0.42],
  dianmu: ['bolt', 'streak', 0xffffff, 0xc09aff, 0.4], fengpo: ['whirl', 'leaf', 0xa8d06a, 0xe0a04a, 0.24], yushi: ['rain', 'drop', 0xbfe6ff, 0x4f9ae0, 0.18], longwang: ['fountain', 'drop', 0x9fe8f0, 0x2f8fc8, 0.24],
  mazu: ['ripple', 'bubble', 0xd0f4ff, 0x5fb8d8, 0.26], xiwangmu: ['spiral', 'gem', 0xffd88a, 0xf07a6a, 0.2], jiutian: ['beam', 'star', 0xe0ecff, 0x6f9cf0, 0.24], zhinu: ['stream', 'spark', 0xffffff, 0xffffff, 0.2, 1],
  niulang: ['drift', 'note', 0xf0c26a, 0x6fae6a, 0.27], laozi: ['ring', 'taiji', 0xffffff, 0xb8b0f0, 0.4], nuwa: ['burst', 'gem', 0xffffff, 0xffffff, 0.26, 1], shennong: ['fountain', 'leaf', 0x9fe06a, 0x3f9a4a, 0.24],
  houyi: ['stream', 'flame', 0xfff0a0, 0xf08020, 0.32], wenchang: ['beam', 'page', 0xfffbf0, 0xe8d8b0, 0.24], guandi: ['whirl', 'streak', 0xc8ffd8, 0x3fb86a, 0.42], yuelao: ['ring', 'heart', 0xff9aa8, 0xe0304a, 0.27],
  zhongkui: ['burst', 'flame', 0xffb05a, 0xd0304a, 0.3], tudi: ['fountain', 'coin', 0xffe08a, 0xd89a30, 0.2], songzi: ['drift', 'heart', 0xffd0da, 0xf08aa8, 0.23], xuanwu: ['ring', 'bubble', 0xa0f0e0, 0x3f8f9a, 0.36],
};

export const SLOTS = 6; const EACH = 84;
export interface Cast { id: RoamerId; x: number; y: number; z: number; yaw: number; /** seconds since it began */ age: number; /** seconds it lasts */ life: number }

const VERT = /* glsl */`
  uniform vec4 uAt[SLOTS], uHow[SLOTS]; uniform vec3 uA[SLOTS], uB[SLOTS]; uniform float uPx, uAge[SLOTS], uSize[SLOTS];
  attribute float aSlot; attribute vec4 aSeed; varying vec3 vC; varying float vA, vShape, vRot;
  void main() {
    int s = int(aSlot + 0.5); vec4 at = uAt[s], how = uHow[s]; float T = uAge[s], a = aSeed.x * 6.2832, m = how.x, k = fract(aSeed.y + T * (0.2 + aSeed.z * 0.12)), fade = sin(3.1416 * k); vec3 p; vRot = aSeed.w * 6.28 + T * (aSeed.z - 0.5) * 3.0;
    if (m < 0.5) { a = aSeed.x * 0.9 + floor(aSeed.w * 3.0) * 2.094 + k * 9.0; float r = 1.25 - 0.7 * k; p = vec3(cos(a) * r, k * 3.4 - 0.2, sin(a) * r); vRot = (aSeed.w - 0.5) * 0.8; }
    else if (m < 1.5) { float r = (0.5 + aSeed.z * 1.5) * k; p = vec3(cos(a) * r, 1.0 + 6.4 * k - 6.6 * k * k, 0.35 + sin(a) * r); vRot = (aSeed.w - 0.5) * 2.0; }
    else if (m < 2.5) { float r = sqrt(aSeed.z) * 2.1; k = fract(aSeed.y + T * 0.55); fade = sin(3.1416 * k); p = vec3(cos(a) * r, 4.4 - 4.6 * k, sin(a) * r + 0.6); vRot = how.y > 4.5 ? T * 2.0 + a : 0.0; }
    else if (m < 3.5) { a += T * 3.4 + k * 3.0; float r = 0.35 + k * 1.75; p = vec3(cos(a) * r, k * 3.0 - 0.2, sin(a) * r); if (how.y > 10.5) vRot = a; }
    else if (m < 4.5) { k = fract(T * 0.5 + aSeed.y * 0.12); fade = 1.0 - k * k; float h = aSeed.z * 1.7 - 0.6, r = sqrt(max(0.05, 1.0 - h * h * 0.6)); p = vec3(cos(a) * r, h, sin(a) * r) * (0.5 + 2.1 * sqrt(k)) + vec3(0.0, 1.1, 0.0); if (how.y > 2.5 && how.y < 3.5) vRot = 0.0; }
    else if (m < 5.5) { a = floor(aSeed.x * 14.0) / 14.0 * 6.2832 + T * 0.8; float lay = floor(aSeed.w * 2.0); a *= 1.0 - 2.0 * lay; float r = 1.45 + lay * 0.35 + 0.08 * sin(T * 2.0); p = vec3(cos(a) * r, 0.9 + lay * 0.9 + 0.16 * sin(a * 3.0 + T * 2.0), sin(a) * r); fade = 0.3; vRot = 0.0; if (how.y > 11.5 && how.y < 12.5) vRot = T * 1.6; }
    else if (m < 6.5) { float n = floor(aSeed.x * 3.0), f = floor(T * 1.8 + n * 0.33), y = aSeed.y; p = vec3((n - 1.0) * 1.7, y * 5.6 - 0.2, 0.7); float w = floor(y * 9.0), o = sin(w * 12.99 + f * 7.1 + n * 3.0) * 43758.5, o2 = sin((w + 1.0) * 12.99 + f * 7.1 + n * 3.0) * 43758.5, u = fract(y * 9.0); p.x += (mix(fract(o), fract(o2), u) - 0.5) * 1.1; vRot = atan((fract(o2) - fract(o)) * 1.1, 0.62); fade = exp(-4.0 * fract(T * 1.8 + n * 0.33)) * 1.3; }
    else if (m < 7.5) { float r = 0.5 + aSeed.z * 1.7; a += T * 0.5; p = vec3(cos(a) * r + sin(T + a * 3.0) * 0.25, 3.3 - 3.5 * k, sin(a) * r); if (how.y < 9.5 && how.y > 5.5) vRot = sin(T * 1.5 + a) * 0.4; }
    else if (m < 8.5) { k = fract(floor(aSeed.y * 3.0) / 3.0 + T * 0.36); fade = 1.0 - k; p = vec3(cos(a), 0.0, sin(a)) * (0.5 + k * 2.6); p.y = 0.12 + 0.22 * sin(k * 9.0); vRot = 1.5708; }
    else if (m < 9.5) { k = fract(aSeed.y + T * 0.32); fade = sin(3.1416 * k); float r = 0.35 + 0.75 * aSeed.z; a += T * 0.6; p = vec3(cos(a) * r, k * 5.4, sin(a) * r); vRot = how.y > 14.5 ? sin(T * 2.0 + a) * 0.5 : 0.0; }
    else { k = fract(aSeed.y + T * 0.34); fade = sin(3.1416 * k); float b = floor(aSeed.x * 6.0) / 5.0 - 0.5; p = vec3(b * (0.5 + k * 1.6), 1.2 + 3.4 * k * (1.15 - k) + b * 0.35, 0.4 + k * 4.6); vRot = how.w > 0.5 ? 0.0 : 1.0; }
    float c = cos(at.w), n = sin(at.w); p = at.xyz + vec3(p.x * c + p.z * n, p.y, p.z * c - p.x * n);
    vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float near = smoothstep(0.7, 1.8, -mv.z);
    vA = clamp(fade * 1.7, 0.0, 1.0) * how.z * near; vShape = how.y; vC = mix(uA[s], uB[s], aSeed.w); if (how.w > 0.5) { float hue = m > 9.5 ? floor(aSeed.x * 6.0) / 6.6 : aSeed.w; vC = 0.35 + 0.65 * clamp(abs(mod(hue * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
    gl_PointSize = vA < 0.01 ? 0.0 : clamp(mix(0.75, 1.2, aSeed.z) * uSize[s] * uPx / max(0.4, -mv.z), 2.0, 72.0);
  }`;
const FRAG = /* glsl */`
  varying vec3 vC; varying float vA, vShape, vRot;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0; q.y = -q.y; float c = cos(vRot), s = sin(vRot); q = vec2(q.x * c - q.y * s, q.x * s + q.y * c); float r = length(q), a = 0.0, hot = 0.0; vec3 col = vC;
    if (vShape < 0.5) { a = exp(-r * r * 4.5); hot = exp(-r * r * 18.0); }
    else if (vShape < 1.5) { float d = abs(q.x * q.y) * 14.0 + r * r * 1.6; a = exp(-d * 2.4); hot = exp(-r * r * 22.0); }
    else if (vShape < 2.5) { vec2 e = vec2(q.x * (1.7 - q.y * 0.5), q.y); a = 1.0 - smoothstep(0.72, 0.86, length(e)); col = mix(vec3(1.0), vC, smoothstep(-0.9, 0.7, q.y)); }
    else if (vShape < 3.5) { vec2 e = vec2(q.x * (1.5 + max(0.0, q.y) * 2.4), q.y * 0.95 + 0.1); a = 1.0 - smoothstep(0.55, 0.85, length(e)); hot = 1.0 - smoothstep(0.1, 0.5, length(vec2(e.x, e.y + 0.25))); }
    else if (vShape < 4.5) { vec2 e = vec2(q.x * (1.6 + max(0.0, q.y + 0.1) * 2.6), q.y); a = 1.0 - smoothstep(0.6, 0.78, length(e)); hot = 0.7 * (1.0 - smoothstep(0.05, 0.22, length(q - vec2(-0.14, -0.25)))); }
    else if (vShape < 5.5) { a = (1.0 - smoothstep(0.78, 0.88, r)) * smoothstep(0.2, 0.28, max(abs(q.x), abs(q.y))); col *= 0.75 + 0.35 * smoothstep(0.55, 0.7, r); }
    else if (vShape < 6.5) { vec2 e = vec2(abs(q.x), q.y + 0.1); float d = length(e - vec2(0.33, 0.28)) - 0.38; d = min(d, max(dot(e, vec2(0.76, -0.65)) - 0.36, e.y - 0.3)); a = 1.0 - smoothstep(0.0, 0.08, d); hot = 0.5 * (1.0 - smoothstep(0.03, 0.2, length(q - vec2(-0.32, 0.3)))); }
    else if (vShape < 7.5) { float w = 0.42 * (1.0 - q.y * q.y * 1.3); a = 1.0 - smoothstep(w - 0.07, w + 0.03, abs(q.x)); col *= 0.75 + 0.45 * smoothstep(0.02, 0.09, abs(q.x)); }
    else if (vShape < 8.5) { float h = 1.0 - smoothstep(0.24, 0.31, length((q - vec2(-0.22, -0.5)) * vec2(0.8, 1.1))), st = step(abs(q.x - 0.05), 0.07) * step(-0.5, q.y) * step(q.y, 0.75), f = step(0.05, q.x) * step(q.x, 0.5) * step(abs(q.y - 0.66 + (q.x - 0.05) * 0.8), 0.13); a = max(h, max(st, f)); }
    else if (vShape < 9.5) { a = 0.5 * exp(-r * r * 3.2); }
    else if (vShape < 10.5) { a = (1.0 - smoothstep(0.7, 0.8, r)) * smoothstep(0.62, 0.74, length(q - vec2(0.38, 0.16))); }
    else if (vShape < 11.5) { a = exp(-q.x * q.x * 55.0) * (1.0 - smoothstep(0.35, 1.0, abs(q.y))); hot = exp(-q.x * q.x * 260.0); }
    else if (vShape < 12.5) { float u = length(q - vec2(0.0, 0.39)), d = length(q + vec2(0.0, 0.39)); float w = q.x > 0.0 ? 1.0 : 0.0; if (u < 0.39) w = 1.0; if (d < 0.39) w = 0.0; if (u < 0.12) w = 0.0; if (d < 0.12) w = 1.0; a = 1.0 - smoothstep(0.78, 0.84, r); col = mix(vec3(0.05, 0.05, 0.1), vec3(1.0), w); }
    else if (vShape < 13.5) { a = exp(-pow((r - 0.72) * 9.0, 2.0)) * 0.9 + 0.12 * step(r, 0.72); hot = 1.0 - smoothstep(0.03, 0.2, length(q - vec2(-0.28, 0.32))); }
    else if (vShape < 14.5) { float d = abs(q.x) * 1.25 + abs(q.y) * 0.9; a = 1.0 - smoothstep(0.72, 0.8, d); col *= 0.7 + 0.5 * step(0.0, q.x * 0.6 + q.y) ; hot = 0.4 * step(d, 0.25); }
    else { a = step(abs(q.x), 0.55) * step(abs(q.y), 0.72); col *= 1.0 - 0.45 * step(0.62, fract(q.y * 3.2)) * step(abs(q.x), 0.4) * step(abs(q.y), 0.55); }
    a = min(1.0, a + hot) * vA; if (a < 0.02) discard; gl_FragColor = vec4(mix(col, vec3(1.0), hot * 0.85), a);
    #include <colorspace_fragment>
  }`;

export class Spells {
  points: THREE.Points; casts: Cast[] = [];
  private u = { uAt: { value: Array.from({ length: SLOTS }, () => new THREE.Vector4()) }, uHow: { value: Array.from({ length: SLOTS }, () => new THREE.Vector4()) }, uA: { value: Array.from({ length: SLOTS }, () => new THREE.Color()) }, uB: { value: Array.from({ length: SLOTS }, () => new THREE.Color()) }, uAge: { value: new Array<number>(SLOTS).fill(0) }, uSize: { value: new Array<number>(SLOTS).fill(0) }, uPx: { value: 600 } };
  constructor() {
    const n = SLOTS * EACH, slot = new Float32Array(n), seed = new Float32Array(n * 4); for (let i = 0; i < n; i++) { slot[i] = Math.floor(i / EACH); const k = i % EACH; seed.set([(k * 0.618034) % 1, (k * 0.754878 + 0.1) % 1, (k * 0.56984 + 0.3) % 1, (k * 0.8191725 + 0.7) % 1], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aSlot', new THREE.BufferAttribute(slot, 1)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, defines: { SLOTS }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false }));
    this.points.frustumCulled = false; this.points.renderOrder = 6; this.points.visible = false;
  }
  /** the spells being cast near the visitor, nearest first */
  update(casts: Cast[], view: { height: number; fov: number }) {
    this.casts = casts.slice(0, SLOTS); this.points.visible = this.casts.length > 0; if (!this.casts.length) return;
    this.u.uPx.value = view.height / (2 * Math.tan((view.fov * Math.PI) / 360));
    for (let i = 0; i < SLOTS; i++) {
      const c = this.casts[i], how = this.u.uHow.value[i]; if (!c) { how.z = 0; continue; }
      const [move, shape, a, b, size, bow] = SPELLS[c.id]; this.u.uAt.value[i].set(c.x, c.y, c.z, c.yaw); this.u.uA.value[i].set(a); this.u.uB.value[i].set(b); this.u.uAge.value[i] = c.age; this.u.uSize.value[i] = size;
      how.set(MOVE[move], SHAPE[shape], THREE.MathUtils.smoothstep(c.age, 0, 0.8) * (1 - THREE.MathUtils.smoothstep(c.age, c.life - 1.4, c.life)), bow ? 1 : 0);
    }
  }
}
