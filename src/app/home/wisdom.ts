import { lang, t } from '../../engine/i18n';
import { WISDOM_WORDS } from '../../temples/the034/home/wisdom';
import { wisdomArt } from './art';
import { store } from './clock';
import { addMonth, dayText, loadContent, monthCells, weekdays } from './content';
import type { Feature, HomeHost } from './host';
import { register } from './words';

// Task 4 · 一日一禅, and Task 15 · today's kindness on the same page. Every visitor starts with Day 1 on the day they first
// open it; after Day 365 the calendar goes round again. Nothing is locked for missing a day: all days reached so far,
// opened or not, stay in Past Wisdom.

register(WISDOM_WORDS);
const KEY = 't034.wisdom', YEAR = 365;
export interface WisdomEntry { day: number; art: string; med: number; t: string; w: string; x: string; q: string; k: string; zt?: string; zw?: string }
interface Rec { start: string; fav: number[] }
const wrapDay = (nth: number) => ((nth - 1) % YEAR) + 1;

export function wisdom(h: HomeHost): Feature & { favourites: () => number[]; reached: () => number } {
  const read = (): Rec => { const r = store.get<Rec>(KEY, { start: '', fav: [] }); return { start: /^\d{4}-\d\d-\d\d$/.test(r.start) ? r.start : '', fav: Array.isArray(r.fav) ? r.fav.filter((d) => Number.isInteger(d) && d >= 1 && d <= YEAR) : [] }; };
  const write = (r: Rec) => { const ok = store.set(KEY, r); if (!ok) h.toast(t('home.full'), 6000); return ok; };
  /** today's place in the visitor's own calendar, counted from 1 and never wrapped */
  const nth = () => {
    const r = read(), today = h.clock.day(); if (!r.start || r.start > today) { r.start = today; store.set(KEY, r); }
    return h.clock.between(r.start, today) + 1;
  };
  let ticket = 0, view: { tab: 'cal' | 'fav'; month: string; q: string } = { tab: 'cal', month: '', q: '' };
  const top = () => { h.$('modal-body').parentElement!.scrollTop = 0; };

  /** fetch the entries, showing a quiet waiting line, or an offer to try again when offline */
  const withEntries = async (run: (list: WisdomEntry[]) => void, again: () => void) => {
    const mine = ++ticket; let waiting = false;
    const timer = setTimeout(() => { waiting = true; h.modal(`<div class="wis" id="wis-wait"><h2>一日一禅</h2><p class="muted" role="status">${h.esc(t('content.loading'))}</p></div>`); }, 250);
    const list = await loadContent<WisdomEntry>('wisdom'); clearTimeout(timer);
    // the visitor closed the page or opened something else while it was loading
    if (mine !== ticket || (waiting && (!document.getElementById('wis-wait') || h.$('modal').hidden))) return;
    if (list) return run(list);
    h.modal(`<div class="wis"><h2>一日一禅</h2><p>${h.esc(t('content.offline'))}</p><button class="primary" id="wis-retry">${h.esc(t('content.retry'))}</button></div>`);
    h.$('wis-retry').onclick = again;
  };

  const show = (n?: number) => withEntries((list) => {
    const today = nth(), at = Math.min(Math.max(1, n ?? today), today), e = list.find((x) => x.day === wrapDay(at)) ?? list[0], isToday = at === today;
    const esc = h.esc, zh = lang().startsWith('zh'), saved = () => read().fav.includes(e.day), date = h.clock.add(read().start, at - 1);
    h.modal(`<article class="wis" data-day="${e.day}" data-nth="${at}">
      <h2 class="wis-h"><span lang="zh">一日一禅</span>${zh ? '' : `<small>${esc(t('wis.title'))}</small>`}</h2>
      <p class="wis-date muted small">${esc(t('wis.day', { n: at }))} · ${esc(dayText(date))}</p>
      <div class="wis-art">${wisdomArt(e.art, e.day)}</div>
      <p class="wis-theme">${esc(e.t)}</p>
      ${e.zw ? `<p class="wis-zh" lang="zh-Hans">${esc(e.zw)}</p>` : ''}<p class="wis-line">${esc(e.w)}</p>
      <p class="wis-x">${esc(e.x)}</p>
      <div class="wis-q"><h3>${esc(t('wis.question'))}</h3><p>${esc(e.q)}</p></div>
      <div class="row gap wrap wis-btns"><button class="ghost" id="wis-save" aria-pressed="${saved()}"></button><button class="primary" id="wis-reflect">${esc(t('wis.reflect'))}</button><button class="ghost" id="wis-med">${esc(t('wis.meditate', { n: e.med }))}</button></div>
      <section class="wis-kind"><h3>${esc(t('wis.kindness'))}</h3><p>${esc(e.k)}</p><button class="ghost" id="wis-kind">${esc(t('wis.kindReflect'))}</button><p class="tiny muted">${esc(t('wis.kindNote'))}</p></section>
      ${today === 1 ? `<p class="small muted">${esc(t('wis.first'))}</p>` : ''}
      <div class="row gap wrap wis-btns">${isToday ? '' : `<button class="ghost" id="wis-today">${esc(t('wis.today'))}</button>`}<button class="ghost" id="wis-past">${esc(t('wis.past'))}</button></div>
      <p class="tiny muted">${esc(t('content.review'))}</p></article>`);
    top();
    const mark = () => { const b = h.$('wis-save'), on = saved(); b.setAttribute('aria-pressed', String(on)); b.textContent = (on ? '♥ ' : '♡ ') + t(on ? 'wis.saved' : 'wis.save'); b.classList.toggle('on', on); }; mark();
    h.$('wis-save').onclick = () => { const r = read(); r.fav = r.fav.includes(e.day) ? r.fav.filter((d) => d !== e.day) : [e.day, ...r.fav]; write(r); mark(); };
    h.$('wis-reflect').onclick = () => h.journal({ title: e.q, text: e.q + '\n\n' });
    h.$('wis-kind').onclick = () => h.journal({ title: t('wis.kindness'), text: `${t('wis.kindness')}: ${e.k}\n\n` });
    h.$('wis-med').onclick = () => { h.closeModal(); h.meditate(e.med); };
    h.$('wis-past').onclick = () => { view.month = date.slice(0, 7); past(); };
    const back = document.getElementById('wis-today'); if (back) back.onclick = () => show();
  }, () => show(n));

  const past = () => withEntries((list) => {
    const esc = h.esc, today = nth(), rec = read(), first = rec.start.slice(0, 7), last = h.clock.day().slice(0, 7), by = new Map(list.map((e) => [e.day, e]));
    /** the latest time the calendar reached an entry: what a search result or a favourite opens */
    const latest = (day: number) => { const n = today - ((((today - day) % YEAR) + YEAR) % YEAR); return n >= 1 ? n : 0; };
    if (!view.month || view.month > last) view.month = last; if (view.month < first) view.month = first;
    h.modal(`<div class="wis-past"><h2>${esc(t('wis.past'))}</h2>
      <input type="search" id="wis-find" placeholder="${esc(t('wis.search'))}" aria-label="${esc(t('wis.search'))}" value="${esc(view.q)}" autocomplete="off">
      <div class="tabs"><button data-tab="cal">${esc(t('wis.calendar'))}</button><button data-tab="fav">${esc(t('wis.favourites', { n: rec.fav.length }))}</button></div>
      <div id="wis-list"></div><div class="row gap wrap"><button class="ghost" id="wis-today">${esc(t('wis.today'))}</button></div></div>`);
    top();
    const row = (e: WisdomEntry) => { const n = latest(e.day); return `<button class="wis-row" data-n="${n}"><span class="wis-thumb">${wisdomArt(e.art, e.day)}</span><span><b>${esc(e.t)}</b><small class="muted">${esc(t('wis.day', { n }))}</small><span class="small">${esc(e.w)}</span></span></button>`; };
    const draw = () => {
      const box = h.$('wis-list'), q = view.q.trim().toLocaleLowerCase(); h.$('modal-body').querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((b) => { b.classList.toggle('on', !q && b.dataset.tab === view.tab); b.setAttribute('aria-pressed', String(!q && b.dataset.tab === view.tab)); });
      if (q) {
        const hit = list.filter((e) => latest(e.day) && [e.t, e.w, e.x, e.q, e.k, e.zt, e.zw].some((s) => s?.toLocaleLowerCase().includes(q)));
        box.innerHTML = hit.length ? `<div class="wis-rows">${hit.slice(0, 40).map(row).join('')}</div>` : `<p class="muted">${esc(t('wis.none'))}</p>`;
      } else if (view.tab === 'fav') {
        const f = rec.fav.map((d) => by.get(d)).filter((e): e is WisdomEntry => !!e && latest(e.day) > 0); box.innerHTML = f.length ? `<div class="wis-rows">${f.map(row).join('')}</div>` : `<p class="muted">${esc(t('wis.noFav'))}</p>`;
      } else {
        const now = h.clock.day();
        box.innerHTML = `<div class="cal-head"><button class="icon-btn" id="cal-prev" aria-label="${esc(t('wis.prev'))}" ${view.month <= first ? 'disabled' : ''}>‹</button><b aria-live="polite">${esc(dayText(view.month + '-01', { year: 'numeric', month: 'long' }))}</b><button class="icon-btn" id="cal-next" aria-label="${esc(t('wis.next'))}" ${view.month >= last ? 'disabled' : ''}>›</button></div>
          <div class="cal">${weekdays().map((d) => `<i>${esc(d)}</i>`).join('')}${monthCells(view.month).map((d) => {
            if (!d) return '<span></span>'; const n = h.clock.between(rec.start, d) + 1, num = Number(d.slice(8)); if (n < 1 || d > now) return `<span class="cal-off">${num}</span>`;
            const e = by.get(wrapDay(n))!; return `<button data-n="${n}" class="${d === now ? 'now ' : ''}${rec.fav.includes(e.day) ? 'fav' : ''}" title="${esc(e.t)}" aria-label="${esc(`${dayText(d)}: ${e.t}`)}">${num}</button>`;
          }).join('')}</div>`;
        const go = (k: number) => { view.month = addMonth(view.month, k); draw(); }; h.$('cal-prev').onclick = () => go(-1); h.$('cal-next').onclick = () => go(1);
      }
      box.querySelectorAll<HTMLButtonElement>('[data-n]').forEach((b) => (b.onclick = () => show(Number(b.dataset.n))));
    };
    draw();
    h.$<HTMLInputElement>('wis-find').oninput = (ev) => { view.q = (ev.target as HTMLInputElement).value; draw(); };
    h.$('modal-body').querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((b) => (b.onclick = () => { view.tab = b.dataset.tab as 'cal' | 'fav'; view.q = ''; h.$<HTMLInputElement>('wis-find').value = ''; draw(); }));
    h.$('wis-today').onclick = () => show();
  }, past);

  return {
    id: 'wisdom',
    open: () => { void show(); },
    more: () => [['today', '🪷', t('wis.title')], ['kindness', '🤲', t('wis.kindness')]],
    act: (k) => {
      if (k === 'today') void show(); if (k === 'past') void past();
      if (k === 'kindness') void show().then(() => document.querySelector('.wis-kind')?.scrollIntoView({ block: 'center' }));
    },
    favourites: () => read().fav,
    reached: () => (read().start ? nth() : 0),
    info: () => { const r = read(); return { ...r, nth: r.start ? nth() : 0, day: r.start ? wrapDay(nth()) : 0 }; },
  };
}
