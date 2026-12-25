// Make the entry screen's portraits of the six visitor looks (public/looks/<n>.webp) from the real 3D figure.
// Run after changing src/engine/avatar.ts, figure.ts or ROBES:  node scripts/look-shots.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public/looks'); fs.mkdirSync(out, { recursive: true });
const contents = `import * as THREE from 'three'; import { Avatar, ROBES } from './src/engine/avatar'; Object.assign(window, { THREE, Avatar, ROBES });`;
const js = await build({ stdin: { contents, resolveDir: root, loader: 'ts' }, bundle: true, write: false, format: 'iife', target: 'es2022', define: { 'import.meta.env': '{}' } });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.addScriptTag({ content: js.outputFiles[0].text });
const shots = await page.evaluate(() => {
  const { THREE, Avatar, ROBES } = window;
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(192, 192); r.toneMapping = THREE.ACESFilmicToneMapping;
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20); cam.position.set(0, 1.48, 2.05); cam.lookAt(0, 1.4, 0);
  return ROBES.map((look) => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0xe6dcc8);
    s.add(new THREE.HemisphereLight(0xffffff, 0xb8a890, 1.7)); const d = new THREE.DirectionalLight(0xfff2e0, 2.2); d.position.set(2, 4, 5); s.add(d);
    const a = new Avatar(look, 'Portrait'); a.showLabel(false); a.root.rotation.y = -0.12; a.update(1, 1); s.add(a.root);
    r.render(s, cam); return r.domElement.toDataURL('image/webp', 0.86);
  });
});
shots.forEach((u, i) => fs.writeFileSync(path.join(out, `${i}.webp`), Buffer.from(u.split(',')[1], 'base64')));
await browser.close();
console.log(`${shots.length} portraits, ${shots.reduce((n, u) => n + u.length * 0.75, 0) / 1024 | 0} KB`);
