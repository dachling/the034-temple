import * as THREE from 'three';
import type { Built } from './architecture';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { toon } from './legends';

// Phase 6: the 共燃心灯 lamp stand. A round stand of four brass tiers carrying 108 little lamp cups, inside the
// Main Buddha Hall. The stand and its cups are static (merged with the temple, no extra draw calls); the flames are
// one instanced mesh whose count is the number of lamps the room has lit, plus a soft halo shown only while the
// full stand shines after the room reaches its target.

const TIERS = [{ r: 1.28, y: 0.46, n: 36 }, { r: 1.03, y: 0.76, n: 30 }, { r: 0.78, y: 1.06, n: 24 }, { r: 0.53, y: 1.36, n: 18 }];
const BRASS = toon(0xc9a24a, 0.14), BRASS_DARK = toon(0x9a7a34, 0.08), WOOD = toon(0x6b2c1f, 0.05), CUP = toon(0xd9b45c, 0.16), LOTUS = toon(0xf2b8c8, 0.18);

/** where each lamp sits (local space, the cup's rim), outer tier first: the order in which lamps are lit */
function lampSpots(total: number) {
  const out: THREE.Vector3[] = [];
  for (const t of TIERS) for (let i = 0; i < t.n && out.length < total; i++) {
    const a = (i / t.n) * Math.PI * 2 + (t.n % 4) * 0.05;
    out.push(new THREE.Vector3(Math.sin(a) * t.r, t.y + 0.07, Math.cos(a) * t.r));
  }
  return out;
}

function part(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = true; return m;
}

/** The stand: plinth, column, four trays with their cups, and a lotus on top (static). */
export function lampStand(p: { lamps?: number }): Built {
  const g = new THREE.Group();
  g.add(part(new THREE.CylinderGeometry(1.5, 1.6, 0.16, 8), WOOD, 0, 0.08, 0));
  g.add(part(new THREE.CylinderGeometry(1.42, 1.42, 0.04, 8), BRASS_DARK, 0, 0.18, 0));
  g.add(part(new THREE.CylinderGeometry(0.09, 0.14, 1.5, 8), BRASS, 0, 0.9, 0));
  for (const t of TIERS) {
    g.add(part(new THREE.CylinderGeometry(t.r + 0.1, t.r + 0.06, 0.04, 24), BRASS, 0, t.y, 0));
    g.add(part(new THREE.TorusGeometry(t.r + 0.1, 0.015, 4, 24).rotateX(Math.PI / 2), BRASS_DARK, 0, t.y + 0.02, 0));
    for (const s of [0, 1, 2, 3]) {
      const a = s * Math.PI / 2 + Math.PI / 4;
      const spoke = part(new THREE.BoxGeometry(0.03, 0.03, t.r), BRASS_DARK, Math.sin(a) * t.r / 2, t.y - 0.03, Math.cos(a) * t.r / 2);
      spoke.rotation.y = a; g.add(spoke);
    }
  }
  const cup = new THREE.CylinderGeometry(0.045, 0.03, 0.05, 6);
  for (const v of lampSpots(p.lamps ?? 108)) g.add(part(cup, CUP, v.x, v.y - 0.045, v.z));
  // a lotus bud crowning the column
  const petal = new THREE.SphereGeometry(0.09, 6, 4);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const m = part(petal, LOTUS, Math.sin(a) * 0.07, 1.68, Math.cos(a) * 0.07); m.scale.set(0.6, 1.3, 0.6); m.rotation.set(Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4); g.add(m); }
  g.add(part(new THREE.SphereGeometry(0.06, 6, 4), BRASS, 0, 1.74, 0));
  return { group: g, colliders: [{ x: 0, z: 0, r: 1.55 }] };
}

const FLAME = new THREE.MeshBasicMaterial({ color: 0xff9a2e });
/** a soft round glow (a radial gradient drawn once), shown as one sprite round the full stand */
function haloTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!; const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,214,130,0.9)'); r.addColorStop(0.45, 'rgba(255,190,90,0.35)'); r.addColorStop(1, 'rgba(255,170,60,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let HALO: THREE.SpriteMaterial | null = null;

/** The flames: `set(n, glow)` shows the first n lamps lit; while glowing every flame burns tall and a halo shines. */
export function lampFlames(p: { lamps?: number }): Built {
  const g = new THREE.Group();
  const spots = lampSpots(p.lamps ?? 108);
  const geo = new THREE.ConeGeometry(0.022, 0.08, 6); geo.translate(0, 0.04, 0);
  const flames = new THREE.InstancedMesh(geo, FLAME, spots.length);
  flames.userData.dynamic = true; flames.castShadow = false; flames.receiveShadow = false;
  const m = new THREE.Matrix4();
  const place = (tall: number) => { spots.forEach((v, i) => flames.setMatrixAt(i, m.compose(v, new THREE.Quaternion(), new THREE.Vector3(1, tall, 1)))); flames.instanceMatrix.needsUpdate = true; };
  place(1);
  flames.computeBoundingSphere();
  flames.count = 0; flames.visible = false;
  g.add(flames);
  HALO ??= new THREE.SpriteMaterial({ map: haloTexture(), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  const halo = new THREE.Sprite(HALO);
  halo.scale.set(4.2, 3.6, 1); halo.position.y = 1.0; halo.visible = false; halo.renderOrder = 2;
  g.add(halo);
  let lit = 0, glowing = false;
  const api = {
    set(n: number, glow = false) {
      lit = Math.max(0, Math.min(spots.length, Math.floor(n)));
      if (glow !== glowing) { glowing = glow; place(glow ? 1.8 : 1); FLAME.color.setHex(glow ? 0xffd27a : 0xff9a2e); }
      flames.count = glowing ? spots.length : lit;
      flames.visible = flames.count > 0;
      halo.visible = glowing;
    },
    state: () => ({ lit, glow: glowing, shown: flames.visible ? flames.count : 0, halo: halo.visible }),
  };
  const update = (t: number) => {
    if (!flames.visible) return;
    // a gentle flicker of the whole stand (one colour change, no per-lamp work)
    const f = 0.92 + Math.sin(t * 7.3) * 0.04 + Math.sin(t * 13.1) * 0.03;
    if (!glowing) FLAME.color.setRGB(Math.min(1, f + 0.06), 0.6 * f, 0.18 * f);
    else if (HALO) HALO.opacity = 0.5 + Math.sin(t * 1.6) * 0.12;
  };
  return { group: g, colliders: [], update, api };
}

// ------------------------------------------------------------------------------------------------- the temple's bank of lamps
// Task 14: five long steps along the hall's west wall. Each lamp lit today, in any room of the temple, stands there.
// The steps are static; the lamps are one instanced mesh (cup, petals and flame in one vertex-coloured geometry).
const ROWS = 5, STEP_Y = 0.2, STEP_Z = 0.2, BANK_W = 7.4;
function bankSpots(total: number) {
  const out: THREE.Vector3[] = [], per = Math.ceil(total / ROWS);
  // lit from the middle of the lowest step outwards, so a few lamps look gathered rather than lost in a corner
  for (let row = 0; row < ROWS; row++) for (let i = 0; i < per && out.length < total; i++) {
    const k = (i % 2 ? 1 : -1) * Math.ceil(i / 2);
    out.push(new THREE.Vector3((k + (row % 2) * 0.5 - 0.25) * (BANK_W - 0.3) / per, 0.42 + row * STEP_Y, 0.42 - row * STEP_Z));
  }
  return out;
}
export function lampBank(): Built {
  const g = new THREE.Group();
  for (let r = 0; r < ROWS; r++) {
    const h = 0.4 + r * STEP_Y, z = 0.42 - r * STEP_Z;
    g.add(part(new THREE.BoxGeometry(BANK_W, h, STEP_Z), WOOD, 0, h / 2, z));
    g.add(part(new THREE.BoxGeometry(BANK_W + 0.04, 0.025, STEP_Z + 0.02), BRASS, 0, h + 0.005, z));
  }
  for (const s of [-1, 1]) g.add(part(new THREE.BoxGeometry(0.12, 1.35, ROWS * STEP_Z + 0.06), BRASS_DARK, s * (BANK_W / 2 + 0.06), 0.67, 0.02));
  return { group: g, colliders: [{ x: 0, z: 0.02, hw: BANK_W / 2 + 0.12, hd: ROWS * STEP_Z / 2 + 0.08 }] };
}

/** One little lotus lamp with vertex colours: `flame` adds the light. About 11 cm across. */
export function lotusLampGeometry(flame: boolean) {
  const geos: THREE.BufferGeometry[] = [];
  const add = (g0: THREE.BufferGeometry, hex: number) => {
    const g = g0.index ? g0.toNonIndexed() : g0; const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const s = 0.72 + 0.28 * Math.max(0, g.attributes.normal.getY(i)); a[i * 3] = c.r * s; a[i * 3 + 1] = c.g * s; a[i * 3 + 2] = c.b * s; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); geos.push(g);
  };
  const cup = new THREE.CylinderGeometry(0.036, 0.024, 0.045, 7); cup.translate(0, 0.0225, 0); add(cup, 0xc99a3c);
  for (let i = 0; i < 6; i++) { const p = new THREE.ConeGeometry(0.018, 0.055, 4); p.rotateX(0.75); p.translate(0, 0.036, 0.036); p.rotateY((i / 6) * Math.PI * 2); add(p, 0xe58fa8); }
  if (flame) { const f = new THREE.ConeGeometry(0.02, 0.085, 6); f.translate(0, 0.088, 0); const col = new THREE.Color(0xffc24a), n = f.toNonIndexed(), a = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = col.r * 1.15; a[i + 1] = col.g * 1.1; a[i + 2] = col.b; } n.setAttribute('color', new THREE.BufferAttribute(a, 3)); n.deleteAttribute('uv'); geos.push(n); }
  return mergeGeometries(geos, false)!.scale(1.25, 1.25, 1.25);
}

/** The lamps on the bank: `set(n)` shows n of them (never more than fit); `spot(i)` is where lamp i stands, in the world. */
export function lampBankLights(p: { lamps?: number }): Built {
  const g = new THREE.Group(); g.userData.lod = 45;
  const spots = bankSpots(p.lamps ?? 300);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const im = new THREE.InstancedMesh(lotusLampGeometry(true), mat, spots.length);
  im.userData.dynamic = true; im.castShadow = false; im.receiveShadow = false; im.name = 'lampBankLights';
  const m = new THREE.Matrix4(); spots.forEach((v, i) => im.setMatrixAt(i, m.makeTranslation(v.x, v.y, v.z)));
  im.computeBoundingSphere(); im.count = 0; im.visible = false; g.add(im);
  return {
    group: g, colliders: [],
    update: (t) => { if (im.visible) mat.color.setScalar(0.94 + Math.sin(t * 5.1) * 0.035 + Math.sin(t * 11.7) * 0.025); },
    api: {
      set: (n: number) => { im.count = Math.max(0, Math.min(spots.length, Math.floor(n))); im.visible = im.count > 0; },
      spot: (i: number) => g.localToWorld(spots[Math.max(0, Math.min(spots.length - 1, i))].clone()),
      state: () => ({ shown: im.visible ? im.count : 0, max: spots.length }),
    },
  };
}

export const COOP_BUILDERS = { lampStand, lampFlames, lampBank, lampBankLights };
