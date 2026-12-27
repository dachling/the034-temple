// Tasks 10 and 14 end-to-end checks: the family sanctuary, and the temple's own count of lamps lit today.
// Exported like rooms.e2e.mjs. To run it in the one suite, in tests/e2e.mjs:
//   import { familyChecks } from './family.e2e.mjs';   and, after roomsChecks:   await familyChecks({ visitor, check, until, T, BASE });
// `restart` (optional) stops and starts the server again on the same data file; without it the restart checks are left out.
// Permissions are checked with plain WebSocket messages, as somebody without our page would send them.
import { createRequire } from 'node:module';
import crypto from 'node:crypto';
const { WebSocket } = createRequire(import.meta.url)('ws');

/** a visitor made of messages only: say() sends, next() waits for a message that fits */
async function raw(BASE, name, { owner = crypto.randomUUID(), room, token } = {}) {
  const ws = new WebSocket(BASE.replace(/^http/, 'ws') + '/ws', { origin: BASE }); const all = [];
  ws.on('message', (d) => all.push(JSON.parse(d)));
  await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); });
  ws.send(JSON.stringify({ t: 'hello', temple: 'the034', name, look: {}, owner, room, token }));
  const next = async (fit, ms = 8000) => { const end = Date.now() + ms; for (;;) { const i = all.findIndex(fit); if (i >= 0) return all.splice(i, 1)[0]; if (Date.now() > end) return null; await new Promise((r) => setTimeout(r, 25)); } };
  const say = (k, d) => ws.send(JSON.stringify({ t: 'fam', k, d }));
  const welcome = await next((m) => m.t === 'welcome');
  return {
    ws, all, owner, next, say, welcome, id: welcome?.id, room: welcome?.room, send: (m) => ws.send(JSON.stringify(m)),
    /** ask, and wait for the refusal or for the news it brings */
    ask: async (k, d, ev = 'state') => { all.length = 0; say(k, d); await new Promise((r) => setTimeout(r, 280)); return next((m) => m.t === 'fam' && (m.ev === ev || m.ev === 'err')); },
    close: () => ws.close(),
  };
}
const refused = (m, why) => m?.ev === 'err' && (!why || m.msg === why);

export async function familyChecks({ visitor, check, until, T, BASE, restart, snap = async () => {} }) {
  const small = { viewport: { width: 900, height: 640 } }, low = { quality: 'low' };
  // in-page clicks with a time limit: on CI the page can run below 1 fps right after a load
  const tap = (page, sel) => Promise.race([page.evaluate((s) => { const el = document.querySelector(s); if (el) el.click(); return !!el; }, sel), new Promise((res) => setTimeout(() => res(false), 30000))]);
  const fi = (page) => T(page, () => window.__t034.home.get('family').info());
  const li = (page) => T(page, () => window.__t034.home.get('lamps').info());
  const put = (page, sel, v) => T(page, ([s, x]) => { document.querySelector(s).value = x; }, [sel, v]);
  const act = (page, k) => T(page, (x) => window.__t034.home.act('home:' + x), k);
  const modal = (page) => T(page, () => (document.querySelector('#modal').hidden ? '' : document.querySelector('#modal-body').textContent));

  // ================================================================== Task 10: the family sanctuary, by messages alone
  const O = await raw(BASE, 'Raw Owner');
  const made = await O.ask('make', { name: 'The Raw Family', who: 'Grandma' }, 'made');
  let s = (await O.next((m) => m.ev === 'state'))?.s ?? (await O.ask('get'))?.s;
  check('Family: its maker owns a family garden with a server-made room', made?.ev === 'made' && s?.role === 'owner' && s.name === 'The Raw Family' && s.members.length === 1 && /^[A-Za-z0-9_-]{12}$/.test(s.id), JSON.stringify(s)?.slice(0, 200));
  const fam = s.id;
  const inv = (await O.ask('invite', { role: 'member' }))?.s.invites.member.code, vis = (await O.ask('invite', { role: 'visitor' }))?.s.invites.visitor.code;
  check('Family: invitations are private codes of their own, not the room\'s address', /^[A-Za-z0-9_-]{12}$/.test(inv) && /^[A-Za-z0-9_-]{12}$/.test(vis) && new Set([inv, vis, fam]).size === 3);

  const X = await raw(BASE, 'Raw Stranger', { room: fam });
  const xe = await X.next((m) => m.t === 'error');
  check('Family: the room\'s address alone lets nobody in', X.room !== fam && xe?.msg === 'room-invalid' && refused(await X.ask('enter', fam), 'gone'), JSON.stringify({ room: X.room, xe }));

  const M = await raw(BASE, 'Raw Member', { room: inv });
  const shown = await M.next((m) => m.ev === 'invited');
  check('Family: an invited person reads the family\'s name first and is not yet inside', shown?.i.name === 'The Raw Family' && shown.i.owner === 'Grandma' && shown.i.role === 'member' && /^\d+$/.test(M.room), JSON.stringify(shown));
  const joined = await M.ask('accept', { code: inv, as: 'member', name: 'Uncle' });
  check('Family: joining with a name makes them a member', joined?.s?.role === 'member' && joined.s.members.some((m) => m.name === 'Uncle') && !joined.s.invites, JSON.stringify(joined)?.slice(0, 160));
  const V = await raw(BASE, 'Raw Visitor', { room: vis });
  await V.next((m) => m.ev === 'invited');
  const vs = await V.ask('accept', { code: vis, as: 'member', name: 'Sneaky' });
  check('Family: a visitors\' link never makes a member', vs?.s?.role === 'visitor' && vs.s.members.length === 0 && vs.s.count === 2, JSON.stringify(vs)?.slice(0, 160));

  // ---- a visitor changes nothing
  const vno = [];
  for (const [k, d] of [['tree'], ['flower', { spot: 0, kind: 'peony' }], ['lantern', { name: 'x', color: 0 }], ['addmem', { text: 'hi' }], ['mem'], ['gather', 'sit'], ['invite', { role: 'member' }], ['name', 'Mine']]) vno.push(refused(await V.ask(k, d), 'view'));
  check('Family permissions: a visitor cannot plant, light, write, read memories, gather, invite or rename', vno.every(Boolean), vno.join());

  // ---- a member adds, and may not touch what belongs to others
  const tree = await M.ask('tree'), again = await O.ask('tree');
  await M.ask('flower', { spot: 3, kind: 'peony' }); const lan = await O.ask('lantern', { name: 'Grandpa', color: 1 });
  check('Family: one tree, a flower and a lantern with a name, seen by all', tree?.s?.tree.by === 'Uncle' && refused(again, 'taken') && lan?.s?.lanterns[0].name === 'Grandpa' && lan.s.flowers[0].by === 'Uncle', JSON.stringify(lan?.s)?.slice(0, 200));
  const mno = [];
  for (const [k, d] of [['unlantern', lan.s.lanterns[0].id], ['invite', { role: 'member' }], ['revoke', 'member'], ['remove', lan.s.members[0].id], ['name', 'Mine'], ['delete', fam]]) mno.push(refused(await M.ask(k, d), 'no'));
  check('Family permissions: a member cannot take another\'s lantern, invite, revoke, remove, rename or delete', mno.every(Boolean), mno.join());

  const shared = (await O.ask('addmem', { text: 'The day we moved house' }, 'mem'))?.list[0];
  const secret = (await M.ask('addmem', { text: 'Only mine', private: true }, 'mem'))?.list.find((m) => m.private);
  const mem2 = (await M.ask('addmem', { text: 'Picnic by the river' }, 'mem'))?.list.find((m) => /Picnic/.test(m.text));
  const oSees = (await O.ask('mem', undefined, 'mem'))?.list;
  check('Family memories: shared ones are read by members; a private one by its author only, not even the owner', oSees?.length === 2 && !JSON.stringify(oSees).includes('Only mine') && !!secret, JSON.stringify(oSees)?.slice(0, 200));
  const dels = [refused(await M.ask('delmem', shared.id, 'mem'), 'no'), refused(await O.ask('delmem', mem2.id, 'mem'), 'no'), refused(await O.ask('delmem', secret.id, 'mem'), 'gone'), refused(await V.ask('delmem', mem2.id, 'mem'), 'view'), refused(await X.ask('delmem', mem2.id, 'mem'), 'gone')];
  check('Family memories: nobody can delete another person\'s, neither a member, the owner, a visitor nor a stranger', dels.every(Boolean) && (await M.ask('mem', undefined, 'mem'))?.list.length === 3, dels.join());
  const early = await O.ask('hide', { id: mem2.id }, 'mem'), hidSecret = await O.ask('hide', { id: secret.id }, 'mem');
  await O.ask('report', mem2.id, 'mem'); const hid = await O.ask('hide', { id: mem2.id }, 'mem');
  const J = await raw(BASE, 'Raw Cousin', { room: inv }); await J.next((m) => m.ev === 'invited'); await J.ask('accept', { code: inv, as: 'member', name: 'Cousin' });
  const jSees = (await J.ask('mem', undefined, 'mem'))?.list, mSees = (await M.ask('mem', undefined, 'mem'))?.list;
  check('Family memories: the owner may hide one only after a report; its author still has it, others do not see it', refused(early, 'report') && refused(hidSecret, 'gone') && hid?.list.find((m) => m.id === mem2.id)?.hidden && !jSees?.some((m) => m.id === mem2.id) && mSees?.find((m) => m.id === mem2.id)?.hidden, JSON.stringify(jSees));
  const bad = [refused(await M.ask('lantern', { name: 'www.spam.com', color: 0 }), 'words'), refused(await M.ask('addmem', { text: 'call 0123456789' }, 'mem'), 'words'), refused(await M.ask('addmem', { text: '  <> ' }, 'mem'), 'empty')];
  check('Family: the same blocked words as offerings', bad.every(Boolean), bad.join());

  // ---- links: renewed, revoked, and guessing
  const inv2 = (await O.ask('invite', { role: 'member', renew: true }))?.s.invites.member.code;
  const oldLink = await raw(BASE, 'Late', { room: inv }); const late = await oldLink.next((m) => m.t === 'error' || m.ev === 'invited');
  check('Family invitations: a new link has a new code, and the old link stops working', inv2 !== inv && late?.msg === 'room-invalid' && refused(await oldLink.ask('accept', { code: inv, as: 'member', name: 'Late' }), 'invite'), JSON.stringify(late));
  await O.ask('revoke', 'member'); await O.ask('revoke', 'visitor');
  const L2 = await raw(BASE, 'Later', { room: inv2 }); const r2 = await L2.next((m) => m.t === 'error' || m.ev === 'invited');
  check('Family invitations: a revoked link is dead at once', r2?.msg === 'room-invalid' && refused(await V.ask('accept', { code: vis }), 'invite'), JSON.stringify(r2));
  // ---- removed by the owner: out at once, their memories untouched, and still theirs to delete
  const cousin = (await O.ask('get'))?.s.members.find((m) => m.name === 'Cousin'); await J.ask('addmem', { text: 'Cousin was here' }, 'mem');
  await O.ask('remove', cousin.id); const out = await J.next((m) => m.ev === 'removed');
  const still = (await O.ask('mem', undefined, 'mem'))?.list.some((m) => m.text === 'Cousin was here');
  const back = refused(await J.ask('enter', fam), 'gone'); await J.ask('leave', fam, 'left'); const gone = !(await O.ask('mem', undefined, 'mem'))?.list.some((m) => m.text === 'Cousin was here');
  check('Family: a removed member is out at once, their memory stays until they delete it themselves', !!out && still && back && gone, JSON.stringify({ out: !!out, still, back, gone }));
  const pub = await (await fetch(BASE + '/metrics')).text();
  check('Family: /metrics counts families but names none', /"families":\d+/.test(pub) && !pub.includes(fam) && !pub.includes('Raw Family'));

  // ================================================================== the same, seen in the temple by two people
  const A = await visitor('Fam Mother', low, small);
  await T(A.page, () => window.__t034.home.get('family').open());
  await until(() => A.page.evaluate(() => !!document.querySelector('#modal-body #fam-make')), 20000);
  const form = await modal(A.page); await put(A.page, '#fam-name', 'Lin Family'); await put(A.page, '#fam-who', 'Mother'); await tap(A.page, '#fam-make');
  check('Family garden: made from one short form that says what is kept', await until(async () => (await fi(A.page)).inside, 40000) && /What the temple’s server keeps/.test(form), form.slice(0, 120));
  const ga = await T(A.page, () => ({ hud: document.querySelector('#room-label').textContent, acts: [...document.querySelectorAll('#actions [data-a^="home:family"]')].map((b) => b.dataset.a.split(':')[2]), shown: window.__t034.home.get('family').info().place.shown }));
  check('Family garden: the garden stands there, with [Invite][Plant][Memory][Gather]', ga.shown && /Lin Family/.test(ga.hud) && ['invite', 'plant', 'memory', 'gather'].every((k) => ga.acts.includes(k)), JSON.stringify(ga));
  await act(A.page, 'family:invite'); await tap(A.page, '[data-make=member]');
  await until(() => A.page.evaluate(() => !!document.querySelector('#fam-link-member')), 15000);
  const url = await T(A.page, () => document.querySelector('#fam-link-member')?.value ?? ''), code = new URL(url || 'http://x').searchParams.get('room') ?? '';
  await tap(A.page, '#modal-body [data-none], .modal-x, #modal-close');

  const B = await visitor('Fam Son', low, small, 'en', `&room=${code}`);
  await until(async () => /Lin Family/.test(await modal(B.page)), 60000, 400);
  const cond = await T(B.page, () => ({ text: document.querySelector('#modal-body').textContent, n: document.querySelectorAll('#fam-conditions li').length, room: window.__t034.net.room, fam: !!window.__t034.home.get('family').info().fam }));
  check('Family invitation: name and conditions are shown before joining', /Mother invites you/.test(cond.text) && cond.n === 5 && /^\d+$/.test(cond.room) && !cond.fam, JSON.stringify({ ...cond, text: cond.text.slice(0, 80) }));
  await snap(B.page, 'invited');
  await put(B.page, '#fam-who', 'Son'); await tap(B.page, '#fam-join');
  check('Family invitation: joined, and both stand in the same garden', await until(async () => (await fi(B.page)).inside && (await fi(A.page)).fam?.members.filter((m) => m.here).length === 2 && (await T(A.page, () => window.__t034.peers.size)) === 1, 40000, 400), JSON.stringify((await fi(A.page)).fam?.members));

  // planting and lighting through the panel
  await act(B.page, 'family:plant'); await tap(B.page, '#fam-tree');
  await until(async () => !!(await fi(A.page)).fam?.tree, 40000, 400);
  await act(B.page, 'family:plant'); await put(B.page, '#fam-lname', 'Grandpa'); await tap(B.page, '#fam-lantern');
  await until(async () => (await fi(A.page)).fam?.lanterns.length === 1, 40000, 400);
  const g1 = await fi(A.page);
  check('Family garden: the son plants the tree and lights a lantern; the mother sees both', g1.fam.tree?.by === 'Son' && g1.fam.lanterns[0]?.name === 'Grandpa' && g1.place.parts.includes('lanterns') && Number(g1.place.tree) > 0, JSON.stringify(g1.place));
  await act(B.page, 'family:memory'); await until(() => B.page.evaluate(() => !!document.querySelector('#fam-add')), 10000);
  await put(B.page, '#fam-text', 'Our first evening here'); await tap(B.page, '#fam-add'); await until(async () => (await fi(B.page)).mem.length === 1, 15000);
  await act(A.page, 'family:memory'); await until(async () => /Our first evening here/.test(await modal(A.page)), 15000);
  const mv = await T(A.page, () => ({ del: !!document.querySelector('#fam-list [data-del]'), rep: !!document.querySelector('#fam-list [data-rep]') })), bv = await T(B.page, () => ({ del: !!document.querySelector('#fam-list [data-del]'), box: document.querySelector('#fam-text').value }));
  check('Family memories: read by the mother, who has no delete button for it; the author has one', !mv.del && mv.rep && bv.del && bv.box === '', JSON.stringify({ mv, bv }));

  // gathering
  await act(A.page, 'family:gather'); await tap(A.page, '[data-min="3"]');
  await until(() => B.page.evaluate(() => !!document.querySelector('#home-card[data-card="fam-gather"] [data-b=come]')), 15000);
  await tap(B.page, '#home-card [data-b=come]');
  await until(async () => (await Promise.all([A.page, B.page].map((p) => T(p, () => window.__t034.runner.spec?.id === 'group' && window.__t034.me.pose === 'meditate')))).every(Boolean), 30000, 400);
  const sat = await Promise.all([A.page, B.page].map((p) => T(p, () => ({ id: window.__t034.runner.spec?.id, p: window.__t034.controls.pos.toArray() }))));
  const apart = Math.hypot(sat[0].p[0] - sat[1].p[0], sat[0].p[2] - sat[1].p[2]);
  check('Family gathering: both meditate in the pavilion through the group session, each on their own seat', sat.every((x) => x.id === 'group') && apart > 1 && apart < 6, JSON.stringify({ sat, apart }));
  await snap(A.page, 'meditate');
  await T(A.page, () => window.__t034.runner.stop(true)); await T(B.page, () => window.__t034.runner.stop(true));
  // the news of the session may come after the member pressed "Come": they join when it does
  await until(() => T(B.page, () => window.__t034.runner.state === 'idle'), 20000, 200); const s0 = await T(B.page, () => { const a = window.__t034, s = { kind: 'meditate', startedAt: a.net.serverNow(), duration: 180 }; a.session = null; a.joinSession(60000); return { s, state: a.runner.state }; });
  await new Promise((r) => setTimeout(r, 900)); await T(B.page, (s) => { window.__t034.session = s; }, s0.s); const heard = !!(await until(() => T(B.page, () => window.__t034.runner.spec?.id === 'group'), 40000, 200));
  check('Family gathering: a member whose news comes late still joins the group session', s0.state === 'idle' && heard, JSON.stringify({ state: s0.state, heard })); await T(B.page, () => window.__t034.runner.stop(true));
  await act(A.page, 'family:gather'); await tap(A.page, '[data-g=photo]');
  await until(() => B.page.evaluate(() => /photograph/.test(document.querySelector('#home-card').textContent)), 15000); await tap(B.page, '#home-card [data-b=come]');
  await until(async () => (await T(A.page, () => [...window.__t034.peers.values()].every((p) => p.av.root.position.distanceTo(window.__t034.controls.pos) < 3))), 20000, 300);
  // everyone in the family is inside the picture, with their whole figure
  const framed = await T(A.page, () => { const a = window.__t034; a.camera.updateMatrixWorld(); return [a.me, ...[...a.peers.values()].map((p) => p.av)].map((av) => [0.05, 1.75].map((y) => { const v = av.root.position.clone(); v.y += y; v.project(a.camera); return Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.97 && v.z < 1; }).every(Boolean)); });
  check('Family photograph: everyone is in the frame', framed.length === 2 && framed.every(Boolean), framed.join());
  await snap(A.page, 'photo');

  // ---- leaving and coming back
  await T(B.page, () => window.__t034.net.switchRoom('1')); await until(async () => !(await fi(B.page)).fam, 15000);
  const awayB = await fi(B.page);
  check('Family garden: outside the family\'s room the garden is not there', !awayB.fam && awayB.place.shown === false && awayB.place.colliders === 0, JSON.stringify(awayB.place));
  await T(B.page, () => window.__t034.home.get('family').open());
  check('Family garden: a member comes back with one press, without a link', await until(async () => (await fi(B.page)).fam?.name === 'Lin Family' && (await fi(B.page)).inside, 20000), JSON.stringify((await fi(B.page)).log.slice(-4)));

  if (restart) {
    const before = await fi(A.page);
    await restart();
    const up = await until(async () => (await T(B.page, () => window.__t034.net.status)) === 'online' && (await fi(B.page)).fam?.tree && (await T(A.page, () => window.__t034.net.status)) === 'online' && (await fi(A.page)).fam?.members.filter((m) => m.here).length === 2, 60000, 500);
    const after = await fi(A.page);
    check('Family garden: everything is there after the server restarts, and both are back in it', up && after.fam.id === before.fam.id && after.fam.tree.at === before.fam.tree.at && after.fam.lanterns.length === 1 && after.fam.role === 'owner', JSON.stringify(after.fam)?.slice(0, 200));
    const O2 = await raw(BASE, 'Raw Owner', { owner: O.owner, room: fam });
    const st = (await O2.ask('get'))?.s, ml = (await O2.ask('mem', undefined, 'mem'))?.list;
    check('Family garden: kept after a restart although everyone had left', O2.room === fam && st?.role === 'owner' && st.lanterns.length === 1 && st.flowers.length === 1 && ml?.length === 2, JSON.stringify(st)?.slice(0, 160));
    O2.close();
  }
  const O3 = await raw(BASE, 'Raw Owner', { owner: O.owner }); await O3.ask('delete', fam, 'deleted');
  check('Family: the owner can delete the whole garden, and it is gone for the members too', refused(await O3.ask('enter', fam), 'gone') && refused(await (await raw(BASE, 'Raw Member', { owner: M.owner })).ask('enter', fam), 'gone'));
  const errs = [...A.errors, ...B.errors].filter((e) => !/WebSocket/.test(e));
  check('No JavaScript errors in the family garden', errs.length === 0, errs.join(' | '));

  // ================================================================== Task 14: the temple's lamps, across rooms
  // A is in the family's room, L in a public one: one count for both
  const L = await raw(BASE, 'Raw Lamp'); const base = (await L.next((m) => m.t === 'coop' && m.s))?.s.day;
  const seen0 = await li(A.page);
  check('Lamps of the temple: the number shown is the server\'s own, zero included', !!base && seen0.today === base.n && new RegExp(`Today, ${base.n} lamp`).test(seen0.line), JSON.stringify({ base, line: seen0.line }));
  L.send({ t: 'coop', k: 'lamp' }); await until(async () => L.all.some((m) => m.rej), 5000, 100);
  L.send({ t: 's', p: [-8.5, 0.9, -29.6], y: 3, a: 'idle', v: 0 }); L.send({ t: 'coop', k: 'lamp' });
  await until(async () => (await li(A.page)).today === base.n + 1, 15000, 200);
  const seen1 = await li(A.page);
  check('Lamps of the temple: a lamp lit in another room counts here at once; one refused does not', seen1.today === base.n + 1 && seen1.bank.shown === Math.min(seen1.bank.max, base.n + 1), JSON.stringify(seen1));
  const ownRoom = await T(A.page, () => window.__t034.coop.s?.lamps); // the room's own round is separate
  check('Lamps of the temple: each room keeps its own round as before', ownRoom === 0, `room round ${ownRoom}`);
  await T(A.page, () => { const w = window.__sent = []; const s = window.__t034.net.ws.send.bind(window.__t034.net.ws); window.__t034.net.ws.send = (x) => { if (!x.includes('"t":"s"')) w.push(x); s(x); }; });
  await act(A.page, 'lamps:light');
  await until(async () => (await li(A.page)).phase === 'unlit', 10000);
  const un = await li(A.page); await snap(A.page, 'unlit');
  await tap(A.page, '#home-card [data-b=dedicate]'); await until(() => A.page.evaluate(() => !!document.querySelector('#home-card [data-b=ded-unwell]')), 10000); await tap(A.page, '#home-card [data-b=ded-unwell]');
  await until(async () => (await li(A.page)).lit, 20000, 100); const lit = await li(A.page); await snap(A.page, 'lit');
  await until(() => A.page.evaluate(() => document.querySelector('#home-card').dataset.card === 'lamp-done'), 40000, 200);
  const end = await li(A.page), sent = await T(A.page, () => window.__sent.join('\n')), done = await T(A.page, () => document.querySelector('#home-card').textContent);
  check('Lighting a lamp: unlit in front of the visitor, a dedication, lit, then placed on the bank and counted', un.lamp && !un.lit && lit.lamp && lit.lit && end.today === base.n + 2 && end.bank.shown === Math.min(end.bank.max, base.n + 2) && /someone who is unwell/.test(done), JSON.stringify({ un, end, done: done.slice(0, 100) }));
  check('Lighting a lamp: the dedication never leaves the device', /"lamp"/.test(sent) && !/unwell|ded/.test(sent), sent.slice(0, 200));
  if (restart) { await restart(); await until(async () => (await li(A.page)).today === base.n + 2, 40000, 500); check('Lamps of the temple: the day\'s number survives a restart', (await li(A.page)).today === base.n + 2, JSON.stringify(await li(A.page))); }
  for (const c of [O, X, M, V, J, oldLink, L2, O3, L]) c.close();
  await T(A.page, () => window.__t034.net.send({ t: 'fam', k: 'delete', d: window.__t034.home.get('family').info().mine?.[0]?.id ?? window.__t034.home.get('family').info().fam?.id }));
  await A.page.waitForTimeout(400);
  await A.ctx.close().catch(() => {}); await B.ctx.close().catch(() => {});
}
