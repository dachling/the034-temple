import * as THREE from 'three';
import type { World } from './world';
import { PathGrid } from './pathfind';

/** Player locomotion + orbit / first-person camera. Keyboard, mouse and touch. */
export class Controls {
  pos = new THREE.Vector3();
  yaw = 0;                // avatar facing
  camYaw = 0; camPitch = 0.32; dist = 7;
  firstPerson = false;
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
      if (k === 'v') this.firstPerson = !this.firstPerson;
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
        this.camYaw -= dx * 0.006;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004, this.firstPerson ? -0.8 : 0.05, 1.3);
        this.drag.x = e.clientX; this.drag.y = e.clientY;
      }
    });
    addEventListener('pointerup', (e) => {
      if (this.drag && !this.drag.moved && e.target === dom && e.pointerId === this.drag.id) this.clickMove(e.clientX, e.clientY);
      this.drag = null;
    });
    dom.addEventListener('wheel', (e) => { this.dist = THREE.MathUtils.clamp(this.dist * (1 + Math.sign(e.deltaY) * 0.1), 2.5, 30); e.preventDefault(); }, { passive: false });
    dom.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2) {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (this.pinch) this.dist = THREE.MathUtils.clamp(this.dist * (this.pinch / d), 2.5, 30);
        this.pinch = d; e.preventDefault();
      }
    }, { passive: false });
    dom.addEventListener('touchend', () => (this.pinch = 0));
  }

  private intent() { this.autoPath = null; this.onMoveIntent?.(); }

  setJoystick(x: number, y: number) { this.joy.set(x, y); if (this.joy.lengthSq() > 0.01) { this.target = null; this.intent(); } }

  /** Programmatic walk (rituals, map): does not count as the user taking control. */
  walkTo(x: number, z: number) { this.route(x, z); this.autoPath = null; }

  /** Plan a route around obstacles to (x, z); falls back to a straight line. */
  private route(x: number, z: number) {
    this.grid ??= new PathGrid(this.world.colliders, this.world.cfg.worldRadius);
    const pts = this.grid.find(this.pos.x, this.pos.z, x, z) ?? [{ x, z }];
    const first = pts.shift()!;
    this.target = new THREE.Vector3(first.x, 0, first.z);
    this.path = pts;
  }

  teleport(x: number, z: number, yaw: number) { this.pos.set(x, this.world.groundY(x, z), z); this.yaw = yaw; this.camYaw = yaw + Math.PI; this.target = null; this.marker.visible = false; }

  private clickMove(cx: number, cy: number) {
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
    let mx = 0, mz = 0;
    if (this.enabled) {
      if (this.keys.has('w') || this.keys.has('arrowup')) mz += 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) mz -= 1;
      if (this.keys.has('a')) mx -= 1;
      if (this.keys.has('d')) mx += 1;
      if (this.keys.has('arrowleft') || this.keys.has('q')) this.camYaw += dt * 2;
      if (this.keys.has('arrowright') || this.keys.has('e')) this.camYaw -= dt * 2;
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
        const nx = this.pos.x + vx * dt, nz = this.pos.z + vz * dt;
        const [cx, cz] = this.world.collide(nx, nz);
        const moved = Math.hypot(cx - this.pos.x, cz - this.pos.z);
        if (this.target && moved < 0.002) { this.target = null; this.path = []; this.marker.visible = false; } // blocked
        this.pos.x = cx; this.pos.z = cz;
        this.speed = moved / dt;
        const want = Math.atan2(vx, vz);
        let diff = want - this.yaw; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        this.yaw += diff * Math.min(1, dt * 10);
      } else this.speed = 0;
    }
    const gy = this.world.groundY(this.pos.x, this.pos.z);
    this.pos.y += (gy - this.pos.y) * Math.min(1, dt * 12);
    // camera
    if (this.firstPerson) {
      const eye = this.pos.clone().add(new THREE.Vector3(0, 1.55, 0));
      this.camera.position.copy(eye);
      const look = new THREE.Vector3(-Math.sin(this.camYaw) * Math.cos(this.camPitch), -Math.sin(this.camPitch), -Math.cos(this.camYaw) * Math.cos(this.camPitch));
      this.camera.lookAt(eye.add(look));
    } else {
      const off = new THREE.Vector3(Math.sin(this.camYaw) * Math.cos(this.camPitch), Math.sin(this.camPitch), Math.cos(this.camYaw) * Math.cos(this.camPitch)).multiplyScalar(this.dist);
      const focus = this.pos.clone().add(new THREE.Vector3(0, 1.3, 0));
      // keep the camera out of buildings: shorten the boom at the first wall/roof it would cross
      let dist = this.dist;
      const ray = new THREE.Ray(focus, off.clone().normalize());
      const hit = new THREE.Vector3();
      const room = this.world.interiorAt(focus);
      for (const box of room ? [room] : this.world.occluders) {
        if (!ray.intersectBox(box, hit)) continue;
        const d = hit.distanceTo(focus);
        if (d < dist) dist = Math.max(1.2, d - 0.4);
      }
      const want = focus.clone().addScaledVector(off.normalize(), dist);
      const gy2 = this.world.groundY(want.x, want.z) + 0.6;
      if (want.y < gy2) want.y = gy2;
      this.camera.position.lerp(want, Math.min(1, dt * 10));
      this.camera.lookAt(focus);
    }
  }
}
