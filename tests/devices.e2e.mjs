// One visitor, three devices: the owner's acceptance tests for the garden, the companion and the passport, through the real
// screens. The three "devices" are separate browsers with separate storage: a computer, an iPhone-sized and an Android-sized
// touch screen. They stand in for the apps, which run the same pages; they are NOT tests on real phones.
// Usage: npm start, then npm run test:devices. BASE_URL overrides the target; SHOTS a folder for pictures.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE_URL ?? 'http://localhost:8787', SHOTS = process.env.SHOTS ?? 'tests/screenshots';
fs.mkdirSync(SHOTS, { recursive: true });
const results = [], check = (name, ok, detail = '') => { results.push({ name, ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : '  — ' + JSON.stringify(detail).slice(0, 300)}`); if (!ok && process.env.CI) console.log('::error title=devices::' + name + ' ' + (JSON.stringify(detail) ?? '').slice(0, 500)); };
const until = async (fn, ms = 20000) => { const end = Date.now() + ms * (process.env.CI ? 3 : 1); let v; while (!(v = await fn().catch(() => 0)) && Date.now() < end) await new Promise((r) => setTimeout(r, 250)); return v; };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });

/** One device. Only one 3D temple is open at a time (software rendering is slow), so a device is closed between days: its storage stays. */
async function device(label, opts) {
  let storage; const errors = [];
  return {
    label, errors,
    async open(day, { enter = true, path = '' } = {}) {
      this.ctx = await browser.newContext({ ...opts, ...(storage ? { storageState: storage } : {}) }); this.ctx.setDefaultTimeout(120000);
      // the calendar day of the device: the garden counts real days, so the clock itself is moved (time still runs)
      await this.ctx.addInitScript((to) => { const R = Date, off = to - R.now(); window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }; }, new Date(`${day}T10:00`).getTime());
      // a line that can go dead without a word, as a phone's does when the signal is lost
      this.dead = false; await this.ctx.routeWebSocket(/\/ws$/, (ws) => { if (this.dead) return; const s = ws.connectToServer(); ws.onMessage((m) => { if (!this.dead) s.send(m); }); s.onMessage((m) => { if (!this.dead) ws.send(m); }); });
      const p = (this.page = await this.ctx.newPage());
      p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d|ERR_INTERNET|WebSocket/.test(m.text())) errors.push(m.text()); });
      if (!storage) await p.addInitScript(() => { localStorage.getItem('t034.oriented') ?? localStorage.setItem('t034.oriented', '1'); localStorage.getItem('t034.rituals') ?? localStorage.setItem('t034.rituals', '{"off":true}'); localStorage.getItem('t034.lotus') ?? localStorage.setItem('t034.lotus', 'off'); });
      await p.goto(`${BASE}/?arrival=1&clock=${day}T10:00${path}`, { waitUntil: 'domcontentloaded' });
      if (enter) await this.enter(); return p;
    },
    async enter() {
      const p = this.page; await p.waitForSelector('#arr-explore'); await p.evaluate(() => document.querySelector('#arr-explore').click());
      if (await p.evaluate(() => !document.querySelector('#entry').hidden && document.querySelector('#entry-loading').hidden)) { await p.fill('#entry-name', label); await p.evaluate(() => document.querySelector('#entry-go').click()); }
      await p.waitForFunction(() => window.__t034?.joined && window.__t034.net.status === 'online', null, { timeout: 180000 });
    },
    async close() { storage = await this.ctx.storageState(); await this.ctx.close(); },
  };
}
const T = (d, fn, arg) => d.page.evaluate(fn, arg);
const saved = (d) => until(() => T(d, () => { const s = JSON.parse(localStorage.getItem('t034.sync') ?? 'null'); return s && window.__t034.home.get('devices').info().status === 'saved' && s.base.passport && JSON.stringify(s.base.passport.seals) === JSON.stringify(JSON.parse(localStorage.getItem('t034.passport')).seals); }), 40000);
const code = async (d) => { await T(d, () => window.__t034.home.get('devices').open()); await d.page.click('#dev-add'); return (await d.page.textContent('#dev-shown')).replace(/\s/g, ''); };
const seals = (d) => T(d, () => Object.keys(JSON.parse(localStorage.getItem('t034.passport')).seals));
const plot = (d) => T(d, () => { const g = window.__t034.garden.info(); return { kind: g.kind, planted: g.planted, days: g.days, shown: g.shown }; });
const pal = (d) => T(d, () => { const c = window.__t034.companion.info(); return { cid: c.cid, shown: c.shown, since: c.since, days: c.days }; });

const web = await device('Website', { viewport: { width: 1280, height: 800 } });
const ios = await device('iPhone', { ...devices['iPhone 14'], defaultBrowserType: undefined, deviceScaleFactor: 1 });
const droid = await device('Android', { ...devices['Pixel 7'], defaultBrowserType: undefined, deviceScaleFactor: 1 });

// ---- Monday, the computer
await web.open('2027-01-04');
check('Nothing is synced until the visitor asks', await T(web, () => localStorage.getItem('t034.sync') === null));
await T(web, () => { const a = window.__t034; a.garden.plant('lotus'); a.garden.tendToday(); a.companion.adopt('cat2', 'Mochi'); a.stopTests = true; });
// five seals by hand: the same function every practice calls when it is finished
await T(web, () => { const h = window.__t034.home.host; for (const k of ['do:bell', 'do:incense', 'do:tea', 'do:koi', 'do:meditate']) h.stamp(k); localStorage.setItem('t034.journal', JSON.stringify([{ id: 'j', text: 'MY PRIVATE WORDS', at: 1 }])); });
await T(web, () => window.__t034.home.get('devices').open());
const offer = await web.page.textContent('#dev-panel');
check('The offer shows what is really on this device', /Garden/.test(offer) && /Companion/.test(offer) && /Passport: \d+ seals/.test(offer) && !/Saved wisdom/.test(offer), offer.slice(0, 400));
await web.page.screenshot({ path: `${SHOTS}/devices-offer.png` });
const sent = []; web.page.on('request', (r) => { if (/\/api\/sync/.test(r.url())) sent.push(r.postData() ?? ''); });
await web.page.click('#dev-on'); check('Garden: planted on the website and saved on the server', await saved(web));
check('The private journal is never sent', sent.length > 0 && !sent.some((s) => s.includes('PRIVATE') || s.includes('journal')));
const first = await code(web), webSeals = await seals(web); await web.page.screenshot({ path: `${SHOTS}/devices-code.png` });
await web.close();

// ---- Tuesday, the iPhone
await ios.open('2027-01-05', { enter: false });
await ios.page.waitForSelector('#arr-restore'); await ios.page.evaluate(() => document.querySelector('#arr-restore').click());
await ios.page.fill('#dev-code', 'WRONGCOD'); await ios.page.click('#dev-find'); check('A wrong code is refused with an explanation', await until(() => T(ios, () => document.querySelector('#dev-bad').textContent.length > 20)));
await ios.page.fill('#dev-code', first.toLowerCase()); await ios.page.click('#dev-find'); await ios.page.waitForSelector('#dev-found li');
check('The phone shows what it found before anything changes', /Website/.test(await ios.page.textContent('#dev-found')) && await T(ios, () => localStorage.getItem('t034.garden') === null));
await ios.page.screenshot({ path: `${SHOTS}/devices-restore.png` });
await ios.page.click('#dev-find'); check('The phone then welcomes the same visitor home', await until(() => T(ios, () => /Website/.test(document.querySelector('#arr-home')?.textContent ?? ''))));
await ios.enter();
const g2 = await plot(ios), c2 = await pal(ios);
check('Garden: the same flower stands on the iPhone', g2.kind === 'lotus' && g2.planted === '2027-01-04' && String(g2.shown).startsWith('lotus:'), g2);
check('Companion: the same animal and name, with no second adoption', c2.cid === 'cat2' && c2.shown === 'Mochi' && c2.since === '2027-01-04', c2);
check('Passport: the website’s seals are there', webSeals.length >= 5 && await seals(ios).then((s) => webSeals.every((k) => s.includes(k))));
await T(ios, () => { const a = window.__t034, h = a.home.host; a.garden.tendToday(); a.companion.s.days.push('2027-01-05'); a.companion.save(); h.stamp('do:drum'); h.stamp('do:read'); });
const gap = await T(ios, () => document.querySelector('.top-right').getBoundingClientRect().left - document.querySelector('.top-left').getBoundingClientRect().right);
check('Phone: the two halves of the top bar do not overlap', gap >= 0, gap);
const touch = await T(ios, () => ({ joy: !document.querySelector('#joystick').hidden, sharp: !!window.__t034.renderer, inside: document.querySelector('#hud').getBoundingClientRect().width <= innerWidth }));
check('Phone: joystick shown, nothing wider than the screen', touch.joy && touch.inside, touch);
await T(ios, () => { const a = window.__t034, z = a.home.host; z.travel('bell'); });
const act = await until(() => T(ios, () => { const b = document.querySelector('#act-main'); const r = b.getBoundingClientRect(); return b.checkVisibility() && document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)?.closest('#act-main') && /bell/i.test(b.textContent) && b.textContent; })) || await T(ios, () => document.querySelector('#act-main').textContent);
check('Phone: beside the bell the thumb button offers the bell', /bell/i.test(String(act)), act); await ios.page.screenshot({ path: `${SHOTS}/devices-phone-bell.png` });
await T(ios, () => document.querySelector('#act-main').click()); check('Phone: and pressing it rings the bell', await until(() => T(ios, () => window.__t034.runner.spec?.id === 'bell')));
await T(ios, () => window.__t034.runner.stop(true));
check('Garden, companion and seals from the iPhone are saved', await saved(ios)); const second = await code(ios); await ios.close();

// ---- Wednesday, Android
await droid.open('2027-01-06', { enter: false }); await droid.page.waitForSelector('#arr-restore'); await droid.page.evaluate(() => document.querySelector('#arr-restore').click());
await droid.page.fill('#dev-code', second); await droid.page.click('#dev-find'); await droid.page.waitForSelector('#dev-found li'); await droid.page.click('#dev-find'); await until(() => T(droid, () => !!document.querySelector('#arr-home'))); await droid.enter();
const g3 = await plot(droid), c3 = await pal(droid), s3 = await seals(droid);
check('Garden: Android has the same flower with both days of care', g3.planted === '2027-01-04' && g3.days.join() === '2027-01-04,2027-01-05', g3);
check('Companion: Android has the same friend and the iPhone’s pat', c3.shown === 'Mochi' && c3.days.includes('2027-01-05'), c3);
check('Passport: five from the website and two from the iPhone make seven', ['do:bell', 'do:incense', 'do:tea', 'do:koi', 'do:meditate', 'do:drum', 'do:read'].every((k) => s3.includes(k)) && s3.filter((k) => k.startsWith('do:')).length === 7, s3);
check('Passport: a practice done again earns no second seal', await T(droid, () => window.__t034.home.host.stamp('do:bell') === false));
await T(droid, () => window.__t034.garden.tendToday());
// a change made without a connection waits, says so, and goes up once
droid.dead = true; await droid.ctx.setOffline(true); await T(droid, () => { window.__t034.home.host.stamp('do:candle'); window.__t034.home.get('devices').open(); });
check('Offline: the panel says plainly that the change is not on the server yet', await until(() => T(droid, () => ['offline', 'pending'].includes(document.querySelector('#dev-panel')?.dataset.status)), 40000));
check('Offline: the temple says the connection is interrupted', await until(() => T(droid, () => document.querySelector('#home-card').dataset.card === 'net'), 60000)); await droid.page.screenshot({ path: `${SHOTS}/devices-offline.png` });
droid.dead = false; await droid.ctx.setOffline(false); check('Back online: the waiting change is saved', await saved(droid)); check('Back online: the temple reconnects by itself and the notice goes', await until(() => T(droid, () => window.__t034.net.status === 'online' && document.querySelector('#home-card').dataset.card !== 'net'), 60000)); await droid.close();

// ---- Thursday, the computer again
await web.open('2027-01-07'); await until(() => T(web, () => window.__t034.garden.s.days.length === 3), 30000);
const g4 = await plot(web), s4 = await seals(web);
check('Garden: back on the website, one garden with every day of care', g4.planted === '2027-01-04' && g4.days.join() === '2027-01-04,2027-01-05,2027-01-06', g4);
check('Passport: the website has all of them, the offline one too', ['do:drum', 'do:read', 'do:candle'].every((k) => s4.includes(k)), s4);
check('The journal is still only on the website', await T(web, () => localStorage.getItem('t034.journal').includes('PRIVATE')));
// put away and taken up again
await T(web, () => { const a = window.__t034; a.home.host.travel('pond'); }); await new Promise((r) => setTimeout(r, 1500)); const at = await T(web, () => { const a = window.__t034; a.keepPlace(); return [a.controls.pos.x, a.controls.pos.z]; });
await web.page.goto(`${BASE}/?go=last`, { waitUntil: 'domcontentloaded' }); await web.page.waitForFunction(() => window.__t034?.joined, null, { timeout: 180000 });
const now = await T(web, () => [window.__t034.controls.pos.x, window.__t034.controls.pos.z]); check('Continue My Visit returns to the same spot', Math.hypot(at[0] - now[0], at[1] - now[1]) < 3, { at, now });
await T(web, () => window.__t034.home.act('home:phone:bare')); check('Buttons can be hidden for an unobstructed view, and come back', await T(web, () => getComputedStyle(document.querySelector('#actions')).display === 'none' && (document.querySelector('#btn-show').click(), getComputedStyle(document.querySelector('#actions')).display !== 'none')));
// everything can be deleted, and the other devices keep what they have
await T(web, () => window.__t034.home.get('devices').open()); await web.page.evaluate(() => { document.querySelector('#dev-forget').closest('details').open = true; document.querySelector('#dev-forget').click(); }); await web.page.evaluate(() => document.querySelector('#dev-forget').click());
check('Delete everything on the server: done, and this device keeps its garden', await until(() => T(web, () => localStorage.getItem('t034.sync') === null && JSON.parse(localStorage.getItem('t034.garden')).days.length === 3)));
await web.close();
for (const l of ['zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja']) { // the new screens in every language
  const c = await browser.newContext(), p = await c.newPage(); await p.goto(`${BASE}/?arrival=1&lang=${l}`, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('#arr-restore'); await p.evaluate(() => document.querySelector('#arr-restore').click());
  const s = await p.textContent('#arrival-box'); check(`The restore screen is translated: ${l}`, !/Restore|recovery key|dev\./i.test(s), s.slice(0, 120)); await c.close();
}
for (const d of [web, ios, droid]) check(`No errors on the ${d.label}`, d.errors.length === 0, d.errors);
await browser.close(); const bad = results.filter((r) => !r.ok).length; console.log(`\n${results.length - bad}/${results.length} passed`); process.exit(bad ? 1 : 0);
