import * as THREE from 'three';
import { thin } from './cutaway';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Built } from './architecture';
import { BUILDERS, swayUniform } from './architecture';
import { heightAt } from './terrain';
import type { Collider } from './types';

// Leaf-built trees. Every crown is made of many small "leaf-cluster cards": two
// crossed quads that show a painted bunch of leaves from a procedural atlas. All the
// leaves of all the trees in one builder share one InstancedMesh (one draw call),
// so a forest of real-looking leaves costs about as much as the old cone trees.

type P = Record<string, any>;
type Season = 'spring' | 'summer' | 'autumn' | 'winter';

/** Small deterministic RNG so every visitor sees the same forest. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Leaf atlas: 4 x 2 tiles of greyscale leaf clusters, tinted per card
// ---------------------------------------------------------------------------
const TILE = 256, COLS = 4, ROWS = 2;
const TILES = { broad: 0, heart: 1, blossom: 2, maple: 3, fan: 4, needle: 5, willow: 6, chain: 7 } as const;
type TileId = keyof typeof TILES;
const HANGING = new Set<TileId>(['willow', 'chain']);

let atlasTex: THREE.CanvasTexture | null = null;
function atlas() {
  if (atlasTex) return atlasTex;
  const c = document.createElement('canvas'); c.width = TILE * COLS; c.height = TILE * ROWS;
  const x = c.getContext('2d')!;
  const R = rng(11);
  const grey = (v: number) => { v = Math.max(0, Math.min(255, Math.round(v))); return `rgb(${v},${v},${v})`; };
  const leafPath = (kind: TileId, l: number, w: number) => {
    x.beginPath();
    if (kind === 'heart') {
      // sacred fig: heart-shaped with a long drip tip
      x.moveTo(0, 0); x.bezierCurveTo(w * 1.3, -l * 0.2, w * 1.0, l * 0.55, 0, l * 1.25); x.bezierCurveTo(-w * 1.0, l * 0.55, -w * 1.3, -l * 0.2, 0, 0);
    } else if (kind === 'maple') {
      for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2 + Math.PI; const r = i % 2 ? l * 0.42 : l; x.lineTo(Math.cos(a) * r * 0.9, l * 0.5 + Math.sin(a) * r * 0.9); }
    } else if (kind === 'fan') {
      x.moveTo(0, 0); x.lineTo(-w * 1.1, l); x.quadraticCurveTo(-w * 0.2, l * 1.08, 0, l * 0.88); x.quadraticCurveTo(w * 0.2, l * 1.08, w * 1.1, l); x.closePath();
    } else {
      x.moveTo(0, 0); x.quadraticCurveTo(w, l * 0.4, 0, l); x.quadraticCurveTo(-w, l * 0.4, 0, 0);
    }
    x.fill();
  };
  const tile = (id: TileId, draw: () => void) => {
    const i = TILES[id];
    x.save(); x.translate((i % COLS) * TILE, Math.floor(i / COLS) * TILE);
    x.beginPath(); x.rect(1, 1, TILE - 2, TILE - 2); x.clip();
    draw(); x.restore();
  };
  const cluster = (kind: TileId, n: number, l: [number, number], w: number, twigs = true) => {
    const cx = TILE / 2, cy = TILE / 2;
    if (twigs) {
      x.strokeStyle = grey(70); x.lineCap = 'round';
      for (let k = 0; k < 5; k++) { const a = R() * Math.PI * 2; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * 80, cy + Math.sin(a) * 80); x.stroke(); }
    }
    for (let i = 0; i < n; i++) {
      const t = i / n; // inner and darker leaves first, bright outer leaves on top
      const a = R() * Math.PI * 2, r = (0.25 + 0.75 * Math.sqrt(R())) * TILE * 0.36;
      const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      const len = l[0] + R() * (l[1] - l[0]);
      x.save(); x.translate(px, py); x.rotate(a - Math.PI / 2 + (R() - 0.5) * 1.2);
      x.fillStyle = grey(150 + t * 90 + (R() - 0.5) * 30);
      leafPath(kind, len, len * w);
      if (kind !== 'maple') { x.strokeStyle = grey(110 + t * 60); x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, len * 0.9); x.stroke(); }
      x.restore();
    }
  };
  tile('broad', () => cluster('broad', 70, [26, 40], 0.42));
  tile('heart', () => cluster('heart', 60, [26, 38], 0.62));
  tile('maple', () => cluster('maple', 65, [20, 30], 1, true));
  tile('fan', () => cluster('fan', 70, [20, 30], 0.55));
  tile('blossom', () => {
    // dense clusters of five-petal flowers with a few leaves peeking through
    cluster('broad', 16, [22, 30], 0.4);
    for (let i = 0; i < 95; i++) {
      const t = i / 95, a = R() * Math.PI * 2, r = Math.sqrt(R()) * TILE * 0.4;
      const px = TILE / 2 + Math.cos(a) * r, py = TILE / 2 + Math.sin(a) * r, s = 6 + R() * 5, rot = R() * 6;
      x.fillStyle = grey(185 + t * 70);
      for (let k = 0; k < 5; k++) { const b = rot + (k / 5) * Math.PI * 2; x.beginPath(); x.ellipse(px + Math.cos(b) * s, py + Math.sin(b) * s, s * 0.85, s * 0.6, b, 0, Math.PI * 2); x.fill(); }
      x.fillStyle = grey(255); x.beginPath(); x.arc(px, py, s * 0.45, 0, Math.PI * 2); x.fill();
    }
  });
  tile('needle', () => {
    x.lineCap = 'round';
    for (let k = 0; k < 9; k++) {
      // a spray: a twig with needles fanning off both sides
      const a = R() * Math.PI * 2, len = 70 + R() * 40, sx = TILE / 2 + Math.cos(a) * 30, sy = TILE / 2 + Math.sin(a) * 30;
      const ex = sx + Math.cos(a) * len, ey = sy + Math.sin(a) * len;
      x.strokeStyle = grey(90); x.lineWidth = 3; x.beginPath(); x.moveTo(sx, sy); x.lineTo(ex, ey); x.stroke();
      for (let j = 0; j < 22; j++) {
        const f = j / 22, px = sx + (ex - sx) * f, py = sy + (ey - sy) * f;
        for (const side of [-1, 1]) {
          const b = a + side * (0.7 + R() * 0.3);
          x.strokeStyle = grey(160 + R() * 90); x.lineWidth = 2;
          x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(b) * 18, py + Math.sin(b) * 18); x.stroke();
        }
      }
    }
  });
  tile('willow', () => {
    // hanging strands from the top edge, narrow leaves along each strand
    for (let k = 0; k < 11; k++) {
      const x0 = 18 + (k / 10) * (TILE - 36) + (R() - 0.5) * 12, len = TILE * (0.7 + R() * 0.28);
      x.strokeStyle = grey(110); x.lineWidth = 1.5; x.beginPath(); x.moveTo(x0, 0); x.quadraticCurveTo(x0 + (R() - 0.5) * 30, len * 0.5, x0 + (R() - 0.5) * 16, len); x.stroke();
      for (let y = 6; y < len; y += 7) {
        const px = x0 + (R() - 0.5) * 6;
        x.save(); x.translate(px, y); x.rotate((R() < 0.5 ? -1 : 1) * (0.3 + R() * 0.4));
        x.fillStyle = grey(160 + R() * 90); leafPath('broad', 18, 3.5); x.restore();
      }
    }
  });
  tile('chain', () => {
    // golden-shower style hanging flower chains with a few leaves at the top
    cluster('broad', 14, [24, 34], 0.42, false);
    for (let k = 0; k < 7; k++) {
      const x0 = 26 + (k / 6) * (TILE - 52) + (R() - 0.5) * 14, len = TILE * (0.55 + R() * 0.4);
      x.strokeStyle = grey(120); x.lineWidth = 1.5; x.beginPath(); x.moveTo(x0, 4); x.lineTo(x0, len); x.stroke();
      for (let y = 12; y < len; y += 5) {
        const s = 3 + (1 - y / len) * 5;
        x.fillStyle = grey(190 + R() * 65); x.beginPath(); x.arc(x0 + (R() - 0.5) * s * 2.2, y, s, 0, Math.PI * 2); x.fill();
      }
    }
  });
  atlasTex = new THREE.CanvasTexture(c);
  atlasTex.colorSpace = THREE.SRGBColorSpace;
  atlasTex.anisotropy = 4;
  return atlasTex;
}

let barkTex: THREE.CanvasTexture | null = null;
function bark() {
  if (barkTex) return barkTex;
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const x = c.getContext('2d')!; const R = rng(5);
  x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 60; i++) {
    const v = 120 + R() * 120; x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 1 + R() * 3;
    const px = R() * 64; x.beginPath(); x.moveTo(px, R() * 256); x.lineTo(px + (R() - 0.5) * 6, R() * 256); x.stroke();
  }
  barkTex = new THREE.CanvasTexture(c); barkTex.wrapS = barkTex.wrapT = THREE.RepeatWrapping; barkTex.repeat.set(2, 2);
  barkTex.colorSpace = THREE.SRGBColorSpace;
  return barkTex;
}

// ---------------------------------------------------------------------------
// Materials: spherical crown normals (soft, painterly light), inner leaves darker,
// wind sway, per-card atlas tile. One shader for every leaf in the scene.
// ---------------------------------------------------------------------------
const ATLAS_UV = `vMapUv = vMapUv * vec2(${(1 / COLS).toFixed(4)}, ${(1 / ROWS).toFixed(4)}) + aTile;`;
let leafMat: THREE.MeshLambertMaterial | null = null, leafDepth: THREE.MeshDepthMaterial | null = null;
function leafMaterials() {
  if (leafMat && leafDepth) return { mat: leafMat, depth: leafDepth };
  const map = atlas();
  leafMat = new THREE.MeshLambertMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide });
  leafMat.userData.leafy = true;
  leafMat.onBeforeCompile = (sh) => {
    thin(sh); sh.uniforms.uTime = swayUniform;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nattribute vec2 aTile;\nattribute vec4 aCenter;\nvarying float vShade;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n' + ATLAS_UV)
      .replace('#include <defaultnormal_vertex>', `
        vec4 wpos = instanceMatrix * vec4(position, 1.0); // crown centres are in the mesh's own space
        vec3 cdir = wpos.xyz - aCenter.xyz; float cdl = length(cdir);
        cdir = cdl > 0.001 ? cdir / cdl : vec3(0.0, 1.0, 0.0);
        vec3 transformedNormal = normalize(normalMatrix * normalize(cdir + vec3(0.0, 0.35, 0.0)));
        float crel = clamp(cdl / max(aCenter.w, 0.01), 0.0, 1.2);
        vShade = mix(0.5, 1.05, smoothstep(0.1, 1.0, crel)) + cdir.y * 0.1;`)
      .replace('#include <project_vertex>', `
        vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0);
        float sph = aCenter.x * 0.21 + aCenter.z * 0.17;
        float shk = clamp((mvPosition.y - aCenter.y + aCenter.w) / (2.0 * aCenter.w + 0.01), 0.0, 1.0);
        mvPosition.x += (sin(uTime * 1.3 + sph) * 0.16 + sin(uTime * 3.7 + mvPosition.y * 2.0 + sph) * 0.04) * shk;
        mvPosition.z += (cos(uTime * 1.1 + sph) * 0.1 + cos(uTime * 3.1 + mvPosition.x * 2.0) * 0.03) * shk;
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vShade;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vShade;\ntotalEmissiveRadiance += diffuseColor.rgb * 0.14;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };
  leafMat.customProgramCacheKey = () => 'leafcards';
  leafDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.42, side: THREE.DoubleSide });
  leafDepth.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aTile;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n' + ATLAS_UV);
  };
  leafDepth.customProgramCacheKey = () => 'leafdepth';
  return { mat: leafMat, depth: leafDepth };
}
let barkMat: THREE.MeshLambertMaterial | null = null;
const barkMaterial = () => { if (!barkMat) { barkMat = new THREE.MeshLambertMaterial({ map: bark() }); barkMat.onBeforeCompile = thin; barkMat.customProgramCacheKey = () => 'bark'; } return barkMat; };

// ---------------------------------------------------------------------------
// Trunk archetypes (unit size: scaled per instance by crown width and trunk height)
// ---------------------------------------------------------------------------
function limb(from: THREE.Vector3, to: THREE.Vector3, r0: number, r1: number, seg = 6) {
  const d = new THREE.Vector3().subVectors(to, from), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, true);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate(from.x, from.y, from.z);
  return g;
}
const ARCH = { broad: 0, conifer: 1, baobab: 2 } as const;
type Arch = keyof typeof ARCH;
let archGeos: THREE.BufferGeometry[] | null = null;
function archetypes() {
  if (archGeos) return archGeos;
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  // broadleaf: flared trunk, five limbs reaching up into the crown, a few twigs
  const broad: THREE.BufferGeometry[] = [limb(V(0, -0.05, 0), V(0, 1.02, 0), 0.1, 0.055, 9), limb(V(0, -0.05, 0), V(0, 0.14, 0), 0.16, 0.1, 9)];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4, y0 = 0.62 + (i % 3) * 0.14;
    const mid = V(Math.cos(a) * 0.3, y0 + 0.35, Math.sin(a) * 0.3), end = V(Math.cos(a) * 0.55, y0 + 0.85, Math.sin(a) * 0.55);
    broad.push(limb(V(0, y0, 0), mid, 0.045, 0.03, 5), limb(mid, end, 0.03, 0.012, 4));
    const b = a + 0.7; broad.push(limb(mid, V(Math.cos(b) * 0.5, y0 + 0.6, Math.sin(b) * 0.5), 0.02, 0.008, 4));
  }
  broad.push(limb(V(0, 1.0, 0), V(0.05, 1.55, -0.04), 0.05, 0.015, 5));
  // conifer: one straight tapering trunk to the tip, short whorled branches
  const conifer: THREE.BufferGeometry[] = [limb(V(0, -0.05, 0), V(0, 1, 0), 0.09, 0.008, 8)];
  for (let i = 0; i < 6; i++) { const y = 0.2 + i * 0.12; for (let k = 0; k < 4; k++) { const a = k * 1.57 + i * 0.6; conifer.push(limb(V(0, y, 0), V(Math.cos(a) * 0.5 * (1 - y), y - 0.02, Math.sin(a) * 0.5 * (1 - y)), 0.018, 0.005, 4)); } }
  // baobab: bottle-shaped trunk with stubby limbs at the top
  const pts = [[0.34, -0.05], [0.37, 0.1], [0.35, 0.35], [0.29, 0.6], [0.2, 0.85], [0.14, 1.0], [0.0, 1.02]].map(([r, y]) => new THREE.Vector2(r, y));
  const baobab: THREE.BufferGeometry[] = [new THREE.LatheGeometry(pts, 12).toNonIndexed()];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; baobab.push(limb(V(0, 0.95, 0), V(Math.cos(a) * 0.5, 1.25 + (i % 2) * 0.1, Math.sin(a) * 0.5), 0.06, 0.02, 5).toNonIndexed()); }
  const merge = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g)), false)!;
  archGeos = [merge(broad), merge(conifer), merge(baobab)];
  return archGeos;
}

// ---------------------------------------------------------------------------
// Species
// ---------------------------------------------------------------------------
type Shape = 'cloud' | 'umbrella' | 'columnar' | 'cone' | 'weeping' | 'tiers';
interface Layer { tile: TileId; w: number; colors: Partial<Record<Season, number[]>> }
interface Species {
  arch: Arch; bark: number; trunk: number; rx: number; ry: number; lift: number;
  shape: Shape; cards: number; size: number; layers: Layer[]; deciduous?: boolean;
}
const G = { leaf: [0x4f8f3a, 0x67a446, 0x3e7a32], young: [0x8cc45a, 0xa4d468, 0x78b04a], dark: [0x2f6a3a, 0x3c7a44, 0x285a32] };
export const SPECIES: Record<string, Species> = {
  wish: { arch: 'broad', bark: 0x5a4636, trunk: 5, rx: 4.4, ry: 2.8, lift: 0.5, shape: 'cloud', cards: 80, size: 2.1,
    layers: [{ tile: 'broad', w: 1, colors: { summer: [0x4f8f3a, 0x67a446, 0x3e7a32, 0x5a9a40], spring: [0x7ab84e, 0x8cc45a, 0x5a9a40], autumn: [0x8a9a3a, 0xc8a040, 0x5a8a3a], winter: [0x4a7a3a, 0x5a8a44] } }] },
  bodhi: { arch: 'broad', bark: 0x9a9286, trunk: 3.6, rx: 6.4, ry: 4.2, lift: 0.8, shape: 'cloud', cards: 90, size: 2.3,
    layers: [{ tile: 'heart', w: 1, colors: { summer: [0x4e9a3c, 0x66ad48, 0x3f8834, 0x7cbc52], spring: [0x8cc860, 0x6fb24c, 0xa4d870], autumn: [0x5a9a3c, 0x8aa83c, 0xc8b040], winter: [0x4a8a3a, 0x5a9440] } }] },
  cherry: { arch: 'broad', bark: 0x6a4a42, trunk: 2.6, rx: 3.6, ry: 2.6, lift: 0.5, shape: 'cloud', cards: 46, size: 1.7, deciduous: true,
    layers: [{ tile: 'blossom', w: 1, colors: { spring: [0xffc2d6, 0xffd6e4, 0xf7a4c2, 0xffe6ee], summer: [], autumn: [], winter: [] } },
      { tile: 'broad', w: 0.25, colors: { spring: [0x8ac45a], summer: G.leaf, autumn: [0xe0602e, 0xe8883a, 0xc8402a] } }] },
  jacaranda: { arch: 'broad', bark: 0x7a6a5c, trunk: 3, rx: 4.4, ry: 2.2, lift: 0.45, shape: 'umbrella', cards: 50, size: 1.8, deciduous: true,
    layers: [{ tile: 'blossom', w: 1, colors: { spring: [0x9a7ae0, 0xae90ec, 0x8466d2], summer: [0x9a7ae0, 0xae90ec, 0x8466d2], autumn: [], winter: [] } },
      { tile: 'broad', w: 0.3, colors: { spring: G.young, summer: G.young, autumn: [0x9ab04a, 0xc8b040] } }] },
  maple: { arch: 'broad', bark: 0x5e4436, trunk: 2.2, rx: 3.4, ry: 2.2, lift: 0.4, shape: 'tiers', cards: 44, size: 1.6, deciduous: true,
    layers: [{ tile: 'maple', w: 1, colors: { spring: [0xc8443a, 0xd85a3c, 0xb03a32], summer: [0xa8302a, 0xc8443a, 0x8a2a2a, 0xb83a30], autumn: [0xe8402a, 0xf27a2e, 0xd8302a, 0xf0a030] } }] },
  ginkgo: { arch: 'broad', bark: 0x7a6a56, trunk: 3, rx: 2.5, ry: 3.6, lift: 0.4, shape: 'columnar', cards: 44, size: 1.6, deciduous: true,
    layers: [{ tile: 'fan', w: 1, colors: { spring: [0xa8d468, 0x94c858], summer: [0x7aa844, 0x8cb84e, 0x6a9a3c], autumn: [0xf6c62c, 0xffd84a, 0xf0b020, 0xffe070] } }] },
  willow: { arch: 'broad', bark: 0x5e5444, trunk: 2.6, rx: 3.8, ry: 3, lift: 0.45, shape: 'weeping', cards: 56, size: 1.9, deciduous: true,
    layers: [{ tile: 'willow', w: 1, colors: { spring: [0xb0d468, 0x9ac458, 0xc4e078], summer: [0x8ab848, 0x9ac458, 0x7aa83e], autumn: [0xc8c050, 0xb8b048, 0xd8c860] } }] },
  goldenShower: { arch: 'broad', bark: 0x6a5a4a, trunk: 2.6, rx: 3.2, ry: 2.8, lift: 0.5, shape: 'cloud', cards: 44, size: 1.7, deciduous: true,
    layers: [{ tile: 'chain', w: 1, colors: { spring: [0xf6d22a, 0xffe048, 0xf0c020], summer: [0xf6d22a, 0xffe048, 0xf0c020], autumn: [], winter: [] } },
      { tile: 'broad', w: 0.35, colors: { spring: G.leaf, summer: G.leaf, autumn: [0xb8a040, 0x9a9a3c] } }] },
  poinciana: { arch: 'broad', bark: 0x7a6a5a, trunk: 2.8, rx: 5, ry: 1.9, lift: 0.4, shape: 'umbrella', cards: 56, size: 1.8, deciduous: true,
    layers: [{ tile: 'blossom', w: 1, colors: { spring: [0xe8481e, 0xf2602a, 0xd83a18], summer: [0xe8481e, 0xf2602a, 0xd83a18], autumn: [], winter: [] } },
      { tile: 'needle', w: 0.4, colors: { spring: G.young, summer: G.young, autumn: [0x9ab04a, 0xb0a840] } }] },
  magnolia: { arch: 'broad', bark: 0x6a6258, trunk: 2.4, rx: 3.2, ry: 3, lift: 0.5, shape: 'cloud', cards: 44, size: 1.6,
    layers: [{ tile: 'broad', w: 1, colors: { summer: G.dark, spring: G.dark, autumn: G.dark, winter: G.dark } },
      { tile: 'blossom', w: 0.25, colors: { spring: [0xfff6ee, 0xfff0f4], summer: [0xfff6ee], autumn: [], winter: [] } }] },
  birch: { arch: 'broad', bark: 0xf2eee6, trunk: 3.4, rx: 2.2, ry: 3, lift: 0.4, shape: 'columnar', cards: 34, size: 1.4, deciduous: true,
    layers: [{ tile: 'broad', w: 1, colors: { spring: G.young, summer: [0x8ab84a, 0x9ac458, 0x7aa83e], autumn: [0xf2c630, 0xe8b028, 0xf6d860] } }] },
  pine: { arch: 'conifer', bark: 0x6a4e3a, trunk: 9, rx: 2.4, ry: 4.2, lift: -1.05, shape: 'cone', cards: 40, size: 1.8,
    layers: [{ tile: 'needle', w: 1, colors: { summer: [0x2f5a3a, 0x3a6a44, 0x2a5236], spring: [0x3a6a44, 0x4a7a4a], autumn: [0x2f5a3a, 0x3a6a44], winter: [0x2f5a3a, 0xe8eef2, 0x3a6040] } }] },
  spruce: { arch: 'conifer', bark: 0x5a4a3e, trunk: 8, rx: 2, ry: 3.8, lift: -1.05, shape: 'cone', cards: 38, size: 1.6,
    layers: [{ tile: 'needle', w: 1, colors: { summer: [0x6a8aa0, 0x7a9cb0, 0x5a7a90], winter: [0x6a8aa0, 0xeef2f6, 0x7a9cb0] } }] },
  baobab: { arch: 'baobab', bark: 0xb8a48c, trunk: 5, rx: 3.6, ry: 1.4, lift: 0.5, shape: 'umbrella', cards: 30, size: 1.6, deciduous: true,
    layers: [{ tile: 'broad', w: 1, colors: { summer: [0x6a9a3c, 0x7aa844], spring: [0x8ab84a], autumn: [0x9a9a3c, 0xb0a040] } }] },
};

/** Point inside a crown shape, relative to the crown centre (unit radii). */
function crownPoint(shape: Shape, R: () => number, lobes: number[][]): [number, number, number] {
  const sph = () => { const u = R() * 2 - 1, a = R() * Math.PI * 2, r = 0.45 + 0.55 * Math.cbrt(R()), s = Math.sqrt(1 - u * u); return [Math.cos(a) * s * r, u * r, Math.sin(a) * s * r]; };
  switch (shape) {
    case 'cone': { const y = R() * 2 - 1, k = (1 - (y + 1) / 2) * (0.75 + 0.25 * Math.sin(y * 9)), a = R() * Math.PI * 2, r = k * (0.55 + 0.45 * R()); return [Math.cos(a) * r, y, Math.sin(a) * r]; }
    case 'tiers': { const t = Math.floor(R() * 3), rad = [1, 0.78, 0.5][t], a = R() * Math.PI * 2, r = rad * Math.sqrt(R()); return [Math.cos(a) * r, -0.6 + t * 0.6 + (R() - 0.5) * 0.3, Math.sin(a) * r]; }
    case 'weeping': { const a = R() * Math.PI * 2, u = 0.15 + R() * 0.85, s = Math.sqrt(1 - u * u); return [Math.cos(a) * s * 0.95, u * 0.9, Math.sin(a) * s * 0.95]; }
    case 'umbrella': { const l = lobes[Math.floor(R() * lobes.length)]; const p = sph(); return [l[0] + p[0] * 0.6, Math.abs(p[1]) * 0.55 - 0.1 + l[1] * 0.3, l[2] + p[2] * 0.6]; }
    case 'columnar': { const p = sph(); return [p[0] * 0.9, p[1], p[2] * 0.9]; }
    default: { const l = lobes[Math.floor(R() * lobes.length)]; const p = sph(); return [l[0] + p[0] * 0.62, l[1] + p[1] * 0.62, l[2] + p[2] * 0.62]; }
  }
}

/** `season` keeps one tree in its own season whatever the forest's */
export interface TreeSpot { sp: string; x: number; z: number; s: number; detail: number; rot?: number; season?: Season }

/** Build all trees in one go: 3 bark meshes + 1 leaf mesh, whatever the count. */
export function buildForest(spots: TreeSpot[], forest: Season, seed: number) {
  const R = rng(seed);
  const { mat, depth } = leafMaterials();
  const geos = archetypes();
  // count cards up front
  let nCards = 0;
  const barkCount = [0, 0, 0];
  for (const t of spots) { const sp = SPECIES[t.sp]; nCards += Math.ceil(sp.cards * t.detail * 1.05) + 2; barkCount[ARCH[sp.arch]]++; }
  const plane = new THREE.PlaneGeometry(1, 1);
  const cardGeo = mergeGeometries([plane.clone(), plane.clone().rotateY(Math.PI / 2)], false)!;
  const tileAttr = new Float32Array(nCards * 2), centerAttr = new Float32Array(nCards * 4);
  cardGeo.setAttribute('aTile', new THREE.InstancedBufferAttribute(tileAttr, 2));
  cardGeo.setAttribute('aCenter', new THREE.InstancedBufferAttribute(centerAttr, 4));
  const leaves = new THREE.InstancedMesh(cardGeo, mat, nCards);
  leaves.customDepthMaterial = depth;
  const barks = geos.map((g, i) => new THREE.InstancedMesh(g, barkMaterial(), Math.max(1, barkCount[i])));
  barks.forEach((b) => { b.count = 0; });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
  let ci = 0;
  const colliders: Collider[] = [];
  for (const t of spots) {
    const sp = SPECIES[t.sp], season = t.season ?? forest;
    const ground = heightAt(t.x, t.z);
    const sc = t.s;
    // bark
    const b = barks[ARCH[sp.arch]];
    const bc = new THREE.Color(sp.bark).offsetHSL(0, 0, (R() - 0.5) * 0.06);
    m4.compose(v.set(t.x, ground - 0.1, t.z), q.setFromAxisAngle(v.clone().set(0, 1, 0), t.rot ?? R() * 6.28), s.set(sp.rx * sc, sp.trunk * sc, sp.rx * sc));
    b.setMatrixAt(b.count, m4); b.setColorAt(b.count, bc); b.count++;
    colliders.push({ x: t.x, z: t.z, r: Math.max(0.35, 0.1 * sp.rx * sc) });
    // crown
    const rx = sp.rx * sc, ry = sp.ry * sc;
    const cy = ground + sp.trunk * sc + sp.ry * sc * sp.lift;
    const lobes = Array.from({ length: 3 + Math.floor(R() * 3) }, () => [(R() - 0.5) * 0.8, (R() - 0.5) * 0.5, (R() - 0.5) * 0.8]);
    let layers = sp.layers.map((l) => ({ l, cols: l.colors[season] ?? l.colors.summer ?? [] })).filter((x) => x.cols.length);
    let density = 1;
    if (season === 'winter' && sp.deciduous) { layers = [{ l: { tile: 'needle', w: 1, colors: {} }, cols: [0xf2f4f6, 0xe2e8ee, 0x8a7a6a] }]; density = 0.22; }
    if (!layers.length) continue;
    const wsum = layers.reduce((a, x) => a + x.l.w, 0);
    const n = Math.ceil(sp.cards * t.detail * density);
    for (let k = 0; k < n && ci < nCards; k++) {
      let pick = R() * wsum, li = 0;
      while (li < layers.length - 1 && pick > layers[li].l.w) { pick -= layers[li].l.w; li++; }
      const L = layers[li];
      const [px, py, pz] = crownPoint(sp.shape, R, lobes);
      const hang = HANGING.has(L.l.tile);
      const size = sp.size * sc * (0.75 + R() * 0.5) * (t.detail < 0.7 ? 1.25 : 1);
      if (hang) {
        e.set(0, R() * Math.PI * 2, 0); s.set(size, size * (sp.shape === 'weeping' ? 2.6 : 1.6), size);
        v.set(t.x + px * rx, cy + py * ry - s.y * 0.45, t.z + pz * rx);
      } else {
        e.set((R() - 0.5) * 1.1, R() * Math.PI * 2, (R() - 0.5) * 1.1); s.setScalar(size);
        v.set(t.x + px * rx, cy + py * ry, t.z + pz * rx);
      }
      m4.compose(v, q.setFromEuler(e), s);
      leaves.setMatrixAt(ci, m4);
      leaves.setColorAt(ci, col.setHex(L.cols[Math.floor(R() * L.cols.length)]).offsetHSL((R() - 0.5) * 0.02, 0, (R() - 0.5) * 0.08));
      const ti = TILES[L.l.tile];
      tileAttr[ci * 2] = (ti % COLS) / COLS; tileAttr[ci * 2 + 1] = 1 - (Math.floor(ti / COLS) + 1) / ROWS;
      centerAttr.set([t.x, cy, t.z, Math.max(rx, ry)], ci * 4);
      ci++;
    }
  }
  leaves.count = ci;
  leaves.castShadow = true; leaves.receiveShadow = true;
  leaves.frustumCulled = false; // instances span the whole map
  barks.forEach((b) => { b.castShadow = true; b.receiveShadow = true; b.frustumCulled = false; if (b.instanceColor) b.instanceColor.needsUpdate = true; });
  const g = new THREE.Group();
  g.add(leaves, ...barks.filter((b) => b.count > 0));
  leaves.userData.leafSpecies = [...new Set(spots.map((s) => s.sp))];
  return { group: g, colliders };
}

// ---------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------
/** The forest ring around the temple (replaces the old cone/ball trees). */
function trees(p: P): Built {
  const n = p.n ?? 300, rMin = p.rMin ?? 70, rMax = p.rMax ?? 140, season: Season = p.season ?? 'summer';
  const exclude: [number, number, number][] = p.exclude ?? [];
  const R = rng(1234);
  const detail = n >= 400 ? 1 : n >= 250 ? 0.75 : 0.5;
  const lowland = ['cherry', 'jacaranda', 'maple', 'ginkgo', 'birch', 'goldenShower', 'magnolia', 'poinciana', 'bodhi', 'pine', 'pine', 'spruce'];
  const highland = ['pine', 'pine', 'spruce', 'spruce', 'birch', 'maple', 'ginkgo'];
  const spots: TreeSpot[] = [];
  for (let i = 0; i < n; i++) {
    let x = 0, z = 0, tries = 0;
    do {
      const a = R() * Math.PI * 2, r = rMin + R() * (rMax - rMin);
      x = Math.cos(a) * r; z = Math.sin(a) * r; tries++;
    } while (tries < 20 && exclude.some(([ex, ez, er]) => Math.hypot(x - ex, z - ez) < er));
    const d = Math.hypot(x, z);
    const pool = z < -60 || d > 130 ? highland : lowland;
    const sp = pool[Math.floor(R() * pool.length)];
    const big = sp === 'bodhi' ? 0.6 : 1;
    spots.push({ sp, x, z, s: (0.75 + R() * 0.55) * big, detail: detail * (d > 125 ? 0.6 : 1) });
  }
  // ground cleared later: those trees are left out after the ring is laid, so every other tree stays where it was
  const clear: [number, number, number][] = p.clear ?? [];
  const f = buildForest(spots.filter((s) => !clear.some(([cx, cz, cr]) => Math.hypot(s.x - cx, s.z - cz) < cr)), season, 99);
  return { group: f.group, colliders: f.colliders.filter((c) => Math.hypot(c.x, c.z) < 110) };
}

/** Specimen trees inside and around the grounds (Bodhi tree, blossoms, willows...). */
function gardenTrees(p: P): Built {
  const season: Season = p.season ?? 'summer';
  const detail = p.quality === 'low' ? 0.6 : p.quality === 'medium' ? 1 : 1.4;
  const spots: TreeSpot[] = (p.trees as [string, number, number, number?][]).map(([sp, x, z, s]) => ({ sp, x, z, s: s ?? 1, detail }));
  const f = buildForest(spots, season, 77);
  const g = f.group;
  // the Bodhi tree: aerial roots and prayer ribbons tied to its lower limbs
  const R = rng(3);
  const rootMat = barkMaterial();
  const ribbonMats = [0xd8302a, 0xf2c14e, 0xf6f0e0].map((c) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.15 }));
  for (const t of spots.filter((x) => x.sp === 'bodhi')) {
    const sp = SPECIES.bodhi, y0 = heightAt(t.x, t.z), top = y0 + sp.trunk * t.s * 1.3;
    for (let i = 0; i < 14; i++) {
      const a = R() * Math.PI * 2, r = (0.25 + R() * 0.3) * sp.rx * t.s, len = 1.5 + R() * 2.2;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, len, 4), rootMat);
      m.position.set(t.x + Math.cos(a) * r, top - len / 2 + R() * 0.5, t.z + Math.sin(a) * r); g.add(m);
    }
    for (let i = 0; i < 22; i++) {
      const a = R() * Math.PI * 2, r = (0.18 + R() * 0.22) * sp.rx * t.s;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.7), ribbonMats[i % 3]);
      m.position.set(t.x + Math.cos(a) * r, y0 + sp.trunk * t.s * (0.85 + R() * 0.3), t.z + Math.sin(a) * r);
      m.rotation.set((R() - 0.5) * 0.3, R() * 6, (R() - 0.5) * 0.3); g.add(m);
    }
  }
  return { group: g, colliders: f.colliders };
}

/** The wishing tree keeps its trunk, branches and ribbons; its blocky crown becomes real leaves. */
const baseWishTree = BUILDERS.wishTree;
function wishTree(p: P): Built {
  const b = baseWishTree(p);
  b.group.children.filter((o) => (o as THREE.Mesh).geometry?.type === 'IcosahedronGeometry').forEach((o) => o.removeFromParent());
  const crown = buildForest([{ sp: 'wish', x: 0, z: 0, s: 1, detail: 1.2 }], (p.season as Season) ?? 'summer', 5);
  // the existing trunk is enough: keep only the leaves, lifted to sit on the branches
  crown.group.children.filter((o) => (o as THREE.Mesh).material !== leafMaterials().mat).forEach((o) => o.removeFromParent());
  crown.group.position.y = 1.2 - heightAt(0, 0);
  b.group.add(crown.group);
  return b;
}

export const FOLIAGE_BUILDERS: Record<string, (p: P) => Built> = { trees, gardenTrees, wishTree };
