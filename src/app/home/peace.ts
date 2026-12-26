import { L, t } from '../../engine/i18n';
import { THE034 } from '../../temples/the034/config';
import type { Feature, HomeHost } from './host';

// Task 7 · Find Some Peace 静心一下: six feelings, each with one of the temple's existing places and one thing to do
// there. The choice lives only in this page while it is open: it is never stored, sent or counted.

export const MOODS = [
  ['stressed', '🌬', 'bamboo'], ['sad', '🌧', 'reflection'], ['miss', '🕊', 'memorial'],
  ['happy', '☀', 'lanterns'], ['clarity', '⛰', 'summit'], ['curious', '📜', 'library'],
] as const;
export type Mood = (typeof MOODS)[number][0];
export const moodZone = (m: Mood) => MOODS.find(([k]) => k === m)![2];
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Draw the selector into any box: the arrival screen before the temple is open, or the temple's dialog. */
export function drawPeace(box: HTMLElement, enter: (m: Mood) => void, back?: () => void) {
  const ask = () => {
    box.innerHTML = `<div class="peace"><h2 id="peace-title">${esc(t('peace.title'))}</h2><p>${esc(t('peace.ask'))}</p>
      <div class="moods" role="group" aria-labelledby="peace-title">${MOODS.map(([k, i]) => `<button class="mood" data-mood="${k}"><span aria-hidden="true">${i}</span> ${esc(t('peace.' + k))}</button>`).join('')}</div>
      <p class="tiny muted">${esc(t('peace.private'))}</p>${back ? `<button class="ghost" id="peace-back">${esc(t('home.back'))}</button>` : ''}</div>`;
    box.querySelectorAll<HTMLButtonElement>('[data-mood]').forEach((b) => (b.onclick = () => show(b.dataset.mood as Mood)));
    const bk = box.querySelector<HTMLButtonElement>('#peace-back'); if (bk) bk.onclick = () => back!();
  };
  const show = (m: Mood) => {
    const z = THE034.zones.find((x) => x.id === moodZone(m))!, name = L(z.name);
    box.innerHTML = `<div class="peace" data-place="${z.id}"><h2>${esc(name)}</h2><img class="peace-img" src="/tour/img/${z.id}.webp" alt="${esc(name)}" width="640" height="360">
      <p>${esc(t('peace.line.' + m))}</p><div class="row gap wrap"><button class="primary" id="peace-enter">${esc(t('peace.enter'))}</button><button class="ghost" id="peace-other">${esc(t('peace.other'))}</button></div></div>`;
    box.querySelector<HTMLButtonElement>('#peace-enter')!.onclick = () => enter(m);
    box.querySelector<HTMLButtonElement>('#peace-other')!.onclick = ask;
    box.querySelector<HTMLButtonElement>('#peace-enter')!.focus({ preventScroll: true });
  };
  ask();
}

export function peace(h: HomeHost): Feature {
  /** go to the place, then offer the one thing that suits it */
  const arrive = (m: Mood) => {
    h.closeModal(); h.travel(moodZone(m));
    const run: Record<Mood, () => void> = {
      stressed: () => h.meditate(3), sad: () => h.journal(), miss: () => h.action('candle'),
      happy: () => h.action('lantern'), clarity: () => h.action('sit'), curious: () => h.scripture(),
    };
    h.card({
      id: 'peace', icon: MOODS.find(([k]) => k === m)![1], title: t('peace.here'), text: t('peace.act.' + m),
      buttons: [{ id: 'do', label: t('peace.do.' + m), primary: true, run: run[m] }, { id: 'no', label: t('home.notNow') }],
    });
  };
  const open = () => { h.modal('<div id="peace-box"></div>'); drawPeace(h.$('peace-box'), arrive); };
  return {
    id: 'peace', open, more: () => [['open', '🍃', t('peace.title')]],
    act: (k) => (k === 'open' ? open() : MOODS.some(([m]) => 'go:' + m === k) && arrive(k.slice(3) as Mood)),
  };
}
