import { Avatar } from '../../engine/avatar';
import { t } from '../../engine/i18n';
import { L } from '../../engine/i18n';
import { THE034 } from '../../temples/the034/config';
import { TOPICS, type Topic } from '../../temples/the034/home/guide';
import { answer, placeText, topicAnswer, type GuideAnswer, type GuideDo } from './guide';
import type { Feature, HomeHost } from './host';

// Task 6 in the 3D temple: the virtual guest master behind the desk of the Guest Hall. It shares the one question
// panel of the temple (Ask a Monk) and always says that it is an automated guide.

const ROUND = ['mainHall', 'pond', 'pagoda', 'bamboo', 'library', 'garden'];

export function guestmaster(h: HomeHost): Feature {
  const hall = THE034.zones.find((z) => z.id === 'guest')!, [sx, sz] = hall.stand!, [fx, fz] = hall.face!;
  let fig: Avatar | null = null, greeted = false, last = '', stop = -1;

  const press = (d: GuideDo, arg?: string) => {
    if (d === 'topics') return topics();
    if (d === 'topic') return show(t('gd.t.' + arg), topicAnswer(arg as Topic));
    h.closeModal();
    if (d === 'go') { h.travel(arg!); }
    else if (d === 'meditate') h.meditate(Number(arg) || 3);
    else if (d === 'scripture') h.scripture(arg);
    else if (d === 'around') around(0);
  };
  const head = () => `<h2>🙏 ${h.esc(t('gd.name'))}</h2>`, foot = () => `<p class="tiny muted">${h.esc(t('gd.note'))}</p>`;
  const wire = () => {
    const m = h.$('modal-body');
    m.querySelectorAll<HTMLButtonElement>('[data-do]').forEach((b) => (b.onclick = () => press(b.dataset.do as GuideDo, b.dataset.arg)));
    m.querySelector<HTMLButtonElement>('#gd-more')?.addEventListener('click', () => h.action('ask'));
    wireForm(m);
  };
  const btn = (b: GuideAnswer['buttons'][number], i: number, many: boolean) => `<button class="${many ? '' : i ? 'ghost' : 'primary'}" data-do="${b.do}" data-arg="${h.esc(b.arg ?? '')}">${h.esc(b.label)}</button>`;
  const show = (q: string, a: GuideAnswer) => {
    last = a.kind;
    if (a.kind.startsWith('topic:')) h.did('story', a.kind);
    const many = a.buttons.length > 3;
    h.modal(`${head()}<p class="ask-q">${h.esc(q)}</p><blockquote class="ask-a" role="status">${h.esc(a.text)}</blockquote>${a.source ? `<p class="small">${h.esc(t('gd.source', { s: a.source }))}</p>` : ''}
      <div class="${many ? 'zone-list' : 'row gap wrap'}">${a.buttons.map((b, i) => btn(b, i, many)).join('')}</div>${form()}<p><button class="ghost" id="gd-more">${h.esc(t('gd.more'))}</button></p>${foot()}`);
    wire();
    if (fig && h.zone()?.id === 'guest') fig.say(a.text.length > 46 ? a.text.slice(0, 44) + '…' : a.text, performance.now() / 1000 - t0, 5);
  };
  const topics = () => show(t('gd.culture'), { kind: 'topics', text: t('gd.topics'), buttons: TOPICS.map((k) => ({ do: 'topic', arg: k, label: t('gd.t.' + k) })) });
  /** the free question box, also shown inside the temple's Ask a Monk panel */
  const form = () => `<form id="gd-form" class="gd-form"><label for="gd-q">${h.esc(t('gd.type'))}</label><div class="row gap"><input id="gd-q" maxlength="200" autocomplete="off" placeholder="${h.esc(t('gd.example'))}"><button class="primary">${h.esc(t('gd.send'))}</button></div></form>`;
  const wireForm = (m: HTMLElement) => m.querySelector<HTMLFormElement>('#gd-form')?.addEventListener('submit', (e) => {
    e.preventDefault(); const q = (m.querySelector('#gd-q') as HTMLInputElement).value.trim(); if (!q) return;
    h.stamp('do:ask'); show(q, answer(q));
  });
  /** a short walk through six places, one card at a time */
  const around = (i: number) => {
    stop = i; const z = THE034.zones.find((x) => x.id === ROUND[i])!; h.travel(z.id);
    const end = i === ROUND.length - 1;
    h.card({ id: 'round', icon: '🧭', title: `${L(z.name)} · ${t('gd.stopN', { n: i + 1, total: ROUND.length })}`, text: placeText(z),
      buttons: [...(end ? [] : [{ id: 'next', label: t('gd.next'), primary: true, run: () => around(i + 1) }]), { id: 'stay', label: t(end ? 'home.done' : 'gd.stop'), run: () => { stop = -1; } }] });
  };
  const greet = () => h.card({
    id: 'guest', icon: '🙏', title: t('gd.name'), text: t('gd.welcome'),
    buttons: [
      { id: 'show', label: t('gd.show'), primary: true, run: () => around(0) }, { id: 'culture', label: t('gd.culture'), run: topics },
      { id: 'meditate', label: t('gd.meditate'), run: () => h.meditate(5) }, { id: 'quiet', label: t('gd.quiet'), run: () => show(t('gd.quiet'), answer('stress')) },
      { id: 'ask', label: t('gd.ask'), run: () => h.action('ask') },
    ],
  });
  let t0 = 0;
  return {
    id: 'guide',
    open: () => { h.travel('guest'); greeted = true; greet(); },
    more: () => [['open', '🙏', t('gd.name')]],
    act: (k) => { if (k === 'open') { h.closeModal(); h.travel('guest'); greeted = true; greet(); } else if (k.startsWith('ask:')) show(k.slice(4), answer(k.slice(4))); },
    entered: () => {
      // just behind the desk, facing the visitor
      const d = Math.hypot(fx - sx, fz - sz) || 1, x = fx + ((fx - sx) / d) * 0.75, z = fz + ((fz - sz) / d) * 0.75;
      fig = new Avatar({ kind: 'monk', robe: 0x9a7a3c, sash: 0x7a2a20, skin: 0xf0c8a2, hair: 0 }, t('gd.name'), { npc: true });
      fig.root.position.set(x, h.world.groundY(x, z), z); fig.root.rotation.y = Math.atan2(sx - x, sz - z); fig.setPose('palms');
      h.world.scene.add(fig.root);
    },
    frame: (now, dt) => {
      if (!fig) return; t0 = performance.now() / 1000 - now;
      const d = Math.hypot(h.controls.pos.x - fig.root.position.x, h.controls.pos.z - fig.root.position.z); fig.root.visible = d < 30;
      if (fig.root.visible) fig.update(dt, now);
    },
    zone: (z) => {
      if (z?.id === 'guest') { if (!greeted) { greeted = true; greet(); } }
      else { if (greeted && stop < 0) h.closeCard('guest'); greeted = false; }
    },
    lang: () => fig?.setName(t('gd.name'), { npc: true }),
    ask: { html: form, wire: wireForm, note: () => t('gd.note') },
    info: () => ({ last, stop, here: !!fig }),
  };
}
