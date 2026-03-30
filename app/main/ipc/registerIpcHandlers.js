const { registerSettingsHandlers } = require("./settingsHandlers");
const { registerObsHandlers } = require("./obsHandlers");
const { registerRecordingHandlers } = require("./recordingHandlers");

function registerIpcHandlers() {
  registerSettingsHandlers();
  registerObsHandlers();
  registerRecordingHandlers();
}

module.exports = {
  registerIpcHandlers,
};
