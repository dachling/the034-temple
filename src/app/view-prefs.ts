import { readView, type ViewPrefs } from '../engine/view';

// How this visitor likes to see the temple, kept on this device only. Somebody who chose first person before the four
// views existed keeps it.
const KEY = 't034.view';
const read = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
export const viewPrefs: ViewPrefs = readView(read(KEY) ?? ((read('t034.prefs') as { firstPerson?: boolean } | null)?.firstPerson ? { mode: 'first' } : null));
export const saveView = () => { try { localStorage.setItem(KEY, JSON.stringify(viewPrefs)); } catch { /* storage full or disabled */ } };

const device = matchMedia('(prefers-reduced-motion: reduce)'), told: (() => void)[] = [];
/** less movement: asked for by the device, or here by the visitor */
export const reducedMotion = { get matches() { return device.matches || viewPrefs.calm; }, addEventListener(_: 'change', f: () => void) { told.push(f); device.addEventListener?.('change', f); } };
export const calmChanged = () => told.forEach((f) => f());
