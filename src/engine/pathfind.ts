// Grid path-finding for click-to-move and ritual approach walks.
// The walkable grid is rasterised once from the world's colliders, then A* (8-way,
// octile heuristic) finds a route and line-of-sight smoothing turns it into a few
// straight waypoints.
import type { Collider } from './types';

const CELL = 0.5;      // metres per cell
const CLEARANCE = 0.35; // a little under the avatar's 0.4 m collision radius, so doorways stay open
const MAX_EXPANSIONS = 120_000;

export class PathGrid {
  readonly n: number;
  private readonly half: number;
  private readonly blocked: Uint8Array;

  constructor(colliders: Collider[], worldRadius: number) {
    this.half = Math.ceil(worldRadius / CELL);
    this.n = this.half * 2 + 1;
    this.blocked = new Uint8Array(this.n * this.n);
    const R2 = (worldRadius - 0.5) ** 2;
    for (let j = 0; j < this.n; j++) for (let i = 0; i < this.n; i++) {
      const [x, z] = this.world(i, j);
      if (x * x + z * z > R2) this.blocked[j * this.n + i] = 1;
    }
    for (const c of colliders) this.rasterise(c);
  }

  private world(i: number, j: number): [number, number] { return [(i - this.half) * CELL, (j - this.half) * CELL]; }
  private cell(x: number, z: number): [number, number] { return [Math.round(x / CELL) + this.half, Math.round(z / CELL) + this.half]; }
  private inside(i: number, j: number) { return i >= 0 && j >= 0 && i < this.n && j < this.n; }
  isBlocked(i: number, j: number) { return !this.inside(i, j) || this.blocked[j * this.n + i] === 1; }

  private rasterise(c: Collider) {
    const ext = (c.r ?? Math.hypot(c.hw ?? 0, c.hd ?? 0)) + CLEARANCE;
    const [i0, j0] = this.cell(c.x - ext, c.z - ext), [i1, j1] = this.cell(c.x + ext, c.z + ext);
    const co = Math.cos(c.rot ?? 0), si = Math.sin(c.rot ?? 0);
    for (let j = Math.max(0, j0); j <= Math.min(this.n - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(this.n - 1, i1); i++) {
      const [x, z] = this.world(i, j), dx = x - c.x, dz = z - c.z;
      let hit = false;
      if (c.r) hit = dx * dx + dz * dz < (c.r + CLEARANCE) ** 2;
      else if (c.hw) {
        const lx = dx * co - dz * si, lz = dx * si + dz * co;
        hit = Math.abs(lx) < c.hw + CLEARANCE && Math.abs(lz) < c.hd! + CLEARANCE;
      }
      if (hit) this.blocked[j * this.n + i] = 1;
    }
  }

  /** Nearest free cell to (i, j) within a small search radius. */
  private nearestFree(i: number, j: number): [number, number] | null {
    if (!this.isBlocked(i, j)) return [i, j];
    for (let r = 1; r <= 8; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      if (!this.isBlocked(i + di, j + dj)) return [i + di, j + dj];
    }
    return null;
  }

  /** True when a straight walk between two points crosses no blocked cell. */
  clear(ax: number, az: number, bx: number, bz: number) {
    const d = Math.hypot(bx - ax, bz - az), steps = Math.ceil(d / (CELL * 0.5));
    for (let s = 1; s < steps; s++) {
      const t = s / steps, [i, j] = this.cell(ax + (bx - ax) * t, az + (bz - az) * t);
      if (this.isBlocked(i, j)) return false;
    }
    return true;
  }

  /**
   * Waypoints from start to goal (excluding the start), ending exactly at the goal
   * when it is reachable. Returns null when there is no route.
   */
  find(sx: number, sz: number, gx: number, gz: number): { x: number; z: number }[] | null {
    if (this.clear(sx, sz, gx, gz)) return [{ x: gx, z: gz }];
    const s = this.nearestFree(...this.cell(sx, sz)), g = this.nearestFree(...this.cell(gx, gz));
    if (!s || !g) return null;
    const n = this.n, start = s[1] * n + s[0], goal = g[1] * n + g[0];
    const gScore = new Float32Array(n * n).fill(Infinity);
    const came = new Int32Array(n * n).fill(-1);
    const closed = new Uint8Array(n * n);
    const heap = new MinHeap();
    const h = (k: number) => { const dx = Math.abs((k % n) - g[0]), dz = Math.abs(((k / n) | 0) - g[1]); return Math.max(dx, dz) + 0.4142 * Math.min(dx, dz); };
    gScore[start] = 0; heap.push(start, h(start));
    let expansions = 0, found = false;
    while (heap.size) {
      const k = heap.pop();
      if (k === goal) { found = true; break; }
      if (closed[k]) continue;
      closed[k] = 1;
      if (++expansions > MAX_EXPANSIONS) break;
      const ki = k % n, kj = (k / n) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const i = ki + di, j = kj + dj;
        if (this.isBlocked(i, j)) continue;
        if (di && dj && (this.isBlocked(ki + di, kj) || this.isBlocked(ki, kj + dj))) continue; // no corner cutting
        const nk = j * n + i, cost = gScore[k] + (di && dj ? 1.4142 : 1);
        if (cost < gScore[nk]) { gScore[nk] = cost; came[nk] = k; heap.push(nk, cost + h(nk)); }
      }
    }
    if (!found) return null;
    const cells: [number, number][] = [];
    for (let k = goal; k !== -1; k = came[k]) cells.push(this.world(k % n, (k / n) | 0));
    cells.reverse();
    // String-pulling: keep only the waypoints needed to stay clear of obstacles.
    const pts: { x: number; z: number }[] = [];
    let ax = sx, az = sz, idx = 0;
    while (idx < cells.length - 1) {
      let far = idx + 1;
      while (far + 1 < cells.length && this.clear(ax, az, cells[far + 1][0], cells[far + 1][1])) far++;
      pts.push({ x: cells[far][0], z: cells[far][1] });
      [ax, az] = cells[far]; idx = far;
    }
    const last = pts[pts.length - 1];
    if (!last || this.clear(last.x, last.z, gx, gz)) pts.push({ x: gx, z: gz });
    return pts;
  }
}

class MinHeap {
  private k: number[] = [];
  private p: number[] = [];
  get size() { return this.k.length; }
  push(key: number, pri: number) {
    const k = this.k, p = this.p; let i = k.length; k.push(key); p.push(pri);
    while (i > 0) { const up = (i - 1) >> 1; if (p[up] <= pri) break; k[i] = k[up]; p[i] = p[up]; i = up; }
    k[i] = key; p[i] = pri;
  }
  pop(): number {
    const k = this.k, p = this.p, top = k[0], lk = k.pop()!, lp = p.pop()!;
    if (k.length) {
      let i = 0; const len = k.length;
      for (;;) {
        let c = 2 * i + 1; if (c >= len) break;
        if (c + 1 < len && p[c + 1] < p[c]) c++;
        if (p[c] >= lp) break;
        k[i] = k[c]; p[i] = p[c]; i = c;
      }
      k[i] = lk; p[i] = lp;
    }
    return top;
  }
}
