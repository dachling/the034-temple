import { LANGS, type Lang, type Localised } from './types';

type Dict = Record<string, string>;
const dicts: Partial<Record<Lang, Dict>> = {};
let current: Lang = 'en';
const listeners: (() => void)[] = [];

export function registerLanguage(lang: Lang, d: Dict) { dicts[lang] = { ...(dicts[lang] ?? {}), ...d }; }
/** add one sentence after each of these texts, in every language (call once, after they are registered) */
export function follow(keys: string[], sentence: string) {
  for (const l of LANGS) { const d = dicts[l], s = d?.[sentence]; if (d && s) for (const k of keys) if (d[k]) d[k] += (/^(zh|ja)/.test(l) ? '' : ' ') + s; }
}
export function lang() { return current; }
export function setLang(l: Lang) {
  current = l;
  localStorage.setItem('t034.lang', l);
  document.documentElement.lang = l;
  listeners.forEach((f) => f());
}
export function onLangChange(f: () => void) { listeners.push(f); }

/** Translate a key with {var} interpolation, falling back to English then the key. */
export function t(key: string, vars?: Record<string, string | number>) {
  let s = dicts[current]?.[key] ?? dicts.en?.[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

export function L(x: Localised | undefined) {
  if (!x) return '';
  if (x[current]) return x[current]!;
  if (current === 'zh-Hant' && x['zh-Hans']) return x['zh-Hans']!;
  if (current === 'zh-Hans' && x['zh-Hant']) return x['zh-Hant']!;
  return x.en;
}

export function detectLang(): Lang {
  const saved = localStorage.getItem('t034.lang') as Lang | null;
  if (saved && LANGS.includes(saved)) return saved;
  const q = new URLSearchParams(location.search).get('lang') as Lang | null;
  if (q && LANGS.includes(q)) return q;
  for (const n of navigator.languages ?? [navigator.language]) {
    const l = n.toLowerCase();
    if (l.startsWith('zh')) return /tw|hk|mo|hant/.test(l) ? 'zh-Hant' : 'zh-Hans';
    if (l.startsWith('ms') || l.startsWith('id')) return 'ms';
    if (l.startsWith('ko')) return 'ko';
    if (l.startsWith('ja')) return 'ja';
    if (l.startsWith('en')) return 'en';
  }
  return 'en';
}

/** Apply translations to all [data-i18n] elements. */
export function translateDom(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n!); });
  root.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle!); el.setAttribute('aria-label', el.title); });
  root.querySelectorAll<HTMLInputElement>('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh!); });
}
