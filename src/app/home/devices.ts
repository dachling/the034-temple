import { lang, t } from '../../engine/i18n';
import { bringBack, deleteCopy, find, forgetMe, here, join, kept, makeCode, onSync, recoveryKey, syncNow, syncStatus, syncedAt, turnOff, turnOn, type Found } from '../../sync/sync';
import type { Feature, HomeHost } from './host';

// One visitor on several devices: the panel that explains it, asks first, and shows honestly what is saved where.
// The restore form is also used on the arrival screen, before the temple itself is running.

type Esc = (s: string) => string;
const time = (n: number) => new Intl.DateTimeFormat(lang(), { dateStyle: 'medium', timeStyle: 'short' }).format(n);
const things = (e: Esc, x: { garden: boolean; companion: boolean; seals: number; favourites: number }) => {
  const l = [x.garden && `🪴 ${t('dev.garden')}`, x.companion && `🐾 ${t('dev.companion')}`, x.seals && `📕 ${t('dev.seals', { n: x.seals })}`, x.favourites && `💬 ${t('dev.favs', { n: x.favourites })}`].filter(Boolean) as string[];
  return `<ul class="dev-list">${(l.length ? l : [t('dev.nothing')]).map((s) => `<li>${e(s)}</li>`).join('')}</ul>`;
};

/** ask for a code or key, show what it leads to, and only then bring it here */
export function drawRestore(root: HTMLElement, e: Esc, back: () => void, done: () => void) {
  root.innerHTML = `<div class="peace dev"><h2>${e(t('dev.restore'))}</h2><p>${e(t('dev.restoreHow'))}</p>
    <label for="dev-code">${e(t('dev.code'))}</label><input id="dev-code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="60">
    <p class="small" id="dev-bad" role="alert"></p><div id="dev-found" aria-live="polite"></div>
    <div class="row gap wrap"><button class="primary" id="dev-find">${e(t('dev.find'))}</button><button class="ghost" id="dev-back">${e(t('home.back'))}</button></div></div>`;
  const $ = <T extends HTMLElement>(id: string) => root.querySelector<T>('#' + id)!, input = $<HTMLInputElement>('dev-code'), go = $<HTMLButtonElement>('dev-find');
  let found: Found | null = null;
  const say = (s: string) => { $('dev-bad').textContent = s; };
  $('dev-back').onclick = back; input.focus({ preventScroll: true });
  input.oninput = () => { if (found) { found = null; $('dev-found').innerHTML = ''; go.textContent = t('dev.find'); } };
  input.onkeydown = (k) => { if (k.key === 'Enter') go.click(); };
  go.onclick = async () => {
    say(''); go.disabled = true;
    try {
      if (!found) {
        found = await find(input.value); if (!found) { say(t('dev.bad')); return; }
        $('dev-found').innerHTML = `<p><strong>${e(t('dev.foundThere'))}</strong> ${e(found.name)}</p>${things(e, found)}<p class="small muted">${e(t('dev.joinNote'))}</p>`; go.textContent = t('dev.bring');
      } else { await join(found); done(); }
    } catch { say(t('dev.net')); } finally { go.disabled = false; }
  };
}

export function devices(h: HomeHost): Feature {
  const e = h.esc; let arm = '', code: { code: string; until: number } | null = null, key = false;
  const shown = () => !!document.querySelector('#modal:not([hidden]) #dev-panel');
  const on = (id: string, f: (b: HTMLButtonElement) => void) => { const b = h.$('modal-body').querySelector<HTMLButtonElement>('#' + id); if (b) b.onclick = () => f(b); };
  /** a second press is the confirmation */
  const sure = (id: string, f: () => Promise<boolean>) => on(id, async (b) => { if (arm !== id) { arm = id; b.textContent = t('dev.sure'); return; } arm = ''; h.toast(t((await f().catch(() => false)) ? 'dev.deleted' : 'dev.net'), 7000); draw(); });
  const draw = () => {
    const s = syncStatus(), at = syncedAt();
    const head = `<div id="dev-panel" class="dev" data-status="${s}"><h2>🔗 ${e(t('dev.title'))}</h2>`, never = `<p class="small muted">${e(t('dev.never'))}</p>`;
    const erase = `<details class="small"><summary>${e(t('dev.more'))}</summary>${s === 'off' ? '' : `<p><button class="ghost" id="dev-stop">${e(t('dev.stop'))}</button></p><p><button class="ghost danger" id="dev-del">${e(t('dev.del'))}</button></p>`}<p class="muted">${e(t('dev.forgetNote'))}</p><p><button class="ghost danger" id="dev-forget">${e(t('dev.forget'))}</button></p></details>`;
    h.modal(s === 'off'
      ? `${head}<p>${e(t('dev.intro'))}</p><p><strong>${e(t('dev.found'))}</strong></p>${things(e, here())}
        <p class="small">${e(t('dev.sent'))}</p>${never}
        <div class="row gap wrap"><button class="primary" id="dev-on">${e(t('dev.on'))}</button><button class="ghost" id="dev-only">${e(t('dev.only'))}</button></div>
        <p><button class="text-btn" id="dev-restore">${e(t('dev.restore'))}</button></p>${erase}</div>`
      : `${head}<p id="dev-status" role="status">${s === 'saved' ? '✅' : s === 'failed' || s === 'offline' ? '⚠️' : '⏳'} ${e(t('dev.s.' + s))}</p>${at ? `<p class="small muted">${e(t('dev.last', { when: time(at) }))}</p>` : ''}
        ${code && code.until > Date.now() ? `<div class="card"><p class="dev-code" id="dev-shown">${e(code.code.slice(0, 4))} ${e(code.code.slice(4))}</p><p>${e(t('dev.addHow', { when: time(code.until) }))}</p><p class="small danger">${e(t('dev.warn'))}</p></div>` : ''}
        <div class="row gap wrap"><button class="primary" id="dev-add">${e(t('dev.add'))}</button><button class="ghost" id="dev-now">${e(t('dev.now'))}</button></div>
        ${kept() ? `<p><button class="ghost" id="dev-kept">${e(t('dev.back'))}</button></p>` : ''}
        <h3>${e(t('dev.key'))}</h3><p class="small">${e(t('dev.keyHow'))}</p>${key ? `<p class="dev-key" id="dev-key">${e(recoveryKey())}</p><p class="small danger">${e(t('dev.warn'))}</p>` : `<p><button class="ghost" id="dev-show">${e(t('dev.show'))}</button></p>`}
        ${never}${erase}</div>`);
    on('dev-on', async (b) => { b.disabled = true; if (!(await turnOn())) h.toast(t('dev.net'), 7000); draw(); });
    on('dev-only', () => h.closeModal());
    on('dev-restore', () => { h.modal('<div id="dev-form"></div>'); drawRestore(h.$('dev-form'), e, draw, () => location.reload()); }); // the room must meet the visitor afresh
    on('dev-now', () => { void syncNow(); });
    on('dev-add', async (b) => { b.disabled = true; code = await makeCode(); if (!code) h.toast(t('dev.net'), 7000); draw(); });
    on('dev-show', () => { key = true; draw(); });
    on('dev-kept', () => { bringBack(); draw(); });
    on('dev-stop', () => { turnOff(); draw(); });
    sure('dev-del', deleteCopy); sure('dev-forget', forgetMe);
  };
  onSync(() => { if (shown() && !arm) draw(); });
  return {
    id: 'devices', open: () => { key = false; arm = ''; draw(); },
    more: () => [['open', '🔗', t('dev.title')]],
    act: () => { key = false; arm = ''; draw(); },
    info: () => ({ status: syncStatus(), at: syncedAt(), here: here() }),
  };
}
