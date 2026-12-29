import * as THREE from 'three';

// Where the camera may not go. The temple's still, solid scenery is drawn once into 20 cm cells, in small pieces of work
// between pictures, so that asking "is there a wall behind the visitor?" is a few look-ups and not a test against every
// triangle. Leaves, bamboo and see-through things are left out: the view goes past them.

const CELL = 0.2, B = 16; // a block is 16 x 16 x 16 cells, made only where something stands
const LOW = -4, HIGH = 44;
const STILL = /^(static|pond|waterfall|legendShrine|wishTree|burner|shennong|bell|drum|stoneLantern|corner|thousandArm|goldenBoy|jadeGirl|guanyinDragon|lapisBuddha|ksitigarbha|arhats|guandi|lampBank|[a-zA-Z]*Altar)/;
const solid = (m: THREE.Material) => m.visible && m.depthWrite && !(m.transparent && m.opacity < 0.6) && !m.userData.leafy;

export class Solids {
  ready = false; triangles = 0;
  private nx: number; private ny: number; private blocks: (Uint8Array | undefined)[]; private min: number;

  constructor(radius: number, private groundY: (x: number, z: number) => number) {
    this.min = -radius; this.nx = Math.ceil((radius * 2) / CELL / B); this.ny = Math.ceil((HIGH - LOW) / CELL / B); this.blocks = new Array(this.nx * this.nx * this.ny);
  }

  /** the work, handed out in small pieces */
  *build(scene: THREE.Object3D): Generator<void> {
    const v = [0, 1, 2].map(() => new THREE.Vector3()), m = new THREE.Matrix4(), q = new THREE.Matrix4(), meshes: THREE.InstancedMesh[] = [];
    for (const root of scene.children) if (STILL.test(root.name)) root.traverse((o) => { const x = o as THREE.InstancedMesh; if (x.isMesh && x.geometry.attributes.position && [x.material].flat().every(solid)) meshes.push(x); });
    for (const x of meshes) {
      const g = x.geometry, p = g.attributes.position, ix = g.index, end = ix ? ix.count : p.count; x.updateWorldMatrix(true, false);
      for (let k = 0; k < (x.isInstancedMesh ? x.count : 1); k++) {
        m.copy(x.matrixWorld); if (x.isInstancedMesh) { x.getMatrixAt(k, q); m.multiply(q); }
        for (let i = 0; i + 2 < end; i += 3) {
          for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j).applyMatrix4(m);
          this.fill(v[0].x, v[0].y, v[0].z, v[1].x, v[1].y, v[1].z, v[2].x, v[2].y, v[2].z); if (++this.triangles % 400 === 0) yield;
        }
      }
    }
    this.ready = true;
  }
  /** build while the visitor is already walking about: at most a few milliseconds at a time */
  buildQuietly(scene: THREE.Object3D, done?: () => void) {
    const work = this.build(scene), step = () => { const t = performance.now(); while (performance.now() - t < 5) if (work.next().done) { done?.(); return; } setTimeout(step, 4); }; setTimeout(step, 0);
  }

  /** halve the longest side until the piece is as small as a cell */
  private fill(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number) {
    const ab = (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2, bc = (bx - cx) ** 2 + (by - cy) ** 2 + (bz - cz) ** 2, ca = (cx - ax) ** 2 + (cy - ay) ** 2 + (cz - az) ** 2, most = Math.max(ab, bc, ca);
    if (!(most > CELL * CELL)) { this.set((ax + bx + cx) / 3, (ay + by + cy) / 3, (az + bz + cz) / 3); return; }
    if (most > 9e4) return; // not a thing that stands in the temple
    if (most === ab) { const x = (ax + bx) / 2, y = (ay + by) / 2, z = (az + bz) / 2; this.fill(ax, ay, az, x, y, z, cx, cy, cz); this.fill(x, y, z, bx, by, bz, cx, cy, cz); }
    else if (most === bc) { const x = (bx + cx) / 2, y = (by + cy) / 2, z = (bz + cz) / 2; this.fill(ax, ay, az, bx, by, bz, x, y, z); this.fill(ax, ay, az, x, y, z, cx, cy, cz); }
    else { const x = (cx + ax) / 2, y = (cy + ay) / 2, z = (cz + az) / 2; this.fill(ax, ay, az, bx, by, bz, x, y, z); this.fill(x, y, z, bx, by, bz, cx, cy, cz); }
  }
  private at(x: number, y: number, z: number, make: boolean): [Uint8Array, number] | null {
    const i = Math.floor((x - this.min) / CELL), j = Math.floor((y - LOW) / CELL), k = Math.floor((z - this.min) / CELL), I = i >> 4, J = j >> 4, K = k >> 4;
    if (I < 0 || J < 0 || K < 0 || I >= this.nx || J >= this.ny || K >= this.nx) return null;
    const n = (I * this.nx + K) * this.ny + J; let b = this.blocks[n]; if (!b) { if (!make) return null; b = this.blocks[n] = new Uint8Array(512); }
    return [b, ((i & 15) << 8) | ((j & 15) << 4) | (k & 15)];
  }
  private set(x: number, y: number, z: number) { const c = this.at(x, y, z, true); if (c) c[0][c[1] >> 3] |= 1 << (c[1] & 7); }
  hit(x: number, y: number, z: number) { const c = this.at(x, y, z, false); return !!c && (c[0][c[1] >> 3] & (1 << (c[1] & 7))) !== 0; }
  /** room for the camera itself, with a little to spare */
  roomy(x: number, y: number, z: number, r = 0.22) {
    return !(this.hit(x, y, z) || this.hit(x + r, y, z) || this.hit(x - r, y, z) || this.hit(x, y + r, z) || this.hit(x, y - r, z) || this.hit(x, y, z + r) || this.hit(x, y, z - r));
  }
  /**
   * How far the camera can go from `f` along `dir` (a unit vector). A post, a trunk or a rail, with open air on both
   * sides of it, does not count, or the view would jump at every pillar; a wall, a roof or a statue does.
   */
  free(f: THREE.Vector3, dir: THREE.Vector3, max: number) {
    const step = 0.12, W = 0.5, h = Math.hypot(dir.x, dir.z) || 1, sx = -dir.z / h, sz = dir.x / h, ux = -dir.x * dir.y / h, uy = h, uz = -dir.z * dir.y / h;
    const wide = (x: number, y: number, z: number, ox: number, oy: number, oz: number) => { for (let s = -0.36; s <= 0.37; s += 0.12) if (this.hit(x + ox * W + dir.x * s, y + oy * W + dir.y * s, z + oz * W + dir.z * s)) return true; return false; };
    let d = max;
    for (let s = 0.2; s < max; s += step) {
      const x = f.x + dir.x * s, y = f.y + dir.y * s, z = f.z + dir.z * s; if (!this.hit(x, y, z)) continue;
      if ((wide(x, y, z, sx, 0, sz) || wide(x, y, z, -sx, 0, -sz)) && (wide(x, y, z, ux, uy, uz) || wide(x, y, z, -ux, -uy, -uz))) { d = s - 0.25; break; }
    }
    while (d > 0.3 && !this.roomy(f.x + dir.x * d, Math.max(f.y + dir.y * d, this.groundY(f.x + dir.x * d, f.z + dir.z * d) + 0.35), f.z + dir.z * d)) d -= 0.1;
    return Math.max(0, d);
  }
  info() { return { ready: this.ready, triangles: this.triangles, blocks: this.blocks.filter(Boolean).length }; }
}
