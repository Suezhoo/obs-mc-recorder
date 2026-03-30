const { app } = require("electron");
const { createMainWindow } = require("./windows/createMainWindow");
const { registerIpcHandlers } = require("./ipc/registerIpcHandlers");

app.whenReady().then(() => {
  registerIpcHandlers();
  createMainWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
