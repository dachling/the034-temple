import * as THREE from 'three';
import { Solids } from './solids';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BUILDERS, M, WORLD_SPACE, buildStructure, swayUniform, type Built } from './architecture';
import { LEGEND_BUILDERS, LEGEND_WORLD_SPACE, VIEWER, vcPrep } from './legends';
import { FOLIAGE_BUILDERS } from './foliage';
import { MAINHALL_BUILDERS } from './mainhall';
import type { InteriorLook } from './architecture';
import { HIDDEN_BUILDERS } from './hidden';
Object.assign(BUILDERS, HIDDEN_BUILDERS); WORLD_SPACE.add('hiddenPlaces');
import { HALL_BUILDERS } from './halls';
Object.assign(BUILDERS, HALL_BUILDERS); // WD-05 halls: Ksitigarbha, arhats, drum tower & drum, hall furnishings
import { GARDEN_BUILDERS } from './garden';
Object.assign(BUILDERS, GARDEN_BUILDERS); WORLD_SPACE.add('meritGarden'); // Phase 5: the Field of Merit garden
import { SANCTUARY_BUILDERS } from './sanctuary';
Object.assign(BUILDERS, SANCTUARY_BUILDERS); WORLD_SPACE.add('sanctuary'); // the visitor's own garden: its walls and moon gate
import { COOP_BUILDERS } from './coop';
Object.assign(BUILDERS, COOP_BUILDERS); // Phase 6: the 共燃心灯 lamp stand (static) and its flames (live)

Object.assign(BUILDERS, LEGEND_BUILDERS, FOLIAGE_BUILDERS, MAINHALL_BUILDERS);
WORLD_SPACE.add('gardenTrees');
for (const k of LEGEND_WORLD_SPACE) WORLD_SPACE.add(k);
import { buildDistantMountains, buildTerrain, depressions, heightAt, pads } from './terrain';
import { Tex } from './textures';
import { WX_UNIFORMS, WeatherFx, buildLotusBloom, leafPalette, weatherPatch } from './weather';
import { Atmosphere, type FireflyPlace } from './atmosphere';
import { Fauna, type FaunaGroup } from './fauna';
import type { Collider, Quality, Season, TempleConfig, TimeMode, Weather } from './types';

const WHITE = new THREE.Color(0xffffff);

export interface WorldSettings { quality: Quality; season: Season; weather: Weather; time: TimeMode }

export function resolveSeason(s: Season, date = new Date()): Exclude<Season, 'auto'> {
  if (s !== 'auto') return s;
  const m = date.getMonth();
  return m < 2 || m === 11 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn';
}

/** 0..1 fraction of the day (0 = midnight). */
export function dayFraction(mode: TimeMode, now = new Date()): number {
  switch (mode) {
    case 'dawn': return 0.27;
    case 'day': return 0.45;
    case 'dusk': return 0.735; // the sun is low and golden, the lanterns are just coming on
    case 'night': return 0.95;
    case 'cycle': return ((now.getTime() / 1000) % 1440) / 1440; // 24 min full cycle
    default: return (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) / 86400;
  }
}

const GOLD = new THREE.Color(0xffc890), GOLD_FOG = new THREE.Color(0xf0a868);

export class World {
  scene = new THREE.Scene();
  sun = new THREE.DirectionalLight(0xffffff, 2.5);
  hemi = new THREE.HemisphereLight(0xcfe3ff, 0x4a4030, 0.9);
  sky = new Sky();
  colliders: Collider[] = [];
  /** World-space bounds of buildings: the camera is kept out of them. */
  occluders: THREE.Box3[] = [];
  /** everything still and solid, for the camera; ready a few seconds after the temple is built */
  solids!: Solids;
  interiors: THREE.Box3[] = [];
  /** single warm light that follows the visitor indoors (one light keeps phones fast) */
  interiorLight = new THREE.PointLight(0xffd6a0, 0, 16, 1.4);
  /** each hall's own light colour, strength, fill and focus (same order as `interiors`) */
  interiorLooks: InteriorLook[] = [];
  /** soft even fill indoors so the far corners of a hall are not dark (KI-9); off outdoors */
  indoorFill = new THREE.HemisphereLight(0xffd6a0, 0x4a3020, 0);
  /** the hall the visitor is in, or null outdoors */
  room: InteriorLook | null = null;
  /** named structures (halls by plaque, others by id): triangle count and builder tags, for checks */
  inventory: Record<string, {
    type: string; tris: number; dougong?: number; buddhas?: string[];
    /** carved door leaves, tile-end caps, and guardian lions with their world x/z (Phase 2 detail) */
    doors?: number; tileEnds?: number; lions?: { kind: string; x: number; z: number }[];
  }> = {};
  floors: NonNullable<Built['floors']> = [];
  apis: Record<string, Built['api']> = {};
  private updaters: NonNullable<Built['update']>[] = [];
  private lodGroups: { g: THREE.Object3D; r: number }[] = [];
  private stars!: THREE.Points;
  private moon!: THREE.Mesh;
  private clouds: THREE.Sprite[] = [];
  /** weather fades, rain/snow/mist effects (see weather.ts) */
  fx?: WeatherFx;
  private frac = 0.45;
  private skyRefresh = 0;
  private leaves?: THREE.Points;
  /** fireflies and warm windows (Task 8) */
  air?: Atmosphere;
  private fracTo: number | null = null;
  /** the wider animal population (LW-08): birds, koi, butterflies, deer... in a few instanced draw calls */
  fauna?: Fauna;
  /** shared clock in seconds for the animals (set by the app from the server's time) */
  faunaClock?: () => number;
  /** where the visitors stand this frame (self and others), so animals can react to them */
  visitors: { x: number; z: number }[] = [];
  night = 0;
  private sunDir = new THREE.Vector3(0, 1, 0);
  rain = 0;
  windLevel = 0.3;
  season: Exclude<Season, 'auto'>;
  weather: Exclude<Weather, 'auto'>;

  /** Set up the world. With `staged`, nothing heavy is built yet: drive `build()` to build it in slices. */
  constructor(public cfg: TempleConfig, public settings: WorldSettings, staged = false, private faunaGroups: FaunaGroup[] = []) {
    this.season = resolveSeason(settings.season);
    this.weather = settings.weather === 'auto' ? this.autoWeather() : settings.weather;
    if (!staged) for (const _ of this.build()) { /* build everything at once */ }
  }

  /**
   * Build the world step by step. Each yield reports progress from 0 to 1, so the caller can let the
   * browser paint a loading bar between steps instead of freezing for several seconds on a phone.
   */
  *build(): Generator<number> {
    const s = this.scene, settings = this.settings, cfg = this.cfg;
    s.fog = new THREE.Fog(0xcfd9e0, 60, 380);
    this.sky.scale.setScalar(4000);
    const u = this.sky.material.uniforms;
    u.turbidity.value = 4; u.rayleigh.value = 1.4; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.85;
    s.add(this.sky, this.hemi, this.sun, this.sun.target, this.interiorLight, this.indoorFill);
    this.sun.castShadow = settings.quality !== 'low';
    const sm = settings.quality === 'high' ? 4096 : 2048;
    this.sun.shadow.mapSize.set(sm, sm);
    const sc = this.sun.shadow.camera; sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 1; sc.far = 400;
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.04;

    pads.length = 0; pads.push(...(cfg.level ?? []));
    depressions.length = 0;
    for (const d of cfg.structures) if (d.type === 'pond') depressions.push({ x: d.pos[0], z: d.pos[1], r: (d.params?.r as number) ?? 12, depth: 1.3 });
    const terrain = buildTerrain(this.season, settings.quality);
    weatherPatch(terrain.material, true); // wet sheen in rain, settling snow
    s.add(terrain);
    yield 0.08;
    s.add(buildDistantMountains());
    yield 0.12;
    // structures are most of the work: report each one, scaled into 0.12..0.85
    for (const f of this.buildStructures()) yield 0.12 + f * 0.73;
    this.buildSkyBits();
    yield 0.9;
    this.buildLife();
    this.buildSeason();
    this.setWeather(this.weather, true);
    yield 1;
  }

  private autoWeather(): Exclude<Weather, 'auto'> {
    // deterministic per 3-hour window so every visitor sees the same weather
    const slot = Math.floor(Date.now() / (3 * 3600e3));
    const r = (Math.sin(slot * 91.7) * 43758.5) % 1;
    const x = Math.abs(r);
    if (this.season === 'winter' && x < 0.25) return 'snow';
    return x < 0.15 ? 'rain' : x < 0.3 ? 'mist' : x < 0.55 ? 'cloudy' : 'clear';
  }

  private *buildStructures(): Generator<number> {
    const statics = new THREE.Group();
    let i = 0, done = 0;
    const total = this.cfg.structures.length;
    for (const def of this.cfg.structures) {
      yield (done++ / total) * 0.9; // the merge at the end takes about a tenth
      const b = buildStructure(def, def.type === 'pond' || def.type === 'butterflies' ? { quality: this.settings.quality } : def.type === 'trees' ? { season: this.season, n: this.settings.quality === 'low' ? 140 : this.settings.quality === 'medium' ? 260 : 420 }
        : def.type === 'gardenTrees' || def.type === 'wishTree' ? { season: this.season, quality: this.settings.quality } : {});
      this.colliders.push(...b.colliders);
      if (b.floors) this.floors.push(...b.floors);
      if (b.update) this.updaters.push(b.update);
      if (['hall', 'gate', 'bellTower', 'pavilion', 'pagoda'].includes(def.type)) {
        b.group.updateMatrixWorld(true);
        this.occluders.push(new THREE.Box3().setFromObject(b.group));
        if (b.interior) {
          this.interiors.push(b.interior.clone().applyMatrix4(b.group.matrixWorld));
          const look = { ...(b.interiorLook ?? { color: 0xffd6a0, intensity: 9, fill: 0.35, range: 16 }) };
          look.focus = (look.focus?.clone() ?? new THREE.Vector3()).applyMatrix4(b.group.matrixWorld);
          this.interiorLooks.push(look);
        }
      }
      const key = (def.params?.id as string) ?? `${def.type}${i++}`;
      const name = (def.params?.id ?? def.params?.plaque) as string | undefined;
      if (name) {
        const inv: World['inventory'][string] = { type: def.type, tris: 0 };
        b.group.updateMatrixWorld(true);
        b.group.traverse((o) => {
          if (o.userData.doors) inv.doors = (inv.doors ?? 0) + (o.userData.doors as number);
          if (o.userData.tileEnds) inv.tileEnds = (inv.tileEnds ?? 0) + (o.userData.tileEnds as number);
          if (o.userData.lion) { const p = o.getWorldPosition(new THREE.Vector3()); (inv.lions ??= []).push({ kind: o.userData.lion as string, x: +p.x.toFixed(2), z: +p.z.toFixed(2) }); }
          const m = o as THREE.Mesh;
          if (m.isMesh && m.geometry) inv.tris += ((m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3) * ((m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1);
          if (o.userData.dougong) inv.dougong = (inv.dougong ?? 0) + (o.userData.dougong as number);
          if (o.userData.buddhas) inv.buddhas = o.userData.buddhas as string[];
        });
        inv.tris = Math.round(inv.tris);
        this.inventory[name] = inv;
      }
      if (b.api) this.apis[key] = b.api;
      if (!b.group.name) b.group.name = key; // lets draw-call profiles name what they count
      // static parts are merged; anything with update/api stays live
      if (b.update || b.api) {
        this.scene.add(b.group);
        if (b.group.userData.lod) this.lodGroups.push({ g: b.group, r: b.group.userData.lod as number });
      } else statics.add(b.group);
    }
    yield 0.9;
    this.scene.add(this.mergeStatic(statics));
    yield 1;
  }

  /** Merge static meshes by material to cut draw calls (~10x fewer on this scene). */
  private mergeStatic(root: THREE.Group) {
    root.updateMatrixWorld(true);
    const buckets = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[] }>();
    const keep: THREE.Object3D[] = [];
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if ((m as any).isInstancedMesh || (o as any).isLine || (o as any).isLight || (o as any).isPoints) { if (o !== root) keep.push(o); return; }
      if (!m.isMesh || Array.isArray(m.material)) return;
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g.applyMatrix4(m.matrixWorld);
      // cel-shaded parts of every colour share one vertex-coloured material
      const mat = vcPrep(m.material as THREE.Material, g) ?? (m.material as THREE.Material);
      const attrs = Object.keys(g.attributes).sort().join(',');
      const key = mat.uuid + '|' + attrs;
      g.morphAttributes = {};
      if (!buckets.has(key)) buckets.set(key, { mat, geos: [] });
      buckets.get(key)!.geos.push(g);
    });
    const out = new THREE.Group(); out.name = 'static';
    for (const { mat, geos } of buckets.values()) {
      const merged = mergeGeometries(geos, false);
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = mesh.receiveShadow = true;
      out.add(mesh);
    }
    for (const o of keep) { const wm = o.matrixWorld.clone(); o.removeFromParent(); wm.decompose(o.position, o.quaternion, o.scale); out.add(o); }
    return out;
  }

  private buildSkyBits() {
    const n = 1200; const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, e = Math.random() * 1.3 + 0.1;
      pos.set([Math.cos(a) * Math.cos(e) * 1500, Math.sin(e) * 1500, Math.sin(a) * Math.cos(e) * 1500], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, color: 0xffffff, transparent: true, opacity: 0, fog: false }));
    this.scene.add(this.stars);
    this.moon = new THREE.Mesh(new THREE.SphereGeometry(30, 20, 16), new THREE.MeshBasicMaterial({ color: 0xf2f0e4, fog: false }));
    this.scene.add(this.moon);
    const ct = Tex.sky();
    for (let i = 0; i < 26; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: 0.8, depthWrite: false, fog: false }));
      const a = Math.random() * Math.PI * 2, r = 200 + Math.random() * 600;
      s.position.set(Math.cos(a) * r, 120 + Math.random() * 120, Math.sin(a) * r);
      s.scale.set(160 + Math.random() * 160, 50 + Math.random() * 40, 1);
      this.clouds.push(s); this.scene.add(s);
    }
  }

  private buildLife() {
    // the animal population: swallows overhead, birds on roofs and in trees, koi, egrets, deer...
    const statics = this.scene.getObjectByName('static');
    if (statics && this.faunaGroups.length) {
      const trees = this.cfg.structures.filter((d) => d.type === 'gardenTrees').flatMap((d) => (d.params?.trees ?? []) as [string, number, number, number?][]);
      this.fauna = new Fauna(this.faunaGroups, { quality: this.settings.quality, season: this.season, groundY: (x, z) => this.groundY(x, z), collide: (x, z, r) => this.collide(x, z, r), statics, trees });
      this.scene.add(this.fauna.group);
    }
    // falling leaves / petals
    const q = this.settings.quality;
    const nl = Math.round((q === 'low' ? 120 : q === 'medium' ? 360 : 600) * (this.season === 'summer' ? 0.5 : 1));
    const lp = new Float32Array(nl * 3), lc = new Float32Array(nl * 3);
    const pal = leafPalette(this.season).map((h) => new THREE.Color(h));
    for (let i = 0; i < nl; i++) {
      lp.set([(Math.random() - 0.5) * 160, Math.random() * 14, (Math.random() - 0.5) * 160], i * 3);
      const c = pal[i % pal.length]; lc.set([c.r, c.g, c.b], i * 3);
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
    // soft round petals/leaves (spring and autumn a little larger so they read from the default camera)
    const size = { spring: 0.42, summer: 0.22, autumn: 0.46, winter: 0.14 }[this.season];
    this.leaves = new THREE.Points(lg, new THREE.PointsMaterial({ vertexColors: true, map: Tex.soft(), size, transparent: true, depthWrite: false, opacity: this.season === 'summer' ? 0.55 : 0.95 }));
    this.leaves.frustumCulled = false;
    this.scene.add(this.leaves);
  }

  /** Season dressing: snow-capable roofs, wet-capable paving, summer lotus bloom. */
  private buildSeason() {
    for (const m of [M.roof, M.roofDark, M.roofGold]) weatherPatch(m, true);
    for (const m of [M.stone, M.stonePlain, M.gravel]) weatherPatch(m, false);
    if (this.season === 'summer') { const l = buildLotusBloom(this.cfg.structures, this.settings.quality); if (l) this.scene.add(l); }
    this.fx = new WeatherFx(this.scene, this.settings.quality, this.season);
    const near = (type: string, r: number, share: number): FireflyPlace[] => this.cfg.structures.filter((d) => d.type === type).map((d) => [d.pos[0], d.pos[1], r, share]);
    this.air = new Atmosphere([...near('pond', 16, 3), ...near('bamboo', 17, 3), ...near('gardenPlot', 13, 2), [0, -15, 12, 2]], (x, z) => this.groundY(x, z), this.settings.quality, this.season);
    this.scene.add(this.air.flies);
  }

  /** Change the weather. It fades over a few seconds unless `instant` (used at load). */
  setWeather(w: Exclude<Weather, 'auto'>, instant = false) {
    this.weather = w;
    if (!this.fx) return;
    this.fx.set(w, instant);
    this.rain = this.fx.cur.rain; this.windLevel = this.fx.cur.wind;
    if (instant) this.setTimeOfDay(this.frac);
  }

  /** True once a weather change has finished fading in. */
  weatherSettled() { return this.fx?.settled() ?? true; }

  /** Move to another time of day: a small step is taken at once, a large one (a changed setting) glides over a few seconds. */
  timeTo(frac: number) {
    const d = Math.abs(((frac - this.frac + 1.5) % 1) - 0.5);
    if (d < 0.004) { this.fracTo = null; this.setTimeOfDay(frac); } else this.fracTo = frac;
  }

  setTimeOfDay(frac: number) {
    this.frac = frac;
    if (!this.moon) return; // sky not built yet
    const wx = this.fx?.cur;
    const ang = (frac - 0.25) * Math.PI * 2; // sunrise at 06:00
    const elev = Math.sin(ang);
    const sunDir = new THREE.Vector3(Math.cos(ang) * 0.8, elev, 0.45).normalize();
    this.sky.material.uniforms.sunPosition.value.copy(sunDir.clone().multiplyScalar(1000));
    const day = THREE.MathUtils.smoothstep(elev, -0.12, 0.25);
    this.night = 1 - day;
    const overcast = wx?.overcast ?? 0;
    const warm = 1 - THREE.MathUtils.smoothstep(elev, 0.0, 0.35);
    // by night the directional light becomes cool moonlight so the grounds stay readable
    this.sun.color.setHSL(0.09, 0.6 * warm, 0.55 + 0.45 * (1 - warm)).lerp(new THREE.Color(0x8fa8d8), this.night);
    // bright, soft moonlight: the temple stays easy to see and walk around at night
    this.sun.intensity = Math.max(0, day * 2.6 * (1 - overcast * 0.7)) + this.night * 1.25;
    this.sunDir.copy(elev > -0.05 ? sunDir : new THREE.Vector3(-sunDir.x, Math.max(0.35, -sunDir.y), 0.4).normalize());
    this.hemi.intensity = THREE.MathUtils.lerp(1.25, 0.55 + 0.6 * (1 - overcast * 0.3), day);
    this.hemi.color.setHSL(0.62, 0.45, 0.58 + day * 0.22);
    // golden hour: the low sun warms the whole sky light, morning and evening
    const gold = warm * day;
    this.hemi.color.lerp(GOLD, gold * 0.55);
    this.hemi.groundColor.setHSL(0.1, 0.2, 0.22 + this.night * 0.1);
    // lanterns glow more strongly after dark
    M.paper.emissiveIntensity = 0.2 + this.night * 1.1;
    // moon opposite the sun, stars fade in
    this.moon.position.copy(sunDir.clone().multiplyScalar(-1400)).setY(Math.max(150, -sunDir.y * 1400));
    (this.stars.material as THREE.PointsMaterial).opacity = this.night * (1 - overcast);
    const fogDay = new THREE.Color(0xcfd9e0).lerp(new THREE.Color(0xb8bcc0), overcast);
    const fogNight = new THREE.Color(0x30466e);
    const fog = this.scene.fog as THREE.Fog;
    fog.color.copy(fogDay).lerp(fogNight, this.night).lerp(GOLD_FOG, gold * 0.75);
    // morning mist: strongest just after sunrise, gone by mid-morning
    if (this.fx) { this.fx.dawn = THREE.MathUtils.smoothstep(frac, 0.21, 0.26) * (1 - THREE.MathUtils.smoothstep(frac, 0.3, 0.36)); this.fx.tint.copy(fog.color).lerp(WHITE, 0.35); }
    const mist = this.fx?.mistLevel ?? 0, snow = wx?.snow ?? 0;
    fog.near = 30 - mist * 25 - snow * 10; fog.far = 380 - mist * 250 - overcast * 80 - snow * 60;
    const sv = this.sky.material.uniforms;
    sv.rayleigh.value = 1.4 + overcast * 2; sv.turbidity.value = 4 + overcast * 8;
    for (const c of this.clouds) (c.material as THREE.SpriteMaterial).color.setScalar(0.25 + day * 0.75 - overcast * 0.2).lerp(GOLD_FOG, gold * 0.6);
  }

  groundY(x: number, z: number) {
    let y = heightAt(x, z);
    for (const f of this.floors) {
      const dx = x - f.x, dz = z - f.z;
      const c = Math.cos(f.rot), s = Math.sin(f.rot);
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) <= f.hw && Math.abs(lz) <= f.hd) y = Math.max(y, f.h);
    }
    return y;
  }

  private slabs: { ax: number; az: number; dx: number; dz: number; len: number; half: number; n: number }[] | null = null;
  /** The ground with the paving on it: path slabs stand 10 cm proud (architecture.ts path()), enough to bury a kitten's paws. */
  pavedY(x: number, z: number) {
    this.slabs ??= this.cfg.structures.filter((s) => s.type === 'path').flatMap((s) => {
      const p = (s.params?.points ?? []) as [number, number][], half = ((s.params?.width as number | undefined) ?? 3) * 0.46;
      return p.slice(1).map(([bx, bz], i) => { const [ax, az] = p[i], len = Math.hypot(bx - ax, bz - az) || 1; return { ax, az, dx: (bx - ax) / len, dz: (bz - az) / len, len, half, n: Math.ceil(len / 1.1) }; });
    });
    let y = this.groundY(x, z);
    for (const s of this.slabs) {
      const u = (x - s.ax) * s.dx + (z - s.az) * s.dz, w = Math.abs((x - s.ax) * s.dz - (z - s.az) * s.dx);
      if (u < 0 || u > s.len || w > s.half) continue;
      const c = ((Math.min(s.n - 1, Math.floor((u / s.len) * s.n)) + 0.5) / s.n) * s.len; // the middle of this slab: each lies level
      y = Math.max(y, heightAt(s.ax + s.dx * c, s.az + s.dz * c) + 0.1);
    }
    return y;
  }

  /** Push a circle of radius r out of all colliders. Returns corrected position. */
  collide(x: number, z: number, r = 0.4): [number, number] {
    for (let pass = 0; pass < 2; pass++) {
      for (const c of this.colliders) {
        const dx = x - c.x, dz = z - c.z;
        if (Math.abs(dx) > 30 || Math.abs(dz) > 30) continue;
        if (c.r) {
          const d = Math.hypot(dx, dz), min = c.r + r;
          if (d < 1e-6) { z = c.z + min; continue; }
          if (d < min) { x = c.x + (dx / d) * min; z = c.z + (dz / d) * min; }
        } else if (c.hw) {
          const rot = c.rot ?? 0, co = Math.cos(rot), si = Math.sin(rot);
          const lx = dx * co - dz * si, lz = dx * si + dz * co;
          const px = c.hw + r - Math.abs(lx), pz = c.hd! + r - Math.abs(lz);
          if (px > 0 && pz > 0) {
            let nx = lx, nz = lz;
            if (px < pz) nx = Math.sign(lx || 1) * (c.hw + r); else nz = Math.sign(lz || 1) * (c.hd! + r);
            // back to world
            x = c.x + nx * co + nz * si; z = c.z - nx * si + nz * co;
          }
        }
      }
    }
    const d = Math.hypot(x, z), R = this.cfg.worldRadius;
    if (d > R) { x *= R / d; z *= R / d; }
    return [x, z];
  }

  interiorAt(p: THREE.Vector3) { return this.interiors.find((b) => b.containsPoint(p)) ?? null; }

  update(t: number, dt: number, camPos: THREE.Vector3, player?: THREE.Vector3, cam?: THREE.Camera) {
    if (player) {
      // each hall has its own light (colour, strength, reach) that leans from the visitor towards the shrine,
      // plus an even fill so the far corners stay readable (KI-9)
      const inside = this.interiorAt(player.clone().setY(player.y + 1));
      const look = inside ? this.interiorLooks[this.interiors.indexOf(inside)] ?? null : null;
      if (look) this.room = look;
      const k = Math.min(1, dt * 4);
      this.interiorLight.intensity += ((look?.intensity ?? 0) - this.interiorLight.intensity) * k;
      this.indoorFill.intensity += ((look?.fill ?? 0) - this.indoorFill.intensity) * k;
      if (!look && this.interiorLight.intensity < 0.05) this.room = null;
      const r = this.room;
      if (r) {
        this.interiorLight.color.setHex(r.color); this.indoorFill.color.setHex(r.color);
        this.interiorLight.distance = r.range;
        const f = r.focus!;
        this.interiorLight.position.set(player.x + (f.x - player.x) * 0.45, Math.max(player.y + 3.2, f.y), player.z + (f.z - player.z) * 0.45);
      } else this.interiorLight.position.set(player.x, player.y + 3.2, player.z - 1.5);
    }
    swayUniform.value = t * (0.6 + this.windLevel);
    VIEWER.set(camPos.x, camPos.y, camPos.z);
    for (const u of this.updaters) u(t, dt, this.night);
    // small detailed figures far from the viewer are skipped (they would be specks anyway)
    for (const { g, r } of this.lodGroups) g.visible = Math.hypot(g.position.x - camPos.x, g.position.z - camPos.z) < r;
    // shadow camera follows the viewer so shadows stay crisp
    this.sun.target.position.set(camPos.x, 0, camPos.z);
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 150);
    // animals follow the shared server clock when the app provides one (so every visitor sees the same
    // animals in the same places), wrapped to one day to keep the GPU's 32-bit time precise
    if (this.fauna && cam) this.fauna.update(this.faunaClock ? this.faunaClock() % 86400 : t, cam, this.night, this.rain, this.visitors);
    if (this.fracTo !== null) {
      // the shorter way round the day, slowing down as it arrives
      const d = ((this.fracTo - this.frac + 1.5) % 1) - 0.5, step = Math.min(0.06, 0.012 + Math.abs(d) * 0.5) * dt, to = this.fracTo;
      this.setTimeOfDay(Math.abs(d) <= step ? to : (this.frac + Math.sign(d) * step + 1) % 1);
      this.fracTo = Math.abs(d) <= step ? null : to;
    }
    this.air?.update(t, this.night, this.rain);
    WX_UNIFORMS.uShade.value = (1 - this.night) * (1 - (this.fx?.cur.overcast ?? 0)) * 0.3;
    WX_UNIFORMS.uDrift.value.x += dt * (0.012 + this.windLevel * 0.02); WX_UNIFORMS.uDrift.value.y += dt * 0.006;
    for (const c of this.clouds) { c.position.x += dt * (1.5 + this.windLevel * 3); if (c.position.x > 800) c.position.x = -800; }
    if (this.fx) {
      // weather fades: refresh the sky and fog ~10 times a second while a change is under way
      const moving = this.fx.update(t, camPos);
      this.rain = this.fx.cur.rain; this.windLevel = this.fx.cur.wind;
      this.skyRefresh -= dt;
      if (moving && this.skyRefresh <= 0) { this.skyRefresh = 0.1; this.setTimeOfDay(this.frac); }
    }
    if (this.leaves) {
      const p = this.leaves.geometry.attributes.position as THREE.BufferAttribute; const a = p.array as Float32Array;
      const fall = this.season === 'winter' ? 0.8 : 0.5;
      for (let i = 0; i < p.count; i++) {
        a[i * 3 + 1] -= dt * fall; a[i * 3] += Math.sin(t + i) * dt * 0.6 * (0.5 + this.windLevel); a[i * 3 + 2] += Math.cos(t * 0.7 + i) * dt * 0.4;
        if (a[i * 3 + 1] < heightAt(a[i * 3], a[i * 3 + 2])) { a[i * 3] = camPos.x + (Math.random() - 0.5) * 120; a[i * 3 + 2] = camPos.z + (Math.random() - 0.5) * 120; a[i * 3 + 1] = 10 + Math.random() * 6; }
      }
      p.needsUpdate = true;
    }
  }
}
