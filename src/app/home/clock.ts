// One clock for everything that depends on the calendar: garden growth, the wisdom calendar, the journey, letters
// and the daily rituals. Days are the visitor's own days, in the time zone they chose (the device's by default).
// On this computer (localhost), on the private test temple or in an automated browser the clock can be moved: ?clock=2027-01-01 or
// window.__t034.home.clock.set('2027-01-01'); live visitors always have the real time.

const TZ_KEY = 't034.tz';
const mayForce = () => (navigator as Navigator & { webdriver?: boolean }).webdriver === true || /^(localhost|127\.0\.0\.1|\[::1\]|test\.the034\.com)$/.test(location.hostname);
const deviceTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; } };
const validTz = (z: unknown): z is string => { if (typeof z !== 'string' || !z) return false; try { new Intl.DateTimeFormat('en', { timeZone: z }); return true; } catch { return false; } };

let offset = 0;
let tz = (() => { try { const z = localStorage.getItem(TZ_KEY); if (validTz(z)) return z; } catch { /* storage disabled */ } return deviceTz(); })();
const parts = (ts: number) => {
  const p: Record<string, string> = {};
  for (const x of new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(ts)) p[x.type] = x.value;
  return p;
};

export interface ClockApi {
  now(): number; day(ts?: number): string; hour(ts?: number): number; between(a: string, b?: string): number; add(day: string, n: number): string;
  tz(): string; setTz(z: string): boolean; forced(): boolean; set(s: string | null): boolean;
}
export const clock: ClockApi = {
  now: () => Date.now() + offset,
  /** the visitor's calendar day, 'YYYY-MM-DD' */
  day(ts = clock.now()) { const p = parts(ts); return `${p.year}-${p.month}-${p.day}`; },
  hour(ts = clock.now()) { const p = parts(ts); return Number(p.hour) + Number(p.minute) / 60; },
  /** whole days from one 'YYYY-MM-DD' to another */
  between(a: string, b = clock.day()) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); },
  add(day: string, n: number) { return new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); },
  tz: () => tz,
  setTz(z: string) { if (!validTz(z)) return false; tz = z; try { localStorage.setItem(TZ_KEY, z); } catch { /* storage disabled */ } return true; },
  forced: () => offset !== 0,
  /** tests only: move to noon of a day, or to an exact time ('2027-01-01T07:00'); null returns to the real time */
  set(s: string | null) {
    if (!mayForce()) return false;
    if (s === null) { offset = 0; return true; }
    const want = Date.parse(s.length === 10 ? s + 'T12:00' : s); if (!Number.isFinite(want)) return false;
    offset = want - Date.now(); return true;
  },
};
const q = new URLSearchParams(location.search).get('clock'); if (q) clock.set(q);

/** Read and write a small record in this browser; a damaged or missing one gives the fallback. */
export const store = {
  get<T>(key: string, fallback: T): T { try { const v = JSON.parse(localStorage.getItem(key) ?? 'null'); return v === null || typeof v !== typeof fallback || Array.isArray(v) !== Array.isArray(fallback) ? fallback : (v as T); } catch { return fallback; } },
  /** false when the browser refused (storage full or switched off), so that the page can say so */
  set(key: string, v: unknown) { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch { return false; } },
};
