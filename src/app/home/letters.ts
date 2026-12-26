import { t } from '../../engine/i18n';
import { LETTER_WORDS } from '../../temples/the034/home/letters';
import { store } from './clock';
import { dayText, saveFile } from './content';
import type { Feature, HomeHost } from './host';
import { register } from './words';

// Task 11 · 写给未来的自己, inside the existing private journal. Letters stay in this browser. When one is due, a small card
// mentions it once that day; nothing counts down and nothing asks the visitor to come back for it.

register(LETTER_WORDS);
const KEY = 't034.letters', MAX = 8000;
/** made, due, read, asked: the visitor's own calendar days */
interface Letter { id: string; text: string; made: string; due: string; read?: string; asked?: string }
type When = 7 | 30 | 90 | 365 | 'date';

export function letters(h: HomeHost): Feature {
  const esc = h.esc;
  const all = (): Letter[] => store.get<Letter[]>(KEY, []).filter((l) => l && typeof l.text === 'string' && typeof l.id === 'string' && /^\d{4}-\d\d-\d\d$/.test(l.due));
  const keep = (l: Letter[]) => { const ok = store.set(KEY, l); if (!ok) h.toast(t('home.full'), 7000); return ok; };
  const patch = (id: string, p: Partial<Letter>) => keep(all().map((l) => (l.id === id ? { ...l, ...p } : l)));
  const due = (l: Letter) => l.due <= h.clock.day();
  // the unfinished letter is kept while the visitor moves about in the journal
  let draft = { text: '', when: 365 as When, date: '', id: '' }, ask: { id: string; what: 'early' | 'edit' | 'delete' } | null = null, isOpen = false, note = '';
  const day = (w: When) => {
    const d = h.clock.day(); if (w === 'date') return draft.date;
    if (w !== 365) return h.clock.add(d, w); const y = `${Number(d.slice(0, 4)) + 1}${d.slice(4)}`; return y.endsWith('02-29') ? y.slice(0, 5) + '03-01' : y;
  };
  const asText = (l: Letter) => `${t('ltr.written', { date: dayText(l.made) })}\r\n${t('ltr.when')} ${dayText(l.due)}\r\n\r\n${l.text.replace(/\r?\n/g, '\r\n')}\r\n`;

  const html = () => {
    const list = all().sort((a, b) => a.due.localeCompare(b.due)), w: [When, string][] = [[7, 'ltr.d7'], [30, 'ltr.d30'], [90, 'ltr.d90'], [365, 'ltr.d365'], ['date', 'ltr.choose']];
    const row = (l: Letter) => {
      const a = ask?.id === l.id ? ask.what : '', state = l.read ? t('ltr.opened') : due(l) ? t('ltr.ready') : t('ltr.sealed', { date: dayText(l.due) });
      const q = a === 'early' ? t('ltr.earlyAsk', { date: dayText(l.due) }) : a === 'edit' ? t('ltr.editAsk') : t('ltr.deleteAsk'), yes = a === 'early' ? 'ltr.openNow' : a === 'edit' ? 'ltr.go' : 'ltr.delete';
      return `<div class="card ltr" data-l="${esc(l.id)}"><b>${l.read ? '📖' : '✉️'} ${esc(state)}</b><br><span class="tiny muted">${esc(t('ltr.written', { date: dayText(l.made) }))}</span>
        ${a ? `<p role="alert">${esc(q)}</p><div class="row gap wrap"><button class="ghost" data-do="yes">${esc(t(yes))}</button><button class="ghost" data-do="no">${esc(t(a === 'delete' ? 'home.cancel' : 'ltr.keep'))}</button></div>`
          : `<div class="row gap wrap"><button class="ghost" data-do="read">${esc(t(l.read || due(l) ? 'ltr.read' : 'ltr.early'))}</button><button class="ghost" data-do="edit">${esc(t('ltr.edit'))}</button><button class="ghost" data-do="export">${esc(t('ltr.export'))}</button><button class="ghost" data-do="delete">${esc(t('ltr.delete'))}</button></div>`}</div>`;
    };
    return `<details class="letters" ${isOpen ? 'open' : ''}><summary>✉️ ${esc(t('ltr.title'))}${list.length ? ` (${list.length})` : ''}</summary>
      ${draft.id ? `<p class="small"><b>${esc(t('ltr.editing'))}</b></p>` : ''}<label for="ltr-text" class="ltr-dear">${esc(t('ltr.dear'))}</label><textarea id="ltr-text" maxlength="${MAX}" placeholder="${esc(t('ltr.write'))}">${esc(draft.text)}</textarea>
      <fieldset class="ltr-when"><legend>${esc(t('ltr.when'))}</legend>${w.map(([k, l]) => `<button type="button" data-w="${k}" aria-pressed="${draft.when === k}" class="${draft.when === k ? 'on' : ''}">${esc(t(l))}</button>`).join('')}</fieldset>
      ${draft.when === 'date' ? `<label class="small" for="ltr-date">${esc(t('ltr.date'))}</label> <input type="date" id="ltr-date" min="${h.clock.add(h.clock.day(), 1)}" value="${esc(draft.date)}">` : ''}
      <div class="row gap wrap"><button class="primary" id="ltr-save">${esc(t('ltr.save'))}</button>${draft.id ? `<button class="ghost" id="ltr-cancel">${esc(t('home.cancel'))}</button>` : ''}</div><p class="small" id="ltr-note" role="status">${esc(note)}</p>
      <details class="small"><summary>${esc(t('ltr.localShort'))}</summary><p>${esc(t('ltr.local'))}</p></details>
      ${list.length ? `<h3>${esc(t('ltr.mine'))}</h3><div class="list">${list.map(row).join('')}</div>${list.length > 1 ? `<p><button class="ghost" id="ltr-all">${esc(t('ltr.exportAll'))}</button></p>` : ''}` : ''}</details>`;
  };

  /** redraws only the letters, so words being written in the journal above are left alone */
  const redraw = () => { const box = document.querySelector<HTMLElement>('#modal-body .letters'); if (!box) return; const w = document.createElement('div'); w.innerHTML = html(); box.replaceWith(w.firstElementChild!); wire(h.$('modal-body')); };
  const wire = (root: HTMLElement) => {
    const box = root.querySelector<HTMLDetailsElement>('.letters'); if (!box) return; const at = <T extends HTMLElement>(id: string) => box.querySelector<T>('#' + id);
    box.ontoggle = () => { isOpen = box.open; };
    const ta = at<HTMLTextAreaElement>('ltr-text')!; ta.oninput = () => { draft.text = ta.value; };
    const d = at<HTMLInputElement>('ltr-date'); if (d) d.onchange = () => { draft.date = d.value; };
    box.querySelectorAll<HTMLButtonElement>('[data-w]').forEach((b) => (b.onclick = () => { draft.when = b.dataset.w === 'date' ? 'date' : (Number(b.dataset.w) as When); note = ''; redraw(); document.querySelector<HTMLElement>(draft.when === 'date' ? '#ltr-date' : `.letters [data-w="${draft.when}"]`)?.focus({ preventScroll: true }); }));
    at('ltr-save')!.onclick = () => {
      const text = ta.value.trim(), on = day(draft.when), today = h.clock.day(), old = draft.id ? all().find((l) => l.id === draft.id) : undefined; note = '';
      if (!text) note = t('ltr.empty'); else if (!/^\d{4}-\d\d-\d\d$/.test(on) || (on <= today && on !== old?.due)) note = t('ltr.badDate');
      else {
        // an edited letter with a new day is sealed again
        const l: Letter = { id: old?.id ?? crypto.randomUUID(), text, made: old?.made ?? today, due: on, ...(old?.read && on <= today ? { read: old.read } : {}) };
        if (keep([l, ...all().filter((x) => x.id !== l.id)])) { note = t('ltr.savedFor', { date: dayText(on) }); draft = { text: '', when: 365, date: '', id: '' }; h.did('reflect', 'letter'); }
      }
      redraw();
    };
    const c = at('ltr-cancel'); if (c) c.onclick = () => { draft = { text: '', when: 365, date: '', id: '' }; note = ''; redraw(); };
    const x = at('ltr-all'); if (x) x.onclick = () => saveFile('lingshan-letters.txt', '\ufeff' + all().map(asText).join('\r\n----------\r\n\r\n'));
    box.querySelectorAll<HTMLElement>('[data-l]').forEach((el) => el.querySelectorAll<HTMLButtonElement>('[data-do]').forEach((b) => (b.onclick = () => {
      const l = all().find((y) => y.id === el.dataset.l); if (!l) return redraw(); const sealed = !l.read && !due(l), what = b.dataset.do!; note = '';
      const edit = () => { ask = null; draft = { text: l.text, when: 'date', date: l.due, id: l.id }; redraw(); document.getElementById('ltr-text')?.focus(); };
      if (what === 'export') return saveFile(`lingshan-letter-${l.made}.txt`, '\ufeff' + asText(l));
      if (what === 'no') ask = null;
      else if (what === 'delete') ask = { id: l.id, what: 'delete' };
      else if (what === 'read') { if (!sealed) return show(l.id); ask = { id: l.id, what: 'early' }; }
      else if (what === 'edit') { if (!sealed) return edit(); ask = { id: l.id, what: 'edit' }; }
      else if (what === 'yes') { const w = ask?.what; ask = null; if (w === 'early') return show(l.id); if (w === 'edit') return edit(); if (w === 'delete') { keep(all().filter((y) => y.id !== l.id)); if (draft.id === l.id) draft = { text: '', when: 365, date: '', id: '' }; } }
      redraw(); document.querySelector<HTMLElement>(`[data-l="${CSS.escape(l.id)}"] button`)?.focus({ preventScroll: true });
    })));
  };

  const show = (id: string) => {
    const l = all().find((x) => x.id === id); if (!l) return; if (!l.read) patch(id, { read: h.clock.day() }); ask = null;
    h.modal(`<div class="ltr-page"><h2>${esc(t('ltr.dear'))}</h2><p class="muted small">${esc(t('ltr.written', { date: dayText(l.made) }))}</p><div class="ltr-body">${esc(l.text)}</div>
      <div class="row gap wrap"><button class="ghost" id="ltr-export">${esc(t('ltr.export'))}</button><button class="ghost" id="ltr-list">${esc(t('ltr.mine'))}</button><button class="primary" id="ltr-close">${esc(t('home.close'))}</button></div></div>`);
    h.$('ltr-export').onclick = () => saveFile(`lingshan-letter-${l.made}.txt`, '\ufeff' + asText(l)); h.$('ltr-close').onclick = () => h.closeModal(); h.$('ltr-list').onclick = () => { isOpen = true; note = ''; h.journal(); };
  };

  /** one quiet card for a letter whose day has come: at most once a day for each letter */
  let ready = false, checked = 0;
  const check = () => {
    const today = h.clock.day(), l = all().filter((x) => !x.read && due(x) && x.asked !== today).sort((a, b) => a.due.localeCompare(b.due))[0]; if (!l) return;
    if (!patch(l.id, { asked: today })) return;
    h.card({ id: 'letter', icon: '✉️', title: t('ltr.arrived'), buttons: [{ id: 'read', label: t('ltr.read'), primary: true, run: () => show(l.id) }, { id: 'no', label: t('home.notNow') }] });
  };

  return {
    id: 'letters',
    open: () => { isOpen = true; note = ''; h.journal(); document.querySelector('.letters')?.scrollIntoView({ block: 'start' }); },
    more: () => [['open', '✉️', t('ltr.title')]],
    act: (k) => { if (k === 'open') { isOpen = true; note = ''; h.journal(); document.querySelector('.letters')?.scrollIntoView({ block: 'start' }); } if (k === 'check') check(); },
    journal: () => ({ html: html(), wire }),
    entered: () => { setTimeout(() => { ready = true; }, 8000); },
    // looked at once a minute, so that a page left open past midnight also notices
    frame: (now) => { if (!ready || (checked && now - checked < 60 && now >= checked)) return; checked = now || 1; check(); },
    info: () => ({ letters: all(), today: h.clock.day() }),
  };
}
