import type { SoundEngine } from './audio';
import type { WaterBody } from './water';

// Phase 2 polish: deeper procedural ambience, Web Audio only (no recordings). Layers on top of the existing beds:
//  - a babbling trickle placed at the nearest pond or pool, with now-and-then droplet plinks   → 'water' channel
//  - leaves and bamboo stirring in gusts (stronger near the groves), hollow bamboo knocks      → 'wind' channel
//  - a soft room tone inside the halls, while the outdoor layers fall back                     → 'wind' channel
//  - creatures by time of day: dawn chorus (trills, cuckoo), daytime doves, sparse crickets
//    and a rare owl at night                                                                    → 'birds' channel
// It runs on its own 5 Hz timer (not the frame loop), so it keeps going while background playback is on.
// Nothing is scheduled while sound is muted, the master volume is zero or the audio context is suspended; a quiet
// room keeps only the gentlest layers (sparser calls, no knocks, no owl).

export interface AmbientInput {
  pos: { x: number; y: number; z: number };
  /** 0..1 fraction of the day (0 = midnight) */
  frac: number;
  night: number;
  raining: number;
  wind: number;
  indoor: boolean;
  quiet: boolean;
  water: WaterBody[];
  groves: { x: number; z: number; r: number }[];
}

type Phase = 'dawn' | 'day' | 'dusk' | 'night';
export const phaseOf = (frac: number): Phase => frac >= 0.2 && frac < 0.33 ? 'dawn' : frac < 0.7 && frac >= 0.33 ? 'day' : frac >= 0.7 && frac < 0.8 ? 'dusk' : 'night';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export class Ambience {
  /** for checks and the curious: what is running and what was heard */
  stats = {
    layers: [] as string[], ticks: 0, live: false, phase: 'day' as Phase, indoor: false, quiet: false,
    levels: { trickle: 0, rustle: 0, room: 0 },
    events: { drip: 0, knock: 0, trill: 0, cuckoo: 0, dove: 0, cricket: 0, owl: 0 },
  };
  private n?: {
    trickle: GainNode; tp: PannerNode; bands: BiquadFilterNode[];
    rustle: GainNode; rf: BiquadFilterNode; room: GainNode;
  };
  private timer = 0;
  private last = 0;
  private indoorK = 0;
  private gust = 0.6; private gustTo = 0.6; private gustIn = 0;
  private nextCall = 3; private nextCricket = 2; private nextOwl = 45;

  constructor(private s: SoundEngine, private input: () => AmbientInput | null) {}

  start() { if (!this.timer) this.timer = window.setInterval(() => this.tick(), 200); }
  stop() { clearInterval(this.timer); this.timer = 0; }

  private build(ctx: AudioContext) {
    const s = this.s, noise = s.noise!;
    const loop = (offset: number) => { const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true; src.start(0, offset); return src; };
    // trickle: two resonant bands whose pitch jumps about (babble), each with a slow random swell, through one panner
    const trickle = ctx.createGain(); trickle.gain.value = 0;
    const tp = s.panner(0, 0, 0, 3, 60); trickle.connect(tp).connect(s.bus.water);
    const bands: BiquadFilterNode[] = [];
    for (const [f, q, lvl] of [[700, 7, 0.9], [1500, 9, 0.55]] as const) {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
      const g = ctx.createGain(); g.gain.value = lvl;
      loop(Math.random() * 2).connect(bp).connect(g).connect(trickle); bands.push(bp);
    }
    // rustle: airy band-limited noise; its level and brightness follow the gusts
    const rf = ctx.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 2800; rf.Q.value = 0.6;
    const rustle = ctx.createGain(); rustle.gain.value = 0;
    loop(Math.random() * 2).connect(rf).connect(rustle).connect(s.bus.wind);
    // room tone: a low, soft hall air
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240; lp.Q.value = 0.3;
    const room = ctx.createGain(); room.gain.value = 0;
    loop(Math.random() * 2).connect(lp).connect(room).connect(s.bus.wind);
    this.n = { trickle, tp, bands, rustle, rf, room };
    this.stats.layers = ['trickle', 'rustle', 'roomTone', 'creatures'];
  }

  /** One step (normally every 200 ms). Public so checks can drive it. */
  tick() {
    const s = this.s, ctx = s.ctx;
    if (!ctx || !s.noise) return;
    const inp = this.input(); if (!inp) return;
    if (!this.n) this.build(ctx);
    const n = this.n!;
    const nowS = performance.now() / 1000, dt = this.last ? Math.min(2, nowS - this.last) : 0.2; this.last = nowS;
    const t = ctx.currentTime;
    this.stats.ticks++;
    this.indoorK += ((inp.indoor ? 1 : 0) - this.indoorK) * Math.min(1, dt * 1.5);
    const outdoor = 1 - 0.75 * this.indoorK, calm = inp.quiet ? 0.6 : 1;
    const phase = phaseOf(inp.frac);
    Object.assign(this.stats, { phase, indoor: inp.indoor, quiet: inp.quiet });

    // nearest still water (the waterfall has its own bed)
    let wb: WaterBody | null = null, wd = Infinity;
    for (const b of inp.water) { if (b.fall) continue; const d = Math.hypot(b.x - inp.pos.x, b.z - inp.pos.z) - b.r; if (d < wd) { wd = d; wb = b; } }
    const wProx = wb ? clamp01(1 - Math.max(0, wd) / 16) : 0;
    if (wb) {
      // sit the source on the shore nearest the listener
      const dx = inp.pos.x - wb.x, dz = inp.pos.z - wb.z, dl = Math.hypot(dx, dz) || 1, k = Math.min(dl, wb.r * 0.85) / dl;
      n.tp.positionX.setTargetAtTime(wb.x + dx * k, t, 0.3); n.tp.positionY.setTargetAtTime(wb.y, t, 0.3); n.tp.positionZ.setTargetAtTime(wb.z + dz * k, t, 0.3);
    }
    const trickle = 0.35 * wProx * outdoor * calm;
    n.trickle.gain.setTargetAtTime(trickle, t, 0.6);
    // groves: bamboo stirs louder near them
    let gProx = 0, grove: AmbientInput['groves'][number] | null = null;
    for (const g of inp.groves) { const p = clamp01(1 - Math.max(0, Math.hypot(g.x - inp.pos.x, g.z - inp.pos.z) - g.r) / 22); if (p > gProx) { gProx = p; grove = g; } }
    this.gustIn -= dt;
    if (this.gustIn <= 0) { this.gustIn = 1.8 + Math.random() * 3.5; this.gustTo = 0.35 + Math.random() * 0.9; }
    this.gust += (this.gustTo - this.gust) * Math.min(1, dt * 0.8);
    const rustle = (0.025 + 0.12 * gProx) * (0.35 + inp.wind) * this.gust * outdoor * calm;
    n.rustle.gain.setTargetAtTime(rustle, t, 0.8);
    n.rf.frequency.setTargetAtTime(2200 + this.gust * 1800, t, 0.8);
    const room = 0.07 * this.indoorK;
    n.room.gain.setTargetAtTime(room, t, 0.8);
    this.stats.levels = { trickle: +trickle.toFixed(3), rustle: +rustle.toFixed(3), room: +room.toFixed(3) };

    const live = ctx.state === 'running' && !s.prefs.muted && s.prefs.master > 0;
    this.stats.live = live;
    if (!live) return;
    // babble: the trickle's resonances hop about every few tens of milliseconds
    if (trickle > 0.005) n.bands.forEach((b, i) => { for (let k = 0; k < 5; k++) b.frequency.setValueAtTime((i ? 1100 : 480) + Math.random() * (i ? 900 : 520), t + k * 0.04); });
    // droplets near the water
    if (wb && wProx > 0.3 && Math.random() < dt * 1.6 * wProx * calm * outdoor) this.drip(wb);
    // bamboo knocks in a gust
    if (grove && !inp.quiet && gProx > 0.4 && inp.wind * this.gust > 0.25 && outdoor > 0.8 && Math.random() < dt * 0.7 * gProx) this.knock(grove);
    // creatures: none in the rain or indoors; a quiet room hears fewer and gentler ones
    if (inp.raining > 0.5 || this.indoorK > 0.5) return;
    const sparse = inp.quiet ? 2.5 : 1;
    this.nextCall -= dt; this.nextCricket -= dt; this.nextOwl -= dt;
    if (this.nextCall <= 0) {
      if (phase === 'dawn') { this.nextCall = (1.2 + Math.random() * 2.4) * sparse; if (Math.random() < 0.65 || inp.quiet) this.trill(); else this.cuckoo(); }
      else if (phase === 'day') { this.nextCall = (6 + Math.random() * 8) * sparse; if (Math.random() < 0.5) this.dove(); else this.trill(0.6); }
      else if (phase === 'dusk') { this.nextCall = (5 + Math.random() * 6) * sparse; this.dove(0.7); }
      else this.nextCall = 5;
    }
    if (phase === 'night' && inp.night > 0.6) {
      if (this.nextCricket <= 0) { this.nextCricket = (1 + Math.random() * 2.5) * sparse; this.cricket(); }
      if (this.nextOwl <= 0) { this.nextOwl = 50 + Math.random() * 70; if (!inp.quiet) this.owl(); }
    }
  }

  // ------------------------------------------------------------------ voices
  private env(g: GainNode, t: number, a: number, peak: number, decay: number) {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + decay);
  }
  private pan(ch: 'birds' | 'wind' | 'water', v = Math.random() * 1.6 - 0.8) {
    const p = this.s.ctx!.createStereoPanner(); p.pan.value = v; p.connect(this.s.bus[ch]); setTimeout(() => p.disconnect(), 6000); return p;
  }
  private at(ch: 'water' | 'wind', x: number, y: number, z: number) {
    const p = this.s.panner(x, y, z, 3, 50); p.connect(this.s.bus[ch]); setTimeout(() => p.disconnect(), 3000); return p;
  }

  /** a water droplet: a short sine "plink" that rises in pitch */
  private drip(b: WaterBody) {
    const ctx = this.s.ctx!, t = ctx.currentTime + Math.random() * 0.15;
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * b.r * 0.8;
    const out = this.at('water', b.x + Math.cos(a) * r, b.y, b.z + Math.sin(a) * r);
    const o = ctx.createOscillator(), g = ctx.createGain(), f = 650 + Math.random() * 700;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + 0.03);
    this.env(g, t, 0.002, 0.05 + Math.random() * 0.04, 0.07);
    o.connect(g).connect(out); o.start(t); o.stop(t + 0.12);
    this.stats.events.drip++;
  }

  /** two bamboo culms knocking together: hollow, woody, short */
  private knock(gr: { x: number; z: number; r: number }) {
    const ctx = this.s.ctx!, t = ctx.currentTime + Math.random() * 0.1;
    const out = this.at('wind', gr.x + (Math.random() - 0.5) * gr.r, 3, gr.z + (Math.random() - 0.5) * gr.r);
    const hits = Math.random() < 0.5 ? 1 : 2;
    for (let i = 0; i < hits; i++) {
      const st = t + i * (0.09 + Math.random() * 0.08), f = 380 + Math.random() * 380;
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f, st); o.frequency.exponentialRampToValueAtTime(f * 0.92, st + 0.06);
      const g = ctx.createGain(); this.env(g, st, 0.002, 0.07, 0.08);
      const o2 = ctx.createOscillator(); o2.frequency.value = f * 2.76; const g2 = ctx.createGain(); this.env(g2, st, 0.001, 0.02, 0.03);
      o.connect(g).connect(out); o2.connect(g2).connect(out); o.start(st); o.stop(st + 0.15); o2.start(st); o2.stop(st + 0.06);
    }
    this.stats.events.knock++;
  }

  /** a small songbird's trill: quick repeated rising notes */
  private trill(vol = 1) {
    const ctx = this.s.ctx!, t = ctx.currentTime + Math.random() * 0.2, out = this.pan('birds');
    const n = 5 + Math.floor(Math.random() * 6), base = 3000 + Math.random() * 1400, gap = 0.055 + Math.random() * 0.03;
    for (let i = 0; i < n; i++) {
      const st = t + i * gap, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(base * (1 + i * 0.012), st); o.frequency.exponentialRampToValueAtTime(base * 1.25, st + 0.03);
      this.env(g, st, 0.004, 0.03 * vol, 0.035);
      o.connect(g).connect(out); o.start(st); o.stop(st + 0.05);
    }
    this.stats.events.trill++;
  }

  /** a distant cuckoo: two soft falling notes */
  private cuckoo() {
    const ctx = this.s.ctx!, t = ctx.currentTime, out = this.pan('birds');
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; lp.connect(out);
    const f = 680 + Math.random() * 80;
    for (const [dt, ff] of [[0, f], [0.36, f * 0.81]] as const) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(ff * 1.02, t + dt); o.frequency.linearRampToValueAtTime(ff, t + dt + 0.08);
      g.gain.setValueAtTime(0.0001, t + dt); g.gain.exponentialRampToValueAtTime(0.045, t + dt + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.3);
      o.connect(g).connect(lp); o.start(t + dt); o.stop(t + dt + 0.32);
    }
    this.stats.events.cuckoo++;
  }

  /** a turtle dove's low "coo-COO-coo" */
  private dove(vol = 1) {
    const ctx = this.s.ctx!, t = ctx.currentTime, out = this.pan('birds');
    const f = 400 + Math.random() * 60;
    [[0, 0.7, 0.28], [0.38, 1, 0.42], [0.9, 0.6, 0.3]].forEach(([dt, a, len]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), st = t + dt;
      o.frequency.setValueAtTime(f * 0.94, st); o.frequency.linearRampToValueAtTime(f, st + len * 0.4); o.frequency.linearRampToValueAtTime(f * 0.9, st + len);
      g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(0.04 * a * vol, st + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, st + len);
      o.connect(g).connect(out); o.start(st); o.stop(st + len + 0.02);
    });
    this.stats.events.dove++;
  }

  /** a cricket's chirp: a few very soft high pulses */
  private cricket() {
    const ctx = this.s.ctx!, t = ctx.currentTime, out = this.pan('birds');
    const f = 4200 + Math.random() * 500, n = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      const st = t + i * 0.05, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f;
      this.env(g, st, 0.003, 0.012, 0.018); o.connect(g).connect(out); o.start(st); o.stop(st + 0.03);
    }
    this.stats.events.cricket++;
  }

  /** a far-off owl: "hoo ... hoo-hoo" */
  private owl() {
    const ctx = this.s.ctx!, t = ctx.currentTime, out = this.pan('birds');
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(out);
    [[0, 0.5], [0.85, 0.22], [1.15, 0.4]].forEach(([dt, len]) => {
      const st = t + dt, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(370, st); o.frequency.linearRampToValueAtTime(335, st + len);
      g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(0.05, st + 0.07); g.gain.exponentialRampToValueAtTime(0.0001, st + len);
      o.connect(g).connect(lp); o.start(st); o.stop(st + len + 0.02);
    });
    this.stats.events.owl++;
  }
}
