import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MATTE, paint } from './figure';

// The guardian ward (owner's scene, 2026-12-26): now and then a dark spirit hurls itself at the temple, flattens against
// an invisible dome of golden-white light, and is driven off. Runes on the four corner pillars flare together, and pale
// sparks hiss where its claws scrape. The whole scene is a pure function of its own time t, so every visitor sees the same.
// Kept gentle for children and light-sensitive visitors: three slow swells of light, never a strobe.

/** when the spirit strikes (seconds into the scene), and the whole length */
export const WARD_HITS = [10, 25, 47], WARD_LENGTH = 74;
/** the shared scene plays once every 20 minutes of server time */
export const WARD_PERIOD = 1200, WARD_OFFSET = 420;
/** how high it strikes (radians in the dome's own unit sphere): well above the roofs */
export const RISE = 0.95;
const PRESS = 2.6; // how long it claws at the dome each time
const ANGLE = [-0.42, 0.38, 0.38 - Math.PI * 2]; // bearings; before the last strike it circles the whole dome
const S = THREE.MathUtils.smoothstep;

export interface WardState { k: number; angle: number; rise: number; press: number; seen: number; power: number; ages: number[] }
/** Where the spirit is and how bright the ward stands at time t. k is the distance from the centre (1 = on the dome). */
export function wardState(t: number): WardState {
  const ages = WARD_HITS.map((h) => t - h);
  let press = 0, lunge = 0; ages.forEach((a) => { press = Math.max(press, S(a, 0, 0.3) * (1 - S(a, PRESS, PRESS + 0.9))); lunge = Math.max(lunge, S(a, -1.3, 0) ** 2 * (1 - S(a, PRESS, PRESS + 1.8))); });
  const [a, b, c] = WARD_HITS;
  const turn = (from: number, to: number) => S(t, from, to);
  const angle = -0.9 + (ANGLE[0] + 0.9) * turn(2, a - 1) + (ANGLE[1] - ANGLE[0]) * turn(a + PRESS + 0.5, b - 1.2) + (ANGLE[2] - ANGLE[1]) * turn(b + PRESS + 0.5, c - 1.2);
  const scrape = ages.reduce((s, q) => s + S(q, 0.2, PRESS) * (1 - S(q, PRESS, PRESS + 2)) * 0.07, 0);
  const far = 1.32 + 1.5 * (1 - S(t, 0, 8)) + 2.2 * S(t, c + PRESS + 2, WARD_LENGTH - 6);
  const power = Math.max(...ages.map((q) => (q < 0 ? S(q, -1.2, 0) * 0.25 : 0.25 + 0.75 * S(q, 0, 0.6) * Math.exp(-Math.max(0, q - PRESS) * 0.22))), 0) * (1 - S(t, WARD_LENGTH - 8, WARD_LENGTH));
  return { k: far + (1 - far) * lunge, angle: angle + scrape, rise: RISE + 0.06 * Math.sin(t * 0.5), press, seen: S(t, 0, 6) * (1 - S(t, WARD_LENGTH - 16, WARD_LENGTH - 6)), power, ages };
}

const NOISE = /* glsl */`
  float wob(vec3 p, float t) { return sin(p.x * 3.1 + t * 1.7) * sin(p.y * 3.7 - t * 1.3) * 0.5 + sin(p.z * 5.3 + p.x * 4.0 + t * 2.3) * 0.28 + sin(p.y * 9.0 - p.z * 7.0 - t * 3.1) * 0.13; }`;
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

export class Ward {
  group = new THREE.Group();
  /** seconds into the scene, or −1 when all is quiet */
  t = -1;
  private live = new THREE.Group(); // everything that exists only during the scene
  private spirit = new THREE.Group();
  private mass: THREE.Mesh; private claws: THREE.Mesh; private halos: THREE.Points;
  private runes: THREE.MeshBasicMaterial;
  private u = { uTime: { value: 0 }, uPower: { value: 0 }, uSeen: { value: 0 }, uNight: { value: 0 }, uHit: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, uAt: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, uAge: { value: [-1, -1, -1] }, uScale: { value: 1 } };
  private dir = new THREE.Vector3(); private centre: THREE.Vector3; private r: THREE.Vector3;

  constructor(o: { centre: [number, number]; radii: [number, number, number]; pillars: [number, number][]; groundY: (x: number, z: number) => number; low?: boolean }) {
    this.centre = new THREE.Vector3(o.centre[0], 0, o.centre[1]); this.r = new THREE.Vector3(...o.radii);

    // ---- the four corner pillars stand all year: grey stone, carved with the six syllables 唵嘛呢叭咪吽
    const stone: THREE.BufferGeometry[] = [], faces: THREE.BufferGeometry[] = [], tops: number[] = [];
    for (const [x, z] of o.pillars) {
      const y = o.groundY(x, z), at = (g: THREE.BufferGeometry, h: number, tint: number) => { const n = g.index ? g.toNonIndexed() : g; paint(n, tint); n.translate(x, y + h, z); stone.push(n); };
      at(new THREE.BoxGeometry(1.5, 0.35, 1.5), 0.17, 0x8d8a82); at(new THREE.BoxGeometry(1.15, 0.3, 1.15), 0.48, 0xa19d93);
      at(new THREE.BoxGeometry(0.82, 4.2, 0.82), 2.7, 0xb0aca1); at(new THREE.BoxGeometry(1.1, 0.22, 1.1), 4.9, 0xa19d93);
      const roof = new THREE.ConeGeometry(0.95, 0.55, 4); roof.rotateY(Math.PI / 4); at(roof, 5.28, 0x6f6d68); at(new THREE.SphereGeometry(0.2, 12, 8), 5.68, 0xd9b04e);
      for (let i = 0; i < 4; i++) { const f = new THREE.PlaneGeometry(0.6, 3.6); f.translate(0, 0, 0.417); f.rotateY((i * Math.PI) / 2); f.translate(x, y + 2.7, z); faces.push(f); }
      tops.push(x, y + 2.9, z);
    }
    const pillars = new THREE.Mesh(mergeGeometries(stone), MATTE); pillars.castShadow = pillars.receiveShadow = true; this.group.add(pillars);
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 768; const c = cv.getContext('2d')!;
    c.font = '700 92px "Noto Serif SC","Songti SC","SimSun",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; [...'唵嘛呢叭咪吽'].forEach((ch, i) => c.fillText(ch, 64, 64 + i * 128));
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    this.runes = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: 0x7a5a24, opacity: 0.8 });
    this.group.add(new THREE.Mesh(mergeGeometries(faces), this.runes));

    // ---- the dome
    const add = (m: THREE.Mesh | THREE.Points, p: THREE.Object3D, order: number) => { m.frustumCulled = false; m.renderOrder = order; p.add(m); return m; };
    const mat = (vertexShader: string, fragmentShader: string, extra: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ uniforms: this.u, vertexShader, fragmentShader, transparent: true, depthWrite: false, ...extra });
    const dome = add(new THREE.Mesh(new THREE.SphereGeometry(1, 72, 30, 0, Math.PI * 2, 0, Math.PI / 2), mat(/* glsl */`
      varying vec3 vP; varying float vRim;
      void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(modelMatrix) * (position / ${`vec3(${this.r.toArray().map((v) => v.toFixed(1)).join(',')})`} / ${`vec3(${this.r.toArray().map((v) => v.toFixed(1)).join(',')})`})); vRim = 1.0 - abs(dot(n, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }`, /* glsl */`
      uniform float uTime, uPower, uNight, uAge[3]; uniform vec3 uHit[3]; varying vec3 vP; varying float vRim;
      void main() {
        vec3 p = normalize(vP); float glow = 0.0, ring = 0.0;
        for (int i = 0; i < 3; i++) if (uAge[i] > 0.0) {
          float a = uAge[i], d = distance(p, uHit[i]), fade = exp(-max(0.0, a - ${PRESS.toFixed(1)}) * 0.7), on = smoothstep(0.0, 0.6, a);
          glow += exp(-d * d * 22.0) * fade * on;
          for (int k = 0; k < 3; k++) { float q = a - float(k) * 0.85; if (q > 0.0) ring += exp(-pow((d - q * 0.26) * 20.0, 2.0)) * exp(-q * 0.62) * 0.8; }
        }
        // a lattice of lotus petals woven into the light, brightest near the blow
        float el = asin(clamp(p.y, 0.0, 1.0)), az = atan(p.x, p.z), row = el * 9.0, v = fract(row);
        float u = fract(az * 24.0 / 6.28318 + 0.5 * mod(floor(row), 2.0)) - 0.5, edge = abs(abs(u) - 0.5 * sqrt(max(0.0, 1.0 - v)));
        float web = (1.0 - smoothstep(0.0, 0.05, edge)) * (1.0 - smoothstep(1.0, 1.35, el));
        float a = uPower * mix(2.1, 1.35, uNight) * (0.06 + 0.3 * pow(vRim, 3.0) + 0.2 * web + 0.03 * sin(uTime * 0.8 + p.y * 9.0)) + glow * 0.34 + ring * (0.5 + 0.35 * web) + glow * web * 0.5;
        a *= smoothstep(0.0, 0.05, p.y);
        gl_FragColor = vec4(mix(vec3(1.0, 0.36, 0.02), vec3(1.0, 0.82, 0.42), clamp(glow * 0.8 + ring * 0.35, 0.0, 1.0)) * (1.0 + 0.5 * uNight + glow * 0.8), clamp(a, 0.0, 0.86));
        ${END}
      }`, { side: THREE.DoubleSide })), this.live, 6);
    dome.scale.copy(this.r); dome.position.copy(this.centre);

    // ---- the spirit: a boiling shadow (one large lobe and four trailing), ember eyes, two reaching claws
    const lobes = [[0, 0, 0, 1], [0.55, 0.35, -0.75, 0.66], [-0.6, 0.1, -0.85, 0.62], [0.1, -0.25, -1.45, 0.5], [-0.05, 0.4, -2.05, 0.34]].map(([x, y, z, s]) => {
      const g = new THREE.IcosahedronGeometry(1, o.low ? 9 : 14); g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) a.set([x, y, z, s], i * 4); g.setAttribute('aLobe', new THREE.BufferAttribute(a, 4)); return g;
    });
    this.mass = add(new THREE.Mesh(mergeGeometries(lobes), mat(/* glsl */`
      uniform float uTime; attribute vec4 aLobe; varying float vN, vFace; ${NOISE}
      void main() {
        vec3 p = normalize(position); float w = wob(p + aLobe.xyz * 2.0, uTime); vN = w;
        vec3 q = p * (1.0 + w * 0.24) * aLobe.w; vec3 c = aLobe.xyz; c.xy += vec2(sin(uTime * 1.3 + c.z * 2.0), cos(uTime * 1.1 + c.z * 2.4)) * 0.16 * -c.z;
        vec4 mv = modelViewMatrix * vec4(q + c, 1.0); vFace = abs(dot(normalize(normalMatrix * p), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv;
      }`, /* glsl */`
      uniform float uSeen, uNight, uPower; varying float vN, vFace;
      void main() {
        float a = smoothstep(0.1, 0.62, vFace + vN * 0.22);
        vec3 col = mix(vec3(0.004, 0.002, 0.008), vec3(0.05, 0.014, 0.09), smoothstep(0.15, 0.95, vN * 0.9 + 0.45 - vFace * 0.25)); // by night a dim violet edge keeps it readable
        col += vec3(0.07, 0.025, 0.13) * uNight * (1.0 - vFace) + vec3(0.5, 0.26, 0.06) * uPower * 0.05;
        gl_FragColor = vec4(col, a * 0.94 * uSeen);
        ${END}
      }`, { depthWrite: true })), this.spirit, 4) as THREE.Mesh;
    const parts: THREE.BufferGeometry[] = [], part = (g: THREE.BufferGeometry, ember: number) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); n.setAttribute('aEmber', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count).fill(ember), 1)); parts.push(n); };
    for (const s of [-1, 1]) {
      const eye = new THREE.SphereGeometry(0.15, 14, 10); eye.scale(1.45, 0.5, 0.5); eye.rotateZ(s * 0.42); eye.translate(s * 0.36, 0.26, 1.0); part(eye, 1);
      part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.7, -0.1, 0.2], [1.12, 0.05, 0.62], [1.0, 0.16, 1.05]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z))), 12, 0.13, 7), 0);
      for (let i = 0; i < 4; i++) { const f = (i - 1.5) * 0.2, y = 0.18 + (1.5 - Math.abs(i - 1.5)) * 0.14; const cv2 = new THREE.CatmullRomCurve3([[1.0 + f * 0.3, 0.16, 1.02], [1.0 + f * 1.3, y + 0.24, 1.2], [0.98 + f * 1.7, y + 0.1, 1.42]].map(([x, yy, z]) => new THREE.Vector3(s * x, yy, z))); const g = new THREE.TubeGeometry(cv2, 10, 0.07, 6); const p = g.attributes.position; for (let j = 0; j <= 10; j++) { const m = cv2.getPointAt(j / 10), k = 1 - (j / 10) * 0.92; for (let h = 0; h <= 6; h++) { const q = j * 7 + h; p.setXYZ(q, m.x + (p.getX(q) - m.x) * k, m.y + (p.getY(q) - m.y) * k, m.z + (p.getZ(q) - m.z) * k); } } part(g, 0); }
    }
    this.claws = add(new THREE.Mesh(mergeGeometries(parts), mat(/* glsl */`
      uniform float uTime; attribute float aEmber; varying float vE; void main() { vE = aEmber; vec3 p = position; p.y += (1.0 - aEmber) * sin(uTime * 2.2 + sign(p.x)) * 0.06 * p.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`, /* glsl */`
      uniform float uSeen; varying float vE; void main() { gl_FragColor = vec4(mix(vec3(0.05, 0.03, 0.08), vec3(1.0, 0.24, 0.04), vE), uSeen); ${END} }`, { depthWrite: true })), this.spirit, 5) as THREE.Mesh;
    this.live.add(this.spirit);

    // ---- pale sparks where the claws scrape, and a soft halo on each pillar
    const N = o.low ? 60 : 110, seed = new Float32Array(N * 3 * 4), hit = new Float32Array(N * 3);
    for (let i = 0; i < N * 3; i++) { hit[i] = Math.floor(i / N); for (let j = 0; j < 4; j++) { const q = Math.sin((i * 4 + j + 1) * 78.233) * 43758.5453; seed[i * 4 + j] = q - Math.floor(q); } }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 9), 3)); sg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4)); sg.setAttribute('aHit', new THREE.BufferAttribute(hit, 1));
    const DOT = /* glsl */`float d = length(gl_PointCoord - 0.5) * 2.0;`;
    add(new THREE.Points(sg, mat(/* glsl */`
      uniform float uAge[3], uScale; uniform vec3 uAt[3], uHit[3]; attribute vec4 aSeed; attribute float aHit; varying float vL;
      void main() {
        int h = int(aHit + 0.5); float age = h == 0 ? uAge[0] : h == 1 ? uAge[1] : uAge[2]; vec3 at = h == 0 ? uAt[0] : h == 1 ? uAt[1] : uAt[2], n = h == 0 ? uHit[0] : h == 1 ? uHit[1] : uHit[2];
        float born = aSeed.x * ${PRESS.toFixed(1)}, life = 0.9 + aSeed.y * 1.1, t = (age - born) / life; vL = t > 0.0 && t < 1.0 ? 1.0 - t : 0.0;
        vec3 side = normalize(cross(n, vec3(0.0, 1.0, 0.0))), up = cross(side, n); float a = aSeed.z * 6.2832, s = (2.0 + aSeed.w * 7.0) * life;
        vec3 p = at + side * (cos(a) * s * t + (aSeed.w - 0.5) * 9.0) + up * (sin(a) * s * t) - vec3(0.0, 5.0 * t * t, 0.0) - n * 0.6;
        vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = vL > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = uScale * (0.9 + aSeed.y * 1.3) * (0.4 + vL) / -mv.z;
      }`, /* glsl */`varying float vL; void main() { ${DOT} gl_FragColor = vec4(mix(vec3(1.0, 0.72, 0.3), vec3(1.0, 0.98, 0.9), vL) * 1.3, smoothstep(1.0, 0.1, d) * min(1.0, vL * 2.0)); ${END} }`)), this.live, 7);
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(tops, 3));
    this.halos = add(new THREE.Points(hg, mat(/* glsl */`uniform float uScale; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(420.0, uScale * 8.0 / -mv.z); }`,
      /* glsl */`uniform float uPower; void main() { ${DOT} gl_FragColor = vec4(1.0, 0.82, 0.42, pow(max(0.0, 1.0 - d), 2.0) * 0.6 * uPower); ${END} }`)), this.live, 7) as THREE.Points;
    this.live.visible = false; this.group.add(this.live);
  }

  /** The unit direction of a strike, seen from the centre of the dome. */
  private aim(angle: number, rise: number, facing: number, out: THREE.Vector3) { const a = facing + angle; return out.set(Math.sin(a) * Math.cos(rise), Math.sin(rise), Math.cos(a) * Math.cos(rise)); }

  /** t: seconds into the scene (outside 0–WARD_LENGTH = quiet). facing: the bearing the strikes come from. */
  update(t: number, facing: number, o: { night: number; calm: boolean; height: number; fov: number }) {
    const on = t >= 0 && t < WARD_LENGTH; this.live.visible = on;
    if (!on) { if (this.t >= 0) { this.runes.color.set(0x7a5a24); this.runes.opacity = 0.8; } this.t = -1; return null; }
    this.t = t; const s = wardState(t), u = this.u, power = s.power * (o.calm ? 0.6 : 1);
    u.uTime.value = o.calm ? t * 0.4 : t; u.uPower.value = power; u.uSeen.value = s.seen; u.uNight.value = o.night; u.uScale.value = o.height / (2 * Math.tan((o.fov * Math.PI) / 360));
    this.runes.color.set(0x7a5a24).lerp(new THREE.Color(3.2, 2.3, 1.0), Math.min(1, power * 1.2)); this.runes.opacity = 0.8 + 0.2 * power;
    const size = 12, flat = 1 - 0.62 * s.press, dir = this.aim(s.angle, s.rise, facing, this.dir);
    this.spirit.position.copy(dir).multiply(this.r).multiplyScalar(s.k).add(this.centre).addScaledVector(dir, size * flat * 1.12);
    this.spirit.lookAt(this.centre.x, 6, this.centre.z);
    this.mass.scale.set(size * (1 + 0.5 * s.press), size * (1 + 0.42 * s.press), size * flat); this.claws.scale.set(size * (1 + 0.25 * s.press), size, size * (0.55 + 0.45 * flat));
    s.ages.forEach((a, i) => { u.uAge.value[i] = a; if (a > -0.1 && a < PRESS) { u.uHit.value[i].copy(dir); u.uAt.value[i].copy(dir).multiply(this.r).add(this.centre); } else if (a >= PRESS && !u.uHit.value[i].lengthSq()) { this.aim(ANGLE[i] + 0.07, RISE, facing, u.uHit.value[i]); u.uAt.value[i].copy(u.uHit.value[i]).multiply(this.r).add(this.centre); } });
    return s;
  }
  /** where the spirit is now (for its sounds) */
  get at() { return this.spirit.position; }
}
