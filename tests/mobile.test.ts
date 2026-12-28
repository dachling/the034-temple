// What the apps decide by themselves: where links lead, and that no payment words can appear in them.
// Usage: npm run test:mobile   (after "npm run www" in mobile/, for the last three)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { inApp, landing, outside } from '../mobile/src/links';

test('page links are opened by file name, everything else is left alone', () => {
  for (const o of ['https://localhost', 'capacitor://localhost']) {
    assert.equal(inApp('/tour/', o), '/tour/index.html'); assert.equal(inApp('/tour/zh-hans/#bell', o), '/tour/zh-hans/index.html#bell'); assert.equal(inApp('/?go=garden', o), '/index.html?go=garden');
    assert.equal(inApp('/privacy.html', o), null); assert.equal(inApp('https://example.com/a/', o), null);
    assert.equal(outside('/privacy.html', o, 'https://www.the034.com'), 'https://www.the034.com/privacy.html'); assert.equal(outside('https://example.com/a/', o, 'https://www.the034.com'), null);
  }
});
test('only the temple’s own addresses open something in the app', () => {
  assert.equal(landing('https://www.the034.com/?room=gJWwwAIxBbvl'), '/index.html?room=gJWwwAIxBbvl'); assert.equal(landing('https://the034.com/?go=garden&support=preview&x=1'), '/index.html?go=garden');
  assert.equal(landing('https://www.the034.com/tour/ms'), '/tour/ms/index.html'); assert.equal(landing('https://www.the034.com'), '/index.html');
  for (const bad of ['http://www.the034.com/', 'https://the034.com.evil.example/', 'https://evil.example/?room=gJWwwAIxBbvl', 'javascript:alert(1)', 'https://www.the034.com/api/me', 'nonsense']) assert.equal(landing(bad), null, bad);
  assert.equal(landing('https://www.the034.com/?room=<script>'), '/index.html');
});
test('payment words never appear in the apps, even if payments are switched on for the website', async () => {
  (globalThis as any).window = { lingshan: { platform: 'ios', server: 'https://www.the034.com' } }; (globalThis as any).location = { hostname: 'localhost', search: '?support=preview' };
  const s = await import('../src/temples/the034/support'); assert.equal(s.supportMoney(), false);
  s.SUPPORT.payments = true; s.SUPPORT.link = 'https://pay.example/x'; assert.equal(s.supportMoney(), false);
});
const www = 'mobile/www', packed = { skip: !fs.existsSync(www + '/native.js') && 'the pages are not packed yet' };
test('in every packed page the key is read before the temple’s own code runs', packed, () => {
  const pages = (fs.readdirSync(www, { recursive: true }) as string[]).filter((f) => f.endsWith('.html')); assert.ok(pages.length >= 10);
  for (const f of pages) { const s = fs.readFileSync(`${www}/${f}`, 'utf8'); assert.match(s, /<head>\s*<meta http-equiv="Content-Security-Policy"[^>]+>\s*<script src="\/native\.js"><\/script>/, f); assert.deepEqual([...s.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]).filter((x) => !/^\/(native|selftest)\.js$/.test(x) && !s.includes(`type="lingshan/later" data-src="${x}"`)), [], f); }
});
test('the packed 3D world is the website’s, file for file', packed, () => {
  const a = fs.readdirSync('dist/assets').filter((f) => !/\.(gz|br)$/.test(f)); assert.ok(a.length > 1); for (const f of a) assert.ok(fs.readFileSync('dist/assets/' + f).equals(fs.readFileSync(`${www}/assets/${f}`)), f);
});
test('nothing secret is packed', packed, () => {
  for (const f of (fs.readdirSync(www, { recursive: true }) as string[]).filter((x) => /\.(js|html|json|css)$/.test(x))) { const s = fs.readFileSync(`${www}/${f}`, 'utf8'); assert.doesNotMatch(s, /BEGIN [A-Z ]*PRIVATE KEY|ADMIN_TOKEN|password\s*[:=]\s*["'][^"']{6}|gh[pousr]_[A-Za-z0-9]{20}|AKIA[0-9A-Z]{16}/, f); }
});
