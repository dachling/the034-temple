import { FAMILY_AT, FAMILY_FLOWERS, FAMILY_PLACES, FamilyGarden, LANTERN_COLORS, flowerSpot, famAt, famYaw, gatherSeat, inFamilyGarden, photoSpot, treeScale } from '../../engine/familygarden';
import { lang, t } from '../../engine/i18n';
import type { FamInvite, FamMemory, FamMsg, FamState, ServerMsg } from '../../engine/net';
import { publicOrigin, share } from '../../platform';
import type { Feature, HomeButton, HomeHost } from './host';

// Task 10 · the family sanctuary: a private garden that stays, for a family that may live far apart. The server
// (server/family.ts) keeps it and checks every permission; this file only shows what the server sends and asks for
// changes. The garden itself is drawn by src/engine/familygarden.ts.

type Mine = Extract<FamMsg, { ev: 'mine' }>['list'];
type What = 'sit' | 'meditate' | 'photo';
const SPOTS = 12;

export function family(h: HomeHost): Feature {
  const e = h.esc, S: { fam: FamState | null; mem: FamMemory[]; mine: Mine | null } = { fam: null, mem: [], mine: null };
  let place: FamilyGarden | null = null, ready = false, asked = false, arriving = false, inside = false, panel = '', invited: FamInvite | null = null, minutes = 5, arm = '';
  const log: string[] = [];
  const garden = () => (place ??= new FamilyGarden(h.world, h.world.season, () => h.controls.regrid()));
  const say = (k: string, d?: unknown) => h.net.send({ t: 'fam', k, ...(d === undefined ? {} : { d }) });
  const online = () => { if (h.net.status === 'online') return true; h.toast(t('fam.offline')); return false; };
  const member = () => !!S.fam && S.fam.role !== 'visitor', boss = () => S.fam?.role === 'owner';
  const day = (n: number) => new Intl.DateTimeFormat(lang(), { dateStyle: 'medium' }).format(n);
  const link = (code: string) => `${publicOrigin()}/?room=${encodeURIComponent(code)}`;
  const box = () => h.$('modal-body');
  const on = (sel: string, fn: (el: HTMLButtonElement) => void) => box().querySelectorAll<HTMLButtonElement>(sel).forEach((b) => (b.onclick = () => fn(b)));
  const val = (id: string) => box().querySelector<HTMLInputElement>('#' + id)?.value.trim() ?? '';
  /** open one of this feature's panels, remembering which, so that news from the server can redraw it */
  const show = (id: string, html: string) => { h.modal(`<div class="fam" data-fam="${id}">${html}</div>`); panel = id; };
  const open = (id: string) => panel === id && !!document.querySelector(`#modal:not([hidden]) [data-fam="${id}"]`);
  /** a second press on the same button is the confirmation */
  const sure = (b: HTMLButtonElement, key: string, ask: string, fn: () => void) => { if (arm === key) { arm = ''; fn(); return; } arm = key; b.textContent = ask; setTimeout(() => { if (arm === key) arm = ''; }, 6000); };
  const small = () => `<details class="small"><summary>${e(t('fam.storedTitle'))}</summary><p class="muted small">${e(t('fam.stored'))}</p><p class="muted small">${e(t('fam.storedDelete'))}</p><p class="small"><a href="/privacy.html" target="_blank" rel="noopener">${e(t('fam.privacy'))}</a></p></details>`;

  // ------------------------------------------------------------------ coming in
  const start = () => {
    if (!online()) return;
    if (S.fam) { home(); return; }
    asked = true; say('mine');
  };
  const makeForm = () => {
    show('make', `<h2>👪 ${e(t('fam.title'))}</h2><p>${e(t('fam.intro'))}</p>
      <label class="small" for="fam-name">${e(t('fam.nameLabel'))}</label><input id="fam-name" maxlength="30" autocomplete="off" placeholder="${e(t('fam.namePh'))}">
      <label class="small" for="fam-who">${e(t('fam.whoLabel'))}</label><input id="fam-who" maxlength="24" autocomplete="off" value="${e(h.name())}">
      ${h.here()?.kind === 'family' && !h.here()?.fam ? `<p class="muted small">${e(t('fam.fromRoom'))}</p>` : ''}
      <p><button class="primary" id="fam-make">${e(t('fam.make'))}</button></p><p class="muted small">${e(t('fam.haveInvite'))}</p>${small()}`);
    on('#fam-make', () => { const name = val('fam-name'), who = val('fam-who'); if (!name || !who) { h.toast(t('fam.err.empty')); return; } if (online()) say('make', { name, who }); });
  };
  const choose = () => {
    const l = S.mine ?? [];
    if (!l.length) { makeForm(); return; }
    show('mine', `<h2>👪 ${e(t('fam.title'))}</h2><div class="list">${l.map((f) => `<div class="card"><strong>${e(f.name)}</strong> <span class="muted small">${e(t('fam.role.' + f.role))} · ${e(t('fam.members', { n: f.n }))}</span>
      <p>${f.role === 'gone' ? `<span class="small">${e(t('fam.goneNote'))}</span> <button class="ghost" data-forget="${e(f.id)}">${e(t('fam.forget'))}</button>` : `<button class="primary" data-go="${e(f.id)}">${e(t('fam.go'))}</button>`}</p></div>`).join('')}</div>
      <p><button class="ghost" id="fam-new">${e(t('fam.another'))}</button></p>${small()}`);
    on('[data-go]', (b) => { if (online()) say('enter', b.dataset.go); });
    on('[data-forget]', (b) => sure(b, 'forget', t('fam.sure'), () => say('leave', b.dataset.forget)));
    on('#fam-new', makeForm);
  };
  /** the family's name and the conditions, before anything is joined */
  const invitation = () => {
    const i = invited; if (!i) return;
    const list = i.role === 'member' ? ['see', 'keep', 'owner', 'yours', 'device'] : ['look', 'noKeep', 'noMem'];
    show('invited', `<h2>👪 ${e(i.name)}</h2><p>${e(t(i.role === 'member' ? 'fam.invitedMember' : 'fam.invitedVisitor', { owner: i.owner, name: i.name }))} <span class="muted small">${e(t('fam.members', { n: i.n }))}</span></p>
      <h3>${e(t('fam.conditions'))}</h3><ul class="small" id="fam-conditions">${list.map((k) => `<li>${e(t('fam.cond.' + k))}</li>`).join('')}</ul>
      ${i.role === 'member' ? `<label class="small" for="fam-who">${e(t('fam.whoLabel'))}</label><input id="fam-who" maxlength="24" autocomplete="off" value="${e(h.name())}"><p><button class="primary" id="fam-join">${e(t('fam.join'))}</button> <button class="ghost" id="fam-look">${e(t('fam.lookOnly'))}</button>`
        : `<p><button class="primary" id="fam-look">${e(t('fam.look'))}</button>`} <button class="ghost" id="fam-no">${e(t('home.notNow'))}</button></p>${i.role === 'member' ? small() : ''}`);
    on('#fam-join', () => { const name = val('fam-who'); if (!name) { h.toast(t('fam.err.empty')); return; } if (online()) say('accept', { code: i.code, as: 'member', name }); });
    on('#fam-look', () => { if (online()) say('accept', { code: i.code, as: 'visitor' }); });
    on('#fam-no', () => { invited = null; h.closeModal(); });
  };

  /** stand at the garden's gate, looking in */
  const go = (p: keyof typeof FAMILY_PLACES = 'gate') => { const g = FAMILY_PLACES[p]; h.closeModal(); h.goTo(g.at[0], g.at[1], g.yaw, { yaw: g.yaw + Math.PI, pitch: 0.16, dist: 6 }); };

  // ------------------------------------------------------------------ the family's own panel
  const home = () => {
    const f = S.fam; if (!f) return;
    show('home', `<h2>👪 ${e(f.name)}</h2><p class="muted small">${e(t('fam.role.' + f.role))} · ${e(t('fam.since', { date: day(f.at) }))}</p>
      <div class="row gap wrap"><button class="primary" id="fam-go">${e(t('fam.go'))}</button>${boss() ? `<button class="ghost" id="fam-invite">💌 ${e(t('fam.invite'))}</button>` : ''}${member() ? `<button class="ghost" id="fam-mem">📖 ${e(t('fam.memory'))}</button>` : ''}</div>
      ${member() ? `<h3>${e(t('fam.membersTitle'))}</h3><div class="list">${f.members.map((m) => `<div class="card"><strong>${e(m.name)}</strong> <span class="muted small">${m.owner ? e(t('fam.role.owner')) + ' ' : ''}${m.here ? '· ' + e(t('fam.here')) : ''}</span>${boss() && !m.owner ? ` <button class="ghost small" data-rm="${e(m.id)}">${e(t('fam.remove'))}</button>` : ''}</div>`).join('')}</div>` : `<p>${e(t('fam.visitorNote'))}</p>`}
      ${boss() ? `<label class="small" for="fam-name">${e(t('fam.nameLabel'))}</label><div class="row gap"><input id="fam-name" maxlength="30" value="${e(f.name)}"><button class="ghost" id="fam-rename">${e(t('fam.rename'))}</button></div>` : ''}
      ${small()}<p><button class="ghost" id="fam-out">${e(t('rooms.leave'))}</button> ${boss() ? `<button class="ghost danger" id="fam-delete">${e(t('fam.delete'))}</button>` : member() ? `<button class="ghost danger" id="fam-leave">${e(t('fam.leave'))}</button>` : ''}</p>
      ${member() ? `<p class="muted small">${e(t(boss() ? 'fam.deleteNote' : 'fam.leaveNote'))}</p>` : ''}`);
    on('#fam-go', () => go()); on('#fam-invite', invite); on('#fam-mem', memory);
    on('[data-rm]', (b) => sure(b, 'rm' + b.dataset.rm, t('fam.sure'), () => say('remove', b.dataset.rm)));
    on('#fam-rename', () => { const n = val('fam-name'); if (n) say('name', n); });
    on('#fam-out', () => { h.closeModal(); h.net.switchRoom('1'); });
    on('#fam-delete', (b) => sure(b, 'delete', t('fam.sureDelete'), () => say('delete', f.id)));
    on('#fam-leave', (b) => sure(b, 'leave', t('fam.sure'), () => say('leave', f.id)));
  };

  // ------------------------------------------------------------------ [Invite]
  const invite = () => {
    const f = S.fam; if (!f) return; if (!boss()) { h.toast(t('fam.err.no')); return; }
    const one = (r: 'member' | 'visitor') => {
      const i = f.invites?.[r];
      return `<h3>${e(t('fam.inv.' + r))}</h3><p class="muted small">${e(t('fam.inv.' + r + 'Note'))}</p>${i ? `<input type="text" readonly id="fam-link-${r}" aria-label="${e(t('fam.inv.' + r))}" value="${e(link(i.code))}"><p class="muted small">${e(t('fam.inv.until', { date: day(i.until) }))}</p>
        <div class="row gap wrap"><button class="primary" data-copy="${r}">🔗 ${e(t('fam.inv.copy'))}</button><button class="ghost" data-renew="${r}">${e(t('fam.inv.renew'))}</button><button class="ghost danger" data-revoke="${r}">${e(t('fam.inv.revoke'))}</button></div>` : `<button class="ghost" data-make="${r}">${e(t('fam.inv.make'))}</button>`}`;
    };
    show('invite', `<h2>💌 ${e(t('fam.invite'))}</h2>${one('member')}${one('visitor')}<p class="muted small">${e(t('fam.inv.note'))}</p>`);
    on('[data-make]', (b) => { if (online()) say('invite', { role: b.dataset.make }); });
    on('[data-renew]', (b) => sure(b, 'renew' + b.dataset.renew, t('fam.inv.sureRenew'), () => say('invite', { role: b.dataset.renew, renew: true })));
    on('[data-revoke]', (b) => sure(b, 'revoke' + b.dataset.revoke, t('fam.sure'), () => say('revoke', b.dataset.revoke)));
    on('[data-copy]', async (b) => {
      const url = link(S.fam!.invites![b.dataset.copy as 'member']!.code), text = t('fam.inv.text', { name: S.fam!.name });
      try { if (!(matchMedia('(pointer: coarse)').matches && await share({ title: S.fam!.name, text, url }))) { await navigator.clipboard.writeText(url); h.toast(t('invite.copied')); } }
      catch { box().querySelector<HTMLInputElement>('#fam-link-' + b.dataset.copy)?.select(); }
    });
  };

  // ------------------------------------------------------------------ [Plant]
  /** kneel at the place first, then ask the server; what it answers is what appears */
  const kneel = (at: [number, number], yaw: number, title: string, then: () => void) => {
    if (!online()) return;
    h.closeModal(); h.goTo(at[0], at[1], yaw, { yaw: yaw + Math.PI - 0.3, pitch: 0.2, dist: 4.4 });
    h.runner.start({ id: 'family', title, pose: 'kneel', duration: 2.4, onEnd: (done) => { if (done) { h.sound.bead(); then(); } } });
  };
  const plant = () => {
    const f = S.fam; if (!f || !member()) return;
    h.closeCard('fam-first');
    const free = Array.from({ length: SPOTS }, (_, i) => i).filter((i) => !f.flowers.some((x) => x.spot === i));
    show('plant', `<h2>🌱 ${e(t('fam.plant'))}</h2><h3>${e(t('fam.tree'))}</h3>${f.tree ? `<p>${e(t('fam.treeBy', { name: f.tree.by || t('fam.someone'), date: day(f.tree.at) }))} ${e(t('fam.treeGrows'))}</p>` : `<p>${e(t('fam.treeNone'))}</p><button class="primary" id="fam-tree">🌳 ${e(t('fam.treePlant'))}</button>`}
      <h3>${e(t('fam.lanterns'))}</h3><label class="small" for="fam-lname">${e(t('fam.lanternName'))}</label><input id="fam-lname" maxlength="24" autocomplete="off" value="${e(f.members.find((m) => m.id === f.you)?.name ?? '')}">
      <div class="row gap wrap fam-colors" role="group" aria-label="${e(t('fam.lanternColor'))}">${LANTERN_COLORS.map((c, i) => `<button class="fam-dot" data-c="${i}" aria-pressed="${i === 0}" aria-label="${e(t('fam.lanternColor'))} ${i + 1}" style="background:#${c.toString(16).padStart(6, '0')}"></button>`).join('')}<button class="primary" id="fam-lantern">🏮 ${e(t('fam.lanternLight'))}</button></div>
      <div class="list">${f.lanterns.map((l) => `<div class="card">🏮 <strong>${e(l.name)}</strong> <span class="muted small">${e(t('fam.litBy', { name: l.by || t('fam.someone'), date: day(l.at) }))}</span>${l.mine || boss() ? ` <button class="ghost small" data-unl="${e(l.id)}">${e(t('fam.takeDown'))}</button>` : ''}</div>`).join('')}</div>
      <h3>${e(t('fam.flowers'))}</h3><p class="muted small">${e(t('fam.flowersNote', { n: free.length }))}</p><div class="row gap wrap">${free.length ? FAMILY_FLOWERS.map((k) => `<button class="ghost" data-fl="${k}">${e(t('garden.kind.' + k))}</button>`).join('') : ''}</div>
      <div class="list">${f.flowers.map((x) => `<div class="card">${e(t('garden.kind.' + x.kind))} <span class="muted small">${e(x.by ? t('fam.plantedBy', { name: x.by, date: day(x.at) }) : day(x.at))}</span>${x.mine || boss() ? ` <button class="ghost small" data-unf="${e(x.id)}">${e(t('fam.takeUp'))}</button>` : ''}</div>`).join('')}</div>`);
    let color = 0;
    on('[data-c]', (b) => { color = Number(b.dataset.c); box().querySelectorAll('[data-c]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); });
    on('#fam-tree', () => kneel(FAMILY_PLACES.tree.at, FAMILY_PLACES.tree.yaw, t('fam.treePlant'), () => { say('tree'); h.did('garden', 'familyTree'); }));
    on('#fam-lantern', () => { const name = val('fam-lname'); if (!name) { h.toast(t('fam.err.empty')); return; } kneel(FAMILY_PLACES.lane.at, FAMILY_PLACES.lane.yaw, t('fam.lanternLight'), () => { say('lantern', { name, color }); h.did('garden', 'familyLantern'); }); });
    on('[data-fl]', (b) => { const spot = free[0], [, z] = flowerSpot(spot); kneel(famAt(2.8, z), famYaw(1, 0), t('fam.flowers'), () => { say('flower', { spot, kind: b.dataset.fl }); h.did('garden', 'familyFlower'); }); });
    on('[data-unl]', (b) => sure(b, 'unl' + b.dataset.unl, t('fam.sure'), () => say('unlantern', b.dataset.unl)));
    on('[data-unf]', (b) => sure(b, 'unf' + b.dataset.unf, t('fam.sure'), () => say('unflower', b.dataset.unf)));
  };

  // ------------------------------------------------------------------ [Memory]
  const memory = () => { if (!S.fam || !member() || !online()) return; say('mem'); drawMemory(); };
  const drawMemory = () => {
    const keep = open('memory') ? { text: val('fam-text'), only: !!box().querySelector<HTMLInputElement>('#fam-only')?.checked } : { text: '', only: false };
    show('memory', `<h2>📖 ${e(t('fam.memory'))}</h2><textarea id="fam-text" maxlength="300" aria-label="${e(t('fam.memPh'))}" placeholder="${e(t('fam.memPh'))}">${e(keep.text)}</textarea>
      <p><label class="small"><input type="checkbox" id="fam-only" ${keep.only ? 'checked' : ''}> ${e(t('fam.memOnly'))}</label></p><p><button class="primary" id="fam-add">${e(t('fam.memAdd'))}</button></p>
      <div class="list" id="fam-list">${S.mem.map((m) => `<div class="card" data-m="${e(m.id)}"><p>${e(m.text)}</p><div class="meta"><span>${m.private ? '🔒 ' + e(t('fam.memPrivate')) + ' · ' : ''}${e(m.by)} · ${e(day(m.at))}${m.hidden ? ' · ' + e(t('fam.memHidden')) : ''}${m.reported && boss() && !m.hidden ? ' · ⚑ ' + e(t('fam.memReported')) : ''}</span><span>
        ${boss() && !m.private && m.reported && !m.hidden ? `<button data-hide="${e(m.id)}">${e(t('fam.memHide'))}</button>` : ''}${boss() && m.hidden ? `<button data-unhide="${e(m.id)}">${e(t('fam.memShow'))}</button>` : ''}
        ${m.mine ? `<button data-del="${e(m.id)}">${e(t('fam.memDelete'))}</button>` : !m.hidden && !m.reported ? `<button data-rep="${e(m.id)}">${e(t('fam.memReport'))}</button>` : ''}</span></div></div>`).join('') || `<p class="muted">${e(t('fam.memNone'))}</p>`}</div>
      <p class="muted small">${e(t('fam.memNote'))}</p>`);
    on('#fam-add', () => { const text = val('fam-text'); if (!text) { h.toast(t('fam.err.empty')); return; } if (!online()) return; say('addmem', { text, private: !!box().querySelector<HTMLInputElement>('#fam-only')?.checked }); });
    on('[data-del]', (b) => sure(b, 'del' + b.dataset.del, t('fam.sure'), () => say('delmem', b.dataset.del)));
    on('[data-rep]', (b) => sure(b, 'rep' + b.dataset.rep, t('fam.sure'), () => say('report', b.dataset.rep)));
    on('[data-hide]', (b) => say('hide', { id: b.dataset.hide })); on('[data-unhide]', (b) => say('hide', { id: b.dataset.unhide, on: false }));
  };

  // ------------------------------------------------------------------ [Gather]
  const gather = () => {
    if (!S.fam || !member()) return;
    show('gather', `<h2>🏯 ${e(t('fam.gather'))}</h2><p>${e(t('fam.gatherText'))}</p><div class="list"><button class="ghost" data-g="sit">🪑 ${e(t('fam.gather.sit'))}</button>
      <div class="card">🧘 ${e(t('fam.gather.meditate'))}<div class="row gap wrap">${[3, 5, 10, 20].map((n) => `<button class="ghost" data-min="${n}">${e(t('fam.minutes', { n }))}</button>`).join('')}</div></div>
      <button class="ghost" data-g="photo">📷 ${e(t('fam.gather.photo'))}</button></div>`);
    on('[data-g]', (b) => { if (online()) { h.closeModal(); say('gather', b.dataset.g); } });
    on('[data-min]', (b) => { if (online()) { minutes = Number(b.dataset.min); h.closeModal(); say('gather', 'meditate'); } });
  };
  /** everyone works out the same order from the same list, so nobody is given another's seat */
  const order = (lead?: string) => { const ids = [h.net.id, ...h.peers().map((p) => p.id)].sort(); if (lead && ids.includes(lead)) { ids.splice(ids.indexOf(lead), 1); ids.unshift(lead); } return { i: ids.indexOf(h.net.id), n: ids.length }; };
  const come = (what: What, lead: string) => {
    const mine = lead === h.net.id; h.closeModal(); h.closeCard('fam-first'); h.closeCard('fam-photo'); log.push('come:' + what);
    if (what === 'photo') {
      const { i, n } = order(lead), p = photoSpot(i, n), wide = Math.tan((h.camera.fov * Math.PI) / 360) * h.camera.aspect;
      h.goTo(p.at[0], p.at[1], p.yaw, { yaw: p.yaw, pitch: 0.12, dist: Math.min(12, Math.max(5.5, (p.half + 0.4) / wide)) });
      if (mine) h.card({ now: true, id: 'fam-photo', icon: '📷', title: t('fam.photoReady'), text: t('fam.photoText'), buttons: [{ id: 'take', label: t('fam.photoTake'), primary: true, run: () => setTimeout(take, 60) }, { id: 'no', label: t('home.notNow') }] });
      return;
    }
    const { i, n } = order(), s = gatherSeat(i, n); h.goTo(s.at[0], s.at[1], s.yaw, { yaw: s.yaw + Math.PI, pitch: 0.2, dist: 3.6 });
    if (what === 'sit') { h.runner.start({ id: 'sit', title: t('fam.gather.sit'), pose: 'sit', status: () => t('fam.sitting') }); return; }
    if (mine) h.net.send({ t: 'act', k: 'session', d: { kind: 'meditate', duration: minutes * 60 } });
    setTimeout(() => h.joinSession(20000), mine ? 500 : 50);
  };
  /** the temple's camera when it is there; otherwise one plain picture, made and kept on this device */
  const take = () => {
    log.push('photo');
    if (h.feature('photo')) { h.photo('family'); return; }
    h.renderer.render(h.world.scene, h.camera); const url = h.renderer.domElement.toDataURL('image/jpeg', 0.9);
    show('photo', `<h2>📷 ${e(S.fam?.name ?? '')}</h2><img class="fam-photo" src="${url}" alt="${e(t('fam.gather.photo'))}"><p><a class="primary fam-save" download="family.jpg" href="${url}">${e(t('fam.photoSave'))}</a></p><p class="muted small">${e(t('fam.photoNote'))}</p>`);
  };

  // ------------------------------------------------------------------ news from the server
  const leaveGarden = () => { for (const c of ['fam-first', 'fam-photo', 'fam-gather']) h.closeCard(c); S.fam = null; S.mem = []; place?.show(null); inside = false; h.refresh(); };
  const news = (m: FamMsg) => {
    log.push(m.ev + (m.ev === 'err' ? ':' + m.k + ':' + m.msg : ''));
    switch (m.ev) {
      case 'state': {
        const first = S.fam?.id !== m.s.id; S.fam = m.s; garden().show(m.s);
        if (first) { invited = null; if (ready) arriveNow(); else arriving = true; }
        if (m.did && m.by === h.net.id && ['tree', 'flower', 'lantern'].includes(m.did)) h.toast(t('fam.did.' + m.did));
        if (m.mem && open('memory')) say('mem');
        if (m.invite && open('invite')) invite(); else if (open('home')) { if (!(document.activeElement instanceof HTMLInputElement)) home(); } else if (open('plant') && !(document.activeElement instanceof HTMLInputElement)) plant();
        if (first) h.refresh();
        return;
      }
      case 'mine': S.mine = m.list; if (asked) { asked = false; if (m.list.length === 1 && m.list[0].role !== 'gone') say('enter', m.list[0].id); else choose(); } else if (open('mine')) choose(); return;
      case 'mem': { const typed = open('memory') ? val('fam-text') : ''; const added = m.list.length > S.mem.length && m.list[0]?.mine && m.list[0].text === typed; S.mem = m.list; if (open('memory')) { if (added) box().querySelector<HTMLTextAreaElement>('#fam-text')!.value = ''; drawMemory(); } return; }
      case 'invited': invited = m.i; if (h.here()) h.net.room = h.here()!.id; if (ready) invitation(); return;
      case 'made': h.toast(t('fam.made'), 6000); return;
      case 'gather': {
        if (m.by === h.net.id) { come(m.what, m.by); return; }
        h.card({ now: true, id: 'fam-gather', icon: '🏯', title: t('fam.calls', { name: m.name }), text: t('fam.gather.' + m.what), buttons: [{ id: 'come', label: t('fam.come'), primary: true, run: () => come(m.what, m.by) }, { id: 'no', label: t('home.notNow') }] });
        return;
      }
      case 'deleted': case 'left': case 'removed': leaveGarden(); h.closeModal(); h.toast(t('fam.' + m.ev, { name: m.name }), 7000); return;
      case 'err': if (m.k === 'accept' && m.msg === 'invite') { invited = null; h.closeModal(); } h.toast(t('fam.err.' + m.msg), 6000); return;
    }
  };
  const arriveNow = () => {
    arriving = false; const f = S.fam!; go();
    h.toast(t(f.role === 'visitor' ? 'fam.helloVisitor' : 'fam.hello', { name: f.name }), 6000);
    if (boss() && !f.tree && !f.lanterns.length) h.card({ id: 'fam-first', icon: '👪', title: t('fam.first'), text: t('fam.firstText'), buttons: [{ id: 'plant', label: t('fam.plant'), primary: true, run: plant }, { id: 'invite', label: t('fam.invite'), run: invite }] });
  };

  return {
    id: 'family', open: start,
    more: () => [['open', '👪', S.fam ? S.fam.name : t('fam.title')]],
    actions: (): HomeButton[] => {
      if (!S.fam) return [];
      if (!inside) return [['go', '👪', t('fam.garden')]];
      const l: HomeButton[] = [];
      if (boss()) l.push(['invite', '💌', t('fam.invite')]);
      if (member()) l.push(['plant', '🌱', t('fam.plant')], ['memory', '📖', t('fam.memory')], ['gather', '🏯', t('fam.gather')]);
      return [...l, ['home', '👪', t('fam.garden')]];
    },
    act: (k) => { ({ open: start, go: () => go(), invite, plant, memory, gather, home } as Record<string, () => void>)[k]?.(); },
    net: (m: ServerMsg) => {
      if (m.t === 'fam') { news(m); return; }
      // any other room, or a reconnect that ended elsewhere: the garden is not there
      if (m.t === 'welcome' && !m.here?.fam && S.fam) leaveGarden();
    },
    frame: (now) => {
      if (!S.fam) return;
      place?.frameTick(h.camera.position, now);
      const p = h.controls.pos, i = inFamilyGarden(p.x, p.z, inside ? 4 : 2); if (i !== inside) { inside = i; if (!i) for (const c of ['fam-first', 'fam-photo', 'fam-gather']) h.closeCard(c); h.refresh(); }
    },
    entered: () => { ready = true; if (arriving && S.fam) setTimeout(arriveNow, 300); else if (invited) setTimeout(invitation, 400); },
    info: () => ({ fam: S.fam, mem: S.mem, mine: S.mine, invited, inside, panel, log: [...log], place: place?.info() ?? null, at: FAMILY_AT, scale: S.fam?.tree ? treeScale(S.fam.tree.at) : 0 }),
  };
}
