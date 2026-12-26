import * as THREE from 'three';
import { Tex } from './textures';
import { compact } from './legends';
import { GLOSS, MATTE, cloth as sew, headAt, headGeometry, hairShell, paint, ribbon, spot, weld, type Ring } from './figure';

// The eight giant guardians (owner, 2026-12-26, with six reference pictures): the Four Heavenly Kings (四大天王) at the four
// directions and four Vajra warriors (四大金刚) at the corners, each about 75 m tall, standing in cloud outside the temple
// and facing in to watch over it. Original figures; faces, armour and emblems follow the traditional colours:
// east 持国 green with a pipa, south 增长 dark blue with a sword, west 广目 red with a serpent, north 多闻 gold with a parasol.

export const GIANTS = ['east', 'south', 'west', 'north', 'azure', 'yellow', 'scarlet', 'white'] as const;
export type GiantId = (typeof GIANTS)[number];
export const GIANT_SCALE = 35;
/** where each stands (x, z): just beyond the outer halls, gardens and the lookout path */
export const GIANT_AT: Record<GiantId, [number, number]> = { east: [104, -2], south: [0, 131], west: [-104, -2], north: [0, -127], azure: [80, 98], yellow: [-84, 96], scarlet: [-90, -104], white: [66, -126] };

type V3 = [number, number, number];
type Tint = Parameters<typeof paint>[1];
interface Look { skin: number; hair: number; cloth: number; trouser: number; scarf: number; lining: number; beard?: boolean; king: boolean }
const LOOK: Record<GiantId, Look> = {
  east: { skin: 0x4f9268, hair: 0x1b1614, cloth: 0x2f6fb0, trouser: 0xb5402e, scarf: 0xe39a2e, lining: 0xd9572f, king: true },
  south: { skin: 0x46618f, hair: 0x14131a, cloth: 0x2d8a5c, trouser: 0x8e2f3f, scarf: 0x3f9ed0, lining: 0x5b3f94, beard: true, king: true },
  west: { skin: 0xc24b38, hair: 0x1a1210, cloth: 0xa92f2a, trouser: 0x2b7a78, scarf: 0xc9302c, lining: 0x2f8d86, beard: true, king: true },
  north: { skin: 0xe9b982, hair: 0x231812, cloth: 0xc9762a, trouser: 0x6b2f5a, scarf: 0x5b55b0, lining: 0xc43f35, beard: true, king: true },
  azure: { skin: 0x5b86b8, hair: 0x7a2418, cloth: 0xc4532e, trouser: 0xc4532e, scarf: 0xf0c04a, lining: 0x2f5f9a, king: false },
  yellow: { skin: 0xe0ae55, hair: 0x2a1a10, cloth: 0x2f7d5a, trouser: 0x2f7d5a, scarf: 0xc8372f, lining: 0xf0d078, king: false },
  scarlet: { skin: 0xc9553c, hair: 0xe8842c, cloth: 0x2e5f9c, trouser: 0x2e5f9c, scarf: 0x49a58a, lining: 0xf0c04a, beard: true, king: false },
  white: { skin: 0xf0e4d6, hair: 0x2c3b52, cloth: 0x7a4aa0, trouser: 0x7a4aa0, scarf: 0x5fb4dc, lining: 0xf4d9e2, king: false },
};
const GOLD = 0xdca63a, DEEP = 0x8a5a1c;

/** fine: 1, or less for phones (fewer, larger facets) */
function build(id: GiantId, fine: number) {
  const few = (n: number, least = 4) => Math.max(least, Math.round(n * fine)), cloth: typeof sew = (r, o = {}) => sew(r, { ...o, seg: few(o.seg ?? 24, 8), rows: few(o.rows ?? 8, 2) });
  const S = LOOK[id], root = new THREE.Group(), C = (n: number) => new THREE.Color(n);
  const skin = C(S.skin), hair = C(S.hair), gold = C(GOLD), deep = C(DEEP), dark = C(0x15100f), white = C(0xf6f1e4);
  const add = (p: THREE.Object3D, g: THREE.BufferGeometry, t: Tint | null, at: V3 = [0, 0, 0], mat: THREE.Material = MATTE) => { if (t !== null) paint(g, t); const m = new THREE.Mesh(g, mat); m.position.set(...at); p.add(m); return m; };
  const ball = (p: THREE.Object3D, r: number, t: Tint, at: V3, s: V3 = [1, 1, 1], mat: THREE.Material = MATTE, seg = 12) => { const m = add(p, new THREE.SphereGeometry(r, few(seg, 7), few(Math.max(6, seg - 3), 5)), t, at, mat); m.scale.set(...s); return m; };
  const tube = (pts: V3[], r: number, seg = 14, sides = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), few(seg, 6), r, few(sides, 5));
  /** a limb whose thickness changes along its length */
  const limb = (pts: V3[], radii: number[], t: Tint, mat: THREE.Material = MATTE, seg0 = 16) => { const seg = few(seg0, 7), cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(cv, seg, 1, 10), p = g.attributes.position, m = new THREE.Vector3(); for (let j = 0; j <= seg; j++) { cv.getPointAt(j / seg, m); const u = (j / seg) * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(u)), r = THREE.MathUtils.lerp(radii[i], radii[i + 1], THREE.MathUtils.smoothstep(u - i, 0, 1)); for (let h = 0; h <= 10; h++) { const q = j * 11 + h; p.setXYZ(q, m.x + (p.getX(q) - m.x) * r, m.y + (p.getY(q) - m.y) * r, m.z + (p.getZ(q) - m.z) * r); } } g.computeVertexNormals(); return add(root, g, t, [0, 0, 0], mat); };
  const rod = (p: THREE.Object3D, a: V3, b: V3, r: number, t: Tint, mat: THREE.Material = MATTE, r2 = r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = add(p, new THREE.CylinderGeometry(r2, r, A.distanceTo(B), 10), t, [0, 0, 0], mat); m.position.copy(A).lerp(B, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return m; };
  /** overlapping plates of mail, in gold over a darker ground */
  const mail = (k = 1, a = gold, b = deep): Tint => (x, y, z, c) => { const row = y * 30 * k, u = Math.atan2(x, z) * 7 * k + (Math.floor(row) & 1) * 0.5, v = row - Math.floor(row), w = Math.abs(u - Math.floor(u) - 0.5) * 2; c.copy(b).lerp(a, w * w + (1 - v) > 1.05 ? 0.12 : 0.55 + 0.45 * v); };

  // ---- cloud under the feet
  for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 0.16 + (i % 5) * 0.13; const y = 0.0 + (i % 3) * 0.025, s = 0.2 + ((i * 7) % 5) * 0.03; const g = new THREE.SphereGeometry(s, 12, 8); g.scale(1.35, 0.6, 1.2); add(root, g, (_x, yy, _z, c) => { c.set(0xb9c7dc).lerp(white, THREE.MathUtils.clamp(0.5 + yy / (s * 0.9), 0, 1)); }, [Math.sin(a) * r * 1.35, y, Math.cos(a) * r]); }

  // ---- legs in a wide warrior's stance
  const bare = !S.king;
  for (const s of [-1, 1]) {
    const hip: V3 = [s * 0.14, 0.98, 0], knee: V3 = [s * 0.3, 0.58, 0.12], foot: V3 = [s * 0.33, 0.12, 0.02];
    limb([hip, knee, foot], [0.17, 0.17, bare ? 0.13 : 0.12, 0.085], (_x, y, _z, c) => { if (bare && y < 0.5) c.copy(skin); else c.set(S.trouser).multiplyScalar(0.85 + 0.2 * Math.sin(y * 60)); });
    if (bare) for (const y of [0.19, 0.46]) add(root, new THREE.TorusGeometry(y < 0.3 ? 0.095 : 0.135, 0.018, 7, 20), gold, [s * (y < 0.3 ? 0.327 : 0.32), y, y < 0.3 ? 0.03 : 0.1], GLOSS).rotation.x = Math.PI / 2;
    else { const g = cloth([[0.47, 0.13, 0.13], [0.3, 0.125, 0.125], [0.15, 0.1, 0.1]], { seg: 22, rows: 10, out: 0.018 }); add(root, g, mail(1.2), [s * 0.325, 0, 0.06], GLOSS); ball(root, 0.1, gold, [s * 0.31, 0.56, 0.19], [1, 1.1, 0.7], GLOSS); ball(root, 0.035, C(S.scarf), [s * 0.315, 0.57, 0.26], [1, 1, 0.7], GLOSS); }
    ball(root, 0.1, bare ? skin : dark, [s * 0.35, 0.1, 0.1], [0.95, 0.6, 1.75]); if (!bare) ball(root, 0.05, gold, [s * 0.36, 0.13, 0.25], [1, 0.9, 0.8], GLOSS);
  }

  // ---- body
  const TORSO: Ring[] = bare ? [[1.57, 0.12, 0.11], [1.5, 0.3, 0.18], [1.36, 0.36, 0.225], [1.2, 0.3, 0.215], [1.08, 0.27, 0.21], [0.98, 0.28, 0.22]] : [[1.57, 0.12, 0.11], [1.5, 0.31, 0.19], [1.36, 0.375, 0.245], [1.18, 0.34, 0.26], [1.06, 0.3, 0.24], [0.98, 0.3, 0.24]];
  if (bare) {
    const flesh: Tint = (_x, _y, z, c) => { c.copy(skin).multiplyScalar(0.92 + 0.1 * Math.max(0, z)); };
    add(root, cloth(TORSO, { seg: 30, rows: 18 }), flesh);
    for (const s of [-1, 1]) { ball(root, 0.15, flesh, [s * 0.14, 1.38, 0.13], [1.12, 0.82, 0.68]); for (let i = 0; i < 3; i++) ball(root, 0.066, flesh, [s * 0.062, 1.24 - i * 0.085, 0.185], [1, 0.72, 0.6]); ball(root, 0.02, C(S.skin).multiplyScalar(0.6), [s * 0.17, 1.35, 0.235], [1, 1, 0.4]); }
    add(root, new THREE.TorusGeometry(0.19, 0.022, 8, 34), gold, [0, 1.5, 0.05], GLOSS).rotation.x = 1.2; for (let i = -2; i <= 2; i++) ball(root, 0.03, i % 2 ? C(S.scarf) : gold, [i * 0.075, 1.4 + Math.abs(i) * 0.035, 0.245 - Math.abs(i) * 0.02], [1, 1.2, 0.8], GLOSS);
    limb([[-0.33, 1.5, 0.06], [-0.12, 1.38, 0.27], [0.12, 1.2, 0.27], [0.3, 1.04, 0.14]], [0.05, 0.07, 0.06, 0.04], C(S.scarf)); limb([[-0.33, 1.5, 0.02], [-0.1, 1.4, -0.24], [0.14, 1.18, -0.25], [0.3, 1.04, 0.0]], [0.05, 0.07, 0.06, 0.04], C(S.scarf));
  } else {
    add(root, cloth(TORSO, { seg: 54, rows: 34 }), mail(), [0, 0, 0], GLOSS);
    for (const s of [-1, 1]) { ball(root, 0.105, gold, [s * 0.145, 1.38, 0.2], [1, 1, 0.42], GLOSS, 18); add(root, new THREE.TorusGeometry(0.105, 0.016, 7, 26), C(S.scarf), [s * 0.145, 1.38, 0.215]); ball(root, 0.035, C(S.lining), [s * 0.145, 1.38, 0.25], [1, 1, 0.6], GLOSS); }
    add(root, cloth([[1.6, 0.13, 0.12], [1.52, 0.25, 0.18], [1.47, 0.31, 0.22]], { seg: 30, rows: 4, out: 0.035 }), C(S.scarf)); add(root, tube([[0, 1.5, 0.24], [0, 1.36, 0.29], [0, 1.2, 0.29]], 0.02), C(S.lining));
    ball(root, 0.17, mail(1.3), [0, 1.16, 0.15], [1.15, 0.9, 0.85], GLOSS, 20);
  }
  // belt with a lion's face
  add(root, cloth([[1.1, 0.29, 0.235], [1.01, 0.29, 0.235]], { seg: 30, rows: 2, out: 0.028 }), C(S.lining)); add(root, cloth([[1.075, 0.29, 0.235], [1.035, 0.29, 0.235]], { seg: 30, rows: 1, out: 0.04 }), gold, [0, 0, 0], GLOSS);
  ball(root, 0.1, gold, [0, 1.03, 0.27], [1.15, 1, 0.6], GLOSS, 16); for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; ball(root, 0.045, i % 2 ? deep : gold, [Math.sin(a) * 0.125, 1.035 + Math.cos(a) * 0.11, 0.245], [0.9, 0.9, 0.6], GLOSS); } for (const s of [-1, 1]) { ball(root, 0.017, C(0xb3201a), [s * 0.045, 1.05, 0.328], [1.4, 0.7, 0.6], GLOSS); const w = ball(root, 0.04, deep, [s * 0.05, 1.08, 0.32], [1.2, 0.35, 0.6], GLOSS); w.rotation.z = s * 0.5; rod(root, [s * 0.03, 0.985, 0.33], [s * 0.032, 0.945, 0.34], 0.012, white, GLOSS, 0.002); } ball(root, 0.028, deep, [0, 1.02, 0.335], [1.3, 0.8, 0.6], GLOSS); ball(root, 0.045, dark, [0, 0.975, 0.315], [1.2, 0.5, 0.5]);
  // skirts: cloth beneath, plates over it, and an apron with tassels
  const SK: Ring[] = [[1.02, 0.29, 0.235], [0.86, 0.37, 0.31], [0.64, 0.46, 0.38]];
  add(root, cloth(SK, { seg: 56, rows: 10, fold: 0.035 }), (x, y, _z, c) => { c.set(S.cloth).multiplyScalar(1.05 - 0.2 * Math.abs(Math.sin(x * 24))); if (y < 0.68) c.copy(gold); });
  if (!bare) add(root, cloth([[1.02, 0.29, 0.235], [0.88, 0.36, 0.3], [0.74, 0.41, 0.345]], { seg: 60, rows: 18, out: 0.03, gap: 0.42 }), mail(), [0, 0, 0], GLOSS);
  add(root, (() => { const g = cloth([[0.98, 0.29, 0.25], [0.8, 0.4, 0.36], [0.52, 0.45, 0.42]], { seg: 14, rows: 12, out: 0.055, gap: Math.PI - 0.34 }); g.rotateY(Math.PI); return g; })(), (x, y, _z, c) => { c.set(Math.abs(x) > 0.115 || y < 0.56 ? GOLD : Math.sin(y * 42) > 0.55 ? GOLD : S.lining); });
  for (const x of [-0.12, 0, 0.12]) { limb([[x, 0.53, 0.47], [x * 1.1, 0.46, 0.49], [x * 1.15, 0.38, 0.49]], [0.012, 0.022, 0.03], C(S.scarf)); }

  // ---- arms: shoulder, elbow, hand
  const HANDS: Record<GiantId, [V3, V3, V3, V3]> = { // left elbow, left hand, right elbow, right hand (left = −x)
    east: [[-0.56, 1.22, 0.12], [-0.25, 1.14, 0.42], [0.58, 1.26, 0.1], [0.36, 1.45, 0.4]],
    south: [[-0.62, 1.24, 0.08], [-0.4, 1.02, 0.36], [0.66, 1.34, 0.04], [0.62, 1.7, 0.3]],
    west: [[-0.62, 1.22, 0.08], [-0.52, 1.52, 0.34], [0.6, 1.2, 0.1], [0.4, 1.06, 0.4]],
    north: [[-0.58, 1.18, 0.1], [-0.36, 1.18, 0.42], [0.66, 1.3, 0.06], [0.64, 1.44, 0.34]],
    azure: [[-0.62, 1.2, 0.04], [-0.42, 1.0, 0.32], [0.68, 1.52, 0.0], [0.6, 1.95, 0.12]],
    yellow: [[-0.66, 1.42, 0.06], [-0.56, 1.76, 0.24], [0.62, 1.2, 0.08], [0.6, 1.06, 0.36]],
    scarlet: [[-0.66, 1.46, 0.04], [-0.6, 1.86, 0.2], [0.64, 1.24, 0.08], [0.52, 1.42, 0.42]],
    white: [[-0.6, 1.2, 0.08], [-0.3, 1.32, 0.44], [0.66, 1.32, 0.06], [0.66, 1.36, 0.36]],
  };
  const [lE, lH, rE, rH] = HANDS[id];
  ([[-1, lE, lH], [1, rE, rH]] as const).forEach(([s, E, H]) => {
    const sh: V3 = [s * 0.34, 1.46, 0]; const at = (k: number): V3 => [E[0] + (H[0] - E[0]) * k, E[1] + (H[1] - E[1]) * k, E[2] + (H[2] - E[2]) * k];
    if (bare) { limb([sh, [(sh[0] + E[0]) / 2 + s * 0.03, (sh[1] + E[1]) / 2, 0.02], E], [0.125, 0.135, 0.09], skin); limb([E, at(0.4), H], [0.092, 0.1, 0.055], skin); ball(root, 0.15, skin, [s * 0.36, 1.46, 0], [1, 1, 1]); const up = new THREE.Vector3(E[0] - sh[0], E[1] - sh[1], E[2]).normalize(); const band = add(root, new THREE.TorusGeometry(0.135, 0.02, 7, 22), gold, [(sh[0] + E[0]) / 2 + s * 0.03, (sh[1] + E[1]) / 2, 0.02], GLOSS); band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), up); }
    else {
      limb([sh, [(sh[0] + E[0]) / 2, (sh[1] + E[1]) / 2, 0.03], E], [0.12, 0.13, 0.12], C(S.cloth)); limb([E, at(0.2)], [0.13, 0.17], C(S.lining));
      ball(root, 0.165, mail(1.4), [s * 0.4, 1.47, 0], [1.05, 0.9, 1.05], GLOSS, 20); ball(root, 0.07, gold, [s * 0.5, 1.53, 0.09], [1, 1, 1], GLOSS); for (const k of [-1, 1]) rod(root, [s * 0.47, 1.56, k * 0.07], [s * 0.62, 1.68, k * 0.1], 0.035, gold, GLOSS, 0.004); // beast-head pauldrons
    }
    limb([at(0.42), at(0.85)], [bare ? 0.1 : 0.105, 0.075], bare ? gold : mail(2), GLOSS); const d = new THREE.Vector3(H[0] - E[0], H[1] - E[1], H[2] - E[2]).normalize();
    ball(root, 0.07, skin, H, [1, 1.05, 1]); for (let i = 0; i < 4; i++) { const o = (i - 1.5) * 0.03; ball(root, 0.026, skin, [H[0] + d.x * 0.045 - s * 0.03, H[1] + d.y * 0.045 + o, H[2] + d.z * 0.03 + 0.05], [1.5, 0.75, 1]); }
  });

  // ---- the great scarf: an arch behind the head, falling past both arms
  const arch: V3[] = [[-0.86, 0.5, -0.05], [-0.98, 0.85, 0.12], [-0.78, 1.2, -0.05], [-0.72, 1.7, -0.26], [-0.42, 2.12, -0.32], [0, 2.26, -0.34], [0.42, 2.12, -0.32], [0.72, 1.7, -0.26], [0.78, 1.2, -0.05], [0.98, 0.85, 0.12], [0.86, 0.5, -0.05]];
  { const cv = new THREE.CatmullRomCurve3(arch.map((p) => new THREE.Vector3(...p))), n = 70, pos: number[] = [], idx: number[] = [], p = new THREE.Vector3(), t = new THREE.Vector3(), w = new THREE.Vector3(); for (let i = 0; i <= n; i++) { const u = i / n; cv.getPointAt(u, p); cv.getTangentAt(u, t); const a = 0.6 + Math.sin(u * 15) * 0.7; w.set(0, 0, 1).multiplyScalar(Math.cos(a)).addScaledVector(new THREE.Vector3(-t.y, t.x, 0).normalize(), Math.sin(a)); const h = 0.085 * Math.min(1, Math.sin(Math.PI * u) * 5 + 0.15); pos.push(p.x - w.x * h, p.y - w.y * h, p.z - w.z * h, p.x + w.x * h, p.y + w.y * h, p.z + w.z * h); if (i < n) { const q = i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); let k = 0; add(root, g, (_x, _y, _z, c) => { c.set(k++ & 1 ? S.scarf : S.lining).lerp(C(S.scarf), 0.5); }); }

  // ---- head: a stern face, crown or flame of hair
  const head = new THREE.Group(); head.position.set(0, 1.77, 0.03); head.scale.setScalar(0.72); root.add(head); rod(root, [0, 1.52, 0], [0, 1.66, 0.01], 0.1, skin);
  const blush = skin.clone().lerp(C(0xc03a2a), 0.25); add(head, headGeometry(skin, hair, blush, 40, 28), null); add(head, hairShell(0.03), hair);
  for (const s of [-1, 1]) {
    ball(head, 0.07, skin, [s * 0.262, -0.05, 0], [0.45, 1.6, 0.75]); ball(head, 0.026, gold, [s * 0.27, -0.18, 0.01], [1, 1.2, 1], GLOSS);
    const e = s * 0.34, y = 0.05; add(head, spot(headAt, e, y, 0.2, 0.125, 0.006, 0.45, 16), white, [0, 0, 0], GLOSS); add(head, spot(headAt, e - s * 0.02, y - 0.01, 0.082, 0.088, 0.012), C(0x3a1a0a), [0, 0, 0], GLOSS); add(head, spot(headAt, e - s * 0.02, y - 0.01, 0.04, 0.045, 0.016), dark, [0, 0, 0], GLOSS);
    add(head, ribbon(headAt, [[e - s * 0.21, y + 0.02], [e - s * 0.05, y + 0.125], [e + s * 0.21, y + 0.06]], () => 0.045, 0.014), dark); // heavy lids
    add(head, ribbon(headAt, [[s * 0.07, 0.16], [s * 0.3, 0.3], [s * 0.6, 0.42]], (t) => 0.13 * Math.sin(Math.PI * (0.25 + t * 0.7)), 0.03), S.beard || S.king ? hair : C(S.hair)); // flaring brows
    if (S.beard) add(head, ribbon(headAt, [[s * 0.02, -0.33], [s * 0.2, -0.36], [s * 0.42, -0.5], [s * 0.5, -0.8]], (t) => 0.12 * (1 - t * 0.7), 0.024), hair);
    if (S.beard) add(head, ribbon(headAt, [[s * 1.15, 0.0], [s * 1.0, -0.42], [s * 0.62, -0.8], [s * 0.18, -0.98]], () => 0.3, 0.026), hair);
  }
  add(head, ribbon(headAt, [[-0.2, -0.5], [0, -0.45], [0.2, -0.5]], (t) => 0.1 * Math.sin(Math.PI * (0.1 + t * 0.8)), 0.006), blush.clone().lerp(C(0x7a1a14), 0.6));
  if (S.beard) for (const [x, l] of [[0, 0.34], [-0.07, 0.26], [0.07, 0.26]]) { const m = add(head, new THREE.ConeGeometry(0.075, l, 10), hair, [x, -0.28 - l / 2 + 0.05, 0.18]); m.rotation.x = Math.PI; m.scale.z = 0.6; }
  if (id !== 'white') ball(head, 0.022, gold, [0, 0.11, 0.268], [0.8, 1.5, 0.6], GLOSS); else { add(head, spot(headAt, 0, 0.3, 0.07, 0.12, 0.012, 0.4), white, [0, 0, 0], GLOSS); ball(head, 0.02, dark, [0, 0.09, 0.272], [1, 1, 0.5], GLOSS); }
  const rim = add(head, new THREE.TorusGeometry(0.272, 0.028, 8, 36), gold, [0, 0.14, 0], GLOSS); rim.rotation.x = Math.PI / 2 - 0.08;
  if (S.king) { // crown of leaf-shaped plaques round a high topknot
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, big = i === 0 ? 1.35 : i === 1 || i === 8 ? 1.12 : 0.9; const pl = new THREE.Group(); pl.position.set(Math.sin(a) * 0.265, 0.24, Math.cos(a) * 0.265); pl.rotation.y = a; head.add(pl); ball(pl, 0.085, gold, [0, 0.03 * big, 0], [0.95 * big, 1.5 * big, 0.22], GLOSS); ball(pl, 0.034, [C(S.scarf), C(0xd23a34), C(0x3f9ed0)][i % 3], [0, 0.02, 0.022], [1, 1.2, 0.6], GLOSS); ball(pl, 0.022, gold, [0, 0.16 * big, 0], [0.8, 1.4, 0.8], GLOSS); }
    ball(head, 0.13, hair, [0, 0.33, -0.02], [1, 1.1, 1]); rod(head, [0, 0.4, -0.02], [0, 0.47, -0.02], 0.09, gold, GLOSS, 0.07); ball(head, 0.055, C(0xd23a34), [0, 0.52, -0.02], [1, 1.25, 1], GLOSS); rod(head, [0, 0.56, -0.02], [0, 0.68, -0.02], 0.02, gold, GLOSS, 0.002);
    for (const s of [-1, 1]) { const w = ball(head, 0.09, gold, [s * 0.35, 0.16, -0.02], [1.3, 0.8, 0.2], GLOSS); w.rotation.z = s * 0.6; limb([[s * 0.24, 1.86, -0.02], [s * 0.36, 1.78, -0.06], [s * 0.42, 1.6, -0.1]], [0.02, 0.035, 0.012], C(S.scarf)); }
  } else { // hair swept up like flame
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.05 + (i % 4) * 0.045, h = 0.34 - r * 0.7; const m = add(head, new THREE.ConeGeometry(0.075, h, 7), (_x, y, _z, c) => { c.copy(hair).lerp(C(0xf5a03a), id === 'scarlet' || id === 'azure' ? THREE.MathUtils.clamp(0.4 + y * 2, 0, 0.8) : 0); }, [Math.sin(a) * r * 1.3, 0.27 + h / 2, Math.cos(a) * r * 1.2 - 0.03]); m.rotation.set(Math.cos(a) * r * 1.6, 0, -Math.sin(a) * r * 1.8); }
    for (const x of [-0.14, 0, 0.14]) { ball(head, 0.055, gold, [x, 0.19 + (x ? 0 : 0.03), 0.262 - Math.abs(x) * 0.25], [1, 1.35, 0.5], GLOSS); ball(head, 0.024, C(0xd23a34), [x, 0.19 + (x ? 0 : 0.03), 0.292 - Math.abs(x) * 0.25], [1, 1.2, 0.6], GLOSS); }
  }

  // ---- what each holds
  const prop = new THREE.Group(); root.add(prop); const steel = C(0xd5dde6), wood = C(0x8a5a2c);
  const vajra = (p: THREE.Object3D, y: number, dir: number, k = 1) => { for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; add(p, tube([[0, y, 0], [Math.cos(a) * 0.09 * k, y + dir * 0.07 * k, Math.sin(a) * 0.09 * k], [Math.cos(a) * 0.075 * k, y + dir * 0.19 * k, Math.sin(a) * 0.075 * k], [0, y + dir * 0.27 * k, 0]], 0.02 * k), gold, [0, 0, 0], GLOSS); } rod(p, [0, y, 0], [0, y + dir * 0.32 * k, 0], 0.03 * k, gold, GLOSS, 0.004); ball(p, 0.055 * k, gold, [0, y, 0], [1, 0.8, 1], GLOSS); };
  if (id === 'east') { // pipa
    prop.position.set(0.03, 1.2, 0.42); prop.rotation.set(-0.12, 0, -0.95);
    add(prop, (() => { const g = new THREE.SphereGeometry(0.24, 26, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const t = THREE.MathUtils.clamp((y + 0.05) / 0.29, 0, 1); p.setX(i, p.getX(i) * (1 - t * 0.45)); p.setY(i, y * 1.3); p.setZ(i, p.getZ(i) * 0.38); } g.computeVertexNormals(); return g; })(), (_x, _y, z, c) => { c.copy(z > 0.02 ? C(0xe2b25e) : wood); }, [0, -0.12, 0]);
    rod(prop, [0, 0.12, 0], [0, 0.62, 0], 0.045, wood, MATTE, 0.03); add(prop, tube([[0, 0.6, 0], [0, 0.7, -0.03], [0, 0.72, -0.1]], 0.04), wood); for (const s of [-1, 1]) for (const y of [0.52, 0.59]) rod(prop, [0, y, 0], [s * 0.12, y + 0.01, 0], 0.013, gold, GLOSS);
    for (let i = -1.5; i <= 1.5; i++) rod(prop, [i * 0.022, -0.3, 0.1], [i * 0.012, 0.6, 0.045], 0.0045, white); for (let i = 0; i < 6; i++) add(prop, new THREE.BoxGeometry(0.1 - i * 0.004, 0.012, 0.03), white, [0, 0.42 - i * 0.075, 0.07 + i * 0.004]); add(prop, new THREE.BoxGeometry(0.16, 0.03, 0.04), dark, [0, -0.29, 0.09]); ball(prop, 0.05, gold, [0.09, -0.02, 0.085], [1, 1, 0.3], GLOSS); ball(prop, 0.05, gold, [-0.09, -0.02, 0.085], [1, 1, 0.3], GLOSS);
  } else if (id === 'south') { // the wind-raising sword, held up across the body
    prop.position.set(...rH); prop.rotation.set(0.1, 0, 0.5); rod(prop, [0, -0.17, 0], [0, 0.1, 0], 0.028, C(0x7a2c22)); ball(prop, 0.05, gold, [0, -0.2, 0], [1, 1, 1], GLOSS); ball(prop, 0.09, gold, [0, 0.12, 0], [1.6, 0.5, 0.7], GLOSS);
    add(prop, (() => { const g = new THREE.CylinderGeometry(0.05, 0.062, 0.95, 4); g.scale(1, 1, 0.3); return g; })(), steel, [0, 0.6, 0], GLOSS); add(prop, (() => { const g = new THREE.ConeGeometry(0.05, 0.16, 4); g.scale(1, 1, 0.3); return g; })(), steel, [0, 1.155, 0], GLOSS); add(prop, new THREE.BoxGeometry(0.018, 0.9, 0.036), gold, [0, 0.58, 0], GLOSS); limb([[rH[0] + 0.08, rH[1] - 0.18, rH[2]], [rH[0] + 0.16, rH[1] - 0.3, rH[2]], [rH[0] + 0.14, rH[1] - 0.46, rH[2]]], [0.012, 0.02, 0.035], C(0xd23a34));
  } else if (id === 'west') { // a serpent wound round the raised arm, and a pearl
    const g: V3[] = [[0.42, 0.72, 0.3], [0.36, 0.95, 0.52], [0.0, 0.98, 0.5], [-0.42, 1.08, 0.36], [-0.74, 1.18, 0.12], [-0.56, 1.3, 0.34], [-0.38, 1.42, 0.24], [-0.6, 1.56, 0.42], [-0.5, 1.78, 0.36], [-0.62, 1.98, 0.42]]; limb(g, [0.012, 0.05, 0.062, 0.068, 0.068, 0.064, 0.06, 0.056, 0.055, 0.06], (x, y, z, c) => { c.set(0x3f9a5c).lerp(C(0xf0d068), Math.sin((x + y * 2 + z) * 42) > 0.45 ? 0.75 : 0); }, GLOSS, 80);
    ball(prop, 0.085, C(0x3f9a5c), [-0.64, 2.03, 0.47], [0.95, 0.75, 1.35], GLOSS); for (const s of [-1, 1]) { ball(prop, 0.018, C(0xffd34a), [-0.64 + s * 0.05, 2.065, 0.53], [1, 1, 1], GLOSS); rod(prop, [-0.64 + s * 0.04, 2.08, 0.44], [-0.64 + s * 0.09, 2.2, 0.36], 0.016, gold, GLOSS, 0.004); } add(prop, tube([[-0.64, 2.01, 0.57], [-0.64, 1.99, 0.66], [-0.67, 1.97, 0.72]], 0.008), C(0xe23a34)); ball(prop, 0.085, C(0xf4f1ff), [rH[0], rH[1] + 0.13, rH[2] + 0.02], [1, 1, 1], GLOSS, 18);
  } else if (id === 'north') { // the jewelled parasol and the mongoose that gives gems
    const [x, y, z] = rH; rod(prop, [x + 0.02, y - 0.85, z], [x, y + 1.0, z], 0.026, C(0xb23a2e)); const cols = [0xd23a34, 0xf0c04a, 0x3f9a5c, 0x3f7fd0, 0xf4f1e4];
    cols.forEach((c, i) => { const g = cloth([[0.02, 0.07 + i * 0.022, 0.07 + i * 0.022], [-0.13, 0.115 + i * 0.026, 0.115 + i * 0.026]], { seg: 24, rows: 4, fold: 0.012 }); add(prop, g, (_x, yy, _z, k) => { k.set(yy < -0.105 ? GOLD : c); }, [x, y + 0.9 - i * 0.12, z]); }); ball(prop, 0.08, gold, [x, y + 0.95, z], [1, 0.6, 1], GLOSS); ball(prop, 0.045, gold, [x, y + 1.03, z], [1, 1.4, 1], GLOSS);
    const [a, b, c] = lH; const fur = C(0xb98a5a); ball(prop, 0.095, fur, [a, b + 0.12, c + 0.03], [0.9, 1.15, 1]); ball(prop, 0.066, fur, [a + 0.03, b + 0.25, c + 0.09], [0.9, 0.85, 1.3]); limb([[a - 0.06, b + 0.06, c], [a - 0.17, b + 0.02, c - 0.02], [a - 0.24, b + 0.12, c - 0.04]], [0.04, 0.045, 0.01], fur); for (const s of [-1, 1]) { ball(prop, 0.022, fur, [a + 0.03 + s * 0.045, b + 0.31, c + 0.06]); ball(prop, 0.011, dark, [a + 0.03 + s * 0.035, b + 0.27, c + 0.155], [1, 1, 1], GLOSS); } for (let i = 0; i < 3; i++) ball(prop, 0.028, C([0xd23a34, 0x3f9ed0, 0xf4f1ff][i]), [a + 0.04 + i * 0.03, b + 0.16 - i * 0.07, c + 0.2], [1, 1, 1], GLOSS);
  } else if (id === 'azure') { prop.position.set(...rH); prop.rotation.set(0.15, 0, -0.45); rod(prop, [0, -0.3, 0], [0, 0.3, 0], 0.04, gold, GLOSS); vajra(prop, 0.3, 1, 1.35); vajra(prop, -0.3, -1, 1.35); }
  else if (id === 'yellow') { // battle-axe on the ground, open palm raised
    const [x, y, z] = rH; rod(prop, [x, 0.1, z], [x, y + 0.95, z], 0.032, C(0x7a3a1c)); add(prop, (() => { const s = new THREE.Shape(); s.moveTo(0, -0.1); s.quadraticCurveTo(0.2, -0.12, 0.34, -0.3); s.quadraticCurveTo(0.44, 0, 0.34, 0.3); s.quadraticCurveTo(0.2, 0.12, 0, 0.1); return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false, curveSegments: 14 }); })(), (px, _y, _z, c) => { c.copy(px > 0.28 ? steel : gold); }, [x, y + 0.68, z - 0.02], GLOSS); rod(prop, [x, y + 0.68, z], [x - 0.24, y + 0.68, z], 0.055, gold, GLOSS, 0.008); rod(prop, [x, y + 0.95, z], [x, y + 1.18, z], 0.045, steel, GLOSS, 0.004);
  } else if (id === 'scarlet') { // a wheel of flame overhead, a second flame in the palm
    const [x, y, z] = lH; add(prop, new THREE.TorusGeometry(0.2, 0.028, 8, 34), gold, [x, y + 0.27, z], GLOSS); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; rod(prop, [x, y + 0.27, z], [x + Math.cos(a) * 0.2, y + 0.27 + Math.sin(a) * 0.2, z], 0.012, gold, GLOSS); }
    const fire: Tint = (_x, yy, _z, c) => { c.set(0xffd257).lerp(C(0xf0481c), THREE.MathUtils.clamp(0.5 + yy * 4, 0, 1)); }; for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, m = add(prop, new THREE.ConeGeometry(0.045, 0.2, 7), fire, [x + Math.cos(a) * 0.3, y + 0.27 + Math.sin(a) * 0.3, z]); m.rotation.z = a - Math.PI / 2 + 0.35; }
    for (let i = 0; i < 5; i++) { const a = i * 1.26, m = add(prop, new THREE.ConeGeometry(0.06, 0.26 + (i === 0 ? 0.14 : 0), 8), fire, [rH[0] + (i ? Math.cos(a) * 0.05 : 0), rH[1] + 0.2 + (i ? 0 : 0.06), rH[2] + (i ? Math.sin(a) * 0.05 : 0)]); m.rotation.z = i ? -Math.cos(a) * 0.3 : 0; }
  } else { // trident, and a jar of pure water
    const [x, y, z] = rH; rod(prop, [x, 0.08, z], [x, y + 0.75, z], 0.03, C(0x3f5f9a)); rod(prop, [x, y + 0.75, z], [x, y + 1.15, z], 0.035, steel, GLOSS, 0.004); for (const s of [-1, 1]) { add(prop, tube([[x, y + 0.72, z], [x + s * 0.15, y + 0.76, z], [x + s * 0.17, y + 0.92, z], [x + s * 0.13, y + 1.06, z]], 0.022), steel, [0, 0, 0], GLOSS); } ball(prop, 0.055, gold, [x, y + 0.72, z], [1, 1, 1], GLOSS); limb([[x + 0.03, y + 0.68, z], [x + 0.12, y + 0.55, z], [x + 0.1, y + 0.4, z]], [0.02, 0.05, 0.015], C(0xd23a34));
    const [a, b, c] = lH; ball(prop, 0.1, C(0xcfe9f4), [a, b + 0.14, c + 0.02], [1, 1.1, 1], GLOSS, 18); rod(prop, [a, b + 0.23, c + 0.02], [a, b + 0.34, c + 0.02], 0.045, C(0xcfe9f4), GLOSS, 0.035); rod(prop, [a, b + 0.33, c + 0.02], [a, b + 0.35, c + 0.02], 0.055, gold, GLOSS); limb([[a, b + 0.34, c + 0.02], [a + 0.03, b + 0.48, c + 0.02], [a + 0.12, b + 0.54, c + 0.06]], [0.012, 0.012, 0.006], C(0x4f9460)); for (let i = 0; i < 5; i++) ball(prop, 0.035, C(0x5fae6c), [a + 0.015 * i + 0.01, b + 0.42 + i * 0.03, c + 0.02 + (i % 2) * 0.05], [0.45, 1.2, 0.3]);
  }
  compact(root); root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry = weld(m.geometry); });
  return root;
}

const RING = /* glsl */`
  uniform float uPower, uNight; varying vec2 vQ; varying float vF;
  void main() { float d = length(vQ); if (d > 1.0) discard; float rim = exp(-pow((d - 0.86) * 26.0, 2.0)), disc = smoothstep(1.0, 0.2, d);
    gl_FragColor = vec4(mix(vec3(1.0, 0.74, 0.34), vec3(1.0, 0.94, 0.76), disc), (disc * 0.34 + rim * 0.6) * (0.5 + 0.3 * uNight + uPower * 0.9) * vF);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export class Giants {
  group = new THREE.Group(); list: { id: GiantId; body: THREE.Group; label?: THREE.Sprite }[] = [];
  private u = { uPower: { value: 0 }, uNight: { value: 0 } };
  constructor(groundY: (x: number, z: number) => number, fine = 1) {
    const pos: number[] = [], q: number[] = [], idx: number[] = [];
    GIANTS.forEach((id, i) => {
      const [x, z] = GIANT_AT[id], body = build(id, fine), y = groundY(x, z) - 1.2; body.position.set(x, y, z); body.scale.setScalar(GIANT_SCALE); body.rotation.y = Math.atan2(-x, -z); this.group.add(body); this.list.push({ id, body });
      // the pale disc of light behind the head
      const a = body.rotation.y, c = Math.cos(a), s = Math.sin(a), R = 0.62 * GIANT_SCALE; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x + u * R * c - s * 0.5 * GIANT_SCALE, y + 1.8 * GIANT_SCALE + v * R, z - u * R * s - c * 0.5 * GIANT_SCALE); q.push(u, v); } const k = i * 4; idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2)); g.setIndex(idx);
    const halo = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fragmentShader: RING, vertexShader: 'attribute vec2 aQ; varying vec2 vQ; varying float vF; void main() { vQ = aQ; vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = clamp(1.25 + mv.z / 420.0, 0.35, 1.0); gl_Position = projectionMatrix * mv; }' }));
    halo.renderOrder = 1; halo.frustumCulled = false; this.group.add(halo);
  }
  names(of: (id: GiantId) => string) {
    for (const n of this.list) { if (n.label) { n.label.removeFromParent(); n.label.material.map?.dispose(); n.label.material.dispose(); } const l = (n.label = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.label(of(n.id), 'rgba(255,243,214,0.9)', '#5a3b12'), transparent: true, depthWrite: false, fog: false }))); l.scale.set(28, 5.25, 1); l.position.copy(n.body.position); l.position.y += 2.52 * GIANT_SCALE; this.group.add(l); }
  }
  /** hide a giant the camera is about to pass through (the arrival flight); r = 0 shows them all again */
  clear(at: THREE.Vector3, r: number) { for (const n of this.list) { const [x, z] = GIANT_AT[n.id]; n.body.visible = Math.hypot(x - at.x, z - at.z) >= r; } }
  /** they breathe, and slowly turn their gaze; the light behind them answers the dome */
  update(now: number, o: { power: number; night: number; calm: boolean; labels: boolean }) {
    this.u.uPower.value = o.power; this.u.uNight.value = o.night;
    this.list.forEach((n, i) => { const [x, z] = GIANT_AT[n.id], t = o.calm ? 0 : now + i * 1.9; n.body.rotation.y = Math.atan2(-x, -z) + Math.sin(t * 0.11) * 0.07; n.body.scale.set(GIANT_SCALE, GIANT_SCALE * (1 + Math.sin(t * 0.7) * 0.004), GIANT_SCALE * (1 + Math.sin(t * 0.7) * 0.006)); if (n.label) n.label.visible = o.labels; });
  }
}
