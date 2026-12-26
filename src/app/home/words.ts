import { registerLanguage } from '../../engine/i18n';
import type { Lang } from '../../engine/types';

/** One line per phrase: English, 简体, 繁體, Bahasa Melayu, 한국어, 日本語. */
export type Row = [en: string, hans: string, hant: string, ms: string, ko: string, ja: string];
export type WordTable = Record<string, Row>;
export const ROW_LANGS: Lang[] = ['en', 'zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja'];
export function register(table: WordTable) {
  ROW_LANGS.forEach((l, i) => registerLanguage(l, Object.fromEntries(Object.entries(table).map(([k, r]) => [k, r[i]]))));
}
