// Where links lead inside the apps. Pure functions, tested in ../../tests/mobile.test.ts.

/** The apps open pages by file name; the website's '/tour/' is '/tour/index.html' there. null: leave the link alone. */
export function inApp(href: string, origin: string): string | null {
  const u = new URL(href, origin + '/'), o = new URL(origin + '/'); if (u.protocol !== o.protocol || u.host !== o.host || !u.pathname.endsWith('/')) return null;
  return u.pathname + 'index.html' + u.search + u.hash;
}
/** A page meant for a new window opens in the phone's browser, from the public site. null: already an outside address. */
export function outside(href: string, origin: string, server: string): string | null {
  const u = new URL(href, origin + '/'), o = new URL(origin + '/'); return u.protocol === o.protocol && u.host === o.host ? server + u.pathname + u.search + u.hash : null;
}
const PAGES = /^\/(?:tour|guide|zh)(?:\/[a-z-]+)?\/?$/;
/** An address of the temple that opened the app: only its own pages and the few words it understands are followed. */
export function landing(url: string): string | null {
  let u: URL; try { u = new URL(url); } catch { return null; }
  if (u.protocol !== 'https:' || !/^(www\.)?the034\.com$/.test(u.host)) return null;
  if (PAGES.test(u.pathname)) return u.pathname.replace(/\/?$/, '/index.html');
  if (u.pathname !== '/' && u.pathname !== '/index.html') return null;
  const q = new URLSearchParams();
  for (const k of ['room', 'go', 'lang']) { const v = u.searchParams.get(k); if (v && /^[A-Za-z0-9_-]{1,40}$/.test(v)) q.set(k, v); }
  return '/index.html' + (q.size ? '?' + q : '');
}
