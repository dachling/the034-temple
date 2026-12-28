// Procedural sound engine. Every sound is synthesised in the browser with the
// Web Audio API, so there are no recordings to licence. Licensed recordings can
// be layered in later through `playFile` with per-track attribution.

export const CHANNELS = ['wind', 'birds', 'water', 'rain', 'waterfall', 'bell', 'woodfish', 'beads', 'chanting', 'music'] as const;
export type Channel = (typeof CHANNELS)[number];

export interface AudioPrefs { master: number; muted: boolean; ch: Record<Channel, number> }
export const DEFAULT_AUDIO: AudioPrefs = {
  master: 0.8, muted: false,
  ch: { wind: 0.5, birds: 0.5, water: 0.6, rain: 0.7, waterfall: 0.7, bell: 0.9, woodfish: 0.8, beads: 0.7, chanting: 0.7, music: 0.5 },
};

export class SoundEngine {
  ctx?: AudioContext;
  private master?: GainNode;
  /** per-channel buses (read by the ambience layers in ambience.ts) */
  readonly bus = {} as Record<Channel, GainNode>;
  private beds = {} as Partial<Record<Channel, GainNode>>; // per-bed level driven by world state
  noise?: AudioBuffer;
  prefs: AudioPrefs;
  private chantStop?: () => void;
  /** Called once per chanted syllable with its index (from 0), and with -1 when the chanting stops (captions follow it). */
  onChant?: (step: number) => void;
  private musicStop?: () => void;
  private birdTimer = 0;
  private waterfallPanner?: PannerNode;

  constructor(prefs?: AudioPrefs) { this.prefs = prefs ?? structuredClone(DEFAULT_AUDIO); }

  /** Must be called from a user gesture (browser autoplay rules). */
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    // gentle limiter so stacked bells never clip
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10; comp.ratio.value = 6;
    this.master.connect(comp).connect(ctx.destination);
    this.out_ = comp;
    for (const c of CHANNELS) { const g = ctx.createGain(); g.connect(this.master); this.bus[c] = g; }
    this.applyPrefs();
    const len = ctx.sampleRate * 3;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = b * 3.5 * 0.5 + w * 0.5; }
    this.bed('wind', 400, 0.6, 'lowpass', 0.25);
    this.bed('water', 1200, 0.8, 'bandpass', 0);
    this.bed('rain', 2500, 0.4, 'highpass', 0);
    this.bedSpatial('waterfall', 900);
  }

  /** the visitor put the phone away, or came back */
  rest(on: boolean) { if (on) void this.ctx?.suspend(); else void this.ctx?.resume(); }

  private out_?: AudioNode;
  private bgEl?: HTMLAudioElement;
  private bgDest?: MediaStreamAudioDestinationNode;
  get background() { return !!this.bgEl; }

  /**
   * Background playback: browsers (especially phones) pause Web Audio when the tab is hidden,
   * but let a playing <audio> element continue. Route the mix through one so the temple keeps
   * sounding with the screen off. Must be enabled from a user gesture.
   */
  setBackground(on: boolean, title = 'Temple') {
    if (!this.ctx || !this.out_ || on === this.background) return;
    if (on) {
      this.bgDest = this.ctx.createMediaStreamDestination();
      const el = new Audio(); el.srcObject = this.bgDest.stream;
      this.out_.disconnect(); this.out_.connect(this.bgDest);
      el.play().catch(() => { /* blocked: fall back to normal output */ this.setBackground(false); });
      this.bgEl = el;
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({ title, artist: '灵山寺' });
        navigator.mediaSession.setActionHandler('pause', () => { this.prefs.muted = true; this.applyPrefs(); });
        navigator.mediaSession.setActionHandler('play', () => { this.prefs.muted = false; this.applyPrefs(); });
      }
    } else {
      this.bgEl?.pause(); this.bgEl = undefined;
      this.out_.disconnect(); this.out_.connect(this.ctx.destination); this.bgDest = undefined;
    }
  }

  applyPrefs() {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.prefs.muted ? 0 : this.prefs.master, t, 0.1);
    for (const c of CHANNELS) this.bus[c].gain.setTargetAtTime(this.prefs.ch[c], t, 0.1);
  }

  private bed(ch: Channel, freq: number, q: number, type: BiquadFilterType, level: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource(); src.buffer = this.noise!; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = level;
    // slow amplitude movement so beds breathe
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07 + Math.random() * 0.05;
    const lg = ctx.createGain(); lg.gain.value = level * 0.35; lfo.connect(lg).connect(g.gain); lfo.start();
    src.connect(f).connect(g).connect(this.bus[ch]); src.start(0, Math.random() * 2);
    this.beds[ch] = g;
  }

  private bedSpatial(ch: Channel, freq: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource(); src.buffer = this.noise!; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = 1.4;
    const p = this.panner(0, 0, 0, 6, 60);
    src.connect(f).connect(g).connect(p).connect(this.bus[ch]); src.start();
    this.waterfallPanner = p;
  }

  panner(x: number, y: number, z: number, ref = 4, max = 80) {
    const p = this.ctx!.createPanner();
    p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.maxDistance = max; p.rolloffFactor = 1.1;
    p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z;
    return p;
  }

  setWaterfall(x: number, y: number, z: number) {
    if (!this.waterfallPanner) return;
    this.waterfallPanner.positionX.value = x; this.waterfallPanner.positionY.value = y; this.waterfallPanner.positionZ.value = z;
  }

  /** Listener follows the camera; ambience levels follow the world. */
  updateWorld(o: { pos: { x: number; y: number; z: number }; fwd: { x: number; y: number; z: number }; nearWater: number; raining: number; wind: number; night: number; indoor?: number }, dt: number) {
    const ctx = this.ctx; if (!ctx) return;
    const L = ctx.listener; const t = ctx.currentTime;
    if (L.positionX) {
      L.positionX.setTargetAtTime(o.pos.x, t, 0.05); L.positionY.setTargetAtTime(o.pos.y, t, 0.05); L.positionZ.setTargetAtTime(o.pos.z, t, 0.05);
      L.forwardX.setTargetAtTime(o.fwd.x, t, 0.05); L.forwardY.setTargetAtTime(o.fwd.y, t, 0.05); L.forwardZ.setTargetAtTime(o.fwd.z, t, 0.05);
    }
    // indoors (Phase 2 polish) the outdoor beds fall back behind the walls
    const out = 1 - 0.65 * (o.indoor ?? 0);
    this.beds.water?.gain.setTargetAtTime(o.nearWater * 0.5 * out, t, 0.5);
    this.beds.rain?.gain.setTargetAtTime(o.raining * 0.6 * (1 - 0.4 * (o.indoor ?? 0)), t, 1);
    this.beds.wind?.gain.setTargetAtTime((0.12 + o.wind * 0.3) * out, t, 1);
    // birdsong during daylight, crickets-like chirps at night are skipped for calm
    this.birdTimer -= dt;
    if (this.birdTimer < 0) {
      this.birdTimer = 1.5 + Math.random() * 5;
      if (o.night < 0.5 && o.raining < 0.5 && (o.indoor ?? 0) < 0.5) this.bird();
    }
  }

  private env(g: GainNode, t: number, a: number, peak: number, decay: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + decay);
  }

  private out(ch: Channel, pos?: { x: number; y: number; z: number }) {
    if (!pos) return this.bus[ch];
    const p = this.panner(pos.x, pos.y, pos.z, 5, 120); p.connect(this.bus[ch]);
    setTimeout(() => p.disconnect(), 15000);
    return p;
  }

  bird() {
    const ctx = this.ctx!; const t = ctx.currentTime;
    const n = 2 + Math.floor(Math.random() * 4); const base = 2600 + Math.random() * 1800;
    const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 2 - 1; pan.connect(this.bus.birds);
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      const st = t + i * (0.12 + Math.random() * 0.08);
      o.frequency.setValueAtTime(base, st);
      o.frequency.exponentialRampToValueAtTime(base * (1.2 + Math.random() * 0.4), st + 0.05);
      o.frequency.exponentialRampToValueAtTime(base * 0.9, st + 0.1);
      this.env(g, st, 0.01, 0.06, 0.1);
      o.connect(g).connect(pan); o.start(st); o.stop(st + 0.15);
    }
  }

  /** Large temple bell: inharmonic partials with long decay. */
  bell(pos?: { x: number; y: number; z: number }, size = 1) {
    if (!this.ctx) return;
    const ctx = this.ctx; const t = ctx.currentTime; const out = this.out('bell', pos);
    const f0 = 88 / size;
    const partials = [[0.5, 0.5, 14], [1, 0.9, 11], [1.19, 0.5, 9], [1.56, 0.4, 7], [2.0, 0.35, 6], [2.51, 0.25, 4], [3.01, 0.15, 3], [4.1, 0.08, 2]];
    // strike thump
    const thump = ctx.createBufferSource(); thump.buffer = this.noise!;
    const tf = ctx.createBiquadFilter(); tf.type = 'lowpass'; tf.frequency.value = 300;
    const tg = ctx.createGain(); this.env(tg, t, 0.005, 0.5, 0.25);
    thump.connect(tf).connect(tg).connect(out); thump.start(t); thump.stop(t + 0.4);
    for (const [r, a, d] of partials) {
      const o = ctx.createOscillator(); o.frequency.value = f0 * r * (1 + (Math.random() - 0.5) * 0.004);
      const g = ctx.createGain(); this.env(g, t, 0.01, a * 0.35, d * size);
      // beating (the characteristic "wow" of large bells)
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.8 + r * 0.3;
      const lg = ctx.createGain(); lg.gain.value = a * 0.08; lfo.connect(lg).connect(g.gain);
      o.connect(g).connect(out); o.start(t); o.stop(t + d * size + 0.5); lfo.start(t); lfo.stop(t + d * size + 0.5);
    }
  }

  /** Great temple drum (法鼓): a deep pitched thump with a short boom and a slap of the hide. */
  drum(pos?: { x: number; y: number; z: number }) {
    if (!this.ctx) return;
    const ctx = this.ctx; const t = ctx.currentTime; const out = this.out('bell', pos);
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.5);
    const g = ctx.createGain(); this.env(g, t, 0.004, 0.95, 1.4);
    const o2 = ctx.createOscillator(); o2.frequency.setValueAtTime(150, t); o2.frequency.exponentialRampToValueAtTime(96, t + 0.25);
    const g2 = ctx.createGain(); this.env(g2, t, 0.003, 0.35, 0.5);
    const n = ctx.createBufferSource(); n.buffer = this.noise!;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    const ng = ctx.createGain(); this.env(ng, t, 0.001, 0.45, 0.12);
    o.connect(g).connect(out); o2.connect(g2).connect(out); n.connect(lp).connect(ng).connect(out);
    o.start(t); o.stop(t + 1.8); o2.start(t); o2.stop(t + 0.7); n.start(t, Math.random()); n.stop(t + 0.2);
  }

  /** The guardian ward answering a blow: a low resonant hum, with a soft hiss of sparks. */
  ward(pos?: { x: number; y: number; z: number }, hums = 1) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime, hum = this.out('bell');
    if (hums) for (const [f, k] of [[55, 0.3], [82.4, 0.2], [110, 0.16], [164.8, 0.06]]) {
      const a = k * hums, o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a, t + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + 9);
      lfo.frequency.value = 2.1; lg.gain.value = a * 0.18; lfo.connect(lg).connect(g.gain);
      o.connect(g).connect(hum); o.start(t); o.stop(t + 9.2); lfo.start(t); lfo.stop(t + 9.2);
    }
    const n = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), ng = ctx.createGain(); n.buffer = this.noise!; n.loop = true;
    hp.type = 'bandpass'; hp.frequency.value = 5200; hp.Q.value = 0.8; ng.gain.setValueAtTime(0.0001, t); ng.gain.linearRampToValueAtTime(0.09, t + 0.2); ng.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
    n.connect(hp).connect(ng).connect(this.out('bell', pos)); n.start(t, Math.random()); n.stop(t + 3.4);
  }

  /** Small singing bowl / hand bell, used for meditation start/end. */
  bowl() {
    if (!this.ctx) return;
    const ctx = this.ctx; const t = ctx.currentTime;
    for (const [f, a, d] of [[523, 0.25, 6], [1410, 0.12, 4], [2560, 0.05, 2.5]]) {
      const o = ctx.createOscillator(); o.frequency.value = f;
      const g = ctx.createGain(); this.env(g, t, 0.01, a, d);
      o.connect(g).connect(this.bus.bell); o.start(t); o.stop(t + d + 0.2);
    }
  }

  /** An animal turning into a figure of light, or back: four soft glassy notes, up or down. */
  chime(pos?: { x: number; y: number; z: number }, rising = true) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime, out = this.out('bell', pos), notes = [784, 880, 1047, 1319]; if (!rising) notes.reverse();
    notes.forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; this.env(g, t + i * 0.17, 0.05, 0.07, 1.5); o.connect(g).connect(out); o.start(t + i * 0.17); o.stop(t + i * 0.17 + 1.8); });
  }

  /** Wooden fish (muyu / moktak): hollow wooden knock. */
  woodfish(pos?: { x: number; y: number; z: number }) {
    if (!this.ctx) return;
    const ctx = this.ctx; const t = ctx.currentTime; const out = this.out('woodfish', pos);
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(540, t + 0.08);
    const g = ctx.createGain(); this.env(g, t, 0.002, 0.7, 0.16);
    const o2 = ctx.createOscillator(); o2.frequency.value = 1240; const g2 = ctx.createGain(); this.env(g2, t, 0.001, 0.15, 0.05);
    const n = ctx.createBufferSource(); n.buffer = this.noise!;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 3;
    const ng = ctx.createGain(); this.env(ng, t, 0.001, 0.25, 0.03);
    o.connect(g).connect(out); o2.connect(g2).connect(out); n.connect(bp).connect(ng).connect(out);
    o.start(t); o.stop(t + 0.3); o2.start(t); o2.stop(t + 0.1); n.start(t, Math.random()); n.stop(t + 0.06);
  }

  /** Prayer bead click (two beads touching). */
  bead() {
    if (!this.ctx) return;
    const ctx = this.ctx; const t = ctx.currentTime;
    for (const [dt, f] of [[0, 3400], [0.035, 2900]]) {
      const o = ctx.createOscillator(); o.frequency.value = f + Math.random() * 200;
      const g = ctx.createGain(); this.env(g, t + dt, 0.001, 0.12, 0.04);
      o.connect(g).connect(this.bus.beads); o.start(t + dt); o.stop(t + dt + 0.08);
    }
  }

  /** Soft whoosh for prostrations / bows. */
  rustle() {
    if (!this.ctx) return;
    const ctx = this.ctx; const t = ctx.currentTime;
    const n = ctx.createBufferSource(); n.buffer = this.noise!;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.6;
    const g = ctx.createGain(); this.env(g, t, 0.25, 0.08, 0.6);
    n.connect(f).connect(g).connect(this.bus.beads); n.start(t, Math.random()); n.stop(t + 1);
  }

  /** Bamboo fortune sticks rattling in their cup: a burst of short dry clicks. */
  sticks() {
    if (!this.ctx) return;
    const ctx = this.ctx; const t = ctx.currentTime;
    for (let i = 0; i < 7; i++) {
      const st = t + i * 0.045 + Math.random() * 0.02;
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 1500 + Math.random() * 900;
      const g = ctx.createGain(); this.env(g, st, 0.001, 0.07, 0.03);
      o.connect(g).connect(this.bus.beads); o.start(st); o.stop(st + 0.06);
    }
  }

  /** Food pellets landing on water: a small pitched "plop" plus splash noise. */
  plop(pos?: { x: number; y: number; z: number }) {
    if (!this.ctx) return;
    const ctx = this.ctx; const t = ctx.currentTime; const out = this.out('water', pos);
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(380, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.06);
    const g = ctx.createGain(); this.env(g, t, 0.003, 0.25, 0.08);
    const n = ctx.createBufferSource(); n.buffer = this.noise!;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500;
    const ng = ctx.createGain(); this.env(ng, t, 0.002, 0.06, 0.12);
    o.connect(g).connect(out); n.connect(hp).connect(ng).connect(out);
    o.start(t); o.stop(t + 0.15); n.start(t, Math.random()); n.stop(t + 0.2);
  }

  /** A cat's purr: low rumbling noise pulsing about 25 times a second, in two soft breaths. */
  purr(pos?: { x: number; y: number; z: number }) {
    if (!this.ctx) return;
    const ctx = this.ctx; const t = ctx.currentTime; const out = this.out('birds', pos);
    const n = ctx.createBufferSource(); n.buffer = this.noise!; n.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
    const am = ctx.createGain(); am.gain.value = 0.5;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 25; const lg = ctx.createGain(); lg.gain.value = 0.5; lfo.connect(lg).connect(am.gain);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    for (const [s, e] of [[0, 1.1], [1.25, 2.4]]) { g.gain.exponentialRampToValueAtTime(0.5, t + s + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + e); }
    n.connect(lp).connect(am).connect(g).connect(out);
    n.start(t, Math.random()); n.stop(t + 2.5); lfo.start(t); lfo.stop(t + 2.5);
  }

  /** A puppy's happy little "arf arf". */
  yip(pos?: { x: number; y: number; z: number }) {
    if (!this.ctx) return;
    const ctx = this.ctx; const t = ctx.currentTime; const out = this.out('birds', pos);
    for (const dt of [0, 0.22]) {
      const o = ctx.createOscillator(); o.type = 'triangle';
      o.frequency.setValueAtTime(700, t + dt); o.frequency.exponentialRampToValueAtTime(1250, t + dt + 0.04); o.frequency.exponentialRampToValueAtTime(820, t + dt + 0.11);
      const g = ctx.createGain(); this.env(g, t + dt, 0.01, 0.18, 0.1);
      o.connect(g).connect(out); o.start(t + dt); o.stop(t + dt + 0.16);
    }
  }

  /** Small crunchy munching for a pet's treat. */
  munch(pos?: { x: number; y: number; z: number }) {
    if (!this.ctx) return;
    const ctx = this.ctx; const t = ctx.currentTime; const out = this.out('birds', pos);
    for (let i = 0; i < 6; i++) {
      const st = t + 0.3 + i * 0.32 + Math.random() * 0.05;
      const n = ctx.createBufferSource(); n.buffer = this.noise!;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400 + Math.random() * 600; bp.Q.value = 2;
      const g = ctx.createGain(); this.env(g, st, 0.003, 0.12, 0.05);
      n.connect(bp).connect(g).connect(out); n.start(st, Math.random()); n.stop(st + 0.08);
    }
  }

  /**
   * Synthesised chanting: a low male-voice drone shaped by vowel formants,
   * following a simple recitation contour, accompanied by wooden fish beats.
   * Clearly an instrumental evocation, not a recording of real monks.
   */
  startChant(tempo = 72) {
    if (!this.ctx || this.chantStop) return;
    const ctx = this.ctx;
    const out = ctx.createGain(); out.gain.value = 0; out.connect(this.bus.chanting);
    out.gain.setTargetAtTime(0.5, ctx.currentTime, 1.5);
    const voices: OscillatorNode[] = [];
    const formants = [[700, 1220, 2600], [450, 800, 2830], [300, 870, 2240], [550, 1770, 2490]]; // a o u e
    const filters: BiquadFilterNode[] = [];
    const sum = ctx.createGain(); sum.gain.value = 0.08;
    for (const det of [-6, 0, 5, 1200 - 3]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 110; o.detune.value = det;
      o.connect(sum); o.start(); voices.push(o);
    }
    for (let i = 0; i < 3; i++) {
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 8; f.frequency.value = formants[0][i];
      const g = ctx.createGain(); g.gain.value = [1, 0.6, 0.25][i];
      sum.connect(f).connect(g).connect(out); filters.push(f);
    }
    const beat = 60 / tempo;
    const contour = [0, 0, 0, 0, 2, 0, 0, -2, 0, 0, 0, 0, 3, 2, 0, 0];
    let step = 0;
    const id = setInterval(() => {
      const t = ctx.currentTime;
      const semis = contour[step % contour.length];
      const fq = 110 * Math.pow(2, semis / 12);
      voices.forEach((v) => v.frequency.setTargetAtTime(fq, t, 0.05));
      const vw = formants[(step * 3 + (step >> 2)) % formants.length];
      filters.forEach((f, i) => f.frequency.setTargetAtTime(vw[i], t, 0.04));
      // syllable articulation
      sum.gain.cancelScheduledValues(t); sum.gain.setValueAtTime(0.05, t); sum.gain.linearRampToValueAtTime(0.09, t + 0.06);
      this.woodfishTo(out === undefined ? undefined : this.bus.chanting);
      this.onChant?.(step);
      step++;
    }, beat * 1000);
    this.chantStop = () => {
      clearInterval(id);
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.6);
      setTimeout(() => { voices.forEach((v) => v.stop()); out.disconnect(); }, 3000);
      this.chantStop = undefined;
      this.onChant?.(-1);
    };
  }
  private woodfishTo(_bus?: AudioNode) { this.woodfish(); }
  stopChant() { this.chantStop?.(); }
  get chanting() { return !!this.chantStop; }

  /** Meditation pad: slowly evolving open-fifth drone with occasional bowl strikes. */
  startMusic() {
    if (!this.ctx || this.musicStop) return;
    const ctx = this.ctx;
    const out = ctx.createGain(); out.gain.value = 0; out.connect(this.bus.music);
    out.gain.setTargetAtTime(0.18, ctx.currentTime, 3);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(out);
    const notes = [130.81, 196.0, 261.63, 392.0, 293.66];
    const oscs = notes.map((f, i) => {
      const o = ctx.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = 0.2 / (i + 1);
      const l = ctx.createOscillator(); l.frequency.value = 0.03 + i * 0.017; const lg = ctx.createGain(); lg.gain.value = 0.08 / (i + 1);
      l.connect(lg).connect(g.gain); l.start();
      o.connect(g).connect(lp); o.start();
      return [o, l];
    }).flat();
    const id = setInterval(() => this.bowl(), 24000);
    this.musicStop = () => {
      clearInterval(id); out.gain.setTargetAtTime(0, ctx.currentTime, 1);
      setTimeout(() => { oscs.forEach((o) => o.stop()); out.disconnect(); }, 4000);
      this.musicStop = undefined;
    };
  }
  stopMusic() { this.musicStop?.(); }
  get music() { return !!this.musicStop; }
}
