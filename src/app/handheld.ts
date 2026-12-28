import type { WebGLRenderer } from 'three';

// For phones and tablets: where the last visit ended, and a picture as sharp as the device can keep up with.

export interface Place { x: number; z: number; yaw: number; zone: string }
const PLACE = 't034.last', PROVEN = 't034.gfx', KEEP = 30 * 864e5;
export function rememberPlace(p: Place) { try { localStorage.setItem(PLACE, JSON.stringify({ ...p, at: Date.now() })); } catch { /* storage full or disabled */ } }
export function lastPlace(): Place | null {
  try { const p = JSON.parse(localStorage.getItem(PLACE) ?? 'null'); return p && [p.x, p.z, p.yaw].every(Number.isFinite) && typeof p.zone === 'string' && Date.now() - p.at < KEEP ? p : null; } catch { return null; }
}
export function proven() { try { return localStorage.getItem(PROVEN) === 'fast'; } catch { return false; } }
/** false stays false: a device that once proved too slow for shadows is not tried again until the visitor asks */
export function setProven(fast: boolean) { try { if (localStorage.getItem(PROVEN) !== 'slow') localStorage.setItem(PROVEN, fast ? 'fast' : 'slow'); } catch { /* storage disabled */ } }

/**
 * Phones have three pixels where a desktop has one. Drawing them all is what makes a phone hot, drawing too few looks
 * soft, and only trying shows what a device can do. One step sharper after four smooth seconds, one step softer after
 * three slow ones; a step that proved too much is not tried again during this visit.
 */
export class Sharpness {
  static STEPS = [0.75, 1, 1.25, 1.5, 1.75, 2];
  private i: number; private top: number; private good = 0; private bad = 0; private easy = 0;
  constructor(private r: Pick<WebGLRenderer, 'getPixelRatio' | 'setPixelRatio'>, max: number) {
    const S = Sharpness.STEPS; this.top = Math.max(1, S.filter((s) => s <= max).length - 1);
    const now = r.getPixelRatio(); this.i = Math.max(0, S.filter((s) => s <= now).length - 1);
  }
  get ratio() { return Sharpness.STEPS[this.i]; }
  /** once a second, with the pictures drawn in it. True once the device has been smooth at its sharpest for twenty seconds. */
  second(fps: number) {
    this.good = fps >= 54 ? this.good + 1 : 0; this.bad = fps < 27 ? this.bad + 1 : 0;
    if (this.bad >= 3 && this.i > 0) { this.top = Math.max(0, this.i - 1); this.set(this.i - 1); this.easy = 0; } else if (this.good >= 4 && this.i < this.top) this.set(this.i + 1);
    this.easy = this.good && this.i === this.top && this.ratio >= 1.5 ? this.easy + 1 : 0;
    return this.easy === 20;
  }
  private set(i: number) { this.i = i; this.good = this.bad = 0; this.r.setPixelRatio(Sharpness.STEPS[i]); }
}
