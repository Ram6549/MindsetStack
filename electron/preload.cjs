const { contextBridge, ipcRenderer } = require('electron');

// Expose only the reminder operation, never the underlying IPC API.
contextBridge.exposeInMainWorld('mindsetNotifications', {
  show: message => ipcRenderer.invoke('calendar:notify', message),
});
