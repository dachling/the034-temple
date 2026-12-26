// Checks the written content (content/README.md) and writes one compact file per language to public/content/.
// Runs before the client build: any missing day, empty text or repeated line stops the build.
// Option: --check only checks.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'content'), OUT = path.join(ROOT, 'public', 'content');
const LANGS = ['en', 'zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja'];
const ART = 'lotus bodhi bamboo moon lantern bridge mountain tea koi bell stones rain sunrise boat path bird plum candle cloud pagoda stars river maple incense orchid butterfly'.split(' ');
const SCENES = 'sea mountain city palace forest garden night river temple market sky tower'.split(' ');
const FIGURES = 'monk nun layman laywoman boy girl king brahmin merchant goddess bodhisattva ascetic couple'.split(' ');
const DAYS = 365, CHAPTERS = 53;
const errors = [];
const bad = (m) => errors.push(m);

const read = (dir) => {
  const d = path.join(SRC, dir); if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter((f) => /^part-.*\.json$/.test(f)).sort().flatMap((f) => {
    try { const j = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')); if (!Array.isArray(j)) throw new Error('not a list'); return j.map((e) => ({ ...e, _f: `${dir}/${f}` })); }
    catch (e) { bad(`${dir}/${f}: ${e.message}`); return []; }
  });
};
/** letters and numbers only, so that a changed comma does not hide a repeat */
const norm = (s) => s.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, '');
const texts = (e, where, fields) => {
  for (const l of LANGS) for (const f of fields) {
    const v = e[l]?.[f];
    if (typeof v !== 'string' || !v.trim()) bad(`${where} ${l}.${f} is empty`);
    else if (/\uFFFD|\bTODO\b|undefined|\[object/.test(v)) bad(`${where} ${l}.${f} looks damaged: ${v.slice(0, 60)}`);
  }
};
const repeats = (list, key, fields, name) => {
  for (const l of LANGS) for (const f of fields) {
    const seen = new Map();
    for (const e of list) { const v = e[l]?.[f]; if (typeof v !== 'string') continue; const n = norm(v); if (seen.has(n)) bad(`${name} ${seen.get(n)} and ${e[key]} have the same ${l}.${f}: ${v.slice(0, 80)}`); else seen.set(n, e[key]); }
  }
};
const numbered = (list, key, total, name) => {
  const by = new Map(); for (const e of list) { if (!Number.isInteger(e[key]) || e[key] < 1 || e[key] > total) bad(`${e._f}: ${name} number ${e[key]}`); else if (by.has(e[key])) bad(`${name} ${e[key]} is written twice`); else by.set(e[key], e); }
  return { by, missing: Array.from({ length: total }, (_, i) => i + 1).filter((n) => !by.has(n)) };
};

// ---- wisdom: 365 days
const W = ['t', 'w', 'x', 'q', 'k'];
const wisdom = read('wisdom').sort((a, b) => a.day - b.day);
const days = numbered(wisdom, 'day', DAYS, 'day');
if (days.missing.length) bad(`wisdom days missing: ${days.missing.join(', ')}`);
for (const e of wisdom) {
  texts(e, `day ${e.day}`, W);
  if (!ART.includes(e.art)) bad(`day ${e.day}: unknown art ${e.art}`);
  if (![3, 5, 10].includes(e.med)) bad(`day ${e.day}: meditation minutes ${e.med}`);
}
repeats(wisdom, 'day', W, 'days');

// ---- the fifty-three visits of Sudhana
const P = ['name', 'place', 'story', 'gate', 'explain', 'q'];
const pilgrim = read('pilgrim').sort((a, b) => a.n - b.n);
const chapters = numbered(pilgrim, 'n', CHAPTERS, 'chapter');
if (chapters.missing.length) bad(`pilgrimage chapters missing: ${chapters.missing.join(', ')}`);
for (const e of pilgrim) {
  texts(e, `chapter ${e.n}`, P);
  if (!SCENES.includes(e.scene)) bad(`chapter ${e.n}: unknown scene ${e.scene}`);
  if (!FIGURES.includes(e.figure)) bad(`chapter ${e.n}: unknown figure ${e.figure}`);
  if (!/^#[0-9a-f]{6}$/i.test(e.tint ?? '')) bad(`chapter ${e.n}: tint ${e.tint}`);
  if (!e.ref || !e.zhName || !Array.isArray(e.sources) || !e.sources.length || !e.sources.every((s) => /^https:\/\/\S+$/.test(s))) bad(`chapter ${e.n}: reference, Chinese name or sources missing`);
}
repeats(pilgrim, 'n', ['story', 'explain', 'q'], 'chapters');

if (errors.length) { console.error(`content: ${errors.length} problem(s)\n  ` + errors.join('\n  ')); process.exit(1); }
if (process.argv.includes('--check')) { console.log(`content is sound: ${wisdom.length} days, ${pilgrim.length} chapters, ${LANGS.length} languages`); process.exit(0); }

const write = (kind, l, data) => { fs.mkdirSync(path.join(OUT, kind), { recursive: true }); fs.writeFileSync(path.join(OUT, kind, l + '.json'), JSON.stringify(data)); };
for (const l of LANGS) {
  // zh is the line in Chinese shown above the visitor's own language (with its theme), for the languages that are not Chinese
  write('wisdom', l, wisdom.map((e) => ({ day: e.day, art: e.art, med: e.med, ...Object.fromEntries(W.map((f) => [f, e[l][f].trim()])), ...(l.startsWith('zh') ? {} : { zt: e['zh-Hans'].t, zw: e['zh-Hans'].w }) })));
  write('pilgrim', l, pilgrim.map((e) => ({ n: e.n, id: e.id, sanskrit: e.sanskrit, zhName: e.zhName, ref: e.ref, sources: e.sources, scene: e.scene, figure: e.figure, tint: e.tint, ...Object.fromEntries(P.map((f) => [f, e[l][f].trim()])) })));
}
console.log(`content: ${wisdom.length} days and ${pilgrim.length} chapters written for ${LANGS.length} languages`);
