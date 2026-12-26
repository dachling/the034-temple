// EN-07: the no-3D tour's small script. The pages are complete without it (every place, story and
// scripture is in the HTML); this adds the practices: candle, incense, bell, fortune sticks, a timed
// meditation with a bell, offerings on the shared board (the same API, moderation and rate limits as
// the 3D temple) and passport seals kept in the same localStorage record as the 3D temple.

interface Lot { n: number; grade: number; poem: string; meaning: string }
import { BreathGuide, breathWord } from '../engine/breath';

interface Data { lang: string; temple: string; sealKeys: string[]; labels: Record<string, string>; s: Record<string, string>; lots: Lot[] }
interface Item { id: string; kind: string; text: string; name: string; createdAt: number; author: string }

const D: Data = JSON.parse(document.getElementById('tour-data')!.textContent!);
const t = (k: string, v: Record<string, string | number> = {}) => (D.s[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => String(v[n] ?? ''));
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)] as T[];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get<T>(k: string, d: T): T { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage disabled */ } },
};

// ------------------------------------------------------------------ status line (read out politely)
const statusEl = document.getElementById('tour-status')!;
let statusTimer = 0;
function say(msg: string) {
  statusEl.textContent = ''; // re-announce the same text
  requestAnimationFrame(() => { statusEl.textContent = msg; statusEl.classList.add('on'); });
  clearTimeout(statusTimer); statusTimer = window.setTimeout(() => statusEl.classList.remove('on'), 5000);
}

// ------------------------------------------------------------------ passport (same record as the 3D temple: t034.passport)
const PASSPORT_KEY = 't034.passport';
type Passport = { seals: Record<string, number>; verses: number[] } & Record<string, unknown>;
function passport(): Passport { const p = store.get<Partial<Passport>>(PASSPORT_KEY, {}); return { ...p, seals: p.seals ?? {}, verses: Array.isArray(p.verses) ? p.verses : [] }; }
const sealCount = (p = passport()) => D.sealKeys.filter((k) => p.seals[k]).length;
function showCount() {
  document.getElementById('pp-count')!.textContent = t('passport.count', { n: sealCount(), total: D.sealKeys.length });
  const p = passport();
  for (const a of $$('article.place')) a.querySelector<HTMLElement>('.sealed')!.hidden = !p.seals['zone:' + a.dataset.zone];
}
function stamp(key: string) {
  const p = passport();
  if (!D.sealKeys.includes(key) || p.seals[key]) return false;
  p.seals[key] = Date.now(); store.set(PASSPORT_KEY, p);
  const n = sealCount(p);
  say('🔴 ' + t('passport.new', { name: D.labels[key] ?? key, n, total: D.sealKeys.length }) + (n === D.sealKeys.length ? ' ' + t('passport.complete') : ''));
  showCount();
  return true;
}
// another tab (the 3D temple) may add seals: keep the count honest
addEventListener('storage', (e) => { if (e.key === PASSPORT_KEY) showCount(); });

// a place's seal is earned by staying on it for a moment (scrolling past does not count). The heading is
// watched, not the whole article: on a phone an article can be several screens tall and never 35% visible.
const dwell = new Map<Element, number>();
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const zone = (e.target.closest('article.place') as HTMLElement).dataset.zone;
      if (e.isIntersecting) { if (!dwell.has(e.target)) dwell.set(e.target, window.setTimeout(() => stamp('zone:' + zone), 1500)); }
      else { clearTimeout(dwell.get(e.target)); dwell.delete(e.target); }
    }
  }, { threshold: 1 });
  $$('article.place h2').forEach((h) => io.observe(h));
}

// ------------------------------------------------------------------ sound: a small synthesised temple bell
let ac: AudioContext | undefined;
function bell(strength = 1) {
  try {
    ac ??= new AudioContext();
    if (ac.state === 'suspended') void ac.resume();
    const t0 = ac.currentTime;
    for (const [f, g, d] of [[196, 0.45, 7], [392 * 1.18, 0.2, 5], [588 * 1.02, 0.12, 3.5], [784 * 1.47, 0.06, 2]]) {
      const o = ac.createOscillator(), v = ac.createGain();
      o.type = 'sine'; o.frequency.value = f;
      v.gain.setValueAtTime(0.0001, t0); v.gain.exponentialRampToValueAtTime(g * strength, t0 + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(v).connect(ac.destination); o.start(t0); o.stop(t0 + d + 0.1);
    }
  } catch { /* no audio on this device: the text still says what happened */ }
}

// ------------------------------------------------------------------ simple practices
function result(btn: HTMLElement) { return btn.closest('.practice')!.querySelector<HTMLElement>('.result')!; }
function done(btn: HTMLElement, seal: string, msg?: string) {
  const r = result(btn); r.textContent = msg ?? r.dataset.msg ?? ''; r.hidden = false;
  if (!stamp('do:' + seal)) say(r.textContent);
}

function drawFortune(btn: HTMLButtonElement) {
  const box = result(btn);
  btn.disabled = true; box.hidden = false; box.textContent = t('fortune.shake');
  box.classList.toggle('shaking', !reduced);
  window.setTimeout(() => {
    const lot = D.lots[Math.floor(Math.random() * D.lots.length)];
    const lines = lot.poem.split(/(?<=[，。])/).filter(Boolean);
    box.classList.remove('shaking');
    box.innerHTML = '';
    const h = document.createElement('p'); h.className = 'stick'; h.textContent = `${t('fortune.lot', { n: lot.n })} · ${t('fortune.grade' + lot.grade)}`;
    const poem = document.createElement('p'); poem.className = 'poem'; poem.lang = D.lang === 'zh-Hant' ? 'zh-Hant' : 'zh-Hans';
    lines.forEach((l, i) => { if (i) poem.appendChild(document.createElement('br')); poem.appendChild(document.createTextNode(l)); });
    const m = document.createElement('p'); m.textContent = lot.meaning;
    const note = document.createElement('p'); note.className = 'muted small'; note.textContent = t('fortune.note');
    const keep = document.createElement('button'); keep.type = 'button'; keep.className = 'btn ghost'; keep.textContent = t('fortune.keep');
    keep.onclick = () => { const p = passport(); if (!p.verses.includes(lot.n)) { p.verses.push(lot.n); store.set(PASSPORT_KEY, p); } keep.disabled = true; say(t('fortune.kept')); };
    box.dataset.lot = String(lot.n);
    box.append(h, poem, m, note, keep);
    btn.disabled = false; btn.focus();
    if (!stamp('do:fortune')) say(h.textContent!);
  }, reduced ? 300 : 1400);
}

// the spoken breathing guide, shared with the 3D temple (src/engine/breath.ts), with the same on/off choice and loudness
const P3D = 't034.prefs';
const prefs3d = (): { breathVoice?: boolean; audio?: { master: number; muted: boolean; ch: Record<string, number> } } => { try { return JSON.parse(localStorage.getItem(P3D) ?? '{}'); } catch { return {}; } };
let breathCtx: AudioContext | undefined;
const guide = new BreathGuide(prefs3d().breathVoice !== false, () => { const a = prefs3d().audio; return { ctx: breathCtx, out: breathCtx?.destination, volume: a?.muted ? 0 : (a?.master ?? 0.8) * 0.8 }; });
for (const box of document.querySelectorAll<HTMLElement>('.practice.meditate')) {
  const l = document.createElement('label'), c = document.createElement('input'), p = document.createElement('p'); l.className = 'small'; l.style.cssText = 'display:flex;align-items:center;gap:8px;min-height:44px'; p.className = 'small'; p.textContent = breathWord('pattern', D.lang);
  c.type = 'checkbox'; c.checked = guide.on; c.dataset.breathVoice = ''; l.append(c, '🔊 ' + breathWord('voice', D.lang)); box.querySelector('.row')!.before(p, l);
  c.onchange = () => { guide.toggle(c.checked); try { localStorage.setItem(P3D, JSON.stringify({ ...prefs3d(), breathVoice: c.checked })); } catch { /* private window */ } };
}
// one meditation at a time
let med: { end: number; timer: number; box: HTMLElement } | undefined;
function fmt(s: number) { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
function stopMeditation(complete: boolean) {
  if (!med) return;
  const { box, timer } = med; clearInterval(timer); med = undefined; guide.end(complete);
  box.querySelector<HTMLElement>('[data-do="meditate"]')!.hidden = false;
  const stop = box.querySelector<HTMLElement>('[data-do="medstop"]')!; stop.hidden = true;
  box.querySelector<HTMLElement>('.timer')!.hidden = true;
  if (complete) { bell(0.8); done(box.querySelector<HTMLElement>('[data-do="meditate"]')!, 'meditate'); }
  box.querySelector<HTMLElement>('[data-do="meditate"]')!.focus();
}
function startMeditation(btn: HTMLElement) {
  stopMeditation(false);
  const box = btn.closest<HTMLElement>('.practice')!;
  const min = Number(box.querySelector<HTMLSelectElement>('[data-med-min]')!.value) || 3;
  // tests may shorten the sit with ?medSeconds=n
  const secs = Number(new URLSearchParams(location.search).get('medSeconds')) || min * 60;
  const timerEl = box.querySelector<HTMLElement>('.timer')!;
  bell(0.8);
  result(btn).hidden = true;
  btn.hidden = true;
  const stop = box.querySelector<HTMLElement>('[data-do="medstop"]')!; stop.hidden = false; stop.focus();
  try { breathCtx ??= new AudioContext(); void breathCtx.resume(); } catch { /* the voice alone */ }
  guide.begin(D.lang); if (guide.on && !guide.canSpeak) say(breathWord('noVoice', D.lang));
  const end = Date.now() + secs * 1000;
  const tick = () => { const left = (end - Date.now()) / 1000; timerEl.textContent = `${breathWord(guide.tick(secs - left, 0, left), D.lang)} · ${t('tour.left', { time: fmt(left) })}`; if (left <= 0) stopMeditation(true); };
  timerEl.hidden = false;
  med = { end, timer: window.setInterval(tick, 250), box };
  tick();
  say(t('tour.left', { time: fmt(secs) }));
}

document.addEventListener('click', (e) => {
  const btn = (e.target as Element).closest<HTMLButtonElement>('button[data-do]');
  if (!btn) return;
  switch (btn.dataset.do) {
    case 'candle': return done(btn, 'candle');
    case 'incense': return done(btn, 'incense');
    case 'bell': bell(); return done(btn, 'bell');
    case 'fortune': return drawFortune(btn);
    case 'meditate': return startMeditation(btn);
    case 'medstop': return stopMeditation(false);
  }
});

// legends and scriptures are <details>: opening one is reading it
for (const d of $$<HTMLDetailsElement>('details[data-seal]')) d.addEventListener('toggle', () => { if (d.open) stamp('do:' + d.dataset.seal); });

// choosing a language here also chooses it for the 3D temple
for (const a of $$<HTMLAnchorElement>('.langs a[hreflang]')) a.addEventListener('click', () => store.set('t034.lang', a.hreflang));

// ------------------------------------------------------------------ offerings board (shared with the 3D temple)
function ownerToken() {
  let tok = localStorage.getItem('t034.owner');
  if (!tok) {
    tok = crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
    try { localStorage.setItem('t034.owner', tok); } catch { /* storage disabled */ }
  }
  return tok;
}
const blocked = () => store.get<string[]>('t034.blocked', []);
const savedName = () => store.get<{ name?: string }>('t034.prefs', {}).name ?? '';
const COLORS = [0xffb347, 0xff7a6b, 0xffd56b, 0xf6a5c0, 0x9fd8a8];

function renderItems(list: HTMLUListElement, items: Item[]) {
  // the server lists oldest first: show the newest 12, so a visitor's own offering appears at the top
  const shown = items.filter((i) => !blocked().includes(i.author)).sort((a, b) => b.createdAt - a.createdAt).slice(0, 12);
  list.innerHTML = '';
  if (!shown.length) { const li = document.createElement('li'); li.className = 'muted small'; li.textContent = t('board.empty'); list.appendChild(li); return; }
  for (const i of shown) {
    const li = document.createElement('li'); li.dataset.id = i.id;
    const q = document.createElement('p'); q.textContent = i.text;
    const meta = document.createElement('p'); meta.className = 'muted small';
    meta.textContent = `${i.name || t('visitors.human')} · ${new Date(i.createdAt).toLocaleDateString(D.lang)} `;
    const rep = document.createElement('button'); rep.type = 'button'; rep.className = 'link'; rep.textContent = t('mod.report');
    rep.onclick = async () => {
      rep.disabled = true;
      try { await fetch(`/api/community/${encodeURIComponent(i.id)}/report`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); say(t('mod.reported')); }
      catch { rep.disabled = false; }
    };
    meta.appendChild(rep); li.append(q, meta); list.appendChild(li);
  }
}
async function loadItems(form: HTMLFormElement) {
  const kind = (form.elements.namedItem('kind') as HTMLInputElement).value;
  const list = form.querySelector<HTMLUListElement>('.items')!;
  try {
    const r = await fetch(`/api/community?temple=${D.temple}&kind=${kind}`, { headers: { 'x-owner': ownerToken() } });
    renderItems(list, r.ok ? await r.json() : []);
  } catch { renderItems(list, []); }
}

for (const form of $$<HTMLFormElement>('form.offer')) {
  const nameEl = form.elements.namedItem('name') as HTMLInputElement;
  nameEl.value = savedName();
  const kindSel = form.querySelector<HTMLSelectElement>('select[name="kind"]');
  kindSel?.addEventListener('change', () => {
    form.querySelector<HTMLElement>('[data-write]')!.textContent = kindSel.selectedOptions[0].dataset.write ?? '';
    const det = form.querySelector<HTMLDetailsElement>('details.recent')!; if (det.open) void loadItems(form);
  });
  form.querySelector<HTMLDetailsElement>('details.recent')!.addEventListener('toggle', (e) => { if ((e.target as HTMLDetailsElement).open) void loadItems(form); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const out = form.querySelector<HTMLElement>('.result')!;
    const kind = (form.elements.namedItem('kind') as HTMLInputElement).value;
    const textEl = form.elements.namedItem('text') as HTMLTextAreaElement;
    const text = textEl.value.trim();
    if (!text && kind !== 'lotus') { out.textContent = t('write.empty'); textEl.focus(); return; }
    const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]')!; btn.disabled = true;
    try {
      const r = await fetch('/api/community', {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-owner': ownerToken() },
        body: JSON.stringify({ temple: D.temple, kind, text, name: nameEl.value.trim().slice(0, 24), color: COLORS[Math.floor(Math.random() * COLORS.length)] }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? String(r.status));
      out.textContent = t('write.done'); textEl.value = '';
      form.dataset.posted = j.id;
      const det = form.querySelector<HTMLDetailsElement>('details.recent')!;
      if (det.open) void loadItems(form); else det.open = true;
    } catch (err) {
      out.textContent = t('write.error', { msg: (err as Error).message });
    } finally { btn.disabled = false; }
  });
}

showCount();
// expose a little state for the automated tests
(window as unknown as { __tour: unknown }).__tour = { stamp, passport, count: sealCount, total: D.sealKeys.length };
