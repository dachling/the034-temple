// The breathing guide for meditation (owner, 2026-12-26): "breathe in … hold … breathe out", spoken from start to finish so
// that a visitor can follow it with closed eyes. The words are read by the device's own voice (no paid or AI service).
// Under the voice a soft breath rises, rests and falls; on a device with no voice for the language, that sound guides alone.
// Used by the 3D temple and by the 2D tour, so it needs nothing from either.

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

type Word = Phase | 'end' | 'voice' | 'noVoice' | 'pattern';
const ORDER = ['en', 'zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja'];
const SAY: Record<Word, string[]> = {
  settle: ['Sit comfortably and close your eyes. Breathe naturally.', '请舒适地坐好，闭上眼睛，自然呼吸。', '請舒適地坐好，閉上眼睛，自然呼吸。', 'Duduk dengan selesa dan pejamkan mata. Bernafas seperti biasa.', '편안히 앉아 눈을 감으세요. 자연스럽게 숨 쉬세요.', '楽に座って、目を閉じてください。自然に呼吸しましょう。'],
  in: ['Breathe in', '吸气', '吸氣', 'Tarik nafas', '숨을 들이쉬세요', '息を吸って'],
  hold: ['Hold', '屏息', '屏息', 'Tahan', '멈추세요', '止めて'],
  out: ['Breathe out', '慢慢呼气', '慢慢呼氣', 'Hembus nafas', '천천히 내쉬세요', 'ゆっくり吐いて'],
  end: ['The meditation is complete. Slowly open your eyes.', '静坐圆满。请慢慢睁开眼睛。', '靜坐圓滿。請慢慢睜開眼睛。', 'Meditasi telah selesai. Buka mata perlahan-lahan.', '명상을 마쳤습니다. 천천히 눈을 뜨세요.', '瞑想が終わりました。ゆっくり目を開けてください。'],
  voice: ['Breathing voice', '呼吸语音引导', '呼吸語音引導', 'Suara panduan nafas', '호흡 음성 안내', '呼吸の音声ガイド'],
  noVoice: ['This device has no voice for your language, so a soft sound guides you: rising, breathe in; still, hold; falling, breathe out.', '此设备没有您所选语言的语音，将用轻柔的声音引导：升起时吸气，平稳时屏息，落下时呼气。', '此裝置沒有您所選語言的語音，將用輕柔的聲音引導：升起時吸氣，平穩時屏息，落下時呼氣。', 'Peranti ini tiada suara untuk bahasa anda, jadi bunyi lembut akan memandu: menaik, tarik nafas; tetap, tahan; menurun, hembus nafas.', '이 기기에는 선택한 언어의 음성이 없어 부드러운 소리로 안내합니다. 올라가면 들이쉬고, 머물면 멈추고, 내려가면 내쉬세요.', 'この端末にはお使いの言語の音声がないため、やわらかな音で案内します。上がるときに吸い、保つときに止め、下がるときに吐いてください。'],
  pattern: ['Breathe in for 4 seconds, hold for 2, breathe out for 6. If you feel dizzy, stop and breathe as usual.', '吸气 4 秒，屏息 2 秒，呼气 6 秒。若感到头晕，请停下来，自然呼吸。', '吸氣 4 秒，屏息 2 秒，呼氣 6 秒。若感到頭暈，請停下來，自然呼吸。', 'Tarik nafas 4 saat, tahan 2 saat, hembus 6 saat. Jika pening, berhenti dan bernafas seperti biasa.', '4초 들이쉬고, 2초 멈추고, 6초 내쉽니다. 어지러우면 멈추고 평소처럼 숨 쉬세요.', '4秒吸って、2秒止めて、6秒で吐きます。めまいがしたら中止して、普段どおりに呼吸してください。'],
};
export const breathWord = (w: Word, lang: string) => SAY[w][Math.max(0, ORDER.indexOf(lang))];

/** voices to try for each language, best first (an Indonesian voice reads Malay understandably) */
const TAGS: Record<string, string[]> = { en: ['en-gb', 'en'], 'zh-Hans': ['zh-cn', 'cmn-hans', 'zh-sg', 'zh'], 'zh-Hant': ['zh-tw', 'cmn-hant', 'zh-hk', 'zh'], ms: ['ms', 'id'], ko: ['ko'], ja: ['ja'] };

export interface BreathSound { ctx?: AudioContext; out?: AudioNode; /** 0..1; 0 = the visitor has muted the temple */ volume: number }

export class BreathGuide {
  /** what has been asked of the voice, newest last (for tests) */
  readonly said: string[] = [];
  private last = ''; private lang = 'en'; private live = false; private gain?: GainNode; private lock?: { release(): Promise<void> };
  private line?: SpeechSynthesisUtterance; // kept: some browsers drop a line that nothing refers to
  constructor(public on: boolean, private sound: () => BreathSound) { document.addEventListener('visibilitychange', () => { if (this.live && !document.hidden) void this.stayAwake(); }); }

  private get synth() { return (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis; }
  private voice() {
    const all = this.synth?.getVoices() ?? [];
    for (const tag of TAGS[this.lang] ?? ['en']) { const fit = all.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(tag)); if (fit.length) return fit.find((v) => v.localService) ?? fit[0]; }
    return undefined;
  }
  /** false only when the device has told us its voices and none fits */
  get canSpeak() { const n = this.synth?.getVoices().length ?? 0; return !!this.synth && (n === 0 || !!this.voice()); }

  /** call this from the visitor's own click: phones allow speech only after one */
  begin(lang: string) {
    this.quiet(); this.lang = lang; this.last = 'settle:-1'; this.live = true; void this.stayAwake();
    if (this.on) this.speak('settle');
  }
  /** call every frame while the meditation runs; `left` = seconds until it ends */
  tick(at: number, from: number, left: number): Phase {
    const { phase, n } = breathAt(at, from), key = `${phase}:${n}`;
    if (key !== this.last) { this.last = key; if (this.on && this.live && phase !== 'settle' && left > 1.5) { this.speak(phase); this.breath(phase, BREATH[phase]); } }
    return phase;
  }
  toggle(on: boolean) { this.on = on; if (!on) this.quiet(); }
  end(done: boolean) { if (!this.live) return; this.live = false; this.quiet(); void this.lock?.release().catch(() => {}); this.lock = undefined; if (done && this.on) this.speak('end'); }

  private speak(w: Phase | 'end') {
    const text = breathWord(w, this.lang), { volume } = this.sound(); this.said.push(text); if (this.said.length > 400) this.said.shift();
    const s = this.synth; if (!s || volume <= 0 || !this.canSpeak) return;
    try {
      if (s.speaking || s.pending) s.cancel();
      const u = (this.line = new SpeechSynthesisUtterance(text)), v = this.voice(); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = this.lang === 'zh-Hans' ? 'zh-CN' : this.lang === 'zh-Hant' ? 'zh-TW' : this.lang;
      u.rate = 0.8; u.pitch = 0.95; u.volume = Math.min(1, volume); s.speak(u);
    } catch { /* the soft sound still guides */ }
  }
  /** air and a low note that rise on the in-breath, rest on the hold and fall on the out-breath */
  private breath(phase: 'in' | 'hold' | 'out', secs: number) {
    const { ctx, out, volume } = this.sound(); if (!ctx || !out || volume <= 0) return;
    const t = ctx.currentTime, g = (this.gain = ctx.createGain()), top = this.canSpeak ? 0.05 : 0.13, [f0, f1] = phase === 'in' ? [147, 220] : phase === 'hold' ? [220, 220] : [220, 131];
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(phase === 'hold' ? top * 0.5 : top, t + secs * (phase === 'in' ? 0.8 : 0.2)); g.gain.linearRampToValueAtTime(0.0001, t + secs); g.connect(out);
    for (const [k, a] of [[1, 1], [2, 0.25]]) { const o = ctx.createOscillator(), og = ctx.createGain(); og.gain.value = a; o.frequency.setValueAtTime(f0 * k, t); o.frequency.linearRampToValueAtTime(f1 * k, t + secs); o.connect(og).connect(g); o.start(t); o.stop(t + secs); }
    if (phase !== 'hold') {
      const len = Math.ceil(ctx.sampleRate * secs), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(); n.buffer = b; f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(phase === 'in' ? 350 : 800, t); f.frequency.linearRampToValueAtTime(phase === 'in' ? 900 : 300, t + secs); n.connect(f).connect(g); n.start(t);
    }
  }
  private quiet() { try { this.synth?.cancel(); } catch { /* none */ } const { ctx } = this.sound(); if (this.gain && ctx) { this.gain.gain.cancelScheduledValues(ctx.currentTime); this.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.1); } this.gain = undefined; }
  /** eyes closed, nobody touches the screen: ask the phone not to lock, which would stop the guide */
  private async stayAwake() {
    try { const w = (navigator as Navigator & { wakeLock?: { request(kind: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock; const l = await w?.request('screen'); if (this.live) this.lock = l; else void l?.release(); } catch { /* not offered, or low battery */ }
  }
}
