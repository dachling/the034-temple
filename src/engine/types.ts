import type { RoamerId } from './immortals';
import type { GiantId } from './giants';
import type { SkyBeastId } from './skybeasts';
// Shared engine types. Nothing in src/engine may import from src/temples:
// a temple is pure configuration handed to the engine at boot.

export type Lang = 'en' | 'zh-Hans' | 'zh-Hant' | 'ms' | 'ko' | 'ja';
export const LANGS: Lang[] = ['en', 'zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja'];
export type Localised = Partial<Record<Lang, string>> & { en: string };

export type Vec2 = [number, number];

export type StructureType =
  | 'gate' | 'hall' | 'pagoda' | 'bellTower' | 'pavilion' | 'incenseBurner'
  | 'pond' | 'waterfall' | 'bamboo' | 'lanternString' | 'wishTree' | 'buddha'
  | 'guanyin' | 'altar' | 'zenGarden' | 'wall' | 'path' | 'bench' | 'stoneLantern'
  | 'trees' | 'mountainPath'
  | 'thousandArmGuanyin' | 'attendant' | 'whiteDragon' | 'animalPair' | 'legendShrine'
  | 'lotusPots' | 'lotusLamps' | 'lotusPool' | 'gardenTrees'
  | 'buddhaTriad' | 'guardianLions'
  | 'hiddenPlaces' | 'meritGarden' | 'gardenPlot' | 'sanctuary'
  | 'lampStand' | 'lampFlames' | 'lampBank' | 'lampBankLights'
  | 'guanyinDragon' | 'lapisBuddha' | 'sweeperMonk' | 'duellingChefs' | 'bambooDuel' | 'shennong' | 'butterflies' | 'guandi'
  | 'ksitigarbha' | 'medicineBuddha' | 'arhats' | 'drumTower' | 'drum' | 'furnishing';

export interface StructureDef {
  type: StructureType;
  pos: Vec2;
  rot?: number;            // radians around Y
  scale?: number;
  params?: Record<string, unknown>;
}

export type ActionId =
  | 'greet' | 'palms' | 'bow' | 'prostrate108' | 'beads108' | 'woodfish' | 'meditate'
  | 'sit' | 'chant' | 'bell' | 'incense' | 'candle' | 'lantern' | 'lotus' | 'scripture'
  | 'circumambulate' | 'tea' | 'plaque' | 'memorial' | 'gratitude' | 'journal' | 'kneel'
  | 'fortune' | 'koi' | 'ask' | 'passport' | 'legend' | 'pet' | 'feedPet' | 'guide'
  | 'drum' | 'arhats' | 'meal' | 'garden' | 'companion' | 'companionPat'
  | 'lamps';

export interface ZoneDef {
  id: string;
  name: Localised;
  center: Vec2;
  radius: number;
  actions: ActionId[];
  /** Where the avatar stands / faces while performing the zone ritual */
  stand?: Vec2;
  face?: Vec2;
  /** id of a tall statue here: the camera tilts up to show it whole while the visitor faces it */
  gaze?: string;
}

export interface ScriptureDef {
  id: string;
  title: Localised;
  source: string;        // provenance shown to the reader
  licence: string;
  text: Localised;
}

export interface TempleConfig {
  id: string;
  name: Localised;
  tagline: Localised;
  spawn: Vec2;
  spawnFacing: number;
  worldRadius: number;
  /** ground made level (gardens on a slope), see terrain.ts */
  level?: { x0: number; z0: number; x1: number; z1: number; y: number; ease: [number, number, number, number] }[];
  structures: StructureDef[];
  zones: ZoneDef[];
  scriptures: ScriptureDef[];
  npcs: { name: Localised; route: Vec2[]; robe: number; speed: number; pose?: PoseId }[];
  /** Legendary guests who follow a closed route: height above the ground, starting point (0–1 of the route) */
  guests: { id: RoamerId; name: Localised; route: Vec2[]; fly: number; phase: number; speed: number; /** a fixed height above sea level instead of following the ground */ sky?: number }[];
  /** The eight giant guardians' names */
  giants: Record<GiantId, Localised>;
  /** The names of the sacred animals flying over the temple */
  sky: Record<SkyBeastId, Localised>;
  pagodaCenter?: Vec2;
  pagodaRadius?: number;
  pondCenter?: Vec2;
  waterfallPos?: Vec2;
}

export type PoseId =
  | 'idle' | 'walk' | 'sit' | 'kneel' | 'bow' | 'prostrate' | 'palms' | 'meditate'
  | 'incense' | 'beads' | 'tea' | 'bell' | 'woodfish' | 'greet' | 'read';

export interface AvatarLook {
  robe: number;   // hex colour
  sash: number;
  skin: number;
  hair: number;   // 0 = shaved (monk)
  kind: 'monk' | 'visitor';
  /** little round sunglasses */
  shades?: boolean;
  /** the visitor's animal companion (companions.ts COMPANION_IDS), or '' */
  pet?: string;
}

export interface Collider { x: number; z: number; r?: number; hw?: number; hd?: number; rot?: number }

export type Quality = 'low' | 'medium' | 'high';
export type Season = 'auto' | 'spring' | 'summer' | 'autumn' | 'winter';
export type Weather = 'auto' | 'clear' | 'cloudy' | 'rain' | 'snow' | 'mist';
export type TimeMode = 'local' | 'cycle' | 'dawn' | 'day' | 'dusk' | 'night';
