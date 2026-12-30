const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  version: () => ipcRenderer.invoke('version'),
  start: o => ipcRenderer.invoke('export:start', o),
  frame: buf => ipcRenderer.invoke('export:frame', buf),
  finish: () => ipcRenderer.invoke('export:finish'),
  cancel: () => ipcRenderer.invoke('export:cancel'),
  show: () => ipcRenderer.invoke('export:show'),
  call: (name, ...a) => ipcRenderer.invoke('ext', name, ...a),
  onExt: cb => ipcRenderer.on('ext', (_e, n, d) => cb(n, d)),
  ready: () => ipcRenderer.invoke('ready'),
  openReleases: () => ipcRenderer.invoke('releases'),
  onProgress: cb => ipcRenderer.on('progress', (_e, d) => cb(d)),
  selftest: process.argv.includes('--ident-selftest'),
  selftestQuick: process.argv.includes('--ident-quick'),
  selftestDone: r => ipcRenderer.invoke('selftest:done', r),
  selftestShot: n => ipcRenderer.invoke('selftest:shot', n)
});
