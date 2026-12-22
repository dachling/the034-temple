// EN-07: captures one small picture of every place for the no-3D tour (public/tour/img/<zone>.webp)
// from the running 3D temple. Re-run after adding or changing a hall, then rebuild.
// Usage: start the server (npm start), then `node scripts/tour-shots.mjs [baseUrl] [zoneId ...]`
// Needs Playwright (installed for the tests: npm i --no-save playwright).
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.argv[2] ?? 'http://localhost:8787';
const only = process.argv.slice(3);
const OUT = 'public/tour/img';
const W = 640, H = 360, QUALITY = 0.55;
// Framing: by default the camera stands a few metres behind the zone's stand point, looking at what it faces.
// Places whose default view is blocked or too close have their own camera ([x, z] → [x, z], heights in metres).
const INDOOR = ['mainHall', 'guanyin', 'meditation', 'library', 'memorial', 'mahavira'];
const PRESET = {
  entrance: { cam: [0, 106], look: [0, 62], h: 3.2, lh: 4 },
  lanterns: { cam: [-20, 64], look: [-27, 47], h: 3, lh: 3 },
  pagoda: { cam: [22, 48], look: [22, 30], h: 2.5, lh: 7 },
  quarters: { cam: [9, -46.5], look: [0, -56], h: 2.4, lh: 2.2 },
  tea: { cam: [-50, 22], look: [-60, 12], h: 3, lh: 1.5 },
  waterfall: { cam: [-52, -56], look: [-64, -70], h: 3, lh: 7 },
  summit: { cam: [90, -76.5], look: [100, -84], h: 1.9, lh: 2.6 },
};
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(`${BASE}/?lang=en`);
await page.evaluate(() => { localStorage.setItem('t034.prefs', JSON.stringify({ name: 'Pilgrim', time: 'day', quality: 'high', season: 'spring', weather: 'clear', showNames: false })); localStorage.setItem('t034.oriented', '1'); localStorage.setItem('t034.lotus', 'off'); });
await page.reload();
await page.evaluate(() => document.querySelector('#entry-go').click());
await page.waitForFunction(() => window.__t034?.world && !document.querySelector('#hud').hidden, null, { timeout: 180000 });
await page.addStyleTag({ content: '#hud, #toasts, .context-lost { visibility: hidden !important; }' });
const zones = await page.evaluate(() => window.__t034.world.cfg.zones.map((z) => z.id));
let total = 0;
for (const id of zones) {
  if (only.length && !only.includes(id)) continue;
  await page.evaluate(([zid, preset]) => {
    const a = window.__t034; const z = a.world.cfg.zones.find((x) => x.id === zid);
    // stand where the camera will be, so its height follows the ground there
    const [x, zz] = preset?.cam ?? z.stand ?? [z.center[0], z.center[1] + Math.min(5, z.radius - 1)];
    const f = preset?.look ?? z.face ?? z.center;
    a.controls.teleport(x, zz, Math.atan2(f[0] - x, f[1] - zz));
  }, [id, PRESET[id] ?? null]);
  await page.waitForTimeout(2500); // the zone and nearby detail stream in
  // take over the camera: avatar and name tags hidden, the view framed on the place
  await page.evaluate(([zid, preset, indoor]) => {
    const a = window.__t034; const z = a.world.cfg.zones.find((x) => x.id === zid);
    const [sx, sz] = z.stand ?? [z.center[0], z.center[1] + Math.min(5, z.radius - 1)];
    const f = z.face ?? z.center;
    let cam, look, h = 2.6, lh = 1.6;
    if (preset) ({ cam, look, h, lh } = preset);
    else { const dx = sx - f[0], dz = sz - f[1], n = Math.hypot(dx, dz) || 1, back = indoor ? 3.5 : 5; cam = [sx + (dx / n) * back, sz + (dz / n) * back]; look = f; }
    a.controls.update = () => {}; a.controls.firstPerson = true;
    const y0 = a.controls.pos.y;
    a.camera.position.set(cam[0], y0 + h, cam[1]); a.camera.lookAt(look[0], y0 + lh, look[1]);
    a.world.scene.traverse((o) => { if (o.isSprite && o.renderOrder === 10) o.visible = false; });
  }, [id, PRESET[id] ?? null, INDOOR.includes(id)]);
  await page.waitForTimeout(1200);
  const png = await page.screenshot({ type: 'png' });
  // scale down and encode as WebP inside the browser (no image tools needed)
  const webp = await page.evaluate(async ([b64, w, h, q]) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
    return c.toDataURL('image/webp', q).split(',')[1];
  }, [png.toString('base64'), W, H, QUALITY]);
  const buf = Buffer.from(webp, 'base64');
  fs.writeFileSync(`${OUT}/${id}.webp`, buf);
  total += buf.length;
  console.log(`${id}: ${(buf.length / 1024).toFixed(1)} KB`);
  // hand the camera back for the next teleport
  await page.evaluate(() => { const a = window.__t034; delete a.controls.update; a.controls.firstPerson = false; });
}
console.log(`total ${(total / 1024).toFixed(0)} KB`);
await browser.close();
