const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("bell", {
  state: () => ipcRenderer.invoke("state"),
  save: (c) => ipcRenderer.invoke("save", c),
  test: () => ipcRenderer.invoke("test"),
  clearLog: () => ipcRenderer.invoke("clear-log"),
  update: (f) => ipcRenderer.on("update", (_, s) => f(s)),
  alert: (f) => ipcRenderer.on("alert", (_, e) => f(e)),
});
