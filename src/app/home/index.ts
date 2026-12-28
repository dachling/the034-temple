import type { ServerMsg } from '../../engine/net';
import type { ZoneDef } from '../../engine/types';
import { t } from '../../engine/i18n';
import { clock } from './clock';
import { FEATURES } from './features';
import type { CardSpec, Feature, HomeButton, HomeHost, VisitEvent } from './host';

/** Holds the features of the spiritual home and passes the temple's events to them. */
export class Home {
  clock = clock;
  list: Feature[] = [];
  host: HomeHost;
  private cards: CardSpec[] = [];
  private box: HTMLElement;

  constructor(h: Omit<HomeHost, 'clock' | 'card' | 'closeCard' | 'did' | 'feature' | 'photo'>) {
    this.box = document.getElementById('home-card')!;
    this.host = {
      ...h, clock, card: (c) => this.card(c), closeCard: (id) => this.closeCard(id), did: (e, d) => this.did(e, d),
      feature: (id) => this.get(id), photo: (cat) => this.get('photo')?.act?.('photo:' + cat),
    };
    // one broken feature must never keep a visitor out of the temple
    for (const make of FEATURES) { try { this.list.push(make(this.host)); } catch (e) { console.error('home feature failed to start', e); } }
  }
  get(id: string) { return this.list.find((f) => f.id === id); }
  has(id: string) { return !!this.get(id); }
  private each(fn: (f: Feature) => void) { for (const f of this.list) { try { fn(f); } catch (e) { console.error(`home feature ${f.id}`, e); } } }

  frame(now: number, dt: number) { this.each((f) => f.frame?.(now, dt)); }
  zone(z: ZoneDef | null) { this.each((f) => f.zone?.(z)); }
  net(m: ServerMsg) { this.each((f) => f.net?.(m)); }
  did(e: VisitEvent, d?: string) { this.each((f) => f.did?.(e, d)); }
  entered(first: boolean) { this.each((f) => f.entered?.(first)); }
  synced(records: string[]) { this.each((f) => f.synced?.(records)); }
  lang() { this.each((f) => f.lang?.()); this.draw(); }

  /** button keys are written 'home:<feature>:<key>' */
  private keyed(pick: (f: Feature) => HomeButton[] | undefined) { return this.list.flatMap((f) => (pick(f) ?? []).map(([k, i, l]) => [`home:${f.id}:${k}`, i, l] as HomeButton)); }
  actions(z: ZoneDef | null) { return this.keyed((f) => f.actions?.(z)); }
  more() { return this.keyed((f) => f.more?.()); }
  places() { return this.keyed((f) => f.places?.()); }
  act(key: string) {
    const m = /^home:([^:]+):(.+)$/.exec(key); if (!m) return false;
    this.get(m[1])?.act?.(m[2]); return true;
  }

  // ---- the small card: one at a time, in turn
  card(c: CardSpec) { this.cards = this.cards.filter((x) => x.id !== c.id); if (c.now) this.cards.unshift(c); else this.cards.push(c); this.draw(); }
  closeCard(id?: string) {
    const c = id ? this.cards.find((x) => x.id === id) : this.cards[0]; if (!c) return;
    this.cards = this.cards.filter((x) => x !== c); c.onClose?.(); this.draw();
  }
  private held = false;
  /** while something is playing, only a card the visitor asked for is shown; the others wait their turn */
  hold(on: boolean) { if (on === this.held) return; this.held = on; this.draw(); }
  private draw() {
    const c = this.held ? this.cards.find((x) => x.now) : this.cards[0], b = this.box, e = this.host.esc;
    b.hidden = !c; if (!c) { b.innerHTML = ''; b.dataset.card = ''; return; }
    if (b.dataset.card === c.id && b.dataset.title === c.title + (c.text ?? '')) return;
    b.dataset.card = c.id; b.dataset.title = c.title + (c.text ?? '');
    b.innerHTML = `<button class="icon-btn card-x" aria-label="${e(t('home.close'))}">×</button><p class="card-t">${c.icon ? `<span aria-hidden="true">${c.icon}</span> ` : ''}<strong>${e(c.title)}</strong></p>${c.text ? `<p>${e(c.text)}</p>` : ''}
      <div class="row gap wrap">${c.buttons.map((x) => `<button class="${x.primary ? 'primary' : 'ghost'}" data-b="${e(x.id)}">${e(x.label)}</button>`).join('')}</div>`;
    b.querySelector<HTMLButtonElement>('.card-x')!.onclick = () => this.closeCard(c.id);
    b.querySelectorAll<HTMLButtonElement>('[data-b]').forEach((el) => (el.onclick = () => { this.closeCard(c.id); c.buttons.find((x) => x.id === el.dataset.b)?.run?.(); }));
  }
  info() { return { features: this.list.map((f) => f.id), card: this.cards[0]?.id ?? null, day: clock.day(), tz: clock.tz() }; }
}
