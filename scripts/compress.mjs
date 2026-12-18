// Pre-compress built assets so the Node server can serve .gz directly.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
let n = 0;
for (const f of walk('dist')) if (/\.(js|css|html|svg|json)$/.test(f)) { fs.writeFileSync(f + '.gz', zlib.gzipSync(fs.readFileSync(f), { level: 9 })); n++; }
console.log(`compressed ${n} files`);
