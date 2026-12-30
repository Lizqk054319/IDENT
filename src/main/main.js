const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');

const testArg = process.argv.find(a => a.startsWith('--selftest'));
const testDir = testArg && path.resolve(testArg.split('=')[1] || 'selftest-out');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-unsafe-swiftshader'); // zapas, gdy karta nie daje rady
if (testDir) { app.commandLine.appendSwitch('use-angle', 'swiftshader'); app.setPath('userData', path.join(testDir, 'profil')); fs.mkdirSync(testDir, { recursive: true }); }

let win, job = null, lastFile = null;
const ffmpegPath = require('ffmpeg-static').replace('app.asar' + path.sep, 'app.asar.unpacked' + path.sep);

function createWindow() {
  win = new BrowserWindow({
    width: 1360, height: 860, minWidth: 1040, minHeight: 680, backgroundColor: '#0b0b0f', title: 'IDENT', show: false,
    titleBarStyle: 'hidden', titleBarOverlay: { color: '#0b0b0f', symbolColor: '#b9b6c9', height: 40 },
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, additionalArguments: testDir ? ['--ident-selftest'] : [] }
  });
  win.removeMenu(); win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', e => e.preventDefault());
  if (testDir) { win.webContents.on('console-message', e => console.log('[okno]', e.message)); win.webContents.on('render-process-gone', () => app.exit(3)); }
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
}

const only = app.requestSingleInstanceLock();
if (!only && !testDir) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => { createWindow(); if (app.isPackaged && !testDir && !process.env.PORTABLE_EXECUTABLE_FILE) checkUpdates(); if (testDir) setTimeout(() => { console.error('Test trwa za długo'); app.exit(4); }, 25 * 60e3); });
app.on('window-all-closed', () => { killJob(); app.quit(); });

// Aktualizacje z GitHub Releases (działają w wersji z instalatora)
let updater;
function checkUpdates() {
  try {
    updater = require('electron-updater').autoUpdater; updater.autoDownload = true; updater.allowPrerelease = true;
    updater.on('update-downloaded', i => win && win.webContents.send('update', { version: i.version })); updater.on('error', () => {});
    updater.checkForUpdates().catch(() => {});
  } catch { /* brak aktualizacji nie blokuje aplikacji */ }
}
ipcMain.handle('update:install', () => updater && updater.quitAndInstall());
ipcMain.handle('version', () => app.getVersion());

// Eksport: okno wysyła klatki RGBA 16-bit, ffmpeg składa film
function killJob() { if (!job) return; const j = job; job = null; j.cancelled = true; try { j.p.stdin.destroy(); j.p.kill(); } catch {} j.p.once('close', () => fs.rm(j.tmp, { force: true }, () => {})); }
ipcMain.handle('export:start', async (_e, o) => {
  if (job) throw new Error('Trwa już inne pobieranie');
  const W = o.w | 0, H = o.h | 0; if (!(W > 0 && W <= 3840 && H > 0 && H <= 3840 && W % 2 === 0 && H % 2 === 0)) throw new Error('Zły rozmiar');
  const mov = o.type !== 'mp4', ext = mov ? 'mov' : 'mp4', name = String(o.name).normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 80) || 'ident';
  let file;
  if (testDir) file = path.join(testDir, `${name}.${ext}`);
  else { const r = await dialog.showSaveDialog(win, { title: 'Zapisz ident', defaultPath: path.join(app.getPath('downloads'), `${name}.${ext}`), filters: [{ name: mov ? 'Film bez tła' : 'Film MP4', extensions: [ext] }] }); if (r.canceled) return null; file = r.filePath; }
  const tmp = file.replace(/\.[^.]*$/, '') + `.czesc.${ext}`, color = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709'], sc = 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int';
  const args = ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba64le', '-s', `${W}x${H}`, '-r', '60', '-i', '-'].concat(mov
    ? ['-vf', `vflip,${sc},format=yuva444p10le`, '-c:v', 'prores_ks', '-profile:v', '4444', '-alpha_bits', '8', '-qscale:v', '14', '-vendor', 'apl0', ...color, tmp]
    : ['-vf', `vflip,premultiply=inplace=1,format=gbrp10le,${sc},format=yuv420p`, '-c:v', 'libx264', '-preset', 'fast', '-crf', '13', ...color, '-movflags', '+faststart', tmp]);
  const p = spawn(ffmpegPath, args, { windowsHide: true, stdio: ['pipe', 'ignore', 'pipe'] });
  const j = job = { p, tmp, file, err: '', size: W * H * 8 };
  p.stderr.on('data', d => { j.err = (j.err + d).slice(-2000); }); p.stdin.on('error', () => {});
  j.done = new Promise(res => { p.once('error', e => { j.err += e.message; res(-1); }); p.once('close', c => res(c)); });
  return { file };
});
ipcMain.handle('export:frame', async (_e, buf) => {
  const j = job; if (!j) throw new Error('Pobieranie przerwane'); const b = Buffer.from(buf.buffer || buf, buf.byteOffset || 0, buf.byteLength); if (b.length !== j.size) throw new Error('Zły rozmiar klatki');
  if (j.p.exitCode !== null) { const m = j.err; job = null; throw new Error('Błąd zapisu filmu: ' + m); }
  if (!j.p.stdin.write(b)) await Promise.race([new Promise(r => j.p.stdin.once('drain', r)), j.done]);
});
ipcMain.handle('export:finish', async () => {
  const j = job; if (!j) throw new Error('Pobieranie przerwane'); j.p.stdin.end(); const code = await j.done; job = null; if (j.cancelled) throw new Error('Pobieranie przerwane');
  if (code !== 0) { fs.rm(j.tmp, { force: true }, () => {}); throw new Error('Błąd zapisu filmu: ' + j.err); }
  await fs.promises.rename(j.tmp, j.file); lastFile = j.file; return { file: path.basename(j.file), size: (await fs.promises.stat(j.file)).size };
});
ipcMain.handle('export:cancel', () => killJob());
ipcMain.handle('export:show', () => lastFile && shell.showItemInFolder(lastFile));
ipcMain.handle('selftest:shot', async (_e, n) => { if (testDir) fs.writeFileSync(path.join(testDir, String(n).replace(/\W/g, '') + '.png'), (await win.webContents.capturePage()).toPNG()); });
ipcMain.handle('selftest:done', (_e, r) => { if (!testDir) return; console.log('WYNIK TESTU', JSON.stringify(r, null, 1)); fs.writeFileSync(path.join(testDir, 'wynik.json'), JSON.stringify(r, null, 1)); app.exit(r.ok ? 0 : 1); });
