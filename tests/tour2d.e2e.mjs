// The 2D tour's moving practices (/tour/): koi, garden, tea, pagoda, arhats, drum, virtual guide, journal, lamps.
// Every one is tried with a click and with the keyboard, and its picture must really change while it happens.
// Called from tests/e2e.mjs with its helpers (or alone: node tests/tour2d.e2e.mjs http://localhost:8787).
import { createHash } from 'node:crypto';

const NAV = { waitUntil: 'domcontentloaded', timeout: 90000 };
const PATHS = { en: '/tour/', 'zh-Hans': '/tour/zh-hans/', 'zh-Hant': '/tour/zh-hant/', ms: '/tour/ms/', ko: '/tour/ko/', ja: '/tour/ja/' };
const SCENES = { koi: 'pond', garden: 'garden', tea: 'tea', walk: 'pagoda', arhats: 'arhats', drum: 'drum', ask: 'guest', journal: 'reflection', lamps: 'lamps' };

export async function tour2dChecks({ browser, check, until, BASE }) {
  const errs = [];
  async function open(path, opts = {}, seed = {}, lamps) {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 900 }, ...opts });
    const p = await ctx.newPage(); p.setDefaultTimeout(60000);
    p.on('pageerror', (e) => errs.push(e.message));
    if (lamps) await p.route('**/api/lamps**', lamps);
    await p.addInitScript((s) => { for (const [k, v] of Object.entries(s)) if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); }, seed);
    await p.goto(BASE + path, NAV);
    await until(() => p.evaluate(() => !!window.__tour), 30000);
    return p;
  }
  const box = (id) => `#p-${SCENES[id]} [data-scene="${id}"]`;
  /** a fingerprint of the picture's own pixels */
  const picture = async (p, id) => createHash('md5').update(await p.evaluate((s) => document.querySelector(s + ' canvas').toDataURL(), box(id))).digest('hex');
  const seal = (p, k) => p.evaluate((x) => !!JSON.parse(localStorage.getItem('t034.passport') ?? '{}').seals?.['do:' + x], k);
  const said = (p, id) => p.evaluate((s) => { const r = document.querySelector(s + ' .result'); return r && !r.hidden ? r.textContent : ''; }, box(id));
  const data = (p, id, k) => p.evaluate(([s, x]) => document.querySelector(s + ' canvas').dataset[x] ?? '', [box(id), k]);
  const press = (p, id, sel, keys) => (keys ? p.focus(`${box(id)} ${sel}`).then(() => p.keyboard.press('Enter')) : p.click(`${box(id)} ${sel}`));

  /** all nine, by mouse or by keyboard; with reduced motion the still pictures must change too */
  async function all(p, keys) {
    const r = {};
    // koi: food on the water, eaten piece by piece, then the words and the seal
    let a = await picture(p, 'koi'); await press(p, 'koi', 'button', keys);
    const food = Number(await data(p, 'koi', 'food')); let less = false;
    const ate = await until(async () => { const n = Number(await data(p, 'koi', 'food')); less ||= n > 0 && n < food; return n === 0; }, 60000, 60);
    r.koi = food === 10 && less && ate && Number(await data(p, 'koi', 'eaten')) === 10 && a !== (await picture(p, 'koi')) && /10/.test(await said(p, 'koi')) && (await seal(p, 'koi'));

    // tea: five steps, each pressed by the visitor, none skipped by an impatient second press
    const looks = new Set([await picture(p, 'tea')]); let order = true;
    for (let i = 1; i <= 5; i++) { await press(p, 'tea', 'button', keys); await p.evaluate((s) => document.querySelector(s + ' button').click(), box('tea')); order &&= !!(await until(async () => (await data(p, 'tea', 'step')) === String(i), 40000, 80)); looks.add(await picture(p, 'tea')); }
    r.tea = order && looks.size === 6 && (await seal(p, 'tea'));
    r.teaWhy = { order, looks: looks.size };

    // pagoda: one press is a few steps; holding goes on until released; three laps complete it
    a = await picture(p, 'walk'); await press(p, 'walk', '[data-w="go"]', keys);
    await until(async () => Number(await data(p, 'walk', 'gone')) > 0.07, 15000, 60); await p.waitForTimeout(900);
    const once = Number(await data(p, 'walk', 'gone'));
    if (keys) { await p.focus(`${box('walk')} [data-w="go"]`); await p.keyboard.down('Enter'); } else { await p.hover(`${box('walk')} [data-w="go"]`); await p.mouse.down(); }
    await until(async () => Number(await data(p, 'walk', 'gone')) > once + 0.2, 30000, 60);
    if (keys) await p.keyboard.up('Enter'); else await p.mouse.up();
    await p.waitForTimeout(1500); const rest = await data(p, 'walk', 'gone'); await p.waitForTimeout(900);
    const stops = rest === (await data(p, 'walk', 'gone')), moved = a !== (await picture(p, 'walk')), early = await seal(p, 'circum');
    await press(p, 'walk', '[data-w="auto"]', keys);
    const laps = await until(() => seal(p, 'circum'), 120000, 200);
    r.walk = once > 0.07 && once < 0.13 && stops && moved && !early && laps && (await data(p, 'walk', 'lap')) === '3';
    r.walkWhy = { once, rest, stops, moved, early, laps };

    // arhats: a wrong age is explained; age 20 from the first ends at the second (18 + 2); choosing one works
    await p.fill(`${box('arhats')} input`, '0'); await press(p, 'arhats', '[data-a="count"]', keys); const refused = /120/.test(await said(p, 'arhats')) && !(await seal(p, 'arhats'));
    a = await picture(p, 'arhats'); await p.fill(`${box('arhats')} input`, '20'); await press(p, 'arhats', '[data-a="count"]', keys);
    const counting = await until(async () => Number(await data(p, 'arhats', 'lit')) >= 3, 15000, 50); const mid = await picture(p, 'arhats');
    const reached = await until(async () => /20/.test(await said(p, 'arhats')), 40000, 100);
    const at20 = await data(p, 'arhats', 'lit');
    await p.selectOption(`${box('arhats')} select`, '7'); await press(p, 'arhats', '[data-a="meet"]', keys);
    const met = await until(async () => (await data(p, 'arhats', 'lit')) === '7' && /7/.test(await said(p, 'arhats')), 15000, 100);
    r.arhats = refused && counting && mid !== a && reached && at20 === '2' && met && (await seal(p, 'arhats'));

    // drum: the hide moves after each blow and comes to rest; the third earns the seal
    const still = await picture(p, 'drum'); let shakes = true;
    for (let i = 1; i <= 3; i++) { await press(p, 'drum', 'button', keys); shakes &&= !!(await until(async () => (await data(p, 'drum', 'beats')) === String(i), 15000, 40)) && (await picture(p, 'drum')) !== still; }
    r.drum = shakes && (await seal(p, 'drum')) && !!(await until(async () => (await picture(p, 'drum')) === still, 20000, 200));

    // garden: plant, water once, and the button goes away until tomorrow
    a = await picture(p, 'garden');
    if (keys) { await p.focus(`${box('garden')} input[value="lotus"]`); await p.keyboard.press('ArrowDown'); } else await p.click(`${box('garden')} label:has(input[value="chrysanthemum"])`);
    await p.selectOption('#g2-ded', 'family'); await press(p, 'garden', '.controls .btn', keys);
    const planted = await p.evaluate(() => JSON.parse(localStorage.getItem('t034.garden')));
    if (keys) await p.keyboard.press('Enter'); else await p.click(`${box('garden')} .row .btn:not(.ghost)`); // the keyboard is already on "Water it"
    const grew = await until(async () => (await data(p, 'garden', 'stage')) === '1', 20000, 100);
    const g = await p.evaluate(() => JSON.parse(localStorage.getItem('t034.garden')));
    r.garden = planted.kind === 'chrysanthemum' && planted.ded === 'family' && planted.days.length === 0 && grew && g.days.length === 1 && g.days[0] === g.planted && a !== (await picture(p, 'garden')) && (await seal(p, 'garden')) && (await p.locator(`${box('garden')} .row .btn:not(.ghost)`).count()) === 0;

    // the guide: labelled, answers, and leads to a place
    await press(p, 'ask', '[data-q="2"]', keys);
    r.ask = !!(await until(() => p.evaluate((s) => document.querySelector(s + ' .say.guide a')?.getAttribute('href') === '#p-bell', box('ask')), 10000)) && (await seal(p, 'ask'));
    await press(p, 'ask', '[data-q="next"]', keys);
    r.ask &&= !!(await until(() => p.evaluate((s) => document.querySelectorAll(s + ' .say.guide a').length === 2, box('ask')), 10000));

    // the journal: add two, change one, delete one (with a second press)
    const J = () => p.evaluate(() => JSON.parse(localStorage.getItem('t034.journal') ?? '[]').map((e) => e.text));
    for (const x of ['First note', 'Second note']) { await p.fill(`${box('journal')} textarea`, x); await press(p, 'journal', '[data-j="save"]', keys); }
    const two = (await J()).join() === 'Second note,First note';
    await press(p, 'journal', '.entries li:first-child button:nth-child(1)', keys); await p.fill(`${box('journal')} .entries textarea`, 'Second note, changed'); await press(p, 'journal', '.entries li:first-child .btn:nth-child(1)', keys);
    const changed = (await J())[0] === 'Second note, changed';
    const del = '.entries li:last-child button:nth-child(2)'; await press(p, 'journal', del, keys); const asked = (await J()).length === 2; await press(p, 'journal', del, keys);
    r.journal = two && changed && asked && (await J()).join() === 'Second note, changed' && !!(await until(async () => (await p.locator(`${box('journal')} .entries li`).count()) === 1, 5000));

    // a lamp: the flame, and the count exactly as the server gives it
    a = await picture(p, 'lamps'); await press(p, 'lamps', 'button', keys);
    const mine = await until(async () => (await data(p, 'lamps', 'mine')) === '1' && !!(await said(p, 'lamps')), 20000, 100);
    r.lamps = mine && a !== (await picture(p, 'lamps'));
    return r;
  }
  const NINE = Object.keys(SCENES), ok = (r) => NINE.every((k) => r[k]);

  // ---- with a mouse; the shared lamp count comes from a stand-in for GET/POST /api/lamps
  let today = 41; const posts = [];
  const lampApi = async (route) => {
    const q = route.request(); if (q.method() === 'POST') { posts.push({ body: q.postDataJSON(), owner: q.headers()['x-owner'] ?? '' }); today++; }
    await route.fulfill({ json: { today } });
  };
  const p = await open('/tour/', {}, {}, lampApi);
  const m = await all(p, false);
  check('2D tour: all nine moving practices work with a mouse, their pictures change, and seals are earned', ok(m), JSON.stringify(m));
  const lamp = await p.evaluate((s) => document.querySelector(s + ' .count').textContent, box('lamps'));
  check('2D tour: lighting a lamp sends the dedication and shows the genuine shared count', posts.length === 1 && posts[0].body.temple === 'the034' && posts[0].body.ded === 'all' && posts[0].owner.length > 10 && /\b42\b/.test(lamp), JSON.stringify({ posts: posts.map((x) => x.body), lamp }));
  const label = await p.textContent(`${box('ask')} > p.small`);
  check('2D tour: the guide is labelled automated, not a real monk', /automated/i.test(label) && /not a real monk/i.test(label), label);
  const tapped = await p.evaluate((s) => { const c = document.querySelector(s + ' canvas'); c.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = c.getBoundingClientRect(); c.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + r.width / 4, clientY: r.top + r.height / 2 })); return c.dataset.food; }, box('koi'));
  check('2D tour: tapping the water drops food there', tapped === '10', tapped);
  const kept = await p.evaluate(() => ['t034.garden', 't034.journal', 't034.passport'].map((k) => localStorage.getItem(k)));
  await p.reload(NAV); await until(() => p.evaluate(() => !!window.__tour), 30000);
  const back = await p.evaluate(([g, j]) => ({ kind: document.querySelector(g + ' canvas').dataset.kind, stage: document.querySelector(g + ' canvas').dataset.stage, notes: [...document.querySelectorAll(j + ' .entries .text')].map((x) => x.textContent).join(), seals: window.__tour.count() }), [box('garden'), box('journal')]);
  check('2D tour: a reload keeps the garden, the journal and the seals', back.kind === 'chrysanthemum' && back.stage === '1' && back.notes === 'Second note, changed' && back.seals >= 7 && kept.every(Boolean), JSON.stringify(back));
  await p.context().close();

  // ---- with the keyboard only, and no lamp endpoint: the page must say so and still light the visitor's lamp
  const k = await open('/tour/', {}, {}, (r) => r.fulfill({ status: 404, json: { error: 'not found' } }));
  const kr = await all(k, true);
  check('2D tour: all nine work with the keyboard alone', ok(kr), JSON.stringify(kr));
  const off = await k.evaluate((s) => ({ text: document.querySelector(s + ' .count').textContent, shared: document.querySelector(s + ' canvas').dataset.shared }), box('lamps'));
  check('2D tour: without the shared count it says so and invents no number', /not available/.test(off.text) && off.shared === '' && !/\d/.test(off.text), JSON.stringify(off));
  await k.context().close();

  // ---- reduced motion: nothing moves on its own, yet every practice still shows its changes
  const q = await open('/tour/', { reducedMotion: 'reduce' }, {}, lampApi);
  await q.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), box('koi')); await q.waitForTimeout(500);
  const s1 = await picture(q, 'koi'); await q.waitForTimeout(1500); const calm = s1 === (await picture(q, 'koi'));
  const qr = await all(q, false);
  check('2D tour: with reduced motion nothing moves by itself and all nine still work', calm && ok(qr), JSON.stringify({ calm, ...qr }));
  await q.context().close();

  // ---- the garden follows the 3D temple's rules over several days: a plant from the 3D temple, ready on its fourth day
  const day = (n) => new Date(Date.now() + 8 * 3600e3 - n * 86400e3).toISOString().slice(0, 10);
  const f = await open('/tour/', {}, { 't034.garden': { kind: 'peony', ded: 'unwell', days: [day(9), day(5), day(1)], offered: 2, lastOffer: null, planted: day(9) } });
  const early = await f.locator(`${box('garden')} .row .btn:not(.ghost)`).count();
  await f.click(`${box('garden')} .row .btn:not(.ghost)`); await until(async () => (await data(f, 'garden', 'stage')) === '4', 20000);
  await f.click(`${box('garden')} .row .btn:not(.ghost)`); await until(() => seal(f, 'gardenOffer'), 20000);
  const fg = await f.evaluate(() => JSON.parse(localStorage.getItem('t034.garden')));
  const again = await f.locator(`${box('garden')} .row .btn:not(.ghost)`).count();
  await f.click(`${box('garden')} .row .ghost`); const safe = await f.evaluate(() => JSON.parse(localStorage.getItem('t034.garden')).kind); await f.click(`${box('garden')} .row .ghost`);
  const cleared = await f.evaluate(() => JSON.parse(localStorage.getItem('t034.garden')));
  check('2D tour: a garden begun in 3D flourishes on its fourth day, is offered once a day, and is cleared only on a second press', early === 1 && fg.offered === 3 && fg.lastOffer === day(0) && fg.days.length === 4 && again === 0 && safe === 'peony' && cleared.kind === null && cleared.offered === 3, JSON.stringify({ early, fg, again, safe, cleared }));
  await f.context().close();

  // ---- every language: all nine present, no missing word, nothing in English by mistake; on a phone nothing overflows
  const langs = {};
  for (const [l, path] of Object.entries(PATHS)) {
    const x = await open(path, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, {}, lampApi);
    await x.tap(`${box('drum')} button`); await until(async () => !!(await said(x, 'drum')), 20000);
    await x.tap(`${box('ask')} [data-q="1"]`); await until(() => x.evaluate((s) => !!document.querySelector(s + ' .say.guide p'), box('ask')), 10000);
    langs[l] = await x.evaluate(([boxes, drum]) => {
      const all = boxes.map((s) => document.querySelector(s)), text = all.map((b) => b?.textContent ?? '').join(' ') + all.map((b) => b?.querySelector('canvas')?.getAttribute('aria-label') ?? '').join(' ');
      const small = all.flatMap((b) => [...b.querySelectorAll('button, select, input, textarea, .kinds label')]).filter((e) => e.type !== 'radio' && (e.offsetHeight < 44 || e.offsetWidth < 44)).map((e) => e.textContent.slice(0, 20) + e.offsetWidth + 'x' + e.offsetHeight);
      return { n: all.filter(Boolean).length, raw: text.match(/\b(t2|garden|ask|koi|coop|journal|mod|home|act|done|action)\.[a-zA-Z0-9.]+|\{\w+\}|undefined/g), small, fits: document.documentElement.scrollWidth <= innerWidth + 1, beat: document.querySelector(drum + ' .result').textContent };
    }, [NINE.map(box), box('drum')]);
    await x.context().close();
  }
  const vals = Object.values(langs);
  check('2D tour: six languages on a phone: nine practices, every word present, 44 px targets, no sideways scrolling', vals.every((v) => v.n === 9 && !v.raw && !v.small.length && v.fits) && new Set(vals.map((v) => v.beat)).size >= 5, JSON.stringify(langs));
  check('2D tour: no JavaScript errors in the moving practices', errs.length === 0, errs.join(' | '));
}

if (process.argv[1]?.endsWith('tour2d.e2e.mjs')) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch(); let bad = 0;
  const until = async (fn, ms = 15000, step = 250) => { const end = Date.now() + ms * (process.env.CI ? 2 : 1); let v; while (!(v = await fn()) && Date.now() < end) await new Promise((r) => setTimeout(r, step)); return v; };
  await tour2dChecks({ browser, until, BASE: process.argv[2] ?? 'http://localhost:8787', check: (n, ok, d = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok ? '' : '  ' + d}`); } });
  await browser.close(); process.exit(bad ? 1 : 0);
}
