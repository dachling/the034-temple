import * as THREE from 'three';
import { lotusLampGeometry } from '../../engine/coop';
import { t } from '../../engine/i18n';
import type { ServerMsg } from '../../engine/net';
import { COOP, COOP_ZONE } from '../../temples/the034/coop';
import { DEDICATIONS } from '../../temples/the034/garden';
import type { CardButton, Feature, HomeHost } from './host';

// Task 14 · Lamps Together, made whole: an unlit lamp in front of the visitor, a dedication or silence, the lighting,
// and the lamp's place among every lamp lit in the temple today. It is the same practice as before (src/app/coop.ts,
// server/coop.ts): this only shows it, and shows the server's own count for the day, whatever it is.
// The dedication never leaves this page: it is not sent, not counted and not kept.

type Ded = (typeof DEDICATIONS)[number];
interface Bank { set: (n: number) => void; spot: (i: number) => THREE.Vector3; state: () => { shown: number; max: number } }
const LIGHT_AT = 1.8, WHOLE = 5.2;
/** beside the visitor, looking across the lamp to the bank on the west wall */
const SIDE = { yaw: Math.PI * 0.56, pitch: 0.2, dist: 3.3 };
const VIEW: [number, number] = [-6.75, -33.9];

export function lamps(h: HomeHost): Feature {
  let lamp: { g: THREE.Group; flame: THREE.Mesh; glow: THREE.Sprite } | null = null;
  let phase: 'idle' | 'unlit' | 'lighting' | 'sent' | 'placing' | 'placed' = 'idle', ded: Ded | null = null;
  let sentAt = 0, fly = 0, to: THREE.Vector3 | null = null, slot = 0;
  const from = new THREE.Vector3(), tip = new THREE.Vector3();
  const bank = () => h.world.apis.lampBank as unknown as Bank | undefined;
  const inZone = () => h.zone()?.id === COOP_ZONE.id;
  const count = () => h.coop().today();
  /** while a lamp is on its way it is not yet on the bank */
  const draw = () => bank()?.set(Math.max(0, (count() ?? 0) - (phase === 'placing' ? 1 : 0)));

  /** the true number, or plainly that it is not known */
  const line = () => {
    const n = count(); if (n === null) return t('lamps.offline');
    return n === 0 ? t('lamps.zero') : n === 1 ? t('lamps.one') : t('lamps.today', { n });
  };

  const make = () => {
    if (lamp) return lamp;
    const g = new THREE.Group(); g.name = 'handLamp';
    g.add(new THREE.Mesh(lotusLampGeometry(false), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a2418 })));
    const fg = new THREE.SphereGeometry(0.013, 8, 8); fg.scale(1, 2.3, 1); fg.translate(0, 0.03, 0);
    const flame = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: 0xfff1c4, toneMapped: false })); flame.position.y = 0.045; g.add(flame);
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,220,140,.95)'); r.addColorStop(0.4, 'rgba(255,190,90,.35)'); r.addColorStop(1, 'rgba(255,170,60,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.y = 0.09; g.add(glow);
    g.scale.setScalar(2.6); g.visible = false; h.world.scene.add(g);
    return (lamp = { g, flame, glow });
  };
  const light = (k: number) => { const l = make(); l.flame.visible = l.glow.visible = k > 0.01; l.flame.scale.setScalar(Math.max(0.01, k)); l.glow.scale.setScalar(0.32 * k); };
  /** in front of the visitor, at the height of the hands */
  const hold = (y: number) => { const p = h.controls.pos, a = h.controls.yaw; make().g.position.set(p.x + Math.sin(a) * 0.72, h.world.groundY(p.x, p.z) + y, p.z + Math.cos(a) * 0.72); };
  const put = () => { phase = 'idle'; ded = null; if (lamp) { lamp.g.visible = false; lamp.g.scale.setScalar(2.6); } draw(); };

  const begin = () => {
    if (h.net.status !== 'online') { h.toast(t('coop.offline')); return; }
    if (h.coop().s?.glow) { h.toast(t('coop.rest')); return; }
    h.closeModal();
    const [x, z] = COOP_ZONE.stand!, yaw = Math.atan2(COOP.lampStand[0] - x, COOP.lampStand[1] - z);
    h.goTo(x, z, yaw, SIDE);
    phase = 'unlit'; light(0); make().g.visible = true; hold(1.42);
    choose();
  };
  const choose = () => {
    const pick = (d: Ded | null) => () => { ded = d; kindle(); };
    const more = () => h.card({
      now: true, id: 'lamp', icon: '🪔', title: t('lamps.forWhom'), text: t('lamps.private'), onClose: closed,
      buttons: DEDICATIONS.map((d): CardButton => ({ id: 'ded-' + d, label: t('garden.ded.' + d), run: pick(d) })),
    });
    h.card({
      now: true, id: 'lamp', icon: '🪔', title: t('lamps.unlit'), text: t('lamps.unlitText'), onClose: closed,
      buttons: [{ id: 'dedicate', label: t('lamps.dedicate'), primary: true, run: () => setTimeout(more) }, { id: 'silent', label: t('lamps.silent'), run: pick(null) }],
    });
  };
  /** the card closes before its button acts: a lamp nobody went on to light is put away */
  const closed = () => setTimeout(() => { if (phase === 'unlit' && !document.querySelector('#home-card[data-card="lamp"] button')) put(); }, 60);

  const kindle = () => {
    phase = 'lighting';
    const ok = h.coop().lightLamp({
      duration: WHOLE, hint: ded ? t('lamps.lightingFor', { who: t('garden.ded.' + ded) }) : t('lamps.lightingSilent'),
      onFrame: (_dt, el) => { hold(1.42 - Math.min(1, el / 0.8) * 0.4); light(Math.max(0, Math.min(1, (el - LIGHT_AT) / 1.4)) * (1 + Math.sin(el * 9) * 0.05)); },
      onEnd: (done) => { if (done) { phase = 'sent'; sentAt = performance.now(); } else put(); },
    });
    if (!ok) put();
  };

  const land = () => {
    // it goes on glowing in its place while the card is open, so the visitor can see which one is theirs
    const who = ded; phase = 'placed'; draw(); if (lamp && to) { lamp.g.position.copy(to); lamp.g.scale.setScalar(1); }
    h.did('ceremony', 'lamp');
    const max = bank()?.state().max ?? COOP.bankLamps, n = count() ?? 0;
    h.card({
      now: true, id: 'lamp-done', icon: '🪔', title: line(), text: (who ? t('lamps.placedFor', { who: t('garden.ded.' + who) }) : t('lamps.placed')) + (n > max ? ' ' + t('lamps.capped', { max }) : ''),
      buttons: [{ id: 'sit', label: t('lamps.sit'), primary: true, run: sit }, { id: 'done', label: t('home.done') }],
      onClose: () => { if (phase === 'placed') put(); },
    });
  };

  const look = (dist: number) => h.goTo(VIEW[0], VIEW[1], -Math.PI / 2, { yaw: Math.PI / 2 + 0.06, pitch: 0.2, dist });
  const view = () => {
    h.closeModal(); look(3);
    const max = bank()?.state().max ?? COOP.bankLamps, n = count() ?? 0;
    h.card({
      now: true, id: 'lamps-view', icon: '🪔', title: line(), text: n > max ? t('lamps.capped', { max }) : t('lamps.about'),
      buttons: [{ id: 'light', label: t('lamps.light'), primary: true, run: () => setTimeout(begin) }, { id: 'sit', label: t('lamps.sit'), run: sit }, { id: 'close', label: t('home.close') }],
    });
  };
  const sit = () => { look(3); h.action('sit'); };

  return {
    id: 'lamps', open: view,
    actions: (z) => (z?.id === COOP_ZONE.id ? [['light', '🪔', t('lamps.light')], ['view', '✨', t('lamps.view')], ['sit', '🧘', t('lamps.sit')]] : []),
    more: () => [['view', '🪔', t('lamps.view')]],
    act: (k) => { if (k === 'light') begin(); else if (k === 'view') view(); else if (k === 'sit') sit(); },
    zone: () => { if (!inZone()) for (const c of ['lamp', 'lamps-view', 'lamp-done']) h.closeCard(c); },
    net: (m: ServerMsg) => {
      if (m.t !== 'coop') return;
      if (phase === 'sent' && m.k === 'lamp' && m.rej) { put(); return; }
      if (phase === 'sent' && m.ev === 'lamp' && m.by === h.net.id) {
        const max = bank()?.state().max ?? COOP.bankLamps; slot = Math.min(max, count() ?? 1) - 1; to = bank()?.spot(slot) ?? null;
        // from the visitor's hands to its place on the bank, seen from in front of the bank
        phase = 'placing'; fly = 0; look(3); hold(1.1); from.copy(make().g.position);
        if (h.reduced() || !to) { land(); return; }
      }
      draw();
    },
    frame: (_now, dt) => {
      if (phase === 'sent' && performance.now() - sentAt > 8000) { put(); h.toast(t('coop.offline')); }
      if (phase === 'unlit') hold(1.42);
      if (phase !== 'placing' || !lamp || !to) return;
      fly = Math.min(1, fly + dt / 2.4); const k = fly * fly * (3 - 2 * fly);
      tip.lerpVectors(from, to, k); tip.y += Math.sin(k * Math.PI) * 0.7; lamp.g.position.copy(tip); lamp.g.scale.setScalar(2.6 - 1.6 * k);
      if (fly >= 1) land();
    },
    entered: draw,
    info: () => ({ phase, ded: phase === 'idle' ? null : ded, today: count(), line: line(), bank: bank()?.state() ?? null, lamp: !!lamp?.g.visible, lit: !!lamp?.flame.visible }),
  };
}
