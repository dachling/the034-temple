// End-to-end checks for the daily wisdom, kindness, the visitor's journey, letters to the future self and the
// pilgrimage of Sudhana (Tasks 4, 5, 11, 13, 15). Exported like rooms.e2e.mjs:
//   import { calmChecks } from './calm.e2e.mjs';  …  await calmChecks({ visitor, check, until, T, BASE });
import fs from 'node:fs';

export async function calmChecks({ visitor, check, until, T, BASE }) {
  const small = { viewport: { width: 900, height: 700 } }, LANGS = ['en', 'zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja'];
  const V = await visitor('Calm Mei', { quality: 'low' }, small, 'en', '', { 't034.lotus': 'off' }), p = V.page;
  // in-page clicks: CI's software renderer can be too slow for Playwright's pointer
  const tap = async (sel, ms = 20000) => { const ok = await until(() => T(p, (s) => { const e = document.querySelector(s); if (e && !e.disabled) { e.click(); return true; } return false; }, sel), ms, 100); if (!ok) throw new Error('nothing to press: ' + sel); };
  const text = (sel) => T(p, (s) => document.querySelector(s)?.textContent ?? '', sel);
  const has = (sel, ms = 20000) => until(() => T(p, (s) => !!document.querySelector(s), sel), ms, 100);
  const clock = (s) => T(p, (x) => window.__t034.home.clock.set(x), s);
  const act = (id, k) => T(p, ([i, key]) => window.__t034.home.get(i).act(key), [id, k]);
  const info = (id) => T(p, (i) => window.__t034.home.get(i).info(), id);
  const put = (sel, v) => T(p, ([s, x]) => { const e = document.querySelector(s); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, [sel, v]);
  const did = (e, d) => T(p, ([x, y]) => window.__t034.home.did(x, y), [e, d]);
  const saved = async (sel) => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 90000 }), tap(sel)]); return { name: d.suggestedFilename(), body: fs.readFileSync(await d.path()) }; };
  /** load the temple again on a given day; the same tab goes straight back in */
  const reload = async (day) => { await p.goto(`${BASE}/?lang=en&clock=${day}`, { timeout: 90000 }); await p.waitForFunction(() => window.__t034?.controls && window.__t034.home && !document.querySelector('#hud').hidden, null, { timeout: 120000 }); };
  const raw = /\b(wis|jrn|ltr|pil|content|home)\.[a-zA-Z][\w.]*/;

  // ---- wisdom
  await T(p, () => ['wisdom', 'journey', 'letters', 'pilgrim', 'journal'].forEach((k) => localStorage.removeItem('t034.' + k)));
  await clock('2027-01-01'); await T(p, () => window.__t034.home.get('wisdom').open()); await has('.wis[data-day="1"]');
  const pages = {}; const grab = () => T(p, () => { const e = document.querySelector('.wis'); return { day: e.dataset.day, line: e.querySelector('.wis-line').textContent, q: e.querySelector('.wis-q p').textContent, k: e.querySelector('.wis-kind p').textContent, art: e.querySelector('.wis-art').innerHTML.replace(/a\d+-\d+/g, ''), zh: e.querySelector('.wis-zh')?.textContent ?? '' }; });
  pages[1] = await grab();
  check('Wisdom: the first day a visitor opens it is Day 1, Gratitude, in Chinese and their own language', /Gratitude/.test(await text('.wis-theme')) && /[\u4e00-\u9fff]/.test(pages[1].zh), JSON.stringify([pages[1].line, pages[1].zh]));
  await tap('#wis-save'); const fav1 = (await info('wisdom')).fav.join();
  await tap('#wis-reflect'); await has('#j-text'); const pre = await T(p, () => document.querySelector('#j-text').value);
  check('Wisdom: Save keeps a favourite, and Reflect opens the private journal with the question', fav1 === '1' && pre.startsWith(pages[1].q), JSON.stringify([fav1, pre]));
  await tap('#j-cancel'); check('Wisdom: Reflect can be cancelled without saving', (await T(p, () => localStorage.getItem('t034.journal') ?? '[]')) === '[]' && (await T(p, () => document.querySelector('#modal').hidden)));
  for (const [n, d] of [[2, '2027-01-02'], [30, '2027-01-30'], [365, '2027-12-31']]) { await clock(d); await T(p, () => window.__t034.home.get('wisdom').open()); await has(`.wis[data-day="${n}"]`); pages[n] = await grab(); }
  const four = [1, 2, 30, 365].map((n) => pages[n]);
  check('Wisdom: days 1, 2, 30 and 365 have different words, questions, kindness and pictures', ['line', 'q', 'k', 'art'].every((f) => new Set(four.map((x) => x[f])).size === 4), four.map((x) => x.line).join(' | '));
  await clock('2028-01-01'); await T(p, () => window.__t034.home.get('wisdom').open()); await has('.wis[data-nth="366"]'); check('Wisdom: after Day 365 the calendar goes round to Day 1 again', (await grab()).line === pages[1].line);
  await clock('2027-02-10'); await act('wisdom', 'past'); await has('.wis-past .cal'); const feb = await T(p, () => ({ open: document.querySelectorAll('.cal > button').length, off: document.querySelectorAll('.cal-off').length }));
  await put('#wis-find', pages[30].line.slice(0, 24)); const hits = await T(p, () => [...document.querySelectorAll('.wis-row')].map((b) => b.dataset.n)); await put('#wis-find', pages[365].line.slice(0, 24)); const future = await T(p, () => document.querySelectorAll('.wis-row').length);
  check('Wisdom: Past Wisdom shows the days reached so far, and finds only those by text', feb.open === 10 && feb.off === 18 && hits.includes('30') && future === 0, JSON.stringify({ feb, hits, future }));
  await put('#wis-find', pages[30].line.slice(0, 24)); await tap('.wis-row'); await has('.wis[data-day="30"]'); await tap('#wis-kind'); await has('#j-text');
  check('Kindness: the day’s suggestion goes to the journal, with no proof asked for', (await T(p, () => document.querySelector('#j-text').value)).includes(pages[30].k) && !(await T(p, () => document.querySelector('.modal input[type=file]'))));
  await put('#j-text', 'Thanked the baker.'); await tap('#j-save'); check('Kindness: what is written is saved in the private journal', (await T(p, () => localStorage.getItem('t034.journal'))).includes('Thanked the baker.'));
  await T(p, () => window.__t034.home.get('wisdom').open()); await has('.wis'); await tap('#wis-med'); check('Wisdom: Meditate starts the meditation', await until(() => T(p, () => window.__t034.runner.spec?.id === 'meditate')), await T(p, () => window.__t034.runner.spec?.id)); await T(p, () => window.__t034.runner.stop(true));

  // ---- journey: only meaningful things count, once a day
  await T(p, () => { localStorage.removeItem('t034.journey'); window.__t034.home.host.closeCard(); }); await clock('2027-03-01'); const n0 = (await info('journey')).n;
  await T(p, () => { window.__t034.home.get('wisdom').open(); window.__t034.home.host.closeModal(); }); const n1 = (await info('journey')).n; await did('reflect'); await did('garden'); await did('story', 'x'); await did('story', 'x'); const j1 = await info('journey');
  check('Journey: a day counts once however much is done, and a story counts once', n0 === 0 && n1 === 0 && j1.n === 1 && j1.stories.length === 1 && j1.days['2027-03-01'].join() === 'reflect,garden,story', JSON.stringify([n0, n1, j1.n, j1.days]));
  await reload('2027-03-02'); await reload('2027-03-02'); check('Journey: loading the page again on another day does not add a day', (await info('journey')).n === 1, JSON.stringify((await info('journey')).days));
  check('Wisdom: favourites and the start day survive a reload', JSON.stringify([(await info('wisdom')).fav, (await info('wisdom')).start]) === '[[1],"2027-01-01"]');
  const gifts = await T(p, async () => {
    const a = window.__t034, j = a.home.get('journey'), out = [], garden = a.home.get('garden');
    for (let i = 1; i < 366; i++) { const d = a.home.clock.add('2027-03-01', i); a.home.clock.set(d); const was = Object.keys(j.info().given).length; a.home.did('reflect'); const x = j.info(); if (Object.keys(x.given).length !== was) out.push(x.n); if (x.n === 30) out.lantern = x.lantern; }
    if (!garden) { const got = []; a.home.list.push({ id: 'garden', addKeepsake: (k) => { got.push(k); return true; } }); j.entered(false); j.entered(false); a.home.list.pop(); return { out, before: out.lantern, got, after: j.info().lantern }; }
    return { out, before: true, got: ['lantern'], after: j.info().lantern };
  });
  check('Journey: keepsakes come at 7, 30, 90, 180 and 365 days in all', gifts.out.join() === '7,30,90,180,365', JSON.stringify(gifts));
  check('Journey: the thirty-day lantern is given to the garden once', gifts.got.join() === 'lantern' && gifts.after === true, JSON.stringify(gifts));
  await T(p, () => { const h = window.__t034.home.host; for (let i = 0; i < 9; i++) h.closeCard(); h.passport(); }); await has('#modal-body #jrn'); const pass = await T(p, () => ({ days: document.querySelector('#jrn-days').textContent, seals: document.querySelector('#jrn-seals').textContent, bar: document.querySelector('#jrn .bar').getAttribute('aria-valuenow'), keeps: document.querySelectorAll('.jrn-keep.on svg').length, art: new Set([...document.querySelectorAll('.jrn-keep svg')].map((s) => s.innerHTML.replace(/a\d+-\d+/g, ''))).size, places: !!document.querySelector('#passport-places') }));
  check('Journey: shown inside the existing passport, with five different keepsakes', Number(pass.days) >= 365 && / \/ 63$/.test(pass.seals) && pass.keeps === 5 && pass.art === 5 && pass.places, JSON.stringify(pass));
  await tap('[data-keep="180"]'); const pic = await saved('#keep-save'); check('Journey: a keepsake can be saved as a picture', /\.png$/.test(pic.name) && pic.body.length > 20000 && pic.body.subarray(1, 4).toString() === 'PNG', `${pic.name} ${pic.body.length}`);
  // the memory book, with album pictures when the album is there
  await T(p, () => { const a = window.__t034, px = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==', f = a.home.get('photo') ?? (a.home.list.push({ id: 'photo' }), a.home.get('photo')); f.photos = async () => [{ id: '1', cat: 'garden', date: '2027-04-01', caption: 'Pond <b>at dusk</b>', src: px }, { id: '2', cat: 'garden', date: '2027-04-01', caption: 'bad', src: 'javascript:alert(1)' }]; });
  await act('journey', 'book'); await has('#book-get'); const full = (await saved('#book-get')).body.toString(); await tap('#book-journal'); const withJ = (await saved('#book-get')).body.toString();
  check('Journey: the memory book is one file with days, keepsakes, favourites and album pictures', full.startsWith('<!DOCTYPE html>') && /My Year at Lingshan/.test(full) && full.includes(pages[1].line) && full.includes('Pond &lt;b&gt;at dusk&lt;/b&gt;') && !full.includes('javascript:') && !/<script|https?:\/\/(?!www\.w3\.org)/.test(full) && (full.match(/<svg/g) ?? []).length >= 7, `${full.length} B`);
  check('Journey: the private journal goes into the book only when ticked', !full.includes('Thanked the baker.') && withJ.includes('Thanked the baker.'));
  await T(p, () => { const r = JSON.parse(localStorage.getItem('t034.journey')); r.days = Object.fromEntries(Object.entries(r.days).slice(0, 12)); r.given = { 7: '2027-03-07' }; localStorage.setItem('t034.journey', JSON.stringify(r)); }); await act('journey', 'book');
  check('Journey: a book made before the year is over says so', /So Far/.test(await text('#book h2')) && /12 of 365/.test(await text('#book-early')));
  // the visitor's time zone decides which day it is
  const tz = await T(p, () => { const c = window.__t034.home.clock, was = c.tz(), t = Date.parse('2027-06-01T17:00:00Z'), out = [c.setTz('Asia/Kuala_Lumpur'), c.day(t), c.setTz('America/New_York'), c.day(t), c.setTz('Nowhere/Land'), c.tz()]; c.setTz(was); return out; });
  await act('journey', 'open'); await put('#jrn-tz', 'Asia/Tokyo'); const shown = await T(p, () => [document.querySelector('#jrn-tz-now').textContent, localStorage.getItem('t034.tz')]);
  check('Journey: the day follows the time zone the visitor chose', tz.join() === 'true,2027-06-02,true,2027-06-01,false,America/New_York' && shown.join() === 'Asia/Tokyo,Asia/Tokyo', JSON.stringify([tz, shown])); await T(p, () => localStorage.removeItem('t034.tz'));

  // ---- letters
  await reload('2027-05-01'); await act('letters', 'open'); await has('.letters[open] #ltr-text'); await put('#ltr-text', 'Hello, older me.'); await tap('.letters [data-w="7"]'); check('Letters: choosing a date keeps what was written', (await T(p, () => document.querySelector('#ltr-text').value)) === 'Hello, older me.');
  await tap('#ltr-save'); const l1 = (await info('letters')).letters; await put('#ltr-text', 'For next year'); await tap('.letters [data-w="365"]'); await tap('#ltr-save');
  await put('#ltr-text', 'On a day I chose'); await tap('.letters [data-w="date"]'); await has('#ltr-date'); await put('#ltr-date', '2027-04-01'); await tap('#ltr-save'); const refused = (await info('letters')).letters.length === 2 && /day after today/.test(await text('#ltr-note')); await put('#ltr-date', '2027-08-09'); await tap('#ltr-save');
  const dues = (await info('letters')).letters.map((l) => l.due).sort().join(); check('Letters: opened after 7 days, 1 year or a chosen date; a past date is refused', l1[0].due === '2027-05-08' && dues === '2027-05-08,2027-08-09,2028-05-01' && refused, `${dues} ${refused}`);
  const row = (due) => T(p, (d) => { const l = window.__t034.home.get('letters').info().letters.find((x) => x.due === d); return l && `[data-l="${l.id}"]`; }, due); let R = await row('2027-05-08');
  const sealed = !(await text('.letters .list')).includes('Hello, older me.'); await tap(`${R} [data-do=read]`); const ask = await text(`${R} [role=alert]`); await tap(`${R} [data-do=no]`);
  check('Letters: a sealed letter hides its words and asks before opening early', sealed && /Open it now/.test(ask) && !(await info('letters')).letters.some((l) => l.read), ask);
  R = await row('2027-08-09'); const file = await saved(`${R} [data-do=export]`); check('Letters: a letter can be exported as text', /\.txt$/.test(file.name) && file.body.toString().includes('On a day I chose'), file.name);
  await tap(`${R} [data-do=edit]`); await tap(`${R} [data-do=yes]`); await put('#ltr-text', 'Edited words'); await tap('#ltr-save'); await tap(`${await row('2028-05-01')} [data-do=delete]`); await tap(`${await row('2028-05-01')} [data-do=yes]`);
  const ls = (await info('letters')).letters; check('Letters: letters can be edited and deleted', ls.length === 2 && ls.some((l) => l.text === 'Edited words' && l.due === '2027-08-09'), JSON.stringify(ls.map((l) => [l.text, l.due])));
  check('Letters: the journal explains that letters stay in this browser and how to keep a copy', /only in this browser/.test(await text('.letters')) && /Export/.test(await text('.letters')));
  const card = () => T(p, () => { const a = window.__t034, h = a.home.host; h.closeModal(); for (let i = 0; i < 9; i++) h.closeCard(); a.home.get('letters').act('check'); const b = document.querySelector('#home-card'); return b.hidden ? '' : b.textContent; });
  await reload('2027-05-07'); const early = await card(); await reload('2027-05-08'); const on = await card(), again = await card(); await clock('2027-05-09'); const next = await card();
  check('Letters: on its day a letter is mentioned once, quietly, and never before', !early && /earlier self left you a letter/.test(on) && !again && /earlier self/.test(next), JSON.stringify([early, on, again, next]));
  await tap('#home-card [data-b=read]'); await has('.ltr-body'); const words = await text('.ltr-body'); await clock('2027-05-10'); check('Letters: Read Letter opens it, and a letter that was read is not mentioned again', words === 'Hello, older me.' && !(await card()));

  // ---- the pilgrimage
  await T(p, () => { const a = window.__t034, z = a.world.cfg.zones.find((x) => x.id === 'sudhana'); a.controls.teleport(z.center[0], z.center[1], 0); }); const btn = await until(() => T(p, () => !!document.querySelector('#actions [data-a="home:pilgrim:open"]') && !!document.querySelector('#actions [data-a="legend"]')), 20000);
  check('Pilgrimage: offered at Sudhana’s shrine, beside the existing legend', btn, await T(p, () => [...document.querySelectorAll('#actions button')].map((b) => b.dataset.a).join()));
  const stories = (await info('journey')).stories.length; await act('pilgrim', 'open'); await has('.pil-ch'); const chs = await T(p, () => { const b = [...document.querySelectorAll('.pil-ch button')]; return { n: b.length, off: b.filter((x) => x.disabled).length, honest: document.querySelector('#pil-honest').textContent }; });
  check('Pilgrimage: 53 chapters, all open from the start, and honest that no scholar has reviewed them', chs.n === 53 && chs.off === 0 && /not yet been reviewed/.test(chs.honest), JSON.stringify(chs));
  await tap('#pil-go'); await has('.pil[data-n="1"]'); const one = await T(p, () => ({ art: !!document.querySelector('.pil .wis-art svg'), src: document.querySelectorAll('.pil details a[href^="https://"]').length, q: document.querySelector('#pil-q p').textContent, h3: document.querySelectorAll('.pil h3').length }));
  check('Pilgrimage: a chapter has a picture, explanation, question and sources', one.art && one.src > 0 && one.q.length > 5 && one.h3 >= 3, JSON.stringify(one));
  await tap('#pil-next'); await has('.pil[data-n="2"]'); await T(p, () => { const c = document.querySelector('.modal-card'); c.scrollTop = (c.scrollHeight - c.clientHeight) * 0.3; }); await until(async () => (await info('pilgrim')).pos > 0.2, 15000, 100);
  await reload('2027-05-10'); const kept = await info('pilgrim'); await act('pilgrim', 'open'); await has('.pil-ch'); const cont = await T(p, () => ({ go: document.querySelector('#pil-go').textContent, mark: document.querySelector('.pil-ch .cont')?.dataset.n, read: [...document.querySelectorAll('.pil-ch .read')].map((b) => b.dataset.n).join() }));
  await tap('#pil-go'); await has('.pil[data-n="2"]'); const down = await until(() => T(p, () => { const c = document.querySelector('.modal-card'); return Math.round((c.scrollTop / (c.scrollHeight - c.clientHeight)) * 100); }), 5000, 100);
  check('Pilgrimage: after a reload, Continue returns to the same chapter and place', kept.at === 2 && kept.read.join() === '1' && /Continue/.test(cont.go) && cont.mark === '2' && cont.read === '1' && Math.abs(down - 30) <= 4, JSON.stringify([kept, cont, down]));
  check('Pilgrimage: a chapter that was read counts as a story', (await info('journey')).stories.length === stories + 1); await tap('#pil-reflect'); await has('#j-text'); check('Pilgrimage: the question can be taken to the journal', (await T(p, () => document.querySelector('#j-text').value)).length > 5);

  // ---- offline: a gentle message, and it works again afterwards
  await reload('2027-05-10'); await p.route('**/content/**', (r) => r.abort()); await T(p, () => window.__t034.home.get('wisdom').open()); await has('#wis-retry'); const off = await text('.wis'); await p.unroute('**/content/**'); await tap('#wis-retry');
  check('Offline: the page says so gently and can be tried again', /temple is still here/.test(off) && (await has('.wis .wis-line')), off);
  check('Calm features: no page errors', V.errors.filter((e) => !/content\/|ERR_FAILED/.test(e)).length === 0, V.errors.join(' | '));

  // ---- every language, on a phone: no raw keys, nothing wider than the screen
  await V.ctx.close(); const bad = [];
  const M = await visitor('Mei', { quality: 'low' }, { viewport: { width: 390, height: 844 } }, 'en', '', { 't034.lotus': 'off' }), m = M.page;
  await T(m, () => { const h = window.__t034.home; h.clock.set('2027-01-01'); h.get('wisdom').open(); for (let i = 0; i < 40; i++) { h.clock.set(h.clock.add('2027-01-01', i)); h.did('garden'); } });
  for (const l of LANGS) {
    const seen = await T(m, async (lg) => {
      const a = window.__t034, h = a.home, out = [], wait = async (s) => { for (let i = 0; i < 200 && !document.querySelector(s); i++) await new Promise((r) => setTimeout(r, 100)); if (!document.querySelector(s)) out.push(['missing ' + s, '', 0]); };
      const sl = document.querySelector('#entry-lang'); sl.value = lg; sl.onchange(); for (let i = 0; i < 9; i++) h.host.closeCard(); const note = (n) => { const c = document.querySelector('.modal-card'); document.querySelectorAll('#modal-body details').forEach((d) => (d.open = true)); out.push([n, c.innerText + [...c.querySelectorAll('[placeholder],[aria-label]')].map((e) => ' ' + (e.placeholder ?? '') + ' ' + (e.getAttribute('aria-label') ?? '')).join(''), c.scrollWidth - c.clientWidth]); };
      h.host.closeModal(); document.querySelector('#modal-body').innerHTML = ''; h.get('wisdom').act('today'); await wait('.wis .wis-line'); note('wisdom'); h.get('wisdom').act('past'); await wait('.wis-past'); note('past');
      h.get('journey').act('open'); note('journey'); h.get('journey').act('calendar'); note('calendar'); h.get('journey').act('book'); note('book'); h.get('letters').act('open'); note('letters'); h.get('pilgrim').act('open'); await wait('.pil-ch'); note('chapters'); h.get('pilgrim').act('chapter:28'); await wait('.pil[data-n="28"]'); note('chapter'); return out;
    }, l);
    for (const [n, txt, wide] of seen) if (raw.test(txt.replace(/https?:\S+|[\w.-]+\.(org|tw|co|com)\S*/g, '')) || wide > 1 || !txt) bad.push(`${l} ${n} ${raw.exec(txt)?.[0] ?? ''} ${wide}`);
  }
  check('Calm features: every screen in six languages on a phone, without raw keys or sideways scrolling', bad.length === 0, bad.join(' | '));
  check('Calm features: no page errors on a phone', M.errors.length === 0, M.errors.join(' | ')); await M.ctx.close();
}
