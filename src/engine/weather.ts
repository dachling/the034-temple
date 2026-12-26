import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { heightAt } from './terrain';
import { Tex } from './textures';
import type { Quality, Season, StructureDef, Weather } from './types';

// Weather and season effects. The world owns one WeatherFx; every weather change eases in and out
// over a few seconds of real time (not frame time), so a slow phone sees the same fade as a fast PC.

type Sky = Exclude<Weather, 'auto'>;
type Sn = Exclude<Season, 'auto'>;

/** Blend levels, each 0..1. `wet` (puddle darkening) and `cover` (settled snow) change slowly. */
export interface WxLevels { rain: number; snow: number; mist: number; overcast: number; wind: number; wet: number; cover: number }

const TARGETS: Record<Sky, Omit<WxLevels, 'wet' | 'cover'>> = {
  clear: { rain: 0, snow: 0, mist: 0, overcast: 0, wind: 0.25 },
  cloudy: { rain: 0, snow: 0, mist: 0, overcast: 0.3, wind: 0.5 },
  mist: { rain: 0, snow: 0, mist: 1, overcast: 0.3, wind: 0.2 },
  rain: { rain: 1, snow: 0, mist: 0.15, overcast: 0.55, wind: 0.8 },
  snow: { rain: 0, snow: 1, mist: 0.15, overcast: 0.35, wind: 0.3 },
};
/** Seconds for a full fade of the falling/sky parts. */
export const FADE_S = 5;
const WET_IN_S = 15, WET_OUT_S = 30, COVER_IN_S = 25, COVER_OUT_S = 40;

/** Shared shader inputs for snow on roofs and wet ground (one value drives every patched material). */
export const WX_UNIFORMS = { uSnow: { value: 0 }, uWet: { value: 0 }, uShade: { value: 0 }, uDrift: { value: new THREE.Vector2() } };

/**
 * Teach a standard material about weather, at no draw-call cost: upward-facing surfaces whiten with
 * settled snow (when `snow`), and everything darkens and turns glossy when wet.
 */
export function weatherPatch(mat: THREE.Material, snow: boolean) {
  if (mat.userData.wx) return;
  mat.userData.wx = true;
  const prev = mat.onBeforeCompile.bind(mat);
  const prevKey = mat.customProgramCacheKey.bind(mat);
  mat.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    sh.uniforms.uSnow = WX_UNIFORMS.uSnow; sh.uniforms.uWet = WX_UNIFORMS.uWet; sh.uniforms.uShade = WX_UNIFORMS.uShade; sh.uniforms.uDrift = WX_UNIFORMS.uDrift;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uSnow;\nuniform float uWet;\nuniform float uShade;\nuniform vec2 uDrift;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float wxS = 0.0;
      ${snow ? `float wxUp = (vec4(normal, 0.0) * viewMatrix).y; // view space -> world "up"
      wxS = uSnow * smoothstep(0.3, 0.62, wxUp);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.98), wxS);
      roughnessFactor = mix(roughnessFactor, 0.85, wxS);` : ''}
      diffuseColor.rgb *= 1.0 - 0.36 * uWet * (1.0 - wxS);
      roughnessFactor = mix(roughnessFactor, 0.3, uWet * (1.0 - wxS));
      if (uShade > 0.0) { // soft cloud shade drifting over the ground (three slow waves, no texture)
        vec2 wxP = (cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz).xz * 0.021 + uDrift;
        float wxC = sin(wxP.x + 1.7 * sin(wxP.y * 0.8)) + sin(wxP.y * 1.3 + 1.3 * sin(wxP.x * 0.7 + 2.0)) + 0.5 * sin((wxP.x + wxP.y) * 2.3);
        diffuseColor.rgb *= 1.0 - uShade * smoothstep(0.35, 1.5, wxC);
      }`);
  };
  mat.customProgramCacheKey = () => prevKey() + (snow ? '|wxS' : '|wx');
  mat.needsUpdate = true;
}

const step = (cur: number, target: number, dt: number, upS: number, downS = upS) =>
  cur < target ? Math.min(target, cur + dt / upS) : Math.max(target, cur - dt / downS);

export class WeatherFx {
  cur: WxLevels = { rain: 0, snow: 0, mist: 0, overcast: 0, wind: 0.25, wet: 0, cover: 0 };
  target: WxLevels = { ...this.cur };
  /** morning mist (0..1), set from the time of day */
  dawn = 0;
  /** fog colour, so mist banks match the light */
  tint = new THREE.Color(0xdfe6ea);
  private rainLines: THREE.LineSegments;
  private snowPts: THREE.Points;
  private banks: THREE.Sprite[] = [];
  private nRain: number;
  private nSnow: number;
  private last = performance.now();

  constructor(scene: THREE.Scene, quality: Quality, public season: Sn) {
    this.nRain = quality === 'low' ? 1000 : quality === 'medium' ? 2500 : 4000;
    this.nSnow = quality === 'low' ? 1200 : quality === 'medium' ? 3000 : 5000;
    // rain as short slanted streaks (2 vertices each) rather than dots: reads as rain even when still
    const rp = new Float32Array(this.nRain * 6);
    for (let i = 0; i < this.nRain; i++) this.dropRain(rp, i, 0, 0, Math.random() * 40 - 10);
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    this.rainLines = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xcbdbe8, transparent: true, opacity: 0, depthWrite: false }));
    const sp = new Float32Array(this.nSnow * 3);
    for (let i = 0; i < this.nSnow; i++) sp.set([(Math.random() - 0.5) * 80, Math.random() * 40 - 10, (Math.random() - 0.5) * 80], i * 3);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.snowPts = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.2, map: Tex.soft(), transparent: true, opacity: 0, depthWrite: false }));
    for (const o of [this.rainLines, this.snowPts]) { o.frustumCulled = false; o.visible = false; scene.add(o); }
    // low mist banks drifting at ground level (only drawn while there is mist)
    const nb = quality === 'low' ? 6 : 10;
    for (let i = 0; i < nb; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.sky(), transparent: true, opacity: 0, depthWrite: false, fog: false }));
      const a = (i / nb) * Math.PI * 2, r = 14 + (i % 3) * 12;
      s.position.set(Math.cos(a) * r, 1.6, Math.sin(a) * r);
      s.scale.set(34 + (i % 4) * 6, 6 + (i % 3) * 1.5, 1);
      s.userData.k = 0.7 + ((i * 37) % 10) / 30;
      s.visible = false; this.banks.push(s); scene.add(s);
    }
  }

  private dropRain(a: Float32Array, i: number, cx: number, cz: number, y: number) {
    const x = cx + (Math.random() - 0.5) * 80, z = cz + (Math.random() - 0.5) * 80, len = 0.45 + Math.random() * 0.35;
    a.set([x, y, z, x + 0.12 * this.cur.wind, y + len, z], i * 6);
  }

  set(w: Sky, instant = false) {
    Object.assign(this.target, TARGETS[w]);
    this.target.wet = w === 'rain' ? 1 : 0;
    // settled snow: always in winter, slowly with a snowfall in other seasons
    this.target.cover = this.season === 'winter' ? 1 : w === 'snow' ? 0.85 : 0;
    if (instant) Object.assign(this.cur, this.target);
    this.last = performance.now();
    this.applyUniforms();
  }

  /** True once every fade has reached its target. */
  settled() { return (Object.keys(this.cur) as (keyof WxLevels)[]).every((k) => Math.abs(this.cur[k] - this.target[k]) < 0.005); }
  /** Effective ground mist: weather mist or morning mist, whichever is stronger. */
  get mistLevel() { return Math.max(this.cur.mist, this.dawn * (1 - this.cur.rain) * 0.7); }

  private applyUniforms() { WX_UNIFORMS.uSnow.value = this.cur.cover; WX_UNIFORMS.uWet.value = this.cur.wet; }

  /** Advance fades and particles. Returns true while the sky/fog blend is still moving. */
  update(t: number, cam: THREE.Vector3): boolean {
    const now = performance.now();
    // fades follow the clock even below 1 fps (a 1 s cap made very slow devices fade at half speed);
    // the cap only stops a jump after a long pause such as a background tab
    const rdt = Math.min(10, (now - this.last) / 1000); this.last = now;
    const c = this.cur, g = this.target;
    const before = c.overcast + c.mist + c.rain + c.snow;
    for (const k of ['rain', 'snow', 'mist', 'overcast', 'wind'] as const) c[k] = step(c[k], g[k], rdt, FADE_S);
    c.wet = step(c.wet, g.wet, rdt, WET_IN_S, WET_OUT_S);
    c.cover = step(c.cover, g.cover, rdt, COVER_IN_S, COVER_OUT_S);
    this.applyUniforms();
    const dt = Math.min(0.1, rdt);
    // rain: fade by opacity and by how many streaks are drawn, so it thins out naturally
    this.rainLines.visible = c.rain > 0.01;
    if (this.rainLines.visible) {
      (this.rainLines.material as THREE.LineBasicMaterial).opacity = 0.7 * Math.min(1, c.rain * 1.5);
      const n = Math.ceil(this.nRain * c.rain);
      this.rainLines.geometry.setDrawRange(0, n * 2);
      const p = this.rainLines.geometry.attributes.position as THREE.BufferAttribute, a = p.array as Float32Array;
      const fall = dt * 22, drift = dt * 3 * c.wind;
      for (let i = 0; i < n; i++) {
        const o = i * 6;
        a[o + 1] -= fall; a[o + 4] -= fall; a[o] += drift; a[o + 3] += drift;
        if (a[o + 1] < cam.y - 10) this.dropRain(a, i, cam.x, cam.z, cam.y + 20 + Math.random() * 12);
      }
      p.needsUpdate = true;
    }
    this.snowPts.visible = c.snow > 0.01;
    if (this.snowPts.visible) {
      (this.snowPts.material as THREE.PointsMaterial).opacity = 0.95 * Math.min(1, c.snow * 1.5);
      const n = Math.ceil(this.nSnow * c.snow);
      this.snowPts.geometry.setDrawRange(0, n);
      const p = this.snowPts.geometry.attributes.position as THREE.BufferAttribute, a = p.array as Float32Array;
      for (let i = 0; i < n; i++) {
        a[i * 3 + 1] -= dt * 1.6; a[i * 3] += Math.sin(t + i) * dt * 0.5 + dt * c.wind; a[i * 3 + 2] += Math.cos(t * 0.6 + i) * dt * 0.3;
        if (a[i * 3 + 1] < cam.y - 10) { a[i * 3] = cam.x + (Math.random() - 0.5) * 80; a[i * 3 + 2] = cam.z + (Math.random() - 0.5) * 80; a[i * 3 + 1] = cam.y + 20 + Math.random() * 10; }
      }
      p.needsUpdate = true;
    }
    const mist = this.mistLevel;
    for (const s of this.banks) {
      s.visible = mist > 0.02;
      if (!s.visible) continue;
      s.position.x += dt * (0.4 + c.wind);
      let dx = s.position.x - cam.x, dz = s.position.z - cam.z, d = Math.hypot(dx, dz);
      // keep the banks around the visitor: wrap any that drift too far to the other side
      if (d > 55) { s.position.x = cam.x - dx * 0.6; s.position.z = cam.z - dz * 0.6; dx *= -0.6; dz *= -0.6; d *= 0.6; }
      s.position.y = heightAt(s.position.x, s.position.z) + 1.4;
      const m = s.material as THREE.SpriteMaterial;
      // a bank right on top of the camera would fill the screen with a hard-edged sheet: fade it out up close
      m.opacity = mist * 0.42 * s.userData.k * THREE.MathUtils.smoothstep(d, 10, 22); m.color.copy(this.tint);
    }
    return Math.abs(c.overcast + c.mist + c.rain + c.snow - before) > 1e-4;
  }
}

/** Falling leaf/petal colours per season: a mix of shades so autumn reads as red and gold. */
export function leafPalette(season: Sn): number[] {
  return {
    spring: [0xffc0d4, 0xffd6e4, 0xf7a4c2, 0xfff0f4, 0xffb0c8],
    summer: [0x8bbf5a, 0x6fae48, 0xa4d070],
    autumn: [0xd8692e, 0xc43c1e, 0xe8a63a, 0xf2c24a, 0xa8522a, 0xe0782a],
    winter: [0xffffff, 0xf2f6fa],
  }[season];
}

/** Summer lotus bloom: extra large flowers and pads across each pond (2 draw calls). */
export function buildLotusBloom(structures: StructureDef[], quality: Quality): THREE.Group | null {
  const ponds = structures.filter((d) => d.type === 'pond');
  if (!ponds.length) return null;
  const per = quality === 'low' ? 8 : quality === 'medium' ? 20 : 32;
  const g = new THREE.Group(); g.name = 'lotusBloom';
  // one flower = 10 petals in two rings + a gold seed head, merged so each bloom is one instance
  const parts: THREE.BufferGeometry[] = [];
  for (let ring = 0; ring < 2; ring++) for (let k = 0; k < 5; k++) {
    const p = new THREE.SphereGeometry(0.2, 6, 4); p.scale(0.55, 1.25, 0.32); p.translate(0, 0.22, 0);
    p.rotateX(ring ? 0.35 : 0.75); p.rotateY((k / 5) * Math.PI * 2 + ring * 0.6);
    p.deleteAttribute('uv');
    parts.push(p.index ? p.toNonIndexed() : p);
  }
  const seed = new THREE.CylinderGeometry(0.09, 0.06, 0.08, 8); seed.translate(0, 0.16, 0); seed.deleteAttribute('uv');
  const flowerGeo = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!;
  // seed head is coloured through instance colour too; tint it gold by vertex colour
  const sNon = seed.toNonIndexed();
  const fc = new Float32Array(flowerGeo.attributes.position.count * 3).fill(1);
  const sc = new Float32Array(sNon.attributes.position.count * 3);
  for (let i = 0; i < sNon.attributes.position.count; i++) sc.set([1.6, 1.25, 0.35], i * 3);
  flowerGeo.setAttribute('color', new THREE.BufferAttribute(fc, 3)); sNon.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const geo = mergeGeometries([flowerGeo, sNon])!;
  const flowers = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x3a1020, emissiveIntensity: 0.35 }), per * ponds.length);
  const pad = new THREE.CircleGeometry(0.7, 10, 0.3, Math.PI * 2 - 0.3); pad.rotateX(-Math.PI / 2);
  const pads = new THREE.InstancedMesh(pad, new THREE.MeshStandardMaterial({ color: 0x4f8a3a, roughness: 0.7, side: THREE.DoubleSide }), per * 2 * ponds.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
  const up = new THREE.Vector3(0, 1, 0);
  let fi = 0, pi = 0;
  for (const d of ponds) {
    const r = (d.params?.r as number) ?? 12, rot = d.rot ?? 0;
    const at = (rr: number, a: number) => v.set(d.pos[0] + Math.cos(a + rot) * rr, -0.22, d.pos[1] + Math.sin(a + rot) * rr);
    for (let i = 0; i < per; i++) {
      // golden-angle spiral spreads blooms evenly without clumping
      const a = i * 2.39996, rr = r * (0.25 + 0.65 * Math.sqrt((i + 0.5) / per));
      at(rr, a); v.y = -0.18;
      q.setFromAxisAngle(up, a * 3); const k = 1.1 + ((i * 7) % 5) * 0.12; s.set(k, k, k);
      flowers.setMatrixAt(fi, m4.compose(v, q, s));
      flowers.setColorAt(fi++, col.set([0xf7a8c4, 0xffd0de, 0xfff2f6, 0xf28fb2][i % 4]));
      for (let j = 0; j < 2; j++) {
        at(rr + 0.6 + j * 0.5, a + (j ? 0.35 : -0.3)); v.y = -0.21;
        q.setFromAxisAngle(up, i + j * 2); const ps = 0.8 + ((i + j) % 4) * 0.18; s.set(ps, 1, ps);
        pads.setMatrixAt(pi++, m4.compose(v, q, s));
      }
    }
  }
  flowers.castShadow = true;
  g.add(pads, flowers);
  return g;
}
