const { ipcMain } = require("electron");
const {
  startRecordingService,
  stopRecordingService,
  getRecordingStatus,
} = require("../services/recordingService");

function registerRecordingHandlers() {
  ipcMain.handle("recording:start", async () => {
    return startRecordingService();
  });

  ipcMain.handle("recording:stop", async () => {
    return stopRecordingService();
  });

  ipcMain.handle("recording:getStatus", async () => {
    return getRecordingStatus();
  });
}

module.exports = {
  registerRecordingHandlers,
};
