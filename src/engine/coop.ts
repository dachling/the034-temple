import * as THREE from 'three';
import type { Built } from './architecture';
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

export const COOP_BUILDERS = { lampStand, lampFlames };
