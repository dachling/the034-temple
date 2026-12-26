import * as THREE from 'three';

// Height field: a flat temple plateau (radius ~80) rising into wooded hills
// and a distant mountain ring. Pure function so the server/NPCs can share it.

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x: number, y: number) {
  let v = 0, a = 0.5, f = 1;
  for (let i = 0; i < 4; i++) { v += a * noise(x * f, y * f); f *= 2; a *= 0.5; }
  return v;
}

export const PLATEAU = 82;

/** Basins carved into the ground (ponds). Set by the world before terrain is built. */
export const depressions: { x: number; z: number; r: number; depth: number }[] = [];
/** Ground made level for a garden: a rectangle at height y, easing back to the natural slope over `ease` metres [west, east, north, south]. */
export const pads: { x0: number; z0: number; x1: number; z1: number; y: number; ease: [number, number, number, number] }[] = [];
const smooth = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

export function heightAt(x: number, z: number): number {
  const d = Math.hypot(x, z);
  let h = (fbm(x * 0.02, z * 0.02) - 0.5) * 0.6;
  if (d > PLATEAU) {
    const t = (d - PLATEAU) / 60;
    h += Math.pow(Math.min(t, 3), 1.6) * 9 * (0.6 + fbm(x * 0.015 + 9, z * 0.015) * 0.9);
  }
  for (const p of pads) {
    const ox = x < p.x0 ? (p.x0 - x) / p.ease[0] : x > p.x1 ? (x - p.x1) / p.ease[1] : 0, oz = z < p.z0 ? (p.z0 - z) / p.ease[2] : z > p.z1 ? (z - p.z1) / p.ease[3] : 0;
    if (ox < 1 && oz < 1) h += (p.y - h) * smooth(1, 0, Math.hypot(ox, oz));
  }
  for (const p of depressions) {
    const dd = Math.hypot(x - p.x, z - p.z);
    if (dd < p.r) h -= p.depth * smooth(p.r, p.r - 2.5, dd);
  }
  return h;
}

export function buildTerrain(season: string, quality: string) {
  const size = 520;
  const seg = quality === 'low' ? 110 : quality === 'medium' ? 170 : 240;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const base = {
    spring: [0.42, 0.58, 0.3], summer: [0.3, 0.5, 0.24], autumn: [0.55, 0.47, 0.27], winter: [0.86, 0.88, 0.9],
  }[season] ?? [0.3, 0.5, 0.24];
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    const n = fbm(x * 0.08, z * 0.08);
    c.setRGB(base[0] * (0.8 + n * 0.4), base[1] * (0.8 + n * 0.4), base[2] * (0.8 + n * 0.4));
    if (h > 14 && season !== 'winter') c.lerp(new THREE.Color(0.45, 0.45, 0.42), Math.min(1, (h - 14) / 20));
    if (h < -0.4) c.setRGB(0.16, 0.22, 0.2);
    if (h > 28) c.lerp(new THREE.Color(0.92, 0.93, 0.95), Math.min(1, (h - 28) / 10));
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'terrain';
  return mesh;
}

/** Distant layered mountain silhouettes for depth (cheap, unlit). */
export function buildDistantMountains() {
  const g = new THREE.Group();
  const layers = [{ r: 330, h: 70, col: 0x7d8fa3 }, { r: 300, h: 50, col: 0x6a7d72 }];
  for (const L of layers) {
    const seg = 160;
    const geo = new THREE.CylinderGeometry(L.r, L.r, 1, seg, 1, true);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > 0) {
        const a = Math.atan2(pos.getZ(i), pos.getX(i));
        const h = L.h * (0.35 + fbm(Math.cos(a) * 3 + L.r, Math.sin(a) * 3) * 0.9);
        pos.setY(i, h);
      } else pos.setY(i, -5);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: L.col, side: THREE.BackSide, fog: true }));
    g.add(m);
  }
  return g;
}
