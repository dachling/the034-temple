import { TAU, clamp, ease, oval, parts, play, rect, shape, sound, t, tone, type G, type Scene } from '../kit';

// The great drum: each press swings a mallet; the hide dents, shakes and settles, and the sound follows the blow.
// The recipe for the sound is the one the 3D temple uses (src/engine/audio.ts).
const W = 640, H = 360, CX = 320, CY = 164, R = 118, BEATS = 3, SWING = 0.16;

export function drum(box: HTMLElement) {
  const { canvas, q, tell, finish } = parts(box);
  let beats = 0, hand = 0, swing = 9, struck = true, amp = 0, ph = 0, hx = 0, hy = 0;
  let waves: number[] = [];

  const scene: Scene = {
    w: W, h: H, busy: () => swing < 0.7 || amp > 0.01 || waves.length > 0,
    step(dt) {
      swing += dt; ph += dt * 46;
      amp *= Math.exp(-dt * 1.9); if (amp < 0.01) amp = 0;
      waves = waves.map((w) => w + dt / 1.6).filter((w) => w < 1);
      if (!struck && swing >= SWING) { struck = true; amp = 1; waves.push(0, -0.14, -0.28); thump(); canvas.dataset.beats = String(++beats); if (beats % BEATS) tell(t('t2.drum.beat', { n: beats % BEATS, total: BEATS })); else finish('drum', t('done.drum')); }
    },
    draw(g) {
      const wall = g.createLinearGradient(0, 0, 0, H); wall.addColorStop(0, '#3d2a24'); wall.addColorStop(1, '#5b3a2a'); rect(g, 0, 0, W, H, wall);
      rect(g, 0, 300, W, 60, '#7a4e32'); rect(g, 0, 300, W, 5, '#94613f');
      for (const w of waves) if (w > 0) { g.strokeStyle = `rgba(255,214,140,${0.45 * (1 - w)})`; g.lineWidth = 5 * (1 - w) + 1; oval(g, CX, CY, R + 14 + w * 150, R + 14 + w * 150); g.stroke(); }
      oval(g, CX, 318, 170, 14, 'rgba(0,0,0,.3)');
      shape(g, 'M196 318l40-150h18l-22 150zM444 318l-40-150h-18l22 150zM206 300h228v14H206z', '#6d1f16');
      const shake = Math.sin(ph) * amp;
      g.save(); g.translate(CX + shake * 2.5, CY);
      oval(g, 0, 0, R + 16, R + 16, '#7b1d14'); oval(g, 0, 0, R + 12, R + 12, '#a52a1c');
      for (let i = 0; i < 32; i++) { const a = (i * TAU) / 32; oval(g, Math.cos(a) * (R + 6), Math.sin(a) * (R + 6), 3.4, 3.4, '#e3b341'); }
      // the hide: rings that bulge in and out as it vibrates, strongest at the centre
      const hide = g.createRadialGradient(hx * 0.4, hy * 0.4, 6, 0, 0, R); hide.addColorStop(0, shake > 0 ? '#fff6de' : '#e2c48f'); hide.addColorStop(0.4, '#ecd3a2'); hide.addColorStop(1, '#cfa86a');
      oval(g, 0, 0, R, R, amp ? hide : '#e8cd9b');
      for (let i = 1; i <= 6; i++) { const r = (R * i) / 7 + Math.sin(ph - i * 0.9) * 9 * amp * (1 - i / 8); g.strokeStyle = `rgba(120,70,30,${0.13 + 0.5 * amp})`; g.lineWidth = 1.2 + 2.4 * amp; oval(g, 0, 0, r, r * (1 + 0.02 * shake)); g.stroke(); }
      oval(g, 0, 0, 24 + shake * 3, 24 + shake * 3, 'rgba(165,42,28,.75)'); oval(g, 0, 0, 14 + shake * 2, 14 + shake * 2, '#e8cd9b');
      g.restore();
      mallet(g, 0, hand === 0 ? swing : 9, hx, hy); mallet(g, 1, hand === 1 ? swing : 9, hx, hy);
    },
  };
  const film = play(canvas, scene);
  function strike() {
    if (!struck) return; // one blow at a time
    hand = 1 - hand; swing = 0; struck = false; hx = (hand ? 1 : -1) * 26; hy = 8; film.kick();
  }
  q('button').addEventListener('click', strike); canvas.addEventListener('click', strike);
}

function mallet(g: G, side: number, swing: number, hx: number, hy: number) {
  const s = side ? 1 : -1;
  const f = swing < SWING ? ease(swing / SWING) : 1 - ease((swing - SWING) / 0.5); // forward, then back to rest
  const tx = CX + s * 196 + (CX + hx - (CX + s * 196)) * f, ty = 96 + (CY + hy - 96) * f; // head
  const bx = CX + s * (262 - 70 * f), by = 216 + 46 * f; // hand end
  g.strokeStyle = '#caa06a'; g.lineWidth = 11; g.beginPath(); g.moveTo(bx, by); g.lineTo(tx, ty); g.stroke();
  const r = 19 - 3 * clamp(f); oval(g, tx + 3, ty + 4, r, r, 'rgba(0,0,0,.25)'); oval(g, tx, ty, r, r, '#b03a26'); oval(g, tx - 5, ty - 5, 7, 6, 'rgba(255,255,255,.3)');
  oval(g, bx, by, 13, 13, '#d9a87c');
}
function thump() {
  sound((ac, t0) => {
    tone(ac, t0, 92, 52, 0.7, 1.4, 0.5); tone(ac, t0, 150, 96, 0.28, 0.5, 0.25);
    const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 0.15, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    const lp = ac.createBiquadFilter(); lp.frequency.value = 700; const v = ac.createGain(); v.gain.value = 0.4;
    n.buffer = b; n.connect(lp).connect(v).connect(ac.destination); n.start(t0);
  });
}
