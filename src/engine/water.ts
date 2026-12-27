import * as THREE from 'three';
import { M } from './architecture';
import { WORLD_POS_VERT } from './polish';
import type { Quality } from './types';

// Phase 2 polish: living water. The Lotus Pond, the waterfall pool and the lotus pools share a small shader
// patch (no extra meshes or draw calls): a few travelling sine swells bend the surface normal, so the sun glints
// and the sky's colour shows at grazing angles (a cheap Fresnel "reflection"), and up to eight expanding rings
// mark where food lands or a koi rises. All in world space, so every pool shares one program.

const MAX_RIPPLES = 8;
/** One full period of every swell (their temporal frequencies are whole numbers), so the clock wraps seamlessly. */
const WRAP = Math.PI * 2 * 50;

/** Opaque water for the stone lotus pools (one shared material instead of one per pool). */
export const POOL_WATER = new THREE.MeshStandardMaterial({ color: 0x3f8a96, roughness: 0.08, metalness: 0.2 });

/** Clear water over the Lotus Pond's stones, so that the koi and the reflections show. */
export const POND_WATER = new THREE.MeshStandardMaterial({ color: 0x1d4a55, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.3 });

export interface WaterBody { x: number; z: number; r: number; y: number; fall?: boolean }

const U = {
  uWTime: { value: 0 },
  uWCalm: { value: 1 },
  uWSky: { value: new THREE.Color(0xcfd9e0) },
  uRip: { value: Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -100, 0)) },
};

function patch(mat: THREE.Material, low: boolean) {
  if (mat.userData.water) return;
  mat.userData.water = true;
  const prev = mat.onBeforeCompile.bind(mat), prevKey = mat.customProgramCacheKey.bind(mat);
  mat.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', WORLD_POS_VERT.common).replace('#include <project_vertex>', WORLD_POS_VERT.project);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
      varying vec3 vPolW;
      uniform float uWTime; uniform float uWCalm; uniform vec3 uWSky; uniform vec4 uRip[${MAX_RIPPLES}];
      vec2 wSwell(vec2 p, vec2 d, float k, float w, float a) { return d * (a * cos(dot(p, d) * k + uWTime * w)); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec2 wp = vPolW.xz;
        vec2 g = wSwell(wp, vec2(0.8, 0.6), 1.7, 1.0, 0.09) + wSwell(wp, vec2(-0.53, 0.85), 2.9, 2.0, 0.06);
        ${low ? '' : `g += wSwell(wp, vec2(0.95, -0.31), 5.3, 3.0, 0.04) + wSwell(wp, vec2(-0.2, -0.98), 8.7, 4.0, 0.028);`}
        float ring = 0.0;
        for (int i = 0; i < ${MAX_RIPPLES}; i++) {
          vec4 rp = uRip[i];
          float age = uWTime - rp.z;
          if (age < 0.0 || age > 6.0 || rp.w <= 0.0) continue;
          vec2 d = wp - rp.xy; float dist = length(d) + 1e-4;
          float w = dist - age * 0.8;
          float env = exp(-w * w * 2.0) * exp(-age * 0.5) * rp.w * smoothstep(0.0, 0.3, dist);
          float c = cos(w * 11.0);
          g += (d / dist) * (c * env * 0.45);
          ring += max(0.0, c) * env;
        }
        g *= uWCalm;
        vec3 wN = normalize(vec3(-g.x, 1.0, -g.y));
        normal = normalize((viewMatrix * vec4(wN, 0.0)).xyz);
        // sky reflection: the reflected ray's height picks between the horizon haze (fog colour) and a deeper zenith,
        // so every swell and ring shows as light and dark bands, as real water mirrors the sky
        vec3 wV = normalize(vViewPosition);
        vec3 wR = (vec4(reflect(-wV, normal), 0.0) * viewMatrix).xyz;
        vec3 wSkyC = mix(uWSky, uWSky * vec3(0.4, 0.58, 0.9), smoothstep(0.0, 0.6, wR.y));
        float fres = 0.04 + 0.96 * pow(1.0 - clamp(dot(normal, wV), 0.0, 1.0), 5.0);
        float wRefl = clamp(0.12 + fres, 0.0, 0.8);
        diffuseColor.rgb *= 1.0 - wRefl * 0.5;
        totalEmissiveRadiance += wSkyC * wRefl * 0.55 + ring * 0.12 * uWCalm * uWSky;
        diffuseColor.a = mix(diffuseColor.a, 1.0, fres * 0.6);
      }`);
  };
  mat.customProgramCacheKey = () => prevKey() + (low ? '|waterL' : '|water');
  mat.needsUpdate = true;
}

/**
 * The water controller: patches the water materials, finds the bodies of water once the world is built,
 * keeps the clock, and lets koi rise now and then (and the waterfall churn its pool) near the viewer.
 */
export class Water {
  bodies: WaterBody[] = [];
  /** for checks: ripples started (by food, koi rising and the fall) and shader time */
  stats = { ripples: 0, fed: 0, rises: 0, time: 0, calm: 1, low: false };
  private next = 0;
  private clock = 0;
  private riseIn = 3;
  private churnIn = 0;

  constructor(quality: Quality) {
    this.stats.low = quality === 'low';
    for (const m of [M.water, POOL_WATER, POND_WATER]) patch(m, this.stats.low);
  }

  /** Find every water surface in the built scene (pond, waterfall pool, lotus pools) and hook food ripples onto the pond. */
  attach(scene: THREE.Scene, apis: Record<string, Record<string, (...a: any[]) => unknown> | undefined>, fallAt?: [number, number]) {
    const box = new THREE.Box3(), c = new THREE.Vector3(), s = new THREE.Vector3();
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (m.material !== M.water && m.material !== POOL_WATER && m.material !== POND_WATER)) return;
      if (m.material === POOL_WATER && m.parent?.name === 'static') {
        // the lotus pools were merged into one mesh: split it back into its separate rectangles by position
        this.bodies.push(...poolsOf(m.geometry));
        return;
      }
      box.setFromObject(m); box.getCenter(c); box.getSize(s);
      this.bodies.push({ x: c.x, z: c.z, y: c.y, r: Math.max(s.x, s.z) / 2, fall: !!fallAt && Math.hypot(c.x - fallAt[0], c.z - fallAt[1]) < 8 });
    });
    const pond = apis.pond;
    if (pond?.feed) {
      const feed = pond.feed;
      pond.feed = (x: number, z: number) => { const r = feed(x, z); this.stats.fed++; this.ripple(x, z, 1); return r; };
    }
  }

  /** Start a ring of ripples at x, z (amp 1 = food landing; koi rising are smaller). */
  ripple(x: number, z: number, amp = 1) {
    U.uRip.value[this.next].set(x, z, this.clock, amp);
    this.next = (this.next + 1) % MAX_RIPPLES;
    this.stats.ripples++;
  }

  update(dt: number, cam: THREE.Vector3, sky: THREE.Color, reduced: boolean) {
    // reduced motion: gentler, slower water
    const calm = reduced ? 0.4 : 1;
    this.clock += dt * (reduced ? 0.5 : 1);
    if (this.clock > WRAP) { this.clock -= WRAP; for (const v of U.uRip.value) v.z -= WRAP; }
    U.uWTime.value = this.clock; U.uWCalm.value = calm; U.uWSky.value.copy(sky);
    this.stats.time = this.clock; this.stats.calm = calm;
    // a koi rises somewhere in a pool near the viewer every few seconds; the waterfall keeps its pool stirred
    this.riseIn -= dt; this.churnIn -= dt;
    const near = this.bodies.filter((b) => Math.hypot(b.x - cam.x, b.z - cam.z) < b.r + 45);
    if (this.riseIn <= 0) {
      this.riseIn = 2.5 + Math.random() * 4;
      const still = near.filter((b) => !b.fall && b.r > 1.5);
      const b = still[Math.floor(Math.random() * still.length)];
      if (b) { const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * b.r * 0.7; this.ripple(b.x + Math.cos(a) * rr, b.z + Math.sin(a) * rr, 0.35); this.stats.rises++; }
    }
    if (this.churnIn <= 0) {
      this.churnIn = reduced ? 2.2 : 1.1;
      const f = near.find((b) => b.fall);
      if (f) this.ripple(f.x + (Math.random() - 0.5) * 2.5, f.z + (Math.random() - 0.5) * 2.5, 0.45);
    }
  }
}

/** Separate the merged lotus-pool rectangles (each a two-triangle plane) into bodies by clustering their vertices (pools stand far further apart than their own size). */
function poolsOf(g: THREE.BufferGeometry): WaterBody[] {
  const p = g.attributes.position, out: { x0: number; x1: number; z0: number; z1: number; y: number }[] = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let c = out.find((o) => x > o.x0 - 9 && x < o.x1 + 9 && z > o.z0 - 9 && z < o.z1 + 9);
    if (!c) { c = { x0: x, x1: x, z0: z, z1: z, y }; out.push(c); }
    c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.z0 = Math.min(c.z0, z); c.z1 = Math.max(c.z1, z);
  }
  return out.map((o) => ({ x: (o.x0 + o.x1) / 2, z: (o.z0 + o.z1) / 2, y: o.y, r: Math.min(o.x1 - o.x0, o.z1 - o.z0) / 2 }));
}
