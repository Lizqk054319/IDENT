const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  version: () => ipcRenderer.invoke('version'),
  start: o => ipcRenderer.invoke('export:start', o),
  frame: buf => ipcRenderer.invoke('export:frame', buf),
  finish: () => ipcRenderer.invoke('export:finish'),
  cancel: () => ipcRenderer.invoke('export:cancel'),
  show: () => ipcRenderer.invoke('export:show'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onUpdate: cb => ipcRenderer.on('update', (_e, s) => cb(s)),
  selftest: process.argv.includes('--ident-selftest'),
  selftestDone: r => ipcRenderer.invoke('selftest:done', r),
  selftestShot: n => ipcRenderer.invoke('selftest:shot', n)
});
