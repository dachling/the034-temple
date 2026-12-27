import * as THREE from 'three';
import type { Built } from './architecture';
import { heightAt } from './terrain';

// Many butterflies over the Field of Merit garden (owner, 2026-12-27, with two pictures): monarchs, blue morphos, swallowtails, pink,
// yellow, pale and rainbow ones. One instanced mesh; wings are painted and beaten by the material. They stay in every season, as 神農's guests.

interface Kind { a: number; b: number; c?: number; tail: number; size: number; /** 1: rainbow sheen */ glow?: number }
const KINDS: Kind[] = [{ a: 0xf28a1e, b: 0xf6b43a, tail: 0, size: 0.2 }, { a: 0x1e6ad8, b: 0x3ab4f0, tail: 0, size: 0.25 }, { a: 0xf6cf3a, b: 0xfbe88a, tail: 1, size: 0.21 }, { a: 0xe83a7a, b: 0xf9a83a, tail: 0.6, size: 0.18 }, { a: 0x9a4ad0, b: 0xe07ac8, tail: 0.4, size: 0.18 }, { a: 0xf2e4c0, b: 0xfbf7ea, tail: 1, size: 0.19 }, { a: 0x2aa88a, b: 0xb4e85a, tail: 0.7, size: 0.19 }, { a: 0xe8382a, b: 0xf6a03a, tail: 0, size: 0.17 }, { a: 0x5a3af0, b: 0xff5a7a, tail: 1, size: 0.31, glow: 1 }];
const { smoothstep } = THREE.MathUtils;

/** one butterfly lying flat: head towards +z, wings along x. uv.x: from root to rim, uv.y: round the wing; `wing`: 0 body, 1 fore, 2 hind */
function shape() {
  const pos: number[] = [], uv: number[] = [], wing: number[] = [], color: number[] = [], nor: number[] = [], ix: number[] = [], U = 5, W = 11, bump = (x: number, m: number, w: number) => Math.exp(-((x - m) ** 2) / (w * w));
  for (const e of [-1, 1]) for (const part of [1, 2]) { const base = pos.length / 3; for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) { const v = j / W, u = i / U, a = part === 1 ? 1.32 - v * 1.42 : 0.02 - v * 1.42, r = part === 1 ? 0.5 + 0.62 * bump(a, 0.72, 0.42) + 0.1 * bump(a, 0.05, 0.2) : 0.62 + 0.16 * bump(a, -0.55, 0.4) + 0.04 * Math.sin(v * 26); pos.push(e * (0.025 + Math.cos(a) * r * u), part === 1 ? 0.004 : 0, (part === 1 ? 0.06 : -0.02) + Math.sin(a) * r * u); uv.push(u, v); wing.push(part); const d = 1.05 - 0.75 * smoothstep(u, 0.7, 0.95); color.push(d, d, d); nor.push(0, 1, 0); }
    for (let j = 0; j < W; j++) for (let i = 0; i < U; i++) { const q = base + j * (U + 1) + i; ix.push(q, q + 1, q + U + 1, q + 1, q + U + 2, q + U + 1); } }
  const body = (g: THREE.BufferGeometry) => { const base = pos.length / 3, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); uv.push(0, 0); wing.push(0); color.push(0.16, 0.12, 0.1); } for (const q of g.index!.array) ix.push(base + q); };
  body(new THREE.SphereGeometry(1, 6, 5).scale(0.03, 0.03, 0.27).translate(0, 0, -0.02)); body(new THREE.SphereGeometry(0.036, 6, 4).translate(0, 0.005, 0.27)); for (const e of [-1, 1]) body(new THREE.BoxGeometry(0.007, 0.007, 0.26).rotateY(e * 0.42).translate(e * 0.06, 0.03, 0.4));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); g.setAttribute('wing', new THREE.Float32BufferAttribute(wing, 1)); g.setIndex(ix); return g;
}

export interface Flutter { id: number; at: THREE.Vector3; rot: THREE.Quaternion; scale: number; colour: THREE.Color; away: boolean }
export function butterflies(p: Record<string, any>): Built {
  const [ox, oz] = p.at as [number, number], hw = p.hw ?? 7, hd = p.hd ?? 6.5, rests = (p.rests ?? []) as [number, number, number, number][], N = p.n ?? (p.quality === 'low' ? 48 : 96), g = new THREE.Group(), y00 = heightAt(ox, oz); g.userData.lod = p.lod ?? 60;
  const geo = shape(), cA = new Float32Array(N * 3), cB = new Float32Array(N * 3), beat = new Float32Array(N * 4), c = new THREE.Color(), rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const kindOf = (i: number) => KINDS[i % 11 < 8 ? i % 11 : i % 11 === 8 ? 8 : (i * 3) % 8];
  const list: (Flutter & { seed: number[]; rest: number })[] = Array.from({ length: N }, (_, i) => { const k = kindOf(i), rest = i < rests.length ? i : -1; c.set(k.a).toArray(cA, i * 3); c.set(k.b).toArray(cB, i * 3); beat.set([rnd(i, 1) * 6.28, rest >= 0 ? 1.6 : 11 + rnd(i, 2) * 6, k.tail, k.glow ?? 0], i * 4); return { id: i, at: new THREE.Vector3(), rot: new THREE.Quaternion(), scale: k.size * (0.85 + rnd(i, 3) * 0.4), colour: new THREE.Color(k.a), away: false, rest, seed: Array.from({ length: 10 }, (_, q) => rnd(i, q + 4)) }; });
  geo.setAttribute('iA', new THREE.InstancedBufferAttribute(cA, 3)); geo.setAttribute('iB', new THREE.InstancedBufferAttribute(cB, 3)); geo.setAttribute('beat', new THREE.InstancedBufferAttribute(beat, 4));
  const time = { value: 0 }, mat = new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }); mat.onBeforeCompile = (sh) => { sh.uniforms.uT = time;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float wing; attribute vec3 iA; attribute vec3 iB; attribute vec4 beat; uniform float uT; varying vec3 vA; varying vec3 vB; varying vec4 vW;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vA = iA; vB = iB; vW = vec4(uv, wing, beat.w);
      if (wing > 0.5) { if (wing > 1.5) { float tl = beat.z * smoothstep(0.75, 1.0, uv.x) * exp(-pow((uv.y - 0.72) / 0.07, 2.0)); transformed.z -= 0.34 * tl; transformed.x += sign(position.x) * 0.05 * tl; } float f = 0.42 + 0.82 * sin(uT * beat.y + beat.x) - (wing > 1.5 ? 0.08 : 0.0); float ax = abs(transformed.x); transformed.x = sign(transformed.x) * ax * cos(f); transformed.y += ax * sin(f); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vA; varying vec3 vB; varying vec4 vW;').replace('#include <color_fragment>', `#include <color_fragment>
      { float u = vW.x, v = vW.y; vec3 k = mix(vB, vA, smoothstep(0.15, 0.85, u)); if (vW.w > 0.5) k = 0.55 + 0.45 * cos(6.2831 * (u * 0.55 + v * 0.7 + (vW.z > 1.5 ? 0.45 : 0.0)) + vec3(0.0, 2.1, 4.2));
        float vein = smoothstep(0.10, 0.03, abs(fract(v * 6.0) - 0.5)) * smoothstep(0.2, 0.5, u) * 0.75, rim = smoothstep(0.76, 0.84, u + 0.03 * sin(v * 38.0)); k = mix(k, vec3(0.035, 0.025, 0.03), max(vein, rim));
        float dots = smoothstep(0.34, 0.2, length(vec2((u - 0.92) * 9.0, fract(v * 9.0) - 0.5))); k = mix(k, vec3(1.0, 0.97, 0.9), dots); if (vW.z < 0.5) k = vec3(0.06, 0.045, 0.04); diffuseColor.rgb = k; }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n      totalEmissiveRadiance += diffuseColor.rgb * 0.3;'); }; mat.customProgramCacheKey = () => 'butterflies';
  const mesh = new THREE.InstancedMesh(geo, mat, N); mesh.frustumCulled = false; mesh.name = 'butterflies'; g.add(mesh);
  const calmQ = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false }, m = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), a = new THREE.Vector3(), b = new THREE.Vector3(), size = new THREE.Vector3();
  const ground = (x: number, z: number) => heightAt(ox + x, oz + z) - y00;
  /** each wanders over its own patch of the garden, now low among the flowers, now high */
  const path = (s: number[], t: number, o: THREE.Vector3) => { const w = 0.16 + s[0] * 0.16, q = s[1] * 40, x = (s[2] * 2 - 1) * hw + 2.1 * Math.sin(t * w * 1.7 + q) + 0.7 * Math.sin(t * w * 5.1 + q * 2), z = (s[3] * 2 - 1) * hd + 1.9 * Math.cos(t * w * 1.4 + q * 1.3) + 0.7 * Math.sin(t * w * 4.3 + q); return o.set(x, ground(x, z) + 0.75 + s[4] * s[4] * 2.7 + 0.35 * Math.sin(t * w * 3.1 + q) + 0.09 * Math.sin(t * 6 + q), z); };
  let clock = 0, last = -1; const place = () => { list.forEach((f, i) => { if (f.rest >= 0) { const [x, y, z, yaw] = rests[f.rest]; f.at.set(x, y + ground(x, z), z); f.rot.setFromEuler(e.set(-0.35, yaw, 0)); } else { path(f.seed, clock, a); path(f.seed, clock + 0.12, b); const dx = b.x - a.x, dz = b.z - a.z; f.at.copy(a); f.rot.setFromEuler(e.set(-0.25 - THREE.MathUtils.clamp((b.y - a.y) * 2, -0.5, 0.5), Math.atan2(dx, dz), 0.2 * Math.sin(clock * 2 + i))); } size.setScalar(f.away ? 0.0001 : f.scale); mesh.setMatrixAt(i, m.compose(f.at, f.rot, size)); }); mesh.instanceMatrix.needsUpdate = true; };
  place();
  return { group: g, colliders: [], update: (t) => { if (!g.visible) return; const d = last < 0 ? 0 : Math.min(0.1, Math.max(0, t - last)) * (calmQ.matches ? 0.35 : 1); last = t; clock += d; time.value = clock; place(); }, api: { list: () => list, geometry: () => geo, origin: () => g.position } };
}
