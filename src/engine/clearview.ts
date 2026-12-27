import * as THREE from 'three';

/** Things that stand still. Everything else in the scene (people, animals) is looked at afresh each time. */
const STILL = /^(static|pond|waterfall|legendShrine|wishTree|burner|gardenPlot|shennong|bell|drum|stoneLantern|lanternString)/;
/** Never in the way: the little ones themselves, the ground, and light, see-through things. */
const SKIP = /^(littleSprites|terrain|butterflies|goldenWave|lampFlames|lampBank|spirits)/;
const CELL = 0.12;

const solid = (m: THREE.Material | THREE.Material[]) => (Array.isArray(m) ? m : [m]).some((q) => q.visible && q.depthWrite && !(q.transparent && q.opacity < 0.6));

/**
 * What stands between a camera and what it looks at. The still things near one place are drawn once into small cells,
 * so that a line of sight is a few look-ups and not a test against every triangle of the temple.
 */
export class ClearView {
  private min = new THREE.Vector3(); private n = [0, 0, 0]; private cells = new Uint8Array(0);
  private balls: { x: number; y: number; z: number; r: number }[] = [];

  /** the still things inside a box */
  still(scene: THREE.Object3D, box: THREE.Box3) {
    this.min.copy(box.min); const s = box.getSize(new THREE.Vector3()); this.n = [s.x, s.y, s.z].map((q) => Math.ceil(q / CELL)); this.cells = new Uint8Array(this.n[0] * this.n[1] * this.n[2]);
    const ball = new THREE.Sphere(), m = new THREE.Matrix4(), v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (const root of scene.children) if (STILL.test(root.name)) root.traverseVisible((o) => {
      const mesh = o as THREE.InstancedMesh; if (!mesh.isMesh || !solid(mesh.material)) return; const g = mesh.geometry, p = g.attributes.position; if (!p) return; if (!g.boundingSphere) g.computeBoundingSphere();
      for (let k = 0; k < (mesh.isInstancedMesh ? mesh.count : 1); k++) {
        m.copy(mesh.matrixWorld); if (mesh.isInstancedMesh) { const q = new THREE.Matrix4(); mesh.getMatrixAt(k, q); m.multiply(q); }
        if (!box.intersectsSphere(ball.copy(g.boundingSphere!).applyMatrix4(m))) continue;
        const end = Math.min(g.index ? g.index.count : p.count, g.drawRange.start + g.drawRange.count);
        for (let i = g.drawRange.start; i + 2 < end; i += 3) { for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(p, g.index ? g.index.getX(i + j) : i + j).applyMatrix4(m); this.fill(v[0].x, v[0].y, v[0].z, v[1].x, v[1].y, v[1].z, v[2].x, v[2].y, v[2].z); }
      }
    });
  }
  /** a triangle: halve its longest side until it is as small as a cell, leaving out what is outside the box */
  private fill(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number) {
    const { min, n } = this;
    if (Math.max(ax, bx, cx) < min.x || Math.max(ay, by, cy) < min.y || Math.max(az, bz, cz) < min.z || Math.min(ax, bx, cx) > min.x + n[0] * CELL || Math.min(ay, by, cy) > min.y + n[1] * CELL || Math.min(az, bz, cz) > min.z + n[2] * CELL) return;
    const ab = (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2, bc = (bx - cx) ** 2 + (by - cy) ** 2 + (bz - cz) ** 2, ca = (cx - ax) ** 2 + (cy - ay) ** 2 + (cz - az) ** 2, most = Math.max(ab, bc, ca);
    if (!(most > CELL * CELL)) { const i = this.cell((ax + bx + cx) / 3, (ay + by + cy) / 3, (az + bz + cz) / 3); if (i >= 0) this.cells[i] = 1; return; }
    if (most === ab) { const x = (ax + bx) / 2, y = (ay + by) / 2, z = (az + bz) / 2; this.fill(ax, ay, az, x, y, z, cx, cy, cz); this.fill(x, y, z, bx, by, bz, cx, cy, cz); }
    else if (most === bc) { const x = (bx + cx) / 2, y = (by + cy) / 2, z = (bz + cz) / 2; this.fill(ax, ay, az, bx, by, bz, x, y, z); this.fill(ax, ay, az, x, y, z, cx, cy, cz); }
    else { const x = (cx + ax) / 2, y = (cy + ay) / 2, z = (cz + az) / 2; this.fill(ax, ay, az, bx, by, bz, x, y, z); this.fill(x, y, z, bx, by, bz, cx, cy, cz); }
  }
  private cell(x: number, y: number, z: number) { const { min, n } = this, i = Math.floor((x - min.x) / CELL), j = Math.floor((y - min.y) / CELL), k = Math.floor((z - min.z) / CELL); return i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2] ? -1 : (i * n[1] + j) * n[2] + k; }

  /** the people and animals near a place now, each part of a body as a ball; `not` is left out */
  moving(scene: THREE.Object3D, at: THREE.Vector3, reach: number, not: THREE.Object3D) {
    this.balls.length = 0; const ball = new THREE.Sphere();
    for (const root of scene.children) if (root !== not && !STILL.test(root.name) && !SKIP.test(root.name)) root.traverseVisible((o) => {
      const mesh = o as THREE.InstancedMesh; if (!mesh.isMesh || mesh.isInstancedMesh || !solid(mesh.material) || !mesh.geometry.attributes.position) return; if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
      ball.copy(mesh.geometry.boundingSphere!).applyMatrix4(mesh.matrixWorld); if (ball.radius < 1.3 && ball.center.distanceTo(at) < reach) this.balls.push({ x: ball.center.x, y: ball.center.y, z: ball.center.z, r: ball.radius * 0.75 });
    });
  }
  /** room for the camera itself */
  roomy(x: number, y: number, z: number) {
    for (const [i, j, k] of [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const c = this.cell(x + i * 0.2, y + j * 0.2, z + k * 0.2); if (c >= 0 && this.cells[c]) return false; }
    return !this.balls.some((b) => Math.hypot(b.x - x, b.y - y, b.z - z) < b.r + 0.3);
  }
  /** nothing between the eye and a small thing (its own surroundings, the ground or a leaf, do not count) */
  clear(e: THREE.Vector3, x: number, y: number, z: number) {
    const dx = x - e.x, dy = y - e.y, dz = z - e.z, d = Math.hypot(dx, dy, dz), far = d - 0.32;
    for (let s = 0.1; s < far; s += CELL * 0.8) { const c = this.cell(e.x + (dx / d) * s, e.y + (dy / d) * s, e.z + (dz / d) * s); if (c >= 0 && this.cells[c]) return false; }
    return !this.balls.some((b) => { const t = Math.max(0, Math.min(far, ((b.x - e.x) * dx + (b.y - e.y) * dy + (b.z - e.z) * dz) / d)); return Math.hypot(e.x + (dx / d) * t - b.x, e.y + (dy / d) * t - b.y, e.z + (dz / d) * t - b.z) < b.r; });
  }
}
