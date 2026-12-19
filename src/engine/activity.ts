import type { PoseId } from './types';

export interface ActivitySpec {
  id: string;
  title: string;
  /** seconds per counted repetition (bows, beads...) */
  interval?: number;
  /** stop automatically after this many repetitions */
  target?: number;
  /** stop automatically after this many seconds */
  duration?: number;
  pose: PoseId;
  /** pose by phase within a repetition, 0..1 */
  poseAt?: (phase: number) => PoseId;
  /** walk to a spot and face a point before starting */
  stand?: [number, number];
  face?: [number, number];
  /** user can tap to advance the count instead of waiting for the interval */
  manual?: boolean;
  onStart?: () => void;
  onTick?: (count: number) => void;
  onFrame?: (dt: number, elapsed: number) => void;
  onEnd?: (completed: boolean, count: number) => void;
  /** custom subtitle e.g. breathing guidance */
  status?: (elapsed: number, count: number) => string;
}

export type ActivityState = 'idle' | 'approach' | 'running' | 'paused';

/** Drives one ritual at a time. UI subscribes through onChange. */
export class ActivityRunner {
  spec: ActivitySpec | null = null;
  state: ActivityState = 'idle';
  count = 0;
  elapsed = 0;
  private acc = 0;
  onChange?: () => void;
  /** Called whenever any activity ends (completed or stopped), e.g. to award passport stamps. */
  onFinish?: (id: string, completed: boolean, count: number, elapsed: number) => void;

  constructor(private hooks: {
    walkTo: (x: number, z: number) => void;
    distTo: (x: number, z: number) => number;
    face: (x: number, z: number) => void;
    setPose: (p: PoseId) => void;
  }) {}

  start(spec: ActivitySpec) {
    if (this.spec) this.stop(false);
    this.spec = spec; this.count = 0; this.elapsed = 0; this.acc = 0;
    if (spec.stand && this.hooks.distTo(spec.stand[0], spec.stand[1]) > 0.9) {
      this.state = 'approach';
      this.hooks.walkTo(spec.stand[0], spec.stand[1]);
    } else this.begin();
    this.onChange?.();
  }

  private begin() {
    const s = this.spec!;
    this.state = 'running';
    if (s.face) this.hooks.face(s.face[0], s.face[1]);
    this.hooks.setPose(s.pose);
    s.onStart?.();
    this.onChange?.();
  }

  pause() { if (this.state === 'running') { this.state = 'paused'; this.hooks.setPose('idle'); this.onChange?.(); } }
  resume() { if (this.state === 'paused') { this.state = 'running'; this.hooks.setPose(this.spec!.pose); this.onChange?.(); } }

  /** Tap to advance one repetition (beads, wooden fish, bows). */
  advance() {
    if (this.state !== 'running' || !this.spec) return;
    this.acc = 0; this.tick();
  }

  stop(byUser = true) {
    const s = this.spec;
    if (!s) return;
    const completed = !byUser || (s.target !== undefined && this.count >= s.target);
    const wasRunning = this.state !== 'approach';
    this.spec = null; this.state = 'idle';
    this.hooks.setPose('idle');
    s.onEnd?.(completed, this.count);
    if (wasRunning) this.onFinish?.(s.id, completed, this.count, this.elapsed);
    this.onChange?.();
  }

  /** Called when the user moves on their own: cancels quietly. */
  interrupt() { if (this.spec) this.stop(true); }

  private tick() {
    const s = this.spec!;
    this.count++;
    s.onTick?.(this.count);
    if (s.target !== undefined && this.count >= s.target) { this.finish(); return; }
    this.onChange?.();
  }

  private finish() {
    const s = this.spec!;
    this.spec = null; this.state = 'idle';
    this.hooks.setPose('idle');
    s.onEnd?.(true, this.count);
    this.onFinish?.(s.id, true, this.count, this.elapsed);
    this.onChange?.();
  }

  update(dt: number) {
    const s = this.spec;
    if (!s) return;
    if (this.state === 'approach') {
      if (this.hooks.distTo(s.stand![0], s.stand![1]) < 0.9) this.begin();
      return;
    }
    if (this.state !== 'running') return;
    this.elapsed += dt;
    s.onFrame?.(dt, this.elapsed);
    if (s.interval) {
      this.acc += dt;
      if (s.poseAt) this.hooks.setPose(s.poseAt(Math.min(1, this.acc / s.interval)));
      if (this.acc >= s.interval && !s.manual) { this.acc -= s.interval; this.tick(); if (!this.spec) return; }
    }
    if (s.duration && this.elapsed >= s.duration) this.finish();
  }

  get progress() {
    const s = this.spec; if (!s) return 0;
    if (s.target) return this.count / s.target;
    if (s.duration) return this.elapsed / s.duration;
    return 0;
  }
}
