// The first thing that runs in the iPhone, iPad and Android apps, before any page of the temple. It hands the shared code
// (../../src/platform.ts) what only a phone has: a safe place for the visitor's key, vibration, the share sheet and
// reminders. Then it starts the page's own code, which is the same as on the website.
import { registerPlugin, Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Share } from '@capacitor/share';
import type { NativeBridge } from '../../src/platform';
import { inApp, landing, outside } from './links';

declare const __SERVER__: string;
/** Keychain on iPhone and iPad, Keystore on Android (VaultPlugin in each native project) */
const Vault = registerPlugin<{ get(): Promise<{ value: string | null }>; set(o: { value: string }): Promise<void> }>('Vault');
const ios = Capacitor.getPlatform() === 'ios';
// never part of a cloud backup: LibraryNoCloud on iOS; on Android backups are switched off for the whole app
const KEEP = { path: 'temple.json', directory: ios ? Directory.LibraryNoCloud : Directory.Data };
const uuid = () => crypto.randomUUID();

// ---- the visitor's own records. The phone may clear a web view's storage when it runs out of space, so a copy is kept in the app's files.
const mine = () => { const o: Record<string, string> = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k.startsWith('t034.') && k !== 't034.owner') o[k] = localStorage.getItem(k)!; } return o; };
let last = '';
async function keep() {
  const s = JSON.stringify(mine()); if (s === last || s === '{}') return;
  try { await Filesystem.writeFile({ ...KEEP, data: s, encoding: Encoding.UTF8 }); last = s; } catch (e) { console.warn('copy not kept', e); }
}
/** true when this phone has been in the temple before */
async function putBack() {
  let s = ''; try { s = String((await Filesystem.readFile({ ...KEEP, encoding: Encoding.UTF8 })).data); } catch { return Object.keys(mine()).length > 0; }
  if (!Object.keys(mine()).length) { try { for (const [k, v] of Object.entries(JSON.parse(s) as Record<string, string>)) localStorage.setItem(k, v); } catch { /* a damaged copy is not used */ } }
  return true;
}

let key = '';
async function boot() {
  const known = await putBack();
  // the Keychain outlives a deleted app: someone who removed the app and starts again is a new visitor, unless they restore
  if (known) key = (await Vault.get().catch(() => ({ value: null }))).value ?? '';
  if (!key) { key = uuid(); await Vault.set({ value: key }).catch((e) => console.error('the key could not be kept', e)); }
}

const blob64 = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => no(r.error); r.readAsDataURL(b); });
const bridge: NativeBridge = {
  platform: ios ? 'ios' : 'android',
  server: __SERVER__,
  owner: () => key,
  setOwner: async (t) => { await Vault.set({ value: t }); key = t; },
  haptic: (kind) => {
    const p = kind === 'seal' ? Haptics.notification({ type: NotificationType.Success }) : Haptics.impact({ style: kind === 'bell' ? ImpactStyle.Heavy : ImpactStyle.Light });
    p.catch(() => { /* no motor, or switched off on the phone */ });
  },
  share: async (s) => {
    try {
      const files: string[] = [];
      if (s.file) files.push((await Filesystem.writeFile({ path: s.file.name.replace(/[^\w.-]+/g, '-'), directory: Directory.Cache, data: await blob64(s.file.blob) })).uri);
      await Share.share({ title: s.title, text: s.text, url: s.url, ...(files.length ? { files } : {}) }); return true;
    } catch { return false; }
  },
  remind: async (list) => {
    try {
      const old = (await LocalNotifications.getPending()).notifications; if (old.length) await LocalNotifications.cancel({ notifications: old.map((n) => ({ id: n.id })) });
      if (!list.length) return true;
      if ((await LocalNotifications.requestPermissions()).display !== 'granted') return false;
      await LocalNotifications.schedule({ notifications: list.map((n) => ({ id: n.id, title: n.title, body: n.body, schedule: { on: { hour: n.hour, minute: n.minute } }, extra: { go: n.go } })) });
      return true;
    } catch (e) { console.warn('reminders', e); return false; }
  },
};
window.lingshan = bridge;

// ---- links
addEventListener('click', (e) => {
  const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null; if (!a || e.defaultPrevented) return;
  const to = a.target === '_blank' ? outside(a.href, location.origin, __SERVER__) : inApp(a.href, location.origin);
  if (to) { e.preventDefault(); if (a.target === '_blank') window.open(to, '_blank'); else location.href = to; }
});
void App.addListener('appUrlOpen', ({ url }) => { const to = landing(url); if (to) location.href = to; });
void LocalNotifications.addListener('localNotificationActionPerformed', (a) => { const go = String(a.notification.extra?.go ?? ''); if (/^[a-z]+$/.test(go)) location.href = `/index.html?go=${go}`; });
// Android's back gesture closes what is open; with nothing open it leaves the app, which waits in the background
void App.addListener('backButton', ({ canGoBack }) => {
  const open = [...document.querySelectorAll<HTMLElement>('#modal, #home-card, #orient')].some((x) => !x.hidden && x.checkVisibility()) || document.body.classList.contains('bare') || document.body.classList.contains('sanct-placing');
  const card = document.querySelector<HTMLElement>('#home-card:not([hidden]) .card-x');
  if (open) { dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); if (document.querySelector<HTMLElement>('#modal')?.hidden !== false) card?.click(); }
  else if (canGoBack && !document.getElementById('scene')) history.back();
  else void App.minimizeApp();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) void keep(); });
setInterval(() => void keep(), 30000);

// ---- the page's own scripts wait until the key is there (scripts/build-www.mjs marks them)
const ready = document.readyState === 'loading' ? new Promise((ok) => document.addEventListener('DOMContentLoaded', ok, { once: true })) : Promise.resolve();
void Promise.all([boot(), ready]).catch((e) => console.error('start-up', e)).then(() => {
  document.querySelectorAll<HTMLScriptElement>('script[type="lingshan/later"]').forEach((s) => {
    const n = document.createElement('script'); if (s.dataset.module !== undefined) n.type = 'module'; n.src = s.dataset.src!; n.async = false; document.body.appendChild(n);
  });
});
