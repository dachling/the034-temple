import { at, clamp, ease, glow, oval, parts, play, rect, shape, t, type G, type Scene } from '../kit';

// Counting the arhats: start from any of the eighteen and count to your age; each one lights up and bows as it is
// counted. Or choose one and greet it. A custom for reflection: nothing is foretold and the age is not kept.
const W = 640, H = 400, N = 18;
const spot = (i: number) => [62 + (i % 6) * 103, 112 + Math.floor(i / 6) * 122] as const;
const ROBES = ['#a8432f', '#c1762c', '#7d6a35', '#8a4a5c', '#4f6f63', '#5c5f8a'];
const SKIN = ['#e2b48c', '#c8946a', '#ecc6a2', '#b98259'];

export function arhats(box: HTMLElement) {
  const { canvas, q, tell, finish } = parts(box);
  const age = q<HTMLInputElement>('input'), pick = q<HTMLSelectElement>('select');
  const lit = new Float32Array(N), bow = new Float32Array(N).fill(1); // light 0..1; bow 0..1 through one bow (1 = upright)
  let left = 0, now = -1, wait = 0, gap = 0.5, total = 0, last = -1;

  const scene: Scene = {
    w: W, h: H, busy: () => left > 0 || bow.some((b) => b < 1) || lit.some((l, i) => l > 0 && i !== last),
    step(dt) {
      for (let i = 0; i < N; i++) { bow[i] = Math.min(1, bow[i] + dt / 1.1); if (i !== now && i !== last) lit[i] = Math.max(0, lit[i] - dt / 0.9); }
      if (!left) return;
      wait -= dt;
      while (wait <= 0 && left) {
        now = (now + 1) % N; lit[now] = 1; bow[now] = 0; left--; wait += gap;
        canvas.dataset.lit = String(now + 1);
        if (!left) meet(now, total);
      }
    },
    draw(g, time) {
      rect(g, 0, 0, W, H, '#4a2f24'); for (let r = 0; r < 3; r++) { rect(g, 0, 140 + r * 122, W, 14, '#7a4a30'); rect(g, 0, 154 + r * 122, W, 6, '#2e1c15'); }
      for (let i = 0; i < 7; i++) rect(g, 6 + i * 103, 0, 8, H, 'rgba(120,40,26,.55)');
      for (let i = 0; i < N; i++) figure(g, i, lit[i], Math.sin(ease(bow[i]) * Math.PI), i === last, time);
    },
  };
  const film = play(canvas, scene);

  function meet(i: number, counted: number) {
    last = i; pick.value = String(i + 1);
    finish('arhats', `${counted ? t('t2.arhat.reached', { age: counted, n: i + 1 }) : t('t2.arhat.met', { n: i + 1 })} ${t('t2.arhat.think', { v: t('t2.arhat.v' + (i % 6)) })}`);
  }
  function begin(from: number, count: number, asAge: number) {
    last = -1; now = (from + N - 1) % N; left = count; total = asAge; wait = 0;
    gap = clamp(11 / count, 0.1, 0.5); // about eleven seconds at most, whatever the age
    film.kick();
  }
  const greet = (i: number) => { if (!left) begin(i, 1, 0); };
  q('[data-a="count"]').addEventListener('click', () => {
    if (left) return;
    const n = Number(age.value);
    if (!Number.isInteger(n) || n < 1 || n > 120) { tell(t('t2.arhat.bad')); age.focus(); return; }
    q('.result').hidden = true; begin(Number(pick.value) - 1, n, n);
  });
  age.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); q('[data-a="count"]').click(); } });
  q('[data-a="meet"]').addEventListener('click', () => greet(Number(pick.value) - 1));
  canvas.addEventListener('click', (e) => { // touching a figure greets it
    const [x, y] = at(canvas, e, scene);
    let i = 0, best = 1e9; for (let j = 0; j < N; j++) { const d = Math.hypot(spot(j)[0] - x, spot(j)[1] - 20 - y); if (d < best) { best = d; i = j; } }
    greet(i);
  });
}

function figure(g: G, i: number, light: number, bow: number, chosen: boolean, time: number) {
  const [x, y] = spot(i), skin = SKIN[(i * 5) % 4], robe = ROBES[(i * 7) % 6];
  if (light) { glow(g, x, y - 26, 74, '255,205,110', 0.75 * light); }
  if (chosen) { g.strokeStyle = '#ffdf8a'; g.lineWidth = 3; oval(g, x, y - 26, 50 + Math.sin(time * 2) * 1.5, 60); g.stroke(); }
  oval(g, x, y + 24, 42, 8, '#2e1c15'); shape(g, `M${x - 40} ${y + 24}q40 -14 80 0l-6 6h-68z`, '#8d6a3c');
  g.save(); g.translate(x, y + 18); 
  oval(g, 0, 0, 38, 12, robe); // crossed legs
  g.translate(0, -4); g.scale(1, 1 - bow * 0.24); g.translate(0, bow * 5);
  shape(g, 'M-27 4C-30-26-18-42 0-42S30-26 27 4z', robe); shape(g, 'M-14-40C-2-26 8-12 20 3h7C28-20 20-40 0-42z', 'rgba(0,0,0,.18)'); shape(g, 'M-9-41L0-24 9-41z', skin);
  oval(g, 0, -14, 6, 9, skin); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -23); g.lineTo(0, -6); g.stroke(); // palms together
  g.translate(0, bow * 17); g.scale(1, 1 / (1 - bow * 0.24));
  oval(g, 0, -58, 20, 20); g.strokeStyle = light > 0.2 ? '#ffd46b' : '#8d6a3c'; g.lineWidth = 3; g.stroke();
  oval(g, 0, -56, 13, 15 - bow * 2, skin); oval(g, -13, -55, 2.6, 5, skin); oval(g, 13, -55, 2.6, 5, skin);
  if (i % 3 === 1) shape(g, 'M-9-50Q0-28 9-50Q0-44-9-50z', '#e9e4da'); // some are bearded, some have heavy brows
  const d = bow * 5; g.strokeStyle = i % 4 === 2 ? '#efe9dd' : '#4a3222'; g.lineWidth = i % 4 === 2 ? 3 : 1.8;
  g.beginPath(); g.moveTo(-8, -61 + d); g.lineTo(-3, -62 + d); g.moveTo(3, -62 + d); g.lineTo(8, -61 + d); g.stroke();
  g.strokeStyle = '#3a261a'; g.lineWidth = 1.6; g.beginPath(); g.arc(-5, -58 + d, 2.4, 0.2, 2.9); g.moveTo(7.2, -57.5 + d); g.arc(5, -58 + d, 2.4, 0.2, 2.9); g.moveTo(4, -50 + d); g.arc(0, -51 + d, 4, 0.3, 2.84); g.stroke();
  g.restore();
  if (light < 0.6 && !chosen) { g.fillStyle = `rgba(35,20,14,${0.3 * (1 - light)})`; g.fillRect(x - 48, y - 62, 96, 92); }
}
