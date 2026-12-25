import * as THREE from 'three';
import { GLOSS, MATTE, paint } from './figure';
import { Immortal, animal } from './immortals';
import { compact } from './legends';
import { addDays, daysBetween, lunarToSolar, solarToLunar, type Ymd } from './lunar';

// The Festive Corner (owner, 2026-12-26): a small round stage near the pagoda path that changes with the season.
// Christmas: Santa Claus; Chinese New Year: 财神; Mid-Autumn: 嫦娥; lanterns and flowers in between.
// It is a friendly cultural display, separate from the Buddhist festival practices (src/app/festivals.ts).

export type CornerTheme = 'xmas' | 'newYear' | 'moon' | 'quiet';
export const CORNER_THEMES: CornerTheme[] = ['xmas', 'newYear', 'moon', 'quiet'];

/** Which display a (Malaysian) date calls for. */
export function cornerTheme(g: Ymd): CornerTheme {
  if ((g.m === 12 && g.d >= 1) || (g.m === 1 && g.d <= 3)) return 'xmas';
  const ly = solarToLunar(g)?.y ?? g.y;
  for (const y of [ly, ly + 1]) { const n = lunarToSolar(y, 1, 1); if (n && daysBetween(addDays(n, -14), g) >= 0 && daysBetween(g, addDays(n, 14)) >= 0) return 'newYear'; }
  const m = lunarToSolar(ly, 8, 15); if (m && daysBetween(addDays(m, -14), g) >= 0 && daysBetween(g, addDays(m, 1)) >= 0) return 'moon';
  return 'quiet';
}
const SIGN: Record<CornerTheme, [string, string, string]> = {
  xmas: ['圣诞快乐', 'Merry Christmas', '#1f5a3a'], newYear: ['恭喜发财', 'Happy Chinese New Year', '#a51f22'],
  moon: ['中秋快乐', 'Happy Mid-Autumn', '#2c3f73'], quiet: ['节庆角', 'Festive Corner', '#6b3a24'],
};
type Tint = Parameters<typeof paint>[1];

export class FestiveCorner {
  root = new THREE.Group();
  theme: CornerTheme | null = null;
  host: Immortal | null = null;
  private set: THREE.Group | null = null;

  constructor(x: number, y: number, z: number, yaw: number) { this.root.position.set(x, y, z); this.root.rotation.y = yaw; }

  /** Rebuild the display for a theme (name: the host's name in the visitor's language). */
  show(theme: CornerTheme, name: string) {
    if (theme === this.theme) { this.host?.setName(name); return; }
    this.theme = theme; this.clear();
    const g = (this.set = new THREE.Group());
    const add = (geo: THREE.BufferGeometry, tint: Tint, x = 0, y = 0, z = 0, mat: THREE.Material = MATTE) => { const m = new THREE.Mesh(paint(geo, tint), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    const ball = (r: number, tint: Tint, x: number, y: number, z: number, mat: THREE.Material = MATTE, sy = 1) => { const m = add(new THREE.SphereGeometry(r, 14, 10), tint, x, y, z, mat); m.scale.y = sy; return m; };
    const post = (x: number, z: number, h: number, c: number, r = 0.05) => add(new THREE.CylinderGeometry(r, r, h, 8), c, x, h / 2 + 0.16, z);
    const lantern = (x: number, y: number, z: number, c: number, s = 1) => { ball(0.2 * s, c, x, y, z, MATTE, 0.85); for (const d of [-1, 1]) add(new THREE.CylinderGeometry(0.09 * s, 0.09 * s, 0.05 * s, 10), 0xe0b252, x, y + d * 0.17 * s, z); add(new THREE.CylinderGeometry(0.02 * s, 0.035 * s, 0.2 * s, 6), 0xe0b252, x, y - 0.3 * s, z); };
    // ---- the stage and its sign
    add(new THREE.CylinderGeometry(2.8, 2.9, 0.16, 40), 0xb9b3a6, 0, 0.08, 0); add(new THREE.CylinderGeometry(2.35, 2.35, 0.02, 40), theme === 'xmas' ? 0xf4f7fa : theme === 'moon' ? 0x3c4f86 : 0xb0302c, 0, 0.17, 0);
    const [zh, en, bg] = SIGN[theme], cv = document.createElement('canvas'); cv.width = 512; cv.height = 192; const c = cv.getContext('2d')!;
    c.fillStyle = bg; c.fillRect(0, 0, 512, 192); c.strokeStyle = '#e8c46a'; c.lineWidth = 8; c.strokeRect(10, 10, 492, 172); c.fillStyle = '#ffe9b0'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '700 84px "Noto Serif SC","Songti SC","SimSun",serif'; c.fillText(zh, 256, 78); c.font = '600 32px system-ui,sans-serif'; c.fillText(en, 256, 150);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.86), new THREE.MeshBasicMaterial({ map: tex, color: 0xe6e6e6 })); sign.position.set(0, 3.95, -1.62); g.add(sign);
    add(new THREE.BoxGeometry(2.42, 0.98, 0.07), 0x5a2f1c, 0, 3.95, -1.67); for (const s of [-1, 1]) post(s * 1.12, -1.68, 4.3, 0x7a2420, 0.06);

    if (theme === 'xmas') {
      // Christmas tree with baubles, a sprinkle of snow and a gold star
      add(new THREE.CylinderGeometry(0.12, 0.15, 0.5, 8), 0x6a4528, -1.45, 0.4, -0.55);
      for (const [r, h, y] of [[0.95, 1.0, 1.0], [0.76, 0.9, 1.55], [0.55, 0.8, 2.08], [0.34, 0.6, 2.55]]) add(new THREE.ConeGeometry(r, h, 18, 4), (_x, py, _z, q) => { q.set(0x1f6b3c).lerp(new THREE.Color(0xf4fbff), THREE.MathUtils.smoothstep(-py / h, 0.42, 0.52) * 0.85); }, -1.45, y, -0.55);
      const bc = [0xd6322e, 0xf0c040, 0x3f8fd0, 0xf4f4f4]; for (let i = 0; i < 26; i++) { const t = i / 26, a = i * 2.4, r = 0.9 * (1 - t) + 0.12; ball(0.062, bc[i % 4], -1.45 + Math.cos(a) * r, 0.75 + t * 1.85, -0.55 + Math.sin(a) * r, GLOSS); }
      const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.09 : 0.22; if (i) star.lineTo(Math.cos(a) * r, Math.sin(a) * r); else star.moveTo(Math.cos(a) * r, Math.sin(a) * r); } add(new THREE.ExtrudeGeometry(star, { depth: 0.05, bevelEnabled: false }), 0xffd24a, -1.45, 2.98, -0.57, GLOSS);
      // presents
      ([[-1.95, 0.5, 0.42, 0xc93434, 0xf0d27a], [-1.35, 0.62, 0.32, 0x2f7fc0, 0xffffff], [-0.95, 0.25, 0.36, 0x2f8a52, 0xd6322e], [-1.7, 1.0, 0.26, 0xf0c040, 0xc93434]] as const).forEach(([x, z, s, a, b]) => { add(new THREE.BoxGeometry(s, s * 0.8, s), a, x, 0.18 + s * 0.4, z); add(new THREE.BoxGeometry(s * 1.03, s * 0.82, s * 0.2), b, x, 0.18 + s * 0.4, z, GLOSS); add(new THREE.BoxGeometry(s * 0.2, s * 0.82, s * 1.03), b, x, 0.18 + s * 0.4, z, GLOSS); for (const d of [-1, 1]) { const k = add(new THREE.TorusGeometry(s * 0.15, s * 0.045, 6, 14), b, x + d * s * 0.14, 0.18 + s * 0.9, z, GLOSS); k.rotation.y = d * 0.6; } });
      const deer = animal('deer').g; deer.position.set(1.45, 0.17, -0.45); deer.rotation.y = -0.5; deer.scale.setScalar(0.95); g.add(deer);
    } else if (theme === 'newYear') {
      for (const s of [-1, 1]) {
        // kumquat trees in blue pots, red packets hanging in them
        add(new THREE.CylinderGeometry(0.36, 0.26, 0.42, 16), 0x2a5fa8, s * 1.6, 0.38, -0.5, GLOSS); add(new THREE.CylinderGeometry(0.05, 0.06, 0.5, 6), 0x6a4528, s * 1.6, 0.8, -0.5);
        for (const [x, y, z, r] of [[0, 1.3, 0, 0.5], [0.12, 1.72, 0.05, 0.38], [-0.1, 2.02, 0, 0.24]]) ball(r, 0x2f7a3c, s * 1.6 + x, y, -0.5 + z);
        for (let i = 0; i < 26; i++) { const t = i / 26, a = i * 2.4, r = 0.53 * Math.sin(0.55 + t * 2.1); ball(0.066, 0xf59a22, s * 1.6 + Math.cos(a) * r, 0.98 + t * 1.15, -0.5 + Math.sin(a) * r, GLOSS); }
        for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.1, 0.17, 0.015), 0xd8262a, s * 1.6 + (i - 1.5) * 0.24, 1.25 + (i % 2) * 0.3, -0.5 + 0.52 - Math.abs(i - 1.5) * 0.12);
        lantern(s * 1.12, 2.35, -1.45, 0xd8262a, 1.25); lantern(s * 0.62, 2.35, -1.5, 0xd8262a, 0.8);
        for (let i = 0; i < 12; i++) { const k = add(new THREE.CylinderGeometry(0.035, 0.035, 0.13, 7), i % 3 ? 0xc9201f : 0xe0b252, s * 2.15 + (i % 2 ? 0.045 : -0.045), 1.9 - i * 0.1, -0.05); k.rotation.z = i % 2 ? -0.7 : 0.7; } post(s * 2.15, -0.1, 2.0, 0x7a2420, 0.035); // firecrackers
      }
      // a heap of gold ingots
      for (const [x, y, z] of [[1.05, 0, 0.9], [1.45, 0, 0.85], [1.25, 0, 1.2], [1.25, 0.19, 0.98]]) { const b = new THREE.SphereGeometry(0.2, 20, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const q = p.getX(i); p.setY(i, p.getY(i) * 0.6 + (q / 0.2) ** 2 * 0.09); p.setZ(i, p.getZ(i) * 0.62); } b.computeVertexNormals(); add(b, 0xe5ae30, x, y + 0.3, z, GLOSS); ball(0.105, 0xf5c74a, x, y + 0.3, z, GLOSS, 0.85); }
    } else if (theme === 'moon') {
      add(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 24), 0x7a3f22, 1.4, 0.78, 0.35); add(new THREE.CylinderGeometry(0.08, 0.24, 0.6, 12), 0x7a3f22, 1.4, 0.48, 0.35); // mooncakes and tea
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, x = 1.4 + Math.cos(a) * 0.3, z = 0.35 + Math.sin(a) * 0.3; add(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 12), 0xb9742c, x, 0.85, z); add(new THREE.TorusGeometry(0.055, 0.012, 5, 14), 0xd99a48, x, 0.893, z).rotation.x = Math.PI / 2; } ball(0.11, 0xf2efe6, 1.4, 0.9, 0.35, GLOSS, 0.85);
      for (const [x, z, s] of [[-1.5, 0.7, 1], [-1.05, 1.15, 0.8]]) { ball(0.21 * s, 0xfaf8f2, x, 0.17 + 0.19 * s, z); ball(0.14 * s, 0xfaf8f2, x + 0.06 * s, 0.17 + 0.44 * s, z + 0.1 * s); for (const d of [-1, 1]) { const e = add(new THREE.SphereGeometry(0.1 * s, 10, 8), 0xfaf8f2, x + 0.06 * s + d * 0.055 * s, 0.17 + 0.64 * s, z + 0.08 * s); e.scale.set(0.35, 1.3, 0.3); e.rotation.z = d * -0.15; ball(0.02 * s, 0xb02a3c, x + 0.06 * s + d * 0.065 * s, 0.17 + 0.47 * s, z + 0.225 * s, GLOSS); } }
      const lc = [0xf0a030, 0xd8483a, 0x5aa86a, 0x4f7fd0]; for (const s of [-1, 1]) { post(s * 1.95, -0.7, 2.5, 0x5a2f1c, 0.04); for (let i = 0; i < 2; i++) lantern(s * 1.95, 2.35 - i * 0.62, -0.62, lc[(s + 1) + i], 1); }
    } else {
      const lc = [0xd8262a, 0xf0a030, 0xf27f9b, 0x5aa86a, 0x4f7fd0]; add(new THREE.CylinderGeometry(0.09, 0.14, 2.3, 10), 0x6a4528, 0, 1.3, -0.3); // a lantern tree with flowers at its foot
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3, x = Math.cos(a) * 1.05, z = -0.3 + Math.sin(a) * 0.8, b = add(new THREE.CylinderGeometry(0.025, 0.045, 1.2, 6), 0x6a4528, x / 2, 2.38, (z - 0.3) / 2); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, 0.22, z + 0.3).normalize()); lantern(x, 2.18 - (i % 2) * 0.12, z, lc[i], 1.1); }
      for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.45 + (i % 4) * 0.32, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8; add(new THREE.CylinderGeometry(0.012, 0.012, 0.25, 5), 0x4f8a4a, x, 0.3, z); ball(0.075, lc[i % 5], x, 0.45, z, MATTE, 0.6); }
    }
    if (theme !== 'quiet') { const h = (this.host = new Immortal(theme === 'xmas' ? 'santa' : theme === 'newYear' ? 'caishen' : 'change', name, true)); h.root.position.set(0, 0.17, 0.35); h.root.scale.setScalar(1.12); this.root.add(h.root); }
    compact(g); this.root.add(g);
  }

  private clear() {
    for (const o of [this.set, this.host?.root]) { if (!o) continue; this.root.remove(o); o.traverse((m) => { const k = m as THREE.Mesh; if (!k.isMesh) return; k.geometry.dispose(); const t = k.material as THREE.MeshBasicMaterial; if (t.map) { t.map.dispose(); t.dispose(); } }); }
    this.set = null; this.host = null;
  }
}
