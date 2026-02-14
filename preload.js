const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  query: (sql) => ipcRenderer.invoke("db:query", sql)
});
