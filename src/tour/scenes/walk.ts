import { TAU, glow, oval, parts, play, rect, t, type G, type Scene } from '../kit';

// Walking round the pagoda, seen from above: clockwise, so the pagoda stays on the walker's right. The visitor
// drives every step: hold to walk, press for a few steps, or let it walk on for those who cannot hold a button.
const W = 640, H = 400, CX = 320, CY = 200, R = 142, LAPS = 3;
const PRESS = 1 / 12, PACE = 1 / 9; // laps per press, laps per second

export function walk(box: HTMLElement) {
  const { canvas, q, out, tell, finish } = parts(box);
  const go = q<HTMLButtonElement>('[data-w="go"]'), auto = q<HTMLButtonElement>('[data-w="auto"]');
  let gone = 0, owed = 0, held = false, self = false, stride = 0, lap = 0;
  let prints: { a: number; side: number; age: number }[] = [];
  const angle = (l: number) => -Math.PI / 2 + l * TAU;

  const scene: Scene = {
    w: W, h: H, busy: () => owed > 0 || held || self,
    step(dt) {
      if ((held || self) && owed < 0.01) owed = 0.01;
      if (owed <= 0) return;
      const d = Math.min(owed, PACE * dt); owed -= d; if (owed < 1e-6) owed = 0;
      gone += d; stride += d * 34;
      for (const p of prints) p.age += d;
      if (Math.floor(stride) > Math.floor(stride - d * 34)) { prints.push({ a: angle(gone), side: Math.floor(stride) % 2 ? 1 : -1, age: 0 }); if (prints.length > 40) prints.shift(); }
      canvas.dataset.gone = gone.toFixed(3);
      const n = Math.floor(gone + 1e-6);
      if (n > lap) {
        lap = n; canvas.dataset.lap = String(lap);
        if (lap >= LAPS) { gone = lap = 0; owed = 0; stop(); lit = LAPS; finish('circum', t('done.circum')); }
        else { lit = lap; tell(t('t2.walk.lap', { n: lap, total: LAPS })); }
      } else if (lap === 0 && gone > 0.02 && lit === LAPS) lit = 0;
    },
    draw(g, time) {
      rect(g, 0, 0, W, H, '#7da468');
      for (let i = 0; i < 60; i++) oval(g, (i * 137) % W, (i * 89) % H, 3, 1.6, i % 2 ? '#6d9559' : '#8db577');
      for (const [x, y, r] of [[52, 60, 34], [590, 52, 38], [600, 344, 36], [44, 340, 40], [120, 24, 20], [520, 386, 22]]) { oval(g, x + 6, y + 8, r, r, 'rgba(20,50,20,.25)'); oval(g, x, y, r, r, '#3f7a45'); oval(g, x - r * 0.25, y - r * 0.25, r * 0.6, r * 0.6, '#559257'); }
      oval(g, CX, CY, R + 32, R + 32, '#b9b09c'); oval(g, CX, CY, R + 27, R + 27, '#d8cfba');
      g.strokeStyle = '#c2b8a1'; g.lineWidth = 2;
      for (let i = 0; i < 36; i++) { const a = (i * TAU) / 36; g.beginPath(); g.moveTo(CX + Math.cos(a) * (R - 27), CY + Math.sin(a) * (R - 27)); g.lineTo(CX + Math.cos(a) * (R + 27), CY + Math.sin(a) * (R + 27)); g.stroke(); }
      // the path already walked on this lap
      const part = gone - Math.floor(gone); if (part > 0.004) { g.strokeStyle = 'rgba(214,150,40,.4)'; g.lineWidth = 46; g.lineCap = 'butt'; g.beginPath(); g.arc(CX, CY, R, angle(0), angle(part)); g.stroke(); g.lineCap = 'round'; }
      oval(g, CX, CY, R - 27, R - 27, '#94b57c');
      for (const p of prints) { const a = 1 - p.age / 0.5; if (a > 0) { const r = R + p.side * 7; oval(g, CX + Math.cos(p.a) * r, CY + Math.sin(p.a) * r, 3, 6, `rgba(90,70,45,${0.6 * a})`, p.a); } }
      pagoda(g);
      for (let i = 0; i < LAPS; i++) lantern(g, CX - 44 + i * 44, CY - R - 44, i < lit);
      const a = angle(gone), sway = Math.sin(stride * Math.PI) * 2.5;
      person(g, CX + Math.cos(a) * (R + sway), CY + Math.sin(a) * (R + sway), a + Math.PI / 2, stride);
    },
  };
  let lit = 0;
  const film = play(canvas, scene);

  const press = () => { if (owed < PRESS * 2) owed += PRESS; if (gone === 0) out.hidden = true; film.kick(); };
  function stop() { held = false; self = false; auto.setAttribute('aria-pressed', 'false'); go.classList.remove('down'); }
  const down = () => { if (held) return; held = true; go.classList.add('down'); press(); };
  const up = () => { held = false; go.classList.remove('down'); };
  go.addEventListener('pointerdown', (e) => { if (e.button === 0) down(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) go.addEventListener(ev, up);
  addEventListener('blur', up);
  go.addEventListener('contextmenu', (e) => e.preventDefault()); // a long press on a phone must not open a menu
  go.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) down(); } });
  go.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); up(); } });
  go.addEventListener('click', (e) => { if (e.detail === 0) press(); }); // screen readers click without a pointer or a key
  auto.addEventListener('click', () => { self = !self; auto.setAttribute('aria-pressed', String(self)); if (!self) owed = 0; else if (gone === 0) out.hidden = true; film.kick(); });
}

function pagoda(g: G) {
  const oct = (r: number, fill: string, a = Math.PI / 8) => { g.beginPath(); for (let i = 0; i < 8; i++) g.lineTo(CX + Math.cos(a + (i * TAU) / 8) * r, CY + Math.sin(a + (i * TAU) / 8) * r); g.closePath(); g.fillStyle = fill; g.fill(); };
  g.save(); g.translate(9, 12); oct(92, 'rgba(20,40,20,.28)'); g.restore();
  oct(92, '#cfc6b2'); [[80, '#7d3a26'], [74, '#a34d30'], [58, '#7d3a26'], [53, '#b0563a'], [38, '#7d3a26'], [34, '#bd6243'], [18, '#7d3a26'], [15, '#c96f4c']].forEach(([r, c]) => oct(r as number, c as string));
  g.strokeStyle = 'rgba(70,25,12,.5)'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * TAU) / 8; g.beginPath(); g.moveTo(CX, CY); g.lineTo(CX + Math.cos(a) * 82, CY + Math.sin(a) * 82); g.stroke(); oval(g, CX + Math.cos(a) * 82, CY + Math.sin(a) * 82, 3.5, 3.5, '#e3b341'); }
  oval(g, CX, CY, 9, 9, '#e3b341'); oval(g, CX - 2, CY - 2, 4, 4, '#fbe6a2');
}
function lantern(g: G, x: number, y: number, on: boolean) {
  if (on) glow(g, x, y + 10, 34, '255,190,80', 0.8);
  oval(g, x, y + 10, 12, 10, on ? '#e8432b' : '#8b7f78'); rect(g, x - 7, y - 2, 14, 3, '#5d3a22'); rect(g, x - 7, y + 19, 14, 3, '#5d3a22'); if (on) oval(g, x, y + 10, 5, 6, '#ffd98a');
}
/** the walker from above, facing `dir` */
function person(g: G, x: number, y: number, dir: number, stride: number) {
  const s = Math.sin(stride * Math.PI) * 5;
  g.save(); g.translate(x, y); oval(g, 4, 6, 17, 17, 'rgba(40,30,10,.25)'); g.rotate(dir);
  oval(g, 5 + s, -6, 7, 4, '#4a3b2c'); oval(g, 5 - s, 6, 7, 4, '#4a3b2c');
  oval(g, 0, 0, 11, 18, '#b5762e'); oval(g, -2, 0, 8, 14, '#c98a3c'); oval(g, 13, 0, 6, 3.4, '#e6b88c'); // robe, palms together ahead
  oval(g, 0, 0, 8.5, 8.5, '#e9bf95'); oval(g, -1.5, 0, 7.5, 7.8, '#3a2d25');
  g.restore();
}
