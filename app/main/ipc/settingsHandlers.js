const { ipcMain } = require("electron");
const { loadConfig, updateConfig } = require("../services/configService");

function registerSettingsHandlers() {
  ipcMain.handle("settings:load", async () => {
    return loadConfig();
  });

  ipcMain.handle("settings:save", async (_, settings) => {
    updateConfig({
      obsUrl: settings.obsUrl,
      obsPassword: settings.obsPassword,
      statePath: settings.statePath,
      pollIntervalMs: settings.pollIntervalMs,
      watchIntervalMs: settings.watchIntervalMs,
    });

    return {
      success: true,
      message: "Settings saved successfully.",
    };
  });
}

module.exports = {
  registerSettingsHandlers,
};
