// EN-07: builds the no-3D temple tour (dist/tour/…, one static page per language) from the same
// TypeScript data the 3D temple uses: zones, legends, fortunes, scriptures and every dictionary.
// Nothing is translated twice: change a legend or a hall name and both experiences follow.
// Run after the client build (vite build / localbuild), before compress.mjs. Usage: node scripts/build-tour.mjs [repoDir]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(process.argv[2] ?? '.');
const dist = path.join(root, 'dist');
const SITE = 'https://www.the034.com';
if (!fs.existsSync(dist)) throw new Error('build the client first (dist/ is missing)');

// ---- load the temple data (TypeScript) through esbuild
const tmp = path.join(os.tmpdir(), `t034-tour-data-${process.pid}.mjs`);
await build({
  stdin: {
    contents: `
      export { THE034 } from './src/temples/the034/config';
      export { DICTS, LANG_NAMES } from './src/temples/the034/i18n';
      export { FEATURE_DICTS, RITUAL_STAMPS } from './src/temples/the034/features';
      export { LEGENDS, LEGEND_DICTS } from './src/temples/the034/legends';
      export { LOTUS_DICTS, LOTUS_ETIQUETTE } from './src/temples/the034/lotus';
      export { HIDDEN, HIDDEN_DICTS } from './src/temples/the034/hidden';
      export { PET_DICTS } from './src/temples/the034/pets';
      export { LOTS } from './src/temples/the034/fortunes';
      export { ACCESS_DICTS, TOUR_PATH } from './src/temples/the034/access';
      export { HALL_DICTS, HALL_ETIQUETTE, HALL_LEGENDS, HALL_STAMPS } from './src/temples/the034/halls';
      export { GARDEN_DICTS, GARDEN_ETIQUETTE, GARDEN_STAMPS } from './src/temples/the034/garden';
      export { COMPANION_DICTS, COMPANION_STAMPS } from './src/temples/the034/companions';
      export { COOP_DICTS, COOP_ETIQUETTE, COOP_STAMPS } from './src/temples/the034/coop';
      export { WONDER_DICTS } from './src/temples/the034/wonders';
      export { CORE_WORDS } from './src/temples/the034/home/core';
      export { TOUR_WORDS } from './src/temples/the034/home/tour';
      export { MONK_QUESTIONS } from './src/temples/the034/features';
      export { DEDICATIONS, PLANT_ORDER, GARDEN_DAYS } from './src/temples/the034/garden';
      export { LANGS } from './src/engine/types';`,
    resolveDir: root, loader: 'ts',
  },
  bundle: true, platform: 'node', format: 'esm', outfile: tmp, logLevel: 'error',
});
const D = await import(pathToFileURL(tmp).href);
fs.rmSync(tmp, { force: true });
const { THE034: CFG, LANGS, LOTS, HIDDEN, TOUR_PATH, LANG_NAMES } = D;
// WD-05 halls add their stories, Little Lotus notes and passport stamps at start-up (main.ts): do the same here,
// on copies, so the tour shows every hall's story and its passport counts exactly what the 3D temple counts
const LEGENDS = { ...D.LEGENDS, ...D.HALL_LEGENDS };
const LOTUS_ETIQUETTE = { ...D.LOTUS_ETIQUETTE, ...D.HALL_ETIQUETTE, ...D.GARDEN_ETIQUETTE, ...D.COOP_ETIQUETTE };
const RITUAL_STAMPS = [...D.RITUAL_STAMPS, ...D.HALL_STAMPS, ...D.GARDEN_STAMPS, ...D.COMPANION_STAMPS, ...D.COOP_STAMPS];

// one dictionary per language, merged in the same order as the 3D app registers them
const ROWS = Object.entries({ ...D.CORE_WORDS, ...D.TOUR_WORDS }); // rows of six: LANGS is in the same order
const dicts = Object.fromEntries(LANGS.map((l, i) => [l, Object.assign(Object.fromEntries(ROWS.map(([k, r]) => [k, r[i]])), D.LOTUS_DICTS[l], D.PET_DICTS[l], D.HIDDEN_DICTS[l], D.ACCESS_DICTS[l], D.DICTS[l], D.FEATURE_DICTS[l], D.LEGEND_DICTS[l], D.HALL_DICTS[l], D.GARDEN_DICTS[l], D.COMPANION_DICTS[l], D.COOP_DICTS[l], D.WONDER_DICTS[l])]));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Localised text plus the language it really is in (missing translations fall back to English). */
const loc = (o, l) => (o[l] ? [o[l], l] : [o.en, 'en']);
const langAttr = (actual, page) => (actual === page ? '' : ` lang="${actual}"`);

// ---- places, in walking order (zones added later by other halls are appended in config order)
const ORDER = ['entrance', 'lanterns', 'sudhana', 'incense', 'bell', 'pagoda', 'willow', 'mainHall', 'guanyin', 'meditation', 'reflection', 'miaoshan', 'longnu', 'library', 'memorial', 'mahavira', 'quarters', 'putuo', 'pond', 'fishbasket', 'tea', 'bamboo', 'waterfall', 'summit'];
const zones = [...CFG.zones].sort((a, b) => {
  const ia = ORDER.indexOf(a.id), ib = ORDER.indexOf(b.id);
  return (ia < 0 ? 1e3 + CFG.zones.indexOf(a) : ia) - (ib < 0 ? 1e3 + CFG.zones.indexOf(b) : ib);
});
const IMG = path.join(root, 'public/tour/img');
const hasImg = (id) => fs.existsSync(path.join(IMG, id + '.webp'));
// the passport counts exactly what the 3D temple counts (main.ts SEAL_KEYS)
const SEAL_KEYS = [...CFG.zones.map((z) => 'zone:' + z.id), ...RITUAL_STAMPS.map(([id]) => 'do:' + id), ...HIDDEN.map((h) => 'find:' + h.id)];
const OFFER_KINDS = ['lantern', 'plaque', 'lotus', 'gratitude', 'memorial'];
const MED_MINUTES = [1, 3, 5, 10];

// words the page's script needs, beyond the static text
const SCENE_WORDS = [
  'koi.fed', 't2.koi.ate', 't2.koi.enough', 'home.full', 'home.cancel', 'journal.save', 'mod.edit', 'mod.delete', 'mod.confirmDelete',
  ...[1, 2, 3, 4, 5].flatMap((i) => ['t2.tea.s' + i, 't2.tea.d' + i]), 't2.tea.again', 't2.walk.lap', 'done.circum', 't2.drum.beat', 'done.drum',
  't2.arhat.bad', 't2.arhat.reached', 't2.arhat.met', 't2.arhat.think', ...[0, 1, 2, 3, 4, 5].map((i) => 't2.arhat.v' + i),
  'ask.next', 'ask.nextA', 'ask.allSeen', 't2.ask.see', ...Array.from({ length: D.MONK_QUESTIONS }, (_, i) => 'ask.a' + (i + 1)),
  't2.jr.saved', 't2.jr.changed', 't2.jr.gone', 't2.jr.empty', 't2.jr.none', 't2.lamp.mine', 't2.lamp.count', 't2.lamp.off', 't2.lamp.slow',
  ...['choose', 'dedicate', 'plant', 'water', 'waterHint', 'watered', 'progress', 'offer', 'offerHint', 'offeredToday', 'offered', 'replant', 'replantSure', 'dedication', 'grew', 'bloom', 'doneOffer', 'stage0', 'stage1', 'stage2', 'stage3', 'stage4'].map((k) => 'garden.' + k),
  ...D.PLANT_ORDER.flatMap((k) => ['garden.kind.' + k, 'garden.mean.' + k]), ...D.DEDICATIONS.map((k) => 'garden.ded.' + k),
];

function page(l) {
  const d = dicts[l];
  const t = (k, v = {}) => (d[k] ?? dicts.en[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => String(v[n] ?? ''));
  const L = (o) => loc(o, l)[0];
  const url = SITE + TOUR_PATH[l];
  const total = zones.length;

  const places = zones.map((z, i) => {
    const name = L(z.name);
    const et = LOTUS_ETIQUETTE[z.id];
    const acts = z.actions.filter((a) => d['action.' + a] || dicts.en['action.' + a]).map((a) => t('action.' + a));
    const parts = [];
    if (hasImg(z.id)) parts.push(`<img src="/tour/img/${z.id}.webp" alt="${esc(t('tour.alt', { place: name }))}" width="640" height="360" loading="${i < 1 ? 'eager' : 'lazy'}" decoding="async">`);
    if (et) parts.push(`<p>${esc(t('lotus.et.' + et))}</p>`);
    if (acts.length) parts.push(`<p class="muted">${esc(t('lotus.do', { list: acts.join(t('lotus.sep')) }))}</p>`);
    const lg = LEGENDS[z.id];
    if (lg && z.actions.includes('legend')) {
      const [body, bl] = loc(lg.body, l), [title, tl] = loc(lg.title, l), [src, sl] = loc(lg.source, l);
      parts.push(`<details class="legend" data-seal="legend"><summary>📖 <span${langAttr(tl, l)}>${esc(title)}</span></summary><div${langAttr(bl, l)}>${body.split('\n\n').map((p) => `<p>${esc(p)}</p>`).join('')}</div><p class="muted small"${langAttr(sl, l)}>${esc(src)}</p></details>`);
    }
    // practices that work without 3D
    const pr = [];
    const has = (a) => z.actions.includes(a);
    if (has('candle')) pr.push(`<div class="practice"><button type="button" class="btn" data-do="candle">🕯 ${esc(t('action.candle'))}</button><p class="result" data-msg="${esc(t('done.candle'))}" hidden></p></div>`);
    if (has('incense')) pr.push(`<div class="practice"><button type="button" class="btn" data-do="incense">🪔 ${esc(t('action.incense'))}</button><p class="result" data-msg="${esc(t('done.incense'))}" hidden></p></div>`);
    if (has('bell')) pr.push(`<div class="practice"><button type="button" class="btn" data-do="bell">🔔 ${esc(t('action.bell'))}</button><p class="result" data-msg="${esc(t('tour.bellRung'))}" hidden></p></div>`);
    if (has('fortune')) pr.push(`<div class="practice fortune"><button type="button" class="btn" data-do="fortune">🎋 ${esc(t('action.fortune'))}</button><div class="result" hidden></div></div>`);
    if (has('scripture')) pr.push(`<div class="practice"><h4>📜 ${esc(t('action.scripture'))}</h4>${CFG.scriptures.map((s) => { const [tx, xl] = loc(s.text, l), [ti, il] = loc(s.title, l); return `<details class="scripture" data-seal="read"><summary${langAttr(il, l)}>${esc(ti)}</summary><div class="scripture-text" tabindex="0"${langAttr(xl, l)}>${esc(tx)}</div><p class="muted small">${esc(t('scripture.source'))}: ${esc(s.source)}</p></details>`; }).join('')}</div>`);
    if (has('meditate')) pr.push(`<div class="practice meditate"><h4>🧘 ${esc(t('action.meditate'))}</h4><p class="small">${esc(t('med.intro'))}</p><div class="row"><label><span class="sr">${esc(t('action.meditate'))}</span><select data-med-min>${MED_MINUTES.map((m) => `<option value="${m}"${m === 3 ? ' selected' : ''}>${esc(t('med.min', { n: m }))}</option>`).join('')}</select></label><button type="button" class="btn" data-do="meditate">${esc(t('tour.begin'))}</button><button type="button" class="btn ghost" data-do="medstop" hidden>${esc(t('act.stop'))}</button></div><p class="timer" aria-hidden="true" hidden></p><p class="result" data-msg="${esc(t('done.meditate'))}" hidden></p></div>`);
    // the moving practices (src/tour/scenes): a picture that answers, its controls, and words that are read out
    const scene = (id, icon, title, how, alt, size, controls, after = '') => pr.push(`<div class="practice scene" data-scene="${id}" role="group" aria-labelledby="s-${z.id}-${id}"><h4 id="s-${z.id}-${id}">${icon} ${esc(title)}</h4>${how ? `<p class="small">${esc(how)}</p>` : ''}${alt ? `<canvas width="${size[0]}" height="${size[1]}" role="img" aria-label="${esc(alt)}"></canvas>` : ''}${controls}<p class="result" hidden></p>${after}</div>`);
    const btn = (label, attr = '', cls = 'btn') => `<button type="button" class="${cls}"${attr && ' ' + attr}>${esc(label)}</button>`;
    const row = (...x) => `<div class="row controls">${x.join('')}</div>`;
    const note = (s) => `<p class="muted small">${esc(s)}</p>`;
    const dedOptions = D.DEDICATIONS.map((k) => `<option value="${k}">${esc(t('garden.ded.' + k))}</option>`).join('');
    if (has('koi')) scene('koi', '🐟', t('action.koi'), t('t2.koi.how'), t('t2.koi.alt'), [640, 340], row(btn(t('action.koi'))));
    if (has('tea')) scene('tea', '🍵', t('action.tea'), t('t2.tea.how'), t('t2.tea.alt'), [640, 330], `<ol class="steps small">${[1, 2, 3, 4, 5].map((i) => `<li>${esc(t('t2.tea.s' + i))}</li>`).join('')}</ol>` + row(btn(t('t2.tea.s1'))));
    if (has('circumambulate')) scene('walk', '🔄', t('action.circumambulate'), t('t2.walk.how') + (l.startsWith('zh') || l === 'ja' ? '' : ' ') + t('act.circumHint'), t('t2.walk.alt'), [640, 400], row(btn(t('t2.walk.go'), 'data-w="go"', 'btn hold'), btn(t('t2.walk.auto'), 'data-w="auto" aria-pressed="false"', 'btn ghost')));
    if (has('arhats')) scene('arhats', '🙏', t('action.arhats'), t('t2.arhat.how'), t('t2.arhat.alt'), [640, 400], row(`<label>${esc(t('t2.arhat.from'))} <select>${Array.from({ length: 18 }, (_, i) => `<option value="${i + 1}">${esc(t('t2.arhat.n', { n: i + 1 }))}</option>`).join('')}</select></label>`, btn(t('t2.arhat.meet'), 'data-a="meet"', 'btn ghost')) + row(`<label>${esc(t('t2.arhat.age'))} <input type="number" inputmode="numeric" min="1" max="120" autocomplete="off"></label>`, btn(t('t2.arhat.count'), 'data-a="count"')), note(t('t2.arhat.note')));
    if (has('drum')) scene('drum', '🥁', t('action.drum'), t('act.drumHint'), t('t2.drum.alt'), [640, 360], row(btn(t('action.drum'))));
    if (has('garden')) scene('garden', '🌱', t('garden.title'), t('garden.intro', { n: D.GARDEN_DAYS }), t('garden.title'), [640, 360], '<div class="controls"></div>', note(t('garden.private')));
    if (has('lamps')) scene('lamps', '🪔', t('action.lamps'), t('coop.lampHint'), t('t2.lamp.alt'), [640, 350], `<p class="count small"></p>` + row(`<label>${esc(t('t2.lamp.ded'))} <select>${dedOptions}</select></label>`, btn(t('t2.lamp.light'))));
    if (has('ask')) scene('ask', '🏮', t('t2.ask.title'), t('t2.ask.label'), '', null, `<div class="talk"></div><p class="lab">${esc(t('t2.ask.choose'))}</p><div class="asks">${Array.from({ length: D.MONK_QUESTIONS }, (_, i) => btn(t('ask.q' + (i + 1)), `data-q="${i + 1}"`, 'btn ghost slim')).join('')}${btn('🧭 ' + t('ask.next'), 'data-q="next"', 'btn ghost slim')}</div>`);
    if (has('journal')) scene('journal', '📓', t('action.journal'), t('journal.private'), '', null, `<textarea rows="4" maxlength="4000" aria-label="${esc(t('action.journal'))}" placeholder="${esc(t('journal.placeholder'))}"></textarea>` + row(btn(t('journal.save'), 'data-j="save"')), `<h5>${esc(t('t2.jr.list'))}</h5><ul class="entries"></ul>`);
    const kinds = OFFER_KINDS.filter(has);
    if (kinds.length) {
      const fid = 'f-' + z.id;
      pr.push(`<form class="practice offer" data-kinds="${kinds.join(',')}" novalidate><h4>✎ ${esc(t('board.title'))}</h4>
<p class="small" data-write>${esc(t('write.' + kinds[0]))}</p>
${kinds.length > 1 ? `<label for="${fid}-k">${esc(t('tour.kind'))}</label><select id="${fid}-k" name="kind">${kinds.map((k) => `<option value="${k}" data-write="${esc(t('write.' + k))}">${esc(t('action.' + k))}</option>`).join('')}</select>` : `<input type="hidden" name="kind" value="${kinds[0]}">`}
<label for="${fid}-n">${esc(t('settings.name'))}</label><input id="${fid}-n" name="name" maxlength="24" autocomplete="nickname">
<label for="${fid}-t">${esc(t('write.offer'))}</label><textarea id="${fid}-t" name="text" maxlength="200" rows="3" placeholder="${esc(t('write.placeholder'))}"></textarea>
<p class="muted small">${esc(t('write.rules'))}</p><button type="submit" class="btn">${esc(t('write.offer'))}</button><p class="result" role="status"></p>
<details class="recent"><summary>${esc(t('tour.recent'))}</summary><ul class="items"></ul></details></form>`);
    }
    if (pr.length) parts.push(`<section class="practices" aria-labelledby="pr-${z.id} h-${z.id}"><h3 id="pr-${z.id}">${esc(t('tour.practices'))}</h3>${pr.join('\n')}</section>`);
    const prev = zones[i - 1], next = zones[i + 1];
    const nav = `<nav class="pn" aria-label="${esc(t('tour.place', { n: i + 1, total }))}">${prev ? `<a href="#p-${prev.id}" rel="prev">← ${esc(t('tour.prev'))}: ${esc(L(prev.name))}</a>` : ''}<a href="#places">↑ ${esc(t('tour.top'))}</a>${next ? `<a href="#p-${next.id}" rel="next">${esc(t('tour.next'))}: ${esc(L(next.name))} →</a>` : ''}</nav>`;
    return `<article id="p-${z.id}" class="place" data-zone="${z.id}" aria-labelledby="h-${z.id}" tabindex="-1">
<p class="step muted small">${esc(t('tour.place', { n: i + 1, total }))} <span class="sealed" hidden>· 🔴 ${esc(t('tour.sealed'))}</span></p>
<h2 id="h-${z.id}">${esc(name)}${l.startsWith('zh') || z.name[l] === z.name['zh-Hant'] ? '' : ` <span class="zh" lang="zh-Hant">${esc(z.name['zh-Hant'] ?? '')}</span>`}</h2>
${parts.join('\n')}
${nav}</article>`;
  }).join('\n');

  const sealLabel = (k) => k.startsWith('zone:') ? L(CFG.zones.find((z) => z.id === k.slice(5)).name) : k.startsWith('find:') ? t(`find.${k.slice(5)}.name`) : t(RITUAL_STAMPS.find(([id]) => id === k.slice(3))[1]);
  const data = {
    lang: l, temple: CFG.id, sealKeys: SEAL_KEYS, labels: Object.fromEntries(SEAL_KEYS.map((k) => [k, sealLabel(k)])),
    s: Object.fromEntries(['passport.count', 'passport.new', 'passport.complete', 'fortune.shake', 'fortune.lot', 'fortune.grade1', 'fortune.grade2', 'fortune.grade3', 'fortune.note', 'fortune.keep', 'fortune.kept', 'fortune.again', 'tour.left', 'write.empty', 'write.done', 'write.error', 'board.empty', 'mod.report', 'mod.reported', 'visitors.human', ...SCENE_WORDS].map((k) => [k, d[k] ?? dicts.en[k] ?? k])), // raw: the page fills {placeholders}
    lots: LOTS.map((x) => ({ n: x.n, grade: x.grade, poem: l === 'zh-Hant' ? x.poem['zh-Hant'] : x.poem['zh-Hans'], meaning: L(x.meaning) })),
  };
  const alt = LANGS.map((x) => `<link rel="alternate" hreflang="${x}" href="${SITE + TOUR_PATH[x]}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${SITE}/tour/">`;
  const name = L(CFG.name);
  return `<!DOCTYPE html>
<html lang="${l}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t('tour.title'))} · ${esc(name)}</title>
<meta name="description" content="${esc(t('tour.desc'))}">
<link rel="canonical" href="${url}">
${alt}
<meta property="og:type" content="article">
<meta property="og:site_name" content="灵山寺 Lingshan Temple Online">
<meta property="og:title" content="${esc(t('tour.title'))}">
<meta property="og:description" content="${esc(t('tour.desc'))}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og.jpg">
<meta name="theme-color" content="#1f2a26">
<link rel="stylesheet" href="/tour/tour.css">
</head>
<body>
<a class="skip" href="#tour">${esc(t('tour.skip'))}</a>
<header class="top">
<p class="brand"><a href="${TOUR_PATH[l]}">🪷 ${esc(name)}</a></p>
<nav aria-label="${esc(t('tour.langs'))}" class="langs"><ul>${LANGS.map((x) => `<li><a href="${TOUR_PATH[x]}" hreflang="${x}" lang="${x}"${x === l ? ' aria-current="page"' : ''}>${esc(LANG_NAMES[x])}</a></li>`).join('')}</ul></nav>
</header>
<main id="tour" tabindex="-1">
<h1>${esc(t('tour.title'))}</h1>
<p class="lead">${esc(t('tour.intro'))}</p>
<p><a class="btn go" href="/">${esc(t('tour.enter3d'))}</a></p>
<section id="passport" class="passport" aria-labelledby="pp-h"><h2 id="pp-h">📕 ${esc(t('passport.title'))}</h2><p class="small">${esc(t('passport.intro'))}</p><p id="pp-count" class="count">${esc(t('passport.count', { n: 0, total: SEAL_KEYS.length }))}</p></section>
<nav id="places" class="contents" aria-labelledby="places-h"><h2 id="places-h">${esc(t('tour.contents'))}</h2><ol>${zones.map((z) => `<li><a href="#p-${z.id}">${esc(L(z.name))}</a></li>`).join('')}</ol></nav>
${places}
</main>
<footer class="foot"><p class="small">${esc(t('tour.footer'))}</p><p class="small"><a href="/">${esc(t('tour.enter3d'))}</a> · <a href="${l.startsWith('zh') ? '/zh/' : '/guide/'}">${esc(t('entry.about'))}</a> · <a href="/privacy.html">${esc(t('entry.privacy'))}</a></p></footer>
<div id="tour-status" class="status" role="status" aria-live="polite"></div>
<script type="application/json" id="tour-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script src="/tour/tour.js" defer></script>
</body>
</html>
`;
}

// ---- write pages, script and styles
const out = path.join(dist, 'tour');
fs.mkdirSync(out, { recursive: true });
for (const l of LANGS) {
  const dir = path.join(dist, TOUR_PATH[l]);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page(l));
}
await build({ entryPoints: [path.join(root, 'src/tour/tour.ts')], bundle: true, minify: true, format: 'iife', target: 'es2020', outfile: path.join(out, 'tour.js'), logLevel: 'error' });
await build({ entryPoints: [path.join(root, 'src/tour/tour.css')], bundle: true, minify: true, outfile: path.join(out, 'tour.css'), logLevel: 'error' });
const size = (f) => fs.statSync(path.join(out, f)).size;
console.log(`tour built: ${LANGS.length} languages, ${zones.length} places, html ${size('index.html')} B (en), js ${size('tour.js')} B, css ${size('tour.css')} B`);
