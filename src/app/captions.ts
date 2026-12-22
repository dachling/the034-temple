// Chant captions (PL-07): a visible line under the HUD that shows the phrase being chanted,
// with the syllable being sung highlighted in step with the synthesised chant (audio.ts calls
// onChant once per syllable). A CC button beside "Listen to chanting" turns it on and off; the
// choice is kept on this device. Self-contained: it adds its own button, box and styles.
import type { SoundEngine } from '../engine/audio';
import { t, lang } from '../engine/i18n';
import { CHANT } from '../temples/the034/access';

const KEY = 't034.captions';
const CSS = `
.chant-cc{position:fixed;left:50%;bottom:calc(118px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:6;max-width:min(92vw,640px);
 padding:10px 18px 12px;border-radius:14px;background:rgba(16,20,18,.86);color:#fff;text-align:center;pointer-events:none;line-height:1.35}
.chant-cc[hidden]{display:none}
.chant-cc .cc-line{display:flex;justify-content:center;gap:.55em;font-size:26px;letter-spacing:.04em}
.chant-cc .cc-read{display:flex;justify-content:center;gap:.9em;font-size:15px;color:#e9e4d8}
.chant-cc .cc-line span,.chant-cc .cc-read span{transition:color .15s}
.chant-cc .on{color:#ffd77a;text-decoration:underline;text-underline-offset:5px}
.chant-cc .cc-mean{margin:6px 0 0;font-size:14px;color:#e9e4d8}
#btn-captions[aria-pressed="false"]{opacity:.7;text-decoration:line-through}
@media (prefers-reduced-motion:reduce){.chant-cc .cc-line span,.chant-cc .cc-read span{transition:none}}
`;

export class ChantCaptions {
  on = localStorage.getItem(KEY) !== 'off';
  /** syllable currently sung (index into the phrase), -1 when not chanting */
  syllable = -1;
  box: HTMLDivElement;
  btn: HTMLButtonElement;

  constructor(private sound: SoundEngine) {
    // a retry after a failed start builds a second App: replace, never duplicate
    for (const id of ['chant-cc-css', 'chant-cc', 'btn-captions']) document.getElementById(id)?.remove();
    const style = document.createElement('style'); style.id = 'chant-cc-css'; style.textContent = CSS; document.head.appendChild(style);
    this.box = document.createElement('div');
    this.box.id = 'chant-cc'; this.box.className = 'chant-cc'; this.box.hidden = true;
    this.box.setAttribute('role', 'region');
    (document.getElementById('hud') ?? document.body).appendChild(this.box);
    this.btn = document.createElement('button');
    this.btn.id = 'btn-captions'; this.btn.className = 'icon-btn'; this.btn.textContent = 'CC';
    this.btn.onclick = () => this.toggle();
    document.getElementById('btn-chant')?.after(this.btn);
    sound.onChant = (step) => this.step(step);
    this.texts();
  }

  toggle(on = !this.on) {
    this.on = on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* storage disabled */ }
    this.texts(); this.render();
  }

  step(step: number) {
    const n = CHANT[lang()].script.length;
    this.syllable = step < 0 ? -1 : step % n;
    this.render();
  }

  /** Re-translate (called on language change too). */
  texts() {
    // the spoken name starts with the visible text "CC" (WCAG 2.5.3, label in name)
    this.btn.title = t('cc.toggle'); this.btn.setAttribute('aria-label', `CC: ${t('cc.toggle')}`);
    this.btn.setAttribute('aria-pressed', String(this.on));
    this.box.setAttribute('aria-label', t('cc.label'));
    this.box.dataset.lang = '';
    this.render();
  }

  private render() {
    const show = this.on && this.sound.chanting && this.syllable >= 0;
    this.box.hidden = !show;
    if (!show) return;
    const l = lang();
    if (this.box.dataset.lang !== l) {
      // build once per language; each beat only moves the highlight (no screen-reader chatter per syllable)
      const c = CHANT[l];
      const row = (cls: string, parts: string[]) => `<div class="${cls}">${parts.map((p) => `<span>${p}</span>`).join('')}</div>`;
      this.box.innerHTML = row('cc-line', c.script) + row('cc-read', c.reading) + `<p class="cc-mean"></p>`;
      this.box.querySelector('.cc-mean')!.textContent = t('cc.meaning');
      this.box.lang = l;
      this.box.dataset.lang = l;
    }
    for (const r of this.box.querySelectorAll('.cc-line, .cc-read')) [...r.children].forEach((s, i) => s.classList.toggle('on', i === this.syllable));
  }
}
