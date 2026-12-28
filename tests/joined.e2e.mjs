// The features of the spiritual home working with each other, not with stand-ins.
export async function joinedChecks({ visitor, check, until, T }) {
  const V = await visitor('Joined Up', { quality: 'low' }, { viewport: { width: 900, height: 640 } }, 'en', '', { 't034.companion': JSON.stringify({ cid: 'dog3', name: 'Lucky', free: true, days: [] }) });
  const p = V.page;
  // a lamp lit in the 2D temple joins the same count as the 3D one, at once and in every room
  const lamp = await T(p, async () => {
    const get = async () => (await (await fetch('/api/lamps?temple=the034')).json()).today, before = await get();
    const r = await fetch('/api/lamps', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"temple":"the034"}' }), up = (await r.json()).today;
    const bad = (await fetch('/api/lamps', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"temple":"nowhere"}' })).status, plain = (await fetch('/api/lamps', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{"temple":"the034"}' })).status;
    let slow = 0; for (let i = 0; i < 7; i++) slow = (await fetch('/api/lamps', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"temple":"the034"}' })).status;
    return { before, up, after: await get(), bad, plain, slow };
  });
  check('Together: a 2D lamp joins the shared count, which refuses floods and other senders', lamp.up === lamp.before + 1 && lamp.bad === 400 && lamp.plain === 415 && lamp.slow === 429 && lamp.after <= lamp.before + 6, JSON.stringify(lamp));
  try {
    // a message is shown for four seconds and the companion may take longer to arrive on a slow machine: note each one as it appears
    await T(p, () => { window.__said = []; new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => window.__said.push(n.textContent)))).observe(document.querySelector('#toasts'), { childList: true }); });
    await T(p, () => { const a = window.__t034; for (let i = 0; i < 9; i++) a.home.host.closeCard(); a.home.get('garden').go(); });
    await until(() => T(p, () => window.__t034.home.get('companion').info().garden === true), 20000);
    const met = await until(() => T(p, () => { const a = window.__t034, w = a.pals.info().find((x) => x.owner === 'me'); return !!w?.visible; }), 20000);
    const g = await T(p, () => ({ inGarden: window.__t034.home.get('companion').info().garden, rest: window.__t034.home.get('garden').restSpot(), photo: window.__t034.home.get('garden').actions(null)?.some?.((b) => b[0] === 'photo') ?? false, said: window.__said.join(' | ') }));
    check('Together: the companion comes into the real garden, which has a resting place and a photo button', !!met && g.inGarden && Number.isFinite(g.rest.x) && g.photo && /Lucky/.test(g.said), JSON.stringify(g));
    await T(p, () => window.__t034.home.act('home:garden:photo'));
    const cat = await until(() => T(p, () => window.__t034.home.get('photo').info().on), 10000).then(() => T(p, () => window.__t034.home.get('photo').info()));
    check('Together: the garden photo button opens the camera, filed under My garden', cat?.on === true && /garden|first/.test(cat.cat), JSON.stringify(cat));
  } finally { await V.ctx?.close?.(); }
}
