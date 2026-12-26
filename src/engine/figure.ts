import * as THREE from 'three';

// Building blocks for the novice-monk figure (avatar.ts): lofted cloth, a sculpted child's head, and small
// face details laid on the head's surface. Every piece carries its colour per vertex and shares two materials,
// so a whole joint draws in one or two calls. The face is an original design, not a likeness of anyone.

export const lift = (m: THREE.MeshStandardMaterial, k: number) => {
  // a little of the piece's own colour, so faces stay readable in dim halls
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * ${k.toFixed(3)};`); };
  m.customProgramCacheKey = () => `figure${k}`;
  return m;
};
/** Skin and cloth. */
export const MATTE = lift(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: THREE.DoubleSide }), 0.14);
/** Beads, eyes and glasses. */
export const GLOSS = lift(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, side: THREE.DoubleSide }), 0.1);

type Tint = number | THREE.Color | ((x: number, y: number, z: number, out: THREE.Color) => void);
const tmp = new THREE.Color();
/** Store the colour per vertex and keep only the attributes every piece shares, so pieces can merge. */
export function paint(g: THREE.BufferGeometry, tint: Tint) {
  const p = g.attributes.position, a = new Float32Array(p.count * 3);
  if (typeof tint !== 'function') tmp.set(tint);
  for (let i = 0; i < p.count; i++) { if (typeof tint === 'function') tint(p.getX(i), p.getY(i), p.getZ(i), tmp); tmp.toArray(a, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
  return g;
}

function grid(nu: number, nv: number, at: (u: number, v: number, o: THREE.Vector3) => void, wrap = false) {
  const pos: number[] = [], idx: number[] = [], o = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { at(i / nu, j / nv, o); pos.push(o.x, o.y, o.z); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (wrap) { // one smooth normal along the seam
    const n = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let j = 0; j <= nv; j++) { const s = j * (nu + 1), e = s + nu; a.fromBufferAttribute(n, s).add(b.fromBufferAttribute(n, e)).normalize(); n.setXYZ(s, a.x, a.y, a.z); n.setXYZ(e, a.x, a.y, a.z); }
  }
  return g;
}

export type Ring = [y: number, rx: number, rz: number];
/** Half-widths of a stack of oval rings at height y (rings run top to bottom). */
export function girth(rings: Ring[], y: number): [number, number] {
  if (y >= rings[0][0]) return [rings[0][1], rings[0][2]];
  for (let i = 1; i < rings.length; i++) if (y >= rings[i][0]) {
    const a = rings[i - 1], b = rings[i], f = THREE.MathUtils.smoothstep((a[0] - y) / (a[0] - b[0]), 0, 1);
    return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }
  const e = rings[rings.length - 1]; return [e[1], e[2]];
}
/** Cloth wrapped round the rings. `gap` leaves the front open; top and bottom edges may follow the angle (0 = front). */
export function cloth(rings: Ring[], o: { gap?: number; out?: number; seg?: number; rows?: number; top?: (a: number) => number; bottom?: (a: number) => number; fold?: number } = {}) {
  const gap = o.gap ?? 0, y1 = rings[rings.length - 1][0];
  return grid(o.seg ?? 20, o.rows ?? 8, (u, v, p) => {
    const a = gap + u * (Math.PI * 2 - gap * 2);
    const t = o.top?.(a) ?? rings[0][0], b = o.bottom?.(a) ?? y1, y = t + (b - t) * v;
    const [rx, rz] = girth(rings, y), k = (o.out ?? 0) + (o.fold ?? 0) * v * Math.cos(a * 7);
    p.set(Math.sin(a) * (rx + k), y, Math.cos(a) * (rz + k));
  }, gap === 0);
}

type Surface = (a: number, b: number, out: number, p: THREE.Vector3) => THREE.Vector3;
/** A band of cloth or hair following a path of surface coordinates. */
export function ribbon(on: Surface, path: [number, number][], width: (t: number) => number, out: number, n = 14) {
  const c = new THREE.CatmullRomCurve3(path.map(([a, b]) => new THREE.Vector3(a, b, 0))), q = new THREE.Vector3(), d = new THREE.Vector3();
  return grid(n, 2, (u, v, p) => {
    c.getPoint(u, q); c.getTangent(u, d);
    const w = width(u) * (v - 0.5);
    on(q.x - d.y * w, q.y + d.x * w, out + (v === 0.5 ? 0.004 : 0), p);
  });
}
/** A flat spot on the surface: oval, or an almond when `almond` > 0. */
export function spot(on: Surface, a: number, b: number, ra: number, rb: number, out: number, almond = 0, n = 20) {
  return grid(n, 3, (u, v, p) => {
    const t = u * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    const pinch = 1 - almond * c * c * c * c;
    on(a + c * ra * v, b + s * rb * v * pinch, out, p);
  });
}

// ---- the head: a sphere pushed into a child's head (full cheeks, small chin, button nose)
const R = 0.27;
const g2 = (x: number, y: number, sx: number, sy: number) => Math.exp(-(x * x) / (sx * sx) - (y * y) / (sy * sy));
/** Surface of the head. a = angle round from the face, b = elevation (radians). */
export const headAt: Surface = (a, b, out, p) => {
  const y = Math.sin(b), front = Math.cos(a) * Math.cos(b), low = Math.max(0, -y);
  let r = R;
  r += 0.026 * g2(Math.abs(a) - 0.6, b + 0.55, 0.42, 0.32);           // cheeks
  r += 0.034 * g2(a, b + 0.2, 0.125, 0.095);                            // tip of the nose
  r += 0.012 * g2(a, b + 0.03, 0.09, 0.16);                            // bridge
  r += 0.012 * g2(Math.abs(a) - 0.13, b + 0.215, 0.07, 0.055);           // nostrils
  r -= 0.012 * g2(Math.abs(a) - 0.36, b - 0.02, 0.17, 0.13);           // eye sockets
  r += 0.010 * g2(a, b + 0.47, 0.2, 0.09);                             // lips
  r += 0.01 * g2(a, b + 0.84, 0.3, 0.18);                              // chin
  r += out;
  const c = Math.cos(b);
  const jaw = 1 - 0.1 * low * low;
  p.set(Math.sin(a) * c * r * 0.92 * jaw, y * r * (y < 0 ? 1.07 : 1.1), Math.cos(a) * c * r * (front > 0 ? 0.98 : 1.04) * jaw);
  return p;
};
/** 0 on the face, 1 under the shaven hair: across the forehead, down the temples, behind the ears to the nape. */
function hairMask(a: number, b: number) {
  const k = Math.abs(a);
  const line = k < 0.95 ? 0.62 - 0.06 * (k / 0.95) ** 4 : k < 1.35 ? 0.56 - THREE.MathUtils.smoothstep(k, 0.95, 1.35) * 0.5 : k < 1.75 ? 0.06 : 0.06 - Math.min(1, (k - 1.75) / 0.5) * 0.62;
  return THREE.MathUtils.smoothstep(b, line - 0.13, line + 0.12);
}
export function headGeometry(skin: THREE.Color, stubble: THREE.Color, blush: THREE.Color, nu = 52, nv = 34) {
  // more vertices round the face than behind it
  const col: number[] = [], c = new THREE.Color();
  const ang = (u: number, v: number): [number, number] => { const s = (u - 0.5) * Math.PI * 2, w = (0.5 - v) * Math.PI; return [s - 0.5 * Math.sin(s), w - 0.16 * Math.sin(2 * w)]; };
  const g = grid(nu, nv, (u, v, p) => {
    const [a, b] = ang(u, v); headAt(a, b, 0, p);
    c.copy(skin).lerp(blush, 0.5 * g2(Math.abs(a) - 0.66, b + 0.36, 0.26, 0.2) + 0.22 * g2(a, b + 0.2, 0.12, 0.08));
    c.lerp(stubble, hairMask(a, b)); col.push(c.r, c.g, c.b);
  }, true);
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
/** Hair standing `thick` off the scalp, dipping under the skin along the hairline. */
export const hairShell = (thick: number) => grid(28, 18, (u, v, p) => {
  const a = (u - 0.5) * Math.PI * 2, b = (0.5 - v) * Math.PI;
  headAt(a, b, -0.012 + (thick + 0.012) * hairMask(a, b), p);
}, true);

// ---- lighter meshes for figures: merged pieces come out unindexed (every corner stored apart)
/** Share corners that agree in place, colour and (nearly) direction: the same picture in about a fifth of the memory. */
export function weld(g: THREE.BufferGeometry) {
  if (g.index) return g;
  const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, n = P.length / 3;
  const first = new Map<number, number>(), next: number[] = [], p: number[] = [], q: number[] = [], c: number[] = [], idx = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const a = i * 3, key = (Math.round(P[a] * 1500) + 30000) * 3.6e9 + (Math.round(P[a + 1] * 1500) + 30000) * 60000 + Math.round(P[a + 2] * 1500) + 30000;
    let k = first.get(key) ?? -1; const head = k;
    while (k >= 0) { const b = k * 3; if (N[a] * q[b] + N[a + 1] * q[b + 1] + N[a + 2] * q[b + 2] > 0.97 && Math.abs(C[a] - c[b]) + Math.abs(C[a + 1] - c[b + 1]) + Math.abs(C[a + 2] - c[b + 2]) < 0.004) break; k = next[k]; }
    if (k < 0) { k = next.length; next.push(head); first.set(key, k); p.push(P[a], P[a + 1], P[a + 2]); q.push(N[a], N[a + 1], N[a + 2]); c.push(C[a], C[a + 1], C[a + 2]); }
    idx[i] = k;
  }
  return packed(p, q, c, idx);
}
const packed = (p: number[], q: number[], c: number[], idx: ArrayLike<number>) => {
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  o.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(q, (v) => Math.round(v * 127)), 3, true)); o.setAttribute('color', new THREE.BufferAttribute(Uint8Array.from(c, (v) => Math.round(Math.min(1, v) * 255)), 3, true));
  o.setIndex(new THREE.BufferAttribute(p.length / 3 < 65536 ? Uint16Array.from(idx) : Uint32Array.from(idx), 1)); return o;
};
/** A still copy of a whole figure as one mesh (one draw call), for when it is far away. */
export function fuse(root: THREE.Object3D) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), m4 = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), p: number[] = [], q: number[] = [], c: number[] = [], idx: number[] = [];
  root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const { position: P, normal: N, color: C } = m.geometry.attributes, base = p.length / 3, ix = m.geometry.index; m4.multiplyMatrices(inv, m.matrixWorld); nm.getNormalMatrix(m4);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m4); p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); q.push(v.x, v.y, v.z); c.push(C.getX(i), C.getY(i), C.getZ(i)); }
    for (let i = 0, n = ix ? ix.count : P.count; i < n; i++) idx.push(base + (ix ? ix.getX(i) : i)); });
  return packed(p, q, c, idx);
}
