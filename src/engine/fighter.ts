import * as THREE from 'three';
import type { Sculptor, V3 } from './statue';

// The moving body shared by the duelling chefs (chefs.ts) and the bamboo-forest swordsmen (bambooduel.ts): fourteen bones,
// one skinned mesh per person. A stance says where the hands, feet, hips and held things are; elbows and knees follow.

/** h hips [side, height, fore] (standing 0.9) · t body [turn, lean, tilt] · lf rf feet · lh rh hands from mid-chest · b which way the
 *  right-hand tool points · l the left-hand one, lu where its open side faces · hd head [turn, nod] · k how busily the hands stir */
export interface Stance { h: V3; t: V3; lf: V3; rf: V3; lh: V3; rh: V3; b: V3; l: V3; lu: V3; hd: [number, number]; k: number }
/** pieces are sculpted round these joints: limbs hang straight down from theirs; held things are gripped at the origin and run along +y */
export const B = { hips: 0, chest: 1, head: 2, uaL: 3, faL: 4, uaR: 5, faR: 6, thL: 7, shL: 8, thR: 9, shR: 10, right: 11, left: 12, tails: 13 }, NB = 14;
/** sculptor id for a skirt or apron, whose weight is shared between hips and legs */
export const SKIRT = 50;
export const UA = 0.3, FA = 0.27, TH = 0.44, SH = 0.43, SHY = 0.42, SHX = 0.19, HX = 0.095, NECK = 0.56; // metres; the chest joint is 0.1 above the hips
export interface Body { mesh: THREE.SkinnedMesh; bones: THREE.Bone[]; swing?: number }

/** turn the sculpted pieces into one skinned mesh with its bones */
export function skinned(s: Sculptor, name: string): Body {
  const still = s.mesh(name), g = still.geometry, id = g.attributes.aId, p = g.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const b = id.getX(i); if (b < SKIRT) { si[i * 4] = b; sw[i * 4] = 1; continue; } const x = p.getX(i), y = p.getY(i), leg = THREE.MathUtils.smoothstep(-y, 0.02, 0.42) * 0.86, l = THREE.MathUtils.smoothstep(x, -0.16, 0.16), low = THREE.MathUtils.smoothstep(-y, 0.42, 0.72) * 0.3; si.set([B.hips, B.thL, B.thR, l > 0.5 ? B.shL : B.shR], i * 4); sw.set([1 - leg, leg * l * (1 - low), leg * (1 - l) * (1 - low), leg * low], i * 4); }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const bones = Array.from({ length: NB }, () => new THREE.Bone()), mesh = new THREE.SkinnedMesh(g, still.material); bones.forEach((b) => { b.matrixAutoUpdate = false; mesh.add(b); });
  mesh.bind(new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), new THREE.Matrix4()); mesh.name = name; mesh.frustumCulled = false; mesh.castShadow = true; return { mesh, bones };
}

const V = () => new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), qc = new THREE.Quaternion(), m = new THREE.Matrix4(), e0 = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
const chest = V(), hips = V(), a = V(), b = V(), c = V(), d = V(), x = V(), y = V(), z = V(), pole = V(), J = V();
const set = (w: Body, i: number, at: THREE.Vector3, q: THREE.Quaternion) => { w.bones[i].matrix.compose(at, q, one); };
/** a bone hanging from `at` whose -y runs to `to`, its bending plane facing `front` */
const aim = (w: Body, i: number, at: THREE.Vector3, to: THREE.Vector3, front: THREE.Vector3) => { y.copy(at).sub(to).normalize(); x.crossVectors(y, front).normalize(); z.crossVectors(x, y); m.makeBasis(x, y, z); q0.setFromRotationMatrix(m); set(w, i, at, q0); };
/** two-bone reach from A towards T, the joint J pushed towards `pole`; the end actually reached is left in d */
const reach = (A: THREE.Vector3, T: THREE.Vector3, l1: number, l2: number) => { d.copy(T).sub(A); const D = Math.min(l1 + l2 - 0.004, Math.max(0.12, d.length())); d.setLength(D); const k = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)); x.copy(d).normalize(); J.copy(pole).addScaledVector(x, -pole.dot(x)).normalize().multiplyScalar(h).addScaledVector(x, k).add(A); d.add(A); };
/** a held thing: +y along `way`, its open side as near `open` as it can be */
const hold = (w: Body, i: number, at: THREE.Vector3, way: V3, open: V3) => { y.set(...way).normalize(); z.set(...open); z.addScaledVector(y, -z.dot(y)); if (z.lengthSq() < 1e-4) z.set(1, 0, 0).addScaledVector(y, -y.x); z.normalize(); x.crossVectors(y, z); m.makeBasis(x, y, z); q0.setFromRotationMatrix(m); set(w, i, at, q0); };

/** put a body into a stance. t: seconds, for breath, sway and stirring; ph0 keeps two people out of step */
export function solve(w: Body, P: Stance, t: number, dt: number, ph0 = 0) {
  const ph = t * (P.k > 1.2 ? 7 : 5.2) + ph0, k = P.k; w.swing = (w.swing ?? 0) + (Math.min(1, Math.hypot(P.t[0], P.t[1])) - (w.swing ?? 0)) * Math.min(1, dt * 6);
  hips.set(P.h[0], P.h[1] + Math.sin(t * 1.9 + ph0) * 0.005 - 0.012 * k * Math.abs(Math.sin(ph * 0.5)), P.h[2]); q0.setFromEuler(e0.set(P.t[1] * 0.32, P.t[0] * 0.35, P.t[2] * 0.4, 'YXZ')); set(w, B.hips, hips, q0); chest.set(0, 0.1, 0).applyQuaternion(q0).add(hips); qc.setFromEuler(e0.set(P.t[1], P.t[0] + 0.07 * k * Math.sin(ph), P.t[2], 'YXZ')); set(w, B.chest, chest, qc);
  c.set(0, NECK, 0.01).applyQuaternion(qc).add(chest); q1.setFromEuler(e0.set(P.t[1] * 0.35 + P.hd[1], P.t[0] * 0.35 + P.hd[0], P.t[2] * 0.4, 'YXZ')); set(w, B.head, c, q1); set(w, B.tails, hips, q0.setFromEuler(e0.set(-0.08 - 0.3 * w.swing, P.t[0] * 0.3, Math.sin(t * 2.4) * 0.07, 'YXZ')));
  for (const e of [1, -1]) {
    const L = e > 0, r = Math.min(1, k); a.set(e * SHX, SHY, 0).applyQuaternion(qc).add(chest); b.set(...(L ? P.lh : P.rh)); b.y += 0.32; if (L) b.z += 0.035 * k * Math.sin(ph); else { b.x += 0.06 * r * Math.sin(ph); b.z += 0.045 * r * Math.cos(ph); }
    b.applyQuaternion(qc).add(chest); pole.set(e * 0.55, -0.75, -0.45).applyQuaternion(qc); reach(a, b, UA, FA); b.copy(d); c.copy(J); pole.set(0, 0, 1).applyQuaternion(qc); aim(w, L ? B.uaL : B.uaR, a, c, pole); aim(w, L ? B.faL : B.faR, c, b, pole); b.add(a.copy(b).sub(c).setLength(0.075)); if (L) hold(w, B.left, b, P.l, P.lu); else hold(w, B.right, b, P.b, [0, 0.2, 1]);
    a.set(e * HX, -0.02, 0).applyQuaternion(q0.setFromEuler(e0.set(0, P.t[0] * 0.35, P.t[2] * 0.4))).add(hips); const f = L ? P.lf : P.rf; b.set(f[0], f[1] + 0.055, f[2]); pole.set(e * (0.28 + Math.min(0.6, Math.abs(f[0]) * 0.9)), 0.1, 1); reach(a, b, TH, SH); b.copy(d); c.copy(J); pole.set(e * 0.25, 0, 1); aim(w, L ? B.thL : B.thR, a, c, pole); aim(w, L ? B.shL : B.shR, c, b, pole);
  }
  w.mesh.updateMatrixWorld(true); w.mesh.skeleton.update();
}
