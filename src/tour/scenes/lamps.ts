import { D, clamp, ease, glow, oval, ownerToken, parts, play, rect, shape, t, type G, type Scene } from '../kit';

// Lighting a lamp: a taper lights the visitor's own lamp, then the temple is told and answers with the genuine
// number lit today. When it cannot be asked, the page says so plainly; it never shows an invented count.
const W = 640, H = 350, ROWS = [6, 8, 10], SPOTS: [number, number][] = [];
ROWS.forEach((n, r) => { for (let i = 0; i < n; i++) SPOTS.push([320 + (i - (n - 1) / 2) * (60 - r * 1), 152 + r * 72]); });
const MINE = [18, 17, 19, 16, 20, 15, 21, 14, 22]; // the visitor's lamps: front row, from the middle

export function lamps(box: HTMLElement) {
  const { canvas, q, tell } = parts(box);
  const btn = q<HTMLButtonElement>('button'), ded = q<HTMLSelectElement>('select'), countEl = q('.count');
  let shared: number | null = null, mine = 0, counted = 0, p = -1, target = 0;
  const flame = new Float32Array(SPOTS.length);
  const own = (i: number) => MINE.indexOf(i) >= 0 && MINE.indexOf(i) < mine;
  /** which lamps burn: the visitor's own, and one for each other lamp in today's count (as many as there is room for) */
  const alight = () => { const others = Math.max(0, (shared ?? 0) - counted); let n = 0; return SPOTS.map((_, i) => own(i) || (p < 0 || i !== target) && n++ < others); };

  const scene: Scene = {
    w: W, h: H, get idle() { return flame.some((f) => f > 0); },
    busy: () => p >= 0 || alight().some((a, i) => Math.abs(flame[i] - +a) > 0.001),
    step(dt) {
      const a = alight();
      for (let i = 0; i < flame.length; i++) flame[i] = clamp(flame[i] + (a[i] ? 1 : -1) * dt / 1.2);
      if (p >= 0) { p += dt / 2.4; if (p >= 0.62 && mineNow() < 0) mine = Math.min(MINE.length, mine + 1); if (p >= 1) { p = -1; void send(); } }
    },
    draw(g, time) {
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#141a33'); sky.addColorStop(1, '#3a2230'); rect(g, 0, 0, W, H, sky);
      for (let i = 0; i < 40; i++) oval(g, (i * 173) % W, (i * 47) % 110, 1.2, 1.2, `rgba(255,255,255,${0.25 + (i % 5) * 0.1})`);
      shape(g, 'M150 138V96h340v42zM112 98Q170 90 196 52h248q26 38 84 46-20 6-36 4H148q-16 2-36-4zM196 54q-8-8-4-16l10 10h236l10-10q4 8-4 16zM0 138V112Q60 84 120 118v20zM640 138V108q-60-22-116 12v18z', '#0d1020');
      ROWS.forEach((n, r) => { const y = 164 + r * 72, w = n * 60 + 30; rect(g, 320 - w / 2, y, w, 14, '#8a4a2b'); rect(g, 320 - w / 2, y + 14, w, 46, '#4d2a1c'); rect(g, 320 - w / 2, y, w, 3, '#b56b40'); });
      SPOTS.forEach(([x, y], i) => lamp(g, x, y, flame[i], own(i), time + i * 1.7));
      if (p >= 0) { const [x, y] = SPOTS[target], a = ease(p / 0.5) * ease((1 - p) / 0.3), tx = x + 90 * (1 - a), ty = y - 20 + 90 * (1 - a); g.globalAlpha = clamp(a * 3); g.strokeStyle = '#d9b98a'; g.lineWidth = 5; g.beginPath(); g.moveTo(tx + 62, ty + 58); g.lineTo(tx + 3, ty + 3); g.stroke(); fire(g, tx, ty, 0.6, time * 2); g.globalAlpha = 1; }
    },
  };
  let before = 0; const mineNow = () => mine - before - 1; // 0 once this press's lamp has caught
  const film = play(canvas, scene);

  function show(n: unknown) {
    shared = Number.isSafeInteger(n) && (n as number) >= 0 ? (n as number) : null;
    countEl.textContent = shared === null ? t('t2.lamp.off') : t('t2.lamp.count', { n: shared.toLocaleString(D.lang) });
    canvas.dataset.shared = shared === null ? '' : String(shared); film.kick();
  }
  async function ask(init?: RequestInit) {
    const r = await fetch(`/api/lamps${init ? '' : '?temple=' + D.temple}`, { ...init, signal: AbortSignal.timeout?.(8000) });
    if (!r.ok) throw Object.assign(new Error(String(r.status)), { status: r.status });
    return ((await r.json()) as { today?: unknown }).today;
  }
  async function send() {
    const lit = t('t2.lamp.mine', { who: t('garden.ded.' + ded.value) }); canvas.dataset.mine = String(mine);
    try {
      const n = await ask({ method: 'POST', headers: { 'content-type': 'application/json', 'x-owner': ownerToken() }, body: JSON.stringify({ temple: D.temple, ded: ded.value }) });
      counted++; show(n);
      tell('🪔 ' + lit, countEl.textContent!);
    } catch (e) {
      if ((e as { status?: number }).status === 429) tell('🪔 ' + lit + ' ' + t('t2.lamp.slow'));
      else { show(null); tell('🪔 ' + lit, t('t2.lamp.off')); }
    }
    btn.removeAttribute('aria-disabled');
  }
  btn.addEventListener('click', () => {
    if (btn.getAttribute('aria-disabled')) return;
    btn.setAttribute('aria-disabled', 'true'); before = mine; target = MINE[Math.min(mine, MINE.length - 1)]; p = 0; q('.result').hidden = true; film.kick();
  });
  // ask for the count only when a visitor comes near, not on every page view
  const start = () => { ask().then(show, () => show(null)); };
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: '400px' }); io.observe(box); } else start();
}

function fire(g: G, x: number, y: number, f: number, time: number) {
  const s = 1 + Math.sin(time * 9) * 0.06 + Math.sin(time * 5.3) * 0.05, w = Math.sin(time * 3.1) * 1.6;
  glow(g, x, y - 8 * f, 44 * f * s, '255,176,70', 0.6 * f);
  g.save(); g.translate(x, y); g.scale(f, f * s); shape(g, `M0 2C-9-4-5-14 ${w}-27 6-14 9-4 0 2z`, '#ffb23e'); shape(g, `M0 1C-4-3-3-8 ${w * 0.6}-16 3-8 4-3 0 1z`, '#fff1b8'); g.restore();
}
function lamp(g: G, x: number, y: number, f: number, mine: boolean, time: number) {
  shape(g, `M${x - 17} ${y - 4}h34q-2 15-12 16h-10q-10-1-12-16z`, mine ? '#e3b341' : '#a8733c'); oval(g, x, y - 4, 17, 4.5, f ? '#ffce73' : '#54361f'); rect(g, x - 1, y - 11, 2, 8, '#2a1a10');
  if (f) fire(g, x, y - 9, f * (mine ? 1.15 : 0.92), time);
}
