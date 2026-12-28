// The one place that knows where the temple is running: in a browser, or inside the iPhone, iPad or Android app.
// In a browser everything is relative to the site, exactly as before. In an app the pages are packaged on the phone,
// so the server has to be named; the app's own start-up script (mobile/src/native.ts) sets window.lingshan first.

export type Tap = 'light' | 'bell' | 'seal';
export interface SharedThing { title?: string; text?: string; url?: string; file?: { name: string; blob: Blob } }
export interface Reminder { id: number; hour: number; minute: number; title: string; body: string; go: string }
export interface NativeBridge {
  platform: 'ios' | 'android';
  /** the shared server, such as https://www.the034.com (no slash at the end) */
  server: string;
  /** the owner key, kept in the phone's own secure storage and read once at start-up */
  owner: () => string; setOwner: (token: string) => Promise<void>;
  haptic: (kind: Tap) => void;
  /** false when the visitor closed the share sheet or it could not open */
  share: (s: SharedThing) => Promise<boolean>;
  /** ask permission if needed and replace every daily reminder with these; false when the visitor said no */
  remind: (list: Reminder[]) => Promise<boolean>;
}
declare global { interface Window { lingshan?: NativeBridge } }

export const native: NativeBridge | undefined = typeof window === 'undefined' ? undefined : window.lingshan;
const SERVER = native?.server ?? '';
/** the address of a server call: '/api/stats' in a browser, 'https://www.the034.com/api/stats' in an app */
export const api = (path: string) => SERVER + path;
export const wsUrl = () => (native ? SERVER.replace(/^http/, 'ws') : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`) + '/ws';
/** the public site, for links that are given to other people */
export const publicOrigin = () => (native ? SERVER : location.origin);

// ---- the owner key: a random secret that says "this is the same visitor" (offerings, family, synced progress)
const OWNER_KEY = 't034.owner';
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''));
let unsaved = '';
export function ownerToken() {
  if (native) return native.owner();
  try { const t = localStorage.getItem(OWNER_KEY); if (t) return t; } catch { /* storage disabled */ }
  const t = unsaved || uid();
  try { localStorage.setItem(OWNER_KEY, t); } catch { unsaved = t; }
  return t;
}
export async function setOwnerToken(t: string) { if (native) await native.setOwner(t); else localStorage.setItem(OWNER_KEY, t); }

// ---- what a phone can do that a page cannot
let felt = 0;
/** a short, gentle vibration, never more than a few in a second */
export function haptic(kind: Tap) {
  let on = true; try { on = localStorage.getItem('t034.haptics') !== 'off'; } catch { /* storage disabled */ }
  const now = Date.now(); if (!on || now - felt < 120) return;
  felt = now; native?.haptic(kind);
}
/** the phone's own share sheet; false when there is none (the caller then copies the link instead) */
export async function share(s: SharedThing): Promise<boolean> {
  if (native) return native.share(s);
  const files = s.file ? [new File([s.file.blob], s.file.name, { type: s.file.blob.type })] : undefined;
  if (!navigator.share || (files && !navigator.canShare?.({ files }))) return false;
  await navigator.share({ title: s.title, text: s.text, url: s.url, ...(files ? { files } : {}) });
  return true;
}
