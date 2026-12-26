import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildStructure } from './architecture';
import { buildForest } from './foliage';
import { plantGroup, type PlantKind } from './garden';
import { compact, toon } from './legends';
import { heightAt } from './terrain';
import type { Season } from './types';
import type { World } from './world';

// Task 10 · the family garden: the family's Bodhi tree, a lane of lanterns, a lotus pond, flower beds and the family
// pavilion, inside a low white wall on the quiet ground behind the Ksitigarbha Hall (clear of the giant guardians' clouds). It exists only for people in a family's
// room: show(state) builds it, show(null) takes it away again, with its colliders.
// The layout is drawn in the garden's own frame: x to the right, z towards the gate. The gate faces south, like the temple's own.

/** centre in the world and half-size; the 'trees' line in the temple's config.ts keeps this ground free of wild trees */
export const FAMILY_AT = { x: -78.5, z: -37, hw: 11, hd: 10 };
export const FAMILY_FLOWERS: PlantKind[] = ['chrysanthemum', 'orchid', 'plum', 'peony', 'lotus'];
export const LANTERN_COLORS = [0xffb347, 0xff7f6b, 0xffd9a0, 0xf49ac1, 0x9fd8c4];
const DAY = 86400e3, TREE: [number, number] = [-5, -4.8], POND: [number, number] = [-5.6, 4], PAV: [number, number] = [5, -4.6];

export interface FamilyView {
  name: string; tree: { at: number } | null;
  flowers: { id: string; spot: number; kind: string; at: number }[]; lanterns: { id: string; name: string; color: number }[];
}
/** a point of the garden's own frame in the world */
export const famAt = (x: number, z: number): [number, number] => [FAMILY_AT.x + x, FAMILY_AT.z + z];
/** a direction of the garden's own frame as a world yaw */
export const famYaw = (dx: number, dz: number) => Math.atan2(dx, dz);
export const inFamilyGarden = (x: number, z: number, margin = 0) => Math.abs(x - FAMILY_AT.x) < FAMILY_AT.hw + margin && Math.abs(z - FAMILY_AT.z) < FAMILY_AT.hd + margin;
/** where each flower grows: two beds of six on the right, by the lane */
export const flowerSpot = (i: number): [number, number] => [4.6 + (i % 3) * 2, i < 3 ? 6.6 : i < 6 ? 5 : i < 9 ? 2.6 : 1];
/** the Bodhi tree's size: a sapling on the first day, half grown in three months, tall after a year */
export const treeScale = (at: number, now = Date.now()) => 0.15 + 0.53 * (1 - Math.exp(-Math.max(0, now - at) / DAY / 130));
export const flowerStage = (at: number, now = Date.now()) => Math.min(4, 1 + Math.floor(Math.max(0, now - at) / DAY / 2));
/** seats in the pavilion (a ring facing its centre), and places for a group photograph (two rows facing the gate) */
export function gatherSeat(i: number, n: number) {
  const k = Math.max(3, n), a = Math.PI / 2 - ((i % k) / k) * Math.PI * 2 + 0.26, r = k > 8 ? 2.5 : 2; // turned a little, so nobody sits behind a pillar
  return { at: famAt(PAV[0] + Math.cos(a) * r, PAV[1] + Math.sin(a) * r), yaw: famYaw(-Math.cos(a), -Math.sin(a)) };
}
export function photoSpot(i: number, n: number) {
  const front = Math.min(n, n <= 5 ? 5 : Math.ceil(n / 2)), row = i < front ? 0 : 1, k = row ? i - front : i;
  // the one who called stands in the middle of the front row
  const x = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.95 + (row ? 0.48 : 0);
  return { at: famAt(x, 0.2 - row * 1.1), yaw: famYaw(0, 1), half: (Math.ceil((front - 1) / 2) + 0.8) * 0.95 };
}

const WHITE = toon(0xf1ece0, 0.06), TILE = toon(0x4b525b, 0.04), WOOD = toon(0x7a4a2c, 0.06), RED = toon(0x9e2f24, 0.08), STONE = toon(0xb7b1a4, 0.05), SOIL = toon(0x5b4030, 0.03),
  CUSHION = toon(0xb8452f, 0.1), PAD = toon(0x4f8f57, 0.08), PETAL = toon(0xf4b6cb, 0.16), HEART = toon(0xf5d76e, 0.2), LAWN = toon(0x7d9d5c, 0.03), GOLD = toon(0xd9b45c, 0.16);
const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const cyl = (rt: number, rb: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, s = 12) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };

function textTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const FONT = '"Noto Serif SC","Songti SC","SimSun","Noto Serif KR","Malgun Gothic",serif';
/** one line, or two when a longer name has a space to break at */
function fitName(g: CanvasRenderingContext2D, s: string, x: number, y: number, max: number) {
  const w = s.split(' '); if (s.length < 9 || w.length < 2) { fit(g, s, x, y, max, 46); return; }
  const k = Math.ceil(w.length / 2); fit(g, w.slice(0, k).join(' '), x, y - 20, max, 36); fit(g, w.slice(k).join(' '), x, y + 20, max, 36);
}
function fit(g: CanvasRenderingContext2D, s: string, x: number, y: number, max: number, size: number) {
  g.textAlign = 'center'; g.textBaseline = 'middle';
  let px = size; do { g.font = `600 ${px}px ${FONT}`; px -= 2; } while (px > 10 && g.measureText(s).width > max);
  g.fillText(s, x, y);
}

export class FamilyGarden {
  root = new THREE.Group();
  view: FamilyView | null = null;
  private fixed: THREE.Group | null = null;
  private live = new Map<string, { key: string; o: THREE.Object3D }>();
  private colliders: World['colliders'] = [];
  private floors: World['floors'] = [];
  private water: THREE.Mesh | null = null;
  constructor(private world: World, private season: Exclude<Season, 'auto'>, private moved: () => void) {
    this.root.name = 'familyGarden'; this.root.visible = false; world.scene.add(this.root);
  }

  private frame(g: THREE.Group) { g.position.set(FAMILY_AT.x, 0, FAMILY_AT.z); return g; }
  private y(x: number, z: number) { const [a, b] = famAt(x, z); return heightAt(a, b); }
  private block(c: { x: number; z: number; r?: number; hw?: number; hd?: number }) {
    const [x, z] = famAt(c.x, c.z); this.colliders.push({ ...c, x, z } as World['colliders'][number]);
  }

  /** everything that never changes: wall, gate, lane, pond, beds, lantern rails and the pavilion */
  private build() {
    const g = this.frame(new THREE.Group()), { hw, hd } = FAMILY_AT, seg = 2.2;
    // the lawn follows the ground a finger above it, so the garden reads as one tended place in every season
    const lawn = new THREE.PlaneGeometry(hw * 2, hd * 2, 14, 14); lawn.rotateX(-Math.PI / 2);
    const lp = lawn.attributes.position as THREE.BufferAttribute; for (let i = 0; i < lp.count; i++) lp.setY(i, this.y(lp.getX(i), lp.getZ(i)) + 0.05); lawn.computeVertexNormals();
    const lm = new THREE.Mesh(lawn, LAWN); lm.receiveShadow = true; g.add(lm);
    const wall = (x0: number, z0: number, x1: number, z1: number) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / seg)), along = x0 === x1;
      for (let i = 0; i < n; i++) {
        const x = x0 + (x1 - x0) * (i + 0.5) / n, z = z0 + (z1 - z0) * (i + 0.5) / n, y = this.y(x, z), l = len / n + 0.02;
        g.add(box(along ? 0.24 : l, 1.5, along ? l : 0.24, WHITE, x, y + 0.6, z), box(along ? 0.56 : l, 0.12, along ? l : 0.56, TILE, x, y + 1.4, z), box(along ? 0.26 : l, 0.1, along ? l : 0.26, TILE, x, y + 1.5, z));
      }
      this.block({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: along ? 0.25 : len / 2, hd: along ? len / 2 : 0.25 });
    };
    wall(-hw, -hd, hw, -hd); wall(-hw, -hd, -hw, hd); wall(hw, -hd, hw, hd); wall(-hw, hd, -1.7, hd); wall(1.7, hd, hw, hd);
    // the gate
    const gy = this.y(0, hd);
    for (const s of [-1, 1]) { g.add(cyl(0.15, 0.17, 3.1, RED, s * 1.75, gy + 1.5, hd), cyl(0.26, 0.3, 0.24, STONE, s * 1.75, gy + 0.12, hd)); this.block({ x: s * 1.75, z: hd, r: 0.25 }); }
    g.add(box(4.3, 0.2, 0.22, RED, 0, gy + 2.85, hd), box(4.3, 0.1, 0.16, GOLD, 0, gy + 2.2, hd));
    for (const s of [-1, 1]) { const r = box(5, 0.1, 0.95, TILE, 0, gy + 3.3, hd + s * 0.4); r.rotation.x = s * 0.5; g.add(r); }
    g.add(box(5.1, 0.16, 0.16, TILE, 0, gy + 3.55, hd));
    // stepping stones: gate to the open middle, then to the pavilion and the tree
    const lane = (pts: [number, number][]) => { for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.round(Math.hypot(bx - ax, bz - az) / 0.85); for (let k = 0; k < n; k++) { const x = ax + (bx - ax) * (k + 0.5) / n, z = az + (bz - az) * (k + 0.5) / n, s = cyl(0.52, 0.55, 0.1, STONE, x, this.y(x, z) + 0.05, z, 7); s.rotation.y = k * 1.3; s.scale.x = 1.25; s.castShadow = false; g.add(s); } } };
    lane([[0, 10.4], [0, 0.4], [2, -1.8]]); lane([[0, 0.4], [-3, -2.2]]);
    // the lotus pond, in a low stone ring
    const py = this.y(...POND);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.2, 6, 28).rotateX(Math.PI / 2), STONE); rim.position.set(POND[0], py + 0.2, POND[1]); rim.scale.y = 1.4; rim.castShadow = rim.receiveShadow = true; g.add(rim);
    const R = (i: number) => { const s = Math.sin(i * 91.7) * 4375.5; return s - Math.floor(s); };
    for (let i = 0; i < 13; i++) { const a = R(i) * 6.28, r = 0.4 + R(i + 40) * 1.65, p = cyl(0.3 + R(i + 9) * 0.14, 0.28, 0.025, PAD, POND[0] + Math.cos(a) * r, py + 0.27, POND[1] + Math.sin(a) * r, 9); p.castShadow = false; g.add(p); }
    for (let i = 0; i < 6; i++) {
      const a = i * 1.15 + 0.4, r = 0.5 + (i % 3) * 0.62, x = POND[0] + Math.cos(a) * r, z = POND[1] + Math.sin(a) * r, s = 0.8 + R(i + 70) * 0.5;
      for (let k = 0; k < 8; k++) { const b = (k / 8) * 6.28, m = new THREE.Mesh(new THREE.SphereGeometry(0.13 * s, 6, 5), PETAL); m.scale.set(0.5, 1.25, 0.34); m.position.set(x + Math.sin(b) * 0.11 * s, py + 0.42, z + Math.cos(b) * 0.11 * s); m.rotation.set(0.55 * Math.cos(b), b, -0.55 * Math.sin(b)); g.add(m); }
      g.add(cyl(0.05 * s, 0.04 * s, 0.07, HEART, x, py + 0.42, z, 8));
    }
    this.block({ x: POND[0], z: POND[1], r: 2.6 });
    // the tree's ring of soil, and two flower beds
    const ty = this.y(...TREE); g.add(cyl(1.35, 1.45, 0.24, STONE, TREE[0], ty + 0.1, TREE[1], 18), cyl(1.2, 1.2, 0.06, SOIL, TREE[0], ty + 0.24, TREE[1], 18));
    for (const z of [5.8, 1.8]) { const y = this.y(6.6, z); g.add(box(6.4, 0.24, 3.3, STONE, 6.6, y + 0.08, z), box(6.1, 0.06, 3, SOIL, 6.6, y + 0.21, z)); this.block({ x: 6.6, z, hw: 3.2, hd: 1.65 }); }
    // lantern rails on both sides of the lane
    for (const s of [-1, 1]) {
      for (const z of [8.6, 4.9, 1.2]) { const y = this.y(s * 1.9, z); g.add(cyl(0.07, 0.09, 2.7, WOOD, s * 1.9, y + 1.35, z, 8)); this.block({ x: s * 1.9, z, r: 0.14 }); }
      g.add(box(0.1, 0.12, 7.9, WOOD, s * 1.9, this.y(s * 1.9, 4.9) + 2.62, 4.9));
    }
    const pv = this.y(...PAV) + 0.51;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; g.add(cyl(0.3, 0.32, 0.09, CUSHION, PAV[0] + Math.cos(a) * 2.25, pv + 0.05, PAV[1] + Math.sin(a) * 2.25, 10)); }
    const [px, pz] = famAt(...PAV), pav = buildStructure({ type: 'pavilion', pos: [px, pz], rot: Math.PI / 6, params: { r: 3.4, sides: 6 } });
    this.colliders.push(...pav.colliders); if (pav.floors) this.floors.push(...pav.floors);
    const all = new THREE.Group(); all.add(g, pav.group); compact(all);
    const water = new THREE.Mesh(new THREE.CircleGeometry(2.4, 28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2f6468, roughness: 0.12, metalness: 0.15 }));
    { const [x, z] = famAt(...POND); water.position.set(x, py + 0.24, z); } water.receiveShadow = true; this.water = water; all.add(water);
    return all;
  }

  /** put a part in place of the one drawn before, only when it has changed */
  private part(id: string, key: string, make: () => THREE.Object3D | null) {
    const was = this.live.get(id); if (was?.key === key) return;
    if (was) { was.o.removeFromParent(); this.free(was.o); this.live.delete(id); }
    const o = make(); if (!o) return;
    this.root.add(o); this.live.set(id, { key, o });
  }
  /** only what this module made for itself; materials and shapes shared with the rest of the temple stay */
  private free(o: THREE.Object3D) { o.traverse((x) => { const m = x as THREE.Mesh; if (m.userData.own) { m.geometry.dispose(); const mt = m.material as THREE.MeshBasicMaterial; mt.map?.dispose(); mt.dispose(); } else if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh) m.geometry.dispose(); }); }

  show(v: FamilyView | null) {
    const W = this.world, had = !!this.view; this.view = v;
    if (!v) {
      if (!had) return;
      this.root.visible = false;
      W.colliders = W.colliders.filter((c) => !this.colliders.includes(c)); W.floors = W.floors.filter((f) => !this.floors.includes(f)); this.moved();
      return;
    }
    if (!this.fixed) { this.fixed = this.build(); this.root.add(this.fixed); }
    if (!had) { W.colliders.push(...this.colliders); W.floors.push(...this.floors); this.moved(); }
    this.root.visible = true;
    this.part('sign', v.name, () => {
      const t = textTexture(640, 128, (g) => { g.fillStyle = '#5a1e16'; g.fillRect(0, 0, 640, 128); g.strokeStyle = '#d9b45c'; g.lineWidth = 8; g.strokeRect(8, 8, 624, 112); g.fillStyle = '#f4dc9a'; fit(g, v.name, 320, 66, 580, 72); });
      const o = this.frame(new THREE.Group()), geo = mergeGeometries([new THREE.PlaneGeometry(2.8, 0.56).translate(0, 0, 0.1), new THREE.PlaneGeometry(2.8, 0.56).rotateY(Math.PI).translate(0, 0, -0.1)], false)!;
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t })); m.userData.own = true; m.position.set(0, this.y(0, FAMILY_AT.hd) + 2.52, FAMILY_AT.hd); o.add(m); return o;
    });
    const s = v.tree ? Math.round(treeScale(v.tree.at) * 200) / 200 : 0;
    this.part('tree', String(s), () => {
      const [x, z] = famAt(...TREE);
      if (!v.tree) { const o = this.frame(new THREE.Group()), y = this.y(...TREE); o.add(box(0.06, 0.8, 0.06, WOOD, TREE[0], y + 0.6, TREE[1]), box(0.5, 0.3, 0.05, WOOD, TREE[0], y + 0.95, TREE[1])); compact(o); return o; }
      const f = buildForest([{ sp: 'bodhi', x, z, s, detail: 0.7 + s, rot: 0.6 }], this.season, 34); f.group.position.y = 0.2;
      f.group.traverse((o) => { const m = o as THREE.InstancedMesh; if (m.isInstancedMesh && !m.count) m.visible = false; }); return f.group;
    });
    this.part('flowers', v.flowers.map((f) => f.spot + f.kind + flowerStage(f.at)).join(), () => {
      if (!v.flowers.length) return null;
      const o = this.frame(new THREE.Group());
      for (const f of v.flowers) { const [x, z] = flowerSpot(f.spot), p = plantGroup((FAMILY_FLOWERS.includes(f.kind as PlantKind) ? f.kind : 'peony') as PlantKind, flowerStage(f.at), 7 + f.spot); const h = new THREE.Group(); h.add(p); p.position.y = 0; h.position.set(x, this.y(x, z) + 0.24, z); o.add(h); }
      compact(o); return o;
    });
    this.part('lanterns', JSON.stringify(v.lanterns.map((l) => [l.name, l.color])), () => (v.lanterns.length ? this.lanterns(v.lanterns) : null));
  }

  /** every lantern in one mesh, the names in one picture: 4 columns by 6 rows, each name written on both sides */
  private lanterns(list: FamilyView['lanterns']) {
    const COL = 4, ROW = 6, W = 384, H = 112;
    const tex = textTexture(COL * W, ROW * H, (g) => list.slice(0, 24).forEach((l, i) => {
      const x = (i % COL) * W, y = Math.floor(i / COL) * H, c = new THREE.Color(LANTERN_COLORS[l.color] ?? LANTERN_COLORS[0]).getStyle();
      const gr = g.createLinearGradient(0, y, 0, y + H); gr.addColorStop(0, c); gr.addColorStop(0.5, '#fff3cf'); gr.addColorStop(1, c); g.fillStyle = gr; g.fillRect(x, y, W, H);
      g.fillStyle = '#7a1f14'; g.fillRect(x, y, W, 9); g.fillRect(x, y + H - 9, W, 9);
      for (const k of [0.25, 0.75]) fitName(g, l.name, x + W * k, y + H / 2 + 2, W * 0.32); // a quarter and three quarters round: towards the lane, and away from it
    }));
    const geos = list.slice(0, 24).flatMap((_, i) => {
      const side = i % 2 ? 1 : -1, z = 1.65 + Math.floor(i / 2) * 0.6, y = this.y(side * 1.9, 4.9) + 2.12;
      const a = new THREE.CylinderGeometry(0.25, 0.25, 0.44, 16, 1, true); a.translate(side * 1.9, y, z);
      const uv = a.attributes.uv as THREE.BufferAttribute, cx = i % COL, cy = Math.floor(i / COL);
      for (let k = 0; k < uv.count; k++) uv.setXY(k, (cx + uv.getX(k)) / COL, 1 - (cy + 1 - uv.getY(k)) / ROW);
      // the cord it hangs by takes its colour from the red band of the same picture
      const cord = new THREE.CylinderGeometry(0.012, 0.012, 0.32, 4, 1, true); cord.translate(side * 1.9, y + 0.36, z);
      const cu = cord.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < cu.count; k++) cu.setXY(k, (cx + 0.5) / COL, 1 - (cy + 0.03) / ROW);
      return [a, cord];
    });
    const o = this.frame(new THREE.Group()), m = new THREE.Mesh(mergeGeometries(geos, false)!, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    m.userData.own = true; o.add(m); return o;
  }

  frameTick(cam: THREE.Vector3, t: number) {
    if (!this.view) return;
    this.root.visible = Math.hypot(cam.x - FAMILY_AT.x, cam.z - FAMILY_AT.z) < 62;
    if (this.water && this.root.visible) (this.water.material as THREE.MeshStandardMaterial).roughness = 0.12 + Math.sin(t * 0.8) * 0.04;
  }
  info() { return { shown: this.root.visible, parts: [...this.live.keys()], tree: this.live.get('tree')?.key ?? '', colliders: this.view ? this.colliders.length : 0 }; }
}
export const FAMILY_PLACES = { gate: { at: famAt(0, 11.6), yaw: famYaw(0, -1) }, tree: { at: famAt(-3, -3), yaw: famYaw(-0.75, -0.65) }, beds: { at: famAt(2.9, 3.8), yaw: famYaw(1, 0) }, lane: { at: famAt(0, 4), yaw: famYaw(-0.35, -1) } };
