// Draws every icon and start-up picture the two apps need from one picture.
//   node scripts/icons.mjs <logo.png>    the owner's approved logo (square, at least 1024 × 1024)
//   node scripts/icons.mjs               TEMPORARY icons that say TEST: never for a store
// Needs Playwright (npm i --no-save playwright@1.63.0 in the main folder).
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const here = path.resolve(import.meta.dirname, '..'), { chromium } = createRequire(path.join(here, '../package.json'))('playwright');
const logo = process.argv[2], src = logo ? `data:image/png;base64,${fs.readFileSync(logo).toString('base64')}` : '';
const b = await chromium.launch(), p = await b.newPage();
const PURPLE = process.env.ICON_COLOR ?? '#4B2A73', DARK = '#1f2a26';
/** share: how much of the square the picture takes; round: cut to a circle; clear: no background */
async function draw(file, size, { share = 1, round = false, clear = false, back = PURPLE, w = size, h = size, empty = false } = {}) {
  await p.setViewportSize({ width: w, height: h }); const s = Math.min(w, h) * share;
  const art = empty ? '' : src ? `<img src="${src}" style="width:${s}px;height:${s}px;${round ? 'border-radius:50%' : ''}">` : `<div style="font:700 ${s * 0.27}px sans-serif;color:#fff;text-align:center;line-height:1.15">测试<br>TEST</div>`;
  await p.setContent(`<style>*{margin:0}html,body{background:${clear || round ? 'transparent' : back}}</style><div style="width:${w}px;height:${h}px;display:grid;place-items:center;${round ? `border-radius:50%;background:${back}` : ''}">${art}</div>`);
  await p.waitForFunction(() => [...document.images].every((i) => i.complete)); fs.mkdirSync(path.dirname(file), { recursive: true }); await p.screenshot({ path: file, omitBackground: clear || round });
}
const res = path.join(here, 'android/app/src/main/res'), ios = path.join(here, 'ios/App/App/Assets.xcassets');
await draw(path.join(ios, 'AppIcon.appiconset/AppIcon-512@2x.png'), 1024);
for (const f of fs.readdirSync(path.join(ios, 'Splash.imageset')).filter((x) => x.endsWith('.png'))) await draw(path.join(ios, 'Splash.imageset', f), 512, { empty: true, back: DARK });
for (const [d, k] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  await draw(`${res}/mipmap-${d}/ic_launcher.png`, 48 * k); await draw(`${res}/mipmap-${d}/ic_launcher_round.png`, 48 * k, { round: true }); await draw(`${res}/mipmap-${d}/ic_launcher_foreground.png`, 108 * k, { clear: true, share: 0.62 });
}
for (const d of fs.readdirSync(res).filter((x) => /^drawable(-(land|port)-.*)?$/.test(x))) if (fs.existsSync(`${res}/${d}/splash.png`)) await draw(`${res}/${d}/splash.png`, 64, { empty: true, back: DARK });
await draw(path.join(here, 'store/play-icon-512.png'), 512); fs.writeFileSync(path.join(res, 'values/ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${PURPLE}</color>\n</resources>\n`);
await b.close(); console.log(logo ? 'icons drawn from ' + path.basename(logo) : 'TEMPORARY icons drawn (they say TEST)');
