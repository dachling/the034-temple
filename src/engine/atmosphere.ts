import * as THREE from 'three';
import { M } from './architecture';
import type { Quality, Season } from './types';

// Task 8: the finishing touches of the day, each made cheap enough for a phone.
//  - fireflies near water, bamboo and gardens on warm-season nights: one Points draw, moved wholly on the GPU
//  - paper windows and door lattices that glow warmly after dark: the picture of the lattice is its own light map
// Moving cloud shade lives in the shared weather patch (weather.ts), so it adds no draw calls at all.

/** where fireflies gather: [x, z, radius, share] */
export type FireflyPlace = [x: number, z: number, r: number, share: number];

export class Atmosphere {
  readonly count: number;
  private m: THREE.ShaderMaterial;
  readonly flies: THREE.Points;
  /** 0..1, how brightly the fireflies show now */
  level = 0;

  constructor(places: FireflyPlace[], groundY: (x: number, z: number) => number, quality: Quality, private season: Exclude<Season, 'auto'>) {
    for (const m of [M.lattice, M.doors]) if (!m.emissiveMap) { m.emissiveMap = m.map; m.emissive = new THREE.Color(0xffa850); m.emissiveIntensity = 0; m.needsUpdate = true; }
    const n = (this.count = quality === 'low' ? 90 : quality === 'medium' ? 220 : 340);
    const total = places.reduce((s, p) => s + p[3], 0), pos = new Float32Array(n * 3), seed = new Float32Array(n * 2);
    let i = 0;
    places.forEach(([x, z, r, share], k) => {
      const end = k === places.length - 1 ? n : Math.min(n, i + Math.round((n * share) / total));
      for (; i < end; i++) {
        const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
        pos.set([px, groundY(px, pz) + 0.5 + Math.random() * 1.9, pz], i * 3); seed.set([Math.random(), Math.random()], i * 2);
      }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 2));
    this.m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uLevel: { value: 0 }, uPx: { value: 1 } },
      vertexShader: `attribute vec2 aSeed; uniform float uT, uLevel, uPx; varying float vL;
        void main() {
          float s = aSeed.x * 6.283, w = 0.25 + aSeed.y * 0.3;
          vec3 p = position + vec3(sin(uT * w + s) * 1.3 + sin(uT * w * 2.3 + s) * 0.4, sin(uT * w * 1.7 + s * 2.0) * 0.45, cos(uT * w * 0.9 + s) * 1.3);
          // each one glows for a moment, then rests in the dark
          vL = uLevel * smoothstep(0.35, 0.95, sin(uT * (0.7 + aSeed.y * 0.5) + s * 5.0) * 0.5 + 0.5);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uPx * 0.55 / -mv.z, 5.0, 40.0) * step(0.01, vL);
        }`,
      fragmentShader: `varying float vL;
        void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float core = smoothstep(0.34, 0.0, d), glow = pow(max(0.0, 1.0 - d), 2.2);
          gl_FragColor = vec4(mix(vec3(0.72, 0.95, 0.28), vec3(1.0, 1.0, 0.78), core), (core + glow * 0.55) * vL); }`,
    });
    this.flies = new THREE.Points(g, this.m); this.flies.frustumCulled = false; this.flies.visible = false; this.flies.name = 'fireflies'; this.flies.renderOrder = 2;
  }

  update(t: number, night: number, rain: number) {
    // paper windows warm up with the dusk, a little after the lanterns
    const lit = THREE.MathUtils.smoothstep(night, 0.35, 0.95);
    M.lattice.emissiveIntensity = lit * 0.6; M.doors.emissiveIntensity = lit * 0.5;
    this.level = this.season === 'winter' ? 0 : THREE.MathUtils.smoothstep(night, 0.55, 0.95) * (1 - Math.min(1, rain * 2)) * (this.season === 'summer' ? 1 : 0.8);
    this.flies.visible = this.level > 0.01;
    if (!this.flies.visible) return;
    this.m.uniforms.uT.value = t % 3600; this.m.uniforms.uLevel.value = this.level; this.m.uniforms.uPx.value = innerHeight * Math.min(devicePixelRatio, 2);
  }
}
