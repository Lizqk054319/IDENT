// Robi paczkę aktualizacji z src/renderer: node tools/pack.js [folder wyjściowy]
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const root = path.join(__dirname, '..'), src = path.join(root, 'src/renderer'), out = path.resolve(process.argv[2] || path.join(root, 'update')), version = process.argv[3] || require('../package.json').version, files = {};
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else files[path.relative(src, f).split(path.sep).join('/')] = fs.readFileSync(f).toString('base64'); } })(src);
const buf = zlib.gzipSync(JSON.stringify(files), { level: 9 }), notes = fs.readFileSync(path.join(root, 'ZMIANY.md'), 'utf8').split('\n').filter(l => l.startsWith('- ')).map(l => l.slice(2));
fs.mkdirSync(out, { recursive: true }); for (const f of fs.readdirSync(out)) if (f.endsWith('.pack')) fs.unlinkSync(path.join(out, f));
const file = `ident-${version}.pack`; fs.writeFileSync(path.join(out, file), buf);
fs.writeFileSync(path.join(out, 'latest.json'), JSON.stringify({ version, minShell: 2, file, size: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex'), notes }, null, 2) + '\n'); console.log(file, buf.length);
