import { native, type Reminder } from '../../platform';
import { t } from '../../engine/i18n';
import { store } from './clock';
import type { Feature, HomeHost } from './host';

// What the apps add to a visit: gentle vibration and two daily reminders, each off until asked for. The reminders are
// set on the phone itself, so no server knows about them. In every version: a view without buttons, and an honest
// notice when the connection is lost.

const REMIND = 't034.remind', TOUCH = 't034.haptics';
interface Want { w: boolean; g: boolean }

export function phone(h: HomeHost): Feature {
  const want = () => ({ w: false, g: false, ...store.get<Partial<Want>>(REMIND, {}) }) as Want;
  const plan = (x: Want) => native!.remind([
    x.w && { id: 1, hour: 8, minute: 0, title: t('temple.short'), body: t('phone.nWisdom'), go: 'wisdom' },
    x.g && { id: 2, hour: 18, minute: 0, title: t('temple.short'), body: t('phone.nGarden'), go: 'garden' },
  ].filter(Boolean) as Reminder[]);
  const show = document.getElementById('btn-show')!;
  const bare = (on: boolean) => { document.body.classList.toggle('bare', on); show.hidden = !on; };
  show.onclick = () => bare(false);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') bare(false); });

  let lostAt = 0, told = false, been = false;
  return {
    id: 'phone',
    more: () => [['bare', '🏞', t('view.hide')]],
    act: () => { h.closeModal(); bare(true); },
    frame: () => {
      if (import.meta.env.VITE_OFFLINE === '1') return;
      if (h.net.status === 'online') { been = true; lostAt = 0; if (told) { told = false; h.closeCard('net'); } return; }
      const now = performance.now(); lostAt ||= now;
      if (told || now - lostAt < (been ? 6000 : 15000)) return; told = true;
      h.card({ id: 'net', icon: '📶', title: t('net.lost'), text: t('net.lostText'), now: true, buttons: [{ id: 'again', label: t('net.again'), primary: true, run: () => { told = false; lostAt = 0; h.net.wake(); } }, { id: 'go', label: t('net.go') }] });
    },
    lang: () => { const x = want(); show.title = t('view.show'); if (native && (x.w || x.g)) void plan(x); },
    settings: native ? () => {
      const x = want(), row = (id: string, key: string, on: boolean) => `<label for="${id}">${h.esc(t(key))}</label><input type="checkbox" id="${id}" ${on ? 'checked' : ''}>`;
      return {
        html: row('s-haptics', 'phone.haptics', localStorage.getItem(TOUCH) !== 'off') + row('s-rw', 'phone.rWisdom', x.w) + row('s-rg', 'phone.rGarden', x.g),
        save: (root) => {
          const is = (id: string) => root.querySelector<HTMLInputElement>('#' + id)!.checked, next = { w: is('s-rw'), g: is('s-rg') };
          localStorage.setItem(TOUCH, is('s-haptics') ? 'on' : 'off');
          if (next.w !== x.w || next.g !== x.g) void plan(next).then((ok) => { if (ok) store.set(REMIND, next); else { store.set(REMIND, { w: false, g: false }); h.toast(t('phone.denied'), 7000); } });
        },
      };
    } : undefined,
    info: () => ({ bare: document.body.classList.contains('bare'), told }),
  };
}
