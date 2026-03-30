const { ipcMain } = require("electron");
const { testObsConnection } = require("../services/obsConnectionService");

function registerObsHandlers() {
  ipcMain.handle("obs:testConnection", async (_, settings) => {
    return testObsConnection(settings);
  });
}

module.exports = {
  registerObsHandlers,
};
