// Aktualizacje: pobiera nowy wygląd i identy z repo (update/latest.json + paczka) do folderu danych aplikacji.
// Paczka = gzip z JSON {ścieżka: base64}. Zmiany w src/main wymagają nowego .exe (podbij SHELL i minShell).
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const SHELL = 3, MAX = 60 * 1024 * 1024;
const num = v => String(v).split('.').map(Number);
const newer = (a, b) => { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };

class Updates {
  constructor({ dir, builtin, builtinVersion, base, fetch }) { Object.assign(this, { dir, builtin, builtinVersion, base, fetch }); this.stateFile = path.join(dir, 'stan.json'); }
  state() { try { return JSON.parse(fs.readFileSync(this.stateFile, 'utf8')); } catch { return {}; } }
  save(s) { fs.mkdirSync(this.dir, { recursive: true }); fs.writeFileSync(this.stateFile + '.tmp', JSON.stringify(s)); fs.renameSync(this.stateFile + '.tmp', this.stateFile); }
  // Która wersja ma się uruchomić. Wersja, która dwa razy nie wstała, jest pomijana.
  pick() {
    const s = this.state(), v = s.version;
    if (v && /^\d+\.\d+\.\d+$/.test(v) && newer(v, this.builtinVersion) && (s.tries || 0) < 2 && s.bad !== v && fs.existsSync(path.join(this.dir, v, 'index.html'))) return { version: v, root: path.join(this.dir, v), updated: true };
    return { version: this.builtinVersion, root: this.builtin, updated: false };
  }
  starting(p) { if (p.updated) { const s = this.state(); this.save({ ...s, tries: (s.tries || 0) + 1 }); } }
  started(p) { if (p.updated) this.save({ ...this.state(), tries: 0 }); }
  notes(p) { const s = this.state(); if (!p.updated || s.seen === p.version) return null; this.save({ ...s, seen: p.version }); return { version: p.version, notes: s.notes || [] }; }
  async check() {
    const r = await this.fetch(`${this.base}latest.json?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const m = await r.json(); if (!/^\d+\.\d+\.\d+$/.test(m.version) || !/^[\w.-]+$/.test(m.file) || !/^[0-9a-f]{64}$/.test(m.sha256) || !(m.size > 0 && m.size < MAX)) throw new Error('Zły opis aktualizacji');
    if (!newer(m.version, this.pick().version) || this.state().bad === m.version) return null; m.needShell = m.minShell > SHELL; return m;
  }
  async download(m, progress) {
    const ctl = new AbortController(); let idle; const arm = () => { clearTimeout(idle); idle = setTimeout(() => ctl.abort(), 20000); }; arm();
    try {
      const r = await this.fetch(this.base + m.file, { cache: 'no-store', signal: ctl.signal }); if (!r.ok) throw new Error('HTTP ' + r.status);
      const parts = []; let got = 0; const rd = r.body.getReader();
      for (;;) { const { done, value } = await rd.read(); if (done) break; arm(); got += value.length; if (got > m.size) throw new Error('Za duży plik'); parts.push(Buffer.from(value)); progress(got / m.size * .95); }
      const buf = Buffer.concat(parts); if (buf.length !== m.size || crypto.createHash('sha256').update(buf).digest('hex') !== m.sha256) throw new Error('Plik aktualizacji jest uszkodzony');
      this.install(m, JSON.parse(zlib.gunzipSync(buf, { maxOutputLength: MAX * 3 }))); progress(1);
    } finally { clearTimeout(idle); }
  }
  install(m, files) {
    const tmp = path.join(this.dir, m.version + '.nowa'), dst = path.join(this.dir, m.version); fs.rmSync(tmp, { recursive: true, force: true });
    for (const [n, b] of Object.entries(files)) { const f = path.resolve(tmp, n); if (!f.startsWith(tmp + path.sep)) throw new Error('Zła ścieżka w paczce'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(b, 'base64')); }
    if (!fs.existsSync(path.join(tmp, 'index.html'))) throw new Error('Pusta paczka');
    fs.rmSync(dst, { recursive: true, force: true }); fs.renameSync(tmp, dst); const old = this.state(); this.save({ version: m.version, notes: (m.notes || []).map(String).slice(0, 12), tries: 0, seen: old.seen });
    for (const d of fs.readdirSync(this.dir)) if (/^\d/.test(d) && d !== m.version) try { fs.rmSync(path.join(this.dir, d), { recursive: true, force: true }); } catch { /* plik zajęty, zniknie następnym razem */ }
  }
}
module.exports = { Updates, newer, SHELL };
