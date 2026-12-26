import { L, lang, t } from '../../engine/i18n';
import { THE034 } from '../../temples/the034/config';
import { JOURNEY_WORDS } from '../../temples/the034/home/journey';
import { Journal } from '../community';
import { keepsakeArt, wisdomArt } from './art';
import { store } from './clock';
import { addMonth, dayText, loadContent, monthCells, saveFile, weekdays } from './content';
import type { Feature, HomeHost, VisitEvent } from './host';
import type { WisdomEntry } from './wisdom';
import { register } from './words';

// Task 5 · 我的灵山之旅, inside the existing passport. A day counts once, and only when the visitor did something meaningful;
// the number never falls and is never compared with anyone's. Keepsakes come at 7, 30, 90, 180 and 365 days in all.

register(JOURNEY_WORDS);
const KEY = 't034.journey', YEAR = 365;
export const MILESTONES = [7, 30, 90, 180, 365];
const EVENTS: VisitEvent[] = ['meditate', 'story', 'reflect', 'garden', 'place', 'companion', 'ceremony'];
/** days: what was done on each day · stories: ids, each counted once · given: the day each keepsake was received */
interface Rec { days: Record<string, VisitEvent[]>; stories: string[]; med: number; given: Record<string, string>; lantern: boolean }
interface Picture { id: string; cat: string; date: string; caption: string; src: string }

export function journey(h: HomeHost): Feature {
  const read = (): Rec => {
    const r = store.get<Partial<Rec>>(KEY, {}), days: Rec['days'] = {};
    for (const [d, e] of Object.entries(r.days ?? {})) if (/^\d{4}-\d\d-\d\d$/.test(d) && Array.isArray(e)) days[d] = e.filter((x) => EVENTS.includes(x));
    return { days, stories: Array.isArray(r.stories) ? r.stories : [], med: Number(r.med) || 0, given: r.given && typeof r.given === 'object' ? r.given : {}, lantern: r.lantern === true };
  };
  let warned = false, month = '', entered = false;
  const write = (r: Rec) => { if (!store.set(KEY, r) && !warned) { warned = true; h.toast(t('home.full'), 7000); } };
  const count = (r = read()) => Object.keys(r.days).length;
  const seed = () => [...h.name()].reduce((a, c) => (a * 31 + c.codePointAt(0)!) % 99991, 7);
  const esc = h.esc;

  /** the lantern waits here until the garden is there to receive it */
  const hang = () => { const r = read(); if (!r.given[30] || r.lantern) return; const g = h.feature('garden') as (Feature & { addKeepsake?: (k: string) => unknown }) | undefined; if (!g?.addKeepsake) return; try { if (g.addKeepsake('lantern') !== false) { r.lantern = true; write(r); } } catch (e) { console.error('garden lantern', e); } };

  const did = (e: VisitEvent, detail?: string) => {
    const r = read(), day = h.clock.day(), had = r.days[day]; let changed = false;
    if (!had) { r.days[day] = [e]; changed = true; } else if (!had.includes(e)) { had.push(e); changed = true; }
    if (e === 'meditate') { r.med++; changed = true; }
    if (e === 'story' && detail && !r.stories.includes(detail)) { r.stories.push(detail); changed = true; }
    const n = count(r), fresh = MILESTONES.filter((m) => n >= m && !r.given[m]); for (const m of fresh) { r.given[m] = day; changed = true; }
    if (changed) write(r); if (fresh.includes(30)) hang();
    const m = fresh.at(-1); if (m) h.card({ id: 'keepsake', icon: '🎁', title: t('jrn.k' + m), text: t('jrn.t' + m), buttons: [{ id: 'see', label: t('jrn.see'), primary: true, run: () => keepsake(m) }, { id: 'no', label: t('home.notNow') }] });
  };

  // ---- the journey block, shown in the passport and in its own panel
  const zones = () => { let z: string[] = []; try { z = Intl.supportedValuesOf('timeZone'); } catch { z = ['Asia/Kuala_Lumpur', 'Asia/Singapore', 'Asia/Shanghai', 'Asia/Hong_Kong', 'Asia/Taipei', 'Asia/Seoul', 'Asia/Tokyo', 'Australia/Sydney', 'Europe/London', 'America/New_York', 'America/Los_Angeles']; } return [...new Set([h.clock.tz(), ...z, 'UTC'])].sort(); };
  const html = (own: boolean) => {
    const r = read(), n = count(r), round = Math.floor(Math.max(0, n - 1) / YEAR), inYear = n - round * YEAR, s = h.seals();
    const stat = (k: string, v: string, id: string) => `<div><dt>${esc(t(k))}</dt><dd id="${id}">${esc(v)}</dd></div>`;
    return `<section class="jrn" id="jrn">${own ? `<h2>${esc(t('jrn.title'))}</h2>` : `<h3>${esc(t('jrn.title'))}</h3>`}
      <dl class="jrn-stats">${stat('jrn.days', String(n), 'jrn-days')}${stat('jrn.seals', `${s.n} / ${s.total}`, 'jrn-seals')}${stat('jrn.stories', String(r.stories.length), 'jrn-stories')}${stat('jrn.med', String(r.med), 'jrn-med')}</dl>
      <div class="passport-count"><b>${inYear} / ${YEAR}</b> ${esc(t('jrn.annual'))}${round ? ` · ${esc(t('jrn.round', { n: round + 1 }))}` : ''}<div class="bar" role="progressbar" aria-label="${esc(t('jrn.annual'))}" aria-valuemin="0" aria-valuemax="${YEAR}" aria-valuenow="${inYear}"><i style="width:${(inYear / YEAR) * 100}%"></i></div></div>
      <div class="row gap wrap"><button class="ghost" id="jrn-cal">${esc(t('jrn.calendar'))}</button><button class="ghost" id="jrn-gar">${esc(t('jrn.garden'))}</button><button class="ghost" id="jrn-pass">${esc(t('passport.title'))}</button></div>
      <h3>${esc(t('jrn.keepsakes'))}</h3><div class="jrn-keeps">${MILESTONES.map((m) => `<button class="jrn-keep${r.given[m] ? ' on' : ''}" data-keep="${m}" ${r.given[m] ? '' : 'disabled'}><span>${r.given[m] ? keepsakeArt(m, seed()) : '🪷'}</span><b>${esc(t('jrn.keepAt', { n: m }))}</b><small>${esc(t('jrn.k' + m))}</small></button>`).join('')}</div>
      <p><button class="ghost" id="jrn-book">📖 ${esc(t('jrn.book'))}</button></p>
      <details class="small"><summary>${esc(t('jrn.tz'))}: <span id="jrn-tz-now">${esc(h.clock.tz())}</span></summary><select id="jrn-tz" aria-label="${esc(t('jrn.tz'))}">${zones().map((z) => `<option ${z === h.clock.tz() ? 'selected' : ''}>${esc(z)}</option>`).join('')}</select><p class="muted tiny">${esc(t('jrn.tzNote'))}</p></details>
      <p class="muted tiny">${esc(t('jrn.how'))} ${esc(t('jrn.local'))}</p></section>`;
  };
  const wire = (root: HTMLElement, own: boolean) => {
    const on = (id: string, fn: () => void) => { const b = root.querySelector<HTMLButtonElement>('#' + id); if (b) b.onclick = fn; };
    on('jrn-cal', () => { month = ''; calendar(); }); on('jrn-gar', () => gardenDays()); on('jrn-book', () => book());
    on('jrn-pass', () => { if (own) h.passport(); else document.getElementById('passport-places')?.scrollIntoView({ block: 'start', behavior: h.reduced() ? 'auto' : 'smooth' }); });
    root.querySelectorAll<HTMLButtonElement>('[data-keep]').forEach((b) => (b.onclick = () => keepsake(Number(b.dataset.keep))));
    const z = root.querySelector<HTMLSelectElement>('#jrn-tz'); if (z) z.onchange = () => { if (h.clock.setTz(z.value)) root.querySelector('#jrn-tz-now')!.textContent = h.clock.tz(); };
  };
  const top = () => { h.$('modal-body').parentElement!.scrollTop = 0; };
  const back = `<button class="ghost" id="jrn-back"></button>`;
  const wireBack = () => { const b = h.$('jrn-back'); b.textContent = t('home.back'); b.onclick = open; top(); };
  const open = () => { h.modal(html(true)); wire(h.$('modal-body'), true); top(); };

  const grid = (m: string, days: Rec['days'], tag: 'button' | 'span') => `<div class="cal">${weekdays().map((d) => `<i>${esc(d)}</i>`).join('')}${monthCells(m).map((d) => !d ? '<span></span>' : days[d] ? `<${tag} class="came" ${tag === 'button' ? `data-d="${d}" aria-label="${esc(dayText(d))}"` : ''}>${Number(d.slice(8))}</${tag}>` : `<span class="cal-off">${Number(d.slice(8))}</span>`).join('')}</div>`;
  const calendar = () => {
    const r = read(), all = Object.keys(r.days).sort(), last = h.clock.day().slice(0, 7), first = (all[0] ?? last).slice(0, 7); month ||= last;
    h.modal(`<div class="jrn"><h2>${esc(t('jrn.calendar'))}</h2><div class="cal-head"><button class="icon-btn" id="cal-prev" aria-label="${esc(t('wis.prev'))}" ${month <= first ? 'disabled' : ''}>‹</button><b>${esc(dayText(month + '-01', { year: 'numeric', month: 'long' }))}</b><button class="icon-btn" id="cal-next" aria-label="${esc(t('wis.next'))}" ${month >= last ? 'disabled' : ''}>›</button></div>
      ${grid(month, r.days, 'button')}<div id="jrn-day" class="card" aria-live="polite" hidden></div>${all.length ? '' : `<p class="muted">${esc(t('jrn.noDays'))}</p>`}${back}</div>`);
    const go = (k: number) => { month = addMonth(month, k); calendar(); }; h.$('cal-prev').onclick = () => go(-1); h.$('cal-next').onclick = () => go(1);
    h.$('modal-body').querySelectorAll<HTMLButtonElement>('[data-d]').forEach((b) => (b.onclick = () => { const x = h.$('jrn-day'), d = b.dataset.d!; x.hidden = false; x.innerHTML = `<b>${esc(dayText(d))}</b><br>${r.days[d].map((e) => esc(t('jrn.e.' + e))).join(' · ')}`; }));
    wireBack();
  };
  const gardenDays = () => {
    const r = read(), days = Object.keys(r.days).filter((d) => r.days[d].includes('garden')).sort().reverse(), g = h.feature('garden');
    h.modal(`<div class="jrn"><h2>${esc(t('jrn.garden'))}</h2>${days.length ? `<ul class="jrn-list">${days.slice(0, 120).map((d) => `<li>🌿 <b>${esc(dayText(d))}</b><br><span class="small">${esc(t('jrn.gardenDay'))}</span></li>`).join('')}</ul>` : `<p class="muted">${esc(t('jrn.gardenNone'))}</p>`}
      <div class="row gap wrap">${back}${g?.open ? `<button class="primary" id="jrn-goto">${esc(t('jrn.gardenGo'))}</button>` : ''}</div></div>`);
    const b = document.getElementById('jrn-goto'); if (b) b.onclick = () => { h.closeModal(); g!.open!(); }; wireBack();
  };

  // ---- keepsakes
  const keepsake = (m: number) => {
    const r = read(); if (!r.given[m]) return; h.closeCard('keepsake'); const art = keepsakeArt(m, seed(), t('jrn.k' + m)), g = h.feature('garden'), line = `${h.name()} · ${dayText(r.given[m])}`;
    h.modal(`<div class="jrn"><h2>${esc(t('jrn.k' + m))}</h2><div class="wis-art">${art}</div><p>${esc(t('jrn.t' + m))}</p><p class="muted small">${esc(h.name())} · ${esc(t('jrn.given', { date: dayText(r.given[m]) }))}</p>
      <div class="row gap wrap">${m === 365 ? `<button class="primary" id="keep-book">${esc(t('jrn.book'))}</button>` : ''}${m === 30 && g?.open ? `<button class="primary" id="keep-garden">${esc(t('jrn.toGarden'))}</button>` : ''}<button class="ghost" id="keep-save">${esc(t('jrn.savePic'))}</button>${back}</div></div>`);
    const b = document.getElementById('keep-book'); if (b) b.onclick = () => book(); const gg = document.getElementById('keep-garden'); if (gg) gg.onclick = () => { h.closeModal(); g!.open!(); };
    h.$('keep-save').onclick = async () => { const blob = await picture(art, t('jrn.k' + m), line); if (blob) saveFile(`lingshan-${m}.png`, blob); else saveFile(`lingshan-${m}.svg`, art, 'image/svg+xml'); };
    wireBack();
  };
  /** the drawing with its title, the visitor's name and the day beneath it, as a PNG */
  const picture = (svg: string, title: string, line: string) => new Promise<Blob | null>((done) => {
    const img = new Image(); img.onerror = () => done(null); img.onload = () => {
      const c = document.createElement('canvas'); c.width = 1280; c.height = 980; const g = c.getContext('2d'); if (!g) return done(null);
      g.fillStyle = '#fbf7ee'; g.fillRect(0, 0, 1280, 980); g.drawImage(img, 0, 0, 1280, 800); g.textAlign = 'center'; const f = '"Noto Serif SC","Songti SC","SimSun",Georgia,serif';
      g.fillStyle = '#9b2d20'; g.font = `600 46px ${f}`; g.fillText(title, 640, 872, 1200); g.fillStyle = '#1f2a26'; g.font = `30px ${f}`; g.fillText(line, 640, 925, 1200); c.toBlob(done, 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg width="1280" height="800" '));
  });

  // ---- the memory book: one self-contained file made in the browser
  const book = () => {
    const n = count(), full = n >= YEAR;
    h.modal(`<div class="jrn" id="book"><h2>${esc(t(full ? 'jrn.bookYear' : 'jrn.bookSoFar'))}</h2><div class="wis-art">${keepsakeArt(full ? 365 : 90, seed())}</div><p>${esc(t('jrn.bookText'))}</p>${full ? '' : `<p class="small" id="book-early">${esc(t('jrn.bookEarly', { n }))}</p>`}
      <label class="row gap"><input type="checkbox" id="book-journal"> ${esc(t('jrn.withJournal'))}</label><p class="tiny muted">${esc(t('jrn.journalNote'))}</p>
      <div class="row gap wrap"><button class="primary" id="book-get">${esc(t('jrn.download'))}</button><button class="ghost" id="book-print">${esc(t('jrn.print'))}</button>${back}</div><p class="small" id="book-say" role="status"></p></div>`);
    const run = async (then: (file: string) => void) => { const say = h.$('book-say'), b = [h.$<HTMLButtonElement>('book-get'), h.$<HTMLButtonElement>('book-print')]; say.textContent = t('jrn.making'); b.forEach((x) => (x.disabled = true)); try { then(await makeBook(h.$<HTMLInputElement>('book-journal').checked)); } finally { say.textContent = ''; b.forEach((x) => (x.disabled = false)); } };
    h.$('book-get').onclick = () => run((f) => saveFile(`lingshan-memory-book-${h.clock.day()}.html`, f, 'text/html;charset=utf-8'));
    h.$('book-print').onclick = () => run((f) => {
      document.getElementById('book-frame')?.remove(); const i = document.createElement('iframe'); i.id = 'book-frame'; i.title = t('jrn.print'); i.style.cssText = 'position:fixed;left:-9999px;width:800px;height:1000px;border:0';
      i.onload = () => { try { i.contentWindow!.focus(); i.contentWindow!.print(); } catch (e) { console.error('print', e); } }; i.srcdoc = f; document.body.append(i);
    });
    wireBack();
  };
  const makeBook = async (withJournal: boolean): Promise<string> => {
    const r = read(), days = Object.keys(r.days).sort(), n = days.length, full = n >= YEAR, title = t(full ? 'jrn.bookYear' : 'jrn.bookSoFar');
    const w = h.feature('wisdom') as (Feature & { favourites?: () => number[] }) | undefined, fav = w?.favourites?.() ?? [], all = fav.length ? await loadContent<WisdomEntry>('wisdom') : null;
    let pics: Picture[] = []; try { const p = await (h.feature('photo') as (Feature & { photos?: () => Promise<Picture[]> }) | undefined)?.photos?.(); if (Array.isArray(p)) pics = p.filter((x) => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x.src)); } catch (e) { console.error('album', e); }
    const months: string[] = []; if (n) for (let m = days[0].slice(0, 7); m <= days[n - 1].slice(0, 7); m = addMonth(m, 1)) if (days.some((d) => d.startsWith(m))) months.push(m);
    const s = h.seals(), sec = (head: string, body: string) => (body ? `<section><h2>${esc(head)}</h2>${body}</section>` : ''), cats = [...new Set(pics.map((p) => p.cat))];
    const catName = (c: string) => { for (const k of ['photo.cat.' + c, 'photo.' + c]) { const v = t(k); if (v !== k) return v; } return ''; };
    return `<!DOCTYPE html><html lang="${lang()}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · ${esc(L(THE034.name))}</title><style>
body{margin:0;background:#efe6d2;color:#1f2a26;font:17px/1.7 Georgia,'Noto Serif SC','Songti SC','SimSun',serif}main{max-width:820px;margin:0 auto;background:#fbf7ee;padding:40px 44px}h1,h2,h3{color:#9b2d20;line-height:1.3}h1{font-size:38px;margin:26px 0 6px}h2{border-bottom:1px solid #d8c69a;padding-bottom:6px;margin-top:0}
.cover{text-align:center;min-height:80vh;display:flex;flex-direction:column;justify-content:center}svg{display:block;width:100%;height:auto;border-radius:10px}section{margin:46px 0}.stats{display:flex;flex-wrap:wrap;gap:8px 30px;justify-content:center;padding:0;list-style:none}.stats b{display:block;font-size:26px;color:#9b2d20}
.months{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}.months h3{margin:0 0 6px;font-size:15px}.cal{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center;font:11px/20px system-ui,sans-serif}.cal i{font-style:normal;color:#8a8576}.cal-off{color:#b9b2a0}.came{background:#9b2d20;color:#fff;border-radius:50%}
.two{display:grid;grid-template-columns:1fr 1fr;gap:26px}figure{margin:0;break-inside:avoid}figcaption{font-size:14px;margin-top:6px}figure img{width:100%;border-radius:10px}.muted{color:#6b6a63;font-size:14px}.entry{white-space:pre-wrap;border-left:3px solid #d8c69a;padding-left:14px;margin:18px 0;break-inside:avoid}
@media(max-width:620px){main{padding:24px 18px}.months,.two{grid-template-columns:1fr}}@media print{body,main{background:#fff}main{max-width:none;padding:0}.cover{min-height:92vh}section{break-before:page;margin:0}.months>div{break-inside:avoid}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body><main><div class="cover">${keepsakeArt(full ? 365 : 90, seed())}<h1>${esc(title)}</h1><p style="font-size:22px;margin:0">${esc(h.name())}</p>${n ? `<p class="muted">${esc(t('jrn.bookDays', { n, a: dayText(days[0]), b: dayText(days[n - 1]) }))}</p>` : ''}
<ul class="stats"><li><b>${n}</b>${esc(t('jrn.days'))}</li><li><b>${s.n} / ${s.total}</b>${esc(t('jrn.seals'))}</li><li><b>${r.stories.length}</b>${esc(t('jrn.stories'))}</li><li><b>${r.med}</b>${esc(t('jrn.med'))}</li></ul><p class="muted">${esc(L(THE034.name))}</p></div>
${sec(t('jrn.bookCal'), months.length ? `<div class="months">${months.map((m) => `<div><h3>${esc(dayText(m + '-01', { year: 'numeric', month: 'long' }))}</h3>${grid(m, r.days, 'span')}</div>`).join('')}</div>` : '')}
${sec(t('jrn.keepsakes'), MILESTONES.some((m) => r.given[m]) ? `<div class="two">${MILESTONES.filter((m) => r.given[m]).map((m) => `<figure>${keepsakeArt(m, seed())}<figcaption><b>${esc(t('jrn.k' + m))}</b><br>${esc(t('jrn.given', { date: dayText(r.given[m]) }))}</figcaption></figure>`).join('')}</div>` : '')}
${sec(t('jrn.bookFav'), all ? `<div class="two">${fav.map((d) => all.find((e) => e.day === d)).filter((e): e is WisdomEntry => !!e).map((e) => `<figure>${wisdomArt(e.art, e.day)}<figcaption>${e.zw ? `<span lang="zh-Hans">${esc(e.zw)}</span><br>` : ''}<b>${esc(e.w)}</b><br>${esc(e.x)}</figcaption></figure>`).join('')}</div>` : '')}
${sec(t('jrn.bookPhotos'), cats.map((c) => `${catName(c) ? `<h3>${esc(catName(c))}</h3>` : ''}<div class="two">${pics.filter((p) => p.cat === c).map((p) => `<figure><img src="${p.src}" alt="${esc(String(p.caption ?? ''))}"><figcaption>${esc(String(p.caption ?? ''))}<br><span class="muted">${esc(/^\d{4}-\d\d-\d\d/.test(p.date) ? dayText(p.date.slice(0, 10)) : String(p.date ?? ''))}</span></figcaption></figure>`).join('')}</div>`).join(''))}
${withJournal ? sec(t('jrn.bookJournal'), [...Journal.all()].reverse().map((e) => `<div class="entry"><span class="muted">${esc(dayText(h.clock.day(e.at)))}</span>\n${esc(e.text)}</div>`).join('')) : ''}
</main></body></html>`;
  };

  return {
    id: 'journey', open, did,
    more: () => [['open', '👣', t('jrn.title')]],
    act: (k) => { if (k === 'open') open(); if (k === 'book') book(); if (k === 'calendar') { month = ''; calendar(); } },
    passport: () => ({ html: html(false), wire: (root) => wire(root, false) }),
    entered: () => { entered = true; hang(); },
    info: () => { const r = read(); return { ...r, n: count(r), entered }; },
  };
}
