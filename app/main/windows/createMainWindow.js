const { BrowserWindow } = require("electron");
const path = require("path");

function createMainWindow() {
  const window = new BrowserWindow({
    width: 760,
    height: 520,
    minWidth: 760,
    minHeight: 520,
    webPreferences: {
      preload: path.join(__dirname, "../preload/preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  window.loadFile(path.join(__dirname, "../../renderer/renderer.html"));
  window.webContents.openDevTools();

  return window;
}

module.exports = { createMainWindow };
