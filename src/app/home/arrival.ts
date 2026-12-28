import { t } from '../../engine/i18n';
import { drawRestore } from './devices';
import { drawPeace, type Mood } from './peace';

// Task 1 · the arrival screen. First-time visitors see the temple itself (a short flight, skippable at once) and three
// ways in; people who have been here before are welcomed home by name and go straight in. The entry form with name,
// robe and language is unchanged: it opens from Explore Temple, or from "Change name, robe or language".

/** what to open once the visitor is inside */
export type Landing = 'garden' | 'companion' | 'wisdom' | 'family' | 'last' | `peace:${Mood}` | `zone:${string}` | null;
export interface ArrivalHost {
  /** the saved name, or '' for a first visit */
  readonly name: string;
  /** the name of the place where the last visit ended, if it is known */
  readonly last: string;
  /** the entry form (name, robe, language) */
  form: () => void;
  /** go in now, with what is saved (or a suggested name), and then open something */
  enter: (then: Landing) => void;
  /** join an invitation: false when the text is not one */
  invited: (text: string) => string | null;
  /** end the flight at once */
  skip: () => void;
}
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export class Arrival {
  root = document.getElementById('arrival')!;
  private box = document.getElementById('arrival-box')!;
  private view: 'menu' | 'peace' | 'family' | 'restore' = 'menu';
  constructor(private h: ArrivalHost) {
    const skip = document.getElementById('arrival-skip')!;
    skip.onclick = () => { this.h.skip(); this.flying(false); };
    this.root.hidden = false; this.draw();
  }
  get open() { return !this.root.hidden; }
  hide() { this.root.hidden = true; }
  show() { this.view = 'menu'; this.root.hidden = false; this.draw(); }
  /** the live temple is ready behind the panel */
  live(on: boolean) { this.root.classList.toggle('live', on); }
  flying(on: boolean) { document.getElementById('arrival-skip')!.hidden = !on; }
  progress(f: number) { const el = document.getElementById('arrival-load')!; el.hidden = f >= 1; (el.querySelector('i') as HTMLElement).style.width = Math.round(f * 100) + '%'; el.setAttribute('aria-valuenow', String(Math.round(f * 100))); }

  draw() {
    const { name } = this.h, b = this.box;
    document.getElementById('arrival-poster')!.setAttribute('alt', t('arr.poster'));
    document.getElementById('arrival-skip')!.textContent = t('arr.skip');
    if (this.view === 'peace') { drawPeace(b, (m) => this.h.enter(`peace:${m}`), () => { this.view = 'menu'; this.draw(); }); return; }
    if (this.view === 'family') return this.family();
    if (this.view === 'restore') { const menu = () => { this.view = 'menu'; this.draw(); }; if (!b.querySelector('#dev-code')) drawRestore(b, esc, menu, menu); return; }
    const restore = `<button class="text-btn arr-more" id="arr-restore">${esc(t('dev.restore'))}</button>`;
    const btn = (id: string, key: string, main = false) => `<button class="${main ? 'primary' : 'ghost'} arr-btn" id="${id}">${esc(t(key))}</button>`;
    b.innerHTML = name
      ? `<p class="arr-live">${esc(t('arr.live'))}</p><h1 class="arr-title">灵山寺</h1><p class="arr-home" id="arr-home">${esc(t('arr.home', { name }))}</p><p class="arr-zh" lang="zh-Hans">欢迎回家。</p>
        <div class="arr-btns">${btn('arr-garden', 'arr.garden', true)}${btn('arr-companion', 'arr.companion')}${btn('arr-wisdom', 'arr.wisdom')}${btn('arr-explore', 'arr.exploreBack')}</div>
        ${this.h.last ? `<button class="text-btn arr-more" id="arr-last">${esc(t('arr.continue'))} · ${esc(this.h.last)}</button>` : ''}<button class="text-btn arr-more" id="arr-peace">${esc(t('arr.peace'))}</button><button class="text-btn arr-more" id="arr-change">${esc(t('arr.change'))}</button>`
      : `<p class="arr-live">${esc(t('arr.live'))}</p><h1 class="arr-title">灵山寺</h1>
        <div class="arr-btns">${btn('arr-explore', 'arr.explore', true)}<button class="ghost arr-btn" id="arr-peace">${esc(t('arr.peace'))}${t('arr.peace') === '静心一下' || t('arr.peace') === '靜心一下' ? '' : ' <span lang="zh-Hans">静心一下</span>'}</button>${btn('arr-family', 'arr.family')}</div>
        ${restore}<p class="tiny arr-note">${esc(t('arr.note'))}</p>`;
    const on = (id: string, f: () => void) => { const el = document.getElementById(id); if (el) el.onclick = f; };
    on('arr-explore', () => (name ? this.h.enter(null) : this.h.form()));
    on('arr-change', () => this.h.form());
    on('arr-garden', () => this.h.enter('garden')); on('arr-companion', () => this.h.enter('companion')); on('arr-wisdom', () => this.h.enter('wisdom'));
    on('arr-last', () => this.h.enter('last')); on('arr-restore', () => { this.view = 'restore'; this.draw(); });
    on('arr-peace', () => { this.view = 'peace'; this.draw(); });
    on('arr-family', () => { this.view = 'family'; this.draw(); });
  }

  private family() {
    this.box.innerHTML = `<div class="peace"><h2>${esc(t('arr.familyTitle'))}</h2><p>${esc(t('arr.familyText'))}</p>
      <div class="arr-btns"><button class="primary arr-btn" id="fam-make">${esc(t('arr.familyMake'))}</button><button class="ghost arr-btn" id="fam-have">${esc(t('arr.familyJoin'))}</button></div>
      <div id="fam-join" hidden><label for="fam-code">${esc(t('arr.familyCode'))}</label><input id="fam-code" autocomplete="off" maxlength="200"><p class="small" id="fam-bad" role="alert"></p><button class="primary" id="fam-go">${esc(t('arr.familyGo'))}</button></div>
      <button class="ghost" id="fam-back">${esc(t('home.back'))}</button></div>`;
    const $ = (id: string) => document.getElementById(id)!;
    $('fam-make').onclick = () => this.h.enter('family');
    $('fam-have').onclick = () => { $('fam-join').hidden = false; $('fam-code').focus(); };
    $('fam-go').onclick = () => { const url = this.h.invited(($('fam-code') as HTMLInputElement).value); if (url) location.href = url; else $('fam-bad').textContent = t('arr.familyBad'); };
    $('fam-back').onclick = () => { this.view = 'menu'; this.draw(); };
  }
}
