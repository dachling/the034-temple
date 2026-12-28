// Runs the real app on an Android emulator or an iPhone simulator, against a temple on this machine. The app tests itself
// (mobile/src/selftest.ts) and reports here; this script takes the pictures from outside and closes and opens the app.
// Usage: node tests/app-selftest.mjs android|ios     (the app is already installed)
// These are SIMULATED devices on a build machine, not phones: speed measured here says nothing about a real phone.
import { execFileSync, spawn } from 'node:child_process';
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
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'lingshan-app-')), server = spawn(process.execPath, ['dist-server/index.js'], { env: { ...process.env, PORT: '8787', DATA_FILE: path.join(data, 'store.json') }, stdio: 'inherit' });
const results = []; let phase = 'first', key = '', n = 0, beat = null, beatAt = Date.now(), hellos = 0;
const report = (r) => { results.push(r); console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail === '' || r.detail === undefined ? '' : '  — ' + JSON.stringify(r.detail).slice(0, 500)}`); };
const end = () => {
  fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results.map(({ name, ok, detail }) => ({ name, ok, detail })), null, 1)); server.kill();
  // shown on the run's page
  const line = (r) => `${r.name}: ${JSON.stringify(r.detail ?? '')}`.replace(/%/g, '%25').replace(/\n/g, ' ').slice(0, 900);
  if (process.env.CI) { for (const r of results.filter((x) => !x.ok).slice(0, 8)) console.log('::error title=' + OUT.split('/').pop() + '::' + line(r)); console.log('::notice title=' + OUT.split('/').pop() + '::' + results.filter((r) => r.ok).length + '/' + results.length + ' · ' + results.filter((r) => r.detail && /WebGL|3D place/.test(r.name)).map(line).join(' | ')); }
  const bad = results.filter((r) => !r.ok).length; console.log(`\n${os_}: ${results.length - bad}/${results.length} passed (simulated device)`); process.exit(bad || !finished ? 1 : 0);
};
let finished = false;
http.createServer((q, s) => {
  s.setHeader('access-control-allow-origin', '*'); let b = ''; q.setEncoding('utf8'); q.on('data', (d) => (b += d)); q.on('end', () => {
    const m = b ? JSON.parse(b) : {}, say = (o = {}) => s.end(JSON.stringify(o));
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
// iPhone and iPad: what the page's and the graphics' processes are doing while the page does not answer (main thread, from macOS itself)
let looks = 0;
const look = () => {
  const names = (f) => { const t = fs.readFileSync(f, 'utf8').split('\n'), i = t.findIndex((l) => /Thread_.*(main-thread|DispatchQueue_1)/.test(l)); if (i < 0) return 'no main thread'; const out = []; for (const l of t.slice(i + 1)) { if (/^\s+\d+ Thread_/.test(l) || !l.trim()) break; const m = /(\d+) (.+?)  \(in (.+?)\)/.exec(l); if (m) out.push(m[1] + ' ' + m[2].replace(/\(.*/, '').slice(0, 70)); } return out.slice(-45).join(' < '); };
  let ps = ''; try { ps = run('ps', ['-axo', 'pid=,pcpu=,rss=,etime=,comm=']).toString().split('\n').filter((l) => /WebKit\.(WebContent|GPU)/.test(l)).join('\n'); } catch { /* none */ }
  for (const l of ps.split('\n').filter(Boolean)) {
    const [pid, cpu, rss, age] = l.trim().split(/\s+/), kind = /GPU/.test(l) ? 'GPU' : 'page', f = `${OUT}/silent-${looks}-${kind}-${pid}.txt`;
    try { run('sudo', ['-n', 'sample', pid, '3', '-mayDie', '-file', f], { stdio: 'ignore', timeout: 90000 }); console.log(`::notice title=${OUT.split('/').pop()} silent ${Math.round((Date.now() - beatAt) / 1000)}s ${kind} cpu ${cpu} mem ${Math.round(rss / 1024)}MB age ${age}::${names(f).slice(0, 3500)}`); } catch (e) { console.log('no sample', kind, pid, e.message.slice(0, 200)); }
  }
};
if (os_ === 'ios') setInterval(() => { const s = Date.now() - beatAt; if (s < 45e3) { if (looks) console.log('::notice::the page answers again'); looks = 0; } else if ((looks === 0 && s > 60e3) || (looks === 1 && s > 200e3)) { looks++; look(); } }, 5000);
// no sign of life for five minutes: say what is known instead of waiting for the end
const alive = () => { try { return os_ === 'android' ? run('adb', ['shell', 'pidof', APP]).toString().trim() : run('xcrun', ['simctl', 'spawn', 'booted', 'launchctl', 'list']).toString().split('\n').filter((l) => l.includes(APP)).join(' '); } catch { return 'not running'; } };
setInterval(() => { if (Date.now() - beatAt > 300e3) { report({ name: 'The app went silent', ok: false, detail: { phase, hellos, beat, process: alive() } }); try { phone.shot(`${OUT}/99-silent.png`); } catch { /* no picture */ } end(); } }, 15000);
setTimeout(() => { report({ name: `Finished within ${MINUTES} minutes`, ok: false, detail: { phase, hellos, beat, process: alive() } }); try { phone.shot(`${OUT}/99-timeout.png`); } catch { /* no picture */ } end(); }, MINUTES * 60e3);
