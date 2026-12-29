// End-to-end verification of the running temple (client + server).
// Usage: start the server (npm start) then `npm test`. BASE_URL overrides the target.
// Writes tests/results.json and screenshots to tests/screenshots/.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { HKO, KNOWN } from './lunar-dates.mjs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
import { roomsChecks } from './rooms.e2e.mjs';
import { homeChecks } from './home.e2e.mjs';
import { gardenChecks } from './garden.e2e.mjs';
import { tour2dChecks } from './tour2d.e2e.mjs';
import { companionChecks } from './companion.e2e.mjs';
import { calmChecks } from './calm.e2e.mjs';
import { joinedChecks } from './joined.e2e.mjs';
import { cameraChecks } from './camera.e2e.mjs';
import { familyChecks } from './family.e2e.mjs';
import { patientClicks, restOthers } from './patient.mjs';

const BASE = process.env.BASE_URL ?? 'http://localhost:8787';
const SHOTS = 'tests/screenshots';
fs.mkdirSync(SHOTS, { recursive: true });
const results = [];
// Poll until fn() is truthy or the time runs out (CI machines render far more slowly).
// GitHub's machines differ by up to 60% in speed, so waits are twice as long there; a passing check never waits longer.
const until = async (fn, ms = 15000, step = 250) => { const end = Date.now() + ms * (process.env.CI ? 2 : 1); let v; while (!(v = await fn()) && Date.now() < end) await new Promise((res) => setTimeout(res, step)); return v; };
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok, detail: String(detail).slice(0, 300) }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + String(detail).slice(0, 160) : ''}`); };

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
// every page may be slow on CI's software renderer, not only the main visitors' (CI #72: a later page took over 30 s to open)
{ const open = browser.newContext.bind(browser); browser.newContext = async (o) => { const c = await open(o); c.setDefaultTimeout(120000); if (process.env.CI) patientClicks(c); return c; }; }

async function visitor(name, prefs = {}, ctxOpts = { viewport: { width: 1280, height: 800 } }, lang = 'en', query = '', storage = {}) {
  const ctx = await browser.newContext(ctxOpts);
  ctx.setDefaultTimeout(90000); // CI's software renderer can keep a page busy past Playwright's 30 s (CI #67: a second visitor's name field)
  const page = await ctx.newPage();
  // The temple's own time advances by at most a tenth of a second per picture drawn. On the CI's slow software renderer a pause of half a second may
  // see no picture at all, so there a pause also waits for the pictures it stands for (at most 2.5 s more; whole-second polling loops are left alone).
  if (process.env.CI) { const pause = page.waitForTimeout.bind(page); page.waitForTimeout = async (ms) => { await pause(ms); if (ms !== 1000) await Promise.race([page.evaluate((n) => new Promise((done) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : done()); f(); }), Math.ceil(ms / 100) + 1).catch(() => {}), new Promise((r) => setTimeout(r, 2500))]); }; }
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // 4xx responses are deliberately provoked by the negative security tests
  page.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  await page.goto(`${BASE}/?lang=${lang}${query}`, { timeout: 90000 });
  // Visitors default to medium graphics so the checks cover shadows etc.; pass quality: undefined to let the device decide.
  // The welcome tour is marked as seen (it is tested on its own below) so it never covers buttons the tests click.
  await page.evaluate(([n, p, s]) => { localStorage.setItem('t034.prefs', JSON.stringify({ name: n, time: 'day', quality: 'medium', ...p })); localStorage.setItem('t034.lang', 'en'); localStorage.setItem('t034.oriented', '1'); localStorage.setItem('t034.rituals', '{"off":true}'); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, [name, prefs, storage]);
  await page.reload({ timeout: 90000 });
  await page.fill('#entry-name', name);
  await page.evaluate(() => document.querySelector('#entry-go').click());
  // the temple must have finished building before a test touches it (slow or busy machines take a while)
  await page.waitForFunction(() => window.__t034?.controls, null, { timeout: 120000 }).catch(() => {});
  await page.waitForFunction(() => window.__t034?.net?.status === 'online', null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(1500);
  return { ctx, page, errors };
}
const T = (page, fn, arg) => page.evaluate(fn, arg);
// the 2D tour is light, but on CI it shares a software renderer with the open 3D pages: wait for its content, longer
const TOUR_NAV = { waitUntil: 'domcontentloaded', timeout: 90000 };
// screenshots are evidence for people, not checks: a slow CI frame must not abort the whole run
const snap = (page, path) => page.screenshot({ path, timeout: 90000 }).catch((e) => console.log(`(screenshot skipped: ${path}: ${e.message.split('\n')[0]})`));
const brightness = (page) => T(page, () => {
  const a = window.__t034; a.renderer.render(a.world.scene, a.camera);
  const gl = a.renderer.getContext(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  const px = new Uint8Array(4 * 16); let s = 0, n = 0;
  for (const [fx, fy] of [[0.5, 0.3], [0.5, 0.7], [0.2, 0.5], [0.8, 0.5]]) { gl.readPixels(Math.floor(w * fx), Math.floor(h * fy), 2, 2, gl.RGBA, gl.UNSIGNED_BYTE, px); for (let i = 0; i < 16; i += 4) { s += px[i] + px[i + 1] + px[i + 2]; n += 3; } }
  return s / n;
});
const teleport = (page, zoneId) => T(page, (id) => { const a = window.__t034; const z = a.world.cfg.zones.find((z) => z.id === id); const [x, zz] = z.stand ?? [z.center[0], z.center[1] + Math.min(5, z.radius - 1)]; const f = z.face ?? z.center; a.controls.teleport(x, zz, Math.atan2(f[0] - x, f[1] - zz)); }, zoneId);
// axe-core accessibility audit (PL-07): serious and critical violations in the page, or in one part of it
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const audit = async (page, scope) => { await page.evaluate(AXE); return page.evaluate((s) => window.axe.run(s ? document.querySelector(s) : document, { resultTypes: ['violations'] }).then((r) => r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)), scope); };
const clickAction = (page, id) => page.click(`#actions button[data-a="${id}"]`);
// in-page click once the element exists: Playwright's pointer click waits for stable frames,
// which CI's software renderer may not give for 30 s after a load (CI #54, #55, #59)
const tapIn = async (page, sel, ms = 60000) => { await page.waitForSelector(sel, { state: 'attached', timeout: ms }); await page.evaluate((s) => document.querySelector(s).click(), sel); };
const state = (page) => T(page, () => { const a = window.__t034; return { zone: a.zone?.id, pose: a.me.pose, act: a.runner.spec?.id ?? null, st: a.runner.state, count: a.runner.count, pos: a.controls.pos.toArray() }; });

try {
  // ------------------------------------------------------------------ boot
  const A = await visitor('Tester A');
  const sA = await state(A.page);
  check('Boot: enters temple and spawns at gate', sA.zone === 'entrance', JSON.stringify(sA));
  check('Boot: connected to multiplayer server', await T(A.page, () => window.__t034.net.status === 'online'));
  check('Render: scene is not black at spawn (day)', (await brightness(A.page)) > 60, `avg=${(await brightness(A.page)).toFixed(0)}`);
  const perf = await T(A.page, () => ({ calls: window.__t034.renderer.info.render.calls, tris: window.__t034.renderer.info.render.triangles }));
  check('Render: draw calls under 1000', perf.calls < 1000, JSON.stringify(perf));
  // an instanced model drawing more copies than it stored reads stray data (once: a white line from the dragon to the hall floor)
  await A.page.waitForTimeout(300); // let animated models (the dragon's mane) run their update
  const overDrawn = await T(A.page, () => { const bad = []; window.__t034.world.scene.traverse((o) => { if (o.isInstancedMesh && o.count > o.instanceMatrix.count) bad.push(`${o.geometry.type} ${o.count}/${o.instanceMatrix.count}`); }); return bad; });
  check('Render: no instanced model draws more copies than it holds', overDrawn.length === 0, overDrawn.join(', ') || 'all within capacity');
  const boot = await T(A.page, () => ({ log: window.__t034.boot.log, entryHidden: document.querySelector('#entry').hidden, loadingHidden: document.querySelector('#entry-loading').hidden, q: window.__t034.boot.quality, reason: window.__t034.boot.reason }));
  const rising = boot.log.length >= 5 && boot.log.every((v, i) => i === 0 || v >= boot.log[i - 1]) && boot.log.at(-1) === 100;
  check('Loading: progress bar rises step by step to 100% and then hides', rising && boot.entryHidden && boot.loadingHidden, JSON.stringify({ ...boot, log: boot.log.length + ' steps, last ' + boot.log.at(-1) }));
  check('Quality: a visitor\'s own choice is kept', boot.q === 'medium' && boot.reason === 'chosen', JSON.stringify(boot));
  await snap(A.page, `${SHOTS}/01-spawn-day.png`);

  // ------------------------------------------------------------------ environments
  for (const z of ['lanterns', 'incense', 'bell', 'pagoda', 'mainHall', 'mahavira', 'guanyin', 'meditation', 'library', 'memorial', 'reflection', 'quarters', 'pond', 'tea', 'bamboo', 'waterfall', 'summit']) {
    await teleport(A.page, z); await A.page.waitForTimeout(900);
    await until(async () => (await state(A.page)).zone === z, 8000);
    const s = await state(A.page); const b = await brightness(A.page);
    // indoor halls are lit warmer and dimmer than the open grounds (verified visually); outdoor scenes must be bright
    const indoor = ['mainHall', 'mahavira', 'guanyin', 'meditation', 'library', 'memorial'].includes(z);
    check(`Environment: ${z} reachable & visible`, s.zone === z && b > (indoor ? 15 : 25), `zone=${s.zone} brightness=${b.toFixed(0)}${indoor ? ' (indoor)' : ''}`);
    await snap(A.page, `${SHOTS}/zone-${z}.png`);
  }

  // ------------------------------------------------------------------ movement & collision
  await teleport(A.page, 'incense');
  const p0 = (await state(A.page)).pos;
  // hold S until the avatar has moved (slow CI machines render only a few frames per second)
  await A.page.keyboard.down('s');
  await until(async () => { const p = (await state(A.page)).pos; return Math.hypot(p[0] - p0[0], p[2] - p0[2]) > 1.5; }, 6000, 200);
  await A.page.keyboard.up('s');
  const p1 = (await state(A.page)).pos;
  check('Controls: S key walks the avatar backwards', Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) > 1.5, `moved ${Math.hypot(p1[0] - p0[0], p1[2] - p0[2]).toFixed(2)} m`);
  const blocked = await T(A.page, () => { const w = window.__t034.world; const [x, z] = w.collide(0, 28); return Math.hypot(x, z - 28); });
  check('Collision: cannot stand inside incense burner', blocked > 2, `pushed out ${blocked.toFixed(2)} m`);
  await T(A.page, () => window.__t034.controls.teleport(0, 40, Math.PI));
  await A.page.mouse.click(640, 300);
  await until(async () => { const p = (await state(A.page)).pos; return Math.hypot(p[0], p[2] - 40) > 1; }, 6000, 200);
  const p2 = (await state(A.page)).pos;
  check('Controls: click-to-move walks toward clicked point', Math.hypot(p2[0], p2[2] - 40) > 1, JSON.stringify(p2.map((v) => +v.toFixed(1))));
  // Path-finding: from the incense courtyard to behind the main hall (straight line is blocked by the hall).
  await T(A.page, () => { const c = window.__t034.controls; c.teleport(0, 20, Math.PI); c.walkTo(0, -12); });
  let pf = null;
  // walking is frame-stepped (max 0.1 s per frame), so at CI's ~2 fps it runs ~5x slower than real time: allow 5 min
  for (let i = 0; i < 500; i++) { await A.page.waitForTimeout(1000); pf = await T(A.page, () => { const c = window.__t034.controls; return [c.pos.x, c.pos.z, !!c.target]; }); if (!pf[2]) break; }
  check('Controls: walking routes around the main hall', Math.hypot(pf[0], pf[1] + 12) < 1, JSON.stringify(pf.slice(0, 2).map((v) => +v.toFixed(1))));
  // regression: starting wedged in the corner between two hall walls must not stop the walk
  await T(A.page, () => { const c = window.__t034.controls; c.teleport(11.4, 8.4, Math.PI); c.walkTo(0, -12); });
  for (let i = 0; i < 400; i++) { await A.page.waitForTimeout(1000); pf = await T(A.page, () => { const c = window.__t034.controls; return [c.pos.x, c.pos.z, !!c.target]; }); if (!pf[2]) break; }
  check('Controls: slides out of a wall corner instead of stopping', Math.hypot(pf[0], pf[1] + 12) < 1, JSON.stringify(pf.slice(0, 2).map((v) => +v.toFixed(1))));
  await A.page.keyboard.press('v');
  check('Camera: V toggles first person', await T(A.page, () => window.__t034.controls.firstPerson));
  await A.page.keyboard.press('v');

  // ------------------------------------------------------------------ rituals
  await teleport(A.page, 'incense'); await A.page.waitForTimeout(600);
  const sticks0 = await T(A.page, () => window.__t034.world.scene.children.find((g) => g.children?.some?.((c) => c.userData?.dynamic && c.children?.length > 5))?.children.length ?? 0);
  await clickAction(A.page, 'incense'); await A.page.waitForTimeout(800);
  const inc = await state(A.page);
  check('Ritual: incense offering starts with incense pose', inc.act === 'incense' && ['incense', 'palms', 'bow'].includes(inc.pose), JSON.stringify(inc));
  await A.page.waitForFunction(() => !window.__t034.runner.spec, null, { timeout: 60000 }).catch(() => {});
  check('Ritual: incense completes', (await state(A.page)).act === null);

  await teleport(A.page, 'bell'); await A.page.waitForTimeout(500);
  await clickAction(A.page, 'bell'); await A.page.waitForTimeout(1500);
  const bell = await state(A.page);
  check('Ritual: bell ringing counts strokes', bell.act === 'bell' && bell.count >= 1 && bell.pose === 'bell', JSON.stringify(bell));
  await A.page.click('#act-stop');

  await clickAction(A.page, 'beads108'); await A.page.waitForTimeout(300);
  for (let i = 0; i < 5; i++) await A.page.click('#act-tap');
  const beads = await state(A.page);
  const beadsUi = await T(A.page, () => document.querySelectorAll('#act-beads i.on').length);
  check('Ritual: 108 prayer beads advance by tap and show bead ring', beads.act === 'beads' && beads.count >= 5 && beadsUi >= 5, `count=${beads.count} ui=${beadsUi}`);
  await A.page.click('#act-pause');
  const paused = await state(A.page);
  await A.page.waitForTimeout(2000);
  const paused2 = await state(A.page);
  check('Ritual: pause holds the count', paused.st === 'paused' && paused2.count === paused.count, `${paused.count}->${paused2.count}`);
  await A.page.click('#act-pause');
  check('Ritual: resume continues', (await state(A.page)).st === 'running');
  await A.page.click('#act-stop');
  check('Ritual: stop ends activity', (await state(A.page)).act === null);

  await teleport(A.page, 'mainHall'); await A.page.waitForTimeout(500);
  await clickAction(A.page, 'prostrate108'); await A.page.waitForTimeout(800);
  const poses = new Set();
  await until(async () => { poses.add((await state(A.page)).pose); return poses.has('prostrate') && poses.has('kneel'); }, 60000, 100);
  check('Ritual: 108 prostrations cycle stand→kneel→prostrate', poses.has('prostrate') && poses.has('kneel'), [...poses].join(','));
  await snap(A.page, `${SHOTS}/ritual-prostration.png`);
  await A.page.click('#act-stop');

  await clickAction(A.page, 'woodfish');
  let wf = await state(A.page);
  await until(async () => { wf = await state(A.page); return wf.count >= 2; }, 20000, 400);
  check('Ritual: wooden fish keeps rhythm', wf.act === 'woodfish' && wf.count >= 2 && wf.pose === 'woodfish', JSON.stringify(wf));
  await A.page.click('#act-stop');

  // the candle ritual is 4 s of real time after a short walk to the kneeling spot; wait for the flames, not a fixed time
  const flames = () => T(A.page, () => { let n = 0; window.__t034.world.scene.traverse((o) => { if (o.material?.color?.getHex?.() === 0xffc35a && o.visible) n++; }); return n; });
  await clickAction(A.page, 'candle');
  await until(async () => (await flames()) >= 4, 30000, 500);
  const lit = await flames();
  check('Ritual: candle lighting lights the altar', lit >= 4, `flames visible=${lit}`);

  // ------------------------------------------------------------------ Phase 2: 大雄宝殿 Main Buddha Hall, hall lighting, dougong
  const inv = await T(A.page, () => window.__t034.world.inventory);
  const triad = inv.buddhaTriad ?? {};
  check('Main Buddha Hall: three Buddhas on the lotus dais, Shakyamuni in the centre', JSON.stringify(triad.buddhas) === JSON.stringify(['amitabha', 'shakyamuni', 'bhaisajya']), JSON.stringify(triad));
  const halls = Object.entries(inv).filter(([, v]) => v.type === 'hall');
  const plain = halls.filter(([k, v]) => !['雲水寮', '素食堂', '客堂', '茶室'].includes(k) && !(v.dougong > 0)).map(([k]) => k);
  check('Architecture: dougong brackets under every temple hall\'s eaves, two tiers on the Main Buddha Hall', plain.length === 0 && inv['大雄寶殿']?.dougong >= 60, JSON.stringify(halls.map(([k, v]) => [k, v.dougong ?? 0])));
  const added = (inv['大雄寶殿']?.tris ?? 0) + (triad.tris ?? 0) + (inv.mahaviraAltar?.tris ?? 0);
  check('Main Buddha Hall: hall, Buddhas and altar stay within the triangle budget', added > 10000 && added < 45000, `triangles=${added}`);
  // walk in from the reflection courtyard: the route must find the terrace steps between the balustrades
  await T(A.page, () => { const c = window.__t034.controls; c.teleport(0, -13.5, Math.PI); c.walkTo(0, -34); });
  let mh = null;
  for (let i = 0; i < 320; i++) { await A.page.waitForTimeout(1000); mh = await T(A.page, () => { const c = window.__t034.controls; return [c.pos.x, c.pos.z, !!c.target]; }); if (!mh[2]) break; }
  check('Main Buddha Hall: walking from the courtyard climbs the steps into the hall', Math.hypot(mh[0], mh[1] + 34) < 1.2, JSON.stringify(mh.slice(0, 2).map((v) => +v.toFixed(1))));
  await teleport(A.page, 'mahavira');
  await until(async () => (await T(A.page, () => window.__t034.world.indoorFill.intensity)) > 0.4, 10000, 300);
  const lookMH = await T(A.page, () => { const w = window.__t034.world; return { room: w.room?.color, light: w.interiorLight.color.getHex(), fill: +w.indoorFill.intensity.toFixed(2), calls: window.__t034.renderer.info.render.calls }; });
  await teleport(A.page, 'meditation');
  await until(async () => (await T(A.page, () => window.__t034.world.room?.color)) !== lookMH.room, 10000, 300);
  const lookMed = await T(A.page, () => { const w = window.__t034.world; return { room: w.room?.color, light: w.interiorLight.color.getHex() }; });
  check('Halls: each hall has its own interior light colour plus an even fill (KI-9)', lookMH.room === 0xffc36a && lookMH.light === 0xffc36a && lookMH.fill > 0.4 && lookMed.room === 0xe6d2b0 && lookMed.light === 0xe6d2b0, JSON.stringify({ lookMH, lookMed }));
  check('Main Buddha Hall: draw calls inside under 1000', lookMH.calls < 1000, `calls=${lookMH.calls}`);
  await teleport(A.page, 'reflection');
  await until(async () => (await T(A.page, () => window.__t034.world.indoorFill.intensity)) < 0.05, 10000, 300);
  check('Halls: the indoor fill switches off outdoors', (await T(A.page, () => window.__t034.world.indoorFill.intensity)) < 0.05);
  await teleport(A.page, 'mahavira'); await A.page.waitForTimeout(600);
  const flamesMH = () => T(A.page, () => { let n = 0; window.__t034.world.scene.traverse((o) => { if (o.material?.color?.getHex?.() === 0xffc35a && o.visible) { const p = o.getWorldPosition(o.position.clone()); if (Math.hypot(p.x, p.z + 38.6) < 4) n++; } }); return n; });
  await clickAction(A.page, 'candle');
  await until(async () => (await flamesMH()) >= 4, 30000, 500);
  const litMH = await flamesMH();
  check('Main Buddha Hall: lighting a candle lights its own offering table', litMH >= 4, `flames visible=${litMH}`);
  await clickAction(A.page, 'legend');
  await A.page.waitForSelector('#modal-body .legend[data-legend="mahavira"]', { timeout: 60000 }).catch(() => {});
  const mhLegend = await T(A.page, () => document.querySelector('#modal-body .legend')?.textContent ?? '');
  check('Main Buddha Hall: tells the story of its three Buddhas', /Shakyamuni/.test(mhLegend) && /Amitabha/.test(mhLegend) && /Medicine Buddha/.test(mhLegend), `chars=${mhLegend.length}`);
  await A.page.keyboard.press('Escape');
  await snap(A.page, `${SHOTS}/main-buddha-hall.png`);

  // ------------------------------------------------------------------ Phase 2 extras: guardian lions, carved lattice doors, tile-end caps (WD-06)
  {
    const lionsG = inv.lionsGate?.lions ?? [], lionsM = inv.lionsMahavira?.lions ?? [];
    check('Guardian lions: a pair on plinths at the Mountain Gate and at the Main Buddha Hall', lionsG.length === 2 && lionsM.length === 2 && inv.lionsGate.tris > 500 && inv.lionsMahavira.tris > 500, JSON.stringify({ lionsG, lionsM }));
    // both the gate and the hall face the approach (+z): the visitor facing them has +x on the right, which is the building's own left
    const side = (ls) => { const m = ls.find((l) => l.kind === 'male'), f = ls.find((l) => l.kind === 'female'); return !!m && !!f && m.x > 0 && f.x < 0; };
    check('Guardian lions: male with the ball on the visitor\'s right (the building\'s own left), female with the cub opposite', side(lionsG) && side(lionsM), JSON.stringify({ lionsG, lionsM }));
    check('Guardian lions: standing in front of the gate and the hall steps', lionsG.every((l) => l.z > 62) && lionsM.every((l) => l.z > -26 && l.z < -23), JSON.stringify({ lionsG, lionsM }));
    const temple = halls.filter(([k]) => k !== '雲水寮');
    check('Carved doors: lattice door leaves on the front of every temple hall', temple.length >= 6 && temple.every(([, v]) => v.doors >= 8) && inv['大雄寶殿']?.doors >= 16, JSON.stringify(temple.map(([k, v]) => [k, v.doors ?? 0])));
    const roofed = Object.entries(inv).filter(([, v]) => v.type === 'hall' || v.type === 'gate');
    check('Tile ends: round caps along the eaves of every hall and gate', roofed.every(([, v]) => v.tileEnds >= 10), JSON.stringify(roofed.map(([k, v]) => [k, v.tileEnds ?? 0])));
    const lionTris = (inv.lionsGate?.tris ?? 0) + (inv.lionsMahavira?.tris ?? 0);
    check('Guardian lions: both pairs stay within the triangle budget', lionTris > 0 && lionTris < 6000, `triangles=${lionTris}`);
    // the busiest view in the temple: in front of the Mountain Gate looking in past the lions
    await T(A.page, () => window.__t034.controls.teleport(3, 71, Math.atan2(-3, -7)));
    await A.page.waitForTimeout(1200);
    const gateView = await T(A.page, () => { const a = window.__t034; a.renderer.render(a.world.scene, a.camera); return { calls: a.renderer.info.render.calls, tris: a.renderer.info.render.triangles }; });
    check('Guardian lions: draw calls at the Mountain Gate under 1000', gateView.calls < 1000, JSON.stringify(gateView));
    await snap(A.page, `${SHOTS}/guardian-lions-gate.png`);
  }

  await teleport(A.page, 'pagoda'); await A.page.waitForTimeout(500);
  const c0 = (await state(A.page)).pos;
  await clickAction(A.page, 'circumambulate'); await A.page.waitForTimeout(3000);
  await until(async () => { const p = (await state(A.page)).pos; return Math.hypot(p[0] - c0[0], p[2] - c0[2]) > 1; }, 20000);
  const c1 = await state(A.page);
  const r1 = Math.hypot(c1.pos[0] - 22, c1.pos[2] - 30);
  check('Ritual: circumambulation walks around the pagoda', c1.act === 'circum' && Math.hypot(c1.pos[0] - c0[0], c1.pos[2] - c0[2]) > 1 && r1 > 6 && r1 < 9, `radius=${r1.toFixed(2)}`);
  await snap(A.page, `${SHOTS}/ritual-circumambulation.png`);
  await A.page.click('#act-stop');

  await teleport(A.page, 'meditation');
  await clickAction(A.page, 'meditate'); await A.page.click('#modal-body [data-m="3"]'); await A.page.waitForTimeout(1500);
  const med = await state(A.page); const medTxt = await A.page.textContent('#act-status');
  check('Ritual: meditation timer with breathing guide', med.act === 'meditate' && med.pose === 'meditate' && /Breathe/.test(medTxt), medTxt);
  // the breathing-sound guide (no spoken words, owner 2026-12-26): run the whole sit quickly and log each breath played,
  // then switch it off, then hear a latecomer to a group
  const heard = await T(A.page, () => {
    const a = window.__t034, R = a.runner, S = a.breath.played, run = (secs) => { const out = []; let n = S.length; for (let i = 0; i < secs * 4 && R.spec; i++) { R.update(0.25); if (S.length > n) { out.push([+R.elapsed.toFixed(2), S.at(-1)]); n = S.length; } } return out; };
    R.stop(true); const btn = document.querySelector('#act-voice'); S.length = 0;
    const spoke = []; const ss = window.speechSynthesis; const orig = ss?.speak?.bind(ss); if (ss) ss.speak = (u) => { spoke.push(u.text); };
    a.setBreathVoice(true); a.startMeditation(180); if (R.state === 'approach') R.begin(); const shown = !btn.hidden, label = btn.textContent, all = run(200);
    a.startMeditation(180); if (R.state === 'approach') R.begin(); btn.click(); const off = run(60), pressed = btn.getAttribute('aria-pressed'); btn.click(); const on = run(24); R.stop(true);
    a.startMeditation(100, 'group', 200); if (R.state === 'approach') R.begin(); const late = run(30); R.stop(true); a.startMeditation(180); if (R.state === 'approach') R.begin();
    if (ss && orig) ss.speak = orig;
    return { shown, label, all, off, pressed, on, late, spoke };
  });
  const cues = heard.all.filter(([s]) => s < 180), order = ['in', 'hold', 'out'];
  check('Meditation breathing sound: in, hold, out from start to finish (4, 2 and 6 seconds), no spoken words', heard.shown && /Breathing sound/.test(heard.label) && heard.spoke.length === 0 && cues.length === 42 && cues.every(([s, w], i) => w === order[i % 3] && Math.abs(s - (12 + Math.floor(i / 3) * 12 + [0, 4, 6][i % 3])) <= 0.5), JSON.stringify({ n: cues.length, start: heard.all.slice(0, 4), spoke: heard.spoke.slice(0, 2) }));
  check('Meditation breathing sound: the button silences it and brings it back; a latecomer to a group breathes in step', heard.off.length === 0 && heard.pressed === 'false' && heard.on.length > 3 && heard.late[0][1] === 'in' && Math.abs((200 + heard.late[0][0]) % 12) <= 0.5, JSON.stringify({ off: heard.off, on: heard.on.slice(0, 2), late: heard.late.slice(0, 2) }));
  await snap(A.page, `${SHOTS}/ritual-meditation.png`);
  await A.page.click('#act-stop');

  await teleport(A.page, 'library');
  await clickAction(A.page, 'scripture'); await A.page.waitForTimeout(500);
  const scrip = await A.page.textContent('.scripture');
  check('Scripture: Heart Sutra reader opens with source', /Avalokiteśvara/.test(scrip) && (await state(A.page)).pose === 'read', scrip.slice(0, 60));
  await A.page.click('#modal-body [data-s="refuge"]');
  check('Scripture: switch to Three Refuges', /Buddhaṃ saraṇaṃ/.test(await A.page.textContent('.scripture')));
  await snap(A.page, `${SHOTS}/scripture.png`);
  await A.page.keyboard.press('Escape');

  await teleport(A.page, 'tea'); await clickAction(A.page, 'tea'); await A.page.waitForTimeout(1000);
  check('Ritual: drinking tea at the pavilion', (await state(A.page)).pose === 'tea');
  await A.page.click('#act-stop');

  // ------------------------------------------------------------------ audio
  const audio = await T(A.page, () => { const s = window.__t034.sound; return { state: s.ctx?.state, ch: Object.keys(s.prefs.ch).length }; });
  check('Audio: Web Audio running with 10 independent channels', audio.ch === 10 && !!audio.state, JSON.stringify(audio));
  await A.page.click('#btn-chant'); await A.page.waitForTimeout(400);
  check('Audio: chanting toggles on', await T(A.page, () => window.__t034.sound.chanting));
  await A.page.click('#btn-chant');

  // ------------------------------------------------------------------ community
  await teleport(A.page, 'lanterns');
  await clickAction(A.page, 'lantern');
  await A.page.fill('#w-text', 'May everyone be safe and well');
  await A.page.click('#w-go'); await A.page.waitForTimeout(800);
  await A.page.click('#btn-board'); await A.page.waitForTimeout(800);
  const boardTxt = await A.page.textContent('#modal-body');
  check('Community: lantern offering saved and listed', boardTxt.includes('May everyone be safe and well'));
  await A.page.keyboard.press('Escape');
  const spam = await T(A.page, async () => { const r = await fetch('/api/community', { method: 'POST', headers: { 'content-type': 'application/json', 'x-owner': localStorage.getItem('t034.owner') }, body: JSON.stringify({ temple: 'the034', kind: 'plaque', text: 'visit www.spam.com now', name: 'x' }) }); return r.status; });
  check('Moderation: links/spam rejected by server', spam === 422, `status=${spam}`);
  const myItems = await T(A.page, async () => (await (await fetch('/api/community?temple=the034&kind=lantern', { headers: { 'x-owner': localStorage.getItem('t034.owner') } })).json()).filter((i) => i.mine));
  const id = myItems[0]?.id;
  const edited = await T(A.page, async (id) => (await fetch(`/api/community/${id}`, { method: 'PUT', headers: { 'content-type': 'application/json', 'x-owner': localStorage.getItem('t034.owner') }, body: JSON.stringify({ text: 'Edited wish' }) })).status, id);
  check('Community: owner can edit own offering', edited === 200);

  // ------------------------------------------------------------------ multiplayer
  // B and the invited friend only test multiplayer, so they render at low quality to spare the slow CI machine
  const B = await visitor('Tester B', { look: 1, quality: 'low', showGuests: false, showGiants: false, showSky: false });
  await T(B.page, () => window.__t034.controls.teleport(0, 37, Math.PI));
  await T(A.page, () => window.__t034.controls.teleport(1.5, 36, Math.PI));
  // slow CI: wait until B is online and both have seen each other, instead of a fixed pause
  let seen = [], seenB = [];
  await until(async () => {
    seen = await T(A.page, () => [...window.__t034.peers.values()].map((p) => p.state.name));
    seenB = await T(B.page, () => [...(window.__t034?.peers?.values() ?? [])].map((p) => p.state.name));
    return seen.includes('Tester B') && seenB.includes('Tester A');
  }, 60000, 500);
  check('Multiplayer: visitors see each other', seen.includes('Tester B') && seenB.includes('Tester A'), `A sees ${seen}; B sees ${seenB}`);
  const sameRoom = await T(A.page, () => window.__t034.net.room) === await T(B.page, () => window.__t034.net.room);
  check('Multiplayer: auto-allocated to the same room', sameRoom);

  // ------------------------------------------------------------------ animal companions (Phase 5): A adopts, B sees it walk along
  {
    const aId = await T(A.page, () => window.__t034.net.id);
    await T(A.page, () => window.__t034.doAction('companion'));
    await until(() => T(A.page, () => !!document.querySelector('#c-adopt')), 6000);
    const cp = await T(A.page, () => ({ kinds: document.querySelectorAll('input[name="c-kind"]').length, names: document.querySelectorAll('[data-idea]').length, raw: /comp\.[a-z]/.test(document.querySelector('#modal-body').textContent) }));
    await T(A.page, () => { document.querySelector('input[name="c-kind"][value="dog0"]').checked = true; document.querySelector('[data-idea="ruyi"]').click(); document.querySelector('#c-adopt').click(); });
    await until(() => T(A.page, () => !!document.querySelector('#actions [data-a="companionPat"]') && !!window.__t034.pals.info().find((p) => p.owner === 'me')?.visible), 8000);
    const mine = await T(A.page, () => ({ pal: window.__t034.pals.info().find((p) => p.owner === 'me'), btn: document.querySelector('#actions [data-a="companionPat"]')?.textContent, saved: JSON.parse(localStorage.getItem('t034.companion')) }));
    let seenPal = null;
    await until(async () => (seenPal = await T(B.page, (id) => window.__t034.pals.info().find((p) => p.owner === id) ?? null, aId))?.cid === 'dog0', 15000, 500);
    check('Companions: choose one of nine animals and a name; it joins you, and the visitor beside you sees it too',
      cp.kinds === 9 && cp.names === 6 && !cp.raw && mine.pal?.cid === 'dog0' && mine.pal.visible && /Ruyi/.test(mine.btn ?? '') && mine.saved?.cid === 'dog0' && mine.saved.name === 'ruyi' && seenPal?.cid === 'dog0',
      JSON.stringify({ cp, pal: mine.pal, btn: mine.btn, seenPal }));
    // it follows: walk A away; the companion catches up and settles at A's side when A stops
    const far = await T(A.page, async () => {
      const a = window.__t034; a.controls.teleport(1.5, 36, Math.PI);
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let i = 1; i <= 8; i++) { a.controls.teleport(1.5, 36 - i * 0.6, Math.PI); await wait(150); }
      // up to 2 min: CI's software renderer can fall below one frame a second (CI #70), and each frame walks 0.1 s at most
      for (let i = 0; i < 480; i++) { const p = a.pals.info().find((x) => x.owner === 'me'); if (Math.hypot(p.x - 1.5, p.z - (36 - 4.8)) < 1.6 && !p.moving) break; await wait(250); }
      const p = a.pals.info().find((x) => x.owner === 'me'); return { d: +Math.hypot(p.x - 1.5, p.z - 31.2).toFixed(2), moving: p.moving };
    });
    check('Companions: it follows you and stops beside you when you stop', far.d < 1.6 && !far.moving, JSON.stringify(far));
    // pat: hearts for both visitors, a passport seal, and the first day of the bond
    // A counts the hearts as they are made: they last 1.6 s, which can fall between two polls (CI #70)
    await T(A.page, () => { const p = window.__t034.pals, icon = p.icon.bind(p); window.__hearts = 0; p.icon = (...a) => { icon(...a); window.__hearts = Math.max(window.__hearts, p.hearts()); }; });
    // B counts the pats it is told about: on CI's slow renderer B may not draw a frame while the hearts last
    await T(B.page, (id) => { const p = window.__t034.pals, r = p.react.bind(p); window.__cpats = 0; p.react = (o) => { if (o === id) window.__cpats++; return r(o); }; }, aId);
    await T(A.page, () => window.__t034.doAction('companionPat'));
    await until(async () => (await state(A.page)).act === 'companionPat', 8000);
    const heartsA = await until(() => T(A.page, () => window.__hearts), 15000, 200);
    const heartsB = await until(() => T(B.page, () => window.__cpats), 15000, 200);
    await until(async () => (await state(A.page)).act === null, 30000, 300);
    const c1 = await T(A.page, () => { const c = window.__t034.companion.info(); return { bond: c.bond, level: c.level, today: c.pattedToday, seal: !!JSON.parse(localStorage.getItem('t034.passport')).seals['do:companionPat'] }; });
    check('Companions: patting shows hearts to you and the visitor beside you, stamps the passport and starts your bond',
      heartsA > 0 && heartsB > 0 && c1.bond === 1 && c1.level === 1 && c1.today && c1.seal, JSON.stringify({ heartsA, heartsB, ...c1 }));
    // one bond day per day: a second pat today adds nothing; pats on two more days make you good friends
    const patOn = async (d) => { if (d) await T(A.page, (x) => window.__t034.fest.setDate(x), d); await T(A.page, () => window.__t034.companion.pat()); await until(async () => (await state(A.page)).act === 'companionPat', 8000); await until(async () => (await state(A.page)).act === null, 30000, 300); return T(A.page, () => window.__t034.companion.info()); };
    const again = await patOn(null);
    const today = await T(A.page, () => window.__t034.companion.info().today);
    const next = (k) => { const dt = new Date(today + 'T12:00:00Z'); dt.setUTCDate(dt.getUTCDate() + k); return dt.toISOString().slice(0, 10); };
    await patOn(next(1)); const c3 = await patOn(next(2));
    const toasts = await T(A.page, () => document.querySelector('#toasts').textContent);
    await T(A.page, () => window.__t034.fest.setDate(null)).catch(() => {});
    check('Companions: one bond day per day; three days of pats make you good friends',
      again.bond === 1 && c3.bond === 3 && c3.level === 2 && toasts.includes('Good friends'), JSON.stringify({ again: again.bond, bond: c3.bond, level: c3.level }));
    const ccalls = await T(A.page, () => { const a = window.__t034; a.renderer.render(a.world.scene, a.camera); return { calls: a.renderer.info.render.calls, tris: a.pals.tris() }; });
    check('Companions: a companion costs few triangles and the view stays under 1000 draw calls', ccalls.calls < 1000 && ccalls.tris < 5000, JSON.stringify(ccalls));
    // saying goodbye takes two taps; the companion leaves for everyone
    await T(A.page, () => window.__t034.doAction('companion'));
    await until(() => T(A.page, () => !!document.querySelector('#c-bye')), 6000);
    await T(A.page, () => { document.querySelector('#c-bye').click(); });
    const stillThere = await T(A.page, () => window.__t034.companion.s.cid);
    await T(A.page, () => { document.querySelector('#c-bye').click(); });
    await A.page.keyboard.press('Escape');
    const gone = await until(() => T(B.page, (id) => !window.__t034.pals.info().some((p) => p.owner === id), aId), 15000, 500);
    const goneA = await T(A.page, () => ({ cid: window.__t034.companion.s.cid, btn: !!document.querySelector('#actions [data-a="companionPat"]'), saved: JSON.parse(localStorage.getItem('t034.companion')) }));
    check('Companions: saying goodbye (two taps) lets it go for you and for the room',
      stillThere === 'dog0' && gone && goneA.cid === null && !goneA.btn && goneA.saved.cid === null, JSON.stringify({ stillThere, gone, goneA }));
    await T(A.page, () => window.__t034.controls.teleport(1.5, 36, Math.PI));
  }
  await T(B.page, () => window.__t034.controls.walkTo(0, 30));
  // slow CI machines: wait until B has stopped walking, then until A's view of B has caught up
  await until(async () => !(await T(B.page, () => !!window.__t034.controls.target)), 20000, 300);
  const viewOfB = () => T(A.page, () => { const p = [...window.__t034.peers.values()].find((p) => p.state.name === 'Tester B'); return p.av.root.position.toArray(); });
  let bSelf = (await state(B.page)).pos;
  await until(async () => { bSelf = (await state(B.page)).pos; const q = await viewOfB(); return Math.hypot(q[0] - bSelf[0], q[2] - bSelf[2]) < 1; }, 10000, 300);
  const bPos = await viewOfB();
  check('Multiplayer: movement is synchronised', Math.hypot(bPos[0] - bSelf[0], bPos[2] - bSelf[2]) < 1 && Math.abs(bSelf[2] - 37) > 1, `B self ${bSelf.map((v) => +v.toFixed(1))} seen by A ${bPos.map((v) => +v.toFixed(1))}`);
  await B.page.click('#actions button[data-a="meditate"]'); await B.page.click('#modal-body [data-m="3"]');
  await until(async () => (await T(A.page, () => [...window.__t034.peers.values()].find((p) => p.state.name === 'Tester B').av.pose)) === 'meditate', 10000, 300);
  const bPose = await T(A.page, () => [...window.__t034.peers.values()].find((p) => p.state.name === 'Tester B').av.pose);
  check('Multiplayer: others see you meditating', bPose === 'meditate', bPose);
  // the bubble shows for a few seconds only: B's page itself keeps watch, so that a slow machine cannot look too early or too late
  await T(B.page, () => { window.__bubble = 0; window.__watch = setInterval(() => { const p = [...window.__t034.peers.values()][0]; window.__bubble = Math.max(window.__bubble, p ? p.av.root.children.filter((c) => c.isSprite).length : 0); }, 100); });
  await A.page.click('#actions button[data-a="greet"]'); await A.page.click('#modal-body [data-g="1"]');
  const bubble = await until(async () => { const n = await T(B.page, () => window.__bubble); return n >= 2 && n; }, 30000, 300) || await T(B.page, () => window.__bubble); await T(B.page, () => clearInterval(window.__watch));
  check('Multiplayer: greeting bubble appears for others', bubble >= 2, `sprites=${bubble}`);
  const bId = await T(B.page, () => window.__t034.net.id);
  await T(A.page, (to) => window.__t034.net.send({ t: 'act', k: 'gift', d: { to, item: 'tea' } }), bId);
  check('Multiplayer: tea gift received', !!(await until(async () => /offered you a cup of tea/.test(await B.page.textContent('#toasts')), 15000, 200)));
  await snap(A.page, `${SHOTS}/multiplayer.png`);
  const counts = await A.page.textContent('#visitor-count');
  check('Multiplayer: live visitor count shown', /2/.test(counts), counts);
  await T(A.page, () => window.__t034.net.send({ t: 'act', k: 'session', d: { kind: 'meditate', duration: 300 } }));
  await B.page.waitForTimeout(800);
  check('Multiplayer: group meditation session broadcast', !(await B.page.isHidden('#session-banner')) && /meditation/i.test(await B.page.textContent('#session-banner')));
  const npcLabel = await T(A.page, () => window.__t034.npcs.length);
  check('AI monks present and labelled separately', npcLabel >= 5);
  const riders = await T(A.page, () => { const a = window.__t034; return a.guests.map((n) => ({ id: n.def.id, sky: !!n.def.sky, fly: n.def.fly, up: +(n.av.root.position.y - a.world.groundY(n.av.root.position.x, n.av.root.position.z)).toFixed(2), name: !!n.def.name['zh-Hans'] })); });
  check('Legendary guests: the Eight Immortals and twenty-eight more, on clouds, in the air or on their animals', new Set(riders.map((r) => r.id)).size === 36 && riders.every((r) => r.name && (r.sky ? r.up > 15 : Math.abs(r.up - r.fly) < 0.05)) && riders.filter((r) => r.sky).length === 6, JSON.stringify(riders.filter((r) => !r.name || (!r.sky && Math.abs(r.up - r.fly) >= 0.05))));
  // figures are made when somebody comes near; only the nearest few move in full, the rest are one mesh each
  const nearby = await until(() => T(A.page, () => { const a = window.__t034, seen = a.guests.filter((g) => g.av.root.visible); const parts = seen.map((g) => { let k = 0; const walk = (o) => { if (!o.visible) return; if (o.isMesh) k++; o.children.forEach(walk); }; walk(g.av.root); return k; }); return seen.length >= 3 && seen.every((g) => g.av.built) && parts.filter((k) => k > 1).length <= 4 && Math.max(...parts) <= 8 ? JSON.stringify(parts) : false; }), 60000);
  check('Legendary guests: only the nearest few are drawn in full, the others as one piece', !!nearby, String(nearby));
  // each has its own mind: run ten minutes of temple time and listen to what they do; the same moment always gives the same picture
  const minds = await T(A.page, () => {
    const a = window.__t034, t0 = 1.8e9, casts = new Set(), words = new Set(), keep = a.guests.map((g) => g.av.say); let spoke = 0;
    a.guests.forEach((g) => { g.av.say = (w) => { spoke++; words.add(w); }; });
    for (let s = 0; s < 600; s++) { a.updateGuests(0.016, performance.now() / 1000, t0 + s); a.spells.casts.forEach((c) => casts.add(c.id)); }
    const at = () => { a.updateGuests(0.016, performance.now() / 1000, t0 + 77); return JSON.stringify(a.guests.map((g) => [g.av.root.position.x, g.av.root.position.z])); }, one = at(); a.updateGuests(0.016, performance.now() / 1000, t0 + 300); const same = one === at();
    a.guests.forEach((g, i) => { g.av.say = keep[i]; g.said = -1; }); return { casts: casts.size, words: words.size, spoke, same };
  });
  check('Legendary guests: own spells, blessings and kind thoughts, the same for every visitor', minds.casts >= 4 && minds.words >= 10 && minds.same, JSON.stringify(minds));
  const giants = await T(A.page, () => { const a = window.__t034; return { shown: a.giants.group.visible, list: a.giants.list.map((g) => { let k = 0, low = 0; g.body.traverse((o) => { if (!o.isMesh) return; k++; const v = o.geometry.attributes.position; for (let i = 0; i < v.count; i++) if (v.getY(i) < 0.12) low = Math.max(low, Math.abs(v.getX(i))); }); const p = g.body.position; return { id: g.id, low: +low.toFixed(2), way: Math.round(Math.atan2(p.x, p.z) / (Math.PI / 4)) & 7, far: Math.round(Math.hypot(p.x, p.z)), k }; }) }; });
  check('Giant guardians: eight, one in each direction, outside the walls, two pieces each', giants.shown && giants.list.length === 8 && new Set(giants.list.map((g) => g.way)).size === 8 && giants.list.every((g) => g.far > 95 && g.k <= 2), JSON.stringify(giants));
  check('Giant guardians: no clouds round their feet, which would block the view', giants.list.every((g) => g.low > 0.2 && g.low < 0.75), JSON.stringify(giants.list.map((g) => [g.id, g.low])));
  // the sacred animals beside the dragon: six of five kinds, each moving along its own loop, above the roofs and inside the ring of giants
  const skyAt = () => T(A.page, () => { const s = window.__t034.sky; return { shown: s.group.visible, list: s.list.map((n) => ({ id: n.id, p: n.root.position.toArray().map((v) => +v.toFixed(2)), named: !!n.label })) }; });
  const sky1 = await skyAt(); let sky2 = sky1; const flown = (i) => Math.hypot(sky2.list[i].p[0] - sky1.list[i].p[0], sky2.list[i].p[2] - sky1.list[i].p[2]);
  await until(async () => { sky2 = await skyAt(); return sky2.list.every((_, i) => flown(i) > 0.5); }, 30000, 500);
  check('Sky: phoenix, Garuda, qilin, pixiu and a pair of cranes fly over the temple', sky1.shown && sky1.list.map((n) => n.id).join() === 'phoenix,garuda,qilin,pixiu,cranes,cranes' && sky2.list.every((n, i) => flown(i) > 0.5 && n.p[1] > 20 && Math.hypot(n.p[0], n.p[2]) < 85), JSON.stringify(sky2.list));
  await teleport(A.page, 'pond'); await A.page.waitForTimeout(600); await T(A.page, () => window.__t034.watchSky()); let gaze = 0;
  // the view follows for 16 seconds; a slow machine may draw too few frames in that time, so ask again (CI #72)
  await until(async () => { gaze = await T(A.page, () => { const a = window.__t034, o = a.skyOwn; if (!o) { a.watchSky(); return 0; } const p = a.sky.list[o.i].root.position.clone().sub(a.camera.position).normalize(); return p.dot(a.camera.getWorldDirection(p.clone())); }); return gaze > 0.97; }, 60000, 200);
  await T(A.page, () => { window.__t034.skyOwn = null; });
  check('Sky: "Watch the flying sacred animals" turns the view up to one', gaze > 0.97, `aim=${gaze}`);
  // the animals' human forms: every living animal has one; the change is stepped by hand here so that a slow machine sees the same thing
  const souls = await T(A.page, () => { const a = window.__t034, S = a.spirits, all = S.sources.flatMap((f) => f()), kinds = {}; all.forEach((s) => { const k = s.id.replace(/[-\d].*/, ''); kinds[k] = (kinds[k] || 0) + 1; });
    const t0 = a.net.serverNow() / 1000; let turns = 0; for (const s of all) { let hit = false; for (let t = 0; t < 262 && !hit; t += 1) hit = S.ageOf(s, t0 + t).age < 26; if (hit) turns++; }
    return { n: all.length, kinds, turns, fauna: a.world.fauna.animals.length, pets: a.pets.list.length, same: all.every((s) => S.ageOf(s, 5e5).age === S.ageOf(s, 5e5).age), looks: new Set(all.map((s) => JSON.stringify(s.look))).size }; });
  check('Animal spirits: every living animal has a human form and its turn comes within five minutes', souls.turns === souls.n && souls.n >= souls.fauna + souls.pets + 20 && ['sky', 'dragon', 'peafowl', 'elephant', 'rabbit', 'fox', 'koi', 'butterfly', 'deer'].every((k) => souls.kinds[k]) && souls.looks >= 25, JSON.stringify(souls));
  const change = await T(A.page, () => { const a = window.__t034, S = a.spirits, all = S.sources.flatMap((f) => f()), o = { eye: a.camera.position.clone(), me: a.controls.pos.clone(), calm: false, height: 600, fov: 60 }, out = [];
    a.spiritsAuto = false; S.clear(); let now = performance.now() / 1000;
    for (const id of ['sky-phoenix0', 'sky-qilin2', 'dragon']) { const s = all.find((q) => q.id === id); const spot = { p: o.eye.clone(), q: a.camera.quaternion.clone(), yaw: 0, scale: 1 }; if (!s || !s.read(spot)) { out.push({ id, missing: true }); continue; } o.eye.copy(spot.p); o.eye.x += 9; o.me.copy(o.eye);
      const own = []; s.body().traverse((m) => m.isMesh && own.push([m, m.material])); const T0 = 7e6; S.asked.set(id, T0); const at = []; S.sources = ((keep) => { S.keep ??= keep; return [() => [s]]; })(S.sources); S.refreshed = -99;
      for (const age of [0.5, 2.1, 4, 9, 9.1, 15, 24.6]) { now += 2; S.update(T0 + age, now, 0.05, o); const k = S.slots.find((q) => q.soul?.id === id); at.push(k ? [age, +k.au.uSp.value.toFixed(2), +k.au.uFade.value.toFixed(2), k.hold.visible ? +k.cu.uFade.value.toFixed(2) : 0, +k.cu.uSp.value.toFixed(2)] : null); }
      const lit = own.some(([m, was]) => m.material !== was); S.update(T0 + 27, now + 2, 0.05, o); out.push({ id, at, lit, back: own.every(([m, was]) => m.material === was), gone: !S.slots.some((q) => q.soul) }); }
    S.sources = S.keep ?? S.sources; delete S.keep; S.refreshed = -99; S.clear(); return out; });
  const good = (c) => c.at && c.at.every(Boolean) && c.at[0][1] > 0.05 && c.at[0][2] === 1 && c.at[0][3] === 0 && c.at[1][1] === 1 && c.at[2][2] === 0 && c.at[2][4] > 0.2 && c.at[3][3] === 1 && c.at[5][4] === 0 && c.at[6][3] === 0 && c.at[6][2] > 0.9 && c.lit && c.back && c.gone;
  check('Animal spirits: animal, light, child, and back to the very same animal', change.length === 3 && change.every(good), JSON.stringify(change.map((c) => [c.id, good(c), c.lit, c.back, c.gone, c.at])));
  await teleport(A.page, 'pond'); await A.page.waitForTimeout(600); await T(A.page, () => window.__t034.callSpirits());
  const kid = await until(() => T(A.page, () => { const a = window.__t034, i = a.spirits.info(); if (!i.length) a.callSpirits(); return i.find((k) => k.shown && k.age > 3); }), 90000, 1000);
  check('Animal spirits: "Call the animal spirits" turns the animals near you into children', !!kid, JSON.stringify(kid));
  await T(A.page, () => { const a = window.__t034; a.spiritsAuto = false; }); let calmAgain; // done on the next drawn frame, which can be seconds away on a slow machine
  await until(async () => { calmAgain = await T(A.page, () => { const a = window.__t034; return { slots: a.spirits.slots.filter((k) => k.soul || k.hold.visible).length, away: [...a.world.fauna.animals, ...a.world.apis.pond.koi(), ...a.world.apis.butterflies.list()].filter((q) => q.away).length }; }); return !calmAgain.slots && !calmAgain.away; }, 30000, 200);
  check('Animal spirits: switched off, every animal is itself again', calmAgain.slots === 0 && calmAgain.away === 0, JSON.stringify(calmAgain));
  // the ten groups of little sprites: a tenth of a visitor's height, each group in its own home and moving in its own way
  const tiny = []; for (const id of await T(A.page, () => window.__t034.sprites.info().map((g) => g.id))) {
    await T(A.page, (q) => window.__t034.visitSprite(q), id); let v, moved = 0; const from = {};
    await until(async () => { v = await T(A.page, (q) => { const a = window.__t034, g = a.sprites.info().find((k) => k.id === q), me = a.controls.pos; return { ...g, d: Math.hypot(g.mid[0] - me.x, g.mid[2] - me.z), ground: g.at.map((p) => p[1] - a.world.pavedY(p[0], p[2])) }; }, id); if (v.near && v.at[0][1] !== 0) { from.at ??= v.at; moved = Math.max(...v.at.map((p, i) => Math.hypot(p[0] - from.at[i][0], p[1] - from.at[i][1], p[2] - from.at[i][2]))); } return v.near && moved > 0.05; }, 40000, 400);
    tiny.push({ id, way: v.way, n: v.n, near: v.near, moved: +moved.toFixed(2), d: +v.d.toFixed(1), low: +Math.min(...v.ground).toFixed(2), high: +Math.max(...v.ground).toFixed(2) }); }
  await T(A.page, () => { window.__t034.spriteOwn = null; });
  // the close look shows the group, and not a wall, a flower or somebody's back: tested against the real shapes, not the helper that chose the place
  const views = []; for (const id of tiny.map((q) => q.id)) { await T(A.page, (q) => window.__t034.visitSprite(q), id); let v;
    await until(async () => { v = await T(A.page, (q) => { const a = window.__t034, g = a.sprites.info().find((k) => k.id === q), cam = a.camera, V = cam.position.constructor, R = a.controls.ray, was = R.far, own = a.spriteOwn; if (own) { own.t = Math.min(own.t, 6); own.next = Math.min(own.next, 6.4); } if (!g.near || !own?.next) return { seen: 0, of: g.n, me: true }; let seen = 0; const roots = a.world.scene.children.filter((c) => c !== a.sprites.group && c.visible);
      for (const at of g.at) { const to = new V(at[0], at[1] + 0.08, at[2]), s = to.clone().project(cam); if (Math.abs(s.x) > 1 || Math.abs(s.y) > 1 || s.z > 1) continue; const d = to.sub(cam.position), l = d.length(); R.camera = cam; R.set(cam.position, d.normalize()); R.far = l - 0.15; if (!R.intersectObjects(roots, true).some((h) => { for (let o = h.object; o; o = o.parent) if (!o.visible) return false; const m = h.object.material; return h.object.isMesh && !(m.transparent && m.opacity < 0.6) && m.depthWrite !== false; })) seen++; }
      R.far = was; return { seen, of: g.at.length, me: a.me.root.visible }; }, id); return v.seen >= v.of * 0.35 && !v.me; }, 60000, 700); views.push({ id, ...v }); }
  await T(A.page, () => { window.__t034.spriteOwn = null; }); const meBack = await until(() => T(A.page, () => window.__t034.me.root.visible), 20000, 200);
  check('Little sprites: the close look at each group has a clear view of it, and the visitor is back afterwards', views.length === 10 && views.every((q) => q.seen >= q.of * 0.35 && !q.me) && !!meBack, JSON.stringify(views));
  check('Little sprites: ten groups run, walk, crawl, drift, float and fly, each in its own place', tiny.length === 10 && new Set(tiny.map((q) => q.way)).size === 6 && tiny.every((q) => q.near && q.moved > 0.05 && q.d < 8 && q.n >= 5 && (['run', 'walk', 'crawl'].includes(q.way) ? Math.abs(q.low) < 0.05 && q.high < 0.05 : q.way === 'float' || q.low > 0.05)), JSON.stringify(tiny));
  await A.page.click('#actions [data-a=more]'); await A.page.click('[data-x=sprites]'); const finder = await T(A.page, () => [...document.querySelectorAll('[data-sp]')].map((b) => b.textContent)); await A.page.keyboard.press('Escape');
  check('Little sprites: the finder lists all ten by name', finder.length === 10 && new Set(finder).size === 10, finder.join(' | ').slice(0, 200));
  // payments are on standby: contributing is one free click, and nothing about money can be seen
  await A.page.click('#btn-support'); const gift = await T(A.page, () => { const m = document.querySelector('#modal-body'); return { text: m.textContent.slice(0, 160), scenes: m.querySelectorAll('[data-thanks]').length, pay: m.querySelectorAll('.support-pay, .support-qr, .support-preview, a, input').length, entry: document.querySelector('#entry-support').hidden, stands: window.__t034.stands.places.length }; }); await A.page.click('[data-thanks=koi]');
  gift.koi = await until(() => T(A.page, () => window.__t034.world.apis.pond.gathered()), 40000, 400); await T(A.page, () => window.__t034.stopThanks());
  check('Support: contributing is a free click that starts a scene; no payment is offered anywhere', /nothing to pay/.test(gift.text) && gift.scenes === 6 && gift.pay === 0 && gift.entry && gift.stands === 6 && gift.koi > 0, JSON.stringify(gift));
  const bShades = await T(A.page, () => [...window.__t034.peers.values()].find((p) => p.state.name === 'Tester B')?.state.look.shades); // checked near the end, after B has left
  // the guardian ward: four carved pillars all year; on request the spirit strikes, the dome answers, and it all clears away
  const wardQuiet = await T(A.page, () => { const w = window.__t034.ward; return w.t === -1 && w.group.children.length === 3 && !w.group.children[2].visible; });
  await T(A.page, () => { const a = window.__t034; a.watchWard(); a.wardOwn.at -= 11000; });
  const wardHit = await until(() => T(A.page, () => { const w = window.__t034.ward; return w.t > 10.5 && w.group.children[2].visible && w.u.uPower.value > 0.3; }), 60000);
  // hold the scene still at two moments: all ten spirits against the dome, then the rainbow after they have gone
  const holdAt = (s) => T(A.page, (s) => { window.__t034.wardOwn = { get at() { return performance.now() - s * 1000; }, facing: 0 }; }, s);
  await holdAt(43); const wardTen = await until(() => T(A.page, () => { const u = window.__t034.ward.u; return u.uSeen.value.length === 10 && u.uSeen.value.every((v) => v > 0.2) && u.uBow.value < 0.05; }), 60000);
  await holdAt(61); const wardBow = await until(() => T(A.page, () => { const u = window.__t034.ward.u; return u.uBow.value > 0.9 && u.uSeen.value.every((v) => v < 0.05); }), 60000);
  check('Guardian ward: ten dark spirits, then a rainbow dome once they are gone', wardTen && wardBow, JSON.stringify({ wardTen, wardBow }));
  await holdAt(95);
  const wardGone = await until(() => T(A.page, () => { const w = window.__t034.ward; return w.t === -1 && !w.group.children[2].visible; }), 60000);
  check('Guardian ward: quiet pillars, the dome answers the spirit, then calm returns', wardQuiet && wardHit && wardGone, JSON.stringify({ wardQuiet, wardHit, wardGone }));
  // the Festive Corner follows the calendar, and any display can be viewed on request
  const cornerRules = await T(A.page, () => { const f = window.__t034.fest, keep = f.forced ? f.today : null, out = {}; for (const d of ['2026-12-25', '2027-02-06', '2027-02-20', '2026-09-25', '2027-04-10']) { f.setDate(d); out[d] = window.__t034.cornerTheme(); } f.setDate(keep ? [keep.y, String(keep.m).padStart(2, '0'), String(keep.d).padStart(2, '0')].join('-') : null); return out; });
  const cornerSeen = {};
  for (const th of ['newYear', 'moon', 'quiet', 'xmas']) { await T(A.page, (k) => { window.__t034.cornerPick = k; }, th); cornerSeen[th] = await until(() => T(A.page, (k) => { const c = window.__t034.corner; return c.theme === k && (k === 'quiet' ? !c.host : !!c.host); }, th), 60000); }
  await T(A.page, () => { window.__t034.cornerPick = null; });
  check('Festive Corner: Santa at Christmas, Caishen at New Year, Chang\u2019e at Mid-Autumn, lanterns in between', JSON.stringify(Object.values(cornerRules)) === JSON.stringify(['xmas', 'newYear', 'newYear', 'moon', 'quiet']) && Object.values(cornerSeen).every(Boolean), JSON.stringify({ cornerRules, cornerSeen }));

  // reconnection keeps identity
  const idBefore = await T(B.page, () => window.__t034.net.id);
  await T(B.page, () => window.__t034.net.ws.close());
  await B.page.waitForFunction(() => window.__t034.net.status === 'online', null, { timeout: 60000 }).catch(() => {});
  await B.page.waitForTimeout(800);
  const idAfter = await T(B.page, () => window.__t034.net.id);
  check('Network: reconnects and resumes the same session', idBefore === idAfter, `${idBefore} -> ${idAfter}`);

  // block & report
  const rep = await T(B.page, async (id) => (await fetch(`/api/community/${id}/report`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ reason: 'test' }) })).status, id);
  check('Moderation: report endpoint accepts reports', rep === 200);
  const delOther = await T(B.page, async (id) => (await fetch(`/api/community/${id}`, { method: 'DELETE', headers: { 'x-owner': localStorage.getItem('t034.owner') } })).status, id);
  check('Security: cannot delete someone else’s offering', delOther === 403, `status=${delOther}`);
  const del = await T(A.page, async (id) => (await fetch(`/api/community/${id}`, { method: 'DELETE', headers: { 'x-owner': localStorage.getItem('t034.owner') } })).status, id);
  check('Community: owner can delete own offering', del === 200);

  // ------------------------------------------------------------------ languages
  for (const [l, word] of [['zh-Hans', '问候'], ['zh-Hant', '問候'], ['ms', 'Sapa'], ['ko', '인사'], ['ja', 'あいさつ'], ['en', 'Greet']]) {
    await A.page.selectOption('#hud-lang', l); await A.page.waitForTimeout(250);
    const bar = await A.page.textContent('#actions');
    check(`Language: ${l} switches UI`, bar.includes(word), bar.slice(0, 50));
    if (l === 'zh-Hans') await snap(A.page, `${SHOTS}/lang-zh-Hans.png`);
  }

  // journal (private)
  await A.page.click('#actions button[data-a="more"]'); await A.page.click('#modal-body [data-a="journal"]');
  await A.page.fill('#j-text', 'A quiet morning'); await A.page.click('#j-save');
  check('Journal: private entry saved locally only', await T(A.page, () => JSON.parse(localStorage.getItem('t034.journal')).length === 1));
  await A.page.keyboard.press('Escape');

  // settings: weather / time
  await T(A.page, () => { window.__t034.world.setWeather('rain'); window.__t034.world.setTimeOfDay(0.95); });
  await A.page.waitForTimeout(800);
  await snap(A.page, `${SHOTS}/night-rain.png`);
  check('Weather & time: night rain renders', (await brightness(A.page)) > 8);
  // a clear night stays bright and readable (moonlight, glowing lotus lamps)
  await teleport(A.page, 'incense');
  const nightB = await T(A.page, () => {
    const a = window.__t034; a.world.setWeather('clear', true); a.world.setTimeOfDay(0.95);
    a.renderer.toneMappingExposure = 0.95 + a.world.night * 0.3; a.controls.update(0.016); a.renderer.render(a.world.scene, a.camera);
    const gl = a.renderer.getContext(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; const px = new Uint8Array(4 * 16); let s = 0, n = 0;
    for (const [fx, fy] of [[0.5, 0.3], [0.5, 0.7], [0.2, 0.5], [0.8, 0.5]]) { gl.readPixels(Math.floor(w * fx), Math.floor(h * fy), 2, 2, gl.RGBA, gl.UNSIGNED_BYTE, px); for (let i = 0; i < 16; i += 4) { s += px[i] + px[i + 1] + px[i + 2]; n += 3; } }
    return { b: s / n, night: a.world.night };
  });
  check('Night: the grounds stay bright enough to see at night', nightB.night > 0.9 && nightB.b > 45, JSON.stringify({ ...nightB, b: +nightB.b.toFixed(0) }));
  await snap(A.page, `${SHOTS}/night-clear.png`);

  // ------------------------------------------------------------------ Phase 4: weather fades and seasons
  await T(A.page, () => { window.__t034.world.setWeather('clear', true); window.__t034.world.setTimeOfDay(0.45); });
  const wx0 = await T(A.page, () => { const w = window.__t034.world; w.setWeather('rain'); return { settled: w.weatherSettled(), rain: w.fx.cur.rain }; });
  const rainDone = await until(() => T(A.page, () => window.__t034.world.weatherSettled()), 30000, 500);
  const wx1 = await T(A.page, () => { const w = window.__t034.world; return { rain: w.fx.cur.rain, wet: +w.fx.cur.wet.toFixed(2), overcast: w.fx.cur.overcast, audioRain: w.rain }; });
  check('Weather: rain fades in over a few seconds instead of switching', !wx0.settled && wx0.rain < 0.5 && rainDone && wx1.rain === 1 && wx1.overcast === 0.55 && wx1.wet > 0.9 && wx1.audioRain === 1, JSON.stringify({ wx0, rainDone, wx1 }));
  await snap(A.page, `${SHOTS}/weather-rain.png`);
  await T(A.page, () => window.__t034.world.setWeather('mist'));
  const mistDone = await until(() => T(A.page, () => window.__t034.world.weatherSettled()), 60000, 500);
  const wx2 = await T(A.page, () => { const w = window.__t034.world; return { rain: w.fx.cur.rain, mist: w.fx.mistLevel, fogFar: Math.round(w.scene.fog.far), wet: w.fx.cur.wet }; });
  check('Weather: rain fades out to mist, fog closes in and the ground dries', mistDone && wx2.rain === 0 && wx2.mist === 1 && wx2.fogFar < 130 && wx2.wet < 0.01, JSON.stringify({ mistDone, ...wx2 }));
  await snap(A.page, `${SHOTS}/weather-mist.png`);
  await T(A.page, () => { const w = window.__t034.world; w.setWeather('clear', true); w.setTimeOfDay(0.27); });
  const dawn = await T(A.page, () => window.__t034.world.fx.mistLevel);
  check('Weather: morning mist at dawn on a clear day', dawn > 0.3, `mist=${dawn.toFixed(2)}`);
  await T(A.page, () => window.__t034.world.setTimeOfDay(0.45));
  // every season builds (light graphics, snowing) without errors, with its own dressing
  const seasons = await T(A.page, () => {
    const a = window.__t034, out = {};
    for (const s of ['spring', 'summer', 'autumn', 'winter']) {
      try {
        const w = new a.world.constructor(a.world.cfg, { quality: 'low', season: s, weather: 'snow', time: 'day' });
        let lotus = false; w.scene.traverse((o) => { if (o.name === 'lotusBloom') lotus = true; });
        out[s] = { ok: true, lotus, cover: w.fx.cur.cover, snow: w.fx.cur.snow };
      } catch (e) { out[s] = { ok: false, err: String(e) }; }
    }
    // the shared snow/wet shader inputs belong to the visible world again
    a.world.setWeather('clear', true);
    return out;
  });
  check('Seasons: all four build, summer has lotus bloom, winter roofs fully snow-covered', Object.values(seasons).every((s) => s.ok && s.snow === 1) && seasons.summer.lotus && !seasons.winter.lotus && seasons.winter.cover === 1 && seasons.spring.cover === 0.85, JSON.stringify(seasons));
  const greet = await T(A.page, async () => {
    const a = window.__t034; localStorage.removeItem('t034.greeted');
    const first = a.seasonGreeting(), again = a.seasonGreeting();
    await new Promise((r) => setTimeout(r, 3000));
    return { first, again, toast: document.querySelector('#toasts').textContent, season: a.world.season };
  });
  const greetWord = { spring: /Spring/, summer: /Summer/, autumn: /Autumn/, winter: /Winter/ }[greet.season];
  check('Seasons: seasonal greeting shown once per season', greet.first && !greet.again && greetWord.test(greet.toast), JSON.stringify(greet).slice(0, 200));

  // ------------------------------------------------------------------ v1.1 interactive features
  await T(A.page, () => { window.__t034.world.setWeather('clear'); window.__t034.world.setTimeOfDay(0.45); });
  // fortune sticks
  await teleport(A.page, 'guanyin');
  // the action bar updates on the next zone check, which is slow on software-rendered CI
  check('Fortune: Guanyin Hall offers fortune sticks', await until(() => A.page.isVisible('#actions button[data-a="fortune"]'), 15000));
  await clickAction(A.page, 'fortune'); await A.page.waitForTimeout(1200);
  const fs1 = await state(A.page);
  check('Fortune: shaking the cup while kneeling', fs1.act === 'fortune' && fs1.pose === 'kneel', JSON.stringify(fs1));
  await A.page.waitForSelector('#modal-body .fortune', { timeout: 60000 }).catch(() => {});
  const lot = await T(A.page, () => { const f = document.querySelector('#modal-body .fortune'); return f ? { n: Number(f.dataset.lot), poem: f.querySelector('.fortune-poem').textContent.trim(), meaning: f.querySelector('.fortune-meaning').textContent.trim(), note: f.textContent.includes('not a prediction') } : null; });
  check('Fortune: a numbered stick falls with a verse and its meaning', lot && lot.n >= 1 && lot.n <= 12 && lot.poem.length >= 28 && lot.meaning.length > 30, JSON.stringify(lot));
  check('Fortune: verse is framed as reflection, not prediction', lot?.note);
  await snap(A.page, `${SHOTS}/fortune.png`);
  await A.page.click('#f-keep');
  check('Fortune: kept verse saved in passport', await T(A.page, (n) => JSON.parse(localStorage.getItem('t034.passport')).verses.includes(n), lot?.n));

  // passport
  const pp = await T(A.page, () => JSON.parse(localStorage.getItem('t034.passport')).seals);
  check('Passport: seals for visited places and completed practices', pp['zone:guanyin'] && pp['zone:pond'] && pp['do:incense'] && pp['do:fortune'], Object.keys(pp).join(','));
  await A.page.click('#btn-passport');
  const seals = await T(A.page, () => ({ on: document.querySelectorAll('#modal-body .seal.on').length, all: document.querySelectorAll('#modal-body .seal').length, verses: document.querySelectorAll('#modal-body [data-verse]').length }));
  check('Passport: book shows earned seals and saved verse', seals.on >= 5 && seals.all >= 25 && seals.verses === 1, JSON.stringify(seals));
  await snap(A.page, `${SHOTS}/passport.png`);
  await A.page.keyboard.press('Escape');

  // ------------------------------------------------------------------ hidden places & Explorer's Journal (Phase 4)
  const hid = await T(A.page, () => { const w = window.__t034.world; const [x, z] = w.collide(9, -64); return { inv: w.inventory.hiddenPlaces, pushed: Math.hypot(x - 9, z + 64) }; });
  await A.page.click('#btn-explore'); await until(() => A.page.isVisible('#modal-body .explorer'), 5000);
  const ej0 = await T(A.page, () => ({ finds: document.querySelectorAll('#modal-body .find').length, on: document.querySelectorAll('#modal-body .find.on').length, hints: [...document.querySelectorAll('#modal-body .find:not(.on) p')].map((p) => p.textContent) }));
  await A.page.keyboard.press('Escape');
  check('Hidden places: 6–8 small finds are built (solid) and listed as hints, not spoilers', hid.inv && hid.inv.tris > 500 && hid.inv.tris < 12000 && hid.pushed > 0.5 && ej0.finds >= 6 && ej0.finds <= 8 && ej0.on === 0 && ej0.hints.length === ej0.finds && ej0.hints.every((h) => /^Hint: /.test(h)), JSON.stringify({ tris: hid.inv?.tris, pushed: +hid.pushed.toFixed(2), ...ej0, hints: ej0.hints.length }));
  // walk (with the path-finder) up to the old well behind the monastery quarters
  await T(A.page, () => { window.__hidToasts = []; new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => window.__hidToasts.push(n.textContent)))).observe(document.getElementById('toasts'), { childList: true }); });
  await T(A.page, () => { const c = window.__t034.controls; c.teleport(4, -62, Math.PI / 2); c.walkTo(9, -64); });
  const foundWell = await until(() => T(A.page, () => !!JSON.parse(localStorage.getItem('t034.passport')).seals['find:oldWell']), 90000, 500);
  const wellToasts = await until(() => T(A.page, () => window.__hidToasts.join(' | ')).then((s) => (/Hidden place found/.test(s) ? s : '')), 8000, 250);
  check('Hidden places: walking to one records a passport seal (New seal … n/total) and a journal note', foundWell && /New seal: The Old Well\s+\(\d+\/\d+\)/.test(wellToasts) && /Hidden place found: The Old Well \(1 of \d\)/.test(wellToasts), wellToasts);
  // keyboard: the HUD button opens it with Enter, focus moves in, Escape closes and returns focus; J toggles it
  await A.page.focus('#btn-explore'); await A.page.keyboard.press('Enter');
  await until(() => A.page.isVisible('#modal-body .explorer'), 5000);
  const ej1 = await T(A.page, () => ({ inModal: document.querySelector('#modal').contains(document.activeElement), label: document.querySelector('#modal').getAttribute('aria-labelledby'), title: document.getElementById(document.querySelector('#modal').getAttribute('aria-labelledby') ?? '')?.textContent, well: document.querySelector('#modal-body .find.on[data-find="oldWell"]')?.textContent ?? '', btn: document.querySelector('#btn-explore').getAttribute('aria-label'), sr: document.querySelectorAll('#modal-body .zones-visited .sr-only').length }));
  await snap(A.page, `${SHOTS}/explorer-journal.png`);
  await A.page.keyboard.press('Escape');
  const ej2 = await T(A.page, () => ({ closed: document.querySelector('#modal').hidden, focus: document.activeElement?.id }));
  await T(A.page, () => document.activeElement?.blur());
  await A.page.keyboard.press('j');
  const jOpen = await until(() => A.page.isVisible('#modal-body .explorer'), 5000);
  await A.page.keyboard.press('j');
  const jClosed = await T(A.page, () => document.querySelector('#modal').hidden);
  check('Explorer\'s Journal: opens and closes by keyboard, announced by its title, found place described', ej1.inModal && /Explorer/.test(ej1.title ?? '') && /Explorer/.test(ej1.btn ?? '') && /The Old Well/.test(ej1.well) && /Found /.test(ej1.well) && ej1.sr > 10 && ej2.closed && ej2.focus === 'btn-explore' && jOpen && jClosed, JSON.stringify({ ...ej1, well: ej1.well.slice(0, 40), ...ej2, jOpen, jClosed }));
  // the journal's text in all 6 languages (no untranslated keys, English not shown in other languages)
  const ejTitles = { en: 'Explorer\u2019s Journal', 'zh-Hans': '探索日志', 'zh-Hant': '探索日誌', ms: 'Jurnal Penjelajah', ko: '탐험 일지', ja: '探検日誌' };
  const ejLang = {};
  for (const [lg, title] of Object.entries(ejTitles)) {
    await A.page.selectOption('#hud-lang', lg);
    await A.page.click('#btn-explore'); await until(() => A.page.isVisible('#modal-body .explorer'), 5000);
    const txt = await A.page.textContent('#modal-body');
    ejLang[lg] = txt.includes(title) && !/\b(find|explore|passport)\.[a-z]/i.test(txt) && (lg === 'en' || !txt.includes('Not yet found')) && (await A.page.getAttribute('#btn-explore', 'aria-label')) === title;
    await A.page.keyboard.press('Escape');
  }
  await A.page.selectOption('#hud-lang', 'en');
  check('Explorer\'s Journal: text in all 6 languages', Object.values(ejLang).length === 6 && Object.values(ejLang).every(Boolean), JSON.stringify(ejLang));

  // feeding the koi together
  // toasts fade after 4 s: record every one as it appears (slow CI machines check later)
  const logToasts = (page) => T(page, () => { window.__toastLog = []; new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => window.__toastLog.push(n.textContent)))).observe(document.getElementById('toasts'), { childList: true }); });
  const toastsSeen = (page) => T(page, () => window.__toastLog.join(' | '));
  await logToasts(A.page); await logToasts(B.page);
  await teleport(A.page, 'pond'); await teleport(B.page, 'pond'); await A.page.waitForTimeout(1500);
  // the zone's buttons appear on the next zone update, which can take a few seconds on the slow CI runner
  await until(() => A.page.isVisible('#actions button[data-a="koi"]'), 15000);
  check('Koi: Lotus Pond offers feeding the koi', await A.page.isVisible('#actions button[data-a="koi"]'));
  const koi0 = await T(B.page, () => window.__t034.world.apis.pond.gathered());
  await clickAction(A.page, 'koi');
  await until(async () => (await T(A.page, () => window.__t034.world.apis.pond.gathered())) >= 3, 8000);
  const koiA = await T(A.page, () => window.__t034.world.apis.pond.gathered());
  check('Koi: fish gather at the food', koiA >= 3, `gathered=${koiA}`);
  await until(async () => (await T(B.page, () => window.__t034.world.apis.pond.gathered())) >= 3, 8000);
  const koiB = await T(B.page, () => window.__t034.world.apis.pond.gathered());
  check('Koi: another visitor sees the koi gather (shared over network)', koi0 === 0 && koiB >= 3, `before=${koi0} after=${koiB}`);
  check('Koi: other visitor is told who is feeding', (await toastsSeen(B.page)).includes('Tester A is feeding the koi'), (await toastsSeen(B.page)).slice(0, 200));
  // "together" means within 12 s of each other: on a slow machine B's turn may come later than that, so both feed again (CI #70)
  const cheered = async () => (await toastsSeen(A.page)).includes('feeding the koi together');
  const idle = (v) => until(async () => (await state(v.page)).act === null, 30000, 300);
  await clickAction(B.page, 'koi');
  for (let i = 0; i < 4 && !(await until(cheered, 6000)); i++) {
    await idle(A); await idle(B);
    await Promise.all([A, B].map((v) => T(v.page, () => { window.__t034.doAction('koi'); })));
  }
  await idle(A); await idle(B);
  check('Koi: feeding together is celebrated', (await toastsSeen(A.page)).includes('feeding the koi together'), (await toastsSeen(A.page)).slice(0, 200));
  await snap(A.page, `${SHOTS}/koi.png`);
  await T(B.page, () => { const a = window.__t034; window.__koiN = 0; const orig = a.onPeerAct.bind(a); a.onPeerAct = (id, k, d) => { if (k === 'koi') window.__koiN++; orig(id, k, d); }; });
  await A.page.waitForTimeout(1100);
  await T(A.page, () => { const a = window.__t034; a.net.send({ t: 'act', k: 'koi', d: [150, 150] }); a.net.send({ t: 'act', k: 'koi', d: 'x' }); a.net.send({ t: 'act', k: 'koi', d: [a.controls.pos.x - 3, a.controls.pos.z - 3] }); });
  await until(async () => (await T(B.page, () => window.__koiN)) > 0, 4000);
  await B.page.waitForTimeout(500);
  const koiN = await T(B.page, () => window.__koiN);
  check('Security: server relays nearby koi food but rejects far or malformed', koiN === 1, `relayed=${koiN} (expected 1 of 3)`);

  // ------------------------------------------------------------------ Phase 3: temple cats and puppies
  const petInfo = await T(A.page, () => { const P = window.__t034.pets; return { list: P.info(), names: P.list.map((p) => p.def.name), tris: P.triangles() }; });
  const kinds = { cat: petInfo.list.filter((p) => p.kind === 'cat').length, puppy: petInfo.list.filter((p) => p.kind === 'puppy').length };
  const personalities = [...new Set(petInfo.list.map((p) => p.personality))];
  const named = petInfo.names.every((n) => ['en', 'zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja'].every((l) => n[l]));
  check('Animals: temple cats and puppies, named in 6 languages, with 4 personalities', kinds.cat >= 3 && kinds.puppy >= 2 && named && personalities.length === 4, JSON.stringify({ ...kinds, personalities, named }));
  check('Animals: cats and puppies stay within the triangle budget', petInfo.tris.total < 40000 && Math.max(...petInfo.tris.perAnimal) < 4000, JSON.stringify(petInfo.tris));
  const ts = await T(A.page, () => Math.floor(window.__t034.net.serverNow() / 1000) + 7);
  const routeAt = (v) => T(v.page, (ts) => window.__t034.pets.list.map((_, i) => { const q = window.__t034.pets.placeAt(i, ts); return [+q.x.toFixed(2), +q.z.toFixed(2)]; }), ts);
  const [ra, rb] = [await routeAt(A), await routeAt(B)];
  const clocks = await Promise.all([A, B].map((v) => T(v.page, () => window.__t034.net.serverNow())));
  check('Animals: every visitor sees them in the same place (shared clock)', JSON.stringify(ra) === JSON.stringify(rb) && Math.abs(clocks[0] - clocks[1]) < 2000, JSON.stringify({ same: JSON.stringify(ra) === JSON.stringify(rb), clockGap: Math.round(clocks[0] - clocks[1]) }));
  const pondPet = petInfo.list.findIndex((p) => p.id === 'fufu');
  // the animal wanders, so step beside it until the Pet button appears (slow CI renders few frames)
  const besidePet = (v, i) => until(async () => {
    await T(v.page, (i) => { const a = window.__t034, q = a.pets.list[i].pos; a.controls.teleport(q.x + 1.2, q.z, -Math.PI / 2); }, i);
    await v.page.waitForTimeout(500);
    return v.page.isVisible('#actions button[data-a="pet"]');
  }, 25000, 200);
  const lods = await T(A.page, () => window.__t034.pets.info().map((p) => p.lod));
  check('Animals: near ones in full detail, far ones culled', lods[pondPet] !== 'hidden' && lods.filter((l) => l === 'hidden').length >= 3, lods.join(','));
  const shown = await besidePet(A, pondPet);
  const petLabel = shown ? await A.page.textContent('#actions button[data-a="pet"]') : '';
  check('Animals: a Pet button with the animal\'s name appears beside it', shown && /Pet Lucky/.test(petLabel), petLabel);
  await logToasts(B.page);
  // record reactions inside each page: a slow CI machine may poll after a 4-second reaction has ended
  const watchPets = (v) => T(v.page, () => {
    const a = window.__t034, P = a.pets; window.__petLog = { reacts: [], hearts: 0, kneel: false };
    const react = P.react.bind(P); P.react = (i, k, f) => { window.__petLog.reacts.push(`${i}:${k}`); react(i, k, f); };
    const upd = P.update.bind(P); P.update = (...args) => { upd(...args); const L = window.__petLog; L.hearts = Math.max(L.hearts, P.hearts()); L.kneel ||= a.me.pose === 'kneel' && a.runner.spec?.id === 'pet'; };
  });
  await watchPets(A); await watchPets(B);
  await clickAction(A.page, 'pet');
  await until(async () => (await T(A.page, () => window.__petLog.hearts)) > 0, 10000);
  const petA = await T(A.page, () => window.__petLog);
  check('Animals: petting makes it react with hearts', petA.reacts.includes(`${pondPet}:pet`) && petA.hearts > 0 && petA.kneel, JSON.stringify(petA));
  await until(async () => (await T(B.page, () => window.__petLog.reacts)).includes(`${pondPet}:pet`), 10000);
  const petB = await T(B.page, () => window.__petLog.reacts);
  await until(async () => (await toastsSeen(B.page)).includes('Tester A is petting Lucky'), 6000);
  check('Animals: another visitor sees the petting', petB.includes(`${pondPet}:pet`) && (await toastsSeen(B.page)).includes('Tester A is petting Lucky'), `${petB} | ${(await toastsSeen(B.page)).slice(0, 160)}`);
  await snap(A.page, `${SHOTS}/pet-petting.png`);
  await until(async () => (await state(A.page)).act === null, 15000);
  await besidePet(A, pondPet);
  await clickAction(A.page, 'feedPet');
  const fedB = await until(async () => (await T(B.page, () => window.__petLog.reacts)).includes(`${pondPet}:feed`), 10000);
  await snap(A.page, `${SHOTS}/pet-feeding.png`);
  const sealed = await until(() => T(A.page, () => !!JSON.parse(localStorage.getItem('t034.passport')).seals['do:feedPet']), 25000, 500);
  check('Animals: feeding is shared and earns a passport seal', fedB && sealed, JSON.stringify({ fedB, sealed }));
  await T(B.page, () => { const a = window.__t034; window.__petN = 0; const orig = a.onPeerAct.bind(a); a.onPeerAct = (id, k, d) => { if (k === 'pet') window.__petN++; orig(id, k, d); }; });
  await A.page.waitForTimeout(1100);
  await T(A.page, (i) => { const a = window.__t034, q = a.controls.pos; a.net.send({ t: 'act', k: 'pet', d: [i, 0, q.x + 40, q.z] }); a.net.send({ t: 'act', k: 'pet', d: 'x' }); a.net.send({ t: 'act', k: 'pet', d: [1.5, 3, q.x, q.z] }); a.net.send({ t: 'act', k: 'pet', d: [i, 0, q.x - 1, q.z] }); }, pondPet);
  await until(async () => (await T(B.page, () => window.__petN)) > 0, 4000);
  await B.page.waitForTimeout(500);
  const petN = await T(B.page, () => window.__petN);
  check('Security: server relays petting beside the visitor but rejects far or malformed', petN === 1, `relayed=${petN} (expected 1 of 4)`);
  await A.page.selectOption('#hud-lang', 'zh-Hans');
  await besidePet(A, pondPet);
  const zhLabel = await A.page.textContent('#actions button[data-a="pet"]').catch(() => '');
  check('Animals: names and actions translated (Chinese)', zhLabel.includes('抚摸福福'), zhLabel);
  await A.page.selectOption('#hud-lang', 'en');

  // ------------------------------------------------------------------ Phase 3: the wider living world (LW-08)
  // Look at the Lotus Pond from its bank, place the animals for this exact camera, and measure their cost
  // by drawing the frame with and without them (all in one step, so no slow CI frame can come between).
  const faunaAt = (v, x, z, fx, fz) => T(v.page, ([x, z, fx, fz]) => {
    const a = window.__t034, w = a.world, F = w.fauna;
    a.controls.firstPerson = false; a.controls.teleport(x, z, Math.atan2(fx - x, fz - z)); a.controls.update(0.2); a.camera.updateMatrixWorld(); // dt 0.2: the camera settles at once
    const t = a.clock.elapsedTime; F.update(t, a.camera, w.night, w.rain);
    // animals in range but more than 2 m behind the camera (outside its view)
    const cp = a.camera.position, fw = a.camera.getWorldDirection(new a.camera.position.constructor());
    const behind = F.info().filter((h, i) => { const p = F.where(i, t); return h.d < h.cull && (p[0] - cp.x) * fw.x + (p[1] - cp.y) * fw.y + (p[2] - cp.z) * fw.z < -2; });
    const r = a.renderer, frame = () => { r.render(w.scene, a.camera); return { calls: r.info.render.calls, tris: r.info.render.triangles }; };
    const on = frame(); F.group.visible = false; const off = frame(); F.group.visible = true;
    return { on, off, addCalls: on.calls - off.calls, addTris: on.tris - off.tris, stats: F.stats(), info: F.info(), behind };
  }, [x, z, fx, fz]);
  const fz = await T(A.page, () => {
    const F = window.__t034.world.fauna, c = F.census(), meshes = [];
    window.__t034.world.scene.traverse((o) => { if (o.isInstancedMesh && o.userData.fauna) meshes.push([o.userData.fauna, o.instanceMatrix.count]); });
    return { ...c, meshes, perches: F.perches };
  });
  const everyInstanced = Object.entries(fz.species).every(([sp, n]) => fz.meshes.some(([m, cap]) => m === sp && cap >= n));
  check('Living world: at least 108 animals of 8 or more species, each species one instanced model', fz.total >= 108 && Object.keys(fz.species).length >= 8 && everyInstanced && fz.meshes.length === Object.keys(fz.species).length, JSON.stringify({ total: fz.total, species: fz.species, meshes: fz.meshes.length }));
  const fpond = await faunaAt(A, -51, 33, -62, 30);
  const homes = fpond.info;
  const inPool = homes.filter((h) => h.sp === 'koi').every((h) => Math.abs(Math.abs(h.home[0]) - 20.5) < 0.1 && Math.abs(h.home[2] + 38) < 0.1);
  const byWater = homes.filter((h) => h.sp === 'egret' || h.sp === 'tortoise').every((h) => Math.hypot(h.home[0] + 62, h.home[2] - 30) < 0.1);
  const aloft = homes.filter((h) => (h.sp === 'sparrow' || h.sp === 'dove') && h.home[1] > 3).length;
  check('Living world: koi in the lotus pools, egrets and tortoises at the pond, birds on roofs and in trees', inPool && byWater && aloft >= 14 && fz.perches.roofs > 20, JSON.stringify({ inPool, byWater, aloft, perches: fz.perches }));
  check('Living world: all the animals together cost at most 15 draw calls', fpond.addCalls <= 15 && fpond.stats.calls <= 15 && fpond.stats.near > 0, JSON.stringify({ addCalls: fpond.addCalls, calls: fpond.on.calls, near: fpond.stats.near, far: fpond.stats.far }));
  check('Living world: animals stay within the triangle budget', fpond.addTris <= 6000 && fpond.stats.tris <= fpond.stats.budget && fpond.stats.budget <= 6000, JSON.stringify({ addTris: fpond.addTris, tris: fpond.stats.tris, budget: fpond.stats.budget, perSpecies: fpond.stats.perSpecies }));
  const farAway = homes.filter((h) => h.d > h.cull);
  check('Living world: far-away animals are culled, near ones drawn in full detail', farAway.length >= 10 && farAway.every((h) => h.lod === 'hidden') && homes.some((h) => h.lod === 'near'), JSON.stringify({ far: farAway.length, drawnFar: farAway.filter((h) => h.lod !== 'hidden').length, culled: fpond.stats.culledDistance }));
  // turn round: the pond's animals are now behind the camera and must not be drawn
  const fback = await faunaAt(A, -51, 33, -40, 36);
  check('Living world: animals out of view are skipped', fback.stats.culledView > 0 && fback.behind.length >= 5 && fback.behind.every((h) => h.lod === 'hidden'), JSON.stringify({ culledView: fback.stats.culledView, behind: fback.behind.length, drawn: fback.behind.filter((h) => h.lod !== 'hidden').map((h) => h.sp) }));
  const moves = await T(A.page, () => {
    const F = window.__t034.world.fauna, i = (sp) => F.animals.findIndex((a) => a.sp === sp), d = (p, q) => Math.hypot(p[0] - q[0], p[2] - q[2]);
    return { swallow: +d(F.where(i('swallow'), 100), F.where(i('swallow'), 102)).toFixed(2), koi: +d(F.where(i('koi'), 100), F.where(i('koi'), 104)).toFixed(2), deer: +d(F.where(i('deer'), 100), F.where(i('deer'), 160)).toFixed(2) };
  });
  check('Living world: swallows fly, koi swim and deer wander', moves.swallow > 1 && moves.koi > 0.2 && moves.deer > 0.5, JSON.stringify(moves));
  // every visitor's animals run on the server's shared clock
  const faunaClocks = await Promise.all([A, B].map((v) => T(v.page, () => window.__t034.world.faunaClock() % 86400)));
  check('Living world: animals follow the shared server clock (two visitors agree)', Math.abs(faunaClocks[0] - faunaClocks[1]) < 3, JSON.stringify(faunaClocks.map((c) => +c.toFixed(2))));
  // walk up to a deer: it moves away, then settles back once the visitor leaves
  const deer = await T(A.page, () => { const F = window.__t034.world.fauna, i = F.animals.findIndex((a) => a.sp === 'deer'); const p = F.where(i, window.__t034.world.faunaClock() % 86400); window.__t034.controls.teleport(p[0] + 2, p[2] + 2, 0); return { i, p }; });
  let near = null;
  await until(async () => { near = await T(A.page, (i) => window.__t034.world.fauna.reacting().find((r) => r.i === i) ?? null, deer.i); return near && near.st > 0.5; }, 15000);
  await T(A.page, () => window.__t034.controls.teleport(0, 60, Math.PI));
  let after = 1; await until(async () => { after = await T(A.page, (i) => window.__t034.world.fauna.animals[i].st, deer.i); return near && after < near.st - 0.1; }, 30000);
  check('Living world: a deer moves away from a visitor who comes close, then settles back', !!near && near.st > 0.5 && after < near.st, JSON.stringify({ near, after: +after.toFixed(2) }));
  await snap(A.page, `${SHOTS}/fauna-pond.png`);

  // ask a monk
  await A.page.click('#actions button[data-a="more"]'); await A.page.click('#modal-body [data-a="ask"]');
  const askMenu = await T(A.page, () => document.querySelectorAll('#modal-body [data-q]').length);
  check('Ask a monk: question menu offered', askMenu === 9, `questions=${askMenu}`);
  await A.page.click('#modal-body [data-q="1"]');
  const ans = await A.page.textContent('#modal-body .ask-a');
  check('Ask a monk: monk answers how to offer incense', /incense|burner/i.test(ans), ans.slice(0, 80));
  await A.page.click('#modal-body [data-q="menu"]'); await A.page.click('#modal-body [data-q="next"]');
  const nxt = await A.page.textContent('#modal-body .ask-a');
  check('Ask a monk: suggests an unvisited place', /not yet visited|every corner/.test(nxt), nxt.slice(0, 80));
  check('Ask a monk: earns a passport seal', await T(A.page, () => !!JSON.parse(localStorage.getItem('t034.passport')).seals['do:ask']));
  await A.page.keyboard.press('Escape');
  await A.page.selectOption('#hud-lang', 'zh-Hans'); await A.page.waitForTimeout(250);
  await A.page.click('#actions button[data-a="more"]'); await A.page.click('#modal-body [data-a="ask"]');
  check('Ask a monk: available in Chinese', (await A.page.textContent('#modal-body')).includes('怎样上香'));
  await A.page.keyboard.press('Escape'); await A.page.selectOption('#hud-lang', 'en');

  // ------------------------------------------------------------------ Phase 2 polish: materials, water, ambience (visitor A: to the pond, into a hall, then back where it was)
  const polBack = await T(A.page, () => { const c = window.__t034.controls; return [c.pos.x, c.pos.z, c.yaw]; });
  await teleport(A.page, 'pond');
  await until(() => T(A.page, () => window.__t034.zone?.id === 'pond'), 15000);
  const pol = await T(A.page, () => {
    const a = window.__t034, P = a.polish, keys = a.renderer.info.programs.map((p) => p.cacheKey);
    return { n: Object.keys(P.applied).length, kinds: new Set(Object.values(P.applied)).size, bump: P.bump, compiled: P.compiled, polProgs: keys.filter((k) => k.includes('|pol:')).length, waterProgs: keys.filter((k) => k.includes('|water')).length };
  });
  check('Polish: roofs, lacquer, gilt, stone, wood and plaster carry procedural detail on their shared materials (bump at medium)', pol.n >= 14 && pol.kinds === 7 && pol.bump && pol.compiled > 0 && pol.polProgs >= 5 && pol.waterProgs >= 1, JSON.stringify(pol));
  const wat0 = await T(A.page, () => ({ t: window.__t034.water.stats.time, r: window.__t034.water.stats.rises }));
  // a koi rises in a pool near A. Rise timers run on frame time, which crawls on CI's software renderer,
  // so rises already counted near the spawn pools also prove it; otherwise wait for a new one
  const rose = wat0.r > 0 || await until(() => T(A.page, (r0) => window.__t034.water.stats.rises > r0, wat0.r), 60000);
  await until(() => T(A.page, (t0) => window.__t034.water.stats.time > t0 + 0.2, wat0.t), 30000); // the surface clock moves on
  const wat = await T(A.page, () => { const W = window.__t034.water; return { bodies: W.bodies.length, pond: W.bodies.some((b) => Math.hypot(b.x + 62, b.z - 30) < 2 && b.r > 9), fall: W.bodies.some((b) => b.fall), ...W.stats }; });
  check('Water: pond, waterfall pool and lotus pools ripple; food and rising koi start rings, and the surface animates', wat.bodies >= 4 && wat.pond && wat.fall && wat.fed >= 1 && !!rose && wat.ripples > wat.fed && wat.time > wat0.t && !wat.low, JSON.stringify({ ...wat, wat0, rose: !!rose }));
  const amb = await T(A.page, async () => { const S = window.__t034.ambience.stats, k0 = S.ticks; await new Promise((r) => setTimeout(r, 900)); return { layers: S.layers.join(','), ticking: S.ticks > k0, live: S.live, phase: S.phase, ...S.levels }; });
  check('Ambience: trickle, rustle, room tone and creature layers run on their own timer; the pond trickles nearby by day', amb.layers === 'trickle,rustle,roomTone,creatures' && amb.ticking && amb.live && amb.phase === 'day' && amb.trickle > 0.05 && amb.room < 0.01, JSON.stringify(amb));
  const hush = await T(A.page, () => {
    const a = window.__t034, S = a.ambience.stats, here = a.here;
    a.here = { ...(here ?? {}), quiet: true }; a.ambience.tick(); const quiet = { q: S.quiet, trickle: S.levels.trickle, rustle: S.levels.rustle };
    a.here = here; a.ambience.tick(); const normal = S.levels.trickle;
    a.sound.prefs.muted = true; a.ambience.tick(); const mutedLive = S.live;
    a.sound.prefs.muted = false; a.ambience.tick();
    return { quiet, normal, mutedLive, back: S.live };
  });
  check('Ambience: a quiet room softens it, and nothing is scheduled while sound is muted', hush.quiet.q && hush.quiet.trickle < hush.normal && hush.mutedLive === false && hush.back === true, JSON.stringify(hush));
  await teleport(A.page, 'mainHall');
  const inside = await until(() => T(A.page, () => { const S = window.__t034.ambience.stats; return S.indoor && S.levels.room > 0.02 && S.levels.trickle < 0.01; }), 12000);
  check('Ambience: inside a hall a soft room tone fades in and the pond falls away', !!inside, JSON.stringify(await T(A.page, () => { const S = window.__t034.ambience.stats; return { indoor: S.indoor, ...S.levels }; })));
  await T(A.page, ([x, z, y]) => window.__t034.controls.teleport(x, z, y), polBack);

  // ------------------------------------------------------------------ v1.3 Guanyin legends
  const legendInfo = await T(A.page, () => {
    const w = window.__t034.world; const ids = []; w.scene.traverse((o) => { if (o.userData?.structureId) ids.push(o.userData.structureId); });
    return { apis: Object.keys(w.apis ?? {}), ids };
  });
  check('Legends: dragon flies through the temple', legendInfo.apis.includes('dragon'), legendInfo.apis.join(','));
  // slow CI renders a frame every few seconds, so wait for the dragon to move instead of a fixed pause
  const d1 = await T(A.page, () => window.__t034.world.apis.dragon.headPos()); let d2 = d1;
  await until(async () => { d2 = await T(A.page, () => window.__t034.world.apis.dragon.headPos()); return Math.hypot(d1[0] - d2[0], d1[2] - d2[2]) > 0.5; }, 30000, 500);
  check('Legends: the white dragon is moving', Math.hypot(d1[0] - d2[0], d1[2] - d2[2]) > 0.5 && d2[1] > 3, JSON.stringify({ d1, d2 }));

  // ------------------------------------------------------------------ v1.4 living garden
  const garden = await T(A.page, () => {
    const species = new Set(); let cards = 0; const animals = {};
    window.__t034.world.scene.traverse((o) => {
      if (o.userData.leafSpecies) { o.userData.leafSpecies.forEach((s) => species.add(s)); cards += o.count; }
      if (o.userData.animal) animals[o.userData.animal] = o.userData.blink;
    });
    return { species: [...species], cards, animals, hair: window.__t034.world.apis.dragon.hair() };
  });
  check('Trees: crowns are built from leaf cards for 8+ species', garden.species.length >= 8 && garden.cards > 3000, JSON.stringify({ n: garden.species.length, cards: garden.cards }));
  check('Animals: every pair blinks, foxes and red pandas included', Object.keys(garden.animals).length >= 9 && Object.values(garden.animals).every(Boolean) && 'fox' in garden.animals && 'redPanda' in garden.animals, JSON.stringify(garden.animals));
  check('Dragon: a flowing mane of hair strands', garden.hair > 120, `hair=${garden.hair}`);
  for (const z of ['miaoshan', 'longnu', 'sudhana', 'fishbasket', 'putuo', 'willow']) {
    await teleport(A.page, z);
    const ok = await until(() => A.page.isVisible('#actions button[data-a="legend"]'), 15000, 300);
    if (!ok) { check(`Legends: corner ${z} offers its story`, false); continue; }
    await clickAction(A.page, 'legend');
    await A.page.waitForSelector(`#modal-body .legend[data-legend="${z}"]`, { timeout: 60000 }).catch(() => {});
    const len = await T(A.page, () => document.querySelector('#modal-body .legend')?.textContent.length ?? 0);
    check(`Legends: corner ${z} tells its story`, len > 300, `chars=${len}`);
    await A.page.keyboard.press('Escape');
  }
  await A.page.selectOption('#hud-lang', 'zh-Hans'); await teleport(A.page, 'longnu'); await A.page.waitForTimeout(500);
  await clickAction(A.page, 'legend'); await A.page.waitForTimeout(500);
  check('Legends: stories available in Chinese', (await A.page.textContent('#modal-body')).includes('龙女'));
  await A.page.keyboard.press('Escape'); await A.page.selectOption('#hud-lang', 'en');
  const pp2 = await T(A.page, () => JSON.parse(localStorage.getItem('t034.passport') || '{}').seals ?? {});
  check('Legends: hearing a legend earns a passport seal', !!pp2['do:legend'] && !!pp2['zone:willow']);

  // ------------------------------------------------------------------ WD-05: seven new halls
  {
    // in-page click with a time limit (Playwright's click waits for animation frames, which CI may barely produce)
    const act = (id) => Promise.race([
      T(A.page, async (a) => { for (let i = 0; i < 140; i++) { const b = document.querySelector(`#actions button[data-a="${a}"]`); if (b) { b.click(); return true; } await new Promise((r) => setTimeout(r, 200)); } return false; }, id), // waits for the zone buttons after a teleport
      new Promise((res) => setTimeout(() => res(false), 30000)),
    ]);
    const HALLS = { drum: 'drum', ksitigarbha: 'candle', arhats: 'arhats', medicine: 'candle', guandi: 'candle', dining: 'meal', guest: 'ask', teahouse: 'tea' };
    const LANG6 = ['en', 'zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja'];
    const names = await T(A.page, ([ids, langs]) => ids.map((id) => { const z = window.__t034.world.cfg.zones.find((zz) => zz.id === id); return z ? [id, langs.every((l) => (z.name[l] ?? '').length > 0) && new Set(langs.map((l) => z.name[l])).size >= 3, z.name['zh-Hant']] : [id, false]; }), [Object.keys(HALLS), LANG6]);
    check('Halls (WD-05): the eight new zones exist with names in all six languages', names.every(([, ok]) => ok), JSON.stringify(names));
    // each hall: reachable, its zone is recognised, its own practice and its story are offered, Little Lotus has a note for it
    const budgets = {};
    for (const [z, a] of Object.entries(HALLS)) {
      await teleport(A.page, z);
      const inZone = await until(async () => (await state(A.page)).zone === z, 10000);
      const offered = await until(() => T(A.page, (x) => !!document.querySelector(`#actions button[data-a="${x}"]`) && !!document.querySelector('#actions button[data-a="legend"]'), a), 10000, 300);
      const tip = await T(A.page, () => window.__t034.guideTips().find((x) => x.kind === 'etiquette')?.text ?? '');
      budgets[z] = await T(A.page, () => { const a = window.__t034; a.renderer.render(a.world.scene, a.camera); return a.renderer.info.render.calls; });
      check(`Halls: ${z} is reachable and offers its practice (${a}) and story`, inZone && offered && tip.length > 20, JSON.stringify({ zone: (await state(A.page)).zone, offered, tip: tip.slice(0, 60) }));
    }
    // focal figures and furnishings are in the scene
    const inv = await T(A.page, () => {
      const w = window.__t034.world, I = w.inventory;
      const ids = new Set(); w.scene.traverse((o) => { if (o.isMesh && o.name === 'arhats') for (const i of o.geometry.attributes.aId.array) ids.add(i); }); const arhatCopies = ids.size;
      return {
        halls: ['地藏殿', '羅漢堂', '藥師殿', '素食堂', '客堂', '茶室'].filter((h) => I[h]?.type === 'hall').length,
        ksitigarbha: I.ksitigarbha?.type === 'ksitigarbha' && I.ksitigarbha.tris > 2000, medicine: (I.medicineBuddha?.buddhas ?? []).includes('bhaisajya'),
        arhats: w.apis.arhats?.count(), arhatCopies, drum: !!(I.drumTower && w.apis.drum?.strike), rooms: ['diningRoom', 'guestRoom', 'teaRoom'].filter((r) => I[r]?.tris > 1000).length,
        tris: ['drumTower', 'drum', '地藏殿', 'ksitigarbhaAltar', '羅漢堂', '藥師殿', 'medicineBuddha', 'medicineAltar', '素食堂', 'diningRoom', '客堂', 'guestRoom', '茶室', 'teaRoom'].reduce((s, k) => s + (I[k]?.tris ?? 0), 0), statues: I.arhats?.tris + I.ksitigarbha?.tris,
      };
    });
    check('Halls: Ksitigarbha, the Medicine Buddha, 18 arhats, the drum and the furnished tea, dining and guest rooms are present', inv.halls === 6 && inv.ksitigarbha && inv.medicine && inv.arhats === 18 && inv.arhatCopies === 18 && inv.drum && inv.rooms === 3, JSON.stringify(inv));
    check('Halls: budgets (under 1000 draw calls in every new hall, under 60k triangles added, the painted statues under 320k and hidden from afar)', Math.max(...Object.values(budgets)) < 1000 && inv.tris < 60000 && inv.statues < 320000, JSON.stringify({ calls: budgets, tris: inv.tris, statues: inv.statues }));
    // the owner's statues of 2026-12-26: each in its own hall, with its sacred companion; the thousand-arm Guanyin stays where it was
    const sacred = await T(A.page, () => { const w = window.__t034.world, I = w.inventory, P = w.apis; return { dizang: P.ksitigarbha?.mount?.(), guanyin: P.guanyinDragon?.mount?.(), yaoshi: I.lapisBuddha?.buddhas?.[0], guan: P.guandi?.company?.().join(), hall: I['關帝殿']?.type, thousand: I.thousandArm?.type, tris: ['ksitigarbha', 'guanyinDragon', 'lapisBuddha', 'guandi'].map((k) => I[k]?.tris), names: ['arhats'].map(() => { const a = P.arhats; return a.name(0)?.en + '/' + a.name(8)?.['zh-Hans'] + '/' + a.name(17)?.ja; })[0] }; });
    check('Statues: Ksitigarbha on Diting, Guanyin on the dragon, the lapis Medicine Buddha, and Lord Guan with his companions and horse; the thousand-arm Guanyin is kept', sacred.dizang === 'diting' && sacred.guanyin === 'dragon' && sacred.yaoshi === 'bhaisajya' && sacred.guan === 'guanyu,zhoucang,guanping,redhare' && sacred.hall === 'hall' && sacred.thousand === 'thousandArmGuanyin' && sacred.tris.every((n) => n > 8000 && n < 110000) && sacred.names === 'Joyful Arhat/降龙罗汉/看門羅漢', JSON.stringify(sacred));
    // arriving in a hall shows the tall statue whole: its crown and its foot are both on the screen
    const seen = {};
    for (const [z, id] of [['guandi', 'guandi'], ['ksitigarbha', 'ksitigarbha'], ['guanyin', 'guanyinDragon'], ['meditation', 'lapisBuddha']]) {
      await teleport(A.page, z);
      seen[z] = await until(() => T(A.page, (n) => { const a = window.__t034, g = a.world.scene.getObjectByName(n), top = a.controls.gaze; if (!top || !g) return null; const c = a.camera; c.updateMatrixWorld(); const hi = top.clone().project(c).y, lo = g.getWorldPosition(top.clone()).project(c).y; return hi < 0.9 && hi > 0.1 && lo > -0.9 ? [hi, lo].map((v) => +v.toFixed(2)) : null; }, id), 25000, 400);
    }
    check('Statues: on arriving, the camera tilts up so each tall statue is seen whole', Object.values(seen).every(Boolean), JSON.stringify(seen));
    // the old sweeping monk: 20 or more different named forms, each keeping his feet out of the floor and each unlike the others; he goes round them by himself
    await teleport(A.page, 'library'); await until(async () => (await state(A.page)).zone === 'library', 20000);
    const monk = await T(A.page, () => {
      const m = window.__t034.world.apis.sweeper, names = m.names(), ids = m.ids(), lens = m.lens(), langs = ['en', 'zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja']; let low = 9; const shapes = [];
      ids.forEach((_, i) => { let best = '', far = -1; for (let k = 0; k <= 12; k++) { m.show(i, (lens[i] * k) / 12); const f = m.feet(), t = m.tip(); low = Math.min(low, f[0][1], f[1][1]); const v = [...f[0], ...f[1], ...t], d = Math.hypot(...v.map((q) => q - 0.4)); if (!v.every(Number.isFinite)) low = -99; if (d > far) { far = d; best = v.map((q) => q.toFixed(1)).join(); } } shapes.push(best); });
      m.show(-1); return { n: ids.length, ids: new Set(ids).size, shapes: new Set(shapes).size, named: names.every((x) => langs.every((l) => x[l]?.length > 1)), low: +low.toFixed(3) };
    });
    const forms = new Set(); const round = await until(async () => { const q = await T(A.page, () => { const n = window.__t034.world.apis.sweeper.now(); return [n.move, n.name.en]; }); forms.add(q[1]); return forms.size >= 3; }, 90000, 700);
    check('Library: the sweeping monk knows at least 20 different kung fu forms, keeps his feet on the floor, and flows between sweeping and forms by himself', monk.n >= 20 && monk.ids === monk.n && monk.shapes === monk.n && monk.named && monk.low > -0.02 && round, JSON.stringify({ ...monk, forms: [...forms] }));
    // the two chefs of the dining hall: each act named in six languages, feet on the stage, tools really meeting, and both going round by themselves
    await teleport(A.page, 'dining'); await until(async () => (await state(A.page)).zone === 'dining', 20000);
    const duel = await T(A.page, () => {
      const m = window.__t034.world.apis.chefs, ids = m.ids(), lens = m.lens(), langs = ['en', 'zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja']; let low = 9, near = 9, far = 0, meet = 9;
      ids.forEach((_, i) => { for (let k = 0; k <= 40; k++) { m.show(i, (lens[i] * k) / 40); const s = m.see(); if (![...s.feet, ...s.tips.flat(), s.apart].every(Number.isFinite)) low = -99; low = Math.min(low, ...s.feet); near = Math.min(near, s.apart); far = Math.max(far, s.apart); meet = Math.min(meet, Math.hypot(...s.tips[0].map((v, q) => v - s.tips[1][q]))); } });
      m.show(-1); return { n: ids.length, ids: new Set(ids).size, named: m.names().every((x) => langs.every((l) => x[l]?.length > 1)), low: +low.toFixed(3), near: +near.toFixed(2), far: +far.toFixed(2), meet: +meet.toFixed(2) };
    });
    const acts = new Set(); let blows = 0; const cooking = await until(async () => { const q = await T(A.page, () => { const n = window.__t034.world.apis.chefs.now(); return [n.act, n.hits]; }); acts.add(q[0]); blows = q[1]; return acts.size >= 2 && blows >= 1; }, 120000, 700);
    check('Dining hall: two chefs cook at their stoves and meet in the middle for a friendly bout, round after round', duel.n >= 8 && duel.ids === duel.n && duel.named && duel.low > -0.02 && duel.near > 1.2 && duel.far > 5.5 && duel.meet < 0.45 && cooking, JSON.stringify({ ...duel, acts: [...acts], blows }));
    // the bamboo forest: swordsmen on bending stalks, green guardians who come down, a ring of poles, a bow at the end
    await teleport(A.page, 'bamboo'); await until(async () => (await state(A.page)).zone === 'bamboo', 20000);
    const grove = await T(A.page, () => {
      const m = window.__t034.world.apis.bambooDuel, ids = m.ids(), from = m.starts(), round = m.round(), langs = ['en', 'zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja']; let low = 9, high = 0, bend = 0, near = 9, guards = 9;
      for (let k = 0; k <= 60; k++) { m.show((round * k) / 60.01); const s = m.see(), [a, c] = s.people; if (!s.people.every((p) => [p.x, p.y, p.z, p.low].every(Number.isFinite))) low = -99; low = Math.min(low, ...s.people.map((p) => p.low)); high = Math.max(high, a.y, c.y); bend = Math.max(bend, s.bend); near = Math.min(near, Math.hypot(a.x - c.x, a.y - c.y, a.z - c.z)); guards = Math.min(guards, ...s.people.slice(2).map((p) => p.y)); }
      m.show(-1); return { n: ids.length, people: m.see().people.length, named: m.names().every((x) => langs.every((l) => x[l]?.length > 1)), ordered: from.every((v, i) => !i || v > from[i - 1]), low: +low.toFixed(3), high: +high.toFixed(1), bend: +bend.toFixed(1), near: +near.toFixed(2), guards: +guards.toFixed(2) };
    });
    const t0 = await T(A.page, () => window.__t034.world.apis.bambooDuel.see().at); const flows = await until(async () => (await T(A.page, () => window.__t034.world.apis.bambooDuel.see().at)) !== t0, 30000, 300);
    check('Bamboo forest: two swordsmen on the bending bamboo and four green guardians play their friendly bout, feet never through the ground', grove.n === 8 && grove.people === 6 && grove.named && grove.ordered && grove.low > -0.05 && grove.high > 5 && grove.bend > 3 && grove.near > 0.4 && grove.guards < 0.1 && flows, JSON.stringify(grove));
    // the Field of Merit: 神農 with his story, and many butterflies that stay over the garden, each a different place a moment later
    await teleport(A.page, 'garden'); await until(async () => (await state(A.page)).zone === 'garden', 20000);
    const meadow = await T(A.page, () => { const a = window.__t034, w = a.world, L = w.apis.butterflies.list(), o = w.apis.butterflies.origin(), S = w.scene.getObjectByName('shennong'); window.__fly = L.map((f) => f.at.toArray());
      const P = L.map((f) => f.at.clone().add(o)); return { n: L.length, kinds: new Set(L.map((f) => f.colour.getHex())).size, inside: P.filter((p) => p.x > 48 && p.x < 70 && p.z > 44 && p.z < 65).length, low: +Math.min(...P.map((p) => p.y - w.groundY(p.x, p.z))).toFixed(2), man: !!S && S.getWorldPosition(P[0].clone()).toArray().every(Number.isFinite), closed: Math.hypot(...w.collide(59, 60.1).map((v, i) => v - [59, 60.1][i])) > 0.8 }; });
    const flit = await until(() => T(A.page, () => window.__t034.world.apis.butterflies.list().filter((f, i) => Math.hypot(...f.at.toArray().map((v, k) => v - window.__fly[i][k])) > 0.3).length > 30), 40000, 400);
    await clickAction(A.page, 'legend'); const tale = await until(() => T(A.page, () => document.querySelector('#modal-body .legend[data-legend="garden"]')?.textContent.length > 300), 60000, 300); await A.page.keyboard.press('Escape');
    check('Field of Merit: Shennong stands in the garden with his story, among many butterflies of many colours', meadow.n >= 40 && meadow.kinds >= 7 && meadow.inside === meadow.n && meadow.low > 0.05 && meadow.man && meadow.closed && flit && tale, JSON.stringify({ ...meadow, flit, tale }));
    // the Lotus Pond: koi in the water, a bridge one can walk to the pavilion, and railings and banks that keep visitors dry
    const pool = await T(A.page, () => { const w = window.__t034.world, K = w.apis.pond.koi(), [cx, cz] = w.cfg.pondCenter, wet = [];
      const go = (x, z, tx, tz) => { for (let i = 0; i < 260; i++) { const d = Math.hypot(tx - x, tz - z); if (d < 0.1) break; [x, z] = w.collide(cx + x + ((tx - x) / d) * 0.1, cz + z + ((tz - z) / d) * 0.1).map((v, k) => v - [cx, cz][k]); } return [x, z, w.groundY(cx + x, cz + z)]; };
      let at = [4, -13]; for (const q of [[4, -9], [4, -4], [0, -4], [-1.8, -4]]) at = go(at[0], at[1], q[0], q[1]); const deck = at[2], arrived = Math.hypot(at[0] + 1.8, at[1] + 4);
      for (const s of [[4, -8], [4, -4], [1, -4], [-1.6, -4], [-4.4, -4]]) for (let k = 0; k < 16; k++) { const e = go(s[0], s[1], s[0] + Math.sin(k * 0.3927) * 7, s[1] + Math.cos(k * 0.3927) * 7); if (e[2] < 0.2 && Math.hypot(e[0], e[1]) < 10.3) wet.push(['deck', k]); }
      for (let k = 0; k < 48; k++) { const a = (k / 48) * 6.283, e = go(Math.sin(a) * 13, Math.cos(a) * 13, Math.sin(a + 0.3) * 2, Math.cos(a + 0.3) * 2); if (e[2] < 0.2 && Math.hypot(e[0], e[1]) < 10.3) wet.push(['bank', k]); }
      return { koi: K.length, kinds: new Set(K.map((f) => f.kind)).size, swim: K.every((f) => Math.hypot(f.at.x, f.at.z) < 10.6 && f.at.y < -0.25), deck, arrived: +arrived.toFixed(2), wet }; });
    check('Lotus Pond: koi of many kinds swim under the water; the bridge leads to the pavilion, and nobody can fall in', pool.koi >= 30 && pool.kinds >= 7 && pool.swim && pool.deck > 0.7 && pool.arrived < 0.3 && !pool.wet.length, JSON.stringify(pool));
    // walkable: the path-finder reaches every new hall from the incense courtyard (through the new wall gates)
    const reach = await T(A.page, () => {
      const a = window.__t034, c = a.controls; c.teleport(0, 32.5, Math.PI); c.walkTo(0, 31); // builds the grid
      const out = {};
      for (const id of ['drum', 'ksitigarbha', 'arhats', 'medicine', 'guandi', 'dining', 'guest', 'teahouse']) { const z = a.world.cfg.zones.find((zz) => zz.id === id); const p = c.grid.find(0, 32.5, z.stand[0], z.stand[1]); out[id] = p ? p.length : 0; }
      return out;
    });
    check('Halls: the path-finder finds a walking route to every new hall', Object.values(reach).every((n) => n > 0), JSON.stringify(reach));
    // the drum: three strokes, shared with others, earns a seal
    await teleport(A.page, 'drum'); await until(async () => (await state(A.page)).zone === 'drum', 20000);
    const before = await T(A.page, () => window.__t034.world.apis.drum.strikes());
    await act('drum');
    await until(() => T(A.page, () => window.__t034.runner.spec?.id === 'drum'), 10000, 200);
    await T(A.page, () => { const r = window.__t034.runner; r.advance(); r.advance(); });
    const struck = await until(() => T(A.page, (b) => window.__t034.world.apis.drum.strikes() - b >= 3 && !!JSON.parse(localStorage.getItem('t034.passport')).seals['do:drum'], before), 15000, 300);
    const peerDrum = await until(() => T(B.page, () => window.__t034.world.apis.drum.strikes() > 0), 15000, 400);
    check('Halls: the drum is struck three times (heard by others too) and earns a passport seal', struck && peerDrum, JSON.stringify({ struck, peerDrum }));
    // counting the arhats: each one lights up in turn, the visitor walks along the rows to it, all 18 earn a seal
    await teleport(A.page, 'arhats'); await until(async () => (await state(A.page)).zone === 'arhats', 20000);
    await act('arhats');
    await until(() => T(A.page, () => window.__t034.runner.spec?.id === 'arhats' && window.__t034.runner.state === 'running'), 10000, 200);
    const a0 = await T(A.page, () => ({ lit: window.__t034.world.apis.arhats.lit(), status: document.querySelector('#act-status').textContent }));
    // step to the fifth arhat, then pause the count (the walk carries on) so a slow machine cannot tick past it
    await T(A.page, () => { const r = window.__t034.runner; for (let i = 0; i < 4; i++) r.advance(); r.pause(); });
    const walked = await until(() => T(A.page, () => { const a = window.__t034, p = a.world.apis.arhats.spot(4, 1.7); return Math.hypot(a.controls.pos.x - p[0], a.controls.pos.z - p[1]) < 1.2; }), 60000, 500);
    const a4 = await T(A.page, () => window.__t034.world.apis.arhats.lit());
    await T(A.page, () => { const r = window.__t034.runner; r.resume(); for (let i = 0; i < 14; i++) r.advance(); });
    const arhatSeal = await until(() => T(A.page, () => !!JSON.parse(localStorage.getItem('t034.passport')).seals['do:arhats'] && window.__t034.world.apis.arhats.lit() === -1), 8000, 300);
    check('Halls: counting the arhats lights each in turn, walks the visitor along the rows, and earns a seal', a0.lit === 0 && /Arhat 1 of 18/.test(a0.status) && a4 === 4 && walked && arhatSeal, JSON.stringify({ a0, a4, walked, arhatSeal }));
    // the five contemplations at the dining table
    await teleport(A.page, 'dining'); await until(async () => (await state(A.page)).zone === 'dining', 20000);
    await act('meal');
    await until(() => T(A.page, () => window.__t034.runner.spec?.id === 'meal' && window.__t034.runner.state === 'running'), 10000, 200);
    const m1 = await T(A.page, () => ({ status: document.querySelector('#act-status').textContent, pose: window.__t034.me.pose }));
    await T(A.page, () => { for (let i = 0; i < 5; i++) window.__t034.runner.advance(); });
    const mealSeal = await until(() => T(A.page, () => !!JSON.parse(localStorage.getItem('t034.passport')).seals['do:meal']), 8000, 300);
    check('Halls: the dining hall leads the five contemplations while seated, and earns a seal', /work it took to bring this food/.test(m1.status) && m1.pose === 'sit' && mealSeal, JSON.stringify({ m1, mealSeal }));
    // a candle on the Ksitigarbha altar (and the Medicine Buddha's) lights that hall's own altar
    const lit = {};
    for (const z of ['ksitigarbha', 'medicine', 'guandi']) {
      await teleport(A.page, z); await until(async () => (await state(A.page)).zone === z, 20000);
      await T(A.page, (id) => { const api = window.__t034.world.apis[id + 'Altar']; const f = api.light; api.light = () => { window.__litAltar = id; f(); }; }, z);
      await act('candle');
      await until(() => T(A.page, () => window.__t034.runner.spec?.id === 'candle' && window.__t034.runner.state === 'running'), 10000, 200);
      await T(A.page, () => window.__t034.runner.stop(false));
      lit[z] = await T(A.page, () => window.__litAltar);
    }
    check('Halls: a candle lights the Ksitigarbha, Medicine Buddha and Lord Guan altars', lit.guandi === 'guandi' && lit.ksitigarbha === 'ksitigarbha' && lit.medicine === 'medicine', JSON.stringify(lit));
    // the stories, in all six languages
    const stories = await T(A.page, async (langs) => {
      const a = window.__t034, sel = document.querySelector('#hud-lang'), out = {};
      for (const l of langs) {
        sel.value = l; sel.dispatchEvent(new Event('change'));
        for (const id of ['drum', 'ksitigarbha', 'arhats', 'medicine', 'guandi', 'dining', 'guest', 'teahouse']) {
          a.openLegend(id);
          const el = document.querySelector(`#modal-body .legend[data-legend="${id}"]`);
          out[l + ':' + id] = el ? el.querySelector('h2').textContent + '|' + el.textContent.length : 'missing';
        }
      }
      sel.value = 'en'; sel.dispatchEvent(new Event('change')); a.closeModal();
      return out;
    }, LANG6);
    const titles = new Set(Object.values(stories).map((s) => s.split('|')[0]));
    check('Halls: every hall tells its story in all six languages', Object.values(stories).every((s) => s !== 'missing' && +s.split('|')[1] > 150) && titles.size >= 36, `${titles.size} distinct titles; ${stories['ja:drum']}, ${stories['ms:guest']}`);
    await snap(A.page, `${SHOTS}/zone-arhats.png`);
  }

  // ------------------------------------------------------------------ v1.2 improvements
  // show location of an offering
  await teleport(A.page, 'incense'); await A.page.waitForTimeout(500);
  await T(A.page, () => window.__t034.community.create('lantern', 'Peace to all', 'Tester A', 0xffcc66));
  await tapIn(A.page, '#btn-board'); await A.page.waitForSelector('#modal-body [data-k="lantern"]', { state: 'attached', timeout: 60000 });
  await tapIn(A.page, '#modal-body [data-k="lantern"]'); await A.page.waitForTimeout(400);
  const hasLoc = await A.page.isVisible('#modal-body [data-loc]');
  if (hasLoc) await tapIn(A.page, '#modal-body [data-loc]');
  await until(async () => (await state(A.page)).zone === 'lanterns', 5000);
  check('Board: "show location" takes you to the offering', hasLoc && (await state(A.page)).zone === 'lanterns', `zone=${(await state(A.page)).zone}`);
  // keepsake card
  // in-page clicks: on CI a toast or the modal's opening animation can keep a pointer click waiting (failed CI #54, #55)
  await T(A.page, () => document.getElementById('btn-passport').click());
  await A.page.waitForSelector('#passport-share', { state: 'attached', timeout: 60000 });
  await T(A.page, () => document.getElementById('passport-share').click());
  await A.page.waitForSelector('#share-img', { timeout: 60000 }).catch(() => {});
  const card = await T(A.page, async () => { const i = document.querySelector('#share-img'); if (!i) return null; await i.decode(); return { w: i.naturalWidth, h: i.naturalHeight, dl: !!document.querySelector('#share-dl[download]') }; });
  check('Keepsake card: image generated on the device with a save link', card && card.w === 1080 && card.h === 1350 && card.dl, JSON.stringify(card));
  await snap(A.page, `${SHOTS}/keepsake-card.png`);
  await A.page.keyboard.press('Escape');
  // background sound setting
  await tapIn(A.page, '#btn-settings'); await A.page.waitForSelector('#s-bg', { state: 'attached', timeout: 60000 }); await T(A.page, () => { document.querySelector('#s-bg').checked = true; }); await tapIn(A.page, '#s-save');
  check('Settings: background sound can be switched on', await T(A.page, () => window.__t034.sound.background && JSON.parse(localStorage.getItem('t034.prefs')).background === true));
  await tapIn(A.page, '#btn-settings'); await A.page.waitForSelector('#s-bg', { state: 'attached', timeout: 60000 }); await T(A.page, () => { document.querySelector('#s-bg').checked = false; }); await tapIn(A.page, '#s-save');
  check('Settings: background sound can be switched off', await T(A.page, () => !window.__t034.sound.background));
  // invite link puts a friend in the same room
  await tapIn(A.page, '#btn-visitors');
  check('Invite: visitors panel offers an invite link', await A.page.isVisible('#invite-btn'));
  await A.page.keyboard.press('Escape');
  // ------------------------------------------------------------------ Phase 6: cooperative practice, A and B together
  {
    const back = await T(A.page, () => window.__t034.net.room);
    const errs0 = [A.errors.length, B.errors.length];
    const co = (pg) => T(pg, () => window.__t034.coop.info());
    const seesEachOther = async () => (await T(A.page, () => [...window.__t034.peers.values()].some((p) => p.state.name === 'Tester B'))) && (await T(B.page, () => [...window.__t034.peers.values()].some((p) => p.state.name === 'Tester A')));
    for (const pg of [A.page, B.page]) await T(pg, () => { window.__t034.runner.interrupt(); window.__t034.closeModal?.(); });
    // a family room of their own keeps these checks apart from the day's other counts: A makes it, B follows its code
    await T(A.page, () => window.__t034.net.send({ t: 'mkroom', kind: 'family' }));
    const code = await until(async () => { const r = await T(A.page, () => window.__t034.net.room); return /^[A-Za-z0-9_-]{12}$/.test(r) && r; }, 20000);
    await T(B.page, (c) => window.__t034.net.switchRoom(c), code);
    await until(async () => (await T(B.page, () => window.__t034.net.room)) === code && (await seesEachOther()) && (await co(B.page)).s?.lamps === 0, 30000, 400);
    await teleport(A.page, 'lamps'); await teleport(B.page, 'lamps');
    await until(async () => (await state(A.page)).zone === 'lamps' && (await state(B.page)).zone === 'lamps' && !!(await co(A.page)).bar, 15000);
    const lz = await T(A.page, () => ({ btn: !!document.querySelector('#actions button[data-a="lamps"]'), flames: !!window.__t034.world.apis.lampFlames, inHall: window.__t034.controls.pos.z < -28 && window.__t034.controls.pos.z > -44, bar: window.__t034.coop.info().bar, s: window.__t034.coop.s }));
    check('Lamps together: a 108-lamp stand in the Main Buddha Hall, its own action, and the room\'s count for the day', lz.btn && lz.flames && lz.inHall && /0 \/ \d+/.test(lz.bar) && lz.s?.lamps === 0, JSON.stringify(lz));
    const target = lz.s?.lampTarget ?? 108;
    // A lights a lamp with the button: B sees the shared count rise, and is told who lit it
    await T(B.page, () => (document.querySelector('#toasts').innerHTML = ''));
    await T(A.page, () => document.querySelector('#actions button[data-a="lamps"]').click());
    // looked at until all of it shows: the count, the flames and the message arrive in different frames, seconds apart on a slow machine
    const l1 = { toastB: '' }; await until(async () => { l1.a = await co(A.page); l1.b = await co(B.page); l1.toastB += await B.page.textContent('#toasts'); return l1.a.s?.lamps === 1 && l1.b.s?.lamps === 1 && l1.a.flames?.shown === 1 && l1.b.flames?.shown === 1 && /Tester A lit a lamp/.test(l1.toastB) && /1 \/ /.test(l1.b.bar); }, 30000, 300);
    check('Lamps together: a lamp lit by one visitor shows on the stand for everyone in the room, by name',
      l1.a.s?.lamps === 1 && l1.b.s?.lamps === 1 && l1.a.flames?.shown === 1 && l1.b.flames?.shown === 1 && /Tester A lit a lamp/.test(l1.toastB) && /1 \/ /.test(l1.b.bar),
      JSON.stringify({ a: l1.a.s, fa: l1.a.flames, fb: l1.b.flames, bar: l1.b.bar, toastB: l1.toastB.slice(-120) }));
    // B mutes A: A's next lamp still counts for B, but A is no longer named to B
    await T(B.page, () => { const p = [...window.__t034.peers.values()].find((p) => p.state.name === 'Tester A'); localStorage.setItem('t034.muted', JSON.stringify([p.state.au || 'peer:Tester A'])); document.querySelector('#toasts').innerHTML = ''; });
    await T(A.page, () => window.__t034.net.send({ t: 'coop', k: 'lamp' }));
    await until(async () => (await co(B.page)).s?.lamps === 2, 15000, 300);
    const mutedToast = await B.page.textContent('#toasts');
    await T(B.page, () => localStorage.removeItem('t034.muted'));
    check('Lamps together: a muted visitor\'s lamp counts but they are not named', (await co(B.page)).s?.lamps === 2 && !/Tester A/.test(mutedToast) && /A lamp was lit/.test(mutedToast), mutedToast.slice(0, 160));
    // each visitor lights at most a few lamps a minute (the server checks every message)
    await T(A.page, () => window.__t034.net.send({ t: 'coop', k: 'lamp' }));
    await until(async () => (await co(A.page)).s?.lamps === 3, 15000, 300);
    await T(A.page, () => { document.querySelector('#toasts').innerHTML = ''; window.__t034.net.send({ t: 'coop', k: 'lamp' }); });
    await until(async () => (await co(A.page)).log.includes('rej:lamp:slow'), 15000, 300);
    const slow = { a: await co(A.page), b: await co(B.page), toast: await A.page.textContent('#toasts') };
    check('Lamps together: a 4th lamp within the minute is declined by the server, kindly', slow.a.log.includes('rej:lamp:slow') && slow.a.s?.lamps === 3 && slow.b.s?.lamps === 3 && /up to 3 a minute/.test(slow.toast), JSON.stringify({ log: slow.a.log, n: slow.b.s?.lamps, toast: slow.toast.slice(0, 100) }));
    // B lights the rest (two by message, the last with the button): everyone present receives the verse and the seal
    if (target <= 6) {
      while ((await co(B.page)).s.lamps < target - 1) { const n = (await co(B.page)).s.lamps; await T(B.page, () => window.__t034.net.send({ t: 'coop', k: 'lamp' })); await until(async () => (await co(B.page)).s?.lamps > n, 15000, 300); }
      await T(B.page, () => document.querySelector('#actions button[data-a="lamps"]').click());
      await until(async () => (await co(A.page)).log.includes('done:lamps') && (await co(B.page)).log.includes('done:lamps'), 25000, 300);
      const done = await Promise.all([A.page, B.page].map((pg) => T(pg, () => ({ c: window.__t034.coop.info(), seal: !!JSON.parse(localStorage.getItem('t034.passport')).seals['do:lampsTogether'] }))));
      check('Lamps together: reaching the target gives everyone present the closing verse and a passport seal, and the stand shines in full',
        done.every((d) => d.seal && /thousand years of darkness/.test(d.c.verse) && d.c.flames?.glow && d.c.flames?.halo && d.c.flames?.shown === 108 && /shining/.test(d.c.bar)),
        JSON.stringify(done.map((d) => ({ seal: d.seal, verse: d.c.verse.slice(0, 50), flames: d.c.flames, bar: d.c.bar }))));
      await T(A.page, () => window.__t034.net.send({ t: 'coop', k: 'lamp' }));
      await until(async () => (await co(A.page)).log.includes('rej:lamp:rest'), 10000, 300);
      check('Lamps together: while the stand shines no lamp is added; a new round follows', (await co(A.page)).log.includes('rej:lamp:rest'), JSON.stringify((await co(A.page)).log));
    } else check('Lamps together: completion (needs COOP_LAMP_TARGET <= 6 on the test server)', false, `the server's target is ${target}`);
    const dc = await T(A.page, () => { const a = window.__t034; a.renderer.render(a.world.scene, a.camera); return a.renderer.info.render.calls; });
    check('Lamps together: draw calls under 1000 beside the shining stand', dc < 1000, `calls ${dc}`);
    await snap(A.page, `${SHOTS}/coop-lamps.png`);

    // ---- round the pagoda together: clockwise laps of everyone present add up
    const dir = await T(A.page, () => ({ cw: window.__t034.coop.simulateLaps(true), ccw: window.__t034.coop.simulateLaps(false), two: window.__t034.coop.simulateLaps(true, 2.1) }));
    check('Round the pagoda: only clockwise laps count (walked or with the 🔄 action)', dir.cw === 1 && dir.ccw === 0 && dir.two === 2, JSON.stringify(dir));
    await T(A.page, () => window.__t034.net.send({ t: 'coop', k: 'lap' })); // still in the hall: too far from the pagoda
    await until(async () => (await co(A.page)).log.includes('rej:lap:far'), 10000, 300);
    await teleport(A.page, 'pagoda'); await teleport(B.page, 'pagoda');
    await until(async () => (await state(A.page)).zone === 'pagoda' && (await state(B.page)).zone === 'pagoda' && /Laps round the pagoda together: 0/.test((await co(B.page)).bar), 15000);
    // a lap is declined as "far" until the server has the visitor's new position, so retry until it counts
    // (only a counted lap starts the minimum lap time, so a retry is never "too quick")
    const lapUntil = async (pg, n) => {
      await until(async () => { if ((await co(pg)).s?.laps >= n) return true; await T(pg, () => window.__t034.coop.lap()); return false; }, 20000, 1500);
      await until(async () => (await co(A.page)).s?.laps >= n && (await co(B.page)).s?.laps >= n, 15000, 300);
    };
    await lapUntil(A.page, 1);
    await T(A.page, () => window.__t034.coop.lap()); // a lap seconds after the last one does not count
    await until(async () => (await co(A.page)).log.includes('rej:lap:slow'), 10000, 300);
    await lapUntil(B.page, 2);
    const two = { a: await co(A.page), b: await co(B.page) };
    check('Round the pagoda: each visitor\'s laps add to the shared count shown to all; laps that are too far or too quick are declined',
      two.a.s?.laps === 2 && two.b.s?.laps === 2 && /2 \/ 3/.test(two.a.bar) && (await co(A.page)).log.includes('rej:lap:far') && (await co(A.page)).log.includes('rej:lap:slow') && (await co(A.page)).s?.laps === 2,
      JSON.stringify({ a: two.a.bar, b: two.b.bar, log: (await co(A.page)).log }));
    // A's next lap, once the minimum lap time has passed, is the third: both are present for it
    await until(async () => { if ((await co(A.page)).log.includes('done:laps')) return true; await T(A.page, () => window.__t034.coop.lap()); return false; }, 20000, 1000);
    await until(async () => (await co(B.page)).log.includes('done:laps'), 10000, 300);
    const lapsDone = await Promise.all([A.page, B.page].map((pg) => T(pg, () => ({ c: window.__t034.coop.info(), seal: !!JSON.parse(localStorage.getItem('t034.passport')).seals['do:pagodaTogether'] }))));
    check('Round the pagoda: three shared laps complete it: a verse and a passport seal for both visitors',
      lapsDone.every((d) => d.seal && d.c.log.includes('done:laps') && /Buddha way/.test(d.c.verse)), JSON.stringify(lapsDone.map((d) => ({ seal: d.seal, log: d.c.log.slice(-3), verse: d.c.verse.slice(0, 40) }))));

    // ---- bowing together at the same altar within a few seconds
    for (const pg of [A.page, B.page]) { await T(pg, () => (document.querySelector('#toasts').innerHTML = '')); await teleport(pg, 'mainHall'); }
    await until(async () => (await state(A.page)).zone === 'mainHall' && (await state(B.page)).zone === 'mainHall', 10000);
    for (const pg of [A.page, B.page]) { await T(pg, () => document.querySelector('#actions button[data-a="bow"]').click()); await T(pg, () => document.querySelector('#modal-body button[data-n="3"]').click()); }
    await until(async () => (await co(A.page)).log.some((l) => l.startsWith('bowed:')) && (await co(B.page)).log.some((l) => l.startsWith('bowed:')), 15000, 300);
    const bowed = { a: await co(A.page), b: await co(B.page), ta: await A.page.textContent('#toasts') };
    check('Bowing together: two visitors bowing at the same altar are told they bowed together', bowed.a.log.includes('bowed:1') && bowed.b.log.includes('bowed:1') && /bowed together with 1 other visitor/.test(bowed.ta), JSON.stringify({ a: bowed.a.log.slice(-2), b: bowed.b.log.slice(-2), ta: bowed.ta.slice(0, 120) }));

    // ---- every string in six languages
    await teleport(A.page, 'lamps');
    await until(async () => (await state(A.page)).zone === 'lamps', 8000);
    const clangs = { prev: (await co(A.page)).bar };
    // wait for the bar in the new language itself: its count can change too, while still in the old one (CI #69)
    const inLang = { 'zh-Hans': /灯/, 'zh-Hant': /燈/, ms: /pelita/i, ko: /[가-힣]/, ja: /[ぁ-んァ-ヶ]/, en: /lamps/i };
    for (const lg of ['zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja', 'en']) {
      await A.page.selectOption('#hud-lang', lg);
      await until(async () => { const b = (await co(A.page)).bar; return b && b !== clangs.prev && inLang[lg].test(b); }, 15000, 200);
      clangs[lg] = await T(A.page, () => ({ bar: window.__t034.coop.info().bar, act: document.querySelector('#actions button[data-a="lamps"]')?.textContent ?? '' }));
      clangs.prev = clangs[lg].bar;
    }
    delete clangs.prev;
    const cl = Object.values(clangs);
    check('Cooperative practice: shown in all 6 languages', cl.every((c) => c.bar && c.act && !/coop\.|action\./.test(c.bar + c.act)) && new Set(cl.map((c) => c.act)).size >= 5 && /共燃心灯/.test(clangs['zh-Hans'].act) && /灯/.test(clangs['zh-Hans'].bar) && /燈/.test(clangs['zh-Hant'].bar) && /pelita/i.test(clangs.ms.bar) && /Lamps|lamps/.test(clangs.en.bar), JSON.stringify(clangs));
    // back to the public room for the checks that follow
    for (const pg of [A.page, B.page]) await T(pg, (r) => { window.__t034.runner.interrupt(); window.__t034.net.switchRoom(r); }, back);
    await until(async () => (await T(A.page, () => window.__t034.net.room)) === back && (await T(B.page, () => window.__t034.net.room)) === back && (await seesEachOther()), 30000, 400);
    const coopErrs = [...A.errors.slice(errs0[0]), ...B.errors.slice(errs0[1])];
    check('No JavaScript errors during cooperative practice', coopErrs.length === 0, coopErrs.join(' | '));
  }

  // Phase 6 wonders on light graphics: fewer apsaras, lotuses and cranes, no falling flowers or motes
  const lowW = await T(B.page, () => window.__t034.wonders.fx.info().items);
  check('Wonders: light graphics draw a simpler set', lowW.apsaras.counts.flyers === 2 && lowW.apsaras.counts.flowers === 0 && lowW.moonLotus.counts.flowers === 5 && lowW.moonLotus.counts.motes === 0 && lowW.cranes.counts.cranes === 3,
    JSON.stringify({ a: lowW.apsaras.counts, l: lowW.moonLotus.counts, c: lowW.cranes.counts }));
  const roomA = await T(A.page, () => window.__t034.net.room);
  // visitor B is finished; closing it frees the CI machine's CPU so the friend's page can load and connect
  await B.ctx.close().catch(() => {});
  // the friend arrives exactly like any other visitor, through the invite link (slow CI machines: wait generously)
  const Fv = await visitor('Friend', { quality: 'low', showGuests: false, showGiants: false, showSky: false }, { viewport: { width: 900, height: 600 } }, 'en', `&room=${roomA}`);
  // the room starts as '' until the server confirms it, so wait for a real room name
  await until(async () => !!(await T(Fv.page, () => window.__t034?.net?.status === 'online' && window.__t034.net.room)), 150000, 500);
  const fState = await T(Fv.page, () => ({ room: window.__t034?.net?.room ?? null, status: window.__t034?.net?.status ?? 'not started' }));
  check('Invite: ?room= link joins the same room', fState.room === roomA, `inviter=${roomA} friend=${JSON.stringify(fState)} ${Fv.errors.join(' | ')}`);
  await Fv.ctx.close();
  // privacy notice
  const priv = await T(A.page, async () => { const r = await fetch('/privacy.html'); return { s: r.status, ok: (await r.text()).includes('Privacy notice') }; });
  check('Privacy: notice page is served', priv.s === 200 && priv.ok, JSON.stringify(priv));
  // search engines: real robots/sitemap files, real 404s, crawlable landing pages
  const seo = await T(A.page, async () => {
    const get = async (u) => { const r = await fetch(u, { redirect: 'manual' }); return { s: r.status, ct: r.headers.get('content-type') || '', t: r.type === 'opaqueredirect' ? '' : await r.text() }; };
    const [robots, sitemap, missing, guide, zh, home] = await Promise.all(['/robots.txt', '/sitemap.xml', '/no-such-page-xyz', '/guide/', '/zh/', '/'].map(get));
    const zhBare = await fetch('/zh', { redirect: 'manual' });
    return {
      robots: robots.s === 200 && robots.ct.startsWith('text/plain') && robots.t.includes('Sitemap: https://www.the034.com/sitemap.xml'),
      sitemap: sitemap.s === 200 && sitemap.ct.includes('xml') && sitemap.t.includes('<loc>https://www.the034.com/zh/</loc>'),
      notFound: missing.s === 404 && missing.t.includes('noindex'),
      guide: guide.s === 200 && guide.t.includes('<h1>') && guide.t.includes('hreflang="zh-Hans"'),
      zh: zh.s === 200 && zh.t.includes('lang="zh-Hans"') && zh.t.includes('hreflang="en"'),
      zhRedirect: zhBare.type === 'opaqueredirect' || zhBare.status === 301,
      home: home.s === 200 && home.t.includes('rel="canonical" href="https://www.the034.com/"') && home.t.includes('application/ld+json') && home.t.includes('href="/guide/"'),
    };
  });
  check('SEO: robots.txt, sitemap, real 404s and landing pages', Object.values(seo).every(Boolean), JSON.stringify(seo));

  // ------------------------------------------------------------------ 3D start-up failures never trap the visitor
  for (const mode of ['none', 'broken']) {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 760 } });
    // 'none': the browser offers no WebGL at all. 'broken': the probe works but the 3D canvas itself fails.
    await ctx.addInitScript((mode) => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        if (/webgl/.test(type) && (mode === 'none' || this.id === 'scene')) return null;
        return orig.call(this, type, ...rest);
      };
    }, mode);
    const p = await ctx.newPage();
    await p.goto(BASE + '/?lang=en', { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p.fill('#entry-name', 'Guest');
    await tapIn(p, '#entry-go');
    const shown = await p.waitForSelector('#entry-fail:not([hidden])', { timeout: 90000 }).then(() => true, () => false);
    const st = await p.evaluate(() => ({ loading: !document.querySelector('#entry-loading').hidden, msg: document.querySelector('#entry-fail-msg').textContent, tour: document.querySelector('#entry-tour').getAttribute('href'), auto: sessionStorage.getItem('t034.entered') }));
    check(`3D start-up failure (${mode}): clear message and no-3D link, not stuck loading`, shown && !st.loading && st.msg.length > 20 && st.tour === '/tour/' && !st.auto, JSON.stringify(st));
    await ctx.close();
  }

  // ------------------------------------------------------------------ first-visit welcome tour
  await T(A.page, () => { localStorage.removeItem('t034.oriented'); window.__t034.maybeOrient(); });
  const o1 = await T(A.page, () => ({ shown: !document.querySelector('#orient').hidden, step: document.querySelector('#orient').dataset.step, text: document.querySelector('#orient-text').textContent }));
  await tapIn(A.page, '#orient-next');
  const o2 = await T(A.page, () => ({ step: document.querySelector('#orient').dataset.step, pulse: document.querySelector('#actions').classList.contains('pulse') }));
  await tapIn(A.page, '#orient-next');
  const o3 = await T(A.page, () => ({ step: document.querySelector('#orient').dataset.step, pulse: document.querySelectorAll('.pulse').length, btn: document.querySelector('#orient-next').textContent }));
  await tapIn(A.page, '#orient-next');
  const oEnd = await T(A.page, () => ({ hidden: document.querySelector('#orient').hidden, seen: localStorage.getItem('t034.oriented'), pulse: document.querySelectorAll('.pulse').length }));
  await T(A.page, () => window.__t034.maybeOrient());
  const oAgain = await T(A.page, () => document.querySelector('#orient').hidden);
  check('Welcome tour: three steps point at the controls, then it is remembered', o1.shown && o1.step === '1' && o1.text.length > 20 && o2.step === '2' && o2.pulse && o3.step === '3' && o3.pulse === 2 && /explor/i.test(o3.btn) && oEnd.hidden && oEnd.seen === '1' && oEnd.pulse === 0 && oAgain, JSON.stringify({ o1, o2, o3, oEnd, oAgain }));

  // ------------------------------------------------------------------ 小莲 Little Lotus guide (Phase 4)
  {
    const wake = await restOthers(browser); let G = await visitor('Lotus Tester');
    const gs = (p) => T(p, () => { const a = window.__t034; const tip = document.querySelector('#lotus-tip'); return { on: a.guide.on, shown: !document.querySelector('#lotus').hidden, model: a.lotus.group.visible, kind: tip.dataset.kind, text: tip.textContent, live: tip.getAttribute('aria-live'), saved: localStorage.getItem('t034.lotus'), focus: document.activeElement?.id || document.activeElement?.dataset?.a || '' }; });
    const g0 = await gs(G.page);
    check('Little Lotus: appears by default with a hello, in a polite live region, as a small floating model', g0.on && g0.shown && g0.model && g0.kind === 'hello' && /Little Lotus/.test(g0.text) && g0.live === 'polite', JSON.stringify(g0));
    // the tip follows the zone: where you are, what you can do, etiquette, what is nearby and unvisited
    const zoneTips = {};
    for (const z of ['pagoda', 'mahavira']) {
      await teleport(G.page, z);
      await until(async () => (await state(G.page)).zone === z, 8000);
      await G.page.waitForTimeout(400);
      zoneTips[z] = await T(G.page, () => ({ shown: document.querySelector('#lotus-tip').textContent, tips: window.__t034.guideTips() }));
    }
    const kinds = (z) => zoneTips[z].tips.map((x) => x.kind).join(',');
    const tipOf = (z, k) => zoneTips[z].tips.find((x) => x.kind === k)?.text ?? '';
    check('Little Lotus: the tip changes with the zone (place, actions, etiquette, next unvisited place)',
      /Seven-Storey Pagoda/.test(zoneTips.pagoda.shown) && /Main Buddha Hall/.test(zoneTips.mahavira.shown) && zoneTips.pagoda.shown !== zoneTips.mahavira.shown
      && kinds('pagoda') === 'where,do,etiquette,next' && /clockwise/.test(tipOf('pagoda', 'etiquette')) && /bow/i.test(tipOf('mahavira', 'etiquette'))
      && /Walk around the pagoda/.test(tipOf('pagoda', 'do')) && /The three Buddhas/.test(tipOf('mahavira', 'where')) && /Not visited yet: .+ about \d+ m/.test(tipOf('mahavira', 'next')),
      JSON.stringify({ pagoda: zoneTips.pagoda.tips.map((x) => x.text.slice(0, 50)), mahavira: tipOf('mahavira', 'next') }));
    // keyboard: Next tip cycles, × sends it home and hands focus to the action bar button
    await G.page.focus('#lotus-next'); await G.page.keyboard.press('Enter'); await G.page.keyboard.press('Enter');
    const kNext = await gs(G.page);
    await G.page.focus('#lotus-close'); await G.page.keyboard.press('Enter');
    const kOff = await gs(G.page);
    check('Little Lotus: keyboard can step through tips and dismiss it; focus returns to the action bar', kNext.kind === 'do' && kOff.on === false && !kOff.shown && !kOff.model && kOff.saved === 'off' && kOff.focus === 'guide', JSON.stringify({ kNext: kNext.kind, kOff }));
    // dismissal is remembered on this device: the start-up step (setupGuide, which reads the saved choice) runs
    // again as on a new visit. Building a second temple for this froze CI's software renderer: a reload (runs #42,
    // #45) and a fresh light visitor (run #46, never finished building in 4 min beside the other open 3D pages).
    await T(G.page, () => window.__t034.setupGuide());
    // On CI's software GPU the page can run below 1 fps, and Playwright's click waits for two equal animation
    // frames; click in the page instead, with a time limit and a note of what the page was doing if it fails.
    let crashed = false; G.page.on('crash', () => { crashed = true; });
    const clickIn = async (sel) => {
      const r = await Promise.race([
        G.page.evaluate((s) => { const el = document.querySelector(s); if (!el) return 'missing: ' + s + ' (action bar has ' + (document.querySelector('#actions')?.childElementCount ?? 'no bar') + ' buttons)'; el.click(); return 'ok'; }, sel),
        new Promise((res) => setTimeout(() => res('page did not answer in 60 s' + (crashed ? ' (page crashed)' : '')), 60000)),
      ]);
      if (r !== 'ok') throw new Error(`Little Lotus click ${sel}: ${r}`);
    };
    await G.page.waitForFunction(() => window.__t034?.lotus && window.__t034.net?.status === 'online' && document.querySelector('#actions button[data-a="guide"]'), null, { timeout: 120000 }); await G.page.waitForTimeout(1500);
    const gR = await gs(G.page);
    await clickIn('#actions button[data-a="guide"]');
    const gS = await gs(G.page);
    await clickIn('#lotus-close');
    await clickIn('#btn-help'); await until(() => G.page.isVisible('#help-guide'), 15000);
    await clickIn('#help-guide');
    const gH = await gs(G.page);
    check('Little Lotus: stays home after a reload once dismissed; summoned again from the action bar and from Help', !gR.on && !gR.shown && !gR.model && gS.on && gS.shown && gS.model && gS.saved === 'on' && gS.focus === 'lotus-next' && gH.on && gH.shown, JSON.stringify({ gR, gS: [gS.on, gS.focus], gH: gH.on }));
    // six languages
    const names = {};
    for (const l of ['zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja', 'en']) {
      await G.page.selectOption('#hud-lang', l); await G.page.waitForTimeout(200);
      names[l] = await T(G.page, () => [document.querySelector('#lotus-name').textContent, document.querySelector('#lotus-next').textContent, document.querySelector('#lotus-tip').textContent, window.__t034.guideTips().map((x) => x.text).join(' ')]);
    }
    const expect = { en: 'Little Lotus', 'zh-Hans': '小莲', 'zh-Hant': '小蓮', ms: 'Teratai Kecil', ko: '꼬마 연꽃', ja: 'こはす' };
    const langsOk = Object.entries(expect).every(([l, n]) => names[l][0].includes(n)) && new Set(Object.values(names).map((v) => v[1])).size === 6 && new Set(Object.values(names).map((v) => v[3])).size === 6
      && Object.entries(names).every(([l, v]) => l === 'en' || !/[{}]|lotus\.|Not visited|You are at/.test(v[3]));
    check('Little Lotus: name, buttons and every tip are translated into all 6 languages', langsOk, JSON.stringify(Object.fromEntries(Object.entries(names).map(([l, v]) => [l, v[0] + ' | ' + v[2].slice(0, 30)]))));
    // reduced motion: no bobbing or swaying
    // wait for the media-query change to reach the app (slow frames can delay it past a fixed pause)
    await G.page.emulateMedia({ reducedMotion: 'reduce' });
    await G.page.waitForFunction(() => window.__t034.lotus.reduced, null, { timeout: 60000 }).catch(() => {}); await G.page.waitForTimeout(300);
    const rm = await T(G.page, async () => { const a = window.__t034; const s = []; for (let i = 0; i < 3; i++) { s.push([a.lotus.mesh.position.y, a.lotus.mesh.rotation.z]); await new Promise((r) => setTimeout(r, 300)); } return { reduced: a.lotus.reduced, s }; });
    check('Little Lotus: respects reduced motion (no bobbing or swaying)', rm.reduced && rm.s.every(([y, r]) => y === 0 && r === 0), JSON.stringify(rm));
    await G.page.emulateMedia({ reducedMotion: 'no-preference' });
    // draw-call cost in the current view: guide shown vs hidden
    const cost = await T(G.page, () => { const a = window.__t034; const r = () => { a.renderer.render(a.world.scene, a.camera); return [a.renderer.info.render.calls, a.renderer.info.render.triangles]; }; const on = r(); a.lotus.group.visible = false; const off = r(); a.lotus.group.visible = true; return { calls: on[0] - off[0], tris: on[1] - off[1], total: on[0], model: a.lotus.triangles }; });
    check('Little Lotus: cheap to draw (at most 3 draw calls and 6,000 triangles)', cost.calls >= 1 && cost.calls <= 3 && cost.tris <= 6000 && cost.total < 1000, JSON.stringify(cost));
    await snap(G.page, `${SHOTS}/little-lotus.png`);
    check('No JavaScript errors with Little Lotus', G.errors.length === 0, G.errors.join(' | '));
    await G.ctx.close(); await wake();
  }

  // ------------------------------------------------------------------ accessibility basics (PL-07)
  // the visitor is a novice monk: six portraits to choose from, and others see the look that was chosen (sunglasses included)
  const portraits = await Promise.all([0, 1, 2, 3, 4, 5].map(async (n) => { const r = await fetch(`${BASE}/looks/${n}.webp`); return r.status === 200 && r.headers.get('content-type') === 'image/webp'; }));
  const worn = await T(A.page, () => { const a = window.__t034; return { looks: document.querySelectorAll('#entry-looks .look').length, kind: a.me.look.kind }; });
  check('Visitor: novice-monk looks with portraits; sunglasses are seen by others', portraits.every(Boolean) && worn.looks === 6 && worn.kind === 'monk' && bShades === true, JSON.stringify({ portraits, ...worn, bShades }));
  const looks = await T(A.page, () => [...document.querySelectorAll('#entry-looks .look')].map((b) => [b.getAttribute('aria-label'), b.getAttribute('aria-pressed')]));
  await A.page.focus('#btn-help'); await A.page.keyboard.press('Enter');
  await until(() => A.page.isVisible('#modal'), 5000);
  const inModal = await T(A.page, () => document.querySelector('#modal').contains(document.activeElement));
  await A.page.keyboard.press('Escape');
  const back = await T(A.page, () => ({ closed: document.querySelector('#modal').hidden, focus: document.activeElement?.id }));
  const unnamed = await T(A.page, () => [...document.querySelectorAll('#hud button, #entry button')].filter((b) => !(b.getAttribute('aria-label') || b.textContent.trim())).map((b) => b.id || b.className));
  check('Accessibility: named controls, robe choice announced, dialogs take and return keyboard focus', looks.length > 0 && looks.every(([l, p]) => l && (p === 'true' || p === 'false')) && looks.filter(([, p]) => p === 'true').length === 1 && inModal && back.closed && back.focus === 'btn-help' && unnamed.length === 0, JSON.stringify({ looks: looks.length, inModal, back, unnamed }));

  // ------------------------------------------------------------------ PL-07 pass 2: chant captions, axe-core audit, KI-21 inscription image
  {
    // chant captions: shown while chanting, the highlight follows the synthesised syllables, 6 languages, CC toggles them
    await T(A.page, () => { if (window.__t034.sound.chanting) window.__t034.toggleChant(); window.__t034.captions.toggle(true); });
    await A.page.evaluate(() => document.querySelector('#btn-chant').click());
    await until(() => T(A.page, () => !document.querySelector('#chant-cc').hidden), 15000);
    const seen = new Set();
    let inStep = true;
    for (let i = 0; i < 12 && seen.size < 3; i++) {
      const s = await T(A.page, () => { const on = [...document.querySelectorAll('#chant-cc .cc-line span')].findIndex((x) => x.classList.contains('on')); return { on, syl: window.__t034.captions.syllable }; });
      if (s.on !== s.syl) inStep = false;
      seen.add(s.on); await A.page.waitForTimeout(450);
    }
    const scripts = {};
    for (const l of ['zh-Hans', 'zh-Hant', 'ko', 'ja', 'ms', 'en']) {
      // in-page change event: selectOption waits on the 3D page's slow frames on CI
      await A.page.evaluate((x) => { const s = document.querySelector('#hud-lang'); s.value = x; s.dispatchEvent(new Event('change')); }, l);
      await until(() => T(A.page, (x) => document.querySelector('#chant-cc')?.lang === x, l), 6000);
      scripts[l] = await T(A.page, () => [document.querySelector('#chant-cc .cc-line').textContent, document.querySelector('#chant-cc .cc-read').textContent, document.querySelector('#chant-cc .cc-mean').textContent]);
    }
    const langOk = scripts['zh-Hans'][0] === '南无阿弥陀佛' && scripts['zh-Hant'][0] === '南無阿彌陀佛' && scripts.ko[1] === '나무아미타불' && scripts.ja[0] === '南無阿弥陀仏' && scripts.ja[1].includes('ぶつ')
      && scripts.en[1] === 'nāmóāmítuófó' && new Set(Object.values(scripts).map((v) => v[2])).size === 6;
    await A.page.evaluate(() => document.querySelector('#btn-captions').click());
    const off = await T(A.page, () => ({ hidden: document.querySelector('#chant-cc').hidden, pressed: document.querySelector('#btn-captions').getAttribute('aria-pressed'), saved: localStorage.getItem('t034.captions'), name: document.querySelector('#btn-captions').getAttribute('aria-label') }));
    await A.page.evaluate(() => document.querySelector('#btn-captions').click());
    await A.page.evaluate(() => document.querySelector('#btn-chant').click()); // stop chanting
    const stopped = await until(() => T(A.page, () => !window.__t034.sound.chanting && document.querySelector('#chant-cc').hidden), 6000);
    check('Captions: chant caption shows the syllable being sung, in step with the chant, in 6 languages; CC toggles and is remembered', seen.size >= 2 && inStep && langOk && off.hidden && off.pressed === 'false' && off.saved === 'off' && /^CC/.test(off.name) && stopped,
      JSON.stringify({ seen: [...seen], inStep, scripts: Object.fromEntries(Object.entries(scripts).map(([l, v]) => [l, v[0] + ' ' + v[1]])), off, stopped }));

    // KI-21: the carved rock's inscription is a baked image, not the visitor's own font
    const ins = await until(() => T(A.page, () => { let m = null; window.__t034.world.scene.traverse((o) => { if (o.material?.name === 'inscription') m = o.material; }); const img = m?.map?.image; return img && img.width ? { src: img.currentSrc || img.src, w: img.width, h: img.height } : null; }), 20000);
    const insRes = await fetch(`${BASE}/tex/namo-amituofo.png`);
    check('KI-21: the 南无阿弥陀佛 inscription is a baked image texture (no font needed)', ins && /\/tex\/namo-amituofo\.png$/.test(ins.src) && ins.w === 96 && ins.h === 384 && insRes.status === 200 && insRes.headers.get('content-type') === 'image/png', JSON.stringify({ ins, status: insRes.status }));

    // axe-core: no serious or critical violations on the entry screen, the HUD, the main dialogs and the tour
    const axeFound = {};
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const p = await ctx.newPage();
      await p.goto(`${BASE}/?lang=en`, { waitUntil: 'domcontentloaded', timeout: 120000 });
      axeFound.entry = await audit(p);
      await ctx.close();
    }
    axeFound.hud = await audit(A.page);
    // the dialogs with forms and lists (each axe run costs time on the slow CI renderer)
    for (const btn of ['#btn-help', '#btn-passport', '#btn-board', '#btn-settings']) {
      await A.page.evaluate((s) => document.querySelector(s).click(), btn);
      await until(() => T(A.page, () => !document.querySelector('#modal').hidden), 8000);
      axeFound[btn] = await audit(A.page, '#modal');
      await A.page.keyboard.press('Escape'); await until(() => T(A.page, () => document.querySelector('#modal').hidden), 5000);
    }
    const bad = Object.entries(axeFound).filter(([, v]) => v.length);
    check('Accessibility (axe-core): no serious or critical violations on the entry screen, HUD and main dialogs', bad.length === 0 && Object.keys(axeFound).length === 6, bad.length ? JSON.stringify(Object.fromEntries(bad)) : `clean: ${Object.keys(axeFound).join(', ')}`);
    const skip = await T(A.page, () => ({ link: document.querySelector('a.skip-link')?.getAttribute('href'), main: !!document.querySelector('main#main #hud') }));
    check('Accessibility: skip link and main landmark', skip.link === '#main' && skip.main, JSON.stringify(skip));
  }

  { const wake = await restOthers(browser); await (await import('./support.e2e.mjs')).supportChecks({ browser, BASE, check, until }); await wake(); }

  // ------------------------------------------------------------------ EN-07 no-3D tour
  {
    const zones = await T(A.page, () => window.__t034.world.cfg.zones.map((z) => ({ id: z.id, name: z.name, legend: z.actions.includes('legend') })));
    const PATHS = { en: '/tour/', 'zh-Hans': '/tour/zh-hans/', 'zh-Hant': '/tour/zh-hant/', ms: '/tour/ms/', ko: '/tour/ko/', ja: '/tour/ja/' };
    // served, with every place in every language, and audited by axe
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const p = await ctx.newPage();
    const tErr = []; p.on('pageerror', (e) => tErr.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d/.test(m.text())) tErr.push(m.text()); });
    const perLang = {}; const tourAxe = {};
    for (const [l, path] of Object.entries(PATHS)) {
      const r = await p.goto(BASE + path, TOUR_NAV);
      const info = await p.evaluate(() => ({ lang: document.documentElement.lang, places: [...document.querySelectorAll('article.place')].map((a) => [a.dataset.zone, a.querySelector('h2').textContent]), legends: document.querySelectorAll('details.legend').length, alt: document.querySelectorAll('link[rel=alternate][hreflang]').length, imgs: document.querySelectorAll('article.place img').length, imgsAlt: [...document.querySelectorAll('article.place img')].every((i) => i.alt.length > 3) }));
      const names = zones.every((z) => info.places.some(([id, h]) => id === z.id && h.startsWith(z.name[l] ?? z.name.en)));
      perLang[l] = { status: r.status(), ok: r.status() === 200 && info.lang === l && info.places.length === zones.length && names && info.legends === zones.filter((z) => z.legend).length && info.alt === 7 && info.imgs >= 20 && info.imgsAlt, n: info.places.length, imgs: info.imgs };
      await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
      // every language page has the same structure: audit two scripts (Latin, Han), not all six
      if (l === 'en' || l === 'zh-Hant') tourAxe[l] = await audit(p);
    }
    check('Tour (EN-07): served with 200 in 6 languages, every place with its name, picture and story, hreflang links', Object.values(perLang).every((v) => v.ok), JSON.stringify(perLang));
    const tourBad = Object.entries(tourAxe).filter(([, v]) => v.length);
    check('Tour: no serious or critical axe-core violations (English and Traditional Chinese pages, stories open)', tourBad.length === 0, tourBad.length ? JSON.stringify(Object.fromEntries(tourBad)) : 'clean');
    const nf = await fetch(`${BASE}/tour/xx/`); const img = await fetch(`${BASE}/tour/img/mainHall.webp`);
    const sm = await (await fetch(`${BASE}/sitemap.xml`)).text();
    const inMap = Object.values(PATHS).every((u) => sm.includes(`<loc>https://www.the034.com${u}</loc>`) && sm.includes(`hreflang="ko" href="https://www.the034.com/tour/ko/"`));
    check('Tour: listed in sitemap.xml with hreflang, pictures served as WebP, unknown tour paths are real 404s', inMap && img.status === 200 && img.headers.get('content-type') === 'image/webp' && nf.status === 404, JSON.stringify({ inMap, img: img.status, type: img.headers.get('content-type'), nf: nf.status }));

    // practices, keyboard only where it matters
    await p.goto(`${BASE}/tour/?medSeconds=2`, TOUR_NAV);
    await p.evaluate(() => localStorage.removeItem('t034.passport'));
    // full load (pictures settled) so buttons stop moving before the clicks; slow CI needs more than 30 s
    await p.reload({ waitUntil: 'load', timeout: 120000 });
    p.setDefaultTimeout(90000);
    await p.focus('#p-guanyin button[data-do="candle"]'); await p.keyboard.press('Enter');
    await p.click('#p-bell button[data-do="bell"]');
    await p.click('#p-incense button[data-do="incense"]');
    await p.click('#p-guanyin button[data-do="fortune"]');
    const lot = await until(() => p.evaluate(() => document.querySelector('#p-guanyin .fortune .result')?.dataset.lot), 30000);
    await p.click('#p-guanyin .fortune .result button');
    await p.click('#p-library details.scripture summary');
    await p.click('#p-miaoshan details.legend summary');
    await p.click('#p-meditation button[data-do="meditate"]');
    const medDone = await until(() => p.evaluate(() => !document.querySelector('#p-meditation .meditate .result').hidden), 15000);
    // a place's seal comes from staying on it
    await p.evaluate(() => document.querySelector('#p-pond').scrollIntoView());
    const placeSeal = await until(() => p.evaluate(() => !!JSON.parse(localStorage.getItem('t034.passport') ?? '{}').seals?.['zone:pond']), 8000);
    const pp = await p.evaluate(() => JSON.parse(localStorage.getItem('t034.passport')));
    const want = ['do:candle', 'do:bell', 'do:incense', 'do:fortune', 'do:read', 'do:legend', 'do:meditate', 'zone:pond'];
    const pCount = await p.textContent('#pp-count');
    // texts filled in on the page: the seal message and the stick label carry their numbers
    const filled = await p.evaluate((n) => ({ stick: document.querySelector('#p-guanyin .fortune .stick')?.textContent ?? '', status: document.querySelector('#tour-status').textContent }), lot);
    const textsOk = filled.stick.includes(String(lot)) && !/[{}]|\(\/\)/.test(filled.status + filled.stick);
    check('Tour: candle, bell, incense, fortune stick (verse kept), scripture, legend and timed meditation work and earn passport seals', lot && medDone && placeSeal && want.every((k) => pp.seals[k]) && textsOk && pp.verses.includes(Number(lot)) && pCount.startsWith(String(await p.evaluate(() => window.__tour.count()))) && /\d/.test(pCount), JSON.stringify({ lot, medDone, seals: Object.keys(pp.seals), verses: pp.verses, pCount, filled }));

    // offering via the shared API (same moderation): a blocked link is refused, a kind note is posted and listed
    const formSel = '#p-lanterns form.offer';
    await p.fill(`${formSel} textarea`, 'see www.spam.com');
    await p.click(`${formSel} button[type=submit]`);
    const refused = await until(() => p.evaluate((s) => /not allowed/i.test(document.querySelector(`${s} .result`).textContent), formSel), 8000);
    const note = 'Tour wish ' + Date.now().toString(36); // letters too: long digit runs are refused as phone numbers
    await p.fill(`${formSel} textarea`, note);
    await p.click(`${formSel} button[type=submit]`);
    const listed = await until(() => p.evaluate(([s, n]) => [...document.querySelectorAll(`${s} .items li p:first-child`)].some((x) => x.textContent === n), [formSel, note]), 10000);
    const api = await (await fetch(`${BASE}/api/community?temple=the034&kind=lantern`)).json();
    check('Tour: offering posts through the shared offerings API (moderation applies) and appears on the board', refused && listed && api.some((i) => i.text === note), JSON.stringify({ refused, listed, inApi: api.some((i) => i.text === note), msg: await p.textContent(`${formSel} .result`) }));
    check('No JavaScript errors on the tour', tErr.length === 0, tErr.join(' | '));
    await snap(p, `${SHOTS}/tour-practices.png`);
    await ctx.close();

    // seals are shared with the 3D temple: the tour shows A's 3D seals, and a seal earned on the tour reaches A's open 3D passport
    const tp = await A.ctx.newPage();
    await tp.goto(`${BASE}/tour/`, TOUR_NAV);
    const before = await tp.evaluate(() => ({ count: window.__tour.count(), stored: Object.keys(JSON.parse(localStorage.getItem('t034.passport') ?? '{}').seals ?? {}).length, lanterns: !document.querySelector('#p-lanterns .sealed').hidden }));
    const fresh = await tp.evaluate(() => ['do:koi', 'do:tea', 'do:candle', 'do:bell'].find((k) => !JSON.parse(localStorage.getItem('t034.passport')).seals[k]) ?? null);
    if (fresh) await tp.evaluate((k) => window.__tour.stamp(k), fresh);
    await tp.close();
    await A.page.evaluate(() => document.querySelector('#btn-passport').click());
    await until(() => T(A.page, () => !document.querySelector('#modal').hidden), 8000);
    const in3d = fresh ? await T(A.page, (k) => !!document.querySelector(`#modal [data-seal="${k}"].on`), fresh) : true;
    await A.page.keyboard.press('Escape');
    check('Tour: passport seals are shared with the 3D temple on the same device (both ways)', before.count > 5 && before.count <= before.stored && before.lanterns && in3d, JSON.stringify({ ...before, fresh, in3d }));

    // on a phone: a place's seal still comes on a page whose places are taller than the screen, and nothing scrolls sideways
    {
      const mctx = await browser.newContext({ ...devices['iPhone 13'] });
      const mp = await mctx.newPage();
      await mp.goto(`${BASE}/tour/ko/`, TOUR_NAV);
      await mp.evaluate(() => { document.querySelector('#p-mainHall details.legend').open = true; document.querySelector('#p-mainHall h2').scrollIntoView({ block: 'center', behavior: 'instant' }); });
      const tall = await mp.evaluate(() => document.querySelector('#p-mainHall').offsetHeight / innerHeight);
      // a busy test machine runs the 1.5 s dwell timer late: allow time, and say where the heading was if it fails
      const mSeal = await until(() => mp.evaluate(() => !!JSON.parse(localStorage.getItem('t034.passport') ?? '{}').seals?.['zone:mainHall']), 60000);
      const fits = await mp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
      const why = mSeal ? {} : await mp.evaluate(() => { const r = document.querySelector('#p-mainHall h2').getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, seals: Object.keys(JSON.parse(localStorage.getItem('t034.passport') ?? '{}').seals ?? {}), tour: !!window.__tour }; });
      check('Tour: works on a phone (place seal on a long page, no sideways scrolling)', mSeal && fits, JSON.stringify({ mSeal, fits, articleScreens: +tall.toFixed(1), ...why }));
      await mctx.close();
    }

    // the entry screen and the start-up failure screen lead to the tour in the visitor's language
    const links = await T(A.page, () => ({ entry: document.querySelector('#entry-no3d').getAttribute('href'), fail: document.querySelector('#entry-tour').getAttribute('href') }));
    check('Tour: linked from the entry screen and the 3D failure screen', links.entry === '/tour/' && links.fail === '/tour/', JSON.stringify(links));
  }

  // ------------------------------------------------------------------ graphics lost mid-visit (EN-04): A's last 3D check
  await T(A.page, () => { window.__lose = window.__t034.renderer.getContext().getExtension('WEBGL_lose_context'); window.__lose?.loseContext(); });
  const lostBtn = await A.page.waitForSelector('.context-lost', { timeout: 60000 }).then(() => true, () => false);
  const lostTxt = lostBtn ? await A.page.textContent('.context-lost') : '';
  check('Graphics lost mid-visit: a clear reload button appears', lostBtn && /reload/i.test(lostTxt), lostTxt);

  // hidden-place finds are kept on the device: a fresh page in A's browser (same storage) still lists the old well
  {
    const p = await A.ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(`${BASE}/?lang=en`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p.evaluate(() => document.querySelector('#entry-go').click());
    await p.waitForFunction(() => window.__t034?.world && !document.querySelector('#hud').hidden, null, { timeout: 150000 }).catch(() => {});
    await p.keyboard.press('j');
    await p.waitForSelector('#modal-body .explorer', { timeout: 60000 }).catch(() => {});
    const kept = await p.evaluate(() => ({ well: !!document.querySelector('#modal-body .find.on[data-find="oldWell"]'), n: document.querySelector('#explore-n')?.textContent ?? '' }));
    check('Explorer\'s Journal: finds survive a reload (saved on the device)', kept.well && /found: [1-9]/.test(kept.n) && errs.length === 0, JSON.stringify({ ...kept, errs }));
    await p.close();
  }

  // ------------------------------------------------------------------ festivals (Phase 7): forced dates, decorations, practice, seal, .ics
  {
    const F = await visitor('Festival', {}, undefined, 'en', '&date=2027-05-20');
    const fi = () => T(F.page, () => window.__t034.fest.info());
    // CI's software renderer can run under 1 fps: click through the DOM with a time limit (not page.click), wait for frames (not fixed sleeps)
    const jsClick = (sel, ms = 8000) => Promise.race([T(F.page, (s) => { const el = document.querySelector(s); if (!el) return false; el.click(); return true; }, sel), new Promise((res) => setTimeout(() => res(false), ms))]);
    const frames = (n = 2) => T(F.page, (k) => new Promise((res) => { let i = 0; const tick = () => (++i >= k ? res(true) : requestAnimationFrame(tick)); requestAnimationFrame(tick); setTimeout(() => res(false), 5000); }), n);
    // the lunar calendar against the Hong Kong Observatory tables and published festival dates
    const lunar = await T(F.page, ([hko, known]) => {
      const L = window.__t034.fest.lunar, key = (g) => g && `${g.y}-${String(g.m).padStart(2, '0')}-${String(g.d).padStart(2, '0')}`, bad = []; let n = 0;
      for (const [y, rows] of Object.entries(hko)) for (const [m, date, leap] of rows) {
        n++; const got = key(L.lunarToSolar(+y, m, 1, !!leap)); const [gy, gm, gd] = date.split('-').map(Number); const back = L.solarToLunar({ y: gy, m: gm, d: gd });
        if (got !== date || back.m !== m || back.d !== 1 || back.leap !== !!leap) bad.push(`${y}/${leap ? 'L' : ''}${m} ${got}≠${date}`);
      }
      for (const [date, y, m, d] of known) { n++; const got = key(L.lunarToSolar(y, m, d)); if (got !== date) bad.push(`${y}/${m}/${d} ${got}≠${date}`); }
      // Malaysia's Wesak rule: lunar 4/15 counting a leap month (2023 had a leap 2nd month: 3/15 = 4 May)
      const wesak = { 2023: '2023-05-04', 2026: '2026-05-31', 2027: '2027-05-20', 2028: '2028-05-09', 2031: '2031-05-06' };
      for (const [y, date] of Object.entries(wesak)) { n++; const got = key(L.wesakDate(+y)?.date); if (got !== date) bad.push(`wesak ${y} ${got}≠${date}`); }
      return { n, bad };
    }, [HKO, KNOWN]);
    check('Festivals: lunar calendar matches the HKO tables and known dates', lunar.bad.length === 0 && lunar.n > 200, `${lunar.n - lunar.bad.length}/${lunar.n} ${lunar.bad.slice(0, 4).join(', ')}`);
    // festival list for the forced date
    const f0 = await fi();
    const wantNext = [['vesak', '2027-05-20'], ['guanyinEnlight', '2027-07-22'], ['ullambana', '2027-08-16'], ['midAutumn', '2027-09-15'], ['guanyinRenounce', '2027-10-18'], ['medicine', '2027-10-28'], ['amitabha', '2027-12-14'], ['laba', '2028-01-04'], ['newYear', '2028-01-26'], ['lantern', '2028-02-09'], ['guanyinBirth', '2028-03-14']];
    check('Festivals: ?date= forces the day and the next festivals are listed in order with the right dates',
      f0.forced && f0.today === '2027-05-20' && f0.active === 'vesak' && JSON.stringify(f0.upcoming.map((u) => [u.id, u.date])) === JSON.stringify(wantNext), JSON.stringify(f0.upcoming.slice(0, 4)));
    await until(async () => (await T(F.page, () => document.querySelector('#toasts').textContent)).includes('Wesak'), 8000);
    check('Festivals: greeting toast on the festival day', (await T(F.page, () => document.querySelector('#toasts').textContent)).includes('Happy Wesak'));
    // decorations only for the festival (and its lead-up), and only one set at a time
    const decorAt = async (d) => { await T(F.page, (x) => window.__t034.fest.setDate(x), d); return T(F.page, () => { const a = window.__t034; const sets = a.world.scene.children.filter((o) => o.name.startsWith('festDecor:')).map((o) => o.name); return { ...a.fest.info(), sets, button: !!document.querySelector('#actions [data-a="festival"]') }; }); };
    const plain = await decorAt('2027-06-10'), lead = await decorAt('2027-05-18'), cny = await decorAt('2027-02-06'), lant = await decorAt('2027-02-20'), tail = await decorAt('2027-02-14');
    check('Festivals: no decorations on an ordinary day', plain.decor === null && plain.sets.length === 0 && !plain.button, JSON.stringify(plain.sets));
    check('Festivals: decorations go up in the lead-up, but the practice waits for the day', lead.decorKind === 'vesak' && lead.status === 'lead' && !lead.button && lead.sets.length === 1, JSON.stringify({ k: lead.decorKind, s: lead.status, b: lead.button }));
    check('Festivals: Chinese New Year has lanterns and couplets; New Year lanterns stay until the Lantern Festival takes over',
      cny.active === 'newYear' && cny.counts.lanterns >= 16 && cny.sets.includes('festDecor:newYear') && cny.sets.length === 1 && tail.decorKind === 'newYear' && tail.status === 'after' && lant.active === 'lantern' && lant.decorKind === 'lanterns',
      JSON.stringify({ cny: cny.counts, tail: tail.status, lant: lant.active }));
    const couplets = await T(F.page, () => { let n = 0; window.__t034.world.scene.traverse((o) => { if (o.name === 'couplets') n++; }); return n; });
    // the practice: bathe the infant Buddha on Wesak, then the seal is in the passport
    await decorAt('2027-05-20');
    await T(F.page, () => { const a = window.__t034; a.controls.teleport(-4.5, 25.6, Math.PI); });
    await until(() => T(F.page, () => !!document.querySelector('#actions button[data-a="festival"]')), 8000);
    await jsClick('#actions button[data-a="festival"]');
    await until(async () => (await state(F.page)).st === 'running', 8000);
    const pv = await state(F.page);
    // the first pour shows the stream of water; the third completes the practice
    await T(F.page, () => window.__t034.runner.advance());
    // each pour raises the ladle for its first half, then joins palms; a slow machine can sample either half at the start,
    // so the ladle is checked straight after a pour
    const ladle = (await until(async () => (await T(F.page, () => window.__t034.me.pose)) === 'incense' && 'incense', 4000, 50)) || (await T(F.page, () => window.__t034.me.pose));
    const poured = await T(F.page, () => { let v = false; window.__t034.world.scene.traverse((o) => { if (o.name === 'pour' && o.visible) v = true; }); return v; });
    for (let i = 0; i < 2; i++) { await T(F.page, () => window.__t034.runner.advance()); }
    await until(async () => (await state(F.page)).act === null, 5000);
    const seal = await T(F.page, () => JSON.parse(localStorage.getItem('t034.passport')).seals['fest:vesak']);
    check('Festivals: the Wesak practice (bathing the infant Buddha) runs and stamps the festival seal', pv.act === 'fest:vesak' && (pv.pose === 'incense' || ladle === 'incense') && poured && !!seal, JSON.stringify({ act: pv.act, pose: pv.pose, ladle, poured, seal: !!seal }));
    // a regular seal can land a moment after the practice; reopen the passport until its total settles
    const readPP = () => { const seals = Object.keys(JSON.parse(localStorage.getItem('t034.passport')).seals); return { on: !!document.querySelector('.fest-seals [data-seal="fest:vesak"].on'), n: document.querySelectorAll('.fest-seals .seal').length, count: document.querySelector('#passport-n').textContent, regular: seals.filter((k) => !k.startsWith('fest:') && !k.startsWith('wonder:')).length }; }; // wonder seals (e.g. auspicious clouds on a 1st/15th) sit outside the total too
    let pp = null;
    await until(async () => { if (pp) await F.page.keyboard.press('Escape'); await jsClick('#btn-passport'); await until(() => T(F.page, () => !!document.querySelector('.fest-seals')), 4000); pp = await T(F.page, readPP); return Number(pp.count.match(/\d+/)?.[0]) === pp.regular; }, 10000, 500);
    // festival seals are listed on their own and not counted in the passport's total
    check('Festivals: the passport shows festival seals apart from the regular seals', pp.on && pp.n === 11 && Number(pp.count.match(/\d+/)?.[0]) === pp.regular, JSON.stringify(pp));
    // two more practices change the scene: seven lamps for the Medicine Buddha, a lantern on the pond at Ullambana
    await decorAt('2027-10-28'); await teleport(F.page, 'mahavira');
    await T(F.page, () => window.__t034.fest.startPractice());
    await until(async () => (await state(F.page)).st === 'running', 8000);
    for (let i = 0; i < 7; i++) await T(F.page, () => window.__t034.runner.advance());
    const lamps = (await fi()).counts.flames;
    await decorAt('2027-08-16'); const before = (await fi()).counts.riverLanterns;
    await T(F.page, () => window.__t034.controls.teleport(-52, 36, 0));
    await T(F.page, () => window.__t034.fest.startPractice());
    await until(async () => (await state(F.page)).act === null, 20000);
    const after = (await fi()).counts.riverLanterns;
    const seals2 = await T(F.page, () => Object.keys(JSON.parse(localStorage.getItem('t034.passport')).seals).filter((k) => k.startsWith('fest:')));
    check('Festivals: Medicine Buddha lamps light one by one; an Ullambana lantern is set on the pond', lamps === 7 && after === before + 1 && seals2.includes('fest:medicine') && seals2.includes('fest:ullambana') && couplets === 1, JSON.stringify({ lamps, before, after, seals2, couplets }));
    // the panel and an .ics generated on the device
    await decorAt('2027-05-20');
    await T(F.page, () => window.__t034.fest.openPanel());
    const panel = await T(F.page, () => ({ items: [...document.querySelectorAll('.fest-item')].map((li) => li.dataset.fest), first: document.querySelector('.fest-date')?.dataset.date, join: !!document.querySelector('[data-join="vesak"]'), src: document.querySelector('.fest-sources')?.textContent ?? '' }));
    check('Festivals: panel lists all 11 festivals, today first, with the practice and the date sources', panel.items.length === 11 && panel.items[0] === 'vesak' && panel.first === '2027-05-20' && panel.join && /Hong Kong Observatory/.test(panel.src) && /Holidays Act 1951/.test(panel.src), JSON.stringify({ n: panel.items.length, first: panel.first }));
    const [dl] = await Promise.all([F.page.waitForEvent('download', { timeout: 10000 }), jsClick('[data-ics="vesak"]')]);
    const ics = fs.readFileSync(await dl.path(), 'utf8');
    const ny = await T(F.page, () => window.__t034.fest.ics('newYear').text);
    check('Festivals: "Add to my calendar" downloads an .ics with the right all-day DTSTART',
      dl.suggestedFilename() === 'vesak-2027-05-20.ics' && ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.includes('\r\nDTSTART;VALUE=DATE:20270520\r\n') && ics.includes('\r\nDTEND;VALUE=DATE:20270521\r\n') && ics.includes('SUMMARY:Wesak Day') && ny.includes('DTSTART;VALUE=DATE:20280126') && ny.includes('DTEND;VALUE=DATE:20280129') && ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75),
      ics.split('\r\n').filter((l) => l.startsWith('DT')).join(' '));
    // six languages: names, localised dates and lunar dates, no raw keys
    const langs = {};
    for (const lg of ['en', 'zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja']) {
      await F.page.selectOption('#hud-lang', lg); await T(F.page, () => window.__t034.fest.openPanel());
      langs[lg] = await T(F.page, () => { const m = document.querySelector('#modal-body'); return { raw: /fest\.[a-zA-Z]/.test(m.textContent), name: m.querySelector('.fest-item b').textContent, date: m.querySelector('.fest-date').textContent, title: m.querySelector('h2').textContent }; });
    }
    await F.page.selectOption('#hud-lang', 'en'); await F.page.keyboard.press('Escape');
    const L6 = langs, okLang = Object.values(L6).every((v) => !v.raw) && new Set(Object.values(L6).map((v) => v.name)).size === 6
      && L6['zh-Hans'].date.includes('农历四月十五') && L6['zh-Hant'].date.includes('農曆四月十五') && L6.ja.date.includes('旧暦4月15日') && L6.ko.date.includes('음력 4월 15일') && L6.ms.date.includes('Mei') && L6.en.date.includes('May');
    check('Festivals: panel in all 6 languages with local Gregorian and lunar dates', okLang, Object.entries(L6).map(([k, v]) => `${k}: ${v.name} | ${v.date.slice(0, 40)}`).join(' ; '));
    // draw calls stay under budget on every festival day, at the decorated place and the busiest view (spawn)
    const calls = {};
    const where = { '2027-02-06': 'entrance', '2027-02-20': 'lanterns', '2027-03-26': 'guanyin', '2027-05-20': 'incense', '2027-08-16': 'pond', '2027-09-15': 'tea', '2027-10-28': 'mahavira', '2027-12-14': 'reflection', '2028-01-04': 'incense' };
    for (const [d, z] of Object.entries(where)) {
      await decorAt(d);
      for (const zz of [z, 'entrance']) { await teleport(F.page, zz); await frames(); calls[`${d}@${zz}`] = await T(F.page, () => { const a = window.__t034; a.renderer.render(a.world.scene, a.camera); return a.renderer.info.render.calls; }); }
    }
    const worst = Math.max(...Object.values(calls));
    check('Festivals: draw calls under 1000 on every festival day', worst < 1000, `worst ${worst}: ${JSON.stringify(calls).slice(0, 220)}`);
    await snap(F.page, `${SHOTS}/festival.png`);

    // ---------------------------------------------------------------- personal garden (Phase 5), on the same visitor:
    // its forced date lets the test move from day to day without waiting for real days
    const gi = () => T(F.page, () => window.__t034.garden.info());
    await decorAt('2027-06-01');
    await teleport(F.page, 'garden');
    await until(async () => (await state(F.page)).zone === 'garden', 8000);
    const gz = await T(F.page, () => { const a = window.__t034; return { zone: a.zone?.id, button: !!document.querySelector('#actions button[data-a="garden"]'), inv: a.world.inventory.meritGarden ?? null, plot: !!a.world.apis.gardenPlot, plaque: (() => { let n = 0; a.world.scene.traverse((o) => { if (o.material?.map && o.material.name === 'gardenPlaque') n++; }); return n; })() }; });
    check('Garden: the Field of Merit is a place with its own action, plots and your own plot', gz.zone === 'garden' && gz.button && gz.inv?.tris > 5000 && gz.plot, JSON.stringify(gz));
    await jsClick('#actions button[data-a="garden"]');
    await until(() => T(F.page, () => !!document.querySelector('.garden #g-plant')), 6000);
    const gp = await T(F.page, () => ({ kinds: document.querySelectorAll('input[name="g-kind"]').length, deds: document.querySelectorAll('#g-ded option').length, raw: /garden\.[a-z]/.test(document.querySelector('#modal-body').textContent), text: document.querySelector('.garden').textContent }));
    check('Garden: the empty plot offers six plants with their meanings and six dedications', gp.kinds === 6 && gp.deds === 6 && !gp.raw && /Purity/.test(gp.text) && /all living beings/.test(gp.text), JSON.stringify({ ...gp, text: gp.text.slice(0, 80) }));
    // plant a plum tree, dedicate it to the family; the first watering starts at once
    await T(F.page, () => { document.querySelector('input[name="g-kind"][value="plum"]').checked = true; document.querySelector('#g-ded').value = 'family'; });
    await jsClick('#g-plant');
    await until(async () => (await state(F.page)).st === 'running', 20000);
    const pouring = await T(F.page, () => { const a = window.__t034; let drops = false; a.world.scene.traverse((o) => { if (o.isInstancedMesh && o.visible && o.parent?.name === 'gardenPlot') drops = true; }); return { act: a.runner.spec?.id, pose: a.me.pose, drops }; });
    await until(async () => (await state(F.page)).act === null, 90000, 500);
    const g1 = await gi();
    const seal1 = await T(F.page, () => !!JSON.parse(localStorage.getItem('t034.passport')).seals['do:garden']);
    check('Garden: planting and the first watering: water pours, a sprout appears, passport seal',
      pouring.act === 'garden' && pouring.pose === 'incense' && pouring.drops && g1.kind === 'plum' && g1.ded === 'family' && g1.stage === 1 && g1.shown === 'plum:1' && g1.days.join() === '2027-06-01' && seal1,
      JSON.stringify({ pouring, stage: g1.stage, shown: g1.shown, days: g1.days, seal1 }));
    // only once a day; each new day of care moves it one stage on
    await T(F.page, () => window.__t034.garden.water());
    const again = await state(F.page);
    const waterOn = async (d) => { await decorAt(d); await T(F.page, () => window.__t034.garden.water()); await until(async () => (await state(F.page)).st === 'running', 20000); await T(F.page, () => window.__t034.runner.stop(false)); return gi(); };
    const g2 = await waterOn('2027-06-02'), g3 = await waterOn('2027-06-05'), g4 = await waterOn('2027-06-06');
    check('Garden: one watering a day; it grows a stage each day of care and flourishes on the fourth',
      again.act === null && g2.stage === 2 && g3.stage === 3 && g4.stage === 4 && g4.shown === 'plum:4' && g4.tris > g1.tris && (await T(F.page, () => document.querySelector('#toasts').textContent)).includes('flourishing'),
      JSON.stringify({ again: again.act, stages: [g2.stage, g3.stage, g4.stage], tris: [g1.tris, g4.tris] }));
    // offer it to the Buddha: two bows, the dedication in the closing words, a second passport seal
    await T(F.page, () => window.__t034.garden.offer());
    await until(async () => (await state(F.page)).act === 'gardenOffer', 8000);
    for (let i = 0; i < 2; i++) await T(F.page, () => window.__t034.runner.advance());
    await until(async () => (await state(F.page)).act === null, 8000);
    const g5 = await gi();
    const offerOk = await T(F.page, () => ({ toast: document.querySelector('#toasts').textContent, seal: !!JSON.parse(localStorage.getItem('t034.passport')).seals['do:gardenOffer'], saved: JSON.parse(localStorage.getItem('t034.garden')) }));
    check('Garden: a flourishing plant is offered to the Buddha with its dedication, and the garden is saved on the device',
      g5.offered === 1 && offerOk.seal && offerOk.toast.includes('my family') && offerOk.saved.kind === 'plum' && offerOk.saved.days.length === 4 && offerOk.saved.offered === 1,
      JSON.stringify({ offered: g5.offered, seal: offerOk.seal, saved: offerOk.saved }));
    await frames();
    const gcalls = await T(F.page, () => { const a = window.__t034; a.renderer.render(a.world.scene, a.camera); return a.renderer.info.render.calls; });
    check('Garden: draw calls under 1000 in the garden with a flourishing plant', gcalls < 1000, `calls ${gcalls}`);
    // the panel in six languages, then "plant something new" (two taps) empties the plot but keeps the offerings count
    const glangs = {};
    for (const lg of ['en', 'zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja']) {
      await F.page.selectOption('#hud-lang', lg); await T(F.page, () => window.__t034.garden.openPanel());
      glangs[lg] = await T(F.page, () => { const m = document.querySelector('#modal-body'); return { raw: /garden\.[a-z]/.test(m.textContent), title: m.querySelector('h2').textContent, stage: m.querySelector('.garden-plot b')?.textContent }; });
    }
    await F.page.selectOption('#hud-lang', 'en');
    await T(F.page, () => window.__t034.garden.openPanel());
    await jsClick('#g-replant'); await jsClick('#g-replant');
    const g6 = await gi();
    await F.page.keyboard.press('Escape');
    check('Garden: panel in all 6 languages; "plant something new" clears the plot and keeps the offerings',
      // (the title is written the same in Simplified and Traditional Chinese, so five different titles)
      Object.values(glangs).every((v) => !v.raw) && new Set(Object.values(glangs).map((v) => v.title)).size === 5 && glangs['zh-Hans'].stage === '梅花' && g6.kind === null && g6.shown === '' && g6.offered === 1,
      JSON.stringify({ kind: g6.kind, shown: g6.shown, offered: g6.offered }) + ' ' + Object.entries(glangs).map(([k, v]) => `${k}: ${v.title} ${v.stage}`).join(' ; '));

    // ---------------------------------------------------------------- wonders (Phase 6), on the same visitor:
    // the rules are pure; each wonder is then forced through the test hook, witnessed, and measured
    const wi = () => T(F.page, () => window.__t034.wonders.info());
    const callsNow = () => T(F.page, () => { const a = window.__t034; a.renderer.render(a.world.scene, a.camera); return a.renderer.info.render.calls; });
    const allHidden = () => until(() => T(F.page, () => Object.values(window.__t034.wonders.info().fx.items).every((v) => !v.visible)), 30000, 300);
    await decorAt('2027-06-10');
    await T(F.page, () => { const w = window.__t034.wonders; w.setAuto(false); w.force(null); });
    const wr = await T(F.page, () => {
      const r = (o) => window.__t034.wonders.rules(o).join(','), d = '2027-06-10';
      return {
        dawn: r({ date: d, frac: 0.27 }), dusk: r({ date: d, frac: 0.76 }), noon: r({ date: d, frac: 0.45 }), night: r({ date: d, frac: 0.95 }),
        first: r({ date: '2027-02-06', frac: 0.45 }), fifteen: r({ date: '2027-05-20', frac: 0.45 }), wet15: r({ date: '2027-05-20', frac: 0.45, weather: 'rain' }),
        fullMoon: r({ date: '2027-05-20', frac: 0.95 }), fullMoon16: r({ date: '2027-05-21', frac: 0.05 }),
        cleared: r({ date: d, frac: 0.5, sinceRain: 30 }), clearedLong: r({ date: d, frac: 0.5, sinceRain: 600 }), practice: r({ date: d, frac: 0.5, sincePractice: 10 }),
      };
    });
    const wantRules = { dawn: 'apsaras,cranes', dusk: 'apsaras', noon: '', night: '', first: 'auspicious', fifteen: 'auspicious', wet15: '', fullMoon: 'moonLotus', fullMoon16: 'moonLotus', cleared: 'rainbow', clearedLong: '', practice: 'apsaras' };
    check('Wonders: rules by time of day, lunar date (1st/15th, full moon), weather and practice', JSON.stringify(wr) === JSON.stringify(wantRules), JSON.stringify(wr));
    // the journal lists every wonder; those not yet witnessed show only a hint of when and where
    await jsClick('#btn-explore'); await until(() => T(F.page, () => !!document.querySelector('.explorer .wonders')), 6000);
    const wj0 = await T(F.page, () => ({ n: document.querySelectorAll('.wonders .wonder').length, on: document.querySelectorAll('.wonders .wonder.on').length, hints: [...document.querySelectorAll('.wonders .wonder p')].filter((p) => p.textContent.startsWith('When and where')).length, raw: /wonders?\.[a-z]/.test(document.querySelector('.explorer').textContent) }));
    await F.page.keyboard.press('Escape');
    check('Wonders: the Explorer\'s Journal lists the five wonders, with a hint for each one not yet seen', wj0.n === 5 && wj0.hints + wj0.on === 5 && !wj0.raw, JSON.stringify(wj0));
    // each wonder forced where it appears: it fades in, is witnessed after two seconds in view, and stays within budget
    const WV = { apsaras: [[2, 6], [0, -30], 0.08, 'Flying Apsaras'], auspicious: [[0, 60], [22, 30], 0.08, 'Auspicious Clouds and Buddha-Light'], rainbow: [[0, 30], [-175, -240], 0.1, 'Rainbow after Rain'], moonLotus: [[-62, 44], [-62, 30], 0.5, 'Lotuses under the Full Moon'], cranes: [[72, -62], [100, -84], 0.08, 'Cranes at Sunrise'] };
    const wres = {};
    for (const [id, [at, look, pitch, name]] of Object.entries(WV)) {
      await T(F.page, ([at, look, pitch]) => { const a = window.__t034; a.wonders.force(null); a.controls.teleport(at[0], at[1], Math.atan2(look[0] - at[0], look[1] - at[1])); a.controls.camPitch = pitch; }, [at, look, pitch]);
      await allHidden(); await frames();
      await T(F.page, (id) => window.__t034.wonders.force(id), id);
      const seen = await until(() => T(F.page, (id) => (window.__t034.wonders.info().seen[id]?.n ?? 0) >= 1 && window.__t034.wonders.fx.items[id].level >= 1, id), 60000, 400);
      await frames();
      // the wonder's own cost, measured in one instant (render with it, then without it), so visitors and animals
      // walking into view during the slow fade-in on CI do not count against it
      const { on, off } = await T(F.page, (id) => { const a = window.__t034, g = a.wonders.fx.items[id].group, r = () => { a.renderer.render(a.world.scene, a.camera); return a.renderer.info.render.calls; };
        const on = r(), was = g.visible; g.visible = false; const off = r(); g.visible = was; return { on, off }; }, id);
      const fx = (await wi()).fx.items[id];
      wres[id] = { seen: !!seen, on, off, meshes: fx.meshes, visible: fx.visible };
      if (id === 'apsaras') await snap(F.page, `${SHOTS}/wonder-apsaras.png`);
      check(`Wonders: ${name} appears when forced, is witnessed and adds at most 25 draw calls`, seen && fx.visible && fx.meshes <= 6 && on - off <= 25 && on < 1000, JSON.stringify(wres[id]));
    }
    await T(F.page, () => window.__t034.wonders.force(null));
    const hid = await allHidden(); await frames();
    const hidCost = await T(F.page, () => { const a = window.__t034; let drawn = 0; a.wonders.fx.group.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible) { let p = o, shown = true; while (p) { if (!p.visible) shown = false; p = p.parent; } if (shown) drawn++; } }); return drawn; });
    check('Wonders: a wonder that is not showing costs nothing to draw (hidden)', hid && hidCost === 0, JSON.stringify({ hid, hidCost }));
    // the record: seals beside the passport (not in its total), the journal entries with their legends, saved on the device
    const wp = await T(F.page, () => { const st = JSON.parse(localStorage.getItem('t034.wonders') ?? '{}'); const seals = JSON.parse(localStorage.getItem('t034.passport')).seals; const re = window.__t034.wonders.load(); return { stored: Object.keys(st.seen ?? {}).sort().join(), counts: Object.values(st.seen ?? {}).every((r) => r.n >= 1 && r.first > 0 && /^\d{4}-\d{2}-\d{2}$/.test(r.last)), seals: Object.keys(seals).filter((k) => k.startsWith('wonder:')).length, reloaded: Object.keys(re).length }; });
    await jsClick('#btn-explore'); await until(() => T(F.page, () => !!document.querySelector('.explorer .wonders')), 6000);
    const wj1 = await T(F.page, () => ({ on: document.querySelectorAll('.wonders .wonder.on').length, legend: document.querySelector('.wonders [data-wonder="apsaras"] p')?.textContent ?? '', count: document.querySelector('#wonders-n')?.textContent ?? '' }));
    await F.page.keyboard.press('Escape');
    let wpp = null;
    const readW = () => { const seals = Object.keys(JSON.parse(localStorage.getItem('t034.passport')).seals); return { on: document.querySelectorAll('.wonder-seals .seal.on').length, count: Number(document.querySelector('#passport-n').textContent.match(/\d+/)?.[0]), regular: seals.filter((k) => !k.startsWith('fest:') && !k.startsWith('wonder:')).length }; };
    await until(async () => { if (wpp) await F.page.keyboard.press('Escape'); await jsClick('#btn-passport'); await until(() => T(F.page, () => !!document.querySelector('.wonder-seals')), 4000); wpp = await T(F.page, readW); return wpp.count === wpp.regular; }, 10000, 500);
    await F.page.keyboard.press('Escape');
    check('Wonders: each one witnessed is saved on the device, sealed beside the passport (not in its total) and told in the journal',
      wp.stored === 'apsaras,auspicious,cranes,moonLotus,rainbow' && wp.counts && wp.seals === 5 && wp.reloaded === 5 && wj1.on === 5 && /Dunhuang/.test(wj1.legend) && /5 of 5/.test(wj1.count) && wpp.on === 5 && wpp.count === wpp.regular,
      JSON.stringify({ wp, wj1: { on: wj1.on, count: wj1.count }, wpp }));
    // the rules in the running temple: a practice completed in the Main Buddha Hall calls the apsaras; rain clearing brings a rainbow
    await T(F.page, () => window.__t034.wonders.setAuto(true));
    await teleport(F.page, 'mahavira');
    await until(async () => (await state(F.page)).zone === 'mahavira', 8000);
    await T(F.page, () => window.__t034.runner.start({ id: 'wonderTest', title: 'test', pose: 'palms', duration: 1 }));
    const byPractice = await until(() => T(F.page, () => window.__t034.wonders.info().due.includes('apsaras')), 20000, 300);
    await T(F.page, () => window.__t034.world.setWeather('rain', true)); await frames(3);
    await T(F.page, () => window.__t034.world.setWeather('clear', true));
    const byRain = await until(() => T(F.page, () => window.__t034.wonders.info().due.includes('rainbow')), 20000, 300);
    await T(F.page, () => window.__t034.wonders.setAuto(false));
    check('Wonders: in the temple, a practice in the Main Buddha Hall calls the apsaras and rain clearing brings a rainbow', byPractice && byRain, JSON.stringify({ byPractice, byRain }));
    // reduced motion: the lotuses are open at once (no unfolding); otherwise they unfold slowly
    await T(F.page, () => window.__t034.wonders.force(null)); await allHidden();
    await F.page.emulateMedia({ reducedMotion: 'reduce' });
    await T(F.page, () => window.__t034.wonders.force('moonLotus'));
    await until(() => T(F.page, () => window.__t034.wonders.fx.items.moonLotus.level > 0.15), 20000, 200);
    const calmW = await wi();
    await T(F.page, () => window.__t034.wonders.force(null)); await allHidden();
    await F.page.emulateMedia({ reducedMotion: 'no-preference' });
    await T(F.page, () => window.__t034.wonders.force('moonLotus'));
    await until(() => T(F.page, () => window.__t034.wonders.fx.items.moonLotus.level > 0.15), 20000, 200);
    const liveW = await wi();
    await T(F.page, () => window.__t034.wonders.force(null));
    const cl = calmW.fx.items.moonLotus, lv = liveW.fx.items.moonLotus;
    check('Wonders: reduced motion shows them calm (lotuses already open); medium graphics draw the full set',
      calmW.calm && calmW.fx.calm && cl.counts.open === 1 && !liveW.calm && lv.counts.open < 1 && liveW.fx.items.apsaras.counts.flyers === 4 && lv.counts.flowers === 9,
      JSON.stringify({ calm: [calmW.calm, cl.counts.open], live: [liveW.calm, lv.counts.open], q: liveW.quality }));
    // the journal in six languages
    const wl = {};
    for (const lg of ['en', 'zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja']) {
      await F.page.selectOption('#hud-lang', lg); await T(F.page, () => window.__t034.openExplorer());
      wl[lg] = await T(F.page, () => { const m = document.querySelector('#modal-body'); return { raw: /\bwonders?\.[a-zA-Z]/.test(m.textContent), title: m.querySelector('#explore-h-wonders')?.textContent ?? '', name: m.querySelector('.wonders .wonder b')?.textContent ?? '' }; });
    }
    await F.page.selectOption('#hud-lang', 'en'); await F.page.keyboard.press('Escape');
    check('Wonders: journal section in all 6 languages', Object.values(wl).every((v) => !v.raw && v.title) && new Set(Object.values(wl).map((v) => v.name)).size >= 5 && wl['zh-Hans'].name === '飞天',
      Object.entries(wl).map(([k, v]) => `${k}: ${v.title} / ${v.name}`).join(' ; '));
    await T(F.page, () => window.__t034.wonders.setAuto(true));
    check('No JavaScript errors in the festival visitor', F.errors.length === 0, F.errors.join(' | '));
    await F.ctx.close();
  }

  check('No JavaScript errors in visitor A', A.errors.length === 0, A.errors.join(' | '));
  check('No JavaScript errors in visitor B', B.errors.length === 0, B.errors.join(' | '));

  // ------------------------------------------------------------------ private rooms, mute & block (MP-06)
  await roomsChecks({ visitor, check, until, T, BASE });
  await homeChecks({ browser, visitor, check, until, T, BASE });
  await gardenChecks({ visitor, check, until, T });
  await companionChecks({ visitor, check, until, T });
  await calmChecks({ visitor, check, until, T, BASE });
  await familyChecks({ visitor, check, until, T, BASE });
  await joinedChecks({ visitor, check, until, T });
  await cameraChecks({ visitor, check, until, T });
  await tour2dChecks({ browser, check, until, BASE });

  // ------------------------------------------------------------------ mobile
  // no saved quality: the phone must choose light graphics by itself
  const M = await visitor('Phone', { quality: undefined }, { ...devices['iPhone 13'] });
  check('Mobile: touch joystick shown', !(await M.page.isHidden('#joystick')));
  const mq = await T(M.page, () => ({ ...window.__t034.boot, log: undefined, saved: JSON.parse(localStorage.getItem('t034.prefs')) }));
  check('Quality: a phone picks light graphics automatically and stays on auto', mq.quality === 'low' && ['touch', 'software'].includes(mq.reason) && mq.saved.qualityAuto === true, JSON.stringify({ q: mq.quality, reason: mq.reason, gpu: mq.gpu, auto: mq.saved.qualityAuto }));
  await until(async () => (await T(M.page, () => window.__t034.net.status)) === 'online', 20000);
  await until(async () => (await brightness(M.page)) > 40, 20000, 1000);
  check('Mobile: online and rendering', (await T(M.page, () => window.__t034.net.status)) === 'online' && (await brightness(M.page)) > 40);
  const mp0 = (await state(M.page)).pos;
  const box = await M.page.locator('#joystick').boundingBox();
  // CI once moved 0.00 (the drag never reached the joystick, probably a toast passing over it): try up to 3 drags
  // and report what was under the finger, so a real joystick fault still fails clearly
  const movedBy = async () => { const p = (await state(M.page)).pos; return Math.hypot(p[0] - mp0[0], p[2] - mp0[2]); };
  const hits = [];
  for (let attempt = 0; attempt < 3 && (await movedBy()) <= 1; attempt++) {
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    hits.push(await M.page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? e.id || e.className || e.tagName : 'none'; }, [cx, cy]));
    await M.page.mouse.move(cx, cy); await M.page.mouse.down();
    await M.page.mouse.move(cx, box.y + 5, { steps: 4 }); await M.page.waitForTimeout(1200);
    await until(async () => (await movedBy()) > 1, 15000);
    await M.page.mouse.up();
  }
  const moved = await movedBy();
  check('Mobile: joystick moves avatar', moved > 1, `moved ${moved.toFixed(2)}; under finger: ${hits.join(', ')}`);
  // a message (toast) passing by must never block the joystick: it was the cause of the earlier misses
  const toastBlock = await T(M.page, () => {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = 'test message '.repeat(12); document.querySelector('#toasts').appendChild(t);
    const j = document.querySelector('#joystick').getBoundingClientRect(), b = t.getBoundingClientRect();
    const r = { overlap: !(b.right < j.left || b.left > j.right || b.bottom < j.top || b.top > j.bottom), hit: document.elementFromPoint(j.left + j.width / 2, j.top + j.height / 2)?.closest('#joystick') !== null, pe: getComputedStyle(t).pointerEvents };
    t.remove(); return r;
  });
  // the evening bell card once covered the joystick: look at a card upright and sideways
  const cardClear = [];
  const upright = M.page.viewportSize();
  for (const size of [upright, { width: 844, height: 390 }]) {
    await M.page.setViewportSize(size);
    cardClear.push(await M.page.evaluate(() => {
      const c = document.querySelector('#home-card'), was = [c.hidden, c.innerHTML];
      if (c.hidden) { c.innerHTML = '<p>' + 'A card with a few words. '.repeat(5) + '</p><button>One</button> <button>Two</button>'; c.hidden = false; }
      const j = document.querySelector('#joystick').getBoundingClientRect(), b = c.getBoundingClientRect();
      const r = { clear: b.right <= j.left || b.left >= j.right || b.bottom <= j.top || b.top >= j.bottom, onScreen: b.top >= 0 && b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight, h: Math.round(b.height) };
      if (was[0]) { c.hidden = true; c.innerHTML = was[1]; }
      return r;
    }));
  }
  await M.page.setViewportSize(upright);
  check('Mobile: a card never covers the joystick, upright or sideways', cardClear.every((r) => r.clear && r.onScreen && r.h > 40), JSON.stringify(cardClear));
  check('Mobile: messages never cover or block the joystick', !toastBlock.overlap && toastBlock.hit && toastBlock.pe === 'none', JSON.stringify(toastBlock));
  await snap(M.page, `${SHOTS}/mobile.png`);
  check('No JavaScript errors on mobile', M.errors.length === 0, M.errors.join(' | '));
} catch (e) {
  check('Test harness', false, e.stack);
} finally {
  await browser.close();
  const passed = results.filter((r) => r.ok).length;
  fs.writeFileSync('tests/results.json', JSON.stringify({ at: new Date().toISOString(), base: BASE, passed, total: results.length, results }, null, 2));
  console.log(`\n${passed}/${results.length} checks passed`);
  process.exit(passed === results.length ? 0 : 1);
}
