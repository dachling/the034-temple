// After a failed run on GitHub: names the failed checks on the run's page (as annotations).
import fs from 'node:fs';
const r = JSON.parse(fs.readFileSync('tests/results.json', 'utf8')), all = Array.isArray(r) ? r : r.results ?? r.checks ?? [], bad = all.filter((x) => !(x.ok ?? x.pass));
console.log(`::notice::${all.length - bad.length}/${all.length} checks passed in the main suite`);
for (const x of bad.slice(0, 9)) console.log('::error::' + `${x.name}: ${typeof x.detail === 'string' ? x.detail : JSON.stringify(x.detail ?? '')}`.replace(/\n/g, ' ').slice(0, 900));
