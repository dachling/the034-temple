// The animal companion (Task 3): adoption with a name of your own, its menu, everything it does by itself, walking round
// obstacles, the personal garden, and coming back to the same animal.
// Called from tests/e2e.mjs with its helpers, like rooms.e2e.mjs:
//   import { companionChecks } from './companion.e2e.mjs';   …   await companionChecks({ visitor, check, until, T });
// CI's software renderer can draw less than one frame a second, so time is stepped here (window.__ff) with the temple's
// own update functions, 20 steps to a second, instead of waiting for frames to be drawn.
const BEHAVIOURS = ['walk', 'run', 'sit', 'lie', 'stretch', 'sleep', 'look', 'approach', 'follow', 'play', 'pet', 'eat', 'drink', 'explore', 'return'];
const small = { viewport: { width: 1000, height: 700 } };

const helpers = () => {
  const a = window.__t034, brain = () => a.pals.mine;
  const mine = () => a.pals.info().find((p) => p.owner === 'me');
  /** metres from the animal to the edge of the nearest collider (negative: inside one) */
  const edge = () => {
    const P = brain().pos; let m = 99;
    for (const c of a.world.colliders) {
      let d;
      if (c.r) d = Math.hypot(P.x - c.x, P.z - c.z) - c.r;
      else { const co = Math.cos(c.rot ?? 0), si = Math.sin(c.rot ?? 0), dx = P.x - c.x, dz = P.z - c.z; d = Math.max(Math.abs(dx * co - dz * si) - c.hw, Math.abs(dx * si + dz * co) - c.hd); }
      m = Math.min(m, d);
    }
    return m;
  };
  window.__mine = mine; window.__edge = edge;
  /** let `s` seconds of the temple's life pass; stops early when `stop()` is true; returns the seconds used */
  window.__ff = (s, stop, each) => {
    const dt = 0.05; let i = 0;
    for (; i < s / dt; i++) {
      if (stop?.()) break;
      a.controls.update(dt); a.runner.update(dt); a.me.speed = a.runner.state === 'running' ? 0 : a.controls.speed;
      window.__now = Math.max(window.__now ?? 0, a.clock.elapsedTime) + dt;
      a.updateCompanions(dt, window.__now); a.home.frame(window.__now, dt); each?.(mine());
    }
    return +(i * dt).toFixed(2);
  };
  a.home.closeCard(); a.home.card = () => {};
  a.net.send = new Proxy(a.net.send, { apply(f, th, args) { (window.__sent ??= []).push(JSON.stringify(args[0])); return f.apply(th, args); } });
  const did = a.home.did.bind(a.home); window.__did = 0; a.home.did = (e, d) => { if (e === 'companion') window.__did++; return did(e, d); }; a.home.host.did = a.home.did;
  return true;
};

export async function companionChecks({ visitor, check, until, T }) {
  const low = { quality: 'low' };
  const adopt = async (p, cid, name) => {
    await T(p, () => window.__t034.doAction('companion'));
    await until(() => T(p, () => !!document.querySelector('#c-adopt')), 15000);
    await T(p, ([c, n]) => { document.querySelector(`input[name="c-kind"][value="${c}"]`).checked = true; const i = document.querySelector('#c-name'); i.value = n; i.dispatchEvent(new Event('input')); document.querySelector('#c-adopt').click(); }, [cid, name]);
    await until(() => T(p, () => !!window.__mine()?.visible), 30000);
  };
  const press = (p, k) => T(p, (key) => { const b = document.querySelector(`#pal-bar [data-p="${key}"]`); if (!b || document.querySelector('#pal-bar').hidden) return false; b.click(); return true; }, k);
  /** wait in temple time until the menu is there, press a button, and let it finish */
  const care = async (p, k) => {
    await T(p, () => window.__ff(20, () => !document.querySelector('#pal-bar').hidden));
    const before = await T(p, () => window.__did), pressed = await press(p, k);
    return T(p, ([b, ok]) => { const secs = window.__ff(60, () => !window.__t034.runner.spec); return { ok, secs, did: window.__did - b, idle: !window.__t034.runner.spec, seen: window.__mine().seen }; }, [before, pressed]);
  };

  // ---- a kitten with a name of its own
  const A = await visitor('Pal Friend', low, small), p = A.page;
  await T(p, helpers);
  await T(p, () => window.__t034.doAction('companion'));
  await until(() => T(p, () => !!document.querySelector('#c-adopt')), 15000);
  const form = await T(p, () => ({ kinds: [...document.querySelectorAll('input[name="c-kind"]')].map((x) => x.value), max: document.querySelector('#c-name').maxLength, ideas: document.querySelectorAll('[data-idea]').length, title: document.querySelector('#modal-body h2').textContent, raw: /\b(comp|pal)\.[a-z]/.test(document.querySelector('#modal-body').textContent) }));
  check('Companion: adoption offers the two kittens, the golden puppy and the white rabbit first, and a name of your own (20 letters)',
    form.kinds.slice(0, 4).join() === 'cat0,cat3,dog3,rabbit0' && form.kinds.length === 9 && form.max === 20 && form.ideas === 6 && !form.raw && /Choose Your Temple Companion/.test(form.title), JSON.stringify(form));
  const NAME = '<i>Mimi</i> 咪咪', typed = `  ${NAME}  `;
  await adopt(p, 'cat0', typed);
  const born = await T(p, () => ({ me: window.__mine(), saved: JSON.parse(localStorage.getItem('t034.companion')), btn: document.querySelector('#actions [data-a="companionPat"]').textContent, tag: !!document.querySelector('#actions i:not(.guru)'), sent: (window.__sent ?? []).filter((m) => !/"t":"(state|s)"/.test(m)), d: Math.hypot(window.__mine().x - window.__t034.controls.pos.x, window.__mine().z - window.__t034.controls.pos.z) }));
  check('Companion: the kitten appears beside you with the name you typed, shown as plain text and never sent to anyone',
    born.me.cid === 'cat0' && born.d < 2 && born.saved.name === NAME && born.saved.free === true && born.btn.includes(NAME) && !born.tag && born.sent.some((m) => m.includes('"companion"')) && !born.sent.some((m) => /Mimi|咪/.test(m)), JSON.stringify({ ...born, me: born.me.cid }));

  await T(p, () => window.__ff(20, () => !document.querySelector('#pal-bar').hidden));
  const bar = await T(p, () => ({ hidden: document.querySelector('#pal-bar').hidden, name: document.querySelector('#pal-bar .pal-head bdi').textContent, b: [...document.querySelectorAll('#pal-bar [data-p]')].map((x) => x.textContent.replace(/[^A-Za-z ]/g, '')) }));
  check('Companion: near it, a menu with its name offers Pet, Play, Feed, Follow Me and Stay', !bar.hidden && bar.name === NAME && bar.b.join() === 'Pet,Play,Feed,Follow Me,Stay', JSON.stringify(bar));

  // ---- the menu: each button does what it says, ends by itself and counts once as time spent together
  const pet = await care(p, 'pet');
  const bond = await T(p, () => window.__t034.companion.info().bond);
  check('Companion: Pet strokes it, it answers, and control comes back to you', pet.ok && pet.seen.pet === 1 && pet.idle && pet.did === 1 && bond === 1 && pet.secs < 15, JSON.stringify({ secs: pet.secs, did: pet.did, bond }));
  await T(p, () => window.__ff(4));
  await T(p, () => { window.__bowl = 0; const u = window.__t034.updateCompanions.bind(window.__t034); window.__t034.updateCompanions = (d, n) => { u(d, n); const r = window.__t034.pals.pals.get('me')?.rig, m = window.__mine(); if (r?.bowl.visible && m.pose === 'eat') { const B = window.__t034.pals.mine; if (B.poser.time > 0.6 && r.root.position.y >= window.__t034.world.pavedY(m.x, m.z) - 0.03) window.__bowl++; } }; });
  const feed = await care(p, 'feed'), onTop = await T(p, () => window.__bowl), bowl = await T(p, () => window.__t034.pals.pals.get('me').rig.bowl.visible);
  check('Companion: Feed gives it a treat and water in a bowl that stands on the paving, and the bowl is taken away', feed.ok && feed.seen.eat && feed.seen.drink && feed.idle && feed.did === 1 && onTop > 10 && !bowl, JSON.stringify({ onTop, secs: feed.secs, did: feed.did, bowl }));
  await T(p, () => window.__ff(4));
  const play = await care(p, 'play');
  check('Companion: Play brings out the yarn and ends happily', play.ok && play.seen.play >= 3 && play.idle && play.did === 1, JSON.stringify({ secs: play.secs, did: play.did, play: play.seen.play }));

  // ---- following: round an obstacle, never through it; still when you are still
  const walk = await T(p, () => {
    const a = window.__t034, B = a.pals.mine, free = (x, z) => { const [i, j] = a.world.collide(x, z, 0.5); return Math.hypot(i - x, j - z) < 0.01; };
    a.runner.interrupt(); window.__ff(1);
    for (const c of a.world.colliders) {
      if (!c.hw || c.rot || c.hw < 1 || c.hw > 2.6 || c.hd > 2.6) continue;
      const s = { x: c.x, z: c.z - c.hd - 0.9 }, e = { x: c.x, z: c.z + c.hd + 0.9 };
      if (!free(s.x, s.z) || !free(e.x, e.z)) continue;
      const path = B.map().find(s.x, s.z, e.x, e.z); if (!path || path.length < 2) continue;
      let len = 0, q = s; for (const w of path) { len += Math.hypot(w.x - q.x, w.z - q.z); q = w; } if (len > 13) continue;
      // the animal on one side, its person on the other
      a.controls.teleport(e.x, e.z, 0); B.drop(); B.pos.set(s.x, a.world.groundY(s.x, s.z), s.z); B.placed = true;
      let min = 9, jump = 0, last = { ...s }, far = 0;
      const secs = window.__ff(30, () => Math.hypot(B.pos.x - e.x, B.pos.z - e.z) < 1.5 && !B.moving, () => { min = Math.min(min, window.__edge()); jump = Math.max(jump, Math.hypot(B.pos.x - last.x, B.pos.z - last.z)); last = { x: B.pos.x, z: B.pos.z }; far = Math.max(far, Math.abs(B.pos.x - c.x)); });
      return { obstacle: [c.x, c.z, c.hw, c.hd], secs, min: +min.toFixed(2), jump: +jump.toFixed(2), far: +far.toFixed(2), d: +Math.hypot(B.pos.x - e.x, B.pos.z - e.z).toFixed(2) };
    }
    return null;
  });
  check('Companion: it finds its way round an obstacle to you and is never inside it', walk && walk.d < 1.6 && walk.min > 0.1 && walk.jump < 0.6 && walk.far > walk.obstacle[2], JSON.stringify(walk));
  const tour = await T(p, () => { // a real walk through the temple, by the visitor's own path-finding
    const a = window.__t034, B = a.pals.mine; let min = 9, gap = 0, late = 0, n = 0;
    a.controls.teleport(1.5, 36, Math.PI); window.__ff(3);
    for (const [x, z] of [[-9, 24], [8, 12], [0, 30]]) { a.controls.walkTo(x, z); window.__ff(25, () => !a.controls.moving(), () => { min = Math.min(min, window.__edge()); const d = Math.hypot(B.pos.x - a.controls.pos.x, B.pos.z - a.controls.pos.z); gap = Math.max(gap, d); n++; if (d > 3.5) late++; }); }
    const rest = window.__ff(6, () => !B.moving && !B.following); const at = { x: B.pos.x, z: B.pos.z }; let turned = 0, last = Math.atan2(B.pos.x - a.controls.pos.x, B.pos.z - a.controls.pos.z), drift = 0;
    // turning on the spot must not send it round and round
    window.__ff(2.4, null, () => { a.controls.yaw += 0.16; const t = Math.atan2(B.pos.x - a.controls.pos.x, B.pos.z - a.controls.pos.z); turned += Math.abs(Math.atan2(Math.sin(t - last), Math.cos(t - last))); last = t; drift = Math.max(drift, Math.hypot(B.pos.x - at.x, B.pos.z - at.z)); });
    return { min: +min.toFixed(2), gap: +gap.toFixed(1), late, n, rest, turned: +turned.toFixed(2), drift: +drift.toFixed(2), d: +Math.hypot(at.x - a.controls.pos.x, at.z - a.controls.pos.z).toFixed(2) };
  });
  check('Companion: it follows at a comfortable distance, stops when you stop and does not circle you', tour.min > 0.1 && tour.gap < 6 && tour.rest < 6 && tour.d > 0.4 && tour.d < 1.8 && tour.turned < 0.3 && tour.drift < 0.3, JSON.stringify(tour));

  // ---- Stay and Follow Me
  await T(p, () => window.__ff(5, () => !document.querySelector('#pal-bar').hidden));
  await press(p, 'stay');
  const stay = await T(p, () => { const a = window.__t034, B = a.pals.mine, at = { x: B.pos.x, z: B.pos.z }; a.controls.teleport(1.5, 36, Math.PI); window.__ff(20); a.controls.teleport(1.5, 58, Math.PI); window.__ff(5); return { moved: Math.hypot(B.pos.x - at.x, B.pos.z - at.z), staying: a.companion.staying(), bar: document.querySelector('#pal-bar').hidden }; });
  await T(p, () => { window.__t034.home.get('companion').open(); window.__ff(8, () => !document.querySelector('#pal-bar').hidden); });
  const back = await T(p, () => { const a = window.__t034, m = window.__mine(); return Math.hypot(m.x - a.controls.pos.x, m.z - a.controls.pos.z); });
  await T(p, () => window.__ff(6));
  await press(p, 'follow');
  const follow = await T(p, () => { const a = window.__t034, B = a.pals.mine; window.__ff(5); a.controls.teleport(a.controls.pos.x, a.controls.pos.z, 0); a.controls.walkTo(1.5, 40); window.__ff(20, () => !a.controls.moving()); window.__ff(3); return { d: +Math.hypot(B.pos.x - a.controls.pos.x, B.pos.z - a.controls.pos.z).toFixed(2), staying: a.companion.staying() }; });
  check('Companion: Stay keeps it where it is, Visit My Companion takes you to it, Follow Me brings it along', stay.moved < 0.05 && stay.staying && stay.bar && back < 3 && follow.d < 1.8 && !follow.staying, JSON.stringify({ stay, back, follow }));

  // ---- everything it does by itself
  const own = await T(p, () => {
    const a = window.__t034, B = a.pals.mine, poses = {}; a.controls.teleport(1.5, 36, Math.PI); window.__ff(3);
    for (const act of ['sit', 'look', 'groom', 'lie', 'stretch', 'sleep', 'explore', 'approach']) { B.idle(act); window.__ff(12, () => !B.plan.length, (m) => { (poses[m.state] ??= {})[m.pose] = 1; }); }
    window.__ff(95); return { poses: Object.fromEntries(Object.entries(poses).map(([k, v]) => [k, Object.keys(v)])), seen: window.__mine().seen, edge: +window.__edge().toFixed(2) };
  });
  const missing = BEHAVIOURS.filter((b) => !own.seen[b]);
  check('Companion: all fifteen behaviours happen (walk, run, sit, lie, stretch, sleep, look, approach, follow, play, pet, eat, drink, explore, return)', !missing.length, JSON.stringify({ missing, seen: own.seen }));
  check('Companion: lying, sleeping, stretching, washing and sniffing are poses of their own', own.poses.lie?.includes('lie') && own.poses.sleep?.includes('sleep') && own.poses.stretch?.includes('stretch') && own.poses.groom?.includes('groom') && own.poses.explore?.includes('sniff'), JSON.stringify(own.poses));

  // ---- the personal garden (a stand-in here, so this check does not depend on where the garden is)
  const garden = await T(p, () => {
    const a = window.__t034, B = a.pals.mine, real = a.home.get('garden'), list = a.home.list; let inn = false;
    a.controls.teleport(1.5, 36, Math.PI); window.__ff(2);
    a.home.list = [...list.filter((f) => f !== real), { id: 'garden', inside: () => inn, centre: () => ({ x: 1.5, z: 36 }), restSpot: () => ({ x: 4.2, z: 34 }) }];
    window.__ff(1); inn = true; const seq = []; let start = 0;
    window.__ff(9, null, (m) => { if (!start && m.plan === 'greet') start = Math.hypot(m.x - 1.5, m.z - 36); if (seq.at(-1) !== m.state) seq.push(m.state); });
    const d = Math.hypot(B.pos.x - 1.5, B.pos.z - 36); B.idle('return'); window.__ff(6); const rest = Math.hypot(B.pos.x - 4.2, B.pos.z - 34); a.home.list = list; window.__ff(1);
    return { seq, start: +start.toFixed(1), d: +d.toFixed(2), rest: +rest.toFixed(2) };
  });
  const order = ['look', 'approach', 'greet'].map((s) => garden.seq.indexOf(s));
  check('Companion: in your garden it looks up, comes to you and greets you, and goes back to its resting place', order.every((i, k) => i >= 0 && (!k || i > order[k - 1])) && garden.start > 1.4 && garden.d < 1.4 && garden.rest < 0.4, JSON.stringify(garden));

  const cost = await T(p, () => { const a = window.__t034; a.renderer.render(a.world.scene, a.camera); return { calls: a.renderer.info.render.calls, tris: a.pals.tris() }; });
  check('Companion: it stays light (under 6000 triangles, the view under 1000 draw calls)', cost.tris < 6000 && cost.calls < 1000, JSON.stringify(cost));

  // ---- the same named kitten after a reload
  await p.reload({ timeout: 90000 });
  await T(p, () => { const n = document.querySelector('#entry-name'); if (n && !window.__t034?.joined) { n.value ||= 'Pal Friend'; document.querySelector('#entry-go').click(); } }).catch(() => {});
  await until(() => T(p, () => !!window.__t034?.joined && !!window.__t034.pals?.info().find((x) => x.owner === 'me')?.visible).catch(() => false), 150000, 500);
  const again = await T(p, () => ({ cid: window.__t034.companion.s.cid, name: window.__t034.companion.name(), staying: window.__t034.companion.staying(), btn: document.querySelector('#actions [data-a="companionPat"]')?.textContent }));
  check('Companion: after a reload the same kitten with the same name is there', again.cid === 'cat0' && again.name === NAME && !again.staying && again.btn?.includes(NAME), JSON.stringify(again));
  const errs = [...A.errors];

  // ---- a puppy and a rabbit behave like a puppy and a rabbit; names given before this version still show
  await T(p, helpers);
  const old = await T(p, () => { const c = window.__t034.companion; localStorage.setItem('t034.companion', JSON.stringify({ cid: 'dog0', name: 'ruyi', days: ['2026-12-20'], since: '2026-12-20' })); c.s = c.load(); return { name: c.name(), cid: c.s.cid, bond: c.bondDays() }; });
  check('Companion: a companion named before this version keeps its animal, name and bond', old.name === 'Ruyi' && old.cid === 'dog0' && old.bond === 1, JSON.stringify(old));
  await T(p, () => window.__t034.companion.release());
  await adopt(p, 'dog3', 'Biscuit');
  const dog = await care(p, 'play');
  check('Companion: the golden puppy bows, fetches the ball twice and brings it back', dog.ok && dog.idle && dog.seen.bow >= 2 && dog.seen.fetch >= 4, JSON.stringify({ secs: dog.secs, seen: dog.seen }));
  await T(p, () => window.__t034.companion.release());
  await adopt(p, 'rabbit0', 'Snow');
  const hare = await care(p, 'play');
  const hop = await T(p, () => { const a = window.__t034, B = a.pals.mine, poses = new Set(); let up = 0; a.controls.walkTo(a.controls.pos.x, a.controls.pos.z - 6); window.__ff(8, null, (m) => { if (m.gait !== 'still') { poses.add(m.pose); up = Math.max(up, B.rig.body.position.y); } }); for (const x of ['stand', 'groom', 'nibble', 'binky']) { B.idle(x); window.__ff(8, () => !B.plan.length); } return { poses: [...poses], up: +up.toFixed(2), seen: window.__mine().seen, ears: B.rig.ears.length }; });
  check('Companion: the white rabbit hops (never walks), washes, nibbles, stands up and leaps for joy', hare.ok && hop.poses.join() === 'hop' && hop.up > 0.08 && hop.ears === 2 && ['stand', 'groom', 'nibble', 'binky'].every((x) => hop.seen[x]), JSON.stringify(hop));

  // ---- six languages
  const langs = await T(p, async () => { const out = {}; for (const l of ['en', 'zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja']) { const s = document.querySelector('#lang, select[id*="lang"]'); s.value = l; s.dispatchEvent(new Event('change')); window.__ff(3, () => !document.querySelector('#pal-bar').hidden); window.__t034.companion.openPanel(); out[l] = document.querySelector('#pal-bar').textContent + document.querySelector('#modal-body').textContent; window.__t034.closeModal(); } return out; });
  const vals = Object.values(langs);
  check('Companion: its menu and panel are in all six languages', new Set(vals).size === 6 && vals.every((v) => !/\b(comp|pal)\.[a-z]/i.test(v)) && vals.every((v) => v.includes('Snow')), JSON.stringify(Object.fromEntries(Object.entries(langs).map(([k, v]) => [k, v.replace(/\s+/g, ' ').slice(0, 30)]))));
  check('Companion: no page errors', !errs.length && !A.errors.length, [...errs, ...A.errors].join(' | ').slice(0, 200));
  await A.ctx.close();
}
