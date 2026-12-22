// Generates the compact Chinese lunar calendar table used by src/engine/lunar.ts (1900-2100).
// Source of the month lengths: the Chinese calendar in ICU (via Intl, Unicode licence), with
// corrections in FIX for years where ICU's approximate new-moon time disagrees with the official
// calendar (Purple Mountain Observatory / Hong Kong Observatory), verified one by one.
// Encoding per year (same layout as the classic 1900-2100 tables):
//   bits 0-3  leap month number (0 = none)
//   bits 4-15 month 12..1 is long (30 days) - bit 15 = month 1
//   bit 16    the leap month is long
// Usage: node scripts/lunar-table.mjs [--compare file-with-reference-hex]
const f = new Intl.DateTimeFormat('en-u-ca-chinese', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
const DAY = 86400000;
const parts = (ms) => { const o = {}; for (const p of f.formatToParts(new Date(ms))) o[p.type] = p.value; return o; };
const years = {};
let ms = Date.UTC(1900, 0, 31);
const end = Date.UTC(2101, 1, 20);
let cur = null;
for (; ms < end; ms += DAY) {
  const p = parts(ms);
  const y = Number(p.relatedYear), leap = p.month.endsWith('bis'), m = parseInt(p.month), d = Number(p.day);
  if (d === 1) { cur = { y, m, leap, len: 0 }; (years[y] ??= []).push(cur); }
  if (cur) cur.len = d;
}
const table = [];
for (let y = 1900; y <= 2100; y++) {
  let v = 0;
  for (const mo of years[y]) {
    if (mo.leap) { v |= mo.m; if (mo.len === 30) v |= 0x10000; }
    else if (mo.len === 30) v |= 0x8000 >> (mo.m - 1);
  }
  table.push(v);
}
// Checked month by month against the HKO tables (tests/lunar-check.mjs lists the dates).
const FIX = { 1917: 0x0ada2, 1922: 0x0b4b5, 1953: 0x04da0, 1954: 0x0a5b0, 1955: 0x14573, 1987: 0x0af46, 1998: 0x096d5, 2012: 0x0baa4, 2018: 0x052b0, 2026: 0x0a4e0, 2027: 0x0d260, 2029: 0x0d530, 2030: 0x05aa0, 2070: 0x052d0 };
for (const [y, v] of Object.entries(FIX)) table[y - 1900] = v;
const ref = process.argv.includes('--compare') ? JSON.parse((await import("node:fs")).default.readFileSync(process.argv[process.argv.indexOf('--compare') + 1], 'utf8')) : null;
if (ref) table.forEach((v, i) => { if (v !== ref[i]) console.log(1900 + i, 'icu', v.toString(16), 'ref', ref[i].toString(16)); });
else console.log(JSON.stringify(table.map((v) => '0x' + v.toString(16).padStart(5, '0'))));
