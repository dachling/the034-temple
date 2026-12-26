import { t } from '../../engine/i18n';
import { PILGRIM_WORDS } from '../../temples/the034/home/pilgrim';
import { pilgrimArt } from './art';
import { store } from './clock';
import { loadContent } from './content';
import type { Feature, HomeHost } from './host';
import { register } from './words';

// Task 13 · 善财童子五十三参, at the existing Sudhana shrine. Every chapter is open from the start. A chapter is marked as
// read when the visitor reaches its question; the place in the text is kept, so Continue returns to it.

register(PILGRIM_WORDS);
const KEY = 't034.pilgrim';
export interface Chapter { n: number; id: string; sanskrit: string; zhName: string; ref: string; sources: string[]; scene: string; figure: string; tint: string; name: string; place: string; story: string; gate: string; explain: string; q: string }
/** at: the chapter last opened; pos: how far down its page, 0 to 1 */
interface Rec { read: number[]; at: number; pos: number }

export function pilgrim(h: HomeHost): Feature {
  const read = (): Rec => { const r = store.get<Rec>(KEY, { read: [], at: 0, pos: 0 }); return { read: Array.isArray(r.read) ? r.read.filter((n) => Number.isInteger(n)) : [], at: Number.isInteger(r.at) ? r.at : 0, pos: Number.isFinite(r.pos) ? Math.min(1, Math.max(0, r.pos)) : 0 }; };
  let ticket = 0, stop = () => {};
  const card = () => h.$('modal-body').parentElement!;

  const withChapters = async (run: (list: Chapter[]) => void, again: () => void) => {
    stop(); const mine = ++ticket; let waiting = false;
    const timer = setTimeout(() => { waiting = true; h.modal(`<div id="pil-wait"><h2>${h.esc(t('pil.title'))}</h2><p class="muted" role="status">${h.esc(t('content.loading'))}</p></div>`); }, 250);
    const list = await loadContent<Chapter>('pilgrim'); clearTimeout(timer);
    if (mine !== ticket || (waiting && (!document.getElementById('pil-wait') || h.$('modal').hidden))) return;
    if (list) return run(list);
    h.modal(`<div><h2>${h.esc(t('pil.title'))}</h2><p>${h.esc(t('content.offline'))}</p><button class="primary" id="pil-retry">${h.esc(t('content.retry'))}</button></div>`); h.$('pil-retry').onclick = again;
  };
  const markRead = (n: number) => { const r = read(); if (!r.read.includes(n)) { r.read.push(n); if (!store.set(KEY, r)) h.toast(t('home.full'), 6000); } h.did('story', 'pilgrim:' + n); };

  const list = () => withChapters((all) => {
    const r = read(), esc = h.esc, has = (n: number) => r.read.includes(n), next = r.at && !has(r.at) ? r.at : (all.find((c) => c.n > r.at && !has(c.n)) ?? all.find((c) => !has(c.n)))?.n ?? 0, cont = r.at ? next : 0;
    h.modal(`<div class="pil-list"><h2>${esc(t('pil.title'))}</h2><p class="small">${esc(t('pil.intro'))}</p><p class="tiny muted" id="pil-honest">${esc(t('pil.honest'))}</p>
      <div class="passport-count">${esc(t('pil.count', { n: all.filter((c) => has(c.n)).length, total: all.length }))}<div class="bar"><i style="width:${Math.round((all.filter((c) => has(c.n)).length / all.length) * 100)}%"></i></div></div>
      ${next ? `<button class="primary" id="pil-go">${esc(cont ? `${t('pil.continue')} · ${t('pil.chapter', { n: next })}` : t('pil.begin'))}</button>` : ''}
      <ol class="pil-ch">${all.map((c) => `<li><button data-n="${c.n}" class="${has(c.n) ? 'read' : ''}${c.n === cont ? ' cont' : ''}"><small>${esc(t('pil.chapter', { n: c.n }))}</small><b>${esc(c.name)}</b><em>${has(c.n) ? `<span aria-hidden="true">✓</span><span class="sr-only">${esc(t('pil.read'))}</span>` : c.n === cont ? esc(t('pil.continue')) : ''}</em></button></li>`).join('')}</ol></div>`);
    card().scrollTop = 0;
    const go = document.getElementById('pil-go'); if (go) go.onclick = () => chapter(next);
    h.$('modal-body').querySelectorAll<HTMLButtonElement>('[data-n]').forEach((b) => (b.onclick = () => chapter(Number(b.dataset.n))));
  }, list);

  const chapter = (n: number) => withChapters((all) => {
    const i = Math.max(0, all.findIndex((c) => c.n === n)), c = all[i], prev = all[i - 1], next = all[i + 1], esc = h.esc, r = read(), pos = r.at === c.n ? r.pos : 0;
    const zh = c.zhName && c.zhName !== c.name;
    h.modal(`<article class="pil" data-n="${c.n}"><p class="muted small pil-no">${esc(t('pil.title'))} · ${esc(t('pil.chapter', { n: c.n }))}</p><h2>${esc(c.name)}</h2>
      <p class="muted small">${zh ? `<span lang="zh-Hant">${esc(c.zhName)}</span> · ` : ''}<span lang="sa-Latn">${esc(c.sanskrit)}</span><br>📍 ${esc(c.place)}</p>
      <div class="wis-art">${pilgrimArt(c)}</div>
      ${c.story.split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join('')}
      <h3>${esc(t('pil.gate'))}</h3><p>${esc(c.gate)}</p><h3>${esc(t('pil.explain'))}</h3><p>${esc(c.explain)}</p>
      <div class="wis-q" id="pil-q"><h3>${esc(t('pil.question'))}</h3><p>${esc(c.q)}</p><button class="ghost" id="pil-reflect">${esc(t('pil.reflect'))}</button></div>
      <details class="small"><summary>${esc(t('pil.sources'))}</summary><p>${esc(c.ref)}</p><ul>${c.sources.filter((s) => /^https:\/\//.test(s)).map((s) => `<li><a href="${esc(s)}" target="_blank" rel="noopener noreferrer">${esc(s.replace(/^https:\/\//, ''))}</a></li>`).join('')}</ul><p class="muted">${esc(t('pil.sourceNote'))}</p></details>
      <div class="row gap wrap pil-nav">${prev ? `<button class="ghost" id="pil-prev">${esc(t('pil.prev'))}</button>` : ''}<button class="ghost" id="pil-all">${esc(t('pil.list'))}</button><button class="primary" id="pil-next">${esc(t(next ? 'pil.next' : 'pil.finish'))}</button></div></article>`);
    const box = card(), span = () => Math.max(1, box.scrollHeight - box.clientHeight); let done = false, timer = 0;
    const save = () => { if (document.querySelector('.pil')?.getAttribute('data-n') !== String(c.n) || h.$('modal').hidden) return; const x = read(); x.at = c.n; x.pos = Math.round(Math.min(1, box.scrollTop / span()) * 1000) / 1000; store.set(KEY, x); };
    const finish = () => { if (!done) { done = true; markRead(c.n); } };
    box.scrollTop = pos * span(); save();
    const seen = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) finish(); }, { root: box, threshold: 0.6 }); seen.observe(h.$('pil-q'));
    const onScroll = () => { clearTimeout(timer); timer = window.setTimeout(save, 200); }; box.addEventListener('scroll', onScroll, { passive: true });
    stop = () => { clearTimeout(timer); seen.disconnect(); box.removeEventListener('scroll', onScroll); stop = () => {}; };
    h.$('pil-reflect').onclick = () => { finish(); stop(); h.journal({ title: c.q, text: c.q + '\n\n' }); };
    h.$('pil-all').onclick = () => list();
    if (prev) h.$('pil-prev').onclick = () => chapter(prev.n);
    h.$('pil-next').onclick = () => { finish(); if (next) chapter(next.n); else { void list(); h.toast(t('pil.finished'), 8000); } };
  }, () => chapter(n));

  return {
    id: 'pilgrim',
    open: () => { void list(); },
    actions: (z) => (z?.id === 'sudhana' ? [['open', '👣', t('pil.title')]] : []),
    more: () => [['open', '👣', t('pil.title')]],
    act: (k) => { if (k === 'open') void list(); const m = /^chapter:(\d+)$/.exec(k); if (m) void chapter(Number(m[1])); },
    info: () => read(),
  };
}
