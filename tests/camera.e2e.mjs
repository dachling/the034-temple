// The four views: in every place, against walls, by wheel, pinch, slider and key, and remembered on the next visit.
export async function cameraChecks({ visitor, check, until, T }) {
  const info = (p) => T(p, () => { const a = window.__t034, i = a.home.get('camera').info(); return { ...i, pos: [a.controls.pos.x, a.controls.pos.z], self: a.me.root.visible, up: a.camera.up.y, aspect: a.camera.aspect }; });
  const setup = (p) => T(p, () => { const a = window.__t034; a.controls.calm = () => true; for (let i = 0; i < 9; i++) a.home.host.closeCard(); });
  const V = await visitor('Camera One', { quality: 'low' }, { viewport: { width: 900, height: 640 } }), p = V.page;
  try {
    const first = await info(p); check('View: a first visit opens in the wide view', first.mode === 'wide' && first.fov >= 60, JSON.stringify(first));
    check('View: the temple’s solid parts are known to the camera', await until(() => T(p, () => window.__t034.world.solids.ready), 60000), JSON.stringify(first.solids)); await setup(p);
    // every mode in every kind of place: the visitor does not move, the camera is in open air with a clear line to them, and wider shows more
    const bad = await T(p, async () => {
      const a = window.__t034, c = a.controls, s = a.world.solids, out = [], V3 = a.camera.position.constructor;
      for (const id of ['entrance', 'mainHall', 'mahavira', 'guanyin', 'library', 'meditation', 'teahouse', 'pond', 'bamboo', 'summit', 'garden', 'bell', 'waterfall', 'my-garden', 'family']) {
        if (id === 'my-garden') a.home.get('garden').go(); else if (id === 'family') c.teleport(80, 34, Math.PI); else a.home.host.travel(id);
        const x = c.pos.x, z = c.pos.z, width = {};
        for (const m of ['first', 'third', 'wide', 'bird']) for (const turn of [0, 1.6, 3.1, 4.7]) {
          c.setMode(m); c.settle(); c.camYaw = c.yaw + Math.PI + turn; c.settle(); c.update(0.016); for (let i = 0; i < 6; i++) c.update(0.2); a.camera.updateMatrixWorld();
          const e = a.camera.position, f = new V3(c.pos.x, c.pos.y + 1.3, c.pos.z), d = e.distanceTo(f), dir = e.clone().sub(f).normalize(), room = a.world.interiorAt(f);
          if (Math.hypot(c.pos.x - x, c.pos.z - z) > 0.01) out.push(`${id} ${m}: moved`);
          if (m !== 'first' && !s.roomy(e.x, e.y, e.z, 0.1)) out.push(`${id} ${m} ${turn}: inside something`);
          if (e.y < a.world.groundY(e.x, e.z) + 0.2) out.push(`${id} ${m} ${turn}: under the ground`);
          if (room && !room.clone().expandByScalar(0.3).containsPoint(e)) out.push(`${id} ${m} ${turn}: outside the room`);
          if (m === 'third' || m === 'wide') if (s.free(f, dir, d) < d - 1.2) out.push(`${id} ${m} ${turn}: a wall between (${d.toFixed(1)}, ${s.free(f, dir, d).toFixed(1)})`);
          if (a.camera.up.y !== 1) out.push(`${id} ${m}: tilted`);
          if (turn === 0) width[m] = (d + 6) * Math.tan((a.camera.fov * Math.PI) / 360);
        }
        if (!(width.wide > width.third * 1.05)) out.push(`${id}: wide shows no more than third`); if (!(width.third > width.first)) out.push(`${id}: third shows no more than first`);
      }
      return out;
    });
    check('View: four views in fifteen places, turned all the way round: never in a wall, under the ground or out of the room, and wider shows more', bad.length === 0, bad.slice(0, 8).join('; '));

    await T(p, () => { const a = window.__t034; a.home.host.travel('entrance'); a.controls.setMode('third'); a.controls.settle(); });
    await p.mouse.move(450, 300); const seen = []; for (let i = 0; i < 14; i++) { await p.mouse.wheel(0, 100); await p.waitForTimeout(40); seen.push(await info(p)); }
    check('View: the wheel zooms smoothly from third person into wide', seen.every((x, i) => !i || x.dist > seen[i - 1].dist) && seen[0].mode === 'third' && seen.at(-1).mode === 'wide', seen.map((x) => x.mode[0] + x.dist).join(' '));

    await p.click('.top-right .btn-view'); const open = await T(p, () => ({ open: !document.querySelector('#view-panel').hidden, modes: [...document.querySelectorAll('#view-panel [data-view]')].map((b) => b.textContent.trim()), title: document.querySelector('#v-title').textContent }));
    check('View: the camera button opens the panel with the four views', open.open && open.modes.length === 4 && /Camera settings/i.test(open.title), JSON.stringify(open));
    await p.click('[data-view="first"]'); const f = await until(async () => { const i = await info(p); return i.mode === 'first' && !i.self && i; }, 8000); check('View: first person hides only the visitor’s own figure, at eye height', !!f, JSON.stringify(await info(p)));
    await p.click('[data-view="bird"]'); const b = await until(async () => { const i = await info(p); return i.mode === 'bird' && i.arm > 15 && i.self && i; }, 8000); check('View: bird’s-eye rises above the temple', !!b, JSON.stringify(await info(p)));
    await p.click('#btn-ground'); const back = await until(async () => { const i = await info(p); return i.mode === 'wide' && i; }, 8000); check('View: one button returns from bird’s-eye to walking', !!back && back.pos.every((v, i) => Math.abs(v - b.pos[i]) < 0.05), JSON.stringify(back));
    const set = (id, v) => T(p, ([i, x]) => { const e = document.querySelector('#' + i); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); }, [id, v]);
    await set('v-fov', 1); await set('v-dist', 0.1); await set('v-sens', 1); const s = await info(p); check('View: the sliders act at once', s.fov > 85 && s.mode === 'third' && s.prefs.sens > 2.4, JSON.stringify(s));
    await p.click('#v-close'); await p.waitForTimeout(500); await p.reload(); await p.evaluate(() => document.querySelector('#entry-go').click()); await until(() => T(p, () => !!window.__t034?.joined && !!window.__t034.home?.get('camera')), 60000);
    const kept = await info(p); check('View: the choices are kept for the next visit', kept.mode === 'third' && kept.fov > 85 && Math.abs(kept.dist - s.dist) < 0.05 && kept.prefs.sens > 2.4, JSON.stringify(kept));
    await setup(p); await p.click('.top-right .btn-view'); await p.click('#v-reset'); const r = await info(p); check('View: reset brings back the normal view', r.mode === 'wide' && r.dist === 8.5 && r.fov === first.fov && r.prefs.sens === 1, JSON.stringify(r));
    await p.click('#v-clean'); const bare = await T(p, () => ({ bare: document.body.classList.contains('bare'), show: !!document.querySelector('#btn-show')?.offsetParent || getComputedStyle(document.querySelector('#btn-show')).display !== 'none', bar: getComputedStyle(document.querySelector('#actions')).display })); await p.click('#btn-show');
    check('View: the clean view hides the buttons and leaves a way back', bare.bare && bare.show && (bare.bar === 'none') && !(await T(p, () => document.body.classList.contains('bare'))), JSON.stringify(bare));

    // rituals from their best side, and the visitor's own view afterwards
    for (const [zone, act] of [['bell', 'bell'], ['teahouse', 'tea'], ['mahavira', 'kneel']]) {
      await T(p, (z) => { window.__t034.home.host.travel(z); }, zone); await until(() => T(p, (a) => !!document.querySelector(`#actions [data-a="${a}"]`), act), 15000);
      await T(p, () => { const c = window.__t034.controls; c.setMode('third'); c.settle(); }); await T(p, (a) => document.querySelector(`#actions [data-a="${a}"]`).click(), act);
      const on = await until(async () => { const i = await info(p); return i.shot && i; }, 15000); await T(p, () => window.__t034.runner.stop(true));
      const off = await until(async () => { const i = await info(p); return !i.framed && i.mode === 'third' && Math.abs(i.dist - 4.6) < 0.05 && i; }, 20000);
      check(`View: ${act} is shown from its own side, then the visitor’s view returns`, !!on && !!off, JSON.stringify([on, await info(p)]));
    }
    // an animal beside the visitor keeps its detail and its hearts when the view is zoomed right out, and after the device has stalled
    const petted = (dist, stall) => T(p, async ([dist, stall]) => {
      const a = window.__t034, P = a.pets, i = P.list.findIndex((x) => x.def.id === 'fufu'), w = (ms) => new Promise((r) => setTimeout(r, ms)), beside = () => a.controls.teleport(P.list[i].pos.x + 1.2, P.list[i].pos.z, -Math.PI / 2);
      beside(); a.controls.setMode('wide'); a.controls.setDistance(dist); a.controls.settle(); await w(600); beside(); await w(300); P.react(i, 'pet', a.controls.pos);
      for (const t = performance.now(); performance.now() - t < stall;); let hearts = 0; for (let k = 0; k < 100 && !hearts; k++) { await w(100); hearts = P.hearts(); } return { hearts, lod: P.list[i].lod };
    }, [dist, stall]);
    const farPet = await petted(20, 0); await until(() => T(p, () => window.__t034.pets.list.every((x) => !x.react) && !window.__t034.pets.hearts()), 15000); const latePet = await petted(8.5, 5000);
    check('View: a petted animal shows its hearts when zoomed out, and after a stall', farPet.hearts > 0 && farPet.lod === 'full' && latePet.hearts > 0, JSON.stringify([farPet, latePet]));
    // watering in the visitor's own garden, and a new companion
    await T(p, () => { const a = window.__t034; for (let i = 0; i < 9; i++) a.home.host.closeCard(); a.home.get('garden').go(); a.controls.setMode('wide'); a.controls.settle(); });
    await until(() => T(p, () => !!document.querySelector('#actions [data-a="home:garden:water"]')), 15000); await T(p, () => document.querySelector('#actions [data-a="home:garden:water"]').click());
    const wet = await until(async () => { const i = await info(p); return i.shot && i; }, 12000), dry = await until(async () => { const i = await info(p); return !i.framed && Math.abs(i.dist - 8.5) < 0.05 && i; }, 30000);
    check('View: watering the garden is shown from its own side, then the visitor’s view returns', !!wet && !!dry, JSON.stringify([wet, await info(p)]));
    await T(p, () => { const a = window.__t034; a.home.host.travel('entrance'); a.controls.settle(); a.companion.adopt('dog3', 'Lucky'); });
    const met = await until(async () => { const i = await info(p); return i.framed && Math.abs(i.dist - 3) < 0.4 && i; }, 20000), on2 = await until(async () => { const i = await info(p); return !i.framed && Math.abs(i.dist - 8.5) < 0.05 && i; }, 25000);
    check('View: a new companion is met close by, then the visitor’s view returns', !!met && !!on2, JSON.stringify([met, await info(p)]));
    check('View: no errors on the page', V.errors.length === 0, V.errors.slice(0, 3).join(' | '));
  } finally { await V.ctx?.close?.(); }

  const M = await visitor('Camera Two', { quality: 'low' }, { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }), m = M.page;
  try {
    const i = await info(m); check('View: an upright phone gets a wider angle than a computer', i.fov >= 75 && i.aspect < 0.6, JSON.stringify(i)); await setup(m);
    const cdp = await M.ctx.newCDPSession(m), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    const pinch = async (from, to, hold) => { const at = (d) => [[195 - d / 2, 260], [195 + d / 2, 260]], j = hold ? [hold] : []; await touch('touchStart', [...j, at(from)[0]]); await touch('touchStart', [...j, ...at(from)]); for (let k = 1; k <= 8; k++) await touch('touchMove', [...j, ...at(from + ((to - from) * k) / 8)]); await touch('touchEnd', []); await m.waitForTimeout(150); return (await info(m)).dist; };
    const d0 = i.dist, out = await pinch(220, 110), inn = await pinch(80, 240); check('View: fingers together zoom out, fingers apart zoom in', out > d0 * 1.5 && inn < out * 0.6, `${d0} ${out} ${inn}`);
    const j = await T(m, () => { const r = document.querySelector('#joystick').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), before = (await info(m)).dist;
    await touch('touchStart', [j]); await touch('touchStart', [j, [250, 260]]); for (let k = 1; k <= 8; k++) await touch('touchMove', [[j[0], j[1] - 3 * k], [250 + 6 * k, 260]]); const during = (await info(m)).dist; await touch('touchEnd', []);
    check('View: walking with one thumb while looking with the other is not a pinch', Math.abs(during - before) < 0.01, `${before} ${during}`);
    const fit = await T(m, () => { const r = (q) => document.querySelector(q).getBoundingClientRect(), b = r('.btn-view-phone'), hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return { w: b.width, h: b.height, seen: !!hit?.closest('.btn-view-phone') }; });
    check('View: the phone’s camera button can be reached and pressed', fit.w >= 44 && fit.h >= 44 && fit.seen, JSON.stringify(fit));
    await m.tap('.btn-view-phone'); const pan = await T(m, () => { const r = document.querySelector('#view-panel').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, h: innerHeight, w: innerWidth }; });
    check('View: the panel leaves the upper part of the temple in sight', pan.top > pan.h * 0.35 && pan.bottom <= pan.h + 1 && pan.left >= 0 && pan.right <= pan.w, JSON.stringify(pan)); await m.tap('#v-close');
    await m.setViewportSize({ width: 780, height: 390 }); const low = await until(async () => { const x = await info(m); return x.aspect > 1.9 && x; }, 8000); check('View: turning the phone changes the angle to suit', !!low && low.fov < i.fov, JSON.stringify(low));
  } finally { await M.ctx?.close?.(); }
}
