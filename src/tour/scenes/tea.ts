import { clamp, ease, line, oval, parts, play, rect, shape, sound, steam, t, tone, type G, type Scene } from '../kit';

// Making tea: warm the pot, add the leaves, pour, wait, serve. The visitor does each step; the picture answers.
const W = 640, H = 330, SECS = [2.6, 2, 3, 6, 3];
const POT = [320, 236], CUP = [500, 262];

export function tea(box: HTMLElement) {
  const { canvas, q, tell, finish } = parts(box);
  const btn = q<HTMLButtonElement>('button'), steps = [...box.querySelectorAll<HTMLElement>('.steps li')];
  let step = 0, p = 0, on = false; // step 0..5 = steps finished; p = progress of the one being done
  const k = (i: number) => (step > i ? 1 : step === i && on ? p : 0); // how far step i has come

  const scene: Scene = {
    w: W, h: H,
    get idle() { return step > 0; }, // steam goes on rising
    busy: () => on,
    step(dt) {
      if (!on) return;
      p += dt / SECS[step];
      if (p < 1) return;
      on = false; p = 0; step++;
      show();
      if (step === 5) finish('tea', t('t2.tea.d5')); else tell(t('t2.tea.d' + step));
    },
    draw(g, time) {
      rect(g, 0, 0, W, H, '#e9dcc0'); rect(g, 0, 0, W, 190, '#f3ead6');
      for (let i = 0; i < 5; i++) { rect(g, 60 + i * 130, 0, 5, 190, '#d9c7a2'); } rect(g, 0, 92, W, 4, '#d9c7a2');
      shape(g, 'M470 176c30-60 20-110 60-150 6 50 0 100-34 150zM500 176c10-40 50-70 84-78-6 34-36 66-60 80z', '#9fb48a');
      rect(g, 0, 190, W, H - 190, '#8a5a36'); rect(g, 0, 190, W, 8, '#a87146');
      for (let i = 0; i < 4; i++) line(g, [0, 222 + i * 28, W, 218 + i * 28], 'rgba(60,30,12,.16)', 2);
      oval(g, 330, 286, 236, 26, 'rgba(50,25,10,.28)'); g.fillStyle = '#5d3a22'; g.beginPath(); g.roundRect(110, 262, 440, 26, 12); g.fill();
      // canister of leaves
      rect(g, 408, 206, 44, 56, '#48694c'); rect(g, 404, 198, 52, 12, '#36513a'); oval(g, 430, 234, 13, 13, '#e9dcc0'); shape(g, 'M424 240c0-10 6-14 12-14 0 8-4 14-12 14z', '#48694c');
      const warm = k(0), leaves = k(1), pour = k(2), wait = k(3), serve = k(4);
      const filling = (step === 0 || step === 2) && on;
      // cup, filling with golden tea
      const [cx, cy] = CUP; oval(g, cx, cy + 5, 34, 7, '#dcd3c0');
      g.fillStyle = '#fbf8f0'; g.beginPath(); g.moveTo(cx - 27, cy - 28); g.quadraticCurveTo(cx - 22, cy + 4, cx, cy + 4); g.quadraticCurveTo(cx + 22, cy + 4, cx + 27, cy - 28); g.fill();
      oval(g, cx, cy - 28, 27, 8, '#e9e2d2'); const c = clamp((serve - 0.3) / 0.55); if (c) oval(g, cx, cy - 28 + 5 * (1 - c), 15 + 9 * c, 3.5 + 3 * c, '#c9812f');
      // pot: lifts and tilts to serve; its lid is off while leaves and water go in
      const lift = serve && serve < 1 ? ease(serve / 0.25) * ease((1 - serve) / 0.18) : 0;
      g.save(); g.translate(POT[0] + lift * 62, POT[1] - lift * 62); g.rotate(lift * 0.62);
      const open = Math.max(filling ? ease(p / 0.2) * ease((1 - p) / 0.15) : 0, step === 1 && on ? ease(p / 0.2) * ease((1 - p) / 0.15) : 0);
      pot(g, open, warm, clamp(pour) * (1 - clamp((serve - 0.3) / 0.6) * 0.5), wait || (step > 3 ? 1 : 0), leaves);
      g.restore();
      if (lift > 0.95) { const w = Math.sin(time * 20) * 0.8; g.strokeStyle = '#c9812f'; g.lineWidth = 5; g.beginPath(); g.moveTo(466, 222); g.quadraticCurveTo(496, 218, cx + w, cy - 24); g.stroke(); }
      // leaves falling from a scoop
      if (step === 1 && on) { const a = ease(p / 0.25) * ease((1 - p) / 0.2); g.save(); g.translate(346, 150 + 20 * (1 - a)); g.rotate(-0.5 * a); g.globalAlpha = a; rect(g, -6, -5, 62, 10, '#b98a4e'); g.restore(); for (let i = 0; i < 16; i++) { const f = p * 2.2 - 0.4 - i * 0.05; if (f > 0 && f < 1) oval(g, 326 + Math.sin(i * 7) * 14 - f * 4, 156 + f * f * 48, 4.5, 1.8, i % 2 ? '#3f5a34' : '#55703f', i + f * 5); } }
      // kettle: rests on the left, comes over to pour
      const over = filling ? ease(p / 0.25) * ease((1 - p) / 0.2) : 0;
      g.save(); g.translate(176 + over * 34, 232 - over * 104); g.rotate(over * 0.5); kettle(g); g.restore();
      if (over > 0.95) { g.strokeStyle = 'rgba(214,236,244,.95)'; g.lineWidth = 5; const w = Math.sin(time * 22); g.beginPath(); g.moveTo(279, 146); g.quadraticCurveTo(314, 148, 320 + w, 204); g.stroke(); steam(g, 320, 196, time * 2, 1); }
      steam(g, 176, 186, time, over ? 0 : 0.5);
      if (warm && !lift) steam(g, 320, 184, time + 3, 0.35 + 0.65 * Math.max(pour, warm * 0.5));
      if (c) steam(g, cx, cy - 34, time + 1, c);
      // waiting: a ring that closes slowly
      if (step === 3 && on) { g.lineWidth = 6; g.strokeStyle = 'rgba(143,42,29,.2)'; oval(g, 320, 92, 30, 30); g.stroke(); g.strokeStyle = '#8f2a1d'; g.beginPath(); g.arc(320, 92, 30, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); g.stroke(); shape(g, 'M312 84h16l-6 8 6 8h-16l6-8z', '#8f2a1d'); }
    },
  };
  const film = play(canvas, scene);

  function show() {
    canvas.dataset.step = String(step);
    steps.forEach((li, i) => { li.classList.toggle('did', i < step); if (i === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    btn.textContent = step === 5 ? '🍵 ' + t('t2.tea.again') : t('t2.tea.s' + (step + 1));
    btn.setAttribute('aria-disabled', String(on));
  }
  btn.addEventListener('click', () => {
    if (on) return; // the step under way finishes first
    if (step === 5) step = 0;
    on = true; p = 0; show();
    if (step === 0 || step === 2 || step === 4) sound((ac, t0) => { for (let i = 0; i < 9; i++) tone(ac, t0 + 0.6 + i * 0.14, 520 + ((i * 97) % 260), 900, 0.025, 0.12); });
    film.kick();
  });
  show();
}

function pot(g: G, open: number, warm: number, full: number, brewed: number, leaves: number) {
  g.strokeStyle = '#7a3d25'; g.lineWidth = 9; g.beginPath(); g.arc(-48, -4, 20, Math.PI * 0.5, Math.PI * 1.6); g.stroke();
  shape(g, 'M38 4C60 2 60-20 80-26l5 7C70-10 70 18 40 20z', '#8d4a2d');
  oval(g, 0, 0, 52, 32, `rgb(${141 + warm * 22},${74 + warm * 8},45)`); oval(g, -16, -12, 16, 7, 'rgba(255,255,255,.16)', -0.3);
  oval(g, 0, 30, 28, 4, '#6d351f');
  // a round window shows the tea inside deepening as it steeps
  g.save(); oval(g, 0, 2, 19, 17, '#f6eddb'); g.clip();
  if (full) { const top = 19 - 32 * full; rect(g, -20, top, 40, 40, `rgb(${232 - brewed * 34},${214 - brewed * 88},${166 - brewed * 122})`); }
  for (let i = 0; i < 7; i++) if (leaves > i / 7) oval(g, -13 + i * 4.4, 14 - full * (i % 3) * 7, 4.5 + full * 2.5, 1.8 + full, '#47613a', i * 1.4);
  g.restore(); g.strokeStyle = '#6d351f'; g.lineWidth = 3; oval(g, 0, 2, 19, 17); g.stroke();
  oval(g, 0, -29, 24, 6, '#4a2414');
  g.save(); g.translate(-open * 48, -29 - open * 26); g.rotate(-open * 0.5); oval(g, 0, 0, 25, 8, '#8d4a2d'); oval(g, 0, -10, 6, 6, '#7a3d25'); g.restore();
}
function kettle(g: G) {
  g.strokeStyle = '#3b3f45'; g.lineWidth = 7; g.beginPath(); g.arc(0, -30, 32, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
  shape(g, 'M34-6C58-10 62-26 80-34l6 8C72-16 68 10 38 16z', '#4b5058'); oval(g, 0, 0, 46, 30, '#565c65'); oval(g, -14, -10, 14, 6, 'rgba(255,255,255,.2)', -0.3);
  oval(g, 0, -27, 22, 6, '#3b3f45'); oval(g, 0, -34, 5, 5, '#2b2e33');
}
