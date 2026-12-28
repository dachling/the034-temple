// Packs the temple for the apps: builds the website from ../src exactly as it is, copies it to www/, and puts the
// apps' start-up script in front. Nothing of the temple is changed here, so the apps can never drift from the site.
//   LINGSHAN_SERVER    the shared server (default https://www.the034.com)
//   LINGSHAN_SELFTEST  test builds only: where the app reports its own checks (src/selftest.ts)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const here = path.resolve(import.meta.dirname, '..'), site = path.resolve(here, '..'), www = path.join(here, 'www');
const server = (process.env.LINGSHAN_SERVER ?? 'https://www.the034.com').replace(/\/$/, ''), report = process.env.LINGSHAN_SELFTEST ?? '';
const local = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/;
if (!/^https:\/\/[a-z0-9.-]+$/.test(server) && !(report && local.test(server))) throw new Error(`LINGSHAN_SERVER must be https (a local address only in a self-test build): ${server}`);
if (report && !local.test(report)) throw new Error('LINGSHAN_SELFTEST must be a local address');

if (!process.argv.includes('--no-build')) execSync('npm run build', { cwd: site, stdio: 'inherit' });
fs.rmSync(www, { recursive: true, force: true });
fs.cpSync(path.join(site, 'dist'), www, { recursive: true, filter: (f) => !/\.(gz|br|map)$|robots\.txt$|sitemap\.xml$/.test(f) });

const common = { bundle: true, minify: true, format: 'iife', target: ['es2022', 'safari16.4', 'chrome111'], define: { __SERVER__: JSON.stringify(server), __REPORT__: JSON.stringify(report) }, absWorkingDir: here };
await build({ ...common, entryPoints: ['src/native.ts'], outfile: path.join(www, 'native.js') });
if (report) await build({ ...common, entryPoints: ['src/selftest.ts'], outfile: path.join(www, 'selftest.js') });

const ws = server.replace(/^http/, 'ws');
const csp = `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: capacitor: https://localhost; connect-src 'self' data: blob: capacitor: https://localhost ${server} ${ws}${report ? ' ' + report : ''}; media-src 'self' blob: data:; font-src 'self' data:; object-src 'none'; base-uri 'self'`;
const pages = fs.readdirSync(www, { recursive: true }).map(String).filter((f) => f.endsWith('.html')); let started = 0;
for (const f of pages) {
  let s = fs.readFileSync(path.join(www, f), 'utf8');
  // the page's own scripts wait for the visitor's key (src/native.ts starts them)
  s = s.replace(/<script\b([^>]*)\bsrc="([^"]+)"([^>]*)><\/script>/g, (_, a, src, b) => { started++; return `<script type="lingshan/later" data-src="${src}"${/type="module"/.test(a + b) ? ' data-module' : ''}></script>`; });
  s = s.replace(/<head>/, `<head>\n  <meta http-equiv="Content-Security-Policy" content="${csp}">\n  <script src="/native.js"></script>${report ? '\n  <script src="/selftest.js" defer></script>' : ''}`);
  if (!s.includes('/native.js')) throw new Error('no <head> in ' + f);
  fs.writeFileSync(path.join(www, f), s);
}
if (started < 2) throw new Error('the pages\' own scripts were not found: has the build changed?');
const size = fs.readdirSync(www, { recursive: true }).reduce((n, f) => { const st = fs.statSync(path.join(www, String(f))); return n + (st.isFile() ? st.size : 0); }, 0);
console.log(`www: ${pages.length} pages, ${(size / 1e6).toFixed(1)} MB, server ${server}${report ? ' · SELF-TEST BUILD, never for a store' : ''}`);
