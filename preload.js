const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  readMarkdownFile: (filename) => ipcRenderer.invoke('read-md-file', filename),
  getFileList: () => ipcRenderer.invoke('get-file-list'),
  getAppVersion: () => ipcRenderer.invoke('get-app-version')
});

window.addEventListener('DOMContentLoaded', () => {
  console.log('Keys Help App loaded');
});