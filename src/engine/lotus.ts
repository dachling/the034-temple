import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M } from './architecture';

/**
 * 小莲 Little Lotus: a small lotus sprite who floats beside the visitor.
 * One merged, vertex-coloured mesh on the shared roofGold material (vertex colours, double-sided),
 * so the whole guide costs a single draw call and casts no shadow (no extra shadow-pass calls).
 */
export class LittleLotus {
  readonly group = new THREE.Group();
  readonly mesh: THREE.Mesh;
  readonly triangles: number;
  /** true when the visitor asked the system for less motion: no bobbing or swaying, no lag */
  get reduced() { return this._reduced; }
  set reduced(on: boolean) { this._reduced = on; if (on) { this.mesh.position.y = 0; this.mesh.rotation.z = 0; } }
  private _reduced = false;
  private placed = false;
  private tmp = new THREE.Vector3();

  constructor() {
    const parts: THREE.BufferGeometry[] = [];
    const add = (g: THREE.BufferGeometry, color: number, m: THREE.Matrix4) => {
      g.applyMatrix4(m);
      const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      parts.push(g);
    };
    const mat = (p: [number, number, number], r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]) =>
      new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], 'YXZ')), new THREE.Vector3(...s));
    // two floating leaves under the flower
    for (const side of [-1, 1]) add(new THREE.SphereGeometry(1, 10, 6), 0x5f9e4f, mat([side * 0.13, -0.05, 0], [0, 0, side * 0.25], [0.15, 0.022, 0.1]));
    // outer ring of eight petals, inner ring of six lighter ones, each a flattened sphere leaning out
    const ring = (n: number, r: number, lean: number, len: number, color: number, off: number) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + off;
        add(new THREE.SphereGeometry(1, 8, 6), color, mat([Math.sin(a) * r, len * 0.75, Math.cos(a) * r], [lean, a, 0], [0.055, len, 0.022]));
      }
    };
    ring(8, 0.075, 0.75, 0.11, 0xec8fae, 0);
    ring(6, 0.045, 0.4, 0.1, 0xf8c4d3, Math.PI / 6);
    // the round friendly face rising from the flower, with a little golden seed-pod crown
    add(new THREE.SphereGeometry(0.085, 16, 12), 0xfff1df, mat([0, 0.2, 0]));
    add(new THREE.CylinderGeometry(0.03, 0.022, 0.025, 12), 0xe2b84f, mat([0, 0.295, 0]));
    for (const s of [-1, 1]) {
      add(new THREE.SphereGeometry(0.011, 8, 6), 0x3a2a22, mat([s * 0.03, 0.212, 0.078]));                 // eyes
      add(new THREE.SphereGeometry(0.014, 8, 6), 0xf3a6b5, mat([s * 0.05, 0.185, 0.068], [0, 0, 0], [1, 0.6, 0.4])); // cheeks
    }
    add(new THREE.TorusGeometry(0.018, 0.004, 4, 10, Math.PI), 0x8a3a2e, mat([0, 0.186, 0.083], [0, 0, Math.PI]));   // smile
    // a pale golden halo ring behind the head
    add(new THREE.TorusGeometry(0.13, 0.006, 4, 32), 0xffe08a, mat([0, 0.21, -0.05]));
    const geo = mergeGeometries(parts, false)!;
    parts.forEach((g) => g.dispose());
    this.mesh = new THREE.Mesh(geo, M.roofGold);
    this.mesh.castShadow = false; this.mesh.receiveShadow = false;
    this.mesh.name = 'littleLotus';
    this.triangles = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    this.group.add(this.mesh);
    this.group.scale.setScalar(1.5);
    this.group.visible = false;
  }

  show(on: boolean) { this.group.visible = on; if (!on) this.placed = false; }

  /** Float at the visitor's right shoulder, turned towards the camera so the face is seen. */
  update(dt: number, now: number, pos: THREE.Vector3, yaw: number, camera: THREE.Vector3) {
    if (!this.group.visible) return;
    // facing +z the visitor's right is -x (yaw turns +z towards +x)
    const want = this.tmp.set(pos.x - Math.cos(yaw) * 0.72 + Math.sin(yaw) * 0.25, pos.y + 1.3, pos.z + Math.sin(yaw) * 0.72 + Math.cos(yaw) * 0.25);
    // snap after a teleport (and always with reduced motion); glide when walking
    if (!this.placed || this._reduced || this.group.position.distanceToSquared(want) > 9) { this.group.position.copy(want); this.placed = true; }
    else this.group.position.lerp(want, Math.min(1, dt * 4));
    this.mesh.position.y = this._reduced ? 0 : Math.sin(now * 1.7) * 0.05;
    this.mesh.rotation.z = this._reduced ? 0 : Math.sin(now * 1.1) * 0.08;
    this.group.rotation.y = Math.atan2(camera.x - this.group.position.x, camera.z - this.group.position.z);
  }
}
