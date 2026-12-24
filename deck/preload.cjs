// What the game may ask of its window: start again as the new version, update by itself or not, and fetch the new version now.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('deck', { restart: () => ipcRenderer.send('restart'), auto: (on) => ipcRenderer.send('auto', on !== false), get: () => ipcRenderer.send('get') });
