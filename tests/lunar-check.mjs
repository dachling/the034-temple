// Checks src/engine/lunar.ts against published dates. Run: node tests/lunar-check.mjs (Node 22.18+, or 22.6+ with --experimental-strip-types).
// Dates: tests/lunar-dates.mjs (Hong Kong Observatory conversion tables).
import { solarToLunar, lunarToSolar, ymdKey, myDate } from '../src/engine/lunar.ts';
import { HKO, KNOWN } from './lunar-dates.mjs';
let bad = 0, n = 0;
const k = (g) => g && ymdKey(g);
for (const [y, rows] of Object.entries(HKO)) for (const [m, date, leap] of rows) {
  n++; const got = k(lunarToSolar(+y, m, 1, !!leap));
  const [gy, gm, gd] = date.split('-').map(Number); const back = solarToLunar({ y: gy, m: gm, d: gd });
  if (got !== date || !back || back.m !== m || back.d !== 1 || back.leap !== !!leap) { bad++; console.log(`FAIL HKO ${y} ${leap ? 'leap ' : ''}${m}: want ${date} got ${got}; back ${JSON.stringify(back)}`); }
}
for (const [date, y, m, d] of KNOWN) { n++; const got = k(lunarToSolar(y, m, d)); if (got !== date) { bad++; console.log(`FAIL known ${y}/${m}/${d}: want ${date} got ${got}`); } }
// round trip every day 1900-2100
let rt = 0;
for (let t = Date.UTC(1900, 0, 31); t < Date.UTC(2101, 0, 28); t += 86400000) {
  const d = new Date(t), g = { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
  const l = solarToLunar(g); const back = l && lunarToSolar(l.y, l.m, l.d, l.leap);
  if (!back || ymdKey(back) !== ymdKey(g)) { if (rt++ < 5) console.log('FAIL round trip', ymdKey(g), JSON.stringify(l)); }
}
n++; if (rt) bad++;
// Malaysia midnight: 2027-02-05 16:00 UTC is already 6 Feb in Kuala Lumpur
n++; if (ymdKey(myDate(Date.UTC(2027, 1, 5, 16, 0))) !== '2027-02-06') { bad++; console.log('FAIL Malaysia date'); }
console.log(`${n - bad}/${n} lunar checks passed`);
process.exit(bad ? 1 : 0);
