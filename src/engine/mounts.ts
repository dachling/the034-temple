import * as THREE from 'three';
import { anim } from './legends';
import { GLOSS, MATTE, cloth, paint, type Ring } from './figure';
import type { Mount } from './immortals';

// More sacred animals for the legendary guests: dragon, phoenix, qilin, horse, ox and the black tortoise with its serpent.
// Like the deer, crane and tiger in immortals.ts, each faces +z and moves in two or three merged pieces.

export type BeastKind = 'dragon' | 'phoenix' | 'qilin' | 'horse' | 'ox' | 'tortoise';
type Tint = Parameters<typeof paint>[1];
type V3 = [number, number, number];

export function beast(kind: BeastKind, main: number, accent: number): Mount {
  const g = anim(new THREE.Group()), limbs = [anim(new THREE.Group()), anim(new THREE.Group())], C = (n: number) => new THREE.Color(n);
  const A = C(main), B = C(accent), ink = C(0x15101a), white = C(0xfffaf0), gold = C(0xe0b252), pale = A.clone().lerp(white, 0.6);
  const add = (p: THREE.Object3D, geo: THREE.BufferGeometry, t: Tint, at: V3 = [0, 0, 0], mat: THREE.Material = MATTE) => { const m = new THREE.Mesh(paint(geo, t), mat); m.position.set(...at); m.castShadow = true; p.add(m); return m; };
  const ball = (p: THREE.Object3D, r: number, t: Tint, at: V3, s: V3 = [1, 1, 1], mat: THREE.Material = MATTE) => { const m = add(p, new THREE.SphereGeometry(r, 13, 9), t, at, mat); m.scale.set(...s); return m; };
  const limb = (p: THREE.Object3D, pts: V3[], radii: number[], t: Tint, seg = 14, mat: THREE.Material = MATTE) => { const cv = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), n = 9, geo = new THREE.TubeGeometry(cv, seg, 1, n), q = geo.attributes.position, m = new THREE.Vector3(); for (let j = 0; j <= seg; j++) { cv.getPointAt(j / seg, m); const u = (j / seg) * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(u)), r = THREE.MathUtils.lerp(radii[i], radii[i + 1], u - i); for (let h = 0; h <= n; h++) { const k = j * (n + 1) + h; q.setXYZ(k, m.x + (q.getX(k) - m.x) * r, m.y + (q.getY(k) - m.y) * r, m.z + (q.getZ(k) - m.z) * r); } } geo.computeVertexNormals(); return add(p, geo, t, [0, 0, 0], mat); };
  const eyes = (x: number, y: number, z: number, r = 0.022) => { for (const s of [-1, 1]) { ball(g, r, ink, [s * x, y, z], [0.7, 1.1, 1], GLOSS); ball(g, r * 0.3, white, [s * (x + r * 0.5), y + r * 0.45, z + r * 0.55], [1, 1, 1], GLOSS); } };
  const scaly = (k = 1): Tint => (x, y, z, c) => { const s = Math.sin(z * 46 * k) * Math.sin((x + y) * 40 * k); c.copy(A).lerp(s > 0.35 ? pale : B, s > 0.35 ? 0.35 : 0.18); };

  if (kind === 'phoenix') {
    const trunk = cloth([[0.46, 0.05, 0.05], [0.3, 0.17, 0.16], [0, 0.24, 0.2], [-0.34, 0.16, 0.13], [-0.56, 0.05, 0.04]], { seg: 18, rows: 14 }); trunk.rotateX(Math.PI / 2); add(g, trunk, (x, y, z, c) => { c.copy(A).lerp(B, 0.35 + 0.35 * Math.sin(z * 30) * Math.sin((x + y) * 26)); });
    limb(g, [[0, 0.02, 0.4], [0, 0.2, 0.6], [0, 0.42, 0.62], [0, 0.56, 0.72]], [0.11, 0.075, 0.06, 0.075], (_x, y, _z, c) => { c.copy(A).lerp(gold, y > 0.3 ? 0.5 : 0); }); ball(g, 0.09, A, [0, 0.6, 0.76], [0.85, 0.9, 1.1]); const bill = add(g, new THREE.ConeGeometry(0.026, 0.14, 7), gold, [0, 0.585, 0.9], GLOSS); bill.rotation.x = Math.PI / 2 + 0.25; eyes(0.07, 0.62, 0.8, 0.016);
    for (let i = 0; i < 3; i++) { limb(g, [[0, 0.66, 0.74], [(i - 1) * 0.05, 0.8, 0.7], [(i - 1) * 0.12, 0.88, 0.6]], [0.012, 0.01, 0.012], gold, 8); ball(g, 0.026, B, [(i - 1) * 0.12, 0.89, 0.6]); }
    for (let i = 0; i < 5; i++) { const s = (i - 2) / 2, hue = [B, gold, A, gold, B][i]; limb(g, [[s * 0.05, 0.02, -0.5], [s * 0.2, 0.06, -0.95], [s * 0.42, -0.1 - Math.abs(s) * 0.05, -1.45], [s * 0.6, -0.02, -1.95]], [0.04, 0.05, 0.035, 0.02], (_x, _y, z, c) => { c.copy(hue).lerp(A, 0.5 + 0.4 * Math.sin(z * 22)); }, 16); ball(g, 0.085, gold, [s * 0.6, -0.02, -1.98], [1, 0.3, 1.5]); ball(g, 0.05, C(0x2f8d86), [s * 0.6, 0.01, -1.98], [1, 0.3, 1.4]); }
    limbs.forEach((w, k) => { const s = k ? 1 : -1; w.position.set(s * 0.17, 0.08, 0.08); g.add(w); for (let i = 0; i < 11; i++) { const u = i / 10, len = 0.44 + 0.32 * Math.sin(u * 2.4), f = new THREE.SphereGeometry(1, 8, 6); f.scale(0.078, 0.014, len / 2); f.translate(0, 0, -len / 2); f.rotateY(s * -(0.05 + u * u * 0.95)); add(w, f, (_x, _y, z, c) => { const t = -z / len; c.copy(A).lerp(t < 0.45 ? gold : B, t < 0.45 ? 0.6 : THREE.MathUtils.clamp((t - 0.4) * 1.8, 0, 1)); }, [s * (0.06 + u * 1.12), 0.04 * Math.sin(u * 3), 0.16 - u * 0.05]); } limb(w, [[0, 0, 0.1], [s * 0.4, 0.05, 0.22], [s * 0.85, 0.04, 0.16], [s * 1.22, 0, 0.06]], [0.05, 0.045, 0.035, 0.02], gold); });
    return { g, seat: 0.28, limbs, wings: true };
  }
  if (kind === 'dragon') {
    const path: V3[] = [[0, 0.62, 1.05], [0, 0.42, 0.72], [0.02, 0.06, 0.42], [0, 0, 0], [-0.24, -0.02, -0.5], [0.12, 0.02, -1.0], [0.34, 0.1, -1.45], [0, 0.22, -1.95], [-0.22, 0.36, -2.3]];
    limb(g, path, [0.12, 0.135, 0.18, 0.21, 0.2, 0.17, 0.13, 0.08, 0.02], scaly(), 60); limb(g, path.map(([x, y, z]) => [x, y - 0.035, z + 0.02] as V3), [0.1, 0.125, 0.165, 0.193, 0.183, 0.15, 0.11, 0.065, 0.015], (_x, _y, z, c) => { c.set(0xf6e8c0).multiplyScalar(0.92 + 0.08 * Math.sin(z * 60)); }, 50);
    const cv = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p))); for (let i = 1; i < 26; i++) { if (i > 8 && i < 13) continue; const p = cv.getPointAt(i / 27), h = 0.13 * (1 - i / 40); const f = add(g, new THREE.ConeGeometry(0.045, h * 1.5, 5), B, [p.x, p.y + 0.19 * (1 - i / 30) + h * 0.3, p.z]); f.rotation.x = -0.6; f.scale.x = 0.5; }
    ball(g, 0.17, A, [0, 0.72, 1.12], [0.95, 0.85, 1.05]); ball(g, 0.11, A, [0, 0.68, 1.32], [1, 0.62, 1.35]); ball(g, 0.1, pale, [0, 0.61, 1.27], [0.9, 0.42, 1.3]); for (const s of [-1, 1]) {
      ball(g, 0.036, pale, [s * 0.05, 0.725, 1.43]); ball(g, 0.05, white, [s * 0.1, 0.8, 1.19], [0.8, 1, 0.9], GLOSS); ball(g, 0.026, ink, [s * 0.122, 0.802, 1.222], [0.7, 1.1, 0.8], GLOSS); limb(g, [[s * 0.08, 0.86, 1.06], [s * 0.17, 1.03, 0.95], [s * 0.2, 1.2, 0.88], [s * 0.16, 1.34, 0.86]], [0.03, 0.024, 0.018, 0.006], gold, 12); limb(g, [[s * 0.18, 1.08, 0.93], [s * 0.27, 1.16, 0.95], [s * 0.31, 1.26, 0.93]], [0.018, 0.014, 0.005], gold, 7);
      limb(g, [[s * 0.07, 0.68, 1.43], [s * 0.24, 0.7, 1.5], [s * 0.38, 0.58, 1.38], [s * 0.5, 0.64, 1.22]], [0.012, 0.01, 0.008, 0.003], B, 16); for (let i = 0; i < 4; i++) limb(g, [[s * 0.13, 0.76 - i * 0.05, 1.05], [s * (0.26 + i * 0.01), 0.8 - i * 0.07, 0.9], [s * (0.3 - i * 0.02), 0.82 - i * 0.1, 0.72]], [0.04, 0.035, 0.005], B, 8); }
    ball(g, 0.075, B, [-0.22, 0.38, -2.36], [0.6, 1.5, 1.2]); limb(g, [[0, 0.55, 1.28], [0, 0.42, 1.3], [0, 0.32, 1.24]], [0.035, 0.03, 0.005], B, 8);
    limbs.forEach((l, k) => { g.add(l); const z = k ? 0.42 : -0.55; l.position.set(0, -0.02, z); for (const s of [-1, 1]) { limb(l, [[s * 0.14, 0, 0], [s * 0.34, -0.12, 0.04], [s * 0.3, -0.3, 0.12]], [0.075, 0.06, 0.04], A, 9); for (const j of [-1, 0, 1]) limb(l, [[s * 0.3, -0.3, 0.12], [s * 0.3 + j * 0.05, -0.33, 0.2], [s * 0.3 + j * 0.065, -0.39, 0.23]], [0.024, 0.018, 0.003], gold, 6); } });
    return { g, seat: 0.2, limbs, wings: false };
  }
  if (kind === 'tortoise') {
    const y = 0.36, plates: Tint = (x, py, z, c) => { const a = Math.sin(x * 15) * Math.sin(z * 13 + (Math.floor(x * 4.8) & 1) * 1.57); c.copy(A).lerp(a > 0.55 ? B : gold, a > 0.55 ? 0.5 : Math.abs(a) < 0.08 ? 0.45 : 0); if (py < 0.01) c.copy(gold); };
    const shell = new THREE.SphereGeometry(0.62, 30, 14, 0, Math.PI * 2, 0, Math.PI / 2); shell.scale(1, 0.62, 1.22); add(g, shell, plates, [0, y, 0]); add(g, new THREE.CylinderGeometry(0.62, 0.52, 0.12, 26), C(0xcdb98a), [0, y - 0.05, 0]).scale.z = 1.2;
    limb(g, [[0, y + 0.02, 0.62], [0, y + 0.16, 0.86], [0, y + 0.34, 0.98]], [0.13, 0.1, 0.1], pale, 10); ball(g, 0.14, pale, [0, y + 0.42, 1.04], [0.95, 0.85, 1.2]); eyes(0.1, y + 0.47, 1.11, 0.024); limb(g, [[0, y, -0.68], [0, y - 0.05, -0.85], [0, y + 0.02, -0.98]], [0.06, 0.04, 0.008], pale, 6);
    limb(g, [[-0.25, y + 0.06, -0.72], [-0.7, y + 0.08, -0.2], [-0.6, y + 0.12, 0.45], [-0.1, y + 0.28, 0.6], [0.42, y + 0.2, 0.62], [0.55, y + 0.52, 0.72], [0.42, y + 0.78, 0.86]], [0.015, 0.045, 0.055, 0.055, 0.055, 0.05, 0.05], (x, _y, z, c) => { c.copy(B).lerp(gold, Math.sin((x + z) * 40) > 0.5 ? 0.7 : 0); }, 44, GLOSS); ball(g, 0.07, B, [0.41, y + 0.8, 0.91], [0.95, 0.7, 1.3], GLOSS); for (const s of [-1, 1]) ball(g, 0.013, C(0xffd34a), [0.41 + s * 0.045, y + 0.83, 0.95], [1, 1, 1], GLOSS);
    limbs.forEach((l, k) => { l.position.y = y - 0.04; g.add(l); for (const [sx, sz] of k ? [[1, 1], [-1, -1]] : [[-1, 1], [1, -1]]) { limb(l, [[sx * 0.4, 0, sz * 0.42], [sx * 0.55, -0.12, sz * 0.5], [sx * 0.56, -0.3, sz * 0.53]], [0.13, 0.12, 0.13], pale, 8); } });
    return { g, seat: y + 0.36, limbs, wings: false };
  }
  // ---- the four-legged riders' animals
  const ox = kind === 'ox', horse = kind === 'horse', legL = ox ? 0.46 : horse ? 0.66 : 0.56, w = ox ? 0.27 : horse ? 0.21 : 0.22, y = legL + w * 0.9;
  const coat: Tint = kind === 'qilin' ? scaly() : (_x, py, _z, c) => { c.copy(A).lerp(pale, THREE.MathUtils.smoothstep(-py, 0.1, 0.2) * 0.6); };
  const rings: Ring[] = [[0.6, 0.05, 0.06], [0.5, w * 0.88, w * (ox ? 1.08 : 1)], [0.2, w, w * 1.02], [-0.2, w * (ox ? 1.06 : 0.92), w * (ox ? 1.04 : 0.92)], [-0.46, w * 1.0, w * 1.04], [-0.6, 0.05, 0.06]]; const trunk = cloth(rings, { seg: 26, rows: 24 }); trunk.rotateX(Math.PI / 2); add(g, trunk, coat, [0, y, 0]);
  limbs.forEach((l, k) => { l.position.y = y - 0.05; g.add(l); for (const [sx, sz] of k ? [[1, 1], [-1, -1]] : [[-1, 1], [1, -1]]) { const x = sx * w * 0.64, r = ox ? 0.085 : 0.062; limb(l, [[x, 0, sz * 0.42], [x, -legL * 0.45, sz * 0.42 + 0.02], [x, -legL * 0.94, sz * 0.42]], [r * 1.5, r * 0.95, r * 0.8], A, 8); ball(l, r * 1.12, kind === 'qilin' ? gold : ink, [x, -legL * 0.98, sz * 0.42 + 0.01], [1, 0.75, 1.15]); if (kind === 'qilin') for (let i = 0; i < 3; i++) limb(l, [[x, -legL * 0.6, sz * 0.42 - 0.04], [x + sx * 0.04, -legL * 0.45 + i * 0.05, sz * 0.42 - 0.12], [x + sx * 0.03, -legL * 0.3 + i * 0.07, sz * 0.42 - 0.17]], [0.022, 0.02, 0.003], B, 6); } });
  if (ox) {
    limb(g, [[0, y + 0.06, 0.45], [0, y + 0.1, 0.68], [0, y + 0.12, 0.82]], [0.22, 0.17, 0.15], A, 8); const hy = y + 0.15, hz = 0.9; ball(g, 0.17, A, [0, hy, hz], [1, 0.95, 1]); ball(g, 0.115, pale, [0, hy - 0.08, hz + 0.15], [1.1, 0.8, 0.95]); for (const s of [-1, 1]) { ball(g, 0.017, ink, [s * 0.05, hy - 0.06, hz + 0.25], [1, 1, 0.6]); limb(g, [[s * 0.1, hy + 0.12, hz], [s * 0.3, hy + 0.17, hz - 0.02], [s * 0.38, hy + 0.36, hz + 0.04], [s * 0.28, hy + 0.48, hz + 0.08]], [0.045, 0.042, 0.03, 0.005], C(0xd9ccae), 14); const e = ball(g, 0.075, A, [s * 0.2, hy + 0.05, hz - 0.04], [1.2, 0.5, 0.35]); e.rotation.z = -s * 0.3; } eyes(0.125, hy + 0.03, hz + 0.11, 0.026); const ring = add(g, new THREE.TorusGeometry(0.04, 0.008, 6, 14), gold, [0, hy - 0.13, hz + 0.25], GLOSS); ring.rotation.x = 0.3;
    limb(g, [[0, y + 0.1, -0.58], [0.03, y - 0.1, -0.68], [0.02, y - 0.34, -0.66]], [0.025, 0.02, 0.016], A, 8); ball(g, 0.045, ink, [0.02, y - 0.38, -0.66], [0.8, 1.5, 0.8]);
  } else {
    const hy = y + (horse ? 0.6 : 0.5), hz = 0.86; limb(g, [[0, y + 0.04, 0.42], [0, y + 0.3, 0.66], [0, hy, hz - 0.06]], [0.19, 0.13, 0.1], kind === 'qilin' ? scaly() : A, 12); ball(g, 0.115, A, [0, hy, hz], [0.9, 1, 1.1]); limb(g, [[0, hy, hz + 0.04], [0, hy - 0.07, hz + 0.17], [0, hy - 0.13, hz + 0.27]], [0.095, 0.07, 0.066], (_x, _y, z, c) => { c.copy(A).lerp(pale, THREE.MathUtils.smoothstep(z, hz + 0.16, hz + 0.27) * 0.6); }, 8); eyes(0.088, hy + 0.025, hz + 0.07);
    for (const s of [-1, 1]) { ball(g, 0.013, ink, [s * 0.034, hy - 0.12, hz + 0.32]); const e = add(g, new THREE.ConeGeometry(0.035, 0.12, 7), A, [s * 0.065, hy + 0.14, hz - 0.03]); e.rotation.z = -s * 0.2; if (!horse) limb(g, [[s * 0.05, hy + 0.09, hz - 0.01], [s * 0.1, hy + 0.24, hz - 0.1], [s * 0.09, hy + 0.36, hz - 0.12]], [0.022, 0.018, 0.004], gold, 9, GLOSS); }
    for (let i = 0; i < 11; i++) { const u = i / 10, py = hy + 0.1 - u * (hy - y - 0.1), pz = hz - 0.08 - u * 0.36; limb(g, [[0, py, pz], [(i & 1 ? 1 : -1) * 0.07, py + 0.02, pz - 0.09], [(i & 1 ? 1 : -1) * 0.11, py - 0.12, pz - 0.14]], [0.04, 0.04, 0.006], B, 7); } limb(g, [[0, hy + 0.13, hz + 0.0], [0.02, hy + 0.12, hz + 0.09], [0.01, hy + 0.02, hz + 0.13]], [0.03, 0.03, 0.005], B, 6);
    for (let i = 0; i < 5; i++) limb(g, [[0, y + 0.1, -0.56], [(i - 2) * 0.03, y + 0.16, -0.74], [(i - 2) * 0.06, y - 0.08, -0.88], [(i - 2) * 0.05, y - 0.36, -0.84]], [0.035, 0.045, 0.04, 0.006], B, 10);
    if (horse) { const br = add(g, new THREE.TorusGeometry(0.083, 0.01, 6, 20), gold, [0, hy - 0.085, hz + 0.18], GLOSS); br.rotation.x = 0.55; }
  }
  const c = cloth([[0.26, w, w * 1.02], [-0.26, w * 0.98, w * 0.98]], { seg: 20, rows: 3, out: 0.024, gap: Math.PI * 0.4 }); c.rotateX(Math.PI / 2); add(g, c, (_x, _y, z, k) => { k.copy(Math.abs(z) > 0.2 ? gold : kind === 'qilin' ? C(0xd9718c) : C(0x9a2f38)); }, [0, y, 0]);
  return { g, seat: y + w * 0.95, limbs, wings: false };
}
