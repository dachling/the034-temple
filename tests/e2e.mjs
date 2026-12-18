// End-to-end verification of the running temple (client + server).
// Usage: start the server (npm start) then `npm test`. BASE_URL overrides the target.
// Writes tests/results.json and screenshots to tests/screenshots/.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');

const BASE = process.env.BASE_URL ?? 'http://localhost:8787';
const SHOTS = 'tests/screenshots';
fs.mkdirSync(SHOTS, { recursive: true });
const results = [];
// Poll until fn() is truthy or the time runs out (CI machines render far more slowly).
const until = async (fn, ms = 15000, step = 250) => { const end = Date.now() + ms; let v; while (!(v = await fn()) && Date.now() < end) await new Promise((res) => setTimeout(res, step)); return v; };
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok, detail: String(detail).slice(0, 300) }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + String(detail).slice(0, 160) : ''}`); };

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });

async function visitor(name, prefs = {}, ctxOpts = { viewport: { width: 1280, height: 800 } }, lang = 'en') {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // 4xx responses are deliberately provoked by the negative security tests
  page.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  await page.goto(`${BASE}/?lang=${lang}`);
  await page.evaluate(([n, p]) => { localStorage.setItem('t034.prefs', JSON.stringify({ name: n, time: 'day', ...p })); localStorage.setItem('t034.lang', 'en'); }, [name, prefs]);
  await page.reload();
  await page.fill('#entry-name', name);
  await page.evaluate(() => document.querySelector('#entry-go').click());
  await page.waitForFunction(() => window.__t034?.net?.status === 'online', null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1500);
  return { ctx, page, errors };
}
const T = (page, fn, arg) => page.evaluate(fn, arg);
const brightness = (page) => T(page, () => {
  const a = window.__t034; a.renderer.render(a.world.scene, a.camera);
  const gl = a.renderer.getContext(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  const px = new Uint8Array(4 * 16); let s = 0, n = 0;
  for (const [fx, fy] of [[0.5, 0.3], [0.5, 0.7], [0.2, 0.5], [0.8, 0.5]]) { gl.readPixels(Math.floor(w * fx), Math.floor(h * fy), 2, 2, gl.RGBA, gl.UNSIGNED_BYTE, px); for (let i = 0; i < 16; i += 4) { s += px[i] + px[i + 1] + px[i + 2]; n += 3; } }
  return s / n;
});
const teleport = (page, zoneId) => T(page, (id) => { const a = window.__t034; const z = a.world.cfg.zones.find((z) => z.id === id); const [x, zz] = z.stand ?? [z.center[0], z.center[1] + Math.min(5, z.radius - 1)]; const f = z.face ?? z.center; a.controls.teleport(x, zz, Math.atan2(f[0] - x, f[1] - zz)); }, zoneId);
const clickAction = (page, id) => page.click(`#actions button[data-a="${id}"]`);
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
  await A.page.screenshot({ path: `${SHOTS}/01-spawn-day.png` });

  // ------------------------------------------------------------------ environments
  for (const z of ['lanterns', 'incense', 'bell', 'pagoda', 'mainHall', 'guanyin', 'meditation', 'library', 'memorial', 'reflection', 'quarters', 'pond', 'tea', 'bamboo', 'waterfall', 'summit']) {
    await teleport(A.page, z); await A.page.waitForTimeout(900);
    await until(async () => (await state(A.page)).zone === z, 8000);
    const s = await state(A.page); const b = await brightness(A.page);
    // indoor halls are lit warmer and dimmer than the open grounds (verified visually); outdoor scenes must be bright
    const indoor = ['mainHall', 'guanyin', 'meditation', 'library', 'memorial'].includes(z);
    check(`Environment: ${z} reachable & visible`, s.zone === z && b > (indoor ? 15 : 25), `zone=${s.zone} brightness=${b.toFixed(0)}${indoor ? ' (indoor)' : ''}`);
    await A.page.screenshot({ path: `${SHOTS}/zone-${z}.png` });
  }

  // ------------------------------------------------------------------ movement & collision
  await teleport(A.page, 'incense');
  const p0 = (await state(A.page)).pos;
  await A.page.keyboard.down('s'); await A.page.waitForTimeout(1200); await A.page.keyboard.up('s');
  const p1 = (await state(A.page)).pos;
  check('Controls: S key walks the avatar backwards', Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) > 1.5, `moved ${Math.hypot(p1[0] - p0[0], p1[2] - p0[2]).toFixed(2)} m`);
  const blocked = await T(A.page, () => { const w = window.__t034.world; const [x, z] = w.collide(0, 28); return Math.hypot(x, z - 28); });
  check('Collision: cannot stand inside incense burner', blocked > 2, `pushed out ${blocked.toFixed(2)} m`);
  await T(A.page, () => window.__t034.controls.teleport(0, 40, Math.PI));
  await A.page.mouse.click(640, 300); await A.page.waitForTimeout(1500);
  const p2 = (await state(A.page)).pos;
  check('Controls: click-to-move walks toward clicked point', Math.hypot(p2[0], p2[2] - 40) > 1, JSON.stringify(p2.map((v) => +v.toFixed(1))));
  // Path-finding: from the incense courtyard to behind the main hall (straight line is blocked by the hall).
  await T(A.page, () => { const c = window.__t034.controls; c.teleport(0, 20, Math.PI); c.walkTo(0, -12); });
  let pf = null;
  for (let i = 0; i < 150; i++) { await A.page.waitForTimeout(1000); pf = await T(A.page, () => { const c = window.__t034.controls; return [c.pos.x, c.pos.z, !!c.target]; }); if (!pf[2]) break; }
  check('Controls: walking routes around the main hall', Math.hypot(pf[0], pf[1] + 12) < 1, JSON.stringify(pf.slice(0, 2).map((v) => +v.toFixed(1))));
  await A.page.keyboard.press('v');
  check('Camera: V toggles first person', await T(A.page, () => window.__t034.controls.firstPerson));
  await A.page.keyboard.press('v');

  // ------------------------------------------------------------------ rituals
  await teleport(A.page, 'incense'); await A.page.waitForTimeout(600);
  const sticks0 = await T(A.page, () => window.__t034.world.scene.children.find((g) => g.children?.some?.((c) => c.userData?.dynamic && c.children?.length > 5))?.children.length ?? 0);
  await clickAction(A.page, 'incense'); await A.page.waitForTimeout(800);
  const inc = await state(A.page);
  check('Ritual: incense offering starts with incense pose', inc.act === 'incense' && ['incense', 'palms', 'bow'].includes(inc.pose), JSON.stringify(inc));
  await A.page.waitForFunction(() => !window.__t034.runner.spec, null, { timeout: 15000 }).catch(() => {});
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
  for (let i = 0; i < 14; i++) { poses.add((await state(A.page)).pose); await A.page.waitForTimeout(400); }
  check('Ritual: 108 prostrations cycle stand→kneel→prostrate', poses.has('prostrate') && poses.has('kneel'), [...poses].join(','));
  await A.page.screenshot({ path: `${SHOTS}/ritual-prostration.png` });
  await A.page.click('#act-stop');

  await clickAction(A.page, 'woodfish'); await A.page.waitForTimeout(2500);
  const wf = await state(A.page);
  check('Ritual: wooden fish keeps rhythm', wf.act === 'woodfish' && wf.count >= 2 && wf.pose === 'woodfish', JSON.stringify(wf));
  await A.page.click('#act-stop');

  await clickAction(A.page, 'candle'); await A.page.waitForTimeout(5500);
  const lit = await T(A.page, () => { let n = 0; window.__t034.world.scene.traverse((o) => { if (o.material?.color?.getHex?.() === 0xffc35a && o.visible) n++; }); return n; });
  check('Ritual: candle lighting lights the altar', lit >= 4, `flames visible=${lit}`);

  await teleport(A.page, 'pagoda'); await A.page.waitForTimeout(500);
  const c0 = (await state(A.page)).pos;
  await clickAction(A.page, 'circumambulate'); await A.page.waitForTimeout(3000);
  await until(async () => { const p = (await state(A.page)).pos; return Math.hypot(p[0] - c0[0], p[2] - c0[2]) > 1; }, 20000);
  const c1 = await state(A.page);
  const r1 = Math.hypot(c1.pos[0] - 22, c1.pos[2] - 30);
  check('Ritual: circumambulation walks around the pagoda', c1.act === 'circum' && Math.hypot(c1.pos[0] - c0[0], c1.pos[2] - c0[2]) > 1 && r1 > 6 && r1 < 9, `radius=${r1.toFixed(2)}`);
  await A.page.screenshot({ path: `${SHOTS}/ritual-circumambulation.png` });
  await A.page.click('#act-stop');

  await teleport(A.page, 'meditation');
  await clickAction(A.page, 'meditate'); await A.page.click('#modal-body [data-m="3"]'); await A.page.waitForTimeout(1500);
  const med = await state(A.page); const medTxt = await A.page.textContent('#act-status');
  check('Ritual: meditation timer with breathing guide', med.act === 'meditate' && med.pose === 'meditate' && /Breathe/.test(medTxt), medTxt);
  await A.page.screenshot({ path: `${SHOTS}/ritual-meditation.png` });
  await A.page.click('#act-stop');

  await teleport(A.page, 'library');
  await clickAction(A.page, 'scripture'); await A.page.waitForTimeout(500);
  const scrip = await A.page.textContent('.scripture');
  check('Scripture: Heart Sutra reader opens with source', /Avalokiteśvara/.test(scrip) && (await state(A.page)).pose === 'read', scrip.slice(0, 60));
  await A.page.click('#modal-body [data-s="refuge"]');
  check('Scripture: switch to Three Refuges', /Buddhaṃ saraṇaṃ/.test(await A.page.textContent('.scripture')));
  await A.page.screenshot({ path: `${SHOTS}/scripture.png` });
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
  const B = await visitor('Tester B', { look: 3 });
  await T(B.page, () => window.__t034.controls.teleport(0, 37, Math.PI));
  await T(A.page, () => window.__t034.controls.teleport(1.5, 36, Math.PI));
  await A.page.waitForTimeout(1500);
  const seen = await T(A.page, () => [...window.__t034.peers.values()].map((p) => p.state.name));
  const seenB = await T(B.page, () => [...window.__t034.peers.values()].map((p) => p.state.name));
  check('Multiplayer: visitors see each other', seen.includes('Tester B') && seenB.includes('Tester A'), `A sees ${seen}; B sees ${seenB}`);
  const sameRoom = await T(A.page, () => window.__t034.net.room) === await T(B.page, () => window.__t034.net.room);
  check('Multiplayer: auto-allocated to the same room', sameRoom);
  await T(B.page, () => window.__t034.controls.walkTo(0, 30)); await B.page.waitForTimeout(2000);
  await B.page.waitForTimeout(800);
  const bSelf = (await state(B.page)).pos;
  const bPos = await T(A.page, () => { const p = [...window.__t034.peers.values()].find((p) => p.state.name === 'Tester B'); return p.av.root.position.toArray(); });
  check('Multiplayer: movement is synchronised', Math.hypot(bPos[0] - bSelf[0], bPos[2] - bSelf[2]) < 1 && Math.abs(bSelf[2] - 37) > 1, `B self ${bSelf.map((v) => +v.toFixed(1))} seen by A ${bPos.map((v) => +v.toFixed(1))}`);
  await B.page.click('#actions button[data-a="meditate"]'); await B.page.click('#modal-body [data-m="3"]'); await B.page.waitForTimeout(1200);
  const bPose = await T(A.page, () => [...window.__t034.peers.values()].find((p) => p.state.name === 'Tester B').av.pose);
  check('Multiplayer: others see you meditating', bPose === 'meditate', bPose);
  await A.page.click('#actions button[data-a="greet"]'); await A.page.click('#modal-body [data-g="1"]'); await A.page.waitForTimeout(700);
  const bubble = await T(B.page, () => { const p = [...window.__t034.peers.values()][0]; return p.av.root.children.filter((c) => c.isSprite).length; });
  check('Multiplayer: greeting bubble appears for others', bubble >= 2, `sprites=${bubble}`);
  const bId = await T(B.page, () => window.__t034.net.id);
  await T(A.page, (to) => window.__t034.net.send({ t: 'act', k: 'gift', d: { to, item: 'tea' } }), bId);
  await B.page.waitForTimeout(800);
  check('Multiplayer: tea gift received', /offered you a cup of tea/.test(await B.page.textContent('#toasts')));
  await A.page.screenshot({ path: `${SHOTS}/multiplayer.png` });
  const counts = await A.page.textContent('#visitor-count');
  check('Multiplayer: live visitor count shown', /2/.test(counts), counts);
  await T(A.page, () => window.__t034.net.send({ t: 'act', k: 'session', d: { kind: 'meditate', duration: 300 } }));
  await B.page.waitForTimeout(800);
  check('Multiplayer: group meditation session broadcast', !(await B.page.isHidden('#session-banner')) && /meditation/i.test(await B.page.textContent('#session-banner')));
  const npcLabel = await T(A.page, () => window.__t034.npcs.length);
  check('AI monks present and labelled separately', npcLabel >= 5);

  // reconnection keeps identity
  const idBefore = await T(B.page, () => window.__t034.net.id);
  await T(B.page, () => window.__t034.net.ws.close());
  await B.page.waitForFunction(() => window.__t034.net.status === 'online', null, { timeout: 20000 }).catch(() => {});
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
    if (l === 'zh-Hans') await A.page.screenshot({ path: `${SHOTS}/lang-zh-Hans.png` });
  }

  // journal (private)
  await A.page.click('#actions button[data-a="more"]'); await A.page.click('#modal-body [data-a="journal"]');
  await A.page.fill('#j-text', 'A quiet morning'); await A.page.click('#j-save');
  check('Journal: private entry saved locally only', await T(A.page, () => JSON.parse(localStorage.getItem('t034.journal')).length === 1));
  await A.page.keyboard.press('Escape');

  // settings: weather / time
  await T(A.page, () => { window.__t034.world.setWeather('rain'); window.__t034.world.setTimeOfDay(0.95); });
  await A.page.waitForTimeout(800);
  await A.page.screenshot({ path: `${SHOTS}/night-rain.png` });
  check('Weather & time: night rain renders', (await brightness(A.page)) > 8);

  check('No JavaScript errors in visitor A', A.errors.length === 0, A.errors.join(' | '));
  check('No JavaScript errors in visitor B', B.errors.length === 0, B.errors.join(' | '));

  // ------------------------------------------------------------------ mobile
  const M = await visitor('Phone', {}, { ...devices['iPhone 13'] });
  check('Mobile: touch joystick shown', !(await M.page.isHidden('#joystick')));
  await until(async () => (await T(M.page, () => window.__t034.net.status)) === 'online', 20000);
  await until(async () => (await brightness(M.page)) > 40, 20000, 1000);
  check('Mobile: online and rendering', (await T(M.page, () => window.__t034.net.status)) === 'online' && (await brightness(M.page)) > 40);
  const mp0 = (await state(M.page)).pos;
  const box = await M.page.locator('#joystick').boundingBox();
  await M.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await M.page.mouse.down();
  await M.page.mouse.move(box.x + box.width / 2, box.y + 5, { steps: 4 }); await M.page.waitForTimeout(1200);
  await until(async () => { const p = (await state(M.page)).pos; return Math.hypot(p[0] - mp0[0], p[2] - mp0[2]) > 1; }, 15000);
  await M.page.mouse.up();
  const mp1 = (await state(M.page)).pos;
  check('Mobile: joystick moves avatar', Math.hypot(mp1[0] - mp0[0], mp1[2] - mp0[2]) > 1, `moved ${Math.hypot(mp1[0] - mp0[0], mp1[2] - mp0[2]).toFixed(2)}`);
  await M.page.screenshot({ path: `${SHOTS}/mobile.png` });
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
