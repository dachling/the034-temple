// Runs the real app on an Android emulator or an iPhone simulator, against a temple on this machine. The app tests itself
// (mobile/src/selftest.ts) and reports here; this script takes the pictures from outside and closes and opens the app.
// Usage: node tests/app-selftest.mjs android|ios     (the app is already installed)
// These are SIMULATED devices on a build machine, not phones: speed measured here says nothing about a real phone.
import { execFile, execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path';
const os_ = process.argv[2], APP = 'com.the034.temple', OUT = `tests/screenshots/app-${process.env.SHOT_PREFIX ?? os_}`, MINUTES = Number(process.env.MINUTES ?? 40);
fs.mkdirSync(OUT, { recursive: true });
const run = (c, a, o = {}) => execFileSync(c, a, { maxBuffer: 1e8, ...o });
const phone = os_ === 'android' ? {
  before: () => { for (const p of [8787, 8799]) run('adb', ['reverse', `tcp:${p}`, `tcp:${p}`]); run('adb', ['shell', 'pm', 'clear', APP]); },
  open: () => run('adb', ['shell', 'am', 'start', '-n', `${APP}/.MainActivity`]), close: () => run('adb', ['shell', 'am', 'force-stop', APP]),
  shot: (f) => fs.writeFileSync(f, run('adb', ['exec-out', 'screencap', '-p'])),
} : {
  before: () => {}, open: () => run('xcrun', ['simctl', 'launch', 'booted', APP]), close: () => run('xcrun', ['simctl', 'terminate', 'booted', APP]), shot: (f) => run('xcrun', ['simctl', 'io', 'booted', 'screenshot', f]),
};
// CONTROL=1: the same simulated device showing an almost empty page in Safari for twelve minutes, without the temple
const CONTROL = !!process.env.CONTROL; if (CONTROL) { phone.open = () => run('xcrun', ['simctl', 'openurl', 'booted', 'http://localhost:8799/']); }
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'lingshan-app-')), server = spawn(process.execPath, ['dist-server/index.js'], { env: { ...process.env, PORT: '8787', DATA_FILE: path.join(data, 'store.json') }, stdio: 'inherit' });
const results = []; let phase = 'first', key = '', n = 0, beat = null, beatAt = Date.now(), hellos = 0;
const report = (r) => { results.push(r); console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail === '' || r.detail === undefined ? '' : '  — ' + JSON.stringify(r.detail).slice(0, 500)}`); };
const end = () => {
  fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results.map(({ name, ok, detail }) => ({ name, ok, detail })), null, 1)); server.kill();
  // shown on the run's page
  const line = (r) => `${r.name}: ${JSON.stringify(r.detail ?? '')}`.replace(/%/g, '%25').replace(/\n/g, ' ').slice(0, 900);
  if (process.env.CI) { for (const r of results.filter((x) => !x.ok).slice(0, 8)) console.log('::error title=' + OUT.split('/').pop() + '::' + line(r)); console.log('::notice title=' + OUT.split('/').pop() + '::' + results.filter((r) => r.ok).length + '/' + results.length + ' · ' + results.filter((r) => r.detail && /WebGL|3D place/.test(r.name)).map(line).join(' | ')); }
  if (process.env.CI && os_ === 'ios') console.log('::notice title=' + OUT.split('/').pop() + ' machine::worst values: ' + JSON.stringify(worst));
  const bad = results.filter((r) => !r.ok).length; console.log(`\n${os_}: ${results.length - bad}/${results.length} passed (simulated device)`); process.exit(bad || !finished ? 1 : 0);
};
let finished = false;
http.createServer((q, s) => {
  s.setHeader('access-control-allow-origin', '*'); let b = ''; q.setEncoding('utf8'); q.on('data', (d) => (b += d)); q.on('end', () => {
    const m = b ? JSON.parse(b) : {}, say = (o = {}) => s.end(JSON.stringify(o));
    if (CONTROL && q.url === '/') { s.setHeader('content-type', 'text/html'); setTimeout(() => { report({ name: 'The empty page answered for twelve minutes', ok: true }); finished = true; end(); }, 720e3).unref(); return s.end('<h1>control</h1><script>setInterval(()=>fetch("/beat",{method:"POST",body:"{}"}),10000)</script>'); }
    if (q.url === '/beat') { beat = m; beatAt = Date.now(); return say(); }
    if (q.url === '/hello') { hellos++; beatAt = Date.now(); console.log('page started', hellos, phase); return say({ phase }); }
    if (q.url === '/report') { report(m); return say(); }
    if (q.url === '/shot') { try { phone.shot(`${OUT}/${String(++n).padStart(2, '0')}-${m.name.replace(/\W/g, '')}.png`); } catch (e) { console.log('picture failed', e.message); } return say(); }
    if (q.url === '/key') { key = m.owner; return say(); } // kept in memory only, never printed
    if (q.url === '/same') return say({ same: !!key && key === m.owner });
    if (q.url === '/phase') { phase = m.next; say(); if (phase === 'second') setTimeout(() => { phone.close(); setTimeout(() => phone.open(), 3000); }, 1000); return; }
    if (q.url === '/done') { say(); finished = true; setTimeout(end, 500); return; }
    s.statusCode = 404; say();
  });
}).listen(8799, () => setTimeout(() => { phone.before(); phone.open(); }, 1500));
// iPhone and iPad: the state of the Mac itself, every ten seconds, so that a frozen app can be told from an overloaded machine
const tool = (c, a, ms = 60000) => new Promise((ok) => { const t = Date.now(); execFile(c, a, { timeout: ms, maxBuffer: 1e7 }, (e, o) => ok([e ? '' : String(o), Date.now() - t])); });
const worst = { free: 1e9, swap: 0, load: 0, page: 0, gpu: 0, slow: 0 }; let busy = false;
const watch = async () => {
  if (busy) return; busy = true; const t = Date.now();
  const [[vm], [sw], [la], [ps]] = await Promise.all([tool('vm_stat', []), tool('sysctl', ['-n', 'vm.swapusage']), tool('sysctl', ['-n', 'vm.loadavg']), tool('ps', ['-axo', 'rss=,pcpu=,comm='])]);
  const pg = (n) => Number(new RegExp(n + ':\\s+(\\d+)').exec(vm)?.[1] ?? 0) * 16384 / 1048576, size = Number(/page size of (\d+)/.exec(vm)?.[1] ?? 16384) / 16384;
  const free = Math.round((pg('Pages free') + pg('Pages inactive') + pg('Pages speculative')) * size), packed = Math.round(pg('Pages occupied by compressor') * size), swap = Math.round(Number(/used = ([\d.]+)M/.exec(sw)?.[1] ?? 0)), load = Number(/([\d.]+)/.exec(la)?.[1] ?? 0);
  const all = ps.split('\n').map((l) => /^\s*(\d+)\s+([\d.]+)\s+(.*)$/.exec(l)).filter(Boolean).map((m) => ({ mb: Math.round(m[1] / 1024), cpu: Number(m[2]), n: m[3].split('/').pop() })), big = (re) => Math.max(0, ...all.filter((p) => re.test(p.n)).map((p) => p.mb));
  const page = big(/WebKit\.WebContent/), gpu = big(/WebKit\.GPU/), took = Date.now() - t, quiet = Math.round((Date.now() - beatAt) / 1000);
  Object.assign(worst, { free: Math.min(worst.free, free), swap: Math.max(worst.swap, swap), load: Math.max(worst.load, load), page: Math.max(worst.page, page), gpu: Math.max(worst.gpu, gpu), slow: Math.max(worst.slow, took) });
  console.log(`MAC ${new Date().toISOString().slice(11, 19)} quiet ${quiet}s | free ${free} packed ${packed} swap ${swap} MB | load ${load} | page ${page} gpu ${gpu} MB | asked ${took} ms | ${all.sort((x, y) => y.cpu - x.cpu).slice(0, 5).map((p) => p.n.slice(0, 28) + ' ' + p.cpu + '%').join(', ')}`); busy = false;
};
if (os_ === 'ios') setInterval(() => void watch(), 10000);
// no sign of life for five minutes: say what is known instead of waiting for the end
const alive = () => { try { return os_ === 'android' ? run('adb', ['shell', 'pidof', APP]).toString().trim() : run('xcrun', ['simctl', 'spawn', 'booted', 'launchctl', 'list']).toString().split('\n').filter((l) => l.includes(APP)).join(' '); } catch { return 'not running'; } };
setInterval(() => { if (Date.now() - beatAt > 300e3) { report({ name: 'The app went silent', ok: false, detail: { phase, hellos, beat, process: alive() } }); try { phone.shot(`${OUT}/99-silent.png`); } catch { /* no picture */ } end(); } }, 15000);
setTimeout(() => { report({ name: `Finished within ${MINUTES} minutes`, ok: false, detail: { phase, hellos, beat, process: alive() } }); try { phone.shot(`${OUT}/99-timeout.png`); } catch { /* no picture */ } end(); }, MINUTES * 60e3);
