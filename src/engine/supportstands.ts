import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './figure';
import { Tex } from './textures';

/** Small lacquered stands with a golden lotus, one beside each thank-you scene; a tap on one opens its page. */
export class SupportStands {
  group = new THREE.Group(); private mesh: THREE.InstancedMesh; private bloom: THREE.InstancedMesh; private tags: (THREE.Sprite | null)[]; private ray = new THREE.Raycaster(); private m = new THREE.Matrix4();
  constructor(public places: { id: string; x: number; y: number; z: number; yaw: number }[]) {
    this.group.name = 'supportStands'; const part = (g: THREE.BufferGeometry, hue: number, y: number, x = 0, z = 0) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); paint(n, hue); n.translate(x, y, z); return n; };
    const body = mergeGeometries([part(new THREE.CylinderGeometry(0.2, 0.26, 0.08, 8), 0x3a2418, 0.04), part(new THREE.CylinderGeometry(0.07, 0.1, 0.5, 8), 0x7a1f1a, 0.33), part(new THREE.BoxGeometry(0.42, 0.26, 0.3), 0x8f241d, 0.7), part(new THREE.BoxGeometry(0.46, 0.035, 0.34), 0xd9a83a, 0.565), part(new THREE.BoxGeometry(0.46, 0.035, 0.34), 0xd9a83a, 0.845), part(new THREE.SphereGeometry(0.05, 10, 8).scale(1, 1, 0.3), 0xf3cf6a, 0.71, -0.03, 0.152), part(new THREE.SphereGeometry(0.05, 10, 8).scale(1, 1, 0.3), 0xf3cf6a, 0.71, 0.03, 0.152), part(new THREE.ConeGeometry(0.075, 0.09, 4).rotateX(Math.PI).scale(1, 1, 0.3), 0xf3cf6a, 0.66, 0, 0.152)]);
    const petals: THREE.BufferGeometry[] = []; for (const [n, tilt, r] of [[8, 1.05, 0.05], [6, 0.55, 0.03]]) for (let i = 0; i < n; i++) petals.push(part(new THREE.SphereGeometry(0.075, 7, 6).scale(0.5, 1.15, 0.22).translate(0, 0.075, 0).rotateX(tilt).translate(0, 0, r).rotateY((i / n) * Math.PI * 2 + tilt), 0xffd678, 0.87));
    this.mesh = new THREE.InstancedMesh(body, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.15 }), places.length); this.bloom = new THREE.InstancedMesh(mergeGeometries(petals), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: 0xffa83a, emissiveIntensity: 0.55 }), places.length);
    places.forEach((p, i) => { this.m.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z); this.mesh.setMatrixAt(i, this.m); this.bloom.setMatrixAt(i, this.m); }); this.mesh.castShadow = true; this.mesh.computeBoundingSphere(); this.bloom.computeBoundingSphere(); this.group.add(this.mesh, this.bloom); this.tags = places.map(() => null);
  }
  names(f: ((id: string) => string) | null) { this.places.forEach((p, i) => { const old = this.tags[i]; if (old) { old.removeFromParent(); old.material.map?.dispose(); old.material.dispose(); this.tags[i] = null; } if (!f) return; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.label(f(p.id), 'rgba(110,28,22,0.92)', '#ffe9b8'), transparent: true, depthWrite: false })); s.scale.set(1.9, 0.356, 1); s.position.set(p.x, p.y + 1.35, p.z); s.renderOrder = 9; s.visible = false; this.group.add(s); this.tags[i] = s; }); }
  /** the glow breathes; a stand's name shows when somebody is near. Gives the nearest stand within reach. */
  update(t: number, me: THREE.Vector3, calm: boolean, quiet = false) { (this.bloom.material as THREE.MeshStandardMaterial).emissiveIntensity = calm ? 0.55 : 0.55 + 0.25 * Math.sin(t * 1.6); let near: string | null = null, best = 3.2; this.places.forEach((p, i) => { const d = Math.hypot(p.x - me.x, p.z - me.z) + Math.abs(p.y - me.y) * 0.5; if (this.tags[i]) this.tags[i]!.visible = d < 6 && !quiet; if (d < best) { best = d; near = p.id; } }); return near as string | null; }
  /** which stand a tap falls on (a little generous for fingers), if nothing else is asked for */
  hit(x: number, y: number, cam: THREE.Camera): string | null { this.ray.setFromCamera(new THREE.Vector2(x, y), cam); let got: string | null = null, far = 14; for (const p of this.places) { const c = new THREE.Vector3(p.x, p.y + 0.6, p.z), d = c.distanceTo(this.ray.ray.origin); if (d < far && this.ray.ray.distanceToPoint(c) < 0.42) { far = d; got = p.id; } } return got; }
}

/** A tall ring of golden light that spreads from the middle of the temple to the dome. */
export class GoldenWave {
  mesh: THREE.Mesh; private u = { k: { value: 0 }, t: { value: 0 } };
  constructor(x: number, z: number) {
    this.mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 96, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.u, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; uniform float k, t; void main(){ float h = v.y, w = 0.75 + 0.25 * sin(v.x * 75.4 + t * 1.5) * sin(v.x * 188.5 - t * 1.1 + h * 5.0); float a = (pow(1.0 - h, 1.6) * 0.8 + exp(-h * 26.0) * 0.5) * w * k; gl_FragColor = vec4(vec3(1.0, 0.72, 0.2) * a * 1.15, min(0.8, a * 0.6)); }' })); this.mesh.position.set(x, -0.3, z); this.mesh.visible = false; this.mesh.frustumCulled = false; this.mesh.name = 'goldenWave';
  }
  /** `s`: 0 to 1 across the temple; anything else hides it */
  set(s: number, t: number, calm: boolean) { const on = s > 0 && s < 1; this.mesh.visible = on; if (!on) return; const r = 2 + 92 * s; this.mesh.scale.set(r, 24, r); this.u.t.value = t; this.u.k.value = Math.min(1, s * 8) * (1 - THREE.MathUtils.smoothstep(s, 0.75, 1)) * (calm ? 0.45 : 1); }
}
