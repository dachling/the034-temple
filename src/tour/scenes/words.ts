import { $$, el, parts, reduced, say, stamp, store, t, uid } from '../kit';

// The two practices made of words: the virtual guide's prepared answers, and the private journal.

/** Places worth seeing after each answer (question number → place). */
const SEE: Record<number, string> = { 1: 'incense', 2: 'bell', 3: 'mainHall', 4: 'meditation', 5: 'guanyin', 6: 'guanyin', 7: 'pond', 8: 'entrance' };
const nameOf = (id: string) => document.getElementById('h-' + id)?.firstChild?.textContent?.trim() ?? '';

/** The same questions and answers as the 3D temple's openAsk, always under its label: an automated guide. */
export function ask(box: HTMLElement) {
  const { q, out } = parts(box), log = q('.talk');
  out.remove(); // the conversation is itself read out
  let timer = 0;
  const reply = (question: string, answer: string, zone?: string) => {
    clearTimeout(timer);
    const late = log.querySelector('.typing'); late?.previousSibling?.remove(); late?.remove(); // asked again before the answer came
    const a = el('div', { className: 'say guide typing' }, el('span', { className: 'dots' }, el('i'), el('i'), el('i')));
    log.append(el('p', { className: 'say me', textContent: question }), a);
    while (log.children.length > 6) log.firstChild!.remove();
    timer = window.setTimeout(() => {
      a.classList.remove('typing');
      a.replaceChildren(el('p', { textContent: answer }));
      if (zone && nameOf(zone)) a.append(el('p', { className: 'small' }, t('t2.ask.see') + ' ', el('a', { href: '#p-' + zone, textContent: nameOf(zone) })));
      if (!stamp('do:ask', answer)) say('', answer);
    }, reduced() ? 150 : 900);
  };
  for (const b of $$<HTMLButtonElement>('[data-q]', box)) b.addEventListener('click', () => {
    if (b.dataset.q !== 'next') { const i = Number(b.dataset.q); reply(b.textContent!, t('ask.a' + i), SEE[i]); return; }
    const seals = store.get<{ seals?: Record<string, number> }>('t034.passport', {}).seals ?? {};
    const next = $$('article.place').map((a) => a.dataset.zone!).find((z) => !seals['zone:' + z] && z !== 'guest'); // walking order
    reply(t('ask.next'), next ? t('ask.nextA', { zone: nameOf(next) }) : t('ask.allSeen'), next);
  });
}

// ------------------------------------------------------------------ private journal: the 3D temple's own record
interface Entry { id: string; text: string; at: number }
const J = 't034.journal';
export function journal(box: HTMLElement) {
  const { q, tell } = parts(box), text = q<HTMLTextAreaElement>('textarea'), list = q('.entries');
  const all = () => { const l = store.get<Entry[]>(J, []); return Array.isArray(l) ? l : []; };
  const save = (l: Entry[], msg: string) => { const ok = store.set(J, l); tell(t(ok ? msg : 'home.full')); return ok; };
  const when = (at: number) => new Date(at).toLocaleString(document.documentElement.lang, { dateStyle: 'medium', timeStyle: 'short' });

  function render(fresh?: string) {
    const l = all();
    list.replaceChildren(...(l.length ? l.map((e) => entry(e, e.id === fresh)) : [el('li', { className: 'muted small', textContent: t('t2.jr.none') })]));
  }
  function entry(e: Entry, fresh: boolean) {
    const li = el('li', { className: fresh ? 'fresh' : '' }); li.dataset.id = e.id;
    const btn = (label: string, go: () => void, cls = 'btn ghost') => { const b = el('button', { type: 'button', className: cls + ' slim', textContent: label, onclick: go }); b.setAttribute('aria-describedby', 'jd-' + e.id); return b; };
    let sure = false;
    const del = btn(t('mod.delete'), () => {
      if (!sure) { sure = true; del.textContent = t('mod.confirmDelete'); say(t('mod.confirmDelete')); return; }
      if (!save(all().filter((x) => x.id !== e.id), 't2.jr.gone')) return;
      const gone = () => { render(); (list.querySelector<HTMLElement>('button') ?? text).focus({ preventScroll: true }); };
      li.classList.add('gone'); if (reduced()) gone(); else setTimeout(gone, 260);
    });
    const edit = btn(t('mod.edit'), () => {
      const area = el('textarea', { value: e.text, rows: 4, maxLength: 4000 }); area.setAttribute('aria-label', t('mod.edit'));
      const back = () => { render(); list.querySelector<HTMLElement>(`[data-id="${CSS.escape(e.id)}"] button`)?.focus({ preventScroll: true }); };
      li.replaceChildren(area, el('div', { className: 'row' }, btn(t('journal.save'), () => {
        const v = area.value.trim(); if (!v) { tell(t('t2.jr.empty')); area.focus(); return; }
        if (save(all().map((x) => (x.id === e.id ? { ...x, text: v } : x)), 't2.jr.changed')) back();
      }, 'btn'), btn(t('home.cancel'), back)));
      area.focus();
    });
    li.append(el('p', { className: 'muted small', id: 'jd-' + e.id, textContent: when(e.at) }), el('p', { className: 'text', textContent: e.text }), el('div', { className: 'row' }, edit, del));
    return li;
  }
  q('[data-j="save"]').addEventListener('click', () => {
    const v = text.value.trim(); if (!v) { tell(t('t2.jr.empty')); text.focus(); return; }
    const e = { id: uid(), text: v, at: Date.now() };
    if (save([e, ...all()], 't2.jr.saved')) { text.value = ''; render(e.id); }
  });
  // an entry written in the 3D temple in another tab appears here too (unless one is being edited)
  addEventListener('storage', (e) => { if (e.key === J && !list.querySelector('textarea')) render(); });
  render();
}
