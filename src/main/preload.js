const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  version: () => ipcRenderer.invoke('version'),
  start: o => ipcRenderer.invoke('export:start', o),
  frame: buf => ipcRenderer.invoke('export:frame', buf),
  finish: () => ipcRenderer.invoke('export:finish'),
  cancel: () => ipcRenderer.invoke('export:cancel'),
  show: () => ipcRenderer.invoke('export:show'),
  ready: () => ipcRenderer.invoke('ready'),
  openReleases: () => ipcRenderer.invoke('releases'),
  onProgress: cb => ipcRenderer.on('progress', (_e, d) => cb(d)),
  selftest: process.argv.includes('--ident-selftest'),
  selftestQuick: process.argv.includes('--ident-quick'),
  selftestDone: r => ipcRenderer.invoke('selftest:done', r),
  selftestShot: n => ipcRenderer.invoke('selftest:shot', n)
});
