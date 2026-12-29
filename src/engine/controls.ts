import * as THREE from 'three';
import type { World } from './world';
import { PathGrid } from './pathfind';
import { cutaway } from './cutaway';
import { EYE, PITCH, SHOULDER, VIEW_DEFAULTS, cameraFov, zoomTo, type ViewMode, type ViewPrefs } from './view';

/** a camera position for a ritual: beside the visitor, looking at the space between them and what they are doing */
export interface Shot { at: [number, number]; side?: number; pitch?: number; dist?: number; up?: number }
type Glide = { from: number[]; to: number[]; t: number; secs: number; turn: boolean; zoom: boolean };

/**
 * Player locomotion and the camera. Keyboard, mouse and touch. All four views (first person, third person, wide and
 * bird's-eye) are one camera on an arm: only its length and height differ, so changing between them is a glide and
 * every view is kept out of walls by the same check.
 */
export class Controls {
  pos = new THREE.Vector3();
  yaw = 0;                // avatar facing
  /** the arm now wanted: rituals and close looks may set these; the visitor's own choice is in `view` */
  camYaw = 0; camPitch = PITCH.wide; dist = VIEW_DEFAULTS.wide;
  /** the visitor's choices (saved by src/app/home/camera.ts) */
  view: ViewPrefs = { ...VIEW_DEFAULTS, fov: {} };
  /** the visitor changed the view or the zoom */
  onView?: () => void;
  /** the camera had to change place at once (from above a roof to under it): soften it */
  onCut?: () => void;
  /** less movement: the device or the visitor asked for it */
  calm: () => boolean = () => false;
  private now: ViewMode = 'wide'; private was: Exclude<ViewMode, 'first'> = 'wide';
  /** the visitor's own tilt, to come back to after a framed scene */
  private ownPitch = PITCH.wide;
  /** the view is set for a scene; walking away gives the visitor's own view back */
  framed = false;
  private glide: Glide | null = null;
  /** the arm as drawn: eased, and never longer than the free space behind the visitor */
  private arm = VIEW_DEFAULTS.wide; private eyeY = SHOULDER; private yawNow = 0; private pitchNow = PITCH.wide; private snap = true;
  private vel = new THREE.Vector3(); private seen = 1;
  /** the point the camera looks at, from the visitor's feet: their shoulders, or lower and to one side for a small animal */
  readonly focus = new THREE.Vector3(0, SHOULDER, 0);
  /** the top of a tall statue to look up at (set by the zone the visitor is in) */
  gaze: THREE.Vector3 | null = null;
  private lift = 0;       // how far the camera is tilted up now (radians)
  speed = 0;
  enabled = true;
  locked = false;         // during seated rituals movement is ignored until the user moves
  onMoveIntent?: () => void;
  private keys = new Set<string>();
  private target: THREE.Vector3 | null = null;
  /** Remaining waypoints after `target` (path-finding). */
  private path: { x: number; z: number }[] = [];
  private grid: PathGrid | null = null;
  private joy = new THREE.Vector2();
  private drag: { x: number; y: number; moved: boolean; id: number } | null = null;
  private pinch = 0;
  private ray = new THREE.Raycaster();
  private marker: THREE.Mesh;
  autoPath: ((dt: number) => { x: number; z: number; yaw: number } | null) | null = null;

  constructor(private dom: HTMLElement, public camera: THREE.PerspectiveCamera, private world: World) {
    this.marker = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.4, 24), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.85, depthWrite: false }));
    this.marker.rotation.x = -Math.PI / 2; this.marker.visible = false;
    world.scene.add(this.marker);
    addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement).closest('input,textarea,select')) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'q', 'e'].includes(k)) {
        this.keys.add(k); this.target = null; this.intent(); e.preventDefault();
      }
      if (k === 'v') { this.setMode(this.firstPerson ? this.was : 'first'); this.onView?.(); }
      if (k === '+' || k === '=') this.zoom(0.88); if (k === '-') this.zoom(1.14);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => this.keys.clear());
    dom.addEventListener('pointerdown', (e) => {
      if (this.drag && e.pointerType === 'touch') { this.drag = null; return; } // second finger -> pinch
      this.drag = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
    });
    addEventListener('pointermove', (e) => {
      if (!this.drag || e.pointerId !== this.drag.id) return;
      const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) this.drag.moved = true;
      if (this.drag.moved) {
        this.look(dx, dy);
        this.drag.x = e.clientX; this.drag.y = e.clientY;
      }
    });
    addEventListener('pointerup', (e) => {
      if (this.drag && !this.drag.moved && e.target === dom && e.pointerId === this.drag.id) this.clickMove(e.clientX, e.clientY);
      if (e.pointerId === this.drag?.id) this.drag = null; // a thumb leaving the joystick does not end the other finger's drag
    });
    addEventListener('pointercancel', (e) => { if (e.pointerId === this.drag?.id) this.drag = null; });
    dom.addEventListener('wheel', (e) => { if (e.deltaY) this.zoom(1 + THREE.MathUtils.clamp(e.deltaY * (e.deltaMode ? 33 : 1), -100, 100) * 0.001); e.preventDefault(); }, { passive: false });
    dom.addEventListener('touchmove', (e) => {
      const q = e.targetTouches; // only fingers on the scene: a thumb on the joystick is not half of a pinch
      if (q.length === 2) {
        const d = Math.max(20, Math.hypot(q[0].clientX - q[1].clientX, q[0].clientY - q[1].clientY));
        if (this.pinch) this.zoom(this.pinch / d);
        this.pinch = d; e.preventDefault();
      }
    }, { passive: false });
    dom.addEventListener('touchend', () => (this.pinch = 0));
  }

  private intent() { this.autoPath = null; this.onMoveIntent?.(); if (this.framed) this.release(); }

  // ------------------------------------------------------------------ the four views
  get mode() { return this.now; }
  /** photo mode, the garden and older settings speak only of first person or not */
  get firstPerson() { return this.now === 'first'; }
  set firstPerson(on: boolean) { if (on !== this.firstPerson) this.setMode(on ? 'first' : this.was); }
  /** change the view: the visitor stays where they are, facing the same way */
  setMode(m: ViewMode) {
    if (this.now !== 'first') this.was = this.now; if (m !== 'first') this.was = m;
    this.now = this.view.mode = m; this.framed = false; this.ownPitch = PITCH[m];
    this.glideTo({ pitch: PITCH[m], dist: m === 'first' ? this.view[this.was] : this.view[m] }, 0.8);
  }
  /** nearer or further by a factor; in the walking views this passes from third person to wide without a step */
  zoom(k: number) { if (!this.firstPerson && this.enabled) this.setDistance(this.dist * k); }
  setDistance(d: number) {
    if (this.firstPerson) return; const z = zoomTo(this.now, d);
    if (z.mode !== 'first') { this.view[z.mode] = z.dist; this.now = this.was = this.view.mode = z.mode; }
    this.dist = z.dist; this.framed = false; if (this.glide) this.glide.zoom = false; this.onView?.();
  }
  /** a drag of the finger or the mouse */
  private look(dx: number, dy: number) {
    this.camYaw -= dx * 0.006 * this.view.sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004 * this.view.sens, this.firstPerson ? -1.35 : this.now === 'bird' ? 0.45 : -0.35, 1.35);
    if (this.glide) this.glide.turn = false; if (!this.framed) this.ownPitch = this.camPitch;
  }
  /** the camera's angle for this screen, held upright or sideways */
  fit(w = innerWidth, h = innerHeight) { this.camera.aspect = w / h; this.camera.fov = cameraFov(this.view, w, h, 12 * this.tight); this.camera.updateProjectionMatrix(); }
  /** set the view for a scene; the visitor's own comes back when they walk on */
  frame(c: { yaw?: number; pitch?: number; dist?: number }) {
    if (c.pitch !== undefined || c.dist !== undefined) this.framed = true; this.glide = null;
    if (c.yaw !== undefined) this.camYaw = c.yaw; if (c.pitch !== undefined) this.camPitch = c.pitch; if (c.dist !== undefined) this.dist = c.dist;
  }
  /** back to the visitor's own view */
  release(secs = 1) {
    if (!this.framed) return; this.framed = false;
    this.glideTo({ pitch: this.ownPitch, dist: this.firstPerson ? this.view[this.was] : this.view[this.now as 'wide'], focus: [0, SHOULDER, 0] }, secs); this.shooting = false;
  }
  /** a ritual seen from the side with the most room; the visitor and what they do are both in the picture */
  shot(o: Shot) {
    const p = this.pos, dx = o.at[0] - p.x, dz = o.at[1] - p.z, far = Math.hypot(dx, dz) || 1, facing = Math.atan2(dx, dz), up = o.up ?? 1.1, tall = this.camera.aspect < 0.8 ? 1.3 : 1;
    const pitch = o.pitch ?? 0.22, want = (o.dist ?? THREE.MathUtils.clamp(far * 0.8 + 2.4, 3, 7.5)) * tall, mid = Math.min(0.5 * far, 1.5) / far, fx = dx * mid, fz = dz * mid, side = o.side ?? 0.7;
    const f = new THREE.Vector3(p.x + fx, p.y + up, p.z + fz); let best = -Infinity, yaw = facing + Math.PI;
    for (const a of [side, -side, side * 0.6, -side * 0.6, side * 1.5, -side * 1.5, 0]) {
      const y = facing + Math.PI + a, turn = Math.abs(Math.atan2(Math.sin(y - this.camYaw), Math.cos(y - this.camYaw))), k = Math.min(1, this.space(f, this.dir(y, pitch), want) / want) - turn * 0.06 - Math.abs(Math.abs(a) - side) * 0.12;
      if (k > best) { best = k; yaw = y; }
    }
    this.framed = this.shooting = true; this.glideTo({ yaw, pitch, dist: want, focus: [fx, up, fz] }, 1.2);
  }
  private shooting = false;
  /** 0 to 1: how far a small room holds the wide view back. The angle opens a little instead, so that wide stays wide */
  private tight = 0;
  private glideTo(o: { yaw?: number; pitch: number; dist: number; focus?: [number, number, number] }, secs: number) {
    const f = this.focus, y = o.yaw === undefined ? this.camYaw : this.camYaw + Math.atan2(Math.sin(o.yaw - this.camYaw), Math.cos(o.yaw - this.camYaw));
    const to = [y, o.pitch, o.dist, ...(o.focus ?? [f.x, f.y, f.z])]; this.glide = { from: [this.camYaw, this.camPitch, this.dist, f.x, f.y, f.z], to, t: 0, secs: this.calm() ? 0 : secs, turn: true, zoom: true };
    if (this.calm()) this.stepGlide(0);
  }
  private stepGlide(dt: number) {
    const g = this.glide; if (!g) return; g.t += dt; const u = g.secs ? Math.min(1, g.t / g.secs) : 1, k = u * u * (3 - 2 * u), v = g.from.map((a, i) => a + (g.to[i] - a) * k);
    if (g.turn) { if (g.to[0] !== g.from[0]) this.camYaw = v[0]; this.camPitch = v[1]; } if (g.zoom) this.dist = v[2]; this.focus.set(v[3], v[4], v[5]); if (u >= 1) this.glide = null;
  }
  /** be there at once (after a journey, or for a picture) */
  settle() { while (this.glide) this.stepGlide(9); this.snap = true; }
  /** whether the visitor's own figure is drawn: not from inside their head, nor with the camera pressed against it */
  get selfVisible() { return this.seen > 0.75; }

  private dir(yaw: number, pitch: number) { return new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); }
  /** free space from `f` along `dir`: against the temple itself, or until that is known against the outlines of the halls */
  private space(f: THREE.Vector3, dir: THREE.Vector3, max: number, hall = true) {
    const ray = new THREE.Ray(f, dir), hit = new THREE.Vector3(), room = this.world.interiorAt(f); let d = max;
    // inside a hall the camera stays in the hall: backing out of the door would put the name board in front of everything
    if (hall && room && ray.intersectBox(room, hit)) d = Math.min(d, Math.max(0.4, hit.distanceTo(f) - 0.4));
    if (this.world.solids.ready) return this.world.solids.free(f, dir, d);
    if (!room) for (const box of this.world.occluders) if (ray.intersectBox(box, hit)) d = Math.min(d, Math.max(0.4, hit.distanceTo(f) - 0.4));
    return d;
  }
  private updateCamera(dt: number) {
    this.stepGlide(dt);
    const first = this.firstPerson && !this.shooting, cut = this.snap || this.calm(), ease = (rate: number) => (cut ? 1 : Math.min(1, dt * rate));
    const turn = this.view.smooth && !cut ? Math.min(1, dt * 16) : 1; const dy = this.camYaw - this.yawNow; this.yawNow = Math.abs(dy) > 7 ? this.camYaw : this.yawNow + dy * turn; this.pitchNow += (this.camPitch - this.pitchNow) * turn;
    // held close by a small room, look over the visitor's head and not at the back of it
    const over = first || this.framed ? 0 : 0.45 * THREE.MathUtils.clamp((3.6 - this.arm) / 1.6, 0, 1); this.eyeY += ((first ? EYE : this.focus.y + over) - this.eyeY) * ease(first ? 7 : 4);
    const f = new THREE.Vector3(this.pos.x + (first ? 0 : this.focus.x), this.pos.y + this.eyeY, this.pos.z + (first ? 0 : this.focus.z));
    // below the horizon the arm stays level and the view tilts up instead: to look at a roof without lying on the ground
    const arm = first ? this.pitchNow : Math.max(0.05, this.pitchNow), dir = this.dir(this.yawNow, arm);
    let want = first ? 0 : this.dist;
    // a wall that the next steps would bring behind the visitor: start coming closer now, not all at once
    const open = this.now === 'bird' && !this.framed && this.world.solids.ready && !this.world.interiorAt(f); // high above, a gate or a pavilion is only something to look past
    if (want && !open) {
      want = Math.min(want, Math.max(0.4, this.space(f, dir, want)));
      if (this.speed > 0.5 && !cut) for (const t of [0.3, 0.6, 0.9]) want = Math.min(want, Math.max(1.6, this.space(f.clone().addScaledVector(this.vel, t), dir, want)));
    }
    const step = (want - this.arm) * ease(want < this.arm ? 9 : 3), most = cut || this.glide ? Infinity : dt * Math.max(want < this.arm ? 14 : 8, this.dist * 1.2); // no lurch: a steady pace at the most
    this.arm += THREE.MathUtils.clamp(step, -most, most); if (Math.abs(want - this.arm) < 0.01) this.arm = want;
    if (open) { const at = (d: number) => this.world.solids.roomy(f.x + dir.x * d, f.y + dir.y * d, f.z + dir.z * d); while (this.arm < 60 && !at(this.arm)) this.arm += 0.2; }
    else if (this.arm > 0.02) {
      const free = this.space(f, dir, this.arm, !this.world.solids.ready || cut); // never through anything solid
      if (this.arm - free > 3 && !this.snap) this.onCut?.(); this.arm = Math.min(this.arm, free);
    }
    const tight = this.now === 'wide' && !this.framed ? THREE.MathUtils.clamp(1.25 * (1 - this.arm / this.dist), 0, 1) : 0, was = this.tight;
    this.tight += (tight - this.tight) * (cut ? 1 : Math.min(1, dt * 1.6)); if (Math.abs(tight - this.tight) < 0.01) this.tight = tight; if (this.tight !== was) this.fit();
    this.snap = false; this.seen = this.arm;
    const c = this.camera.position.copy(f).addScaledVector(dir, this.arm), floor = this.world.groundY(c.x, c.z) + (this.arm > 1 ? 0.5 : 0.35); if (!first && c.y < floor) c.y = floor;
    let down = this.arm > 0.4 ? Math.atan2(c.y - f.y, Math.hypot(c.x - f.x, c.z - f.z)) : arm;
    if (!first) {
      // the visitor a little below the middle: less paving, more temple
      const fov = THREE.MathUtils.degToRad(this.camera.fov), feet = this.focus.y / (2 * Math.max(1, this.arm) * Math.tan(fov / 2)); // how far below the middle they stand, as a part of the picture
      const low = innerHeight < 520 ? 0.12 : 0.25; // on a phone held sideways the lower half belongs to the buttons
      const rise = this.framed || this.arm < 1.5 ? 0 : fov * THREE.MathUtils.clamp(low - feet, -0.1, 0.1) * (1 - THREE.MathUtils.smoothstep(arm, 0.5, 0.9)), most = fov * Math.max(0.04, low + 0.09 - feet);
      this.lift += (Math.max(Math.min(this.gazeLift(f), most), rise) - this.lift) * ease(4); down -= this.lift + (arm - this.pitchNow) * 1.8;
    } else this.lift = 0;
    down = THREE.MathUtils.clamp(down, -1.4, 1.4); this.camera.up.set(0, 1, 0); // the horizon is always level
    this.camera.lookAt(c.x - Math.sin(this.yawNow) * Math.cos(down), c.y - Math.sin(down), c.z - Math.cos(this.yawNow) * Math.cos(down));
    cutaway(this.camera, this.arm > 1 ? f : null);
  }

  setJoystick(x: number, y: number) { this.joy.set(x, y); if (this.joy.lengthSq() > 0.01) { this.target = null; this.intent(); } }

  /** The world's obstacles changed (a garden was rearranged): plan the next route on a fresh map. */
  obstaclesChanged() { this.grid = null; }
  /** Asked first about every tap on the scene (screen position); true means the tap was for something else than walking. */
  onTap: ((cx: number, cy: number) => boolean) | null = null;

  /** Programmatic walk (rituals, map): does not count as the user taking control. */
  walkTo(x: number, z: number) { this.route(x, z); this.autoPath = null; }
  /** The ground changed (a garden appeared or went): plan the next walk round what is there now. */
  regrid() { this.grid = null; }
  /** True while a click-to-move or scripted walk is still under way. */
  moving() { return this.target !== null; }

  /** Plan a route around obstacles to (x, z); falls back to a straight line. */
  private route(x: number, z: number) {
    this.grid ??= new PathGrid(this.world.colliders, this.world.cfg.worldRadius);
    const pts = this.grid.find(this.pos.x, this.pos.z, x, z) ?? [{ x, z }];
    const first = pts.shift()!;
    this.target = new THREE.Vector3(first.x, 0, first.z);
    this.path = pts;
  }

  /** how far (radians) to tilt up so the statue's crown sits below the top bar; 0 when looking elsewhere or steeply down */
  private gazeLift(focus: THREE.Vector3) {
    if (!this.gaze) return 0;
    const c = this.camera.position, gx = this.gaze.x - c.x, gz = this.gaze.z - c.z, d = Math.hypot(gx, gz) || 1;
    const facing = (-Math.sin(this.camYaw) * gx - Math.cos(this.camYaw) * gz) / d;
    const w = THREE.MathUtils.smoothstep(facing, 0.55, 0.9) * (1 - THREE.MathUtils.smoothstep(this.camPitch, 0.5, 0.9));
    const now = Math.atan2(focus.y - c.y, Math.hypot(focus.x - c.x, focus.z - c.z)), want = Math.atan2(this.gaze.y - c.y, d) - THREE.MathUtils.degToRad(this.camera.fov) * 0.33;
    return w * THREE.MathUtils.clamp(want - now, 0, 0.75);
  }

  teleport(x: number, z: number, yaw: number) { this.pos.set(x, this.world.groundY(x, z), z); this.yaw = yaw; this.camYaw = yaw + Math.PI; if (this.framed) this.release(0); this.settle(); this.target = null; this.marker.visible = false; }

  private clickMove(cx: number, cy: number) {
    if (!this.enabled) return;
    if (this.onTap?.(cx, cy)) return;
    const r = this.dom.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), this.camera);
    const targets = this.world.scene.children.filter((o) => o.name === 'terrain' || o.name === 'static');
    const hit = this.ray.intersectObjects(targets, true)[0];
    if (!hit || hit.distance > 120) return;
    this.route(hit.point.x, hit.point.z);
    this.marker.position.copy(hit.point).add(new THREE.Vector3(0, 0.06, 0));
    this.marker.visible = true;
    this.intent();
  }

  update(dt: number) {
    let mx = 0, mz = 0; const x0 = this.pos.x, z0 = this.pos.z;
    if (this.enabled) {
      if (this.keys.has('w') || this.keys.has('arrowup')) mz += 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) mz -= 1;
      if (this.keys.has('a')) mx -= 1;
      if (this.keys.has('d')) mx += 1;
      if (this.keys.has('arrowleft') || this.keys.has('q')) this.camYaw += dt * 1.8 * this.view.sens;
      if (this.keys.has('arrowright') || this.keys.has('e')) this.camYaw -= dt * 1.8 * this.view.sens;
      mx += this.joy.x; mz += this.joy.y;
    }
    const maxSpeed = 4.2;
    let vx = 0, vz = 0;
    const auto = this.autoPath?.(dt);
    if (auto) {
      const d = Math.hypot(auto.x - this.pos.x, auto.z - this.pos.z);
      this.speed = d / Math.max(dt, 1e-3);
      this.pos.x = auto.x; this.pos.z = auto.z; this.yaw = auto.yaw;
    } else if (mx || mz) {
      const len = Math.min(1, Math.hypot(mx, mz));
      const a = Math.atan2(mx, mz);
      // camera forward is (-sin camYaw, -cos camYaw)
      const dir = this.camYaw + Math.PI - a;
      vx = Math.sin(dir) * len * maxSpeed; vz = Math.cos(dir) * len * maxSpeed;
      this.target = null; this.marker.visible = false;
    } else if (this.target) {
      let dx = this.target.x - this.pos.x, dz = this.target.z - this.pos.z, d = Math.hypot(dx, dz);
      while (this.path.length && d < 0.6) { // reached a waypoint: head for the next one
        const nx = this.path.shift()!; this.target.set(nx.x, 0, nx.z);
        dx = nx.x - this.pos.x; dz = nx.z - this.pos.z; d = Math.hypot(dx, dz);
      }
      if (d < 0.3) { this.target = null; this.marker.visible = false; }
      else { const s = Math.min(maxSpeed, this.path.length ? maxSpeed : d * 3); vx = (dx / d) * s; vz = (dz / d) * s; }
    }
    if (!auto) {
      if (vx || vz) {
        // move in small sub-steps so slow devices (large frames) slide along corners instead of snagging
        const steps = Math.max(1, Math.ceil((Math.hypot(vx, vz) * dt) / 0.12));
        const tryMove = (ux: number, uz: number) => {
          let x = this.pos.x, z = this.pos.z;
          for (let i = 0; i < steps; i++) [x, z] = this.world.collide(x + (ux * dt) / steps, z + (uz * dt) / steps);
          return [x, z] as const;
        };
        let [cx, cz] = tryMove(vx, vz);
        let moved = Math.hypot(cx - this.pos.x, cz - this.pos.z);
        // wedged in a corner between two walls: slide along one axis
        if (this.target && moved < 0.002) {
          // slide at full walking speed along one axis (the target's sideways component can be tiny)
          const sp = Math.hypot(vx, vz), sxv = Math.sign(vx) * sp, szv = Math.sign(vz) * sp;
          const order: [number, number][] = Math.abs(vx) > Math.abs(vz) ? [[sxv, 0], [0, szv]] : [[0, szv], [sxv, 0]];
          for (const [ux, uz] of order) {
            if (!ux && !uz) continue;
            const [sx, sz] = tryMove(ux, uz); const m = Math.hypot(sx - this.pos.x, sz - this.pos.z);
            if (m >= 0.002) { cx = sx; cz = sz; moved = m; break; }
          }
        }
        if (this.target && moved < 0.002) {
          // blocked: try the next waypoint before giving up
          const nx = this.path.shift();
          if (nx) this.target.set(nx.x, 0, nx.z);
          else { this.target = null; this.path = []; this.marker.visible = false; }
        }
        this.pos.x = cx; this.pos.z = cz;
        this.speed = moved / dt;
        const want = Math.atan2(vx, vz);
        let diff = want - this.yaw; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        this.yaw += diff * Math.min(1, dt * 10);
      } else this.speed = 0;
    }
    const gy = this.world.groundY(this.pos.x, this.pos.z);
    this.pos.y += (gy - this.pos.y) * Math.min(1, dt * 12);
    if (dt > 0) this.vel.set((this.pos.x - x0) / dt, 0, (this.pos.z - z0) / dt).clampLength(0, 6);
    this.updateCamera(dt);
  }
}
