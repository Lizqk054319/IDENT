// Dodatki strony systemowej: łączy okno z programem ident-spotify.exe (steruje odpalonym Spotify, bez logowania).
const { spawn } = require('child_process'), path = require('path');
module.exports = ({ shell, dir, send, demo }) => {
  let p = null, buf = '', state = { running: false, vol: -1 }, cover = null, fails = 0, stopped = false;
  const got = m => { if (m.cover) cover = m; else state = m; send('spotify', m); };
  function start() {
    if (stopped || process.platform !== 'win32') return;
    p = spawn(path.join(dir, 'ident-spotify.exe'), [], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] }); const t0 = Date.now(); let ended = false;
    p.stdout.setEncoding('utf8'); p.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); try { got(JSON.parse(l)); } catch {} } if (buf.length > 8e6) buf = ''; });
    p.stdin.on('error', () => {});
    const end = () => { if (ended) return; ended = true; p = null; buf = ''; if (Date.now() - t0 > 60000) fails = 0; if (!stopped && ++fails < 5) setTimeout(start, 1500 * fails); else if (!stopped) got({ error: 'helper' }); }; p.on('exit', end); p.on('error', end);
  }
  start();
  if (demo && process.platform !== 'win32') { state = { running: true, title: 'Zimowa noc (przykładowy utwór)', artist: 'Przykładowy wykonawca', album: '-', playing: true, canSeek: true, pos: 61000, dur: 184000, vol: 64 }; }
  const num = (v, a, b) => Math.round(Math.min(b, Math.max(a, Number(v) || 0)));
  return {
    calls: {
      'spotify:state': () => ({ state, cover, demo: demo && process.platform !== 'win32' }),
      'spotify:cmd': (c, v) => { const l = c === 'vol' ? `vol ${num(v, 0, 100)}` : c === 'seek' ? `seek ${num(v, 0, 864e5)}` : ['toggle', 'next', 'prev'].includes(c) ? c : null; if (l && p) p.stdin.write(l + '\n'); },
      'spotify:search': q => shell.openExternal('spotify:search:' + encodeURIComponent(String(q).slice(0, 120))),
      'spotify:open': () => shell.openExternal('spotify:')
    },
    stop() { stopped = true; if (p) { try { p.stdin.end(); p.kill(); } catch {} } }
  };
};
