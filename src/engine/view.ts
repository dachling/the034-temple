// The four ways of seeing the temple, and the numbers behind them. Pure sums, no page and no scene, so that the website
// and the iPhone, iPad and Android apps share them and tests can check them (tests/view.test.ts). One unit is one metre.

export type ViewMode = 'first' | 'third' | 'wide' | 'bird';
export const VIEW_MODES: ViewMode[] = ['first', 'third', 'wide', 'bird'];
/** the shape of the screen: each has its own comfortable angle */
export type ScreenShape = 'tall' | 'low' | 'desk';

export interface ViewPrefs {
  mode: ViewMode;
  /** metres behind the visitor in each mode */
  third: number; wide: number; bird: number;
  /** vertical field of view in degrees, only where the visitor chose one */
  fov: Partial<Record<ScreenShape, number>>;
  /** how far a drag turns the view: 1 is normal */
  sens: number;
  smooth: boolean;
  /** less movement than the device itself asks for */
  calm: boolean;
  /** show rituals from a good side */
  shots: boolean;
}
export const VIEW_DEFAULTS: ViewPrefs = { mode: 'wide', third: 4.6, wide: 8.5, bird: 22, fov: {}, sens: 1, smooth: true, calm: false, shots: true };

export const EYE = 1.55, SHOULDER = 1.3;
/** walking views zoom without a break from close to far; past WIDE_FROM it is the wide view */
export const NEAR = 2, WIDE_FROM = 6.5, FAR = 30, BIRD_NEAR = 12, BIRD_FAR = 36;
export const FOV_MIN = 50, FOV_MAX = 90, SENS_MIN = 0.3, SENS_MAX = 2.5;
/** nobody needs to see more than this from side to side: beyond it straight walls look bent */
const ACROSS_MAX = 112;
const FOV_DEFAULT: Record<ScreenShape, number> = { tall: 78, low: 60, desk: 65 };
/** looking down, in radians, when a view is chosen */
export const PITCH: Record<ViewMode, number> = { first: 0, third: 0.26, wide: 0.34, bird: 1.02 };

const rad = Math.PI / 180;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const num = (v: unknown, a: number, b: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : d);

/** a saved record, made safe: anything missing or damaged becomes the normal value */
export function readView(x: unknown): ViewPrefs {
  const p = (x && typeof x === 'object' ? x : {}) as Partial<Record<keyof ViewPrefs, unknown>>, d = VIEW_DEFAULTS, f = (p.fov && typeof p.fov === 'object' ? p.fov : {}) as Record<string, unknown>, fov: ViewPrefs['fov'] = {};
  for (const s of ['tall', 'low', 'desk'] as const) if (typeof f[s] === 'number' && Number.isFinite(f[s])) fov[s] = clamp(f[s], FOV_MIN, FOV_MAX);
  return {
    mode: VIEW_MODES.includes(p.mode as ViewMode) ? (p.mode as ViewMode) : d.mode, fov,
    third: num(p.third, NEAR, WIDE_FROM, d.third), wide: num(p.wide, WIDE_FROM, FAR, d.wide), bird: num(p.bird, BIRD_NEAR, BIRD_FAR, d.bird), sens: num(p.sens, SENS_MIN, SENS_MAX, d.sens),
    smooth: p.smooth !== false, calm: p.calm === true, shots: p.shots !== false,
  };
}

export const screenShape = (w: number, h: number): ScreenShape => (w / h < 0.8 ? 'tall' : h < 520 ? 'low' : 'desk');
export const chosenFov = (v: ViewPrefs, s: ScreenShape) => v.fov[s] ?? FOV_DEFAULT[s];
/** the angle given to the camera: the chosen one, held back on very wide screens */
export const cameraFov = (v: ViewPrefs, w: number, h: number, more = 0) => Math.min(Math.max(chosenFov(v, screenShape(w, h)), Math.min(chosenFov(v, screenShape(w, h)) + more, 86)), (2 * Math.atan(Math.tan((ACROSS_MAX / 2) * rad) / (w / h))) / rad);

/** zooming: which view this distance belongs to, and the distance within its limits */
export function zoomTo(mode: ViewMode, d: number): { mode: ViewMode; dist: number } {
  if (mode === 'bird') return { mode, dist: clamp(d, BIRD_NEAR, BIRD_FAR) };
  const dist = clamp(d, NEAR, FAR); return { mode: dist < WIDE_FROM ? 'third' : 'wide', dist };
}
/** the slider moves evenly to the eye: each step multiplies the distance */
const ends = (mode: ViewMode) => (mode === 'bird' ? [BIRD_NEAR, BIRD_FAR] : [NEAR, FAR]);
export const toSlider = (mode: ViewMode, d: number) => { const [a, b] = ends(mode); return clamp(Math.log(d / a) / Math.log(b / a), 0, 1); };
export const fromSlider = (mode: ViewMode, s: number) => { const [a, b] = ends(mode); return a * (b / a) ** clamp(s, 0, 1); };
