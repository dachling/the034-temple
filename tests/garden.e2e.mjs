// Task 2 end-to-end checks: the visitor's own garden (我的心灵花园) behind the moon gate.
// Exported for tests/e2e.mjs in the same way as rooms.e2e.mjs: `await gardenChecks({ visitor, check, until, T })`.
// Works on state with in-page clicks only, so a very slow runner still gives the same answers.
export async function gardenChecks({ visitor, check, until, T }) {
  const V = await visitor('Garden Keeper', { quality: 'low' }, { viewport: { width: 900, height: 640 } });
  const page = V.page;
  const info = () => T(page, () => window.__t034.home.get('garden').info());
  const act = (k) => T(page, (k) => window.__t034.home.get('garden').act(k), k);
  const tap = (sel) => T(page, (s) => { const el = document.querySelector(s); if (el) el.click(); return !!el; }, sel);
  /** the arrangement alone, as text, so that two moments can be compared exactly */
  const plan = (i) => JSON.stringify(i.own);
  // put the preview on an exact spot through the same path a tap on the ground takes
  const spot = (x, z) => T(page, ([x, z]) => { const a = window.__t034, V3 = a.controls.pos.constructor; a.camera.updateMatrixWorld(); const p = new V3(80 + x, 0.4, 57.5 + z).project(a.camera), r = a.renderer.domElement.getBoundingClientRect(); a.controls.onTap(r.left + ((p.x + 1) / 2) * r.width, r.top + ((1 - p.y) / 2) * r.height); }, [x, z]);

  await T(page, () => window.__t034.home.get('garden').open());
  await until(async () => { const i = await info(); return i.here && i.visible && i.solids > 0; }, 60000, 300);
  const first = await info(), kinds = first.own.map((i) => i.k);
  check('My garden: the first visit finds a young Bodhi, a lotus pond, three plants, a bench and a path',
    kinds.filter((k) => k === 'bodhi').length === 1 && ['pond', 'lotus', 'bench', 'path'].every((k) => kinds.includes(k)) && kinds.filter((k) => ['chrysanthemum', 'orchid', 'peony'].includes(k)).length === 3, kinds.join());
  check('My garden: a welcome that explains it, and the Plant, Water and Decorate buttons', await until(async () => T(page, () => !!document.querySelector('#home-card[data-card="sanct-hello"]') && ['plant', 'water', 'decorate'].every((k) => document.querySelector(`#actions [data-a="home:garden:${k}"]`))), 20000, 300), '');
  await tap('#home-card [data-b="ok"]');

  // ---- the catalogue shows pictures of the real models
  await tap('#actions [data-a="home:garden:plant"]');
  const pics = () => T(page, () => { const l = [...document.querySelectorAll('.sanct-grid img')]; return { n: l.length, ready: l.filter((i) => i.src.startsWith('data:image/png') && i.naturalWidth > 0).length, different: new Set(l.map((i) => i.src)).size }; });
  await until(async () => (await pics()).ready === 10, 90000, 500); const pic = await pics();
  check('My garden: ten plants to choose from, each with its own picture', pic.n === 10 && pic.ready === 10 && pic.different === 10, JSON.stringify(pic));

  // ---- red where it does not fit, green where it does
  await tap('.sanct-grid [data-k="cherry"]'); await until(async () => !!(await info()).placing, 10000);
  await until(() => T(page, () => window.__t034.controls.camPitch >= 0.7), 5000); await page.waitForTimeout(1200);
  await spot(3.6, 2.3); await until(async () => !!(await info()).placing?.why, 5000);
  const bad = { i: await info(), off: await T(page, () => document.querySelector('#sanct-bar [data-p="confirm"]').disabled) };
  await tap('#sanct-bar [data-p="confirm"]'); const kept = (await info()).own.length === first.own.length;
  await spot(-6, -1.5); await until(async () => (await info()).placing?.why === null, 5000); const good = await info();
  check('My garden: the preview is red and cannot be confirmed over a bench, and green on free ground', bad.i.placing?.why && bad.i.preview.ok === false && bad.off && kept && good.preview?.ok === true && good.preview.colour !== bad.i.preview.colour, JSON.stringify({ bad: bad.i.preview, why: bad.i.placing?.why, good: good.preview }));

  // ---- the brief's acceptance test: three trees, a moved bench, a lantern, then a reload
  await tap('#sanct-bar [data-p="confirm"]');
  for (const [k, turns] of [['ginkgo', 1], ['maple', 2]]) { await act('place:' + k); await until(async () => (await info()).placing?.k === k, 8000); for (let i = 0; i < turns; i++) await tap('#sanct-bar [data-p="turnR"]'); await tap('#sanct-bar [data-p="confirm"]'); }
  const bench0 = (await info()).own.find((i) => i.k === 'bench');
  await T(page, () => { const a = window.__t034; a.home.get('garden').choose('bench'); }); await tap('#home-card [data-b="move"]');
  await until(async () => (await info()).placing?.moving, 8000);
  for (let i = 0; i < 6; i++) await tap('#sanct-bar [data-p="right"]'); for (let i = 0; i < 6; i++) await tap('#sanct-bar [data-p="near"]');
  await tap('#sanct-bar [data-p="confirm"]');
  await act('place:lantern'); await until(async () => (await info()).placing?.k === 'lantern', 8000); await tap('#sanct-bar [data-p="confirm"]');
  await until(async () => { const i = await info(); return !i.placing && !i.busy; }, 20000, 200);
  const before = await info(), bench1 = before.own.find((i) => i.k === 'bench');
  check('My garden: three trees planted, the bench moved and a lantern placed', ['cherry', 'ginkgo', 'maple', 'lantern'].every((k) => before.own.some((i) => i.k === k)) && Math.hypot(bench1.x - bench0.x, bench1.z - bench0.z) > 0.5, JSON.stringify({ n: before.own.length, bench0, bench1 }));
  await page.reload(); await until(() => T(page, () => !!window.__t034?.joined && !document.querySelector('#hud').hidden), 180000, 500);
  await T(page, () => window.__t034.home.get('garden').open()); await until(async () => (await info()).here, 60000, 300);
  const after = await info(); check('My garden: after a reload every place, turn and day is exactly as it was left', plan(after) === plan(before), plan(after) === plan(before) ? `${after.own.length} things` : plan(after));

  // ---- growth by the calendar
  const tree = after.own.findIndex((i) => i.k === 'cherry'), day = after.own[tree].d, seen = [];
  for (const n of [1, 7, 30, 90, 180, 365]) { await T(page, ([d, n]) => { const c = window.__t034.home.clock; c.set(c.add(d, n - 1)); }, [day, n]); seen.push((await info()).stages[tree]); }
  check('My garden: a tree reaches its six stages on days 1, 7, 30, 90, 180 and 365', seen.join() === '0,1,2,3,4,5', seen.join());
  await T(page, ([d]) => { const c = window.__t034.home.clock; c.set(c.add(d, 1400)); }, [day]); const late = await info();
  check('My garden: nothing withers in years of absence', plan(late) === plan(after) && late.stages[tree] === 5, '');
  await until(() => T(page, () => { const a = window.__t034; a.renderer.render(a.world.scene, a.camera); return a.renderer.info.render.calls > 0; }), 10000);
  const calls = await T(page, () => { const a = window.__t034; a.renderer.render(a.world.scene, a.camera); return a.renderer.info.render.calls; });
  check('My garden: under 1000 draw calls with a full-grown garden', calls < 1000, `calls ${calls}`);
  await T(page, () => window.__t034.home.clock.set(null));

  // ---- someone else's garden never touches the visitor's own
  const shared = await T(page, () => { const g = window.__t034.home.get('garden'); let got = null; const ok = g.showLayout(g.fresh(), { title: 'Family', editable: true, onChange: (l) => { got = l; } }), full = g.info().shown.length; window.__changed = () => got; g.choose('bench'); return { ok, full }; });
  await tap('#home-card [data-b="remove"]'); const theirs = await T(page, () => window.__changed()?.items.length ?? null); const during = await info();
  await T(page, () => window.__t034.home.get('garden').showLayout(null)); const back = await info();
  check('My garden: a shared garden can be shown and changed while the own garden stays untouched', shared.ok && theirs === shared.full - 1 && during.guest?.title === 'Family' && plan(back) === plan(after) && plan(during) === plan(after) && !back.guest, JSON.stringify({ shared, theirs }));
  const words = {};
  for (const l of ['en', 'zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja']) { await page.selectOption('#hud-lang', l); await act('plant'); words[l] = await T(page, () => { const m = document.querySelector('#modal-body'); return { raw: /(sanct|home)\.[a-z]/.test(m.textContent), title: m.querySelector('h2')?.textContent }; }); }
  check('My garden: the catalogue reads in all six languages', Object.values(words).every((w) => !w.raw) && new Set(Object.values(words).map((w) => w.title)).size === 6, JSON.stringify(words));
  await V.ctx.close().catch(() => {});
}
