// After a failed build step: puts the lines that matter on the run's page (as annotations), so nobody has to read the whole log.
import fs from 'node:fs';
if (fs.existsSync('build.log') && !fs.readFileSync('build.log', 'utf8').includes('BUILD SUCCESSFUL')) {
  const all = fs.readFileSync('build.log', 'utf8').split('\n').filter((x) => x.trim()), bad = all.filter((x) => /error|FAILURE|went wrong|failed|not found|^e: |✖/i.test(x));
  for (const x of (bad.length ? bad : all.slice(-8)).slice(0, 9)) console.log('::error::' + x.slice(0, 600));
}
