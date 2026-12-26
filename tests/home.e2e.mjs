// 灵山心灵家园 end-to-end checks: arrival, Find Some Peace, bell and drum rituals, guide, camera and album, day and night.
// Called from tests/e2e.mjs with its helpers. In-page clicks and waits on state only: CI can draw below 1 fps.
export async function homeChecks({ browser, visitor, check, until, T, BASE }) {
  const low = { quality: 'low', time: 'day', season: 'spring', weather: 'clear' }, small = { viewport: { width: 900, height: 600 } };
  const tap = (page, sel) => page.evaluate((s) => { const el = document.querySelector(s); el?.click(); return !!el; }, sel);
  const inside = (page) => until(() => T(page, () => !!window.__t034?.joined && !document.querySelector('#hud').hidden), 240000, 500);

  // ---- arrival: a first visit (Task 1), in its own window because automated browsers normally skip it
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); ctx.setDefaultTimeout(90000);
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.addInitScript(() => { if (!sessionStorage.__i) { sessionStorage.__i = 1; localStorage.setItem('t034.prefs', JSON.stringify({ name: '', quality: 'low' })); localStorage.setItem('t034.lotus', 'off'); localStorage.setItem('t034.oriented', '1'); } });
  await page.goto(`${BASE}/?lang=en&arrival=1`);
  await until(() => T(page, () => !document.querySelector('#arrival').hidden && !!document.querySelector('#arr-explore')), 30000);
  const a0 = await T(page, () => ({ btns: ['arr-explore', 'arr-peace', 'arr-family'].every((id) => document.getElementById(id)?.getBoundingClientRect().height >= 44), form: document.querySelector('#entry').hidden, wide: document.documentElement.scrollWidth <= innerWidth }));
  check('Arrival: three choices are ready at once on a phone, before the 3D temple is built', a0.btns && a0.form && a0.wide, JSON.stringify(a0));
  await tap(page, '#arr-peace');
  const moods = await T(page, () => [...document.querySelectorAll('[data-mood]')].map((b) => b.dataset.mood));
  await tap(page, '[data-mood="stressed"]'); const pic = await T(page, () => document.querySelector('.peace-img')?.getAttribute('src'));
  await tap(page, '#peace-other'); await tap(page, '[data-mood="miss"]'); await tap(page, '#peace-enter');
  check('Find Some Peace: six feelings, each with a picture of its place', moods.length === 6 && /bamboo/.test(pic ?? ''), `${moods} ${pic}`);
  await inside(page); await until(async () => (await T(page, () => window.__t034.zone?.id)) === 'memorial', 60000);
  await until(() => T(page, () => document.querySelector('#home-card').dataset.card === 'peace'), 30000); await tap(page, '#home-card [data-b="do"]');
  const pc = { zone: await T(page, () => window.__t034.zone?.id), act: await T(page, () => window.__t034.runner.spec?.id), kept: await T(page, () => /"?(miss|stressed)"?/.test(Object.entries(localStorage).filter(([k]) => k.startsWith('t034.')).map((e) => e.join()).join())) };
  check('Find Some Peace: “Miss Someone” leads to the Memorial Hall and its candle, and the feeling is not stored', pc.zone === 'memorial' && pc.act === 'candle' && !pc.kept, JSON.stringify(pc));
  await T(page, () => { window.__t034.runner.stop(true); const p = JSON.parse(localStorage.getItem('t034.prefs')); p.name = 'Mei'; localStorage.setItem('t034.prefs', JSON.stringify(p)); sessionStorage.removeItem('t034.entered'); });

  // ---- a returning visitor
  await page.goto(`${BASE}/?lang=en&arrival=1`);
  await until(() => T(page, () => /Welcome home, Mei/.test(document.querySelector('#arr-home')?.textContent ?? '')), 30000);
  await until(() => T(page, () => document.querySelector('#arrival').classList.contains('live')), 240000, 500);
  const skip = await T(page, () => { const s = document.querySelector('#arrival-skip'), was = !s.hidden; s.click(); return { was, now: s.hidden }; });
  await tap(page, '#arr-explore'); await inside(page);
  check('Arrival: a returning visitor is welcomed by name, may skip the flight, and enters without a form', skip.now && !errs.length, JSON.stringify({ skip, errs }));
  await ctx.close();

  // ---- rituals (Task 9), with a clock that the tests may move
  const A = await visitor('Home Tester', low, small, 'en', '&clock=2027-01-01T07:00', { 't034.oriented': '1', 't034.lotus': 'off', 't034.rituals': '{"off":false}' });
  const P = A.page, card = () => T(P, () => document.querySelector('#home-card').dataset.card ?? '');
  await until(async () => (await card()) === 'ritual', 30000); await tap(P, '#home-card [data-b="go"]');
  await until(async () => (await T(P, () => window.__t034.zone?.id)) === 'bell', 60000); await tap(P, '#home-card [data-b="strike"]');
  await until(async () => (await card()) === 'ritual-end', 120000, 300); await tap(P, '#home-card [data-b="write"]');
  check('Morning bell: offered in the morning, rung, and after it fades the gratitude question opens the journal', (await T(P, () => document.querySelector('#j-text')?.value.length ?? 0)) > 10);
  await tap(P, '#j-cancel');
  const off = await T(P, () => { const a = window.__t034, r = a.home.get('rituals'), c = a.home.clock, out = {}; a.closeModal(); c.set('2027-01-01T19:00'); r.act('offer'); out.eve = document.querySelector('#home-card').textContent; document.querySelector('#home-card [data-b="off"]').click(); c.set('2027-01-02T07:00'); r.act('offer'); out.hidden = document.querySelector('#home-card').hidden; return out; });
  check('Evening drum: offered in the evening, and “Stop offering this” is respected the next day', /evening/i.test(off.eve) && off.hidden, JSON.stringify(off));

  // ---- the virtual guest master (Task 6)
  await T(P, () => window.__t034.home.host.travel('guest')); await until(async () => (await card()) === 'guest', 60000);
  check('Guide: the virtual guest master offers five choices in the Guest Hall', (await T(P, () => document.querySelectorAll('#home-card [data-b]').length)) === 5);
  const said = await T(P, () => { const g = window.__t034.home.get('guide'); return Object.fromEntries(['Where is the Lotus Pond?', 'I feel stressed', 'What is karma?', 'Will I win the lottery?', 'I want to die', '莲花池在哪里？', 'blorp'].map((q) => { g.act('ask:' + q); return [q, g.info().last]; })); });
  check('Guide: places, feelings, teachings, limits and danger each get the right kind of answer', Object.values(said).join() === 'place:pond,feel:stress,topic:karma,predict,crisis,place:pond,none', JSON.stringify(said));
  const note = await T(P, () => { window.__t034.home.get('guide').act('ask:Where is the Lotus Pond?'); const s = document.querySelector('#modal-body').textContent; document.querySelector('[data-do="go"]').click(); return s; });
  await until(async () => (await T(P, () => window.__t034.zone?.id)) === 'pond', 60000);
  check('Guide: says that it is automated and not a real monk; “Take Me There” goes to the pond', /automated/.test(note) && /Not a real monk/.test(note) && (await T(P, () => window.__t034.zone?.id)) === 'pond');

  // ---- camera and album (Task 12)
  await T(P, () => { window.__t034.closeModal(); window.__t034.home.host.photo('landscape'); });
  await until(() => T(P, () => !!document.querySelector('#ph-take')), 20000);
  const cam = await T(P, () => { const k = window.__t034.controls, y = k.camYaw; document.querySelector('[data-c="left"]').click(); return { hud: getComputedStyle(document.querySelector('#hud')).visibility, scene: getComputedStyle(document.querySelector('#scene')).visibility, turned: k.camYaw !== y }; });
  await tap(P, '#ph-take'); await until(() => T(P, () => !!document.querySelector('#ph-save')), 30000);
  const lum = await T(P, async () => { const i = document.querySelector('.ph-preview img'); await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 8, 8); return x.getImageData(0, 0, 8, 8).data.reduce((s, v) => s + v) / 256; });
  check('Camera: hides the buttons but not the temple, turns, and takes a real picture', cam.hud === 'hidden' && cam.scene === 'visible' && cam.turned && lum > 90, JSON.stringify({ ...cam, lum }));
  await tap(P, '#ph-save'); await until(() => T(P, () => document.querySelector('#photo').hidden), 20000);
  await P.reload(); await inside(P); await T(P, () => window.__t034.home.act('home:photo:album'));
  await until(() => T(P, () => !!document.querySelector('.ph-grid [data-p] img')), 20000);
  const alb = await T(P, async () => { const l = await window.__t034.home.get('photo').photos(); return { n: l.length, cat: l[0]?.cat, jpeg: l[0]?.src.startsWith('data:image/jpeg') }; });
  check('Album: the photograph is still there after a reload, filed under My first visit', alb.n === 1 && alb.cat === 'first' && alb.jpeg, JSON.stringify(alb));

  // ---- day and night (Task 8)
  const sky = await T(P, () => { const w = window.__t034.world, o = {}; w.setTimeOfDay(0.45); w.update(1, 0.016, window.__t034.camera.position); o.day = [w.air.level, w.night]; w.timeTo(0.95); o.jump = w.night; for (let i = 0; i < 400 && w.night < 0.99; i++) w.update(1 + i * 0.05, 0.05, window.__t034.camera.position); o.night = [w.air.level, w.night]; w.season = 'spring'; w.setTimeOfDay(0.45); return o; });
  check('Day and night: night falls gradually, and fireflies come out only after dark', sky.day[0] === 0 && sky.day[1] === 0 && sky.jump === 0 && sky.night[0] > 0.5 && sky.night[1] > 0.99, JSON.stringify(sky));
  await A.ctx.close();
}
