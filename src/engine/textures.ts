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
  /** One painted ceiling coffer: blue-green field, gold frame and an eight-petal lotus roundel (tiles). */
  coffers: () => cached('coffers', () => {
    const [c, g] = canvas(128, 128);
    g.fillStyle = '#1f5a52'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#2c4f86'; g.fillRect(10, 10, 108, 108);
    g.strokeStyle = '#d9b25a'; g.lineWidth = 4; g.strokeRect(10, 10, 108, 108);
    g.fillStyle = '#e9c46a'; g.beginPath(); g.arc(64, 64, 38, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.fillStyle = i % 2 ? '#f3d9e0' : '#f6efe0';
      g.beginPath(); g.ellipse(64 + Math.cos(a) * 20, 64 + Math.sin(a) * 20, 15, 8, a, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#c2462e'; g.beginPath(); g.arc(64, 64, 9, 0, Math.PI * 2); g.fill();
    for (const [x, y] of [[10, 10], [118, 10], [10, 118], [118, 118]]) { g.fillStyle = '#c2462e'; g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill(); }
    return tex(c, 1);
  }),
  /** Wall mural: rows of small seated Buddhas with halos above drifting clouds (a "thousand Buddhas" wall). */
  mural: () => cached('mural', () => {
    const [c, g] = canvas(1024, 384);
    const r = rand(21);
    const grd = g.createLinearGradient(0, 0, 0, 384);
    grd.addColorStop(0, '#7d2f22'); grd.addColorStop(1, '#5a2018');
    g.fillStyle = grd; g.fillRect(0, 0, 1024, 384);
    // clouds along the bottom
    g.strokeStyle = 'rgba(240,214,150,0.55)'; g.lineWidth = 3;
    for (let x = 20; x < 1024; x += 70) for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + k * 14, 340 - (k % 2) * 8, 12 + k * 3, Math.PI, Math.PI * 2.1); g.stroke(); }
    // rows of seated figures with halos
    for (let row = 0; row < 3; row++) for (let i = 0; i < 18; i++) {
      const x = 32 + i * 55 + (row % 2) * 27, y = 70 + row * 92;
      g.fillStyle = ['#2c5a8c', '#2f7a63', '#b5562f'][(i + row) % 3];
      g.beginPath(); g.ellipse(x, y + 4, 22, 26, 0, 0, Math.PI * 2); g.fill(); // body halo
      g.fillStyle = '#e9c46a'; g.beginPath(); g.arc(x, y - 18, 11, 0, Math.PI * 2); g.fill(); // head halo
      g.fillStyle = '#f1d9a0';
      g.beginPath(); g.ellipse(x, y + 22, 16, 6, 0, 0, Math.PI * 2); g.fill(); // crossed legs
      g.beginPath(); g.moveTo(x - 9, y + 20); g.quadraticCurveTo(x, y - 14, x + 9, y + 20); g.fill(); // body
      g.beginPath(); g.arc(x, y - 16, 6, 0, Math.PI * 2); g.fill(); // head
      g.fillStyle = 'rgba(255,240,200,' + (0.3 + r() * 0.3) + ')'; g.fillRect(x - 12, y + 30, 24, 3); // lotus seat
    }
    g.strokeStyle = '#d9b25a'; g.lineWidth = 8; g.strokeRect(4, 4, 1016, 376);
    return tex(c, 1);
  }),
  /**
   * One carved lattice door leaf (隔扇): red-lacquer frame with gold beading, a 菱花 openwork lattice over paper
   * in the upper part (格心), two narrow 绦环板 bands and a carved 裙板 panel with a gold cloud medallion below.
   * Repeats horizontally, one leaf per texture width.
   */
  doors: () => cached('doors', () => {
    const W = 128, H = 512, [c, g] = canvas(W, H);
    const red = '#8e2418', dark = '#5e160e', gold = '#d6aa4c';
    g.fillStyle = red; g.fillRect(0, 0, W, H);
    // dark seam between neighbouring leaves
    g.fillStyle = '#3a0e08'; g.fillRect(0, 0, 3, H); g.fillRect(W - 3, 0, 3, H);
    const inset = (x: number, y: number, w: number, h: number) => {
      g.fillStyle = dark; g.fillRect(x, y, w, h);
      g.strokeStyle = gold; g.lineWidth = 2.5; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
    };
    // top 绦环板
    inset(14, 10, W - 28, 30);
    g.fillStyle = gold; g.beginPath(); g.ellipse(W / 2, 25, 22, 7, 0, 0, Math.PI * 2); g.fill();
    // 格心: paper behind a lattice of crossing diagonals and verticals (三交六椀-style 菱花), gold studs at crossings
    const lx = 14, ly = 50, lw = W - 28, lh = 250;
    g.fillStyle = '#ead7ad'; g.fillRect(lx, ly, lw, lh);
    g.save(); g.beginPath(); g.rect(lx, ly, lw, lh); g.clip();
    g.strokeStyle = '#6b1d12'; g.lineWidth = 4;
    const s = 20;
    for (let k = -lh; k < lw + lh; k += s) {
      g.beginPath(); g.moveTo(lx + k, ly); g.lineTo(lx + k + lh * 0.58, ly + lh); g.stroke();
      g.beginPath(); g.moveTo(lx + k, ly); g.lineTo(lx + k - lh * 0.58, ly + lh); g.stroke();
    }
    for (let x = lx + s / 2; x < lx + lw; x += s) { g.beginPath(); g.moveTo(x, ly); g.lineTo(x, ly + lh); g.stroke(); }
    g.fillStyle = gold;
    for (let y = ly; y < ly + lh; y += s * 0.86) for (let x = lx + s / 2 + ((Math.round((y - ly) / (s * 0.86)) % 2) * s) / 2; x < lx + lw; x += s) { g.beginPath(); g.arc(x, y, 2.6, 0, Math.PI * 2); g.fill(); }
    g.restore();
    g.strokeStyle = gold; g.lineWidth = 4; g.strokeRect(lx, ly, lw, lh);
    // middle 绦环板
    inset(14, 312, W - 28, 30);
    for (const x of [W / 2 - 22, W / 2, W / 2 + 22]) { g.fillStyle = gold; g.beginPath(); g.arc(x, 327, 5, 0, Math.PI * 2); g.fill(); }
    // 裙板 with a carved gold cloud medallion (如意 scrolls)
    inset(14, 352, W - 28, 132);
    g.strokeStyle = gold; g.lineWidth = 3;
    g.beginPath(); g.ellipse(W / 2, 418, 30, 44, 0, 0, Math.PI * 2); g.stroke();
    g.fillStyle = gold;
    for (const [dx, dy] of [[0, -26], [0, 26], [-16, 0], [16, 0]]) { g.beginPath(); g.arc(W / 2 + dx, 418 + dy, 8, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.arc(W / 2, 418, 6, 0, Math.PI * 2); g.fill();
    for (const [x, y] of [[22, 362], [W - 22, 362], [22, 474], [W - 22, 474]]) { g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 6, y); g.lineTo(x, y + 6); g.lineTo(x - 6, y); g.fill(); }
    // gold bronze corner plates (看叶) where the frame joins
    g.fillStyle = gold;
    for (const y of [44, 306, 346, 490]) { g.fillRect(6, y - 3, 10, 6); g.fillRect(W - 16, y - 3, 10, 6); }
    const t = tex(c, 1);
    t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  }),
  /**
   * Round tile-end caps (瓦当), pale so a vertex colour tints them per roof: left half an eight-petal lotus,
   * right half the 寿 (longevity) character, each in a raised rim.
   */
  tileEnds: () => cached('tileEnds', () => {
    const [c, g] = canvas(256, 128);
    const face = (cx: number) => {
      g.fillStyle = '#cfcfcf'; g.fillRect(cx - 64, 0, 128, 128);
      g.fillStyle = '#e8e8e8'; g.beginPath(); g.arc(cx, 64, 60, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#b4b4b4'; g.beginPath(); g.arc(cx, 64, 48, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#dcdcdc'; g.beginPath(); g.arc(cx, 64, 44, 0, Math.PI * 2); g.fill();
    };
    face(64);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.fillStyle = '#f6f6f6'; g.beginPath(); g.ellipse(64 + Math.cos(a) * 22, 64 + Math.sin(a) * 22, 17, 8, a, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#8a8a8a'; g.lineWidth = 2; g.stroke();
    }
    g.fillStyle = '#9a9a9a'; g.beginPath(); g.arc(64, 64, 9, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.fillStyle = '#f6f6f6'; g.beginPath(); g.arc(64 + Math.cos(a) * 5, 64 + Math.sin(a) * 5, 1.8, 0, Math.PI * 2); g.fill(); }
    face(192);
    g.fillStyle = '#7a7a7a'; g.font = 'bold 62px "Noto Serif SC", "SimSun", "Songti SC", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('寿', 192, 68);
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
  /** a speech bubble of up to four lines, 512 px wide */
  bubble: (text: string) => {
    const font = '600 34px system-ui, "Noto Sans CJK SC", sans-serif', m = canvas(8, 8)[1]; m.font = font;
    // break between words, or between any two characters where the script has no spaces
    const bits = /[\u3040-\u30ff\u3400-\u9fff]/.test(text) ? [...text] : text.split(/(?<= )/), lines = [''];
    for (const b of bits) { const l = lines[lines.length - 1]; if (l && m.measureText((l + b).trimEnd()).width > 440 && !/^[，。！？、：」』）]$/.test(b)) lines.push(b); else lines[lines.length - 1] = l + b; }
    const h = lines.length * 42 + 44, [c, g] = canvas(512, h); g.font = font; const w = Math.min(500, Math.max(...lines.map((l) => g.measureText(l.trim()).width)) + 52);
    g.fillStyle = 'rgba(255,250,235,0.96)'; g.beginPath(); g.roundRect((512 - w) / 2, 8, w, h - 16, 26); g.fill(); g.strokeStyle = 'rgba(190,140,60,0.55)'; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = '#5a3b12'; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, i) => g.fillText(l.trim(), 256, 44 + i * 42, 470));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  },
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
