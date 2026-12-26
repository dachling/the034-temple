// Shared by the 2D tour's script and its moving scenes: words, storage, passport, sound and a small canvas player.
interface Lot { n: number; grade: number; poem: string; meaning: string }
export interface Data { lang: string; temple: string; sealKeys: string[]; labels: Record<string, string>; s: Record<string, string>; lots: Lot[] }

export const D: Data = JSON.parse(document.getElementById('tour-data')!.textContent!);
export const t = (k: string, v: Record<string, string | number> = {}) => (D.s[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => String(v[n] ?? ''));
export const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)] as T[];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
export const reduced = () => motion.matches;
export const store = {
  get<T>(k: string, d: T): T { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  /** false when the browser refused (full or switched off) */
  set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
};

/** A small element: el('p', { className: 'x' }, 'text', child) */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: object = {}, ...kids: (Node | string)[]) {
  const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e;
}

// ------------------------------------------------------------------ status line (read out politely)
const statusEl = document.getElementById('tour-status')!;
let statusTimer = 0;
/** Announce `msg` and show it for a moment; `read` is only read out, for words already on the page. */
export function say(msg: string, read = '') {
  statusEl.textContent = ''; // re-announce the same text
  requestAnimationFrame(() => { statusEl.replaceChildren(...(read ? [el('span', { className: 'sr', textContent: read + ' ' })] : []), msg); statusEl.classList.toggle('on', !!msg); });
  clearTimeout(statusTimer); statusTimer = window.setTimeout(() => statusEl.classList.remove('on'), 5000);
}

// ------------------------------------------------------------------ passport (same record as the 3D temple: t034.passport)
export const PASSPORT_KEY = 't034.passport';
type Passport = { seals: Record<string, number>; verses: number[] } & Record<string, unknown>;
export function passport(): Passport { const p = store.get<Partial<Passport>>(PASSPORT_KEY, {}); return { ...p, seals: p.seals ?? {}, verses: Array.isArray(p.verses) ? p.verses : [] }; }
export const sealCount = (p = passport()) => D.sealKeys.filter((k) => p.seals[k]).length;
export function showCount() {
  document.getElementById('pp-count')!.textContent = t('passport.count', { n: sealCount(), total: D.sealKeys.length });
  const p = passport();
  for (const a of $$('article.place')) a.querySelector<HTMLElement>('.sealed')!.hidden = !p.seals['zone:' + a.dataset.zone];
}
/** Award a seal; `lead` is read out before the news of it. Returns true when the seal is new. */
export function stamp(key: string, lead = '') {
  const p = passport();
  if (!D.sealKeys.includes(key) || p.seals[key]) return false;
  p.seals[key] = Date.now(); store.set(PASSPORT_KEY, p);
  const n = sealCount(p);
  say('🔴 ' + t('passport.new', { name: D.labels[key] ?? key, n, total: D.sealKeys.length }) + (n === D.sealKeys.length ? ' ' + t('passport.complete') : ''), lead);
  showCount();
  return true;
}

/** The visitor's anonymous token, shared with the 3D temple. */
export function ownerToken() {
  let tok: string | null = null;
  try { tok = localStorage.getItem('t034.owner'); } catch { /* storage disabled */ }
  if (!tok) {
    tok = uid();
    try { localStorage.setItem('t034.owner', tok); } catch { /* storage disabled */ }
  }
  return tok;
}
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''));

// ------------------------------------------------------------------ sound (only ever after a press)
let ac: AudioContext | undefined;
/** Run a sound recipe; silent devices simply stay silent (the text and the picture say what happened). */
export function sound(play: (ac: AudioContext, t0: number) => void) {
  try { ac ??= new AudioContext(); if (ac.state === 'suspended') void ac.resume(); play(ac, ac.currentTime); } catch { /* no audio on this device */ }
}
/** One sine tone gliding from f0 to f1, fading over d seconds. */
export function tone(ac: AudioContext, t0: number, f0: number, f1: number, gain: number, d: number, glide = d) {
  const o = ac.createOscillator(), v = ac.createGain();
  o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + glide);
  v.gain.setValueAtTime(0.0001, t0); v.gain.exponentialRampToValueAtTime(gain, t0 + 0.006); v.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(v).connect(ac.destination); o.start(t0); o.stop(t0 + d + 0.05);
}

// ------------------------------------------------------------------ the canvas player
export type G = CanvasRenderingContext2D;
export interface Scene {
  /** the size the scene is drawn in; the page scales it */
  w: number; h: number;
  step(dt: number): void;
  draw(g: G, time: number): void;
  /** something is happening that must finish, even when scrolled out of view */
  busy(): boolean;
  /** gentle movement while nothing is happening (never with reduced motion) */
  idle?: boolean;
}
const STEP = 1 / 30;
/**
 * Plays a scene: smoothly while it is on screen, and not at all while it is still. With "reduce motion" on, the
 * same events are shown as a slow series of still pictures (one every 0.7 s) and nothing moves on its own.
 */
export function play(canvas: HTMLCanvasElement, s: Scene) {
  const g = canvas.getContext('2d');
  if (!g) return { kick() { while (s.busy()) s.step(STEP); } }; // no canvas: the practice still completes, in words
  let seen = false, raf = 0, timer = 0, last = 0, time = 0;
  const fit = () => {
    const k = Math.min(2, devicePixelRatio || 1) * ((canvas.clientWidth || s.w) / s.w);
    const w = Math.round(s.w * k), h = Math.round(s.h * k);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    g.setTransform(w / s.w, 0, 0, h / s.h, 0, 0);
  };
  const paint = () => { fit(); g.lineCap = g.lineJoin = 'round'; s.draw(g, time); };
  const run = (dt: number) => { for (time += dt; dt > 0; dt -= STEP) s.step(Math.min(dt, STEP)); };
  const live = () => s.busy() || (seen && !!s.idle && !reduced());
  const frame = (now: number) => {
    raf = 0;
    run(Math.min(0.25, (now - last) / 1000)); last = now;
    paint();
    if (live()) next();
  };
  const next = () => {
    if (reduced()) { if (!timer) timer = window.setTimeout(() => { timer = 0; run(0.7); paint(); if (live()) next(); }, 700); }
    else if (!raf) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf) last = performance.now(); paint(); if (live()) next(); };
  if ('IntersectionObserver' in window) new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; if (seen) kick(); }, { rootMargin: '80px' }).observe(canvas);
  else seen = true;
  addEventListener('resize', () => { if (seen) kick(); });
  motion.addEventListener?.('change', kick);
  paint();
  return { /** redraw, and start playing if something is happening */ kick };
}
/** Pointer position in the scene's own units. */
export function at(canvas: HTMLCanvasElement, e: MouseEvent, s: Scene): [number, number] {
  const r = canvas.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * s.w, ((e.clientY - r.top) / r.height) * s.h];
}

// ------------------------------------------------------------------ drawing helpers
export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (v: number) => { v = clamp(v); return v * v * (3 - 2 * v); };
export function oval(g: G, x: number, y: number, rx: number, ry = rx, fill?: string | CanvasGradient, rot = 0) {
  g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU);
  if (fill) { g.fillStyle = fill; g.fill(); }
}
export function rect(g: G, x: number, y: number, w: number, h: number, fill: string | CanvasGradient) { g.fillStyle = fill; g.fillRect(x, y, w, h); }
export function line(g: G, pts: number[], stroke: string, width: number) {
  g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.strokeStyle = stroke; g.lineWidth = width; g.stroke();
}
export function shape(g: G, path: string, fill: string) { g.fillStyle = fill; g.fill(new Path2D(path)); }
export function glow(g: G, x: number, y: number, r: number, rgb: string, a: number) {
  const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`);
  oval(g, x, y, r, r, q);
}
/** Steam rising from a point: soft wisps, strength 0..1. */
export function steam(g: G, x: number, y: number, time: number, strength: number) {
  for (let i = 0; i < 6; i++) {
    const f = (time * 0.28 + i / 6) % 1;
    oval(g, x + Math.sin(time * 1.1 + i * 2) * 7 * f + (i % 3 - 1) * 5, y - f * 62, 5 + f * 11, 7 + f * 12, `rgba(255,255,255,${0.34 * strength * Math.sin(f * Math.PI)})`);
  }
}

/** What every scene needs from its box on the page. */
export function parts(box: HTMLElement) {
  const q = <T extends Element = HTMLElement>(sel: string) => box.querySelector<T>(sel)!;
  const out = q('.result');
  return {
    canvas: q<HTMLCanvasElement>('canvas'), q, out,
    /** show words under the picture and read them out */
    tell(msg: string, more = '') { out.textContent = msg; out.hidden = false; say('', more ? msg + ' ' + more : msg); },
    /** the practice is complete: words, and the passport seal it earns */
    finish(seal: string, msg: string) { out.textContent = msg; out.hidden = false; if (!stamp('do:' + seal, msg)) say('', msg); },
  };
}
