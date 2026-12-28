import type * as THREE from 'three';
import type { ActivityRunner } from '../../engine/activity';
import type { SoundEngine } from '../../engine/audio';
import type { Avatar } from '../../engine/avatar';
import type { Controls } from '../../engine/controls';
import type { Net, PeerState, RoomHere, ServerMsg } from '../../engine/net';
import type { ActionId, Quality, ZoneDef } from '../../engine/types';
import type { World } from '../../engine/world';
import type { Companion } from '../companion';
import type { Coop } from '../coop';
import type { Garden } from '../garden';
import type { clock } from './clock';

// The spiritual home (灵山心灵家园): personal garden, companion, wisdom calendar, journey, letters, photographs,
// family sanctuary… Each is a Feature in its own file under src/app/home/, plugged in by features.ts. A feature
// never touches the page or the temple except through this host, so they can be built and tested one at a time.

/** A button a feature adds to the action bar, the More panel or the map: [key, icon, label]. */
export type HomeButton = [key: string, icon: string, label: string];
/** What a visitor did that makes a day's visit meaningful (Task 5). */
export type VisitEvent = 'meditate' | 'story' | 'reflect' | 'garden' | 'place' | 'companion' | 'ceremony';
/** Where a photograph is filed in the memory album (Task 12). */
export type PhotoCategory = 'first' | 'garden' | 'companion' | 'family' | 'landscape' | 'ceremony';

export interface CardButton { id: string; label: string; primary?: boolean; run?: () => void }
export interface CardSpec { id: string; icon?: string; title: string; text?: string; buttons: CardButton[]; onClose?: () => void; /** the visitor asked for this card just now: show it before any that wait */ now?: boolean }

export interface HomeHost {
  world: World; controls: Controls; runner: ActivityRunner; sound: SoundEngine; net: Net;
  renderer: THREE.WebGLRenderer; camera: THREE.PerspectiveCamera;
  garden: Garden; companion: Companion;
  /** Lamps Together, laps and bows (src/app/coop.ts) */
  coop: () => Coop;
  /** join the group session running in this room (meditation or chanting) */
  joinSession: (wait?: number) => void;
  me: () => Avatar; name: () => string; quality: () => Quality; reduced: () => boolean;
  zone: () => ZoneDef | null; here: () => RoomHere | null;
  peers: () => { id: string; state: PeerState; av: Avatar }[];
  clock: typeof clock;
  $: <T extends HTMLElement = HTMLElement>(id: string) => T;
  esc: (s: string) => string;
  toast: (msg: string, ms?: number) => void;
  /** the temple's one dialog; its content is replaced each time */
  modal: (html: string) => void; closeModal: () => void;
  /** a small card at the bottom of the screen that never blocks the view (one at a time; the next waits) */
  card: (c: CardSpec) => void; closeCard: (id?: string) => void;
  /** go to one of the temple's places (the same travel the map uses) */
  travel: (zoneId: string) => void;
  /** stand at a spot; cam frames the view (yaw, pitch and distance of the camera behind the visitor) */
  goTo: (x: number, z: number, yaw: number, cam?: { yaw?: number; pitch?: number; dist?: number }) => void;
  /** existing temple functions */
  action: (id: ActionId) => void;
  journal: (prefill?: { title?: string; text?: string }) => void;
  meditate: (minutes?: number) => void;
  scripture: (id?: string) => void;
  passport: () => void; rooms: () => void; invite: () => void; map: () => void;
  shareCard: (title: string, body: string[], accent?: string) => void;
  stamp: (key: string) => boolean;
  seals: () => { n: number; total: number };
  /** redraw the action bar (after a feature's buttons change) */
  refresh: () => void;
  /** open the camera with a category already chosen */
  photo: (cat: PhotoCategory) => void;
  /** tell every feature that the visitor did something meaningful today */
  did: (e: VisitEvent, detail?: string) => void;
  /** another feature, when it is present: h.feature('wisdom')?.open?.() */
  feature: (id: string) => Feature | undefined;
}

export interface Feature {
  id: string;
  /** the main panel (or place) of this feature */
  open?: () => void;
  frame?: (now: number, dt: number) => void;
  zone?: (z: ZoneDef | null) => void;
  /** buttons for the action bar where the visitor stands now */
  actions?: (z: ZoneDef | null) => HomeButton[];
  /** entries for the More panel, and for the map's list */
  more?: () => HomeButton[];
  places?: () => HomeButton[];
  /** one of this feature's buttons was pressed */
  act?: (key: string) => void;
  /** rows for the Settings panel: html, and what to read back when Settings is saved */
  settings?: () => { html: string; save: (root: HTMLElement) => void };
  /** html to add to the passport panel, and a hook to wire its buttons */
  passport?: () => { html: string; wire?: (root: HTMLElement) => void };
  /** html to add to the private journal, below its writing box; wire is called each time the journal is drawn */
  journal?: () => { html: string; wire?: (root: HTMLElement) => void };
  did?: (e: VisitEvent, detail?: string) => void;
  net?: (m: ServerMsg) => void;
  /** the visitor is in the temple and everything is ready */
  entered?: (first: boolean) => void;
  lang?: () => void;
  /** progress from another device has arrived: read these records again (src/sync) */
  synced?: (records: string[]) => void;
  /** guide: the free question box shown inside Ask a Monk */
  ask?: { html: () => string; wire: (root: HTMLElement) => void; note: () => string };
  /** photo: every picture in the album, as data URLs (for the memory book) */
  photos?: () => Promise<{ id: string; cat: string; date: string; caption: string; src: string }[]>;
  /** state for the tests */
  info?: () => unknown;
}
export type FeatureMaker = (h: HomeHost) => Feature;
