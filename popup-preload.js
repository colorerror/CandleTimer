const { ipcRenderer } = require("electron");
window.addEventListener("DOMContentLoaded", () => {
  document
    .getElementById("dismiss")
    .addEventListener("click", () => ipcRenderer.send("dismiss-popup"));
});
