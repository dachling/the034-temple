import * as THREE from 'three';
import { M, type Built } from './architecture';

// ---------------------------------------------------------------------------
// 大雄宝殿 Main Buddha Hall: the three Buddhas on their lotus dais (横三世佛), modelled on the owner's reference
// photos (2026-12-21): bright gilt bodies with lapis-blue curled hair and a red ushnisha jewel, a gilt robe over
// both shoulders with red-lined edges and 卍 on the bare chest, three-tier lotus thrones of red-rimmed gold
// petals, and tall flame mandorlas: a red flame border round a panel of gold openwork with head and body haloes.
// Shakyamuni in the centre raises his right hand in blessing; Amitabha (west) holds a lotus in both hands;
// the Medicine Buddha (east) holds his lidded lapis medicine bowl. Every part is static, so the world's merge
// folds the whole triad into a handful of draw calls.
// ---------------------------------------------------------------------------
type P = Record<string, any>;
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
// no environment map in this scene, so a fully metallic gold reads brown: keep it half-metal with a warm glow
const GOLD = M.gilt;
const GOLD2 = std({ color: 0xe6b450, metalness: 0.45, roughness: 0.35, emissive: 0x6a4208, emissiveIntensity: 0.55, side: THREE.DoubleSide });
const ROBE = std({ color: 0xdcaa40, metalness: 0.42, roughness: 0.4, emissive: 0x5e3a06, emissiveIntensity: 0.55 });
const FOLD = std({ color: 0xa8741e, metalness: 0.4, roughness: 0.5, emissive: 0x3a2204, emissiveIntensity: 0.4 });
const LACQUER = std({ color: 0xc0281c, roughness: 0.5, emissive: 0x4a0804, emissiveIntensity: 0.55, side: THREE.DoubleSide });
const LINE = std({ color: 0x5a3a14, roughness: 0.7 });
const ROSE = std({ color: 0xf0b9a8, metalness: 0.25, roughness: 0.45, emissive: 0x4a2418, emissiveIntensity: 0.4 });
const AURA = std({ color: 0xffd98a, emissive: 0xffb43c, emissiveIntensity: 0.55, metalness: 0.3, roughness: 0.4, side: THREE.DoubleSide });
const LAPIS = std({ color: 0x2b55a8, roughness: 0.25, metalness: 0.2 });

/** Seeded random so every visitor sees the same carving. */
function rng(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
let texCache: { hair: THREE.MeshStandardMaterial; openwork: THREE.MeshStandardMaterial } | null = null;
/** Canvas textures (made on first use, browser only): tight hair curls, and the mandorla's gold openwork scrolls. */
function textured() {
  if (texCache) return texCache;
  const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // hair: lapis curls in rows
  const hc = canvas(64, 64), h = hc.getContext('2d')!;
  h.fillStyle = '#1c2850'; h.fillRect(0, 0, 64, 64);
  for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
    const x = col * 8 + 4 + (row % 2) * 4, y = row * 8 + 4;
    const g = h.createRadialGradient(x - 1, y - 1, 0.5, x, y, 4);
    g.addColorStop(0, '#5a74b8'); g.addColorStop(0.6, '#2f4282'); g.addColorStop(1, '#1c2850');
    h.fillStyle = g; h.beginPath(); h.arc(x, y, 3.6, 0, Math.PI * 2); h.fill();
  }
  const hairTex = new THREE.CanvasTexture(hc); hairTex.wrapS = hairTex.wrapT = THREE.RepeatWrapping; hairTex.repeat.set(10, 4);
  hairTex.colorSpace = THREE.SRGBColorSpace;
  // openwork: gold scrolls and small flowers on a deep red-brown ground (mirrored left/right like the carving)
  const W = 256, H = 512, oc = canvas(W, H), o = oc.getContext('2d')!;
  o.fillStyle = '#3a1006'; o.fillRect(0, 0, W, H);
  const r = rng(34);
  o.strokeStyle = '#f2c35a'; o.lineCap = 'round';
  const scroll = (x: number, y: number, s: number, dir: number) => {
    o.lineWidth = 2.2 + s * 0.08; o.beginPath();
    for (let t = 0; t <= 1; t += 0.04) {
      const a = dir * t * Math.PI * 3.2, rr = s * (1 - t * 0.85);
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (t === 0) o.moveTo(px, py); else o.lineTo(px, py);
    }
    o.stroke();
  };
  for (let i = 0; i < 90; i++) {
    const x = r() * W / 2, y = r() * H, s = 7 + r() * 12, d = r() < 0.5 ? 1 : -1;
    scroll(x, y, s, d); scroll(W - x, y, s, -d);
  }
  o.fillStyle = '#ffd77a';
  for (let i = 0; i < 40; i++) {
    const x = r() * W / 2, y = r() * H;
    for (const px of [x, W - x]) for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; o.beginPath(); o.arc(px + Math.cos(a) * 3.2, y + Math.sin(a) * 3.2, 2, 0, Math.PI * 2); o.fill(); }
  }
  const owTex = new THREE.CanvasTexture(oc); owTex.colorSpace = THREE.SRGBColorSpace; owTex.anisotropy = 4;
  texCache = {
    hair: std({ map: hairTex, roughness: 0.55 }),
    openwork: std({ map: owTex, emissiveMap: owTex, emissive: 0xb07020, emissiveIntensity: 0.55, metalness: 0.35, roughness: 0.45, side: THREE.DoubleSide }),
  };
  return texCache;
}

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
}
const box = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 16) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
const sph = (r: number, mat: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, ws = 12, hs = 8) => {
  const m = mesh(new THREE.SphereGeometry(r, ws, hs), mat, x, y, z); m.scale.set(sx, sy, sz); return m;
};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** A tapered tube from a (radius ra) to b (radius rb): sleeves and forearms. */
function tube(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, mat: THREE.Material, seg = 12) {
  const m = mesh(new THREE.CylinderGeometry(rb, ra, a.distanceTo(b), seg), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}
/** A thin arc (closed eye, brow, smile, robe fold) on a plane facing +z. up = arc bulges upwards. */
function arc(r: number, x: number, y: number, z: number, up: boolean, t = 0.012, mat: THREE.Material = LINE, span = 0.8) {
  const m = mesh(new THREE.TorusGeometry(r, t, 4, 12, Math.PI * span), mat, x, y, z);
  m.rotation.z = (up ? 0 : Math.PI) + Math.PI * (1 - span) / 2;
  return m;
}
const shapeGeo = (pts: number[][], seg = 6) => {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 2) s.quadraticCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
  return new THREE.ShapeGeometry(s, seg);
};

/**
 * Open shell round the y axis, like a lathe, but with a front opening whose half-angle gap(y) changes with height:
 * the robe's V neckline. profile = [radius, y] from bottom to top; phi = 0 faces +z.
 */
function shell(profile: number[][], gap: (y: number) => number, from = 0, to = 1, segs = 20) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  profile.forEach(([r, y], j) => {
    const g = gap(y), span = Math.PI * 2 - 2 * g;
    for (let i = 0; i <= segs; i++) {
      const u = from + (to - from) * (i / segs), phi = g + u * span;
      pos.push(Math.sin(phi) * r, y, Math.cos(phi) * r); uv.push(u, j / (profile.length - 1));
    }
  });
  const row = segs + 1;
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segs; i++) {
    const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}

/** Lotus petal: pointed tip, cupped (edges curl inwards, -z), tip flicks outwards (+z). Base at the origin. */
function petalGeo(w: number, h: number, cup = 0.5, flick = 0.25) {
  const g = shapeGeo([[0, 0], [w * 0.75, h * 0.08], [w * 0.5, h * 0.55], [w * 0.28, h * 0.88], [0, h], [-w * 0.28, h * 0.88], [-w * 0.5, h * 0.55], [-w * 0.75, h * 0.08], [0, 0]], 4);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / w, y = p.getY(i) / h;
    p.setZ(i, -cup * w * x * x * 1.6 + flick * h * Math.pow(y, 3) - 0.12 * h * Math.sin(y * Math.PI));
  }
  g.computeVertexNormals();
  return g;
}
const PETALS = { big: petalGeo(0.62, 0.78), mid: petalGeo(0.5, 0.62), small: petalGeo(0.36, 0.46, 0.5, 0.3), down: petalGeo(0.5, 0.42, 0.4, 0.1) };

/** A ring of petals, gold faces with red-lacquer rims behind. tilt > 0 leans the tips outwards. */
function petalRing(g: THREE.Group, geo: THREE.BufferGeometry, n: number, r: number, y: number, tilt: number, off = 0, rim = true) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + off;
    for (const [mat, k, dz] of rim ? [[GOLD2, 1, 0], [LACQUER, 1.1, -0.025]] as const : [[GOLD2, 1, 0]] as const) {
      const p = mesh(geo, mat, Math.cos(a) * (r + dz), y, Math.sin(a) * (r + dz));
      p.scale.setScalar(k); p.rotation.set(tilt, Math.PI / 2 - a, 0, 'YXZ'); g.add(p);
    }
  }
}

/** Lotus throne after the photos: octagonal red-and-gold base, a ring of down-turned petals, then three tiers of
 * upturned red-rimmed petals. Seat top at y = 1.05. */
function lotusThrone() {
  const g = new THREE.Group();
  g.add(cyl(1.45, 1.58, 0.2, M.darkRed, 0, 0.1, 0, 8));
  g.add(cyl(1.5, 1.5, 0.05, GOLD, 0, 0.22, 0, 8));
  g.add(cyl(1.18, 1.34, 0.22, GOLD, 0, 0.35, 0, 8));
  g.add(cyl(1.2, 1.2, 0.04, M.red, 0, 0.47, 0, 8));
  petalRing(g, PETALS.down, 12, 1.12, 0.5, Math.PI - 0.75, 0, false); // 覆莲, tips pointing down and out
  g.add(cyl(0.95, 1.0, 0.2, M.darkRed, 0, 0.56, 0, 16));
  g.add(cyl(1.22, 0.92, 0.42, GOLD, 0, 0.84, 0, 16));
  petalRing(g, PETALS.big, 14, 1.12, 0.6, 0.62);
  petalRing(g, PETALS.mid, 14, 1.06, 0.74, 0.42, Math.PI / 14);
  petalRing(g, PETALS.small, 14, 0.98, 0.88, 0.22, 0, false); // the inner ring's rims are hidden anyway
  g.add(cyl(1.08, 1.08, 0.05, GOLD, 0, 1.04, 0, 16));
  return g;
}

/** 卍 in red on the chest: the arms turn anticlockwise (top arm to the left), as on Chinese Buddha images. */
function wan(x: number, y: number, z: number, s: number, rx: number) {
  const g = new THREE.Group(), t = s * 0.2;
  g.add(box(t, s * 2, t, M.red, 0, 0, 0), box(s * 2, t, t, M.red, 0, 0, 0));
  g.add(box(s, t, t, M.red, -s / 2, s, 0), box(t, s, t, M.red, s, s / 2, 0), box(s, t, t, M.red, s / 2, -s, 0), box(t, s, t, M.red, -s, -s / 2, 0));
  g.position.set(x, y, z); g.rotation.x = rx; g.scale.setScalar(1);
  return g;
}

/** A seated Buddha (about 4.3 m tall with the throne at scale 1), facing +z. */
function buddhaFigure(kind: 'shakyamuni' | 'amitabha' | 'bhaisajya') {
  const T = textured();
  let g = new THREE.Group();
  g.add(lotusThrone());
  // crossed legs wrapped in the robe, with the hem hanging over the front of the seat and U-folds across the shins
  g.add(sph(1.0, ROBE, 0, 1.3, 0.22, 1.28, 0.36, 0.86, 18, 10));
  const hang = mesh(new THREE.CylinderGeometry(1.02, 1.16, 0.34, 20, 1, true, -Math.PI * 0.42, Math.PI * 0.84), ROBE, 0, 1.0, 0.24); hang.scale.z = 0.82; g.add(hang);
  for (const [r, y] of [[0.34, 1.5], [0.62, 1.55]]) { const f = arc(r, 0, y, 1.0, false, 0.026, FOLD, 0.7); f.rotation.x = -0.35; g.add(f); }
  for (const s of [-1, 1]) { const f = arc(0.3, s * 0.85, 1.42, 0.84, false, 0.022, FOLD, 0.6); f.rotation.y = s * 0.7; g.add(f); }
  // body: bare gilt chest inside a robe over both shoulders; the opening is a V, wide at the collar bones
  const prof = [[0.001, 0], [0.82, 0.02], [0.8, 0.5], [0.75, 0.95], [0.85, 1.3], [0.68, 1.53], [0.32, 1.66], [0.19, 1.7], [0.001, 1.72]].map(([x, y]) => new THREE.Vector2(x, y));
  const torso = mesh(new THREE.LatheGeometry(prof, 20), GOLD, 0, 1.25, 0); torso.scale.z = 0.68; g.add(torso);
  const robeProf = [[0.86, 0.02], [0.84, 0.5], [0.79, 0.92], [0.89, 1.3], [0.73, 1.53], [0.37, 1.67], [0.24, 1.72]];
  const gap = (y: number) => (y < 1.08 ? 0 : 0.16 + (y - 1.08) * 0.75);
  const robe = mesh(shell(robeProf, gap), ROBE, 0, 1.25, 0); robe.scale.z = 0.7; g.add(robe);
  // red-lined robe edges down both sides of the opening, and the red band of the under-robe across the waist
  const trim = (from: number, to: number) => { const m = mesh(shell(robeProf.slice(2).map(([r, y]) => [r + 0.012, y]), gap, from, to, 2), LACQUER, 0, 1.25, 0); m.scale.z = 0.7; return m; };
  g.add(trim(0, 0.03), trim(0.97, 1));
  const band = mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.07, 20, 1, true, -Math.PI * 0.35, Math.PI * 0.7), LACQUER, 0, 2.34, 0); band.scale.z = 0.7; g.add(band);
  g.add(wan(0, 2.62, 0.56, 0.062, -0.2));
  // neck (with the three beauty folds) and head; the head is built at 1.0 and scaled 1.12 about the neck (y 3.1)
  // to the fuller proportions of the photos
  g.add(cyl(0.2, 0.24, 0.32, GOLD, 0, 3.02, 0.02, 12));
  g.add(arc(0.2, 0, 3.0, 0.16, false, 0.01, FOLD, 0.6));
  const body = g; const head = new THREE.Group(); head.scale.setScalar(1.12); head.position.set(0, 3.1 * (1 - 1.12), 0.01); body.add(head);
  g = head;
  g.add(sph(0.5, GOLD, 0, 3.44, 0.02, 0.94, 1.08, 0.96, 18, 14));
  // tight lapis curls, the ushnisha, and its red jewel
  const hair = mesh(new THREE.SphereGeometry(0.515, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.37), T.hair, 0, 3.45, 0.0); hair.scale.set(0.95, 1.08, 0.98); g.add(hair);
  g.add(sph(0.3, T.hair, 0, 3.95, -0.02, 1, 0.92, 1, 14, 10));
  g.add(sph(0.075, M.red, 0, 3.86, 0.29, 1, 1, 0.7));
  // a serene face: half-closed eyes, arched brows, urna, nose, faint smile, long ear lobes
  for (const s of [-1, 1]) {
    g.add(arc(0.085, s * 0.165, 3.46, 0.45, false));
    g.add(arc(0.13, s * 0.175, 3.56, 0.44, true, 0.01));
    g.add(sph(0.1, GOLD, s * 0.47, 3.3, 0.0, 0.45, 2.4, 0.7, 8, 6));
  }
  g.add(sph(0.032, AURA, 0, 3.57, 0.49));
  const nose = mesh(new THREE.ConeGeometry(0.05, 0.16, 6), GOLD, 0, 3.38, 0.48); nose.rotation.x = 0.35; g.add(nose);
  g.add(arc(0.05, 0, 3.27, 0.47, false, 0.011, FOLD));
  g = body;
  // arms: robed sleeves from the shoulders, the wide sleeve ends hanging beside the knees
  const hand = (x: number, y: number, z: number, sx = 1, sy = 0.42, sz = 1.3) => sph(0.16, GOLD, x, y, z, sx, sy, sz, 10, 6);
  for (const s of [-1, 1]) {
    g.add(sph(0.36, ROBE, s * 0.72, 2.7, 0, 1, 0.85, 1, 12, 8));
    g.add(tube(V(s * 0.76, 2.72, 0), V(s * 0.98, 1.92, 0.26), 0.27, 0.34, ROBE));
    g.add(tube(V(s * 0.98, 1.95, 0.28), V(s * 1.08, 1.18, 0.42), 0.3, 0.44, ROBE));
  }
  const toLap = (s: number) => g.add(tube(V(s * 0.96, 1.92, 0.32), V(s * 0.3, 1.66, 0.64), 0.22, 0.2, ROBE));
  if (kind === 'shakyamuni') {
    // left hand rests in the lap; the right is raised before the chest, palm out, in blessing (施无畏印).
    // He faces +z, so his right hand is on the -x side (the visitor's left).
    toLap(1); g.add(hand(0.12, 1.66, 0.68));
    g.add(tube(V(-0.96, 1.94, 0.32), V(-0.74, 2.48, 0.7), 0.22, 0.2, ROBE));
    const palm = sph(0.16, GOLD, -0.72, 2.72, 0.76, 0.85, 1.45, 0.42, 10, 8); palm.rotation.x = -0.12; g.add(palm);
    g.add(sph(0.05, GOLD, -0.6, 2.66, 0.8, 1, 1.6, 1, 6, 4)); // thumb
  } else {
    // both hands one over the other in the lap, holding the emblem
    toLap(-1); toLap(1);
    g.add(hand(-0.06, 1.65, 0.68), hand(0.06, 1.7, 0.68));
    if (kind === 'amitabha') {
      // a gilt lotus pedestal with a pink lotus flower
      g.add(cyl(0.16, 0.1, 0.1, GOLD, 0, 1.8, 0.68, 12));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const pe = sph(0.08, ROSE, Math.cos(a) * 0.1, 1.92, 0.68 + Math.sin(a) * 0.1, 1, 0.75, 0.45, 6, 4); pe.rotation.y = -a; pe.rotation.z = 0.45; g.add(pe);
      }
      g.add(sph(0.06, GOLD, 0, 1.95, 0.68));
    } else {
      // the lapis medicine bowl with a gilt lid crowned by a small tiered stupa
      g.add(mesh(new THREE.LatheGeometry([[0.001, 0], [0.12, 0.01], [0.19, 0.08], [0.2, 0.16]].map(([x, y]) => new THREE.Vector2(x, y)), 14), LAPIS, 0, 1.76, 0.68));
      g.add(cyl(0.05, 0.21, 0.08, GOLD, 0, 1.96, 0.68, 14));
      for (let i = 0; i < 3; i++) g.add(cyl(0.1 - i * 0.025, 0.12 - i * 0.025, 0.05, GOLD, 0, 2.03 + i * 0.07, 0.68, 8));
      g.add(mesh(new THREE.ConeGeometry(0.035, 0.14, 8), GOLD, 0, 2.29, 0.68));
    }
  }
  return g;
}

/** Tall flame mandorla (背光) standing behind a Buddha (faces +z): red flame border, gold openwork, head and body haloes. */
function mandorla(s: number) {
  const T = textured();
  const g = new THREE.Group();
  const W = 1.85, B = 0.5, SH = 3.1, TOP = 5.65;
  const outline = (k: number) => {
    const sh = new THREE.Shape(), w = W * k, top = B + (TOP - B) * k;
    sh.moveTo(-w, B); sh.lineTo(w, B); sh.lineTo(w, SH);
    sh.bezierCurveTo(w, SH + 1.5 * k, w * 0.2, top - 0.75 * k, 0, top);
    sh.bezierCurveTo(-w * 0.2, top - 0.75 * k, -w, SH + 1.5 * k, -w, SH);
    sh.lineTo(-w, B);
    return sh;
  };
  const layer = (k: number, mat: THREE.Material, z: number) => {
    const geo = new THREE.ShapeGeometry(outline(k), 14);
    // ShapeGeometry's uv is raw x/y: stretch it over the whole panel for the openwork texture
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + W) / (2 * W), (p.getY(i) - B) / (TOP - B));
    return mesh(geo, mat, 0, 0, z);
  };
  g.add(layer(1, GOLD2, 0), layer(0.965, LACQUER, 0.015), layer(0.82, GOLD2, 0.03), layer(0.79, T.openwork, 0.045));
  // flame tongues licking outwards and upwards round the border
  const flame = shapeGeo([[-0.13, 0], [-0.16, 0.2], [0.02, 0.42], [-0.02, 0.22], [0.13, 0]], 5);
  const pts = outline(1).getSpacedPoints(64), c = new THREE.Vector2(0, 2.6);
  for (let i = 1; i < pts.length - 1; i += 2) {
    const p = pts[i];
    if (p.y < 1.0) continue;
    const t = pts[i + 1].clone().sub(pts[i - 1]).normalize();
    let n = new THREE.Vector2(t.y, -t.x);
    if (n.dot(p.clone().sub(c)) < 0) n.negate();
    n = n.add(new THREE.Vector2(0, 0.5)).normalize();
    const f = mesh(flame, i % 4 === 1 ? LACQUER : GOLD2, p.x - n.x * 0.04, p.y - n.y * 0.04, 0.01);
    f.rotation.z = Math.atan2(n.y, n.x) - Math.PI / 2; g.add(f);
  }
  // head halo: gilt rings round a red disc with a lotus-petal border; body halo: a gilt oval ring
  const hy = 3.48; // head centre after the head's 1.12 scale about the neck
  g.add(mesh(new THREE.RingGeometry(0.66, 0.76, 36), GOLD2, 0, hy, 0.07));
  g.add(mesh(new THREE.CircleGeometry(0.66, 36), LACQUER, 0, hy, 0.06));
  g.add(mesh(new THREE.RingGeometry(0.44, 0.5, 36), GOLD2, 0, hy, 0.075));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, pe = sph(0.07, GOLD2, Math.cos(a) * 0.58, hy + Math.sin(a) * 0.58, 0.075, 1, 0.5, 0.3, 6, 4);
    pe.rotation.z = a; g.add(pe);
  }
  const body = mesh(new THREE.RingGeometry(1.14, 1.24, 40, 1, -Math.PI * 0.15, Math.PI * 1.3), GOLD2, 0, 2.15, 0.06); body.scale.y = 1.12; g.add(body);
  // a flaming jewel at the peak
  g.add(sph(0.12, M.red, 0, TOP + 0.05, 0.04, 1, 1.3, 0.6, 8, 6));
  g.scale.setScalar(s);
  return g;
}

/**
 * The whole altar platform. Params: spacing between Buddhas, scale (centre) and sideScale, width/depth of the dais.
 * Origin = centre of the dais front edge at floor level; Buddhas face +z.
 */
function buddhaTriad(p: P): Built {
  const sp = p.spacing ?? 5, s = p.scale ?? 1.05, ss = p.sideScale ?? 0.92;
  const W = p.w ?? 15.5, D = p.d ?? 3.8, H = 1.0;
  const g = new THREE.Group();
  // Sumeru dais: white-stone plinth, red waist with gold panels, white top slab, a row of lotus petals on the lip
  g.add(box(W, 0.25, D, M.white, 0, 0.125, -D / 2));
  g.add(box(W - 0.5, 0.5, D - 0.4, M.darkRed, 0, 0.5, -D / 2));
  for (let i = 0; i < 7; i++) g.add(box((W - 1.5) / 7 - 0.35, 0.3, 0.04, GOLD, -W / 2 + 0.75 + (i + 0.5) * ((W - 1.5) / 7), 0.5, -0.2 + 0.02));
  g.add(box(W, 0.25, D, M.white, 0, 0.875, -D / 2));
  const lip = new THREE.SphereGeometry(0.2, 5, 3); lip.scale(1, 0.5, 0.6);
  for (let i = 0; i < 20; i++) { const m = mesh(lip, GOLD, -W / 2 + 0.3 + i * ((W - 0.6) / 19), 1.02, -0.06); m.rotation.x = -0.5; g.add(m); }
  // dark red backdrop with a gold frame so the statues stand out
  const bz = -D - 0.05;
  g.add(box(W + 0.4, 6.2, 0.14, M.darkRed, 0, 3.1, bz));
  g.add(box(W + 0.6, 0.16, 0.2, GOLD, 0, 6.2, bz + 0.02));
  for (const x of [-(W / 2 + 0.25), W / 2 + 0.25]) g.add(box(0.18, 6.2, 0.2, GOLD, x, 3.1, bz + 0.02));
  const kinds = [['amitabha', -sp, ss], ['shakyamuni', 0, s], ['bhaisajya', sp, ss]] as const;
  for (const [kind, x, sc] of kinds) {
    const fig = buddhaFigure(kind); fig.scale.setScalar(sc); fig.position.set(x, H, -D / 2 + 0.15);
    g.add(fig);
    const mn = mandorla(sc); mn.position.set(x, H, -D / 2 - 0.95 * sc); g.add(mn);
  }
  // eternal lamps (lotus oil lamps) at the dais corners
  const lamp = M.interiorLamp;
  for (const x of [-W / 2 + 0.5, W / 2 - 0.5]) {
    g.add(cyl(0.08, 0.14, 1.1, GOLD, x, 1.55, -0.45, 8));
    g.add(cyl(0.26, 0.12, 0.16, GOLD, x, 2.15, -0.45, 10));
    g.add(sph(0.12, lamp, x, 2.3, -0.45, 1, 1.5, 1, 8, 6));
  }
  // kneeling cushions for visitors in front of the offering table
  const cush = M.red;
  for (const x of [-2.4, 0, 2.4]) g.add(cyl(0.5, 0.55, 0.22, cush, x, 0.11, p.cushionZ ?? 3.4, 16));
  g.userData.buddhas = kinds.map(([k]) => k);
  g.name = 'buddhaTriad';
  return { group: g, colliders: [{ x: 0, z: -D / 2, hw: W / 2, hd: D / 2 + 0.1 }] };
}

/**
 * 药师殿 (WD-05): the Medicine Buddha alone, the same figure as the triad's east Buddha (lapis bowl in his lap) with
 * his mandorla, on a smaller Sumeru dais. It shares every material with the triad, so the world's merge adds no draws.
 * Origin = centre of the dais front edge at floor level; he faces +z.
 */
function medicineBuddha(p: P): Built {
  const s = p.scale ?? 0.8, W = p.w ?? 3.8, D = p.d ?? 2.6, H = 0.8;
  const g = new THREE.Group();
  g.add(box(W, 0.2, D, M.white, 0, 0.1, -D / 2));
  g.add(box(W - 0.4, 0.4, D - 0.3, M.darkRed, 0, 0.4, -D / 2));
  for (let i = 0; i < 3; i++) g.add(box((W - 1) / 3 - 0.3, 0.24, 0.04, GOLD, -W / 2 + 0.5 + (i + 0.5) * ((W - 1) / 3), 0.4, -0.15 + 0.02));
  g.add(box(W, 0.2, D, M.white, 0, 0.7, -D / 2));
  const fig = buddhaFigure('bhaisajya'); fig.scale.setScalar(s); fig.position.set(0, H, -D / 2 + 0.1); g.add(fig);
  const mn = mandorla(s); mn.position.set(0, H, -D / 2 - 0.95 * s); g.add(mn);
  g.userData.buddhas = ['bhaisajya'];
  g.name = 'medicineBuddha';
  return { group: g, colliders: [{ x: 0, z: -D / 2, hw: W / 2, hd: D / 2 + 0.1 }] };
}

export const MAINHALL_BUILDERS: Record<string, (p: P) => Built> = { buddhaTriad, medicineBuddha };
