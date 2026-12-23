// MP-06 end-to-end checks: private / family / quiet rooms, mute and block.
// Called from tests/e2e.mjs with its helpers, so the checks count in the one suite.
export async function roomsChecks({ visitor, check, until, T, BASE }) {
  const low = { quality: 'low' }, small = { viewport: { width: 900, height: 600 } };
  const sprites = (page, name) => T(page, (n) => { const p = [...(window.__t034?.peers?.values() ?? [])].find((p) => p.state.name === n); return p ? p.av.root.children.filter((c) => c.isSprite).length : -1; }, name);
  const peerOf = (page, name) => T(page, (n) => { const p = [...(window.__t034?.peers?.values() ?? [])].find((p) => p.state.name === n); return p ? { id: p.state.id, au: p.state.au, visible: p.av.root.visible } : null; }, name);
  // in-page clicks with a time limit: on CI the page can run below 1 fps right after a load
  const tap = (page, sel) => Promise.race([page.evaluate((s) => { const el = document.querySelector(s); if (el) el.click(); return !!el; }, sel), new Promise((res) => setTimeout(() => res(false), 30000))]);
  const greet = (page) => T(page, () => window.__t034.net.send({ t: 'act', k: 'greet', d: 1 }));

  const P = await visitor('Room Host', low, small);
  // ---- making a family room through the room picker
  await tap(P.page, '#btn-room');
  await until(() => P.page.isVisible('#modal-body [data-mk="family"]'), 15000);
  const picker = await T(P.page, () => ({ buttons: [...document.querySelectorAll('#modal-body [data-mk]')].map((b) => b.tagName + ':' + b.dataset.mk), group: document.querySelector('#modal-body [role=group]')?.getAttribute('aria-labelledby') }));
  check('Private rooms: room picker offers family, private and quiet rooms as buttons', picker.buttons.join() === 'BUTTON:family,BUTTON:private,BUTTON:quiet' && picker.group === 'private-rooms-h', JSON.stringify(picker));
  await tap(P.page, '#modal-body [data-mk="family"]');
  await until(async () => (await T(P.page, () => window.__t034.here?.kind)) === 'family', 20000, 300);
  const made = await T(P.page, () => { const a = window.__t034, h = document.querySelector('#modal-body h2'); return { here: a.here, room: a.net.room, title: h?.textContent, labelled: document.querySelector('#modal').getAttribute('aria-labelledby') === h?.id, link: document.querySelector('#room-link')?.value ?? '', hud: document.querySelector('#room-label').textContent }; });
  const code = made.room;
  check('Private rooms: creating a family room gives a 12-character server-made code', /^[A-Za-z0-9_-]{12}$/.test(code) && made.here?.cap === 12 && !made.here.quiet, JSON.stringify(made.here));
  check('Private rooms: the new room\'s link is shown in a dialog announced by its title', made.labelled && /Family room is ready/.test(made.title) && made.link.endsWith(`/?room=${code}`) && /Family room/.test(made.hud), JSON.stringify({ title: made.title, link: made.link, hud: made.hud }));
  await P.page.keyboard.press('Escape');

  // ---- a friend joins with the link
  let Q = await visitor('Room Friend', low, small, 'en', `&room=${code}`);
  let qSees = null, pSees = null;
  await until(async () => { qSees = await peerOf(Q.page, 'Room Host'); pSees = await peerOf(P.page, 'Room Friend'); return qSees && pSees; }, 90000, 500);
  check('Private rooms: a second visitor joins through the link and they see each other', (await T(Q.page, () => window.__t034.net.room)) === code && qSees && pSees, JSON.stringify({ qSees, pSees }));

  // ---- a stranger neither sees it nor gets in with a wrong code
  const R = await visitor('Room Stranger', low, small, 'en', '&room=AAAAAAAAAAAA');
  await until(async () => !!(await T(R.page, () => window.__t034?.net?.status === 'online' && window.__t034.roomError)), 150000, 500); // CI's software renderer can take minutes to start a fourth visitor
  const rv = await T(R.page, () => { const a = window.__t034; return { room: a.net.room, err: a.roomError, toast: document.querySelector('#toasts').textContent, list: a.rooms.map((r) => r.id), peers: [...a.peers.values()].map((p) => p.state.name) }; });
  check('Private rooms: a wrong code is rejected and the visitor is placed in a public room', rv.err === 'room-invalid' && /^\d+$/.test(rv.room), JSON.stringify(rv));
  check('Private rooms: not in the public room list a third visitor sees', !rv.list.includes(code) && !rv.peers.includes('Room Host') && rv.list.every((id) => /^\d+$/.test(id)), JSON.stringify(rv.list));
  await T(R.page, () => { window.__t034.roomError = ''; window.__t034.net.switchRoom('BBBBBBBBBBBB'); });
  await until(async () => !!(await T(R.page, () => window.__t034.roomError)), 15000);
  const metrics = await T(R.page, async () => (await fetch('/metrics')).text());
  check('Private rooms: switching to a made-up code is refused, and /metrics only counts private rooms', (await T(R.page, () => window.__t034.roomError)) === 'room-invalid' && /^\d+$/.test(await T(R.page, () => window.__t034.net.room)) && !metrics.includes(code) && /"privateRooms":\d/.test(metrics), metrics.slice(0, 160));
  await R.ctx.close().catch(() => {});

  // ---- mute: greetings disappear, the avatar stays
  // greet again on each try: on CI's sub-1 fps runner one bubble can come and go between two looks (CI #57)
  check('Private rooms: greetings reach the friend in the room', await until(async () => { await greet(P.page); return (await sprites(Q.page, 'Room Host')) >= 2; }, 40000, 2000), `sprites=${await sprites(Q.page, 'Room Host')}`);
  await until(async () => (await sprites(Q.page, 'Room Host')) < 2, 30000, 300); // the bubble fades after 4 s
  await tap(Q.page, '#btn-visitors');
  await until(() => Q.page.isVisible(`#modal-body [data-mute="${qSees.id}"]`), 15000);
  await tap(Q.page, `#modal-body [data-mute="${qSees.id}"]`);
  await until(async () => (await T(Q.page, () => localStorage.getItem('t034.muted') ?? '')).includes(qSees.au), 10000);
  await greet(P.page); await Q.page.waitForTimeout(1500);
  const mutedView = { sprites: await sprites(Q.page, 'Room Host'), peer: await peerOf(Q.page, 'Room Host'), pressed: await T(Q.page, (id) => document.querySelector(`#modal-body [data-mute="${id}"]`)?.getAttribute('aria-pressed'), qSees.id) };
  check('Mute: a muted visitor\'s greetings are hidden but their avatar stays', mutedView.sprites < 2 && mutedView.peer.visible && mutedView.pressed === 'true', JSON.stringify(mutedView));
  await tap(Q.page, `#modal-body [data-mute="${qSees.id}"]`); // unmute again

  // ---- block: avatar hidden, kept on this device after a reload, same key as the board's author id
  await until(() => Q.page.isVisible(`#modal-body [data-block="${qSees.id}"]`), 15000);
  await tap(Q.page, `#modal-body [data-block="${qSees.id}"]`);
  await until(async () => !(await peerOf(Q.page, 'Room Host'))?.visible, 10000);
  const blk = await T(Q.page, () => JSON.parse(localStorage.getItem('t034.blocked') ?? '[]'));
  check('Block: hides the visitor\'s avatar and is saved on this device only', !(await peerOf(Q.page, 'Room Host')).visible && blk.includes(qSees.au), JSON.stringify(blk));
  const pAuthor = await T(P.page, async () => { const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('pub:' + localStorage.getItem('t034.owner')))); return [...d].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12); });
  check('Block: the key is the visitor\'s public board author id, so their offerings are hidden too', pAuthor === qSees.au, `${pAuthor} vs ${qSees.au}`);
  // "after a reload" = a fresh page carrying this device's storage. No page.reload(): on CI's software renderer a reload can
  // freeze for over a minute while the old scene's GPU memory is still held.
  const storage = await Q.ctx.storageState();
  const qErrors = Q.errors;
  await Q.ctx.close().catch(() => {});
  Q = await visitor('Room Friend', low, { ...small, storageState: storage }, 'en', `&room=${code}`);
  Q.errors.unshift(...qErrors);
  await until(async () => !!(await T(Q.page, () => window.__t034?.net?.status === 'online' && [...(window.__t034.peers?.values() ?? [])].some((p) => p.state.name === 'Room Host'))), 90000, 500);
  const after = await peerOf(Q.page, 'Room Host');
  check('Block: still hidden after a reload', after && !after.visible && (await T(Q.page, () => window.__t034.net.room)) === code, JSON.stringify(after));
  await T(Q.page, (au) => { const l = JSON.parse(localStorage.getItem('t034.blocked') ?? '[]').filter((x) => x !== au); localStorage.setItem('t034.blocked', JSON.stringify(l)); }, qSees.au);

  // ---- quiet room: others faint, greetings not relayed
  await T(P.page, () => window.__t034.makeRoom('quiet'));
  await until(async () => (await T(P.page, () => window.__t034.here?.kind)) === 'quiet', 20000, 300);
  const quietCode = await T(P.page, () => window.__t034.net.room);
  await P.page.keyboard.press('Escape');
  await T(Q.page, (c) => { window.__acts = []; window.__t034.net.on((m) => { if (m.t === 'act') window.__acts.push(m.k); }); window.__t034.net.switchRoom(c); }, quietCode);
  await until(async () => !!(await peerOf(Q.page, 'Room Host')) && (await T(Q.page, () => window.__t034.here?.quiet)), 30000, 500);
  await greet(P.page); await T(P.page, () => window.__t034.net.send({ t: 'act', k: 'woodfish' })); await Q.page.waitForTimeout(1500);
  const quiet = await T(Q.page, () => {
    const p = [...window.__t034.peers.values()].find((p) => p.state.name === 'Room Host');
    let faint = 0, solid = 0; p.av.root.traverse((o) => { if (o.isMesh) { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m.opacity < 0.5) faint++; else solid++; } });
    return { here: window.__t034.here, acts: window.__acts, faint, solid, sprites: p.av.root.children.filter((c) => c.isSprite).length, toast: document.querySelector('#toasts').textContent };
  });
  check('Quiet room: others are shown faintly and their greetings and sounds are not relayed', quiet.here.quiet && quiet.faint > 5 && quiet.solid === 0 && quiet.acts.length === 0 && quiet.sprites < 2, JSON.stringify({ ...quiet, toast: quiet.toast.slice(0, 80) }));

  // ---- room creation is rate-limited (3 per connection)
  await T(P.page, () => window.__t034.makeRoom('private'));
  await until(async () => (await T(P.page, () => window.__t034.here?.kind)) === 'private', 20000, 300);
  await P.page.keyboard.press('Escape');
  await T(P.page, () => window.__t034.makeRoom('private'));
  await until(async () => !!(await T(P.page, () => window.__t034.roomError)), 15000);
  check('Private rooms: room creation is rate-limited', (await T(P.page, () => window.__t034.roomError)) === 'room-rate' && (await T(P.page, () => window.__t034.here.kind)) === 'private', await T(P.page, () => window.__t034.roomError));
  check('No JavaScript errors in the private-room visitors', [...P.errors, ...Q.errors, ...R.errors].length === 0, [...P.errors, ...Q.errors, ...R.errors].join(' | '));
  await P.ctx.close().catch(() => {});
  await Q.ctx.close().catch(() => {});
}
