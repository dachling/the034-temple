import * as THREE from 'three';

// All textures are generated procedurally at runtime: no third-party image assets,
// so there is nothing to licence and nothing to download.

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!] as const;
}

function tex(c: HTMLCanvasElement, repeat = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function rand(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const cache = new Map<string, THREE.Texture>();
function cached(key: string, make: () => THREE.Texture) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key)!;
}

export const Tex = {
  lattice: () => cached('lattice', () => {
    const [c, g] = canvas(128, 256);
    g.fillStyle = '#7a2a1c'; g.fillRect(0, 0, 128, 256);
    g.fillStyle = '#f1e3c4'; g.fillRect(10, 10, 108, 150);
    g.strokeStyle = '#6b2418'; g.lineWidth = 5;
    for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(10 + i * 13.5, 10); g.lineTo(10 + i * 13.5, 160); g.stroke(); }
    for (let i = 0; i <= 11; i++) { g.beginPath(); g.moveTo(10, 10 + i * 13.6); g.lineTo(118, 10 + i * 13.6); g.stroke(); }
    g.lineWidth = 3;
    for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(10 + i * 13.5, 10); g.lineTo(10 + i * 13.5 + 150, 160); g.stroke(); }
    g.fillStyle = '#5e1f15'; g.fillRect(14, 172, 100, 74);
    g.strokeStyle = '#c9a24a'; g.lineWidth = 3; g.strokeRect(22, 180, 84, 58);
    return tex(c);
  }),
  stone: () => cached('stone', () => {
    const [c, g] = canvas(256, 256);
    const r = rand(7);
    g.fillStyle = '#9a958c'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      const off = (y / 32) % 2 ? 32 : 0;
      for (let x = -32; x < 256; x += 64) {
        const l = 140 + r() * 40;
        g.fillStyle = `rgb(${l},${l - 4},${l - 12})`;
        g.fillRect(x + off + 1, y + 1, 62, 30);
      }
    }
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.08})`; g.fillRect(r() * 256, r() * 256, 2, 2); }
    return tex(c, 1);
  }),
  gravel: () => cached('gravel', () => {
    const [c, g] = canvas(256, 256);
    const r = rand(3);
    g.fillStyle = '#d8d2c2'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(120,110,90,0.35)'; g.lineWidth = 2;
    for (let y = 4; y < 256; y += 10) { g.beginPath(); for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + Math.sin(x * 0.05) * 1.5); g.stroke(); }
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(80,70,60,${r() * 0.15})`; g.fillRect(r() * 256, r() * 256, 1.5, 1.5); }
    return tex(c, 1);
  }),
  wood: () => cached('wood', () => {
    const [c, g] = canvas(64, 256);
    const r = rand(11);
    g.fillStyle = '#7b3b22'; g.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(40,15,5,${r() * 0.2})`; g.fillRect(r() * 64, 0, 1 + r() * 2, 256); }
    return tex(c, 1);
  }),
  water: () => cached('water', () => {
    const [c, g] = canvas(128, 512);
    const r = rand(5);
    g.fillStyle = 'rgba(220,240,255,0.55)'; g.fillRect(0, 0, 128, 512);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.6})`;
      g.fillRect(r() * 128, r() * 512, 1 + r() * 3, 20 + r() * 60);
    }
    return tex(c, 1);
  }),
  plaque: (text: string, vertical = false) => cached('plaque:' + text + vertical, () => {
    const [c, g] = vertical ? canvas(128, 384) : canvas(512, 160);
    g.fillStyle = '#1d2a24'; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = '#c9a24a'; g.lineWidth = 10; g.strokeRect(8, 8, c.width - 16, c.height - 16);
    g.fillStyle = '#e8c66a';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const chars = [...text];
    if (vertical) {
      g.font = 'bold 88px "Noto Serif CJK SC","Songti SC",serif';
      chars.forEach((ch, i) => g.fillText(ch, 64, 70 + i * ((384 - 100) / Math.max(1, chars.length - 1))));
    } else {
      g.font = `bold ${chars.length > 5 ? 74 : 96}px "Noto Serif CJK SC","Songti SC",serif`;
      g.fillText(text, 256, 84);
    }
    return tex(c, 1);
  }),
  sky: () => cached('cloud', () => {
    const [c, g] = canvas(128, 128);
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grd.addColorStop(0, 'rgba(255,255,255,0.95)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    return tex(c, 1);
  }),
  soft: () => cached('soft', () => {
    const [c, g] = canvas(64, 64);
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.4, 'rgba(255,255,255,0.5)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    return tex(c, 1);
  }),
  label: (text: string, bg: string, fg = '#1b1b1b') => {
    const [c, g] = canvas(512, 96);
    g.font = '600 44px system-ui, "Noto Sans CJK SC", sans-serif';
    const w = Math.min(500, g.measureText(text).width + 56);
    g.fillStyle = bg;
    const x = (512 - w) / 2;
    g.beginPath(); g.roundRect(x, 14, w, 68, 34); g.fill();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 256, 50, 470);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  },
};
