// The breathing guide for meditation. Owner, 2026-12-26: no spoken words ("breathe in … hold … breathe out");
// a soft breathing sound guides instead, so a visitor can follow it with closed eyes: air drawn in and rising,
// a quiet still moment for the hold, then a longer, falling out-breath. Synthesised on the device (no recordings,
// no paid service). The on-screen text still names each phase. Used by the 3D temple and by the 2D tour.

/** seconds: in 4, hold 2, out 6. A long, easy out-breath and only a short hold, which suits beginners */
export const BREATH = { in: 4, hold: 2, out: 6 } as const;
export const CYCLE = BREATH.in + BREATH.hold + BREATH.out;
export type Phase = 'settle' | 'in' | 'hold' | 'out';

/** `at`: seconds since the session began. `from`: when this visitor joined it. Everyone in a group breathes together;
 *  each visitor first gets a moment to settle, and starts on the next whole breath */
export function breathAt(at: number, from = 0): { phase: Phase; n: number } {
  const first = Math.ceil((from + 4) / CYCLE); // full breaths begin on multiples of the cycle
  if (at < first * CYCLE) return { phase: 'settle', n: -1 };
  const s = at % CYCLE, n = Math.floor(at / CYCLE);
  return { phase: s < BREATH.in ? 'in' : s < BREATH.in + BREATH.hold ? 'hold' : 'out', n };
}

type Word = Phase | 'end' | 'voice' | 'pattern';
const ORDER = ['en', 'zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja'];
const SAY: Record<Word, string[]> = {
  settle: ['Sit comfortably and close your eyes. Breathe naturally.', '请舒适地坐好，闭上眼睛，自然呼吸。', '請舒適地坐好，閉上眼睛，自然呼吸。', 'Duduk dengan selesa dan pejamkan mata. Bernafas seperti biasa.', '편안히 앉아 눈을 감으세요. 자연스럽게 숨 쉬세요.', '楽に座って、目を閉じてください。自然に呼吸しましょう。'],
  in: ['Breathe in', '吸气', '吸氣', 'Tarik nafas', '숨을 들이쉬세요', '息を吸って'],
  hold: ['Hold', '屏息', '屏息', 'Tahan', '멈추세요', '止めて'],
  out: ['Breathe out', '慢慢呼气', '慢慢呼氣', 'Hembus nafas', '천천히 내쉬세요', 'ゆっくり吐いて'],
  end: ['The meditation is complete. Slowly open your eyes.', '静坐圆满。请慢慢睁开眼睛。', '靜坐圓滿。請慢慢睜開眼睛。', 'Meditasi telah selesai. Buka mata perlahan-lahan.', '명상을 마쳤습니다. 천천히 눈을 뜨세요.', '瞑想が終わりました。ゆっくり目を開けてください。'],
  voice: ['Breathing sound', '呼吸声引导', '呼吸聲引導', 'Bunyi panduan nafas', '호흡 소리 안내', '呼吸の音ガイド'],
  pattern: ['Breathe in for 4 seconds, hold for 2, breathe out for 6. If you feel dizzy, stop and breathe as usual.', '吸气 4 秒，屏息 2 秒，呼气 6 秒。若感到头晕，请停下来，自然呼吸。', '吸氣 4 秒，屏息 2 秒，呼氣 6 秒。若感到頭暈，請停下來，自然呼吸。', 'Tarik nafas 4 saat, tahan 2 saat, hembus 6 saat. Jika pening, berhenti dan bernafas seperti biasa.', '4초 들이쉬고, 2초 멈추고, 6초 내쉽니다. 어지러우면 멈추고 평소처럼 숨 쉬세요.', '4秒吸って、2秒止めて、6秒で吐きます。めまいがしたら中止して、普段どおりに呼吸してください。'],
};
export const breathWord = (w: Word, lang: string) => SAY[w][Math.max(0, ORDER.indexOf(lang))];

export interface BreathSound { ctx?: AudioContext; out?: AudioNode; /** 0..1; 0 = the visitor has muted the temple */ volume: number }

export class BreathGuide {
  /** the breaths played, newest last: 'in' | 'hold' | 'out' (for tests) */
  readonly played: string[] = [];
  private last = ''; private live = false; private gain?: GainNode; private lock?: { release(): Promise<void> };
  constructor(public on: boolean, private sound: () => BreathSound) { document.addEventListener('visibilitychange', () => { if (this.live && !document.hidden) void this.stayAwake(); }); }

  /** call this from the visitor's own click: phones allow sound only after one. `_lang` is kept for callers */
  begin(_lang?: string) { this.quiet(); this.last = 'settle:-1'; this.live = true; void this.stayAwake(); }
  /** call every frame while the meditation runs; `left` = seconds until it ends */
  tick(at: number, from: number, left: number): Phase {
    const { phase, n } = breathAt(at, from), key = `${phase}:${n}`;
    if (key !== this.last) { this.last = key; if (this.on && this.live && phase !== 'settle' && left > 1.5) this.breath(phase, BREATH[phase]); }
    return phase;
  }
  toggle(on: boolean) { this.on = on; if (!on) this.quiet(); }
  end(_done: boolean) { if (!this.live) return; this.live = false; this.quiet(); void this.lock?.release().catch(() => {}); this.lock = undefined; }

  /** a soft breath: air drawn in through a rising filter, a still moment, then a longer out-breath through a falling one.
   *  A faint low hum under it rises, rests and falls with the breath, so the hold is audible too */
  private breath(phase: 'in' | 'hold' | 'out', secs: number) {
    this.played.push(phase); if (this.played.length > 400) this.played.shift();
    const { ctx, out, volume } = this.sound(); if (!ctx || !out || volume <= 0) return;
    const t = ctx.currentTime, g = (this.gain = ctx.createGain()), top = 0.16;
    g.gain.setValueAtTime(0.0001, t); g.connect(out);
    if (phase === 'hold') { g.gain.linearRampToValueAtTime(top * 0.18, t + 0.4); g.gain.linearRampToValueAtTime(0.0001, t + secs); }
    else {
      // in-breath swells and stops softly; out-breath starts fuller and fades away
      if (phase === 'in') { g.gain.linearRampToValueAtTime(top, t + secs * 0.75); g.gain.linearRampToValueAtTime(0.0001, t + secs); }
      else { g.gain.linearRampToValueAtTime(top * 0.9, t + secs * 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + secs); }
      const len = Math.ceil(ctx.sampleRate * secs), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
      let pink = 0; for (let i = 0; i < len; i++) { pink = pink * 0.9 + (Math.random() * 2 - 1) * 0.1; d[i] = pink * 3 + (Math.random() * 2 - 1) * 0.35; } // breathy, softer than white noise
      const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter();
      n.buffer = b; f.type = 'bandpass'; f.Q.value = 0.7; hp.type = 'highpass'; hp.frequency.value = 180;
      f.frequency.setValueAtTime(phase === 'in' ? 500 : 1200, t); f.frequency.linearRampToValueAtTime(phase === 'in' ? 1400 : 380, t + secs);
      n.connect(hp).connect(f).connect(g); n.start(t); n.stop(t + secs);
    }
    const [f0, f1] = phase === 'in' ? [110, 147] : phase === 'hold' ? [147, 147] : [147, 98];
    const o = ctx.createOscillator(), og = ctx.createGain(); og.gain.value = phase === 'hold' ? 0.6 : 0.12;
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + secs); o.connect(og).connect(g); o.start(t); o.stop(t + secs);
  }
  private quiet() { const { ctx } = this.sound(); if (this.gain && ctx) { this.gain.gain.cancelScheduledValues(ctx.currentTime); this.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.1); } this.gain = undefined; }
  /** eyes closed, nobody touches the screen: ask the phone not to lock, which would stop the guide */
  private async stayAwake() {
    try { const w = (navigator as Navigator & { wakeLock?: { request(kind: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock; const l = await w?.request('screen'); if (this.live) this.lock = l; else void l?.release(); } catch { /* not offered, or low battery */ }
  }
}
