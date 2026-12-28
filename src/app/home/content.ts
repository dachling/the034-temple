import { lang } from '../../engine/i18n';
import { native, share } from '../../platform';

// The long texts (365 days of wisdom, the 53 chapters) are fetched only when a visitor opens them, one language at a time.
const kept = new Map<string, unknown[]>();
/** null when the text could not be fetched (offline): the screen then offers to try again */
export async function loadContent<T>(kind: 'wisdom' | 'pilgrim', l: string = lang()): Promise<T[] | null> {
  const key = `${kind}/${l}`, have = kept.get(key); if (have) return have as T[];
  try {
    const r = await fetch(new URL(`content/${key}.json`, document.baseURI)); if (!r.ok) return null;
    const list = (await r.json()) as T[]; if (!Array.isArray(list) || !list.length) return null;
    kept.set(key, list); return list;
  } catch { return null; }
}

/** save text as a file on the visitor's device; nothing is uploaded */
export function saveFile(name: string, data: string | Blob, type = 'text/plain;charset=utf-8') {
  if (native) { void share({ file: { name, blob: data instanceof Blob ? data : new Blob([data], { type }) } }); return; }
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })); const a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
}
/** a 'YYYY-MM-DD' day written the way the visitor's language writes it */
export const dayText = (day: string, o: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' }) => {
  try { return new Intl.DateTimeFormat(lang() === 'ms' ? 'ms-MY' : lang() === 'en' ? 'en-GB' : lang(), { ...o, timeZone: 'UTC' }).format(new Date(day + 'T00:00:00Z')); } catch { return day; }
};
/** weekday names, Monday first */
export const weekdays = () => Array.from({ length: 7 }, (_, i) => dayText(`2024-01-0${i + 1}`, { weekday: 'narrow' }));
/** the days of a month laid out in weeks (Monday first): null before the first day */
export function monthCells(month: string): (string | null)[] {
  const first = new Date(month + '-01T00:00:00Z'), k = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return [...Array.from({ length: (first.getUTCDay() + 6) % 7 }, () => null), ...Array.from({ length: k }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
}
export const addMonth = (month: string, k: number) => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + k, 1)).toISOString().slice(0, 7); };
