// The features of the spiritual home working with each other, not with stand-ins.
export async function joinedChecks({ visitor, check, until, T }) {
  const V = await visitor('Joined Up', { quality: 'low' }, { viewport: { width: 900, height: 640 } }, 'en', '', { 't034.companion': JSON.stringify({ cid: 'dog3', name: 'Lucky', free: true, days: [] }) });
  const p = V.page;
  try {
    await T(p, () => { const a = window.__t034; for (let i = 0; i < 9; i++) a.home.host.closeCard(); a.home.get('garden').go(); });
    await until(() => T(p, () => window.__t034.home.get('companion').info().garden === true), 20000);
    const met = await until(() => T(p, () => { const a = window.__t034, w = a.pals.info().find((x) => x.owner === 'me'); return !!w?.visible; }), 20000);
    const g = await T(p, () => ({ inGarden: window.__t034.home.get('companion').info().garden, rest: window.__t034.home.get('garden').restSpot(), photo: window.__t034.home.get('garden').actions(null)?.some?.((b) => b[0] === 'photo') ?? false, said: document.querySelector('#toasts').textContent }));
    check('Together: the companion comes into the real garden, which has a resting place and a photo button', !!met && g.inGarden && Number.isFinite(g.rest.x) && g.photo && /Lucky/.test(g.said), JSON.stringify(g));
    await T(p, () => window.__t034.home.act('home:garden:photo'));
    const cat = await until(() => T(p, () => window.__t034.home.get('photo').info().on), 10000).then(() => T(p, () => window.__t034.home.get('photo').info()));
    check('Together: the garden photo button opens the camera, filed under My garden', cat?.on === true && /garden|first/.test(cat.cat), JSON.stringify(cat));
  } finally { await V.ctx?.close?.(); }
}
