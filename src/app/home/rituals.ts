import { t } from '../../engine/i18n';
import { THE034 } from '../../temples/the034/config';
import { store } from './clock';
import type { Feature, HomeHost } from './host';

// Task 9 · 晨钟暮鼓: the existing bell and drum as a short daily ritual. It is offered once a day at the visitor's own
// morning (5–10) and evening (17–23), never insists, and one press switches the offer off for good.

const KEY = 't034.rituals';
type Which = 'morning' | 'evening';
interface Rec { off: boolean; asked: Record<string, string>; done: Record<string, string> }
/** the camera's place for a good look at each instrument: behind the visitor, turned a little to one side */
const FRAME = { morning: { zone: 'bell', type: 'bellTower', side: 0.7, pitch: -0.2, dist: 7.6 }, evening: { zone: 'drum', type: 'drum', side: -0.5, pitch: 0.02, dist: 4.6 } } as const;
/** seconds until the last partial of the bell (14 s, exponential) or the drum can no longer be heard */
const FADE = { morning: 11, evening: 4 };

export function rituals(h: HomeHost): Feature {
  const rec = store.get<Rec>(KEY, { off: false, asked: {}, done: {} });
  rec.asked ??= {}; rec.done ??= {};
  let phase = 'idle';
  const save = () => store.set(KEY, rec);
  const part = (): Which | null => { const x = h.clock.hour(); return x >= 5 && x < 10 ? 'morning' : x >= 17 && x < 23 ? 'evening' : null; };
  const nth = () => (Math.abs(h.clock.between('2026-01-01')) % 7) + 1;

  const offer = () => {
    const w = part(); if (!w || rec.off || rec.asked[w] === h.clock.day() || rec.done[w] === h.clock.day()) return;
    rec.asked[w] = h.clock.day(); save();
    const am = w === 'morning';
    h.card({
      id: 'ritual', icon: am ? '🌅' : '🌙', title: t(am ? 'rit.goodMorning' : 'rit.goodEvening'), text: t(am ? 'rit.morningText' : 'rit.eveningText'),
      buttons: [{ id: 'go', label: t(am ? 'rit.ringMorning' : 'rit.beatEvening'), primary: true, run: () => begin(w) }, { id: 'no', label: t('home.notNow') },
        { id: 'off', label: t('rit.stop'), run: () => { rec.off = true; save(); h.toast(t('rit.stopped'), 7000); } }],
    });
  };

  const begin = (w: Which) => {
    const f = FRAME[w], z = THE034.zones.find((x) => x.id === f.zone)!, s = THE034.structures.find((x) => x.type === f.type)!;
    const [x, zz] = z.stand ?? z.center, yaw = Math.atan2(s.pos[0] - x, s.pos[1] - zz);
    h.closeModal(); h.closeCard(); h.goTo(x, zz, yaw, { yaw: yaw + Math.PI + f.side, pitch: f.pitch, dist: f.dist });
    phase = 'ready';
    h.card({
      id: 'ritual-strike', icon: w === 'morning' ? '🔔' : '🥁', title: t(w === 'morning' ? 'rit.atBell' : 'rit.atDrum'), text: t(w === 'morning' ? 'rit.morningText' : 'rit.eveningText'),
      buttons: [{ id: 'strike', label: t(w === 'morning' ? 'rit.ring' : 'rit.beat'), primary: true, run: () => strike(w) }, { id: 'no', label: t('home.notNow'), run: () => { phase = 'idle'; } }],
    });
  };

  const strike = (w: Which) => {
    const am = w === 'morning', beats = am ? 1 : 3, gap = 2.6, p = THE034.structures.find((x) => x.type === FRAME[w].type)!.pos;
    let next = 0, n = 0; phase = 'sounding';
    h.runner.start({
      id: am ? 'bell' : 'drum', title: t(am ? 'rit.morning' : 'rit.evening'), pose: 'bell', duration: (beats - 1) * gap + FADE[w],
      status: () => t(am ? 'rit.listen' : 'rit.listenDrum'),
      onFrame: (_dt, el) => {
        if (n >= beats || el < next) return;
        n++; next = n * gap; h.me().pulse();
        setTimeout(() => {
          if (am) { h.world.apis.bell?.ring(); h.sound.bell({ x: p[0], y: 6, z: p[1] }); } else { h.world.apis.drum?.strike(); h.sound.drum({ x: p[0], y: 2.5, z: p[1] }); }
          h.net.send({ t: 'act', k: am ? 'bell' : 'drum' });
        }, 300);
      },
      onEnd: (done) => { if (!done) { phase = 'idle'; return; } rec.done[w] = h.clock.day(); save(); close(w); },
    });
  };

  const close = (w: Which) => {
    const am = w === 'morning', line = t((am ? 'rit.q' : 'rit.c') + nth()); phase = 'question';
    h.card({
      id: 'ritual-end', icon: am ? '🙏' : '🌙', title: t(am ? 'rit.question' : 'rit.closing'), text: line, onClose: () => { phase = 'idle'; },
      buttons: [{ id: 'write', label: t('rit.write'), run: () => h.journal({ title: t(am ? 'rit.morning' : 'rit.evening'), text: line + '\n\n' }) }, { id: 'done', label: t('home.done'), primary: true }],
    });
  };

  return {
    id: 'rituals',
    // on a first visit the welcome steps come first: the offer waits until they are closed
    entered: () => { const wait = () => { if (document.getElementById('orient')?.hidden === false) setTimeout(wait, 1500); else offer(); }; setTimeout(wait, 6000); },
    more: () => [['morning', '🔔', t('rit.morning')], ['evening', '🥁', t('rit.evening')]],
    act: (k) => { if (k === 'morning' || k === 'evening') begin(k); if (k === 'offer') offer(); },
    settings: () => ({
      html: `<label for="s-rituals">${h.esc(t('rit.setting'))}</label><input type="checkbox" id="s-rituals" ${rec.off ? '' : 'checked'}>`,
      save: (root) => { rec.off = !root.querySelector<HTMLInputElement>('#s-rituals')!.checked; save(); },
    }),
    info: () => ({ ...rec, phase, part: part() }),
  };
}
