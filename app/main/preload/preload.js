const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  settings: {
    load: () => ipcRenderer.invoke("settings:load"),
    save: (settings) => ipcRenderer.invoke("settings:save", settings),
  },
  obs: {
    testConnection: (settings) =>
      ipcRenderer.invoke("obs:testConnection", settings),
  },
  recording: {
    start: () => ipcRenderer.invoke("recording:start"),
    stop: () => ipcRenderer.invoke("recording:stop"),
    getStatus: () => ipcRenderer.invoke("recording:getStatus"),
  },
});
