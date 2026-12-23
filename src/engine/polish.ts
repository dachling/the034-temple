import * as THREE from 'three';
import { M } from './architecture';
import type { Quality } from './types';

// Phase 2 polish: richer surfaces without new meshes, textures to download, or draw calls.
// Every shared material keeps its identity (so the static merge still batches by material); only its shader
// gains a little procedural detail: one fetch of a small generated noise texture in world space, used for
// colour variation and ageing, roughness variation, and (medium/high quality) a derivative bump. Roofs also get
// per-pixel tile rolls and laps, faded out where they would shimmer.

/** A 128² tileable noise texture made at load: R fine grain, G medium mottling, B large blotches, A vertical streaks. */
let noiseTex: THREE.DataTexture | null = null;
export function polishNoise() {
  if (noiseTex) return noiseTex;
  const N = 128, data = new Uint8Array(N * N * 4);
  let s = 1234567;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  // periodic value-noise lattices (px cells across, py cells down) so the texture tiles seamlessly
  const lattice = (px: number, py: number) => { const g = new Float32Array(px * py); for (let i = 0; i < g.length; i++) g[i] = rnd(); return { px, py, g }; };
  const sample = (L: ReturnType<typeof lattice>, u: number, v: number) => {
    const x = u * L.px, y = v * L.py, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const at = (i: number, j: number) => L.g[((j % L.py + L.py) % L.py) * L.px + ((i % L.px + L.px) % L.px)];
    const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  const oct = [[lattice(32, 32), 0.5], [lattice(64, 64), 0.3], [lattice(16, 16), 0.2]] as const;
  const med = [[lattice(8, 8), 0.6], [lattice(16, 16), 0.4]] as const;
  const big = [[lattice(4, 4), 0.65], [lattice(8, 8), 0.35]] as const;
  const str = [[lattice(48, 3), 0.6], [lattice(96, 6), 0.4]] as const;
  const fbm = (ls: readonly (readonly [ReturnType<typeof lattice>, number])[], u: number, v: number) => ls.reduce((acc, [L, w]) => acc + sample(L, u, v) * w, 0);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = (y * N + x) * 4;
    data[i] = fbm(oct, u, v) * 255; data[i + 1] = fbm(med, u, v) * 255; data[i + 2] = fbm(big, u, v) * 255; data[i + 3] = fbm(str, u, v) * 255;
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** Vertex code shared with the water shader: a world-space position varying (instancing aware). */
export const WORLD_POS_VERT = {
  common: '#include <common>\nvarying vec3 vPolW;',
  project: `#include <project_vertex>
  { vec4 polWp = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      polWp = instanceMatrix * polWp;
    #endif
    vPolW = (modelMatrix * polWp).xyz; }`,
};

type Kind = 'roof' | 'roofGold' | 'lacquer' | 'gilt' | 'stone' | 'wood' | 'plaster';

// pn = noise sample (r fine, g medium, b blotch, a streak); polN = world normal. Each recipe sets ph (bump height).
const RECIPES: Record<Kind, { scale: number; code: string }> = {
  roof: { scale: 0.11, code: `
    ${'' /* tile rolls run down the slope: across-slope coordinate along the building's own axis (halls are axis-aligned) */}
    vec3 polT = abs(polN.x) > abs(polN.z) ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
    float polS = dot(vPolW, polT) / 0.45;
    float polK = (1.0 - smoothstep(0.22, 0.55, fwidth(polS))) * smoothstep(0.03, 0.12, 1.0 - abs(polN.y));
    float polRoll = pow(0.5 + 0.5 * cos(6.2832 * polS), 3.0);
    float polLap = smoothstep(0.0, 0.14, fract(vPolW.y / 0.17));
    diffuseColor.rgb *= mix(1.0, (0.74 + 0.4 * polRoll) * (0.88 + 0.12 * polLap), polK);
    diffuseColor.rgb *= 0.86 + 0.28 * pn.b;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.9, 1.04, 0.86), smoothstep(0.55, 0.8, pn.g) * 0.7);
    roughnessFactor = clamp(roughnessFactor + (pn.r - 0.5) * 0.3 - polRoll * polK * 0.15, 0.05, 1.0);
    ph = (polRoll * 0.05 + polLap * 0.012) * polK + pn.r * 0.004;` },
  roofGold: { scale: 0.11, code: `
    vec3 polT = abs(polN.x) > abs(polN.z) ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
    float polS = dot(vPolW, polT) / 0.45;
    float polK = (1.0 - smoothstep(0.22, 0.55, fwidth(polS))) * smoothstep(0.03, 0.12, 1.0 - abs(polN.y));
    float polRoll = pow(0.5 + 0.5 * cos(6.2832 * polS), 3.0);
    float polLap = smoothstep(0.0, 0.14, fract(vPolW.y / 0.17));
    diffuseColor.rgb *= mix(1.0, (0.84 + 0.24 * polRoll) * (0.92 + 0.08 * polLap), polK);
    diffuseColor.rgb *= 0.92 + 0.16 * pn.b;
    roughnessFactor = clamp(roughnessFactor - 0.15 + (pn.r - 0.5) * 0.25 - polRoll * polK * 0.15, 0.05, 1.0);
    ph = (polRoll * 0.05 + polLap * 0.012) * polK;` },
  lacquer: { scale: 0.35, code: `
    diffuseColor.rgb *= 0.8 + 0.36 * pn.a + 0.12 * (pn.g - 0.5);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.78, 0.72, 0.7), smoothstep(0.58, 0.85, pn.b) * 0.6); // worn, darkened lacquer
    roughnessFactor = clamp(0.3 + 0.32 * pn.b + 0.12 * (1.0 - pn.a), 0.05, 1.0);
    ph = pn.a * 0.004 + pn.r * 0.0015;` },
  gilt: { scale: 0.9, code: `
    diffuseColor.rgb *= 0.88 + 0.24 * pn.g;
    float polWear = smoothstep(0.62, 0.88, pn.b);
    roughnessFactor = clamp(roughnessFactor + (pn.r - 0.5) * 0.3 + polWear * 0.25, 0.05, 1.0);
    metalnessFactor = clamp(metalnessFactor - polWear * 0.3, 0.0, 1.0);
    ph = pn.r * 0.002;` },
  stone: { scale: 0.22, code: `
    diffuseColor.rgb *= 0.74 + 0.46 * pn.g;
    float polMoss = smoothstep(0.6, 0.85, pn.b) * (0.45 + 0.55 * max(polN.y, 0.0));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.86, 0.6), polMoss * 0.6);
    roughnessFactor = clamp(roughnessFactor - 0.08 + pn.r * 0.12, 0.05, 1.0);
    ph = pn.r * 0.015 + pn.g * 0.02;` },
  wood: { scale: 0.4, code: `
    diffuseColor.rgb *= 0.88 + 0.22 * pn.a + 0.06 * (pn.b - 0.5);
    roughnessFactor = clamp(roughnessFactor + (pn.a - 0.5) * 0.25, 0.05, 1.0);
    ph = pn.a * 0.006;` },
  plaster: { scale: 0.12, code: `
    diffuseColor.rgb *= 0.95 + 0.08 * pn.b - 0.05 * smoothstep(0.6, 0.9, pn.g);
    ph = 0.0;` },
};

const TARGETS: [THREE.Material, Kind][] = [
  [M.roof, 'roof'], [M.roofDark, 'roof'], [M.roofGold, 'roofGold'],
  [M.red, 'lacquer'], [M.darkRed, 'lacquer'], [M.doors, 'lacquer'],
  [M.gilt, 'gilt'], [M.gold, 'gilt'], [M.bronze, 'gilt'],
  [M.stone, 'stone'], [M.stonePlain, 'stone'], [M.rock, 'stone'],
  [M.wood, 'wood'], [M.floor, 'wood'], [M.bark, 'wood'],
  [M.plaster, 'plaster'],
];

/** What was patched (for checks): material name → recipe kind, plus whether bump detail is on. */
export const POLISH = { applied: {} as Record<string, string>, bump: false, compiled: 0 };

/** Patch the shared materials once, before the world is built. 'low' keeps colour/roughness detail but skips the bump. */
export function polishMaterials(quality: Quality) {
  const bump = quality !== 'low';
  POLISH.bump = bump;
  const noise = polishNoise();
  for (const [mat, kind] of TARGETS) {
    if (mat.userData.pol) continue;
    mat.userData.pol = kind;
    const name = Object.entries(M).find(([, m]) => m === mat)?.[0] ?? kind;
    POLISH.applied[name] = kind;
    const r = RECIPES[kind];
    const prev = mat.onBeforeCompile.bind(mat);
    const prevKey = mat.customProgramCacheKey.bind(mat);
    mat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      POLISH.compiled++;
      sh.uniforms.uPolNoise = { value: noise };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', WORLD_POS_VERT.common).replace('#include <project_vertex>', WORLD_POS_VERT.project);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D uPolNoise;\nvarying vec3 vPolW;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 polN = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          vec3 polA = abs(polN);
          vec2 polUv = polA.y > 0.7 ? vPolW.xz : (polA.x > polA.z ? vPolW.zy : vPolW.xy);
          vec4 pn = texture2D(uPolNoise, polUv * ${r.scale.toFixed(3)});
          float ph = 0.0;
          ${r.code}
          ${bump ? `vec3 polDx = dFdx(-vViewPosition), polDy = dFdy(-vViewPosition);
          float polHx = dFdx(ph), polHy = dFdy(ph);
          vec3 polR1 = cross(polDy, normal), polR2 = cross(normal, polDx);
          float polDet = dot(polDx, polR1);
          vec3 polG = sign(polDet) * (polHx * polR1 + polHy * polR2);
          normal = normalize(abs(polDet) * normal - polG);` : ''}
        }`);
    };
    mat.customProgramCacheKey = () => prevKey() + '|pol:' + kind + (bump ? 'b' : '');
    mat.needsUpdate = true;
  }
}
