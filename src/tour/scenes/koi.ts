import { TAU, at, clamp, glow, oval, parts, play, t, type G, type Scene } from '../kit';

// Feeding the koi: food falls on the water, the nearest fish turn and swim to it, eat it, and ripples spread.
interface Fish { x: number; y: number; dir: number; v: number; ph: number; len: number; body: string; spot: string; tx: number; ty: number; gulp: number }
interface Food { x: number; y: number; z: number; c: string }
const W = 640, H = 340, MAX = 36;
const LEAVES = [[92, 74, 40], [560, 62, 46], [590, 262, 38], [70, 286, 34], [330, 34, 26]];
const COATS = [['#f4efe6', '#e2542b'], ['#ef7a2f', '#f7e3cf'], ['#f5efe4', '#2b2b30'], ['#e9a13a', '#fff0cf'], ['#f6f0e8', '#d8412a'], ['#d94f2a', '#f8e6d6'], ['#f3ead8', '#ef8a36']];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export function koi(box: HTMLElement) {
  const { canvas, q, tell, finish } = parts(box);
  const fish: Fish[] = COATS.map(([body, spot], i) => ({ x: rnd(120, 520), y: rnd(80, 270), dir: rnd(0, TAU), v: 26, ph: i, len: rnd(25, 34), body, spot, tx: rnd(80, 560), ty: rnd(60, 290), gulp: 0 }));
  let food: Food[] = [], rings: { x: number; y: number; a: number; r: number }[] = [], given = 0, eaten = 0;

  const scene: Scene = {
    w: W, h: H, idle: true,
    busy: () => food.length > 0 || rings.length > 0,
    step(dt) {
      for (const f of food) {
        if (f.z > 0) { f.z -= dt * 1.6; if (f.z <= 0) { f.z = 0; rings.push({ x: f.x, y: f.y, a: 0, r: 26 }); } }
        else f.x += Math.sin(f.y + f.x * 0.05) * 1.5 * dt;
      }
      for (const r of rings) r.a += dt / 1.5;
      rings = rings.filter((r) => r.a < 1);
      const afloat = food.filter((f) => f.z === 0);
      for (const k of fish) {
        k.gulp = Math.max(0, k.gulp - dt * 3);
        let goal: Food | undefined, best = 1e9;
        for (const f of afloat) { const d = Math.hypot(f.x - k.x, f.y - k.y) + (fish.some((o) => o !== k && Math.hypot(o.x - f.x, o.y - f.y) < 24) ? 90 : 0); if (d < best) { best = d; goal = f; } }
        if (goal) { k.tx = goal.x; k.ty = goal.y; }
        else if (Math.hypot(k.tx - k.x, k.ty - k.y) < 34) { k.tx = rnd(50, W - 50); k.ty = rnd(45, H - 45); }
        const want = Math.atan2(k.ty - k.y, k.tx - k.x), turn = Math.atan2(Math.sin(want - k.dir), Math.cos(want - k.dir));
        k.dir += clamp(turn, -1, 1) * (goal ? 4.6 : 1.3) * dt;
        const speed = goal ? 96 * (1 - 0.6 * Math.min(1, Math.abs(turn))) : 26;
        k.v += (speed - k.v) * Math.min(1, 3 * dt);
        k.ph += dt * (2 + k.v * 0.09);
        k.x = clamp(k.x + Math.cos(k.dir) * k.v * dt, 18, W - 18); k.y = clamp(k.y + Math.sin(k.dir) * k.v * dt, 18, H - 18);
        const mx = k.x + Math.cos(k.dir) * k.len * 0.8, my = k.y + Math.sin(k.dir) * k.len * 0.8;
        const i = food.findIndex((f) => f.z === 0 && Math.min(Math.hypot(f.x - mx, f.y - my), Math.hypot(f.x - k.x, f.y - k.y)) < 13);
        if (i >= 0) {
          rings.push({ x: food[i].x, y: food[i].y, a: 0, r: 38 }); food.splice(i, 1); k.gulp = 1; eaten++;
          canvas.dataset.eaten = String(eaten); canvas.dataset.food = String(food.length);
          if (!food.length) { const n = given; given = 0; finish('koi', t('t2.koi.ate', { n })); }
        }
      }
    },
    draw(g, time) {
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#2f7f7c'); sky.addColorStop(1, '#174f57');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 7; i++) { g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= W; x += 32) g.lineTo(x, 26 + i * 48 + Math.sin(x * 0.022 + time * 0.7 + i) * 7); g.stroke(); }
      for (const k of fish) drawFish(g, k);
      for (const r of rings) for (const d of [0, 0.25]) { const a = r.a - d; if (a > 0) { oval(g, r.x, r.y, r.r * a + 3, (r.r * a + 3) * 0.86); g.strokeStyle = `rgba(255,255,255,${0.75 * (1 - a)})`; g.lineWidth = 2; g.stroke(); } }
      for (const f of food) { oval(g, f.x + f.z * 26, f.y + f.z * 20, 3.4, 2.4, `rgba(0,0,0,${0.25 * (1 - f.z)})`); oval(g, f.x, f.y - f.z * 130, 4 + f.z * 2, 4 + f.z * 2, f.c); }
      LEAVES.forEach(([x, y, r], i) => leaf(g, x + Math.sin(time * 0.5 + i) * 2, y, r, i * 1.3));
      blossom(g, 566, 58); blossom(g, 82, 280);
    },
  };
  const film = play(canvas, scene);

  function feed(x: number, y: number) {
    if (food.length > MAX - 10) { tell(t('t2.koi.enough')); return; }
    for (let i = 0; i < 10; i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 52; food.push({ x: clamp(x + Math.cos(a) * r, 24, W - 24), y: clamp(y + Math.sin(a) * r * 0.7, 24, H - 24), z: 0.7 + Math.random() * 0.4, c: i % 3 ? '#e8b45a' : '#c9793a' }); }
    given += 10; canvas.dataset.food = String(food.length);
    tell(t('koi.fed')); film.kick();
  }
  q('button').addEventListener('click', () => feed(rnd(230, 420), rnd(130, 210)));
  canvas.addEventListener('click', (e) => feed(...at(canvas, e, scene)));
}

function drawFish(g: G, k: Fish) {
  const L = k.len, s = Math.sin(k.ph * 2), bend = s * L * 0.2;
  g.save(); g.translate(k.x, k.y); g.rotate(k.dir);
  g.save(); g.translate(5, 9); g.scale(1, 0.95); oval(g, -L * 0.1, 0, L, L * 0.3, 'rgba(0,0,0,.18)'); g.restore();
  g.fillStyle = k.spot; g.globalAlpha = 0.75; // tail and side fins
  g.beginPath(); g.moveTo(-L * 0.78, bend * 0.6); g.quadraticCurveTo(-L * 1.2, bend - L * 0.2, -L * 1.55, bend * 1.9 - L * 0.34); g.quadraticCurveTo(-L * 1.25, bend * 1.4, -L * 1.55, bend * 1.9 + L * 0.34); g.quadraticCurveTo(-L * 1.2, bend + L * 0.2, -L * 0.78, bend * 0.6); g.fill();
  oval(g, L * 0.2, -L * 0.36, L * 0.26, L * 0.11, k.spot, -0.9 + s * 0.15); oval(g, L * 0.2, L * 0.36, L * 0.26, L * 0.11, k.spot, 0.9 + s * 0.15);
  g.globalAlpha = 1;
  g.beginPath(); g.moveTo(L * 0.95, 0); g.bezierCurveTo(L * 0.7, -L * 0.42, -L * 0.3, -L * 0.42, -L * 0.95, bend); g.bezierCurveTo(-L * 0.3, L * 0.42, L * 0.7, L * 0.42, L * 0.95, 0);
  g.fillStyle = k.body; g.fill(); g.save(); g.clip();
  oval(g, L * 0.42, -L * 0.08, L * 0.24, L * 0.22, k.spot); oval(g, -L * 0.18, L * 0.08, L * 0.24, L * 0.2, k.spot); oval(g, -L * 0.62, bend * 0.5, L * 0.14, L * 0.12, k.spot);
  g.restore();
  oval(g, L * 0.68, -L * 0.17, 1.8, 1.8, '#1c1c1c'); oval(g, L * 0.68, L * 0.17, 1.8, 1.8, '#1c1c1c');
  if (k.gulp) oval(g, L * 0.95, 0, 4 * k.gulp, 4 * k.gulp, '#7c2a1a');
  g.restore();
}
function leaf(g: G, x: number, y: number, r: number, a: number) {
  g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a + 0.22, a + TAU - 0.22); g.closePath(); g.fillStyle = '#3f8a4c'; g.fill();
  g.strokeStyle = '#6fb26a'; g.lineWidth = 1.5; for (let i = 1; i < 8; i++) { const b = a + (i * TAU) / 8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * r * 0.85, y + Math.sin(b) * r * 0.85); g.stroke(); }
}
function blossom(g: G, x: number, y: number) {
  glow(g, x, y, 30, '255,220,235', 0.3);
  for (const [n, r, c] of [[8, 17, '#f0a3bd'], [6, 11, '#fbd3df']] as const) for (let i = 0; i < n; i++) { const a = (i * TAU) / n; oval(g, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.62, r * 0.32, c, a); }
  oval(g, x, y, 4.5, 4.5, '#f2c94c');
}
